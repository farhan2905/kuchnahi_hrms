class DashboardManager {
    constructor() {
        this.baseURL = '/hrms/backend/api';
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

            // Get user profile data to include profile_image
            let profileImage = this.currentUser.profile_image || null;
            if (!profileImage) {
                // Try to fetch from API if not available in session
                try {
                    const response = await fetch(`${this.baseURL}/auth.php?action=check`);
                    const authData = await response.json();
                    if (authData.authenticated && authData.user.profile_image) {
                        profileImage = authData.user.profile_image;
                        // Update sessionStorage with profile_image
                        this.currentUser.profile_image = profileImage;
                        sessionStorage.setItem('user', JSON.stringify(this.currentUser));
                    }
                } catch (authError) {
                    console.log('Could not fetch profile image:', authError);
                }
            }

            // Update profile avatar with image or initials
            this.updateProfileAvatar(this.currentUser.name, profileImage);

            // Update dashboard title
            const title = document.getElementById('dashboard-title');
            const isAdmin = ['owner', 'partner', 'cto', 'tl', 'admin'].includes(this.currentUser.role);
            title.textContent = isAdmin ? 'Admin Dashboard' : 'Employee Dashboard';
        } catch (error) {
            console.error('Error loading user data:', error);
            this.showMessage('Error loading user data', 'error');
        }
    }

    updateProfileAvatar(name, profileImage) {
        const avatarElement = document.getElementById('profile-avatar');

        if (profileImage) {
            // Show profile image
            avatarElement.innerHTML = `<img src="${this.baseURL.replace('/api', '')}/${profileImage}" alt="Profile Picture" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">`;
        } else {
            // Show initials as placeholder
            const names = name.split(' ');
            let initials = '';

            if (names.length >= 2) {
                initials = names[0][0] + names[names.length - 1][0];
            } else {
                initials = names[0].substring(0, 2);
            }

            avatarElement.innerHTML = `<span id="avatar-initials">${initials.toUpperCase()}</span>`;
        }
    }

    loadNavigationMenu() {
        const navMenu = document.getElementById('nav-menu');
        navMenu.innerHTML = '';

        // Check if user has admin privileges
        const isAdmin = ['owner', 'partner', 'cto', 'tl', 'admin'].includes(this.currentUser.role);
        const menuItems = isAdmin ? this.getAdminMenuItems() : this.getEmployeeMenuItems();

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
        // Simple check based on current URL
        const currentPath = window.location.pathname;

        // Special handling for daily updates pages based on user role
        if (page === 'daily-updates' || page === 'daily-updates-admin') {
            const isAdmin = ['owner', 'partner', 'cto', 'tl', 'admin'].includes(this.currentUser.role);
            if (page === 'daily-updates-admin' && isAdmin) {
                return currentPath.includes('daily-updates-admin.html');
            } else if (page === 'daily-updates' && !isAdmin) {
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
        if (page === 'salary-management' && currentPath.includes('salary-management.html')) return true;
        if (page === 'my-salary' && currentPath.includes('my-salary.html')) return true;
        if (page === 'leave-balances' && currentPath.includes('leave-balances.html')) return true;
        if (page === 'my-leave-balances' && currentPath.includes('my-leave-balances.html')) return true;
        if (page === 'reports' && currentPath.includes('reports.html')) return true;
        if (page === 'assign-tasks' && currentPath.includes('assign-tasks.html')) return true;
        if (page === 'leave-management' && currentPath.includes('leave-management.html')) return true;
        if (page === 'attendance-all' && currentPath.includes('all-attendance.html')) return true;

        return false;
    }

    loadDashboardCards() {
        const cardsContainer = document.getElementById('dashboard-cards');
        cardsContainer.innerHTML = '';

        // Check if user has admin privileges
        const isAdmin = ['owner', 'partner', 'cto', 'tl', 'admin'].includes(this.currentUser.role);

        if (isAdmin) {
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
                icon: '💰',
                title: 'Salary Management',
                description: 'Manage employee salaries and payroll',
                styleClass: 'card-green',
                onClick: () => this.navigateTo('salary-management')
            },
            {
                icon: '📊',
                title: 'Reports',
                description: 'View attendance and productivity reports',
                styleClass: 'card-teal',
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
                icon: '📋',
                title: 'Leave Balances',
                description: 'View and manage employee leave balances',
                styleClass: 'card-yellow',
                onClick: () => this.navigateTo('leave-balances')
            },
            {
                icon: '🕒',
                title: 'All Attendance',
                description: 'View all employee attendance records',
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
                icon: '💰',
                title: 'My Salary',
                description: 'View your salary records and payslips',
                styleClass: 'card-green',
                onClick: () => this.navigateTo('my-salary')
            },
            {
                icon: '📋',
                title: 'Leave Balances',
                description: 'View your leave balances',
                styleClass: 'card-yellow',
                onClick: () => this.navigateTo('my-leave-balances')
            },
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

    setupEventListeners() {
        // Add window resize listener for mobile sidebar
        window.addEventListener('resize', () => this.handleResize());

        // Add any other global event listeners here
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

    // Handle window resize to close sidebar on larger screens
    handleResize() {
        if (window.innerWidth > 768) {
            closeSidebar();
        }
    }
}

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.dashboardManager = new DashboardManager();
});
