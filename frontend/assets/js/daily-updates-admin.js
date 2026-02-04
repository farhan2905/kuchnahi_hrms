class DailyUpdatesAdmin {
    constructor() {
        this.baseURL = '/hrms/backend/api';
        this.currentUser = null;
        this.allUpdates = [];
        this.filteredUpdates = [];
        this.employees = [];
        this.init();
    }

    async init() {
        // Check authentication
        this.currentUser = auth.requireAuth();
        const adminRoles = ['owner', 'partner', 'cto', 'tl', 'admin'];
        if (!this.currentUser || !adminRoles.includes(this.currentUser.role)) {
            window.location.href = 'login.html';
            return;
        }

        // Load user data
        this.loadUserData();

        // Load navigation menu
        this.loadNavigationMenu();

        // Load employees for filter
        await this.loadEmployees();

        // Load all updates
        await this.loadAllUpdates();

        // Setup event listeners
        this.setupEventListeners();
    }

    loadUserData() {
        document.getElementById('user-name').textContent = this.currentUser.name;
        document.getElementById('user-email').textContent = this.currentUser.email;

        // Update profile avatar with initials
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
        const user = auth.getCurrentUser();
        if (!user) return;

        const navMenu = document.getElementById('nav-menu');
        navMenu.innerHTML = '';

        const menuItems = user.role === 'admin' ? this.getAdminMenuItems() : this.getEmployeeMenuItems();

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

            a.innerHTML = `
                <span class="nav-icon">${item.icon}</span>
                <span class="nav-text">${item.text}</span>
            `;

            li.appendChild(a);
            navMenu.appendChild(li);
        });
    }

    getAdminMenuItems() {
        return [
            { icon: '🏠', text: 'Dashboard', page: 'dashboard' },
            { icon: '👥', text: 'Employees', page: 'employees' },
            { icon: '📊', text: 'Reports', page: 'reports' },
            { icon: '➕', text: 'Assign Tasks', page: 'assign-tasks' },
            { icon: '🏖️', text: 'Leave Management', page: 'leave-management' },
            { icon: '🕒', text: 'All Attendance', page: 'attendance-all' },
            { icon: '📝', text: 'Daily Updates Management', page: 'daily-updates-admin' }
        ];
    }

    getEmployeeMenuItems() {
        return [
            { icon: '🏠', text: 'Dashboard', page: 'dashboard' },
            { icon: '🕒', text: 'Attendance', page: 'attendance' },
            { icon: '📋', text: 'Tasks', page: 'tasks' },
            { icon: '📝', text: 'Daily Updates', page: 'daily-updates' },
            { icon: '🏖️', text: 'Leave Request', page: 'leave-request' }
        ];
    }

    isCurrentPage(page) {
        return page === 'daily-updates-admin';
    }

    navigateTo(page) {
        const pageMap = {
            'dashboard': '/hrms/frontend/pages/dashboard.html',
            'employees': '/hrms/frontend/pages/employees.html',
            'reports': '/hrms/frontend/pages/reports.html',
            'assign-tasks': '/hrms/frontend/pages/assign-tasks.html',
            'leave-management': '/hrms/frontend/pages/leave-management.html',
            'attendance-all': '/hrms/frontend/pages/all-attendance.html',
            'daily-updates-admin': '/hrms/frontend/pages/daily-updates-admin.html',
            'attendance': '/hrms/frontend/pages/attendance.html',
            'tasks': '/hrms/frontend/pages/tasks.html',
            'daily-updates': '/hrms/frontend/pages/daily-updates.html',
            'leave-request': '/hrms/frontend/pages/leave-requests.html'
        };

        const targetPage = pageMap[page];
        if (targetPage) {
            window.location.href = targetPage;
        } else {
            this.showMessage(`Page ${page} not found`, 'error');
        }
    }

    async loadEmployees() {
        try {
            const response = await fetch(`${this.baseURL}/employees.php?action=list`);
            const data = await response.json();

            if (data.success) {
                this.employees = data.employees;
                this.populateEmployeeFilter();
            } else {
                this.showMessage('Error loading employees', 'error');
            }
        } catch (error) {
            console.error('Error loading employees:', error);
            this.showMessage('Error loading employees', 'error');
        }
    }

    async loadAllUpdates() {
        try {
            const response = await fetch(`${this.baseURL}/daily-updates.php?action=all_updates`);
            const data = await response.json();

            if (data.success) {
                this.allUpdates = data.updates;
                this.filteredUpdates = [...this.allUpdates];
                this.displayUpdates();
            } else {
                this.showMessage('Error loading daily updates', 'error');
                this.displayNoUpdates();
            }
        } catch (error) {
            console.error('Error loading daily updates:', error);
            this.showMessage('Error loading daily updates', 'error');
            this.displayNoUpdates();
        }
    }

    populateEmployeeFilter() {
        const select = document.getElementById('employee-filter');
        select.innerHTML = '<option value="">All Employees</option>';

        this.employees.forEach(employee => {
            const option = document.createElement('option');
            option.value = employee.id;
            option.textContent = `${employee.name} (${employee.email})`;
            select.appendChild(option);
        });
    }

    filterUpdates() {
        const employeeFilter = document.getElementById('employee-filter').value;
        const monthFilter = document.getElementById('month-filter').value;

        this.filteredUpdates = this.allUpdates.filter(update => {
            // Filter by employee
            if (employeeFilter && update.user_id != employeeFilter) {
                return false;
            }

            // Filter by month
            if (monthFilter) {
                const updateDate = new Date(update.date);
                const filterYear = parseInt(monthFilter.split('-')[0]);
                const filterMonth = parseInt(monthFilter.split('-')[1]) - 1; // JS months are 0-based

                if (updateDate.getFullYear() !== filterYear || updateDate.getMonth() !== filterMonth) {
                    return false;
                }
            }

            return true;
        });

        this.displayUpdates();
    }

    displayUpdates() {
        const container = document.getElementById('updates-container');

        if (this.filteredUpdates.length === 0) {
            this.displayNoUpdates();
            return;
        }

        let html = '';
        this.filteredUpdates.forEach(update => {
            const date = new Date(update.date).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });

            html += `
                <div class="update-item">
                    <div class="update-header">
                        <div class="update-employee-info">
                            <div class="update-employee-name">${update.name}</div>
                            <div class="update-employee-email">${update.email}</div>
                        </div>
                        <div class="update-meta">
                            <span class="update-date">${date}</span>
                        </div>
                    </div>
                    <div class="update-content">
                        <h4 class="update-task-header">${update.task_header}</h4>
                        <div class="update-description">${update.task_description}</div>
                    </div>
                </div>
            `;
        });

        container.innerHTML = html;
    }

    displayNoUpdates() {
        const container = document.getElementById('updates-container');
        container.innerHTML = '<div class="no-updates">No daily updates found with the selected filters.</div>';
    }

    async exportToExcel() {
        if (this.filteredUpdates.length === 0) {
            this.showMessage('No data to export', 'warning');
            return;
        }

        try {
            // Create CSV content
            let csvContent = 'Employee Name,Email,Date,Task Header,Task Description\n';

            this.filteredUpdates.forEach(update => {
                const date = new Date(update.date).toLocaleDateString('en-US');
                const escapedDescription = update.task_description.replace(/"/g, '""');

                csvContent += `"${update.name}","${update.email}","${date}","${update.task_header}","${escapedDescription}"\n`;
            });

            // Create and download file
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);

            const monthFilter = document.getElementById('month-filter').value;
            const fileName = monthFilter
                ? `daily-updates-${monthFilter}.csv`
                : `daily-updates-all-${new Date().toISOString().split('T')[0]}.csv`;

            link.setAttribute('href', url);
            link.setAttribute('download', fileName);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            this.showMessage('Excel file downloaded successfully!', 'success');

        } catch (error) {
            console.error('Export error:', error);
            this.showMessage('Error exporting data', 'error');
        }
    }

    setupEventListeners() {
        // Event listeners are handled inline in HTML
    }

    showMessage(message, type = 'info') {
        const messageContainer = document.getElementById('message-container');
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}`;
        messageDiv.textContent = message;

        messageContainer.innerHTML = '';
        messageContainer.appendChild(messageDiv);

        // Auto-hide after 5 seconds
        setTimeout(() => {
            if (messageDiv.parentNode) {
                messageDiv.parentNode.removeChild(messageDiv);
            }
        }, 5000);
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.dailyUpdatesAdmin = new DailyUpdatesAdmin();
});

