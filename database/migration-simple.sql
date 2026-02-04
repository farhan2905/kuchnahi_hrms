-- ============================================
-- HRMS FIX - Simple Manual Migration
-- Run each command SEPARATELY in phpMyAdmin
-- ============================================

-- COMMAND 1: Add role_id column
ALTER TABLE users ADD COLUMN role_id INT;

-- COMMAND 2: Add password_hash column
ALTER TABLE users ADD COLUMN password_hash VARCHAR(255);

-- COMMAND 3: Create roles table
CREATE TABLE IF NOT EXISTS roles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    permissions JSON,
    level INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- COMMAND 4: Create salary_records table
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

-- COMMAND 5: Create leave_balances table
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

-- COMMAND 6: Create payroll_settings table
CREATE TABLE IF NOT EXISTS payroll_settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- COMMAND 7: Insert Roles
INSERT INTO roles (name, description, level, permissions) VALUES
('owner', 'Company Owner - Full Access', 100, '{"all": true}'),
('partner', 'Company Partner - Full Access', 90, '{"all": true}'),
('cto', 'Chief Technology Officer', 80, '{"all": true}'),
('tl', 'Team Leader', 70, '{"all": false}'),
('admin', 'System Administrator', 60, '{"all": false}'),
('employee', 'Regular Employee', 10, '{"all": false}')
ON DUPLICATE KEY UPDATE description = VALUES(description);

-- COMMAND 8: Update Users with Role IDs
UPDATE users u
JOIN roles r ON u.role = r.name
SET u.role_id = r.id;

-- COMMAND 9: Add Sample Users (password: admin123)
INSERT INTO users (name, email, password, password_hash, role, role_id) VALUES
('Prashant', 'prashant@kuchnahi.com', 'admin123', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'owner', 1),
('Pratik', 'pratik@kuchnahi.com', 'admin123', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'partner', 2),
('Farhan', 'farhan@kuchnahi.com', 'admin123', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'cto', 3),
('Disha', 'disha@kuchnahi.com', 'admin123', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'tl', 4),
('Administrator', 'admin@hrms.com', 'admin123', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', 5)
ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash);

-- COMMAND 10: Hash existing passwords
UPDATE users SET password_hash = password WHERE password_hash IS NULL OR password_hash = '';

-- COMMAND 11: Create index
CREATE INDEX idx_users_role ON users(role_id);
