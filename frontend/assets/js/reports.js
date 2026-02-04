class Reports {
    constructor() {
        this.baseURL = '/hrms/backend/api';
        this.currentUser = null;
        this.currentReport = null;
        this.attendanceMonth = '';
        this.leaveMonth = '';
        this.taskMonth = '';
        this.init();
    }

    async init() {
        // Check authentication
        this.currentUser = auth.requireAuth();

        // Allow owner, partner, cto, tl, and admin to access reports
        const adminRoles = ['owner', 'partner', 'cto', 'tl', 'admin'];
        if (!this.currentUser || !adminRoles.includes(this.currentUser.role)) {
            window.location.href = 'login.html';
            return;
        }

        // Load user data
        this.loadUserData();

        // Load navigation menu
        this.loadNavigationMenu();

        // Setup default dates
        this.setupDefaultDates();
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
        return page === 'reports';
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

    setupDefaultDates() {
        const now = new Date();
        const currentMonth = now.toISOString().slice(0, 7); // YYYY-MM format

        document.getElementById('attendance-month').value = currentMonth;
        document.getElementById('leave-month').value = currentMonth;
        document.getElementById('task-month').value = currentMonth;

        this.attendanceMonth = currentMonth;
        this.leaveMonth = currentMonth;
        this.taskMonth = currentMonth;
    }

    setAttendanceMonth() {
        this.attendanceMonth = document.getElementById('attendance-month').value;
    }

    setLeaveMonth() {
        this.leaveMonth = document.getElementById('leave-month').value;
    }

    setTaskMonth() {
        this.taskMonth = document.getElementById('task-month').value;
    }

    async generateEmployeeReport() {
        try {
            this.showReportLoading();
            const response = await fetch(`${this.baseURL}/reports.php?action=employee_report`);
            const data = await response.json();

            if (data.success) {
                this.displayEmployeeReport(data);
            } else {
                this.showMessage('Error generating employee report', 'error');
                this.clearReportDisplay();
            }
        } catch (error) {
            console.error('Error generating employee report:', error);
            this.showMessage('Error generating employee report', 'error');
            this.clearReportDisplay();
        }
    }

    async generateAttendanceReport() {
        try {
            this.showReportLoading();
            const response = await fetch(`${this.baseURL}/reports.php?action=attendance_report&month=${this.attendanceMonth}`);
            const data = await response.json();

            if (data.success) {
                this.displayAttendanceReport(data);
            } else {
                this.showMessage('Error generating attendance report', 'error');
                this.clearReportDisplay();
            }
        } catch (error) {
            console.error('Error generating attendance report:', error);
            this.showMessage('Error generating attendance report', 'error');
            this.clearReportDisplay();
        }
    }

    async generateLeaveReport() {
        try {
            this.showReportLoading();
            const response = await fetch(`${this.baseURL}/reports.php?action=leave_report&month=${this.leaveMonth}`);
            const data = await response.json();

            if (data.success) {
                this.displayLeaveReport(data);
            } else {
                this.showMessage('Error generating leave report', 'error');
                this.clearReportDisplay();
            }
        } catch (error) {
            console.error('Error generating leave report:', error);
            this.showMessage('Error generating leave report', 'error');
            this.clearReportDisplay();
        }
    }

    async generateTaskReport() {
        try {
            this.showReportLoading();
            const response = await fetch(`${this.baseURL}/reports.php?action=task_report&month=${this.taskMonth}`);
            const data = await response.json();

            if (data.success) {
                this.displayTaskReport(data);
            } else {
                this.showMessage('Error generating task report', 'error');
                this.clearReportDisplay();
            }
        } catch (error) {
            console.error('Error generating task report:', error);
            this.showMessage('Error generating task report', 'error');
            this.clearReportDisplay();
        }
    }

    async generateTodayTasksReport() {
        try {
            this.showReportLoading();
            const response = await fetch(`${this.baseURL}/reports.php?action=today_tasks`);
            const data = await response.json();

            if (data.success) {
                this.displayTodayTasksReport(data);
            } else {
                this.showMessage('Error generating today\'s tasks report', 'error');
                this.clearReportDisplay();
            }
        } catch (error) {
            console.error('Error generating today\'s tasks report:', error);
            this.showMessage('Error generating today\'s tasks report', 'error');
            this.clearReportDisplay();
        }
    }

    showReportLoading() {
        const container = document.getElementById('report-display');
        container.innerHTML = '<div class="loading">Generating report...</div>';
    }

    clearReportDisplay() {
        const container = document.getElementById('report-display');
        container.innerHTML = '<p class="no-report">Select a report type above to generate and view results.</p>';
    }

    displayEmployeeReport(data) {
        const container = document.getElementById('report-display');
        const employees = data.employees || [];

        let html = '<div class="report-results">';
        html += '<h3>Employee Report</h3>';
        html += '<div class="report-summary">';
        html += `<div class="summary-card"><div class="summary-number">${data.total_employees || 0}</div><div class="summary-label">Total Employees</div></div>`;
        html += `<div class="summary-card"><div class="summary-number">${data.total_admins || 0}</div><div class="summary-label">Administrators</div></div>`;
        html += `<div class="summary-card"><div class="summary-number">${data.total_regular || 0}</div><div class="summary-label">Regular Employees</div></div>`;
        html += `<div class="summary-card"><div class="summary-number">${data.new_employees || 0}</div><div class="summary-label">New This Month</div></div>`;
        html += '</div>';

        if (employees.length > 0) {
            html += '<h4>Employee Details</h4>';
            html += '<div class="report-table"><table>';
            html += '<thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Department</th><th>Join Date</th></tr></thead>';
            html += '<tbody>';

            employees.forEach(emp => {
                const joinDate = emp.created_at ? new Date(emp.created_at).toLocaleDateString('en-US') : 'N/A';
                html += `<tr>
                    <td>${emp.name}</td>
                    <td>${emp.email}</td>
                    <td>${emp.role}</td>
                    <td>${emp.department || 'N/A'}</td>
                    <td>${joinDate}</td>
                </tr>`;
            });

            html += '</tbody></table></div>';
        }

        html += '<div class="export-actions">';
        html += '<button class="btn btn-primary" onclick="reports.exportReport(\'employee\')">Export to Excel</button>';
        html += '</div>';

        html += '</div>';

        container.innerHTML = html;
    }

    displayAttendanceReport(data) {
        const container = document.getElementById('report-display');
        const stats = data.stats || {};

        let html = '<div class="report-results">';
        html += `<h3>Attendance Report - ${this.attendanceMonth}</h3>`;
        html += '<div class="report-summary">';
        html += `<div class="summary-card"><div class="summary-number">${stats.total_present || 0}</div><div class="summary-label">Present Days</div></div>`;
        html += `<div class="summary-card"><div class="summary-number">${stats.total_absent || 0}</div><div class="summary-label">Absent Days</div></div>`;
        html += `<div class="summary-card"><div class="summary-number">${stats.total_late || 0}</div><div class="summary-label">Late Arrivals</div></div>`;
        html += `<div class="summary-card"><div class="summary-number">${(stats.average_attendance || 0).toFixed(1)}%</div><div class="summary-label">Avg Attendance</div></div>`;
        html += '</div>';

        html += '<div class="export-actions">';
        html += '<button class="btn btn-primary" onclick="reports.exportReport(\'attendance\')">Export to Excel</button>';
        html += '</div>';

        html += '</div>';

        container.innerHTML = html;
    }

    displayLeaveReport(data) {
        const container = document.getElementById('report-display');
        const stats = data.stats || {};

        let html = '<div class="report-results">';
        html += `<h3>Leave Report - ${this.leaveMonth}</h3>`;
        html += '<div class="report-summary">';
        html += `<div class="summary-card"><div class="summary-number">${stats.total_requests || 0}</div><div class="summary-label">Total Requests</div></div>`;
        html += `<div class="summary-card"><div class="summary-number">${stats.approved_requests || 0}</div><div class="summary-label">Approved</div></div>`;
        html += `<div class="summary-card"><div class="summary-number">${stats.pending_requests || 0}</div><div class="summary-label">Pending</div></div>`;
        html += `<div class="summary-card"><div class="summary-number">${stats.rejected_requests || 0}</div><div class="summary-label">Rejected</div></div>`;
        html += '</div>';

        html += '<div class="export-actions">';
        html += '<button class="btn btn-primary" onclick="reports.exportReport(\'leave\')">Export to Excel</button>';
        html += '</div>';

        html += '</div>';

        container.innerHTML = html;
    }

    displayTaskReport(data) {
        const container = document.getElementById('report-display');
        const stats = data.stats || {};

        let html = '<div class="report-results">';
        html += `<h3>Task Report - ${this.taskMonth}</h3>`;
        html += '<div class="report-summary">';
        html += `<div class="summary-card"><div class="summary-number">${stats.total_tasks || 0}</div><div class="summary-label">Total Tasks</div></div>`;
        html += `<div class="summary-card"><div class="summary-number">${stats.completed_tasks || 0}</div><div class="summary-label">Completed</div></div>`;
        html += `<div class="summary-card"><div class="summary-number">${stats.pending_tasks || 0}</div><div class="summary-label">Pending</div></div>`;
        html += `<div class="summary-card"><div class="summary-number">${stats.in_progress_tasks || 0}</div><div class="summary-label">In Progress</div></div>`;
        html += '</div>';

        html += '<div class="export-actions">';
        html += '<button class="btn btn-primary" onclick="reports.exportReport(\'task\')">Export to Excel</button>';
        html += '</div>';

        html += '</div>';

        container.innerHTML = html;
    }

    displayTodayTasksReport(data) {
        const container = document.getElementById('report-display');
        const stats = data.stats || {};
        const tasks = data.tasks || [];
        const employeeStats = data.employee_stats || [];
        const today = data.date || new Date().toISOString().split('T')[0];

        let html = '<div class="report-results">';
        html += `<h3>Today's Tasks - ${new Date(today).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</h3>`;

        html += '<div class="report-summary">';
        html += `<div class="summary-card"><div class="summary-number">${stats.assigned_today || 0}</div><div class="summary-label">Assigned Today</div></div>`;
        html += `<div class="summary-card"><div class="summary-number">${stats.completed_today || 0}</div><div class="summary-label">Completed Today</div></div>`;
        html += `<div class="summary-card"><div class="summary-number">${stats.pending || 0}</div><div class="summary-label">Pending</div></div>`;
        html += `<div class="summary-card"><div class="summary-number">${stats.total_active || 0}</div><div class="summary-label">Total Active</div></div>`;
        html += '</div>';

        // Employee-wise breakdown
        if (employeeStats.length > 0) {
            html += '<h4>Employee-wise Tasks</h4>';
            html += '<div class="report-table"><table>';
            html += '<thead><tr><th>Employee</th><th>Email</th><th>Assigned</th><th>Completed Today</th><th>Pending</th></tr></thead>';
            html += '<tbody>';

            employeeStats.forEach(emp => {
                html += `<tr>
                    <td>${emp.name}</td>
                    <td>${emp.email}</td>
                    <td>${emp.total_assigned || 0}</td>
                    <td>${emp.completed_today || 0}</td>
                    <td>${emp.pending || 0}</td>
                </tr>`;
            });

            html += '</tbody></table></div>';
        }

        // Today's tasks list
        if (tasks.length > 0) {
            html += '<h4>Today\'s Task Details</h4>';
            html += '<div class="report-table"><table>';
            html += '<thead><tr><th>Employee</th><th>Task</th><th>Status</th><th>Priority</th><th>Due Date</th></tr></thead>';
            html += '<tbody>';

            tasks.forEach(task => {
                const statusClass = task.status === 'completed' ? 'status-completed' : (task.status === 'in_progress' ? 'status-in-progress' : 'status-pending');
                html += `<tr>
                    <td>${task.employee_name}</td>
                    <td>${task.title}</td>
                    <td><span class="badge ${statusClass}">${task.status.replace('_', ' ').toUpperCase()}</span></td>
                    <td>${task.priority.toUpperCase()}</td>
                    <td>${task.due_date ? new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'N/A'}</td>
                </tr>`;
            });

            html += '</tbody></table></div>';
        } else {
            html += '<p class="no-report">No tasks assigned or completed today.</p>';
        }

        html += '</div>';

        container.innerHTML = html;
    }

    async exportReport(type) {
        try {
            let url = `${this.baseURL}/export.php?type=${type}`;

            // Add month parameter for reports that support it
            if (type !== 'employee') {
                const month = (type === 'attendance' ? this.attendanceMonth :
                    type === 'leave' ? this.leaveMonth :
                        this.taskMonth);
                if (month) {
                    url += `&month=${month}`;
                }
            }

            // Create a temporary link to trigger download
            const link = document.createElement('a');
            link.href = url;
            link.download = `${type}_report.csv`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            this.showMessage(`${type} report exported successfully!`, 'success');
        } catch (error) {
            console.error('Export error:', error);
            this.showMessage('Error exporting report', 'error');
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
    window.reports = new Reports();
});

