class TaskManager {
    constructor() {
        this.baseURL = '/hrms/backend/api';
        this.currentUser = null;
        this.tasks = [];
        this.filteredTasks = [];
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

        // Load tasks
        await this.loadTasks();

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
        const currentPath = window.location.pathname;
        if (page === 'dashboard' && currentPath.includes('dashboard.html')) return true;
        if (page === 'employees' && currentPath.includes('employees.html')) return true;
        if (page === 'attendance' && currentPath.includes('attendance.html')) return true;
        if (page === 'tasks' && currentPath.includes('tasks.html')) return true;
        if (page === 'daily-updates' && currentPath.includes('daily-updates.html')) return true;
        if (page === 'leave-requests' && currentPath.includes('leave-requests.html')) return true;
        return false;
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


    async loadTasks() {
        try {
            const response = await fetch(`${this.baseURL}/tasks.php?action=my_tasks`);
            const result = await response.json();

            if (result.success) {
                this.tasks = result.tasks || [];
                this.filteredTasks = [...this.tasks];
                this.displayTasks();
            } else {
                this.showMessage('Error loading tasks', 'error');
                this.tasks = [];
                this.filteredTasks = [];
                this.displayTasks();
            }
        } catch (error) {
            console.error('Error loading tasks:', error);
            this.showMessage('Error loading tasks', 'error');
            this.tasks = [];
            this.filteredTasks = [];
            this.displayTasks();
        }
    }

    getMockTasks() {
        return [
            {
                id: 1,
                title: 'Complete Project Documentation',
                description: 'Write comprehensive documentation for the new HRMS system including user guides and API documentation.',
                status: 'in_progress',
                priority: 'high',
                due_date: '2025-12-15',
                created_at: '2025-12-01',
                updated_at: '2025-12-10'
            },
            {
                id: 2,
                title: 'Fix Login Page Bug',
                description: 'Users are reporting issues with the login page on mobile devices. Need to investigate and fix responsive design issues.',
                status: 'pending',
                priority: 'urgent',
                due_date: '2025-12-12',
                created_at: '2025-12-08',
                updated_at: '2025-12-08'
            },
            {
                id: 3,
                title: 'Update Employee Handbook',
                description: 'Review and update the employee handbook with new policies and procedures for 2025.',
                status: 'completed',
                priority: 'medium',
                due_date: '2025-12-10',
                created_at: '2025-12-01',
                updated_at: '2025-12-09'
            },
            {
                id: 4,
                title: 'Prepare Monthly Report',
                description: 'Compile and prepare the monthly attendance and productivity report for the management team.',
                status: 'pending',
                priority: 'low',
                due_date: '2025-12-20',
                created_at: '2025-12-05',
                updated_at: '2025-12-05'
            },
            {
                id: 5,
                title: 'Database Optimization',
                description: 'Optimize database queries and improve performance of the attendance system.',
                status: 'in_progress',
                priority: 'high',
                due_date: '2025-12-18',
                created_at: '2025-12-07',
                updated_at: '2025-12-11'
            }
        ];
    }

    displayTasks() {
        const container = document.getElementById('tasks-container');

        if (this.filteredTasks.length === 0) {
            container.innerHTML = '<p>No tasks found.</p>';
            return;
        }

        let html = '<div class="tasks-grid">';

        this.filteredTasks.forEach(task => {
            html += this.createTaskCard(task);
        });

        html += '</div>';
        container.innerHTML = html;
    }

    createTaskCard(task) {
        const statusColors = {
            pending: '#ffc107',
            in_progress: '#17a2b8',
            completed: '#28a745'
        };

        const priorityColors = {
            low: '#6c757d',
            medium: '#fd7e14',
            high: '#dc3545',
            urgent: '#6f42c1'
        };

        const statusClass = task.status.replace('_', '-');
        const priorityClass = task.priority;

        return `
            <div class="task-card">
                <div class="task-header">
                    <h3 class="task-title">${task.title}</h3>
                    <div class="task-badges">
                        <span class="badge badge-status ${statusClass}" style="background-color: ${statusColors[task.status]}">
                            ${this.formatStatus(task.status)}
                        </span>
                        <span class="badge badge-priority ${priorityClass}" style="background-color: ${priorityColors[task.priority]}">
                            ${task.priority.toUpperCase()}
                        </span>
                    </div>
                </div>
                <div class="task-description">
                    ${task.description.substring(0, 100)}${task.description.length > 100 ? '...' : ''}
                </div>
                <div class="task-footer">
                    <div class="task-due">
                        <strong>Due:</strong> ${this.formatDate(task.due_date)}
                    </div>
                    <div class="task-actions">
                        <button class="btn btn-sm btn-primary" onclick="taskManager.updateTaskStatus(${task.id})">
                            Update Status
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    formatStatus(status) {
        return status.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    }

    filterTasks() {
        const statusFilter = document.getElementById('status-filter').value;
        const priorityFilter = document.getElementById('priority-filter').value;

        this.filteredTasks = this.tasks.filter(task => {
            const statusMatch = statusFilter === 'all' || task.status === statusFilter;
            const priorityMatch = priorityFilter === 'all' || task.priority === priorityFilter;
            return statusMatch && priorityMatch;
        });

        this.displayTasks();
    }


    async updateTaskStatus(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        const statusOptions = ['pending', 'in_progress', 'completed'];
        const currentIndex = statusOptions.indexOf(task.status);
        const nextIndex = (currentIndex + 1) % statusOptions.length;
        const newStatus = statusOptions[nextIndex];

        try {
            const response = await fetch(`${this.baseURL}/tasks.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'update_status',
                    task_id: taskId,
                    status: newStatus
                })
            });

            const result = await response.json();

            if (result.success) {
                // Update local state
                task.status = newStatus;
                task.updated_at = new Date().toISOString().split('T')[0];

                // Refresh display
                this.filterTasks();

                this.showMessage(`Task status updated to ${this.formatStatus(newStatus)}`, 'success');
            } else {
                this.showMessage(result.message || 'Error updating task status', 'error');
            }
        } catch (error) {
            console.error('Error updating task status:', error);
            this.showMessage('Error updating task status', 'error');
        }
    }

    setupEventListeners() {
        console.log('Tasks initialized for user:', this.currentUser.name);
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

// Initialize task manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.taskManager = new TaskManager();
});

