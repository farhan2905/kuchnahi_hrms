class MyLeaveBalancesManager {
    constructor() {
        this.baseURL = '/hrms/backend/api';
        this.currentUser = null;
        this.balances = [];
        this.init();
    }

    async init() {
        this.currentUser = auth.requireAuth();
        if (!this.currentUser) return;

        this.loadUserData();
        this.loadNavigationMenu();
        this.setupEventListeners();
        await this.loadBalances();
    }

    loadUserData() {
        document.getElementById('user-name').textContent = this.currentUser.name;
        document.getElementById('user-email').textContent = this.currentUser.email;
        document.getElementById('current-year').textContent = new Date().getFullYear();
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

        const menuItems = this.getEmployeeMenuItems();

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
        return currentPath.includes('my-leave-balances.html');
    }

    navigateTo(page) {
        const pageMap = {
            'dashboard': '/hrms/frontend/pages/dashboard.html',
            'my-salary': '/hrms/frontend/pages/my-salary.html',
            'my-leave-balances': '/hrms/frontend/pages/my-leave-balances.html',
            'attendance': '/hrms/frontend/pages/attendance.html',
            'tasks': '/hrms/frontend/pages/tasks.html',
            'daily-updates': '/hrms/frontend/pages/daily-updates.html',
            'leave-request': '/hrms/frontend/pages/leave-requests.html'
        };
        if (pageMap[page]) {
            window.location.href = pageMap[page];
        }
    }

    async loadBalances() {
        const year = document.getElementById('year-filter').value;

        try {
            const response = await fetch(`${this.baseURL}/leave-balances.php?action=my-balance&year=${year}`);
            const result = await response.json();

            if (result.success) {
                this.balances = result.balances || [];
                this.displayBalances();
                this.displaySummary();
            } else {
                this.showMessage('Error loading leave balances', 'error');
            }
        } catch (error) {
            console.error('Error loading leave balances:', error);
            this.showMessage('Error loading leave balances', 'error');
        }
    }

    displayBalances() {
        const container = document.getElementById('leave-balances-container');
        
        if (this.balances.length === 0) {
            container.innerHTML = `
                <div class="balance-card">
                    <p class="no-balances">No leave balances found for this year.</p>
                    <p>Please contact HR or your administrator to initialize your leave balances.</p>
                </div>
            `;
            return;
        }

        const icons = {
            'Sick Leave': '🏥',
            'Casual Leave': '🏖️',
            'Earned Leave': '📅',
            'Maternity Leave': '👶',
            'Paternity Leave': '👨‍👦',
            'Emergency Leave': '🚨',
            'Compensatory Off': '⏰'
        };

        let html = '<div class="balance-grid">';
        this.balances.forEach(balance => {
            const icon = icons[balance.leave_type_name] || '📋';
            const percentageUsed = balance.total_allowed > 0 
                ? Math.round((balance.used / balance.total_allowed) * 100) 
                : 0;
            
            html += `
                <div class="balance-card">
                    <div class="balance-icon">${icon}</div>
                    <div class="balance-type-name">${balance.leave_type_name}</div>
                    <div class="balance-numbers">
                        <div class="balance-stat">
                            <div class="balance-stat-value">${balance.total_allowed}</div>
                            <div class="balance-stat-label">Total</div>
                        </div>
                        <div class="balance-stat">
                            <div class="balance-stat-value" style="color: #dc3545;">${balance.used}</div>
                            <div class="balance-stat-label">Used</div>
                        </div>
                        <div class="balance-stat">
                            <div class="balance-stat-value" style="color: #28a745;">${balance.remaining}</div>
                            <div class="balance-stat-label">Remaining</div>
                        </div>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${percentageUsed}%"></div>
                    </div>
                </div>
            `;
        });
        html += '</div>';

        container.innerHTML = html;
    }

    displaySummary() {
        const totalAllowed = this.balances.reduce((sum, b) => sum + parseInt(b.total_allowed), 0);
        const totalUsed = this.balances.reduce((sum, b) => sum + parseInt(b.used), 0);
        const totalRemaining = this.balances.reduce((sum, b) => sum + parseInt(b.remaining), 0);
        const leaveTypesCount = this.balances.length;

        const container = document.getElementById('summary-stats');
        container.innerHTML = `
            <div class="stat-card">
                <div class="stat-value">${totalAllowed}</div>
                <div class="stat-label">Total Leave Days</div>
            </div>
            <div class="stat-card">
                <div class="stat-value" style="color: #dc3545;">${totalUsed}</div>
                <div class="stat-label">Days Used</div>
            </div>
            <div class="stat-card">
                <div class="stat-value" style="color: #28a745;">${totalRemaining}</div>
                <div class="stat-label">Days Remaining</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${leaveTypesCount}</div>
                <div class="stat-label">Leave Types</div>
            </div>
        `;
    }

    setupEventListeners() {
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
    window.myLeaveBalances = new MyLeaveBalancesManager();
});
