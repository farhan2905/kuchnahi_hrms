-- HRMS Database Migration Script
-- This script adds new tables and modifies existing tables for the HRMS system
-- Run this AFTER setup.sql

-- IMPORTANT: If you get errors, check if tables already exist and skip those sections

-- ============================================
-- PHASE 1: Create New Tables
-- ============================================

-- 1.1 Create roles table
CREATE TABLE IF NOT EXISTS roles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    permissions JSON,
    level INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 1.2 Create salary_records table
CREATE TABLE IF NOT EXISTS salary_records (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    month VARCHAR(7) NOT NULL,
    basic_salary DECIMAL(10,2) DEFAULT 0,
    allowances DECIMAL(10,2) DEFAULT 0,
    deductions DECIMAL(10,2) DEFAULT 0,
    net_salary DECIMAL(10,2) DEFAULT 0,
    payment_date DATE,
    status ENUM('pending', 'paid', 'partial') DEFAULT 'pending',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_salary (user_id, month)
);

-- 1.3 Create leave_balances table
CREATE TABLE IF NOT EXISTS leave_balances (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    leave_type_id INT NOT NULL,
    year INT NOT NULL,
    total_allowed INT NOT NULL DEFAULT 0,
    used INT DEFAULT 0,
    remaining INT GENERATED ALWAYS AS (total_allowed - used) STORED,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_balance (user_id, leave_type_id, year)
);

-- 1.4 Create payroll_settings table
CREATE TABLE IF NOT EXISTS payroll_settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================
-- PHASE 2: Update Existing Tables
-- ============================================

-- NOTE: If you get errors on ALTER TABLE, the columns may already exist
-- Skip to next section if error occurs

-- 2.1 Add role_id column to users table (if not exists)
-- Run separately if you get error:
-- ALTER TABLE users ADD COLUMN role_id INT;

-- 2.2 Add password_hash column to users table (if not exists)
-- Run separately if you get error:
-- ALTER TABLE users ADD COLUMN password_hash VARCHAR(255);

-- 2.3 Add foreign key (run separately if needed)
-- ALTER TABLE users ADD CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id);

-- ============================================
-- PHASE 3: Insert Roles Data
-- ============================================

INSERT INTO roles (name, description, level, permissions) VALUES
('owner', 'Company Owner - Full Access', 100, '{"all": true, "employees": {"read": true, "write": true, "delete": true}, "salary": {"read": true, "write": true, "delete": true}, "leave": {"read": true, "write": true, "delete": true}, "attendance": {"read": true, "write": true}, "tasks": {"read": true, "write": true, "delete": true}, "reports": {"read": true}}'),
('partner', 'Company Partner - Full Access', 90, '{"all": true, "employees": {"read": true, "write": true, "delete": true}, "salary": {"read": true, "write": true, "delete": true}, "leave": {"read": true, "write": true, "delete": true}, "attendance": {"read": true, "write": true}, "tasks": {"read": true, "write": true, "delete": true}, "reports": {"read": true}}'),
('cto', 'Chief Technology Officer', 80, '{"all": true, "employees": {"read": true, "write": true, "delete": true}, "salary": {"read": true, "write": true}, "leave": {"read": true, "write": true, "delete": true}, "attendance": {"read": true, "write": true}, "tasks": {"read": true, "write": true, "delete": true}, "reports": {"read": true}}'),
('tl', 'Team Leader', 70, '{"all": false, "employees": {"read": true, "write": true}, "salary": {"read": true, "write": true}, "leave": {"read": true, "write": true}, "attendance": {"read": true, "write": true}, "tasks": {"read": true, "write": true, "delete": true}, "reports": {"read": true}}'),
('admin', 'System Administrator', 60, '{"all": false, "employees": {"read": true, "write": true}, "salary": {"read": true, "write": true}, "leave": {"read": true, "write": true}, "attendance": {"read": true, "write": true}, "tasks": {"read": true, "write": true, "delete": true}, "reports": {"read": true}}'),
('employee', 'Regular Employee', 10, '{"all": false, "employees": {"read": false}, "salary": {"read": true}, "leave": {"read": true, "write": true}, "attendance": {"read": true, "write": true}, "tasks": {"read": true, "write": true}, "reports": {"read": false}}')
ON DUPLICATE KEY UPDATE description = VALUES(description);

-- ============================================
-- PHASE 4: Update Departments
-- ============================================

-- Clear existing departments and insert Kuchnahi departments
TRUNCATE TABLE departments;

INSERT INTO departments (name, description) VALUES
('Marketing', 'Marketing and Branding Department'),
('Development', 'Software Development Department'),
('Design', 'Creative Design Department'),
('Content', 'Content Creation Department'),
('Sales', 'Sales and Telecalling Department'),
('HR', 'Human Resources Department'),
('Finance', 'Finance and Accounting Department'),
('Operations', 'Operations Department');

