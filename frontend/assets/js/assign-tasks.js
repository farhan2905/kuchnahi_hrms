class AssignTasks {
    constructor() {
        this.baseURL = '/hrms/backend/api';
        this.currentUser = null;
        this.employees = [];
        this.taskAssignments = [];
        this.init();
    }

    async init() {
        // Check authentication
        this.currentUser = auth.requireAuth();

        // Allow owner, partner, cto, tl, and admin to assign tasks
        const canAssignTasks = ['owner', 'partner', 'cto', 'tl', 'admin'].includes(this.currentUser?.role);
        if (!this.currentUser || !canAssignTasks) {
            window.location.href = 'login.html';
            return;
        }

        // Load user data
        this.loadUserData();

        // Load navigation menu
        this.loadNavigationMenu();

        // Load employees for assign form
        await this.loadEmployees();

        // Load task assignments
        await this.loadTaskAssignments();

        // Setup form submission
        this.setupFormSubmission();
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

        const adminRoles = ['owner', 'partner', 'cto', 'tl', 'admin'];
        const menuItems = adminRoles.includes(user.role) ? this.getAdminMenuItems() : this.getEmployeeMenuItems();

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
        return page === 'assign-tasks';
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
                this.employees = data.employees.filter(emp => emp.role !== 'admin'); // Don't assign to admins
                this.populateEmployeeSelect();
            } else {
                this.showMessage('Error loading employees', 'error');
            }
        } catch (error) {
            console.error('Error loading employees:', error);
            this.showMessage('Error loading employees', 'error');
        }
    }

    populateEmployeeSelect() {
        const select = document.getElementById('employee-select');

        this.employees.forEach(employee => {
            const option = document.createElement('option');
            option.value = employee.id;
            option.textContent = `${employee.name} (${employee.email})`;
            select.appendChild(option);
        });
    }

    setupFormSubmission() {
        const form = document.getElementById('assign-task-form');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const submitBtn = document.getElementById('assign-task-btn');
            const originalText = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = 'Assigning...';

            const formData = new FormData(form);

            try {
                const response = await fetch(`${this.baseURL}/tasks.php?action=assign`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        employee_id: formData.get('employee_id'),
                        title: formData.get('title'),
                        description: formData.get('description'),
                        priority: formData.get('priority'),
                        due_date: formData.get('due_date'),
                        assigned_by: this.currentUser.id
                    })
                });

                const data = await response.json();

                if (data.success) {
                    this.showMessage('Task assigned successfully!', 'success');
                    form.reset();
                    await this.loadTaskAssignments();
                } else {
                    this.showMessage(data.message || 'Error assigning task', 'error');
                }
            } catch (error) {
                console.error('Error assigning task:', error);
                this.showMessage('Error assigning task', 'error');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }
        });
    }

    async loadTaskAssignments() {
        try {
            const response = await fetch(`${this.baseURL}/tasks.php?action=all_assignments`);
            const data = await response.json();

            if (data.success) {
                this.taskAssignments = data.assignments;
                this.displayTaskAssignments();
            } else {
                this.showMessage('Error loading task assignments', 'error');
                this.displayNoAssignments();
            }
        } catch (error) {
            console.error('Error loading task assignments:', error);
            this.showMessage('Error loading task assignments', 'error');
            this.displayNoAssignments();
        }
    }

    displayTaskAssignments() {
        const container = document.getElementById('task-assignments-container');

        if (this.taskAssignments.length === 0) {
            this.displayNoAssignments();
            return;
        }

        let html = '';
        this.taskAssignments.forEach(assignment => {
            const dueDate = new Date(assignment.due_date).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });

            const statusClass = this.getStatusClass(assignment.status);

            html += `
                <div class="task-assignment-item">
                    <div class="task-header">
                        <div class="task-employee-info">
                            <div class="task-employee-name">${assignment.employee_name}</div>
                            <div class="task-employee-email">${assignment.employee_email}</div>
                        </div>
                        <div class="task-meta">
                            <span class="task-due-date">Due: ${dueDate}</span>
                            <span class="task-status ${statusClass}">${assignment.status.replace('_', ' ').toUpperCase()}</span>
                        </div>
                    </div>
                    <div class="task-details">
                        <h4 class="task-title">${assignment.title}</h4>
                        <div class="task-description">${assignment.description}</div>
                        <div class="task-priority priority-${assignment.priority}">${assignment.priority.charAt(0).toUpperCase() + assignment.priority.slice(1)}</div>
                    </div>
                </div>
            `;
        });

        container.innerHTML = html;
    }

    displayNoAssignments() {
        const container = document.getElementById('task-assignments-container');
        container.innerHTML = '<div class="no-assignments">No task assignments found.</div>';
    }

    getStatusClass(status) {
        const classes = {
            'pending': 'status-pending',
            'in_progress': 'status-in-progress',
            'completed': 'status-completed'
        };
        return classes[status] || 'status-pending';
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
    window.assignTasks = new AssignTasks();
});

