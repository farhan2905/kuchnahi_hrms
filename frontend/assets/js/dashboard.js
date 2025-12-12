class DashboardManager {
    constructor() {
        this.baseURL = 'http://localhost:8080/hrms/backend/api';
        this.currentUser = null;
        this.init();
    }

    async init() {
        // Check authentication
        this.currentUser = auth.requireAuth();
        if (!this.currentUser) return;

        // Load user data
        await this.loadUserData();
        
        // Load dashboard cards based on role
        this.loadDashboardCards();
        
        // Setup event listeners
        this.setupEventListeners();
    }

    async loadUserData() {
        try {
            // Update user info in sidebar
            document.getElementById('user-name').textContent = this.currentUser.name;
            document.getElementById('user-email').textContent = this.currentUser.email;
            
            // Update profile avatar with initials
            this.updateProfileAvatar(this.currentUser.name);
            
            // Update dashboard title
            const title = document.getElementById('dashboard-title');
            title.textContent = this.currentUser.role === 'admin' ? 'Admin Dashboard' : 'Employee Dashboard';
        } catch (error) {
            console.error('Error loading user data:', error);
            this.showMessage('Error loading user data', 'error');
        }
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

    loadDashboardCards() {
        const cardsContainer = document.getElementById('dashboard-cards');
        cardsContainer.innerHTML = '';

        if (this.currentUser.role === 'admin') {
            this.loadAdminCards(cardsContainer);
        } else {
            this.loadEmployeeCards(cardsContainer);
        }
    }

    loadAdminCards(container) {
        const adminCards = [
            {
                icon: '👥',
                title: 'Employee Management',
                description: 'Manage employees and accounts',
                onClick: () => this.navigateTo('employees')
            },
            {
                icon: '📊',
                title: 'Reports',
                description: 'View attendance and productivity reports',
                onClick: () => this.navigateTo('reports')
            },
            {
                icon: '➕',
                title: 'Assign Tasks',
                description: 'Create and assign tasks to employees',
                onClick: () => this.navigateTo('assign-tasks')
            },
            {
                icon: '🏖️',
                title: 'Leave Management',
                description: 'Approve or reject leave requests',
                onClick: () => this.navigateTo('leave-management')
            },
            {
                icon: '🕒',
                title: 'All Attendance',
                description: 'View all employees\' attendance records',
                onClick: () => this.navigateTo('attendance-all')
            },
            {
                icon: '📝',
                title: 'Daily Updates',
                description: 'View all employee daily updates',
                onClick: () => this.navigateTo('daily-updates-admin')
            }
        ];

        adminCards.forEach(card => this.createCard(container, card));
    }

    loadEmployeeCards(container) {
        const employeeCards = [
            {
                icon: '🕒',
                title: 'Attendance',
                description: 'Track your check-in and check-out times',
                onClick: () => this.navigateTo('attendance')
            },
            {
                icon: '📋',
                title: 'Tasks',
                description: 'View and manage your assigned tasks',
                onClick: () => this.navigateTo('tasks')
            },
            {
                icon: '📝',
                title: 'Daily Updates',
                description: 'Submit and view your daily progress reports',
                onClick: () => this.navigateTo('daily-updates')
            },
            {
                icon: '🏖️',
                title: 'Leave Request',
                description: 'Submit leave requests',
                onClick: () => this.navigateTo('leave-request')
            }
        ];

        employeeCards.forEach(card => this.createCard(container, card));
    }

    createCard(container, cardData) {
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
            <div class="card-icon">${cardData.icon}</div>
            <div class="card-title">${cardData.title}</div>
            <div class="card-description">${cardData.description}</div>
        `;
        card.addEventListener('click', cardData.onClick);
        container.appendChild(card);
    }

    navigateTo(page) {
        // Navigate to different pages
        const pageMap = {
            'employees': '../pages/employees.html',
            'reports': '../pages/reports.html',
            'assign-tasks': '../pages/assign-tasks.html',
            'leave-management': '../pages/leave-management.html',
            'attendance-all': '../pages/attendance-all.html',
            'daily-updates-admin': '../pages/daily-updates-admin.html',
            'attendance': '../pages/attendance.html',
            'tasks': '../pages/tasks.html',
            'daily-updates': '../pages/daily-updates.html',
            'leave-request': '../pages/leave-requests.html'
        };

        const targetPage = pageMap[page];
        if (targetPage) {
            window.location.href = targetPage;
        } else {
            this.showMessage(`Page ${page} not found`, 'error');
        }
    }

    setupEventListeners() {
        // Add any global event listeners here
        console.log('Dashboard initialized for user:', this.currentUser.name);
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

    async loadContent(content) {
        const contentArea = document.querySelector('.content-area');
        contentArea.innerHTML = '<div class="loading"></div> Loading...';

        try {
            // This would typically load content via API
            // For now, we'll just show a placeholder
            contentArea.innerHTML = `<h2>${content}</h2><p>Content for ${content} would be loaded here.</p>`;
        } catch (error) {
            console.error('Error loading content:', error);
            this.showMessage('Error loading content', 'error');
            contentArea.innerHTML = '<p>Error loading content. Please try again.</p>';
        }
    }
}

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new DashboardManager();
});
