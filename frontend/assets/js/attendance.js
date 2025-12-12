class AttendanceManager {
    constructor() {
        this.baseURL = 'http://localhost:8080/hrms/backend/api';
        this.currentUser = null;
        this.attendanceData = null;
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

        // Load attendance data
        await this.loadTodayAttendance();
        await this.loadWeekAttendance();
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
            { icon: '📝', text: 'Daily Updates', page: 'daily-updates-admin' }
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
            'dashboard': 'dashboard.html',
            'employees': 'employees.html',
            'reports': 'reports.html',
            'assign-tasks': 'assign-tasks.html',
            'leave-management': 'leave-management.html',
            'attendance-all': 'attendance-all.html',
            'daily-updates-admin': 'daily-updates-admin.html',
            'attendance': 'attendance.html',
            'tasks': 'tasks.html',
            'daily-updates': 'daily-updates.html',
            'leave-request': 'leave-requests.html'
        };

        const targetPage = pageMap[page];
        if (targetPage) {
            window.location.href = targetPage;
        } else {
            this.showMessage(`Page ${page} not found`, 'error');
        }
    }

    async loadTodayAttendance() {
        try {
            const response = await fetch(`${this.baseURL}/attendance.php?action=today`);
            const result = await response.json();

            if (result.success) {
                this.attendanceData = result.attendance;
                this.updateAttendanceStatus(result);
                this.updateActionButtons(result.status);
            } else {
                this.showMessage('Error loading today\'s attendance', 'error');
            }
        } catch (error) {
            console.error('Error loading today\'s attendance:', error);
            this.showMessage('Error loading today\'s attendance', 'error');
        }
    }

    updateAttendanceStatus(result) {
        const statusDiv = document.getElementById('attendance-status');
        
        if (result.attendance && result.status !== 'not_started') {
            const attendance = result.attendance;
            let html = `
                <p><strong>Last Check In:</strong> ${attendance.check_in}</p>
            `;
            
            if (attendance.check_out) {
                html += `<p><strong>Last Check Out:</strong> ${attendance.check_out}</p>`;
                const hours = this.calculateHours(attendance.check_in, attendance.check_out);
                html += `<p><strong>Session Hours:</strong> ${hours} hours</p>`;
            } else {
                html += `<p><strong>Status:</strong> Currently checked in</p>`;
            }
            
            statusDiv.innerHTML = html;
        } else {
            statusDiv.innerHTML = '<p>You haven\'t checked in today</p>';
        }
    }

    updateActionButtons(status) {
        const buttonsDiv = document.getElementById('action-buttons');
        
        if (status === 'not_started') {
            buttonsDiv.innerHTML = `
                <button class="btn btn-success" onclick="attendanceManager.checkIn()">
                    Check In
                </button>
            `;
        } else if (status === 'checked_in') {
            buttonsDiv.innerHTML = `
                <button class="btn btn-danger" onclick="attendanceManager.checkOut()">
                    Check Out
                </button>
            `;
        } else if (status === 'completed') {
            buttonsDiv.innerHTML = `
                <button class="btn btn-success" onclick="attendanceManager.checkIn()">
                    Check In
                </button>
            `;
        }
    }

    async checkIn() {
        try {
            const response = await fetch(`${this.baseURL}/attendance.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'check_in'
                })
            });

            const result = await response.json();

            if (result.success) {
                this.showMessage(result.message, 'success');
                await this.loadTodayAttendance();
            } else {
                this.showMessage(result.message, 'error');
            }
        } catch (error) {
            console.error('Check-in error:', error);
            this.showMessage('Error during check-in', 'error');
        }
    }

    async checkOut() {
        try {
            const response = await fetch(`${this.baseURL}/attendance.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'check_out'
                })
            });

            const result = await response.json();

            if (result.success) {
                this.showMessage(result.message, 'success');
                await this.loadTodayAttendance();
            } else {
                this.showMessage(result.message, 'error');
            }
        } catch (error) {
            console.error('Check-out error:', error);
            this.showMessage('Error during check-out', 'error');
        }
    }

    async loadWeekAttendance() {
        try {
            const response = await fetch(`${this.baseURL}/attendance.php?action=week`);
            const result = await response.json();

            if (result.success) {
                this.displayWeekAttendance(result.attendance);
            } else {
                this.showMessage('Error loading week attendance', 'error');
            }
        } catch (error) {
            console.error('Error loading week attendance:', error);
            this.showMessage('Error loading week attendance', 'error');
        }
    }

    displayWeekAttendance(attendanceRecords) {
        const tableDiv = document.getElementById('week-attendance-table');
        
        if (attendanceRecords.length === 0) {
            tableDiv.innerHTML = '<p>No attendance records for this week.</p>';
            return;
        }

        let tableHTML = `
            <table class="table">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Check In</th>
                        <th>Check Out</th>
                        <th>Total Hours</th>
                    </tr>
                </thead>
                <tbody>
        `;

        attendanceRecords.forEach(record => {
            const date = new Date(record.date).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            });
            
            const checkOut = record.check_out || '-';
            const hours = record.check_in && record.check_out ? 
                this.calculateHours(record.check_in, record.check_out) : '-';

            tableHTML += `
                <tr>
                    <td>${date}</td>
                    <td>${record.check_in}</td>
                    <td>${checkOut}</td>
                    <td>${hours}</td>
                </tr>
            `;
        });

        tableHTML += '</tbody></table>';
        tableDiv.innerHTML = tableHTML;
    }

    calculateHours(checkIn, checkOut) {
        const inTime = new Date(`2000-01-01 ${checkIn}`);
        const outTime = new Date(`2000-01-01 ${checkOut}`);
        const diffMs = outTime - inTime;
        const diffHours = diffMs / (1000 * 60 * 60);
        return diffHours.toFixed(2);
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

// Initialize attendance manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.attendanceManager = new AttendanceManager();
});
