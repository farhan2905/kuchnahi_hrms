class DailyUpdatesManager {
    constructor() {
        this.baseURL = 'http://localhost:8080/hrms/backend/api';
        this.currentUser = null;
        this.updates = [];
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

        // Load updates
        await this.loadUpdates();

        // Setup event listeners
        this.setupEventListeners();
    }

    loadUserData() {
        document.getElementById('user-name').textContent = this.currentUser.name;
        document.getElementById('user-email').textContent = this.currentUser.email;
        
        // Update profile avatar with initials
        this.updateProfileAvatar(this.currentUser.name);

        // Pre-fill form with user data
        document.getElementById('update-name').value = this.currentUser.name;
        document.getElementById('update-email').value = this.currentUser.email;
        
        // Set today's date as default
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('update-date').value = today;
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

        const menuItems = this.currentUser.role === 'admin' ? this.getAdminMenuItems() : this.getEmployeeMenuItems();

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

        // Special handling for daily updates pages based on user role
        if (page === 'daily-updates' || page === 'daily-updates-admin') {
            if (page === 'daily-updates-admin' && this.currentUser.role === 'admin') {
                return currentPath.includes('daily-updates-admin.html');
            } else if (page === 'daily-updates' && this.currentUser.role === 'employee') {
                return currentPath.includes('daily-updates.html') && !currentPath.includes('daily-updates-admin.html');
            }
            return false;
        }

        // Regular page checks
        if (page === 'dashboard' && currentPath.includes('dashboard.html')) return true;
        if (page === 'employees' && currentPath.includes('employees.html')) return true;
        if (page === 'attendance' && currentPath.includes('attendance.html')) return true;
        if (page === 'tasks' && currentPath.includes('tasks.html')) return true;
        if (page === 'leave-requests' && currentPath.includes('leave-requests.html')) return true;
        if (page === 'reports' && currentPath.includes('reports.html')) return true;
        if (page === 'assign-tasks' && currentPath.includes('assign-tasks.html')) return true;
        if (page === 'leave-management' && currentPath.includes('leave-management.html')) return true;
        if (page === 'attendance-all' && currentPath.includes('all-attendance.html')) return true;

        return false;
    }

    navigateTo(page) {
        const pageMap = {
            'employees': '/hrms/frontend/pages/employees.html',
            'reports': '/hrms/frontend/pages/reports.html',
            'assign-tasks': '/hrms/frontend/pages/assign-tasks.html',
            'leave-management': '/hrms/frontend/pages/leave-management.html',
            'attendance-all': '/hrms/frontend/pages/all-attendance.html',
            'daily-updates-admin': '/hrms/frontend/pages/daily-updates-admin.html',
            'attendance': '/hrms/frontend/pages/attendance.html',
            'tasks': '/hrms/frontend/pages/tasks.html',
            'daily-updates': '/hrms/frontend/pages/daily-updates.html',
            'leave-request': '/hrms/frontend/pages/leave-requests.html',
            'dashboard': '/hrms/frontend/pages/dashboard.html'
        };

        const targetPage = pageMap[page];
        if (targetPage) {
            window.location.href = targetPage;
        } else {
            this.showMessage(`Page ${page} not found`, 'error');
        }
    }

    async loadUpdates() {
        try {
            const response = await fetch(`${this.baseURL}/daily-updates.php?action=my_updates`);
            const result = await response.json();

            if (result.success) {
                this.updates = result.updates || [];
                this.displayUpdates();
            } else {
                this.showMessage('Error loading updates', 'error');
                // Fallback to mock data for demo purposes
                this.updates = this.getMockUpdates();
                this.displayUpdates();
            }
        } catch (error) {
            console.error('Error loading updates:', error);
            this.showMessage('Error loading updates', 'error');
            // Fallback to mock data for demo purposes
            this.updates = this.getMockUpdates();
            this.displayUpdates();
        }
    }

    getMockUpdates() {
        return [
            {
                id: 1,
                name: this.currentUser.name,
                email: this.currentUser.email,
                date: '2025-12-10',
                task_header: 'Completed Attendance Module',
                task_description: 'Successfully implemented the attendance tracking system with unlimited check-in/check-out functionality. Added proper validation and error handling. The system now supports multiple attendance entries per day and maintains a complete history.',
                created_at: '2025-12-10T16:30:00'
            },
            {
                id: 2,
                name: this.currentUser.name,
                email: this.currentUser.email,
                date: '2025-12-09',
                task_header: 'Task Management System Development',
                task_description: 'Worked on the task management module including status tracking, priority levels, and filtering functionality. Implemented responsive design and modal dialogs for task details.',
                created_at: '2025-12-09T17:45:00'
            },
            {
                id: 3,
                name: this.currentUser.name,
                email: this.currentUser.email,
                date: '2025-12-08',
                task_header: 'UI/UX Improvements',
                task_description: 'Enhanced the user interface with profile avatars, improved color schemes, and better responsive design. Added loading animations and better error messaging throughout the application.',
                created_at: '2025-12-08T15:20:00'
            },
            {
                id: 4,
                name: this.currentUser.name,
                email: this.currentUser.email,
                date: '2025-12-07',
                task_header: 'Database Schema Updates',
                task_description: 'Updated the database structure to support multiple attendance entries per day. Modified the attendance API to handle unlimited check-in/check-out cycles while maintaining data integrity.',
                created_at: '2025-12-07T14:15:00'
            },
            {
                id: 5,
                name: this.currentUser.name,
                email: this.currentUser.email,
                date: '2025-12-06',
                task_header: 'Security Enhancements',
                task_description: 'Implemented additional security measures including input validation, SQL injection prevention, and enhanced session management. Updated authentication middleware for better protection.',
                created_at: '2025-12-06T16:00:00'
            }
        ];
    }

    displayUpdates() {
        const container = document.getElementById('updates-container');
        
        if (this.updates.length === 0) {
            container.innerHTML = '<p>No daily updates found.</p>';
            return;
        }

        let html = '<div class="updates-list">';

        // Sort updates by date (newest first)
        const sortedUpdates = [...this.updates].sort((a, b) => new Date(b.date) - new Date(a.date));

        sortedUpdates.forEach(update => {
            html += this.createUpdateItem(update);
        });

        html += '</div>';
        container.innerHTML = html;
    }

    createUpdateItem(update) {
        const createdDate = new Date(update.created_at);
        const formattedDate = createdDate.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
        const formattedTime = createdDate.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
        });

        return `
            <div class="update-item">
                <div class="update-header">
                    <div class="update-title">${update.task_header}</div>
                    <div class="update-meta">${formattedDate} at ${formattedTime}</div>
                </div>
                <div class="update-description">
                    ${update.task_description}
                </div>
            </div>
        `;
    }

    async submitUpdate(event) {
        event.preventDefault();
         
        const formData = new FormData(event.target);
        const updateData = {
            name: formData.get('name'),
            email: formData.get('email'),
            date: formData.get('date'),
            task_header: formData.get('task_header'),
            task_description: formData.get('task_description'),
            user_id: this.currentUser.id,
            created_at: new Date().toISOString()
        };

        try {
            // Send data to backend API
            const response = await fetch(`${this.baseURL}/daily-updates.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'create',
                    ...updateData
                })
            });

            const result = await response.json();

            if (result.success) {
                // Reload updates to reflect the new submission
                await this.loadUpdates();
                
                // Reset form
                event.target.reset();
                
                // Re-populate user data and date
                document.getElementById('update-name').value = this.currentUser.name;
                document.getElementById('update-email').value = this.currentUser.email;
                const today = new Date().toISOString().split('T')[0];
                document.getElementById('update-date').value = today;
                
                this.showMessage('Daily update submitted successfully!', 'success');
            } else {
                this.showMessage(result.message || 'Error submitting daily update', 'error');
            }
             
        } catch (error) {
            console.error('Error submitting update:', error);
            this.showMessage('Error submitting daily update', 'error');
        }
    }

    setupEventListeners() {
        // Form validation - remove minimum character requirement
        const form = document.getElementById('daily-update-form');
        const taskDescription = document.getElementById('update-task-description');
        
        taskDescription.addEventListener('input', function() {
            // No minimum character requirement - can be empty or any length
            this.setCustomValidity('');
        });

        console.log('Daily updates initialized for user:', this.currentUser.name);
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

// Initialize daily updates manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.dailyUpdatesManager = new DailyUpdatesManager();
});
