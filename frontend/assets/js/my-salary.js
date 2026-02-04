class MySalaryManager {
    constructor() {
        this.baseURL = '/hrms/backend/api';
        this.currentUser = null;
        this.salaryRecords = [];
        this.init();
    }

    async init() {
        this.currentUser = auth.requireAuth();
        if (!this.currentUser) return;

        this.loadUserData();
        this.loadNavigationMenu();
        this.setupEventListeners();
        await this.loadSalaryRecords();
    }

    loadUserData() {
        document.getElementById('user-name').textContent = this.currentUser.name;
        document.getElementById('user-email').textContent = this.currentUser.email;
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
        return currentPath.includes('my-salary.html');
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

    async loadSalaryRecords() {
        const year = document.getElementById('year-filter').value;
        const month = document.getElementById('month-filter').value;

        try {
            let url = `${this.baseURL}/salary.php?action=my-salary`;
            if (month !== 'all') {
                url += `&month=${month}`;
            }

            const response = await fetch(url);
            const result = await response.json();

            if (result.success) {
                this.salaryRecords = result.salary_records || [];
                this.displaySalaryRecords();
                this.displaySummary();
            } else {
                this.showMessage('Error loading salary records', 'error');
            }
        } catch (error) {
            console.error('Error loading salary records:', error);
            this.showMessage('Error loading salary records', 'error');
        }
    }

    displaySalaryRecords() {
        const container = document.getElementById('salary-records-container');
        
        if (this.salaryRecords.length === 0) {
            container.innerHTML = `
                <div class="salary-card">
                    <p class="no-records">No salary records found.</p>
                    <p>Salary records will appear here once they are added by HR/Admin.</p>
                </div>
            `;
            return;
        }

        let html = '';
        this.salaryRecords.forEach(record => {
            const statusClass = `status-${record.status}`;
            html += `
                <div class="salary-card">
                    <div class="salary-header">
                        <div>
                            <div class="salary-month">${this.formatMonth(record.month)}</div>
                            <small style="color: #666;">Created: ${this.formatDate(record.created_at)}</small>
                        </div>
                        <span class="salary-status ${statusClass}">${record.status}</span>
                    </div>
                    <div class="salary-details">
                        <div class="salary-grid">
                            <div class="salary-item">
                                <div class="salary-type">Basic Salary</div>
                                <div class="salary-value">${this.formatCurrency(record.basic_salary)}</div>
                            </div>
                            <div class="salary-item">
                                <div class="salary-type">Allowances</div>
                                <div class="salary-value">${this.formatCurrency(record.allowances)}</div>
                            </div>
                            <div class="salary-item">
                                <div class="salary-type">Deductions</div>
                                <div class="salary-value salary-deductions">${this.formatCurrency(record.deductions)}</div>
                            </div>
                            <div class="salary-item">
                                <div class="salary-type">Net Salary</div>
                                <div class="salary-value total">${this.formatCurrency(record.net_salary)}</div>
                            </div>
                        </div>
                    </div>
                    ${record.status === 'paid' && record.payment_date ? `
                        <div class="payment-info">
                            <h4>Payment Details</h4>
                            <div class="payment-row">
                                <span>Payment Date:</span>
                                <strong>${this.formatDate(record.payment_date)}</strong>
                            </div>
                            ${record.notes ? `
                                <div class="payment-row">
                                    <span>Notes:</span>
                                    <span>${record.notes}</span>
                                </div>
                            ` : ''}
                        </div>
                    ` : ''}
                </div>
            `;
        });

        container.innerHTML = html;
    }

    displaySummary() {
        const totalEarnings = this.salaryRecords
            .filter(r => r.status === 'paid')
            .reduce((sum, r) => sum + parseFloat(r.net_salary || 0), 0);
        
        const pendingRecords = this.salaryRecords.filter(r => r.status === 'pending').length;
        const totalRecords = this.salaryRecords.length;
        const latestRecord = this.salaryRecords.length > 0 ? this.salaryRecords[0] : null;

        const container = document.getElementById('summary-stats');
        container.innerHTML = `
            <div class="stat-card">
                <div class="stat-icon">💵</div>
                <div class="stat-value">${this.formatCurrency(totalEarnings)}</div>
                <div class="stat-label">Total Paid</div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">📋</div>
                <div class="stat-value">${totalRecords}</div>
                <div class="stat-label">Total Records</div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">⏳</div>
                <div class="stat-value">${pendingRecords}</div>
                <div class="stat-label">Pending</div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">📅</div>
                <div class="stat-value">${latestRecord ? this.formatMonth(latestRecord.month) : 'N/A'}</div>
                <div class="stat-label">Latest Month</div>
            </div>
        `;
    }

    formatMonth(month) {
        const [year, m] = month.split('-');
        const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        return `${months[parseInt(m) - 1]} ${year}`;
    }

    formatDate(dateString) {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }

    formatCurrency(amount) {
        return '₹ ' + parseFloat(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    exportToExcel() {
        const data = this.salaryRecords.map(r => ({
            'Month': this.formatMonth(r.month),
            'Basic Salary': r.basic_salary,
            'Allowances': r.allowances,
            'Deductions': r.deductions,
            'Net Salary': r.net_salary,
            'Status': r.status,
            'Payment Date': r.payment_date ? this.formatDate(r.payment_date) : 'N/A',
            'Created At': this.formatDate(r.created_at)
        }));

        const csv = this.convertToCSV(data);
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `my_salary_${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
    }

    convertToCSV(data) {
        if (data.length === 0) return '';
        const headers = Object.keys(data[0]);
        const rows = data.map(row => headers.map(h => `"${row[h]}"`).join(','));
        return [headers.join(','), ...rows].join('\n');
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
    window.mySalary = new MySalaryManager();
});