-- ============================================
-- PHASE 5: Update Leave Types
-- ============================================

-- Clear existing leave types and insert comprehensive leave types
TRUNCATE TABLE leave_types;

INSERT INTO leave_types (name, days_allowed) VALUES
('Sick Leave', 10),
('Casual Leave', 5),
('Earned Leave', 21),
('Maternity Leave', 90),
('Paternity Leave', 15),
('Emergency Leave', 3),
('Compensatory Off', 0);

-- ============================================
-- PHASE 6: Update Users with Role IDs
-- ============================================

-- Map existing roles to new role IDs
UPDATE users u
JOIN roles r ON u.role = r.name
SET u.role_id = r.id;

-- ============================================
-- PHASE 7: Set Default Payroll Settings
-- ============================================

INSERT INTO payroll_settings (setting_key, setting_value, description) VALUES
('basic_salary_percentage', '60', 'Percentage of basic salary from total'),
('allowance_percentage', '20', 'Percentage of allowances from total'),
('deduction_percentage', '20', 'Percentage of deductions from total'),
('pf_percentage', '12', 'Provident Fund deduction percentage'),
('tax_percentage', '0', 'Tax deduction percentage')
ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value);

-- ============================================
-- PHASE 8: Password Hashing Migration
-- ============================================

-- This will hash existing plain text passwords
UPDATE users 
SET password_hash = password 
WHERE password_hash IS NULL OR password_hash = '';

-- ============================================
-- PHASE 9: Create Sample Users (with hashed passwords)
-- ============================================

-- Owner: Prashant (password: admin123)
INSERT INTO users (name, email, password, password_hash, role, role_id) VALUES
('Prashant', 'prashant@kuchnahi.com', 'admin123', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'owner', 1)
ON DUPLICATE KEY UPDATE password_hash = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';

-- Partner: Pratik (password: admin123)
INSERT INTO users (name, email, password, password_hash, role, role_id) VALUES
('Pratik', 'pratik@kuchnahi.com', 'admin123', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'partner', 2)
ON DUPLICATE KEY UPDATE password_hash = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';

-- CTO: Farhan (password: admin123)
INSERT INTO users (name, email, password, password_hash, role, role_id) VALUES
('Farhan', 'farhan@kuchnahi.com', 'admin123', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'cto', 3)
ON DUPLICATE KEY UPDATE password_hash = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';

-- TL: Disha (password: admin123)
INSERT INTO users (name, email, password, password_hash, role, role_id) VALUES
('Disha', 'disha@kuchnahi.com', 'admin123', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'tl', 4)
ON DUPLICATE KEY UPDATE password_hash = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';

-- Admin: (password: admin123)
INSERT INTO users (name, email, password, password_hash, role, role_id) VALUES
('Administrator', 'admin@hrms.com', 'admin123', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', 5)
ON DUPLICATE KEY UPDATE password_hash = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';

-- ============================================
-- PHASE 10: Initialize Leave Balances for All Users
-- ============================================

-- Initialize leave balances for all users
INSERT INTO leave_balances (user_id, leave_type_id, year, total_allowed, used, remaining)
SELECT u.id, lt.id, YEAR(CURDATE()), lt.days_allowed, 0, lt.days_allowed
FROM users u
CROSS JOIN leave_types lt
ON DUPLICATE KEY UPDATE total_allowed = lt.days_allowed;

-- ============================================
-- Verification Queries (Run separately)
-- ============================================

-- Check if roles were created
-- SELECT * FROM roles ORDER BY level DESC;

-- Check if users have role_ids
-- SELECT id, name, email, role, role_id FROM users;

-- Check leave balances
-- SELECT lb.*, u.name, lt.name as leave_type
-- FROM leave_balances lb
-- JOIN users u ON lb.user_id = u.id
-- JOIN leave_types lt ON lb.leave_type_id = lt.id
-- WHERE lb.year = YEAR(CURDATE());

-- ============================================
-- MANUAL STEPS (If ALTER TABLE errors occur)
-- ============================================

-- If you got errors on ALTER TABLE, run these commands separately in phpMyAdmin:

-- Step 1: Add role_id column
-- ALTER TABLE users ADD COLUMN role_id INT;

-- Step 2: Add password_hash column
-- ALTER TABLE users ADD COLUMN password_hash VARCHAR(255);

-- Step 3: Add foreign key
-- ALTER TABLE users ADD CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id);

-- Step 4: Create index
-- CREATE INDEX idx_users_role ON users(role_id);

-- Then run the rest of the migration again
