class LeaveBalancesManager {
    constructor() {
        this.baseURL = '/hrms/backend/api';
        this.currentUser = null;
        this.balances = [];
        this.init();
    }

    async init() {
        this.currentUser = auth.requireAuth();
        if (!this.currentUser) return;

        await this.loadUserData();
        this.loadNavigationMenu();
        await this.loadLeaveTypes();
        await this.loadEmployees();
        await this.loadBalances();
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

        const canManage = ['owner', 'partner', 'cto', 'tl', 'admin'].includes(this.currentUser.role);
        const menuItems = canManage ? this.getAdminMenuItems() : this.getEmployeeMenuItems();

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

    getEmployeeMenuItems() {
        return [
            { icon: '🏠', text: 'Dashboard', page: 'dashboard' },
            { icon: '💰', text: 'My Salary', page: 'my-salary' },
            { icon: '📋', text: 'Leave Balances', page: 'my-leave-balances' },
            { icon: '🕒', text: 'Attendance', page: 'attendance' },
            { icon: '📋', text: 'Tasks', page: 'tasks' },
            { icon: '📝', text: 'Daily Updates', page: 'daily-updates' },
            { icon: '🏖️', text: 'Leave Request', page: 'leave-request' }
        ];
    }

    isCurrentPage(page) {
        const currentPath = window.location.pathname;
        return currentPath.includes('leave-balances.html');
    }

    navigateTo(page) {
        const pageMap = {
            'dashboard': '/hrms/frontend/pages/dashboard.html',
            'employees': '/hrms/frontend/pages/employees.html',
            'salary-management': '/hrms/frontend/pages/salary-management.html',
            'my-salary': '/hrms/frontend/pages/my-salary.html',
            'reports': '/hrms/frontend/pages/reports.html',
            'assign-tasks': '/hrms/frontend/pages/assign-tasks.html',
            'leave-management': '/hrms/frontend/pages/leave-management.html',
            'leave-balances': '/hrms/frontend/pages/leave-balances.html',
            'my-leave-balances': '/hrms/frontend/pages/my-leave-balances.html',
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

    async loadLeaveTypes() {
        try {
            const response = await fetch(`${this.baseURL}/leave-balances.php?action=my-balance`);
            const result = await response.json();
            if (result.success && result.leave_types) {
                const select = document.getElementById('leave-type-filter');
                result.leave_types.forEach(type => {
                    const option = document.createElement('option');
                    option.value = type.id;
                    option.textContent = type.name;
                    select.appendChild(option);
                });
            }
        } catch (error) {
            console.error('Error loading leave types:', error);
        }
    }

    async loadEmployees() {
        try {
            const response = await fetch(`${this.baseURL}/employees.php?action=list`);
            const result = await response.json();
            if (result.success && result.employees) {
                const select = document.getElementById('employee-filter');
                result.employees.forEach(emp => {
                    const option = document.createElement('option');
                    option.value = emp.id;
                    option.textContent = emp.name;
                    select.appendChild(option);
                });
            }
        } catch (error) {
            console.error('Error loading employees:', error);
        }
    }

    async loadBalances() {
        const year = document.getElementById('year-filter').value;
        const employeeId = document.getElementById('employee-filter').value;
        const leaveTypeId = document.getElementById('leave-type-filter').value;

        try {
            let url = `${this.baseURL}/leave-balances.php?action=all&year=${year}`;
            if (employeeId !== 'all') {
                url += `&user_id=${employeeId}`;
            }
            const response = await fetch(url);
            const result = await response.json();

            if (result.success) {
                this.balances = result.balances || [];
                this.filterAndDisplayBalances(leaveTypeId);
            } else {
                this.showMessage('Error loading leave balances', 'error');
            }
        } catch (error) {
            console.error('Error loading leave balances:', error);
            this.showMessage('Error loading leave balances', 'error');
        }
    }

    filterAndDisplayBalances(leaveTypeId) {
        let filtered = this.balances;
        if (leaveTypeId !== 'all') {
            filtered = filtered.filter(b => b.leave_type_id == leaveTypeId);
        }

        this.displayBalances(filtered);
    }

    displayBalances(balances) {
        const container = document.getElementById('leave-balances-container');
        
        if (balances.length === 0) {
            container.innerHTML = '<p class="no-balances">No leave balances found.</p>';
            return;
        }

        // Group by employee
        const grouped = {};
        balances.forEach(balance => {
            const empId = balance.user_id;
            if (!grouped[empId]) {
                grouped[empId] = {
                    employee_name: balance.employee_name,
                    employee_email: balance.employee_email,
                    balances: []
                };
            }
            grouped[empId].balances.push(balance);
        });

        let html = '';
        Object.values(grouped).forEach(group => {
            html += `
                <div class="balance-card">
                    <div class="balance-header">
                        <div class="employee-info">
                            <div class="employee-name">${group.employee_name}</div>
                            <div class="employee-email">${group.employee_email}</div>
                        </div>
                    </div>
                    <div class="balance-details">
                        <div class="balance-grid">
            `;
            group.balances.forEach(balance => {
                html += `
                    <div class="balance-item">
                        <div class="balance-type">${balance.leave_type_name}</div>
                        <div class="balance-value">${balance.total_allowed}</div>
                        <div class="balance-used">Used: ${balance.used}</div>
                        <div class="balance-remaining">Remaining: ${balance.remaining}</div>
                    </div>
                `;
            });
            html += `
                        </div>
                    </div>
                </div>
            `;
        });

        container.innerHTML = html;
    }

    async initializeBalances() {
        const employeeId = document.getElementById('employee-filter').value;
        const year = document.getElementById('year-filter').value;

        if (employeeId === 'all') {
            this.showMessage('Please select an employee first', 'error');
            return;
        }

        try {
            const response = await fetch(`${this.baseURL}/leave-balances.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'initialize',
                    user_id: employeeId,
                    year: year
                })
            });
            const result = await response.json();
            if (result.success) {
                this.showMessage('Leave balances initialized successfully', 'success');
                await this.loadBalances();
            } else {
                this.showMessage(result.message || 'Error initializing balances', 'error');
            }
        } catch (error) {
            console.error('Error initializing balances:', error);
            this.showMessage('Error initializing balances', 'error');
        }
    }

    exportToExcel() {
        const year = document.getElementById('year-filter').value;
        const data = this.balances.map(b => ({
            'Employee': b.employee_name,
            'Email': b.employee_email,
            'Leave Type': b.leave_type_name,
            'Year': b.year,
            'Total Allowed': b.total_allowed,
            'Used': b.used,
            'Remaining': b.remaining
        }));

        const csv = this.convertToCSV(data);
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `leave_balances_${year}.csv`;
        a.click();
    }

    convertToCSV(data) {
        const headers = Object.keys(data[0]);
        const rows = data.map(row => headers.map(h => row[h]).join(','));
        return [headers.join(','), ...rows].join('\n');
    }

    setupEventListeners() {
        // Set current year as default
        document.getElementById('year-filter').value = new Date().getFullYear();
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
    window.leaveBalances = new LeaveBalancesManager();
});
