class AllAttendance {
    constructor() {
        this.baseURL = '/hrms/backend/api';
        this.currentUser = null;
        this.employees = [];
        this.attendanceRecords = [];
        this.filteredRecords = [];
        this.attendanceSummary = {};
        this.init();
    }

    async init() {
        // Check authentication
        this.currentUser = auth.requireAuth();
        const adminRoles = ['owner', 'partner', 'cto', 'tl', 'admin'];
        if (!this.currentUser || !adminRoles.includes(this.currentUser.role)) {
            window.location.href = 'login.html';
            return;
        }

        // Load user data
        this.loadUserData();

        // Load navigation menu
        this.loadNavigationMenu();

        // Load employees for filter
        await this.loadEmployees();

        // Load attendance records
        await this.loadAttendanceRecords();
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

        const menuItems = user.role === 'admin' ? this.getAdminMenuItems() : this.getEmployeeMenuItems();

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
        return page === 'attendance-all';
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
                this.employees = data.employees;
                this.populateEmployeeFilter();
            } else {
                this.showMessage('Error loading employees', 'error');
            }
        } catch (error) {
            console.error('Error loading employees:', error);
            this.showMessage('Error loading employees', 'error');
        }
    }

    async loadAttendanceRecords() {
        try {
            const response = await fetch(`${this.baseURL}/attendance.php?action=all`);
            const data = await response.json();

            if (data.success) {
                // Process attendance records to add computed fields
                this.attendanceRecords = (data.attendance || []).map(record => {
                    // Calculate status
                    let status = 'absent';
                    if (record.check_in) {
                        status = 'present';
                        if (record.check_out) {
                            // Calculate work hours
                            const checkInTime = new Date(`2000-01-01 ${record.check_in}`);
                            const checkOutTime = new Date(`2000-01-01 ${record.check_out}`);
                            const diffMs = checkOutTime - checkInTime;
                            const diffHours = diffMs / (1000 * 60 * 60);
                            record.work_hours = diffHours.toFixed(2) + ' hours';
                        } else {
                            record.work_hours = 'In progress';
                        }
                    } else {
                        record.work_hours = '-';
                    }

                    // Set employee name/email and location
                    record.employee_name = record.name;
                    record.employee_email = record.email;
                    record.location = 'Office';

                    return record;
                });

                this.filteredRecords = [...this.attendanceRecords];
                this.calculateFilteredSummary();  // Compute and display summary
                this.displayAttendanceRecords();
            } else {
                console.warn('API returned success=false:', data.message);
                this.displayNoAttendance();
            }
        } catch (error) {
            console.error('Error loading attendance records:', error);
            // Don't show error message, just empty state
            this.displayNoAttendance();
        }
    }

    populateEmployeeFilter() {
        const select = document.getElementById('employee-filter');
        select.innerHTML = '<option value="all">All Employees</option>';

        this.employees.forEach(employee => {
            const option = document.createElement('option');
            option.value = employee.id;
            option.textContent = `${employee.name} (${employee.email})`;
            select.appendChild(option);
        });
    }

    filterAttendance() {
        const employeeFilter = document.getElementById('employee-filter').value;
        const monthFilter = document.getElementById('month-filter').value;
        const statusFilter = document.getElementById('status-filter').value;

        this.filteredRecords = this.attendanceRecords.filter(record => {
            // Filter by employee
            if (employeeFilter !== 'all' && record.user_id != employeeFilter) {
                return false;
            }

            // Filter by month
            if (monthFilter) {
                const recordDate = new Date(record.date);
                const filterYear = parseInt(monthFilter.split('-')[0]);
                const filterMonth = parseInt(monthFilter.split('-')[1]) - 1; // JS months are 0-based

                if (recordDate.getFullYear() !== filterYear || recordDate.getMonth() !== filterMonth) {
                    return false;
                }
            }

            // Filter by status
            if (statusFilter !== 'all' && record.status !== statusFilter) {
                return false;
            }

            return true;
        });

        this.displayAttendanceRecords();
        this.calculateFilteredSummary();
    }

    calculateFilteredSummary() {
        // Calculate summary based on filtered records
        let presentCount = 0, absentCount = 0, lateCount = 0, halfDayCount = 0;

        this.filteredRecords.forEach(record => {
            switch (record.status) {
                case 'present':
                    presentCount++;
                    break;
                case 'absent':
                    absentCount++;
                    break;
                case 'late':
                    lateCount++;
                    break;
                case 'half_day':
                    halfDayCount++;
                    break;
            }
        });

        this.displayAttendanceSummary({
            present: presentCount,
            absent: absentCount,
            late: lateCount,
            half_day: halfDayCount,
            total: this.filteredRecords.length
        });
    }

    displayAttendanceSummary(overrideSummary = null) {
        const summary = overrideSummary || this.attendanceSummary;
        const container = document.getElementById('attendance-summary');
        container.innerHTML = '';

        if (summary.total > 0) {
            container.innerHTML = `
                <div class="summary-card">
                    <div class="summary-number">${summary.present || 0}</div>
                    <div class="summary-label">Present</div>
                </div>
                <div class="summary-card">
                    <div class="summary-number">${summary.absent || 0}</div>
                    <div class="summary-label">Absent</div>
                </div>
                <div class="summary-card">
                    <div class="summary-number">${summary.late || 0}</div>
                    <div class="summary-label">Late</div>
                </div>
                <div class="summary-card">
                    <div class="summary-number">${summary.half_day || 0}</div>
                    <div class="summary-label">Half Day</div>
                </div>
            `;
        } else {
            container.innerHTML = '<div class="summary-loading">No attendance data available</div>';
        }
    }

    displayAttendanceRecords() {
        const container = document.getElementById('attendance-container');

        if (this.filteredRecords.length === 0) {
            this.displayNoAttendance();
            return;
        }

        let html = '';
        this.filteredRecords.forEach(record => {
            const date = new Date(record.date).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                weekday: 'short'
            });

            const statusClass = `status-${record.status}`;

            html += `
                <div class="attendance-item">
                    <div class="attendance-header">
                        <div class="attendance-employee-info">
                            <div class="attendance-employee-name">${record.employee_name}</div>
                            <div class="attendance-employee-email">${record.employee_email}</div>
                        </div>
                        <div class="attendance-meta">
                            <span class="attendance-date">${date}</span>
                        </div>
                    </div>
                    <div class="attendance-status ${statusClass}">${record.status.replace('_', ' ').toUpperCase()}</div>
                    <div class="attendance-details">
                        <div class="attendance-detail">
                            <div class="detail-label">CHECK IN</div>
                            <div class="detail-value">${record.check_in || 'N/A'}</div>
                        </div>
                        <div class="attendance-detail">
                            <div class="detail-label">CHECK OUT</div>
                            <div class="detail-value">${record.check_out || 'N/A'}</div>
                        </div>
                        <div class="attendance-detail">
                            <div class="detail-label">WORK HOURS</div>
                            <div class="detail-value">${record.work_hours || 'N/A'}</div>
                        </div>
                        <div class="attendance-detail">
                            <div class="detail-label">LOCATION</div>
                            <div class="detail-value">${record.location || 'Office'}</div>
                        </div>
                    </div>
                </div>
            `;
        });

        container.innerHTML = html;
    }

    displayNoAttendance() {
        const container = document.getElementById('attendance-container');
        container.innerHTML = '<div class="no-attendance">No attendance records found with the selected filters.</div>';
    }

    async exportToExcel() {
        if (this.filteredRecords.length === 0) {
            this.showMessage('No data to export', 'warning');
            return;
        }

        try {
            // Create CSV content
            let csvContent = 'Employee Name,Email,Date,Status,Check In,Check Out,Work Hours,Location\n';

            this.filteredRecords.forEach(record => {
                const date = new Date(record.date).toLocaleDateString('en-US');
                csvContent += `"${record.employee_name}","${record.employee_email}","${date}","${record.status}","${record.check_in || ''}","${record.check_out || ''}","${record.work_hours || ''}","${record.location || 'Office'}"\n`;
            });

            // Create and download file
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', `all-attendance-${new Date().toISOString().split('T')[0]}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            this.showMessage('Excel file downloaded successfully!', 'success');

        } catch (error) {
            console.error('Export error:', error);
            this.showMessage('Error exporting data', 'error');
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
    window.allAttendance = new AllAttendance();
});

