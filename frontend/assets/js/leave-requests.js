class LeaveRequestManager {
    constructor() {
        this.baseURL = '/hrms/backend/api';
        this.currentUser = null;
        this.leaveRequests = [];
        this.init();
    }

    async init() {
        // Check authentication
        this.currentUser = auth.requireAuth();
        if (!this.currentUser) return;

        // Load user data
        this.loadUserData();

        // Load navigation menu
        this.loadNavigationMenu();

        // Load leave requests
        await this.loadLeaveRequests();

        // Setup event listeners
        this.setupEventListeners();
    }

    loadUserData() {
        document.getElementById('user-name').textContent = this.currentUser.name;
        document.getElementById('user-email').textContent = this.currentUser.email;

        // Update profile avatar with initials
        this.updateProfileAvatar(this.currentUser.name);

        // Pre-fill form with user data
        document.getElementById('leave-name').value = this.currentUser.name;
        document.getElementById('leave-email').value = this.currentUser.email;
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

        const adminRoles = ['owner', 'partner', 'cto', 'tl', 'admin'];
        const menuItems = adminRoles.includes(this.currentUser.role) ? this.getAdminMenuItems() : this.getEmployeeMenuItems();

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
        if (page === 'dashboard' && currentPath.includes('dashboard.html')) return true;
        if (page === 'employees' && currentPath.includes('employees.html')) return true;
        if (page === 'attendance' && currentPath.includes('attendance.html')) return true;
        if (page === 'tasks' && currentPath.includes('tasks.html')) return true;
        if (page === 'daily-updates' && currentPath.includes('daily-updates.html')) return true;
        if (page === 'leave-request' && currentPath.includes('leave-requests.html')) return true;
        if (page === 'salary-management' && currentPath.includes('salary-management.html')) return true;
        if (page === 'my-salary' && currentPath.includes('my-salary.html')) return true;
        if (page === 'leave-balances' && currentPath.includes('leave-balances.html')) return true;
        if (page === 'my-leave-balances' && currentPath.includes('my-leave-balances.html')) return true;
        return false;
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

        const targetPage = pageMap[page];
        if (targetPage) {
            window.location.href = targetPage;
        } else {
            this.showMessage(`Page ${page} not found`, 'error');
        }
    }

    async loadLeaveRequests() {
        try {
            const response = await fetch(`${this.baseURL}/leave-requests.php?action=my_requests`);
            const result = await response.json();

            if (result.success) {
                this.leaveRequests = result.requests || [];
                this.displayLeaveRequests();
            } else {
                this.showMessage('Error loading leave requests', 'error');
                this.leaveRequests = [];
                this.displayLeaveRequests();
            }
        } catch (error) {
            console.error('Error loading leave requests:', error);
            this.showMessage('Error loading leave requests', 'error');
            this.leaveRequests = [];
            this.displayLeaveRequests();
        }
    }

    getMockLeaveRequests() {
        return [
            {
                id: 1,
                name: this.currentUser.name,
                email: this.currentUser.email,
                leave_type: 'sick',
                start_date: '2025-12-08',
                end_date: '2025-12-09',
                reason: 'Fever and flu symptoms',
                attachment: null,
                status: 'approved',
                created_at: '2025-12-07T10:30:00'
            },
            {
                id: 2,
                name: this.currentUser.name,
                email: this.currentUser.email,
                leave_type: 'casual',
                start_date: '2025-12-20',
                end_date: '2025-12-22',
                reason: 'Family function out of town',
                attachment: null,
                status: 'pending',
                created_at: '2025-12-11T14:15:00'
            },
            {
                id: 3,
                name: this.currentUser.name,
                email: this.currentUser.email,
                leave_type: 'vacation',
                start_date: '2025-11-25',
                end_date: '2025-11-29',
                reason: 'Annual vacation trip',
                attachment: null,
                status: 'approved',
                created_at: '2025-11-20T09:00:00'
            }
        ];
    }

    displayLeaveRequests() {
        const container = document.getElementById('leave-requests-container');

        if (this.leaveRequests.length === 0) {
            container.innerHTML = '<p>No leave requests found.</p>';
            return;
        }

        let tableHTML = `
            <table class="table">
                <thead>
                    <tr>
                        <th>Leave Type</th>
                        <th>Start Date</th>
                        <th>End Date</th>
                        <th>Days</th>
                        <th>Status</th>
                        <th>Reason</th>
                        <th>Applied On</th>
                    </tr>
                </thead>
                <tbody>
        `;

        this.leaveRequests.forEach(request => {
            const startDate = new Date(request.start_date);
            const endDate = new Date(request.end_date);
            const days = this.calculateDays(startDate, endDate);
            const createdDate = new Date(request.created_at);

            tableHTML += `
                <tr>
                    <td>${this.formatLeaveType(request.leave_type)}</td>
                    <td>${this.formatDate(request.start_date)}</td>
                    <td>${this.formatDate(request.end_date)}</td>
                    <td>${days}</td>
                    <td>
                        <span class="badge badge-${request.status}">
                            ${this.formatStatus(request.status)}
                        </span>
                    </td>
                    <td>${request.reason.substring(0, 50)}${request.reason.length > 50 ? '...' : ''}</td>
                    <td>${this.formatDate(request.created_at)}</td>
                </tr>
            `;
        });

        tableHTML += '</tbody></table>';
        container.innerHTML = tableHTML;
    }

    calculateDays(startDate, endDate) {
        const diffTime = Math.abs(endDate - startDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
        return diffDays;
    }

    formatLeaveType(type) {
        const types = {
            sick: 'Sick Leave',
            casual: 'Casual Leave',
            vacation: 'Vacation',
            maternity: 'Maternity Leave',
            paternity: 'Paternity Leave',
            emergency: 'Emergency Leave',
            other: 'Other'
        };
        return types[type] || type;
    }

    formatStatus(status) {
        const statuses = {
            pending: 'Pending',
            approved: 'Approved',
            rejected: 'Rejected'
        };
        return statuses[status] || status;
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    }

    async submitLeaveRequest(event) {
        event.preventDefault();

        const formData = new FormData(event.target);
        const leaveData = {
            name: formData.get('name'),
            email: formData.get('email'),
            leave_type: formData.get('leave_type'),
            start_date: formData.get('start_date'),
            end_date: formData.get('end_date'),
            reason: formData.get('reason'),
            user_id: this.currentUser.id,
            status: 'pending',
            created_at: new Date().toISOString()
        };

        // Validate dates
        const startDate = new Date(leaveData.start_date);
        const endDate = new Date(leaveData.end_date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (startDate < today) {
            this.showMessage('Start date cannot be in the past', 'error');
            return;
        }

        if (endDate < startDate) {
            this.showMessage('End date must be after start date', 'error');
            return;
        }

        try {
            // Send data to backend API
            const response = await fetch(`${this.baseURL}/leave-requests.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'create',
                    ...leaveData
                })
            });

            const result = await response.json();

            if (result.success) {
                // Reload leave requests to reflect the new submission
                await this.loadLeaveRequests();

                // Reset form
                event.target.reset();

                // Re-populate user data
                document.getElementById('leave-name').value = this.currentUser.name;
                document.getElementById('leave-email').value = this.currentUser.email;

                this.showMessage('Leave request submitted successfully!', 'success');
            } else {
                this.showMessage(result.message || 'Error submitting leave request', 'error');
            }

        } catch (error) {
            console.error('Error submitting leave request:', error);
            this.showMessage('Error submitting leave request', 'error');
        }
    }

    setupEventListeners() {
        // Form submission
        const form = document.getElementById('leave-request-form');
        form.addEventListener('submit', this.submitLeaveRequest.bind(this));

        // Date validation
        const startDateInput = document.getElementById('start-date');
        const endDateInput = document.getElementById('end-date');

        // Set minimum date to today
        const today = new Date().toISOString().split('T')[0];
        startDateInput.min = today;
        endDateInput.min = today;

        startDateInput.addEventListener('change', function () {
            endDateInput.min = this.value;
            if (endDateInput.value && endDateInput.value < this.value) {
                endDateInput.value = this.value;
            }
        });

        // File upload validation
        const fileInput = document.getElementById('attachment');
        fileInput.addEventListener('change', function () {
            const file = this.files[0];
            if (file) {
                const maxSize = 5 * 1024 * 1024; // 5MB
                const allowedTypes = ['application/pdf', 'application/msword',
                    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                    'image/jpeg', 'image/jpg', 'image/png'];

                if (file.size > maxSize) {
                    this.showMessage('File size must be less than 5MB', 'error');
                    this.value = '';
                    return;
                }

                if (!allowedTypes.includes(file.type)) {
                    this.showMessage('Invalid file type. Please upload PDF, DOC, DOCX, JPG, JPEG, or PNG', 'error');
                    this.value = '';
                    return;
                }
            }
        }.bind(this));

        console.log('Leave requests initialized for user:', this.currentUser.name);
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

// Initialize leave request manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.leaveRequestManager = new LeaveRequestManager();
});
