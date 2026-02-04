class SalaryManagementManager {
    constructor() {
        this.baseURL = '/hrms/backend/api';
        this.currentUser = null;
        this.salaryRecords = [];
        this.init();
    }

    async init() {
        this.currentUser = auth.requireAuth();
        if (!this.currentUser) return;

        await this.loadUserData();
        this.loadNavigationMenu();
        await this.loadEmployees();
        await this.loadSalaryRecords();
        this.setupEventListeners();
    }

    loadUserData() {
        document.getElementById('user-name').textContent = this.currentUser.name;
        document.getElementById('user-email').textContent = this.currentUser.email;
        this.updateProfileAvatar(this.currentUser.name);
    }

    updateProfileAvatar(name) {
        const avatarInitials = document.getElementById('avatar-initials');
        const names = name.split(' ');
        let initials = '';
        if (names.length >= 2) {
            initials = names[0][0] + names[names.length - 1][0];
        } else {
            initials = names[0].substring(0, 2);
        }
        avatarInitials.textContent = initials.toUpperCase();
    }

    loadNavigationMenu() {
        const navMenu = document.getElementById('nav-menu');
        navMenu.innerHTML = '';

        const menuItems = this.getAdminMenuItems();

        menuItems.forEach(item => {
            const li = document.createElement('li');
            li.className = 'nav-item';
            const a = document.createElement('a');
            a.className = `nav-link ${this.isCurrentPage(item.page) ? 'active' : ''}`;
            a.href = '#';
            a.onclick = (e) => {
                e.preventDefault();
                this.navigateTo(item.page);
            };
            a.innerHTML = `<span class="nav-icon">${item.icon}</span><span class="nav-text">${item.text}</span>`;
            li.appendChild(a);
            navMenu.appendChild(li);
        });
    }

    getAdminMenuItems() {
        return [
            { icon: '🏠', text: 'Dashboard', page: 'dashboard' },
            { icon: '👥', text: 'Employees', page: 'employees' },
            { icon: '💰', text: 'Salary Management', page: 'salary-management' },
            { icon: '📊', text: 'Reports', page: 'reports' },
            { icon: '➕', text: 'Assign Tasks', page: 'assign-tasks' },
            { icon: '🏖️', text: 'Leave Management', page: 'leave-management' },
            { icon: '📋', text: 'Leave Balances', page: 'leave-balances' },
            { icon: '🕒', text: 'All Attendance', page: 'attendance-all' },
            { icon: '📝', text: 'Daily Updates Management', page: 'daily-updates-admin' }
        ];
    }

    isCurrentPage(page) {
        const currentPath = window.location.pathname;
        return currentPath.includes('salary-management.html');
    }

    navigateTo(page) {
        const pageMap = {
            'dashboard': '/hrms/frontend/pages/dashboard.html',
            'employees': '/hrms/frontend/pages/employees.html',
            'salary-management': '/hrms/frontend/pages/salary-management.html',
            'reports': '/hrms/frontend/pages/reports.html',
            'assign-tasks': '/hrms/frontend/pages/assign-tasks.html',
            'leave-management': '/hrms/frontend/pages/leave-management.html',
            'leave-balances': '/hrms/frontend/pages/leave-balances.html',
            'attendance-all': '/hrms/frontend/pages/all-attendance.html',
            'daily-updates-admin': '/hrms/frontend/pages/daily-updates-admin.html',
            'attendance': '/hrms/frontend/pages/attendance.html',
            'tasks': '/hrms/frontend/pages/tasks.html',
            'daily-updates': '/hrms/frontend/pages/daily-updates.html',
            'leave-request': '/hrms/frontend/pages/leave-requests.html'
        };
        if (pageMap[page]) {
            window.location.href = pageMap[page];
        }
    }

    async loadEmployees() {
        try {
            const response = await fetch(`${this.baseURL}/salary.php?action=employees`);
            const result = await response.json();
            if (result.success && result.employees) {
                const select = document.getElementById('employee-filter');
                const modalSelect = document.getElementById('salary-employee');
                
                result.employees.forEach(emp => {
                    const option1 = document.createElement('option');
                    option1.value = emp.id;
                    option1.textContent = `${emp.name} (${emp.email})`;
                    select.appendChild(option1);

                    const option2 = document.createElement('option');
                    option2.value = emp.id;
                    option2.textContent = `${emp.name} (${emp.email})`;
                    modalSelect.appendChild(option2);
                });
            }
        } catch (error) {
            console.error('Error loading employees:', error);
        }
    }

    async loadSalaryRecords() {
        const month = document.getElementById('month-filter').value;
        const employeeId = document.getElementById('employee-filter').value;
        const status = document.getElementById('status-filter').value;

        try {
            let url = `${this.baseURL}/salary.php?action=list`;
            const params = new URLSearchParams();
            if (month !== 'all') params.append('month', month);
            if (employeeId !== 'all') params.append('user_id', employeeId);
            if (status !== 'all') params.append('status', status);
            
            if (params.toString()) {
                url += '&' + params.toString();
            }

            const response = await fetch(url);
            const result = await response.json();

            if (result.success) {
                this.salaryRecords = result.salary_records || [];
                this.displaySalaryRecords();
            } else {
                this.showMessage('Error loading salary records', 'error');
            }
        } catch (error) {
            console.error('Error loading salary records:', error);
            this.showMessage('Error loading salary records', 'error');
        }
    }

    displaySalaryRecords() {
        const container = document.getElementById('salary-records-container');
        
        if (this.salaryRecords.length === 0) {
            container.innerHTML = '<p class="no-records">No salary records found.</p>';
            return;
        }

        let html = '<table class="salary-table"><thead><tr><th>Employee</th><th>Month</th><th>Basic Salary</th><th>Allowances</th><th>Deductions</th><th>Net Salary</th><th>Status</th><th>Actions</th></tr></thead><tbody>';
        
        this.salaryRecords.forEach(record => {
            const statusClass = `status-${record.status}`;
            html += `
                <tr>
                    <td>
                        <strong>${record.employee_name}</strong><br>
                        <small>${record.employee_email}</small>
                    </td>
                    <td>${this.formatMonth(record.month)}</td>
                    <td>${this.formatCurrency(record.basic_salary)}</td>
                    <td>${this.formatCurrency(record.allowances)}</td>
                    <td>${this.formatCurrency(record.deductions)}</td>
                    <td><strong>${this.formatCurrency(record.net_salary)}</strong></td>
                    <td><span class="status-badge ${statusClass}">${record.status}</span></td>
                    <td>
                        ${record.status !== 'paid' ? `<button class="btn-action btn-mark-paid" onclick="salaryManagement.markAsPaid(${record.id})">Mark Paid</button>` : ''}
                    </td>
                </tr>
            `;
        });
        
        html += '</tbody></table>';
        container.innerHTML = html;
    }

    formatMonth(month) {
        const [year, m] = month.split('-');
        const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        return `${months[parseInt(m) - 1]} ${year}`;
    }

    formatCurrency(amount) {
        return '₹ ' + parseFloat(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    showAddModal() {
        document.getElementById('add-salary-modal').style.display = 'block';
        document.getElementById('salary-month').value = new Date().toISOString().slice(0, 7);
    }

    hideAddModal() {
        document.getElementById('add-salary-modal').style.display = 'none';
        document.getElementById('add-salary-form').reset();
    }

    async addSalaryRecord(event) {
        event.preventDefault();
        
        const formData = new FormData(event.target);
        const data = {
            user_id: formData.get('user_id'),
            month: formData.get('month'),
            basic_salary: formData.get('basic_salary'),
            allowances: formData.get('allowances') || 0,
            deductions: formData.get('deductions') || 0,
            notes: formData.get('notes') || ''
        };

        // Calculate net salary
        data.net_salary = parseFloat(data.basic_salary) + parseFloat(data.allowances) - parseFloat(data.deductions);

        try {
            const response = await fetch(`${this.baseURL}/salary.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'create', ...data })
            });

            const result = await response.json();
            if (result.success) {
                this.showMessage('Salary record added successfully', 'success');
                this.hideAddModal();
                await this.loadSalaryRecords();
            } else {
                this.showMessage(result.message || 'Error adding salary record', 'error');
            }
        } catch (error) {
            console.error('Error adding salary record:', error);
            this.showMessage('Error adding salary record', 'error');
        }
    }

    async markAsPaid(id) {
        try {
            const response = await fetch(`${this.baseURL}/salary.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'mark-paid',
                    id: id,
                    payment_date: new Date().toISOString().slice(0, 10)
                })
            });

            const result = await response.json();
            if (result.success) {
                this.showMessage('Salary marked as paid', 'success');
                await this.loadSalaryRecords();
            } else {
                this.showMessage(result.message || 'Error updating salary record', 'error');
            }
        } catch (error) {
            console.error('Error marking salary as paid:', error);
            this.showMessage('Error updating salary record', 'error');
        }
    }

    exportToExcel() {
        const data = this.salaryRecords.map(r => ({
            'Employee': r.employee_name,
            'Email': r.employee_email,
            'Month': this.formatMonth(r.month),
            'Department': r.department_name || 'N/A',
            'Position': r.position || 'N/A',
            'Basic Salary': r.basic_salary,
            'Allowances': r.allowances,
            'Deductions': r.deductions,
            'Net Salary': r.net_salary,
            'Status': r.status,
            'Payment Date': r.payment_date || 'N/A'
        }));

        const csv = this.convertToCSV(data);
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `salary_records_${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
    }

    convertToCSV(data) {
        if (data.length === 0) return '';
        const headers = Object.keys(data[0]);
        const rows = data.map(row => headers.map(h => `"${row[h]}"`).join(','));
        return [headers.join(','), ...rows].join('\n');
    }

    setupEventListeners() {
        // Close modal when clicking outside
        window.onclick = (event) => {
            const modal = document.getElementById('add-salary-modal');
            if (event.target === modal) {
                this.hideAddModal();
            }
        };
    }

    showMessage(message, type = 'info') {
        const container = document.getElementById('message-container');
        const div = document.createElement('div');
        div.className = `message ${type}`;
        div.textContent = message;
        container.innerHTML = '';
        container.appendChild(div);
        setTimeout(() => div.remove(), 5000);
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    window.salaryManagement = new SalaryManagementManager();
});
