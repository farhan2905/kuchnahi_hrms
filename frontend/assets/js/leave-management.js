class LeaveManagement {
    constructor() {
        this.baseURL = '/hrms/backend/api';
        this.currentUser = null;
        this.employees = [];
        this.leaveRequests = [];
        this.filteredRequests = [];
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

        // Load leave requests
        await this.loadLeaveRequests();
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
        return page === 'leave-management';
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

    async loadLeaveRequests() {
        try {
            const response = await fetch(`${this.baseURL}/leave-requests.php?action=all`);
            const data = await response.json();

            if (data.success) {
                this.leaveRequests = data.requests;
                this.filteredRequests = [...this.leaveRequests];
                this.displayLeaveRequests();
            } else {
                this.showMessage('Error loading leave requests', 'error');
                this.displayNoRequests();
            }
        } catch (error) {
            console.error('Error loading leave requests:', error);
            this.showMessage('Error loading leave requests', 'error');
            this.displayNoRequests();
        }
    }

    populateEmployeeFilter() {
        const select = document.getElementById('employee-filter');
        select.innerHTML = '<option value="all">All Employees</option>';

        this.employees.forEach(employee => {
            const option = document.createElement('option');
            option.value = employee.id;
            option.textContent = `${employee.name} (${employee.email})`;
            select.appendChild(option);
        });
    }

    filterRequests() {
        const statusFilter = document.getElementById('status-filter').value;
        const employeeFilter = document.getElementById('employee-filter').value;
        const leaveTypeFilter = document.getElementById('leave-type-filter').value;

        this.filteredRequests = this.leaveRequests.filter(request => {
            // Filter by status
            if (statusFilter !== 'all' && request.status !== statusFilter) {
                return false;
            }

            // Filter by employee
            if (employeeFilter !== 'all' && request.user_id != employeeFilter) {
                return false;
            }

            // Filter by leave type
            if (leaveTypeFilter !== 'all' && request.leave_type !== leaveTypeFilter) {
                return false;
            }

            return true;
        });

        this.displayLeaveRequests();
    }

    displayLeaveRequests() {
        const container = document.getElementById('leave-requests-container');

        if (this.filteredRequests.length === 0) {
            this.displayNoRequests();
            return;
        }

        let html = '';
        this.filteredRequests.forEach(request => {
            const startDate = new Date(request.start_date).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
            const endDate = new Date(request.end_date).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });

            html += `
                <div class="leave-request-item">
                    <div class="leave-header">
                        <div class="leave-employee-info">
                            <div class="leave-employee-name">${request.name}</div>
                            <div class="leave-employee-email">${request.email}</div>
                        </div>
                        <div class="leave-meta">
                            <span class="leave-dates">${startDate} - ${endDate}</span>
                        </div>
                    </div>
                    <div class="leave-details">
                        <span class="leave-type">${request.leave_type.charAt(0).toUpperCase() + request.leave_type.slice(1).replace('_', ' ')} Leave</span>
                        <div class="leave-reason">${request.reason}</div>
                        <span class="status-badge status-${request.status}">${request.status.charAt(0).toUpperCase() + request.status.slice(1)}</span>
                    </div>
                    <div class="leave-actions" id="actions-${request.id}">
                        ${request.status === 'pending' ? `
                            <button class="btn btn-approve" onclick="leaveManagement.updateLeaveStatus(${request.id}, 'approved')">
                                Approve
                            </button>
                            <button class="btn btn-reject" onclick="leaveManagement.updateLeaveStatus(${request.id}, 'rejected')">
                                Reject
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
        });

        container.innerHTML = html;
    }

    displayNoRequests() {
        const container = document.getElementById('leave-requests-container');
        container.innerHTML = '<div class="no-requests">No leave requests found with the selected filters.</div>';
    }

    async updateLeaveStatus(requestId, status) {
        if (!confirm(`Are you sure you want to ${status} this leave request?`)) {
            return;
        }

        try {
            const response = await fetch(`${this.baseURL}/leave-requests.php?action=update_status`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    request_id: requestId,
                    status: status,
                    approved_by: this.currentUser.id
                })
            });

            const data = await response.json();

            if (data.success) {
                this.showMessage(`Leave request ${status} successfully!`, 'success');
                await this.loadLeaveRequests();
            } else {
                this.showMessage(data.message || 'Error updating leave request', 'error');
            }
        } catch (error) {
            console.error('Error updating leave status:', error);
            this.showMessage('Error updating leave request', 'error');
        }
    }

    async exportToExcel() {
        if (this.filteredRequests.length === 0) {
            this.showMessage('No data to export', 'warning');
            return;
        }

        try {
            // Create CSV content
            let csvContent = 'Employee Name,Email,Leave Type,Start Date,End Date,Status,Reason\n';

            this.filteredRequests.forEach(request => {
                const startDate = new Date(request.start_date).toLocaleDateString('en-US');
                const endDate = new Date(request.end_date).toLocaleDateString('en-US');
                const escapedReason = request.reason.replace(/"/g, '""');

                csvContent += `"${request.name}","${request.email}","${request.leave_type}","${startDate}","${endDate}","${request.status}","${escapedReason}"\n`;
            });

            // Create and download file
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', `leave-requests-${new Date().toISOString().split('T')[0]}.csv`);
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
    window.leaveManagement = new LeaveManagement();
});

