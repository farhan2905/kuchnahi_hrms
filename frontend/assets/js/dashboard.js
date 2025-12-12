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

        // Load navigation menu
        this.loadNavigationMenu();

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
            { icon: '📝', text: 'Daily Updates', page: 'daily-updates' },
            { icon: '📋', text: 'All Daily Updates', page: 'daily-updates-admin' }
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
        // Simple check based on current URL
        const currentPath = window.location.pathname;
        if (page === 'dashboard' && currentPath.includes('dashboard.html')) return true;
        if (page === 'employees' && currentPath.includes('employees.html')) return true;
        if (page === 'attendance' && currentPath.includes('attendance.html')) return true;
        if (page === 'tasks' && currentPath.includes('tasks.html')) return true;
        if (page === 'daily-updates' && currentPath.includes('daily-updates.html')) return true;
        if (page === 'leave-requests' && currentPath.includes('leave-requests.html')) return true;
        // Add more checks as needed
        return false;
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
                styleClass: 'card-blue',
                onClick: () => this.navigateTo('employees')
            },
            {
                icon: '📊',
                title: 'Reports',
                description: 'View attendance and productivity reports',
                styleClass: 'card-green',
                onClick: () => this.navigateTo('reports')
            },
            {
                icon: '➕',
                title: 'Assign Tasks',
                description: 'Create and assign tasks to employees',
                styleClass: 'card-purple',
                onClick: () => this.navigateTo('assign-tasks')
            },
            {
                icon: '🏖️',
                title: 'Leave Management',
                description: 'Approve or reject leave requests',
                styleClass: 'card-orange',
                onClick: () => this.navigateTo('leave-management')
            },
            {
                icon: '🕒',
                title: 'All Attendance',
                description: 'View all employees\' attendance records',
                styleClass: 'card-teal',
                onClick: () => this.navigateTo('attendance-all')
            },
            {
                icon: '📝',
                title: 'Daily Updates',
                description: 'View all employee daily updates',
                styleClass: 'card-pink',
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
                styleClass: 'card-teal',
                onClick: () => this.navigateTo('attendance')
            },
            {
                icon: '📋',
                title: 'Tasks',
                description: 'View and manage your assigned tasks',
                styleClass: 'card-purple',
                onClick: () => this.navigateTo('tasks')
            },
            {
                icon: '📝',
                title: 'Daily Updates',
                description: 'Submit and view your daily progress reports',
                styleClass: 'card-pink',
                onClick: () => this.navigateTo('daily-updates')
            },
            {
                icon: '🏖️',
                title: 'Leave Request',
                description: 'Submit leave requests',
                styleClass: 'card-orange',
                onClick: () => this.navigateTo('leave-request')
            }
        ];

        employeeCards.forEach(card => this.createCard(container, card));
    }

    createCard(container, cardData) {
        const card = document.createElement('div');
        card.className = `card ${cardData.styleClass || ''}`;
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
