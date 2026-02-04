class AuthManager {
    constructor() {
        this.baseURL = '/hrms/backend/api';
        this.init();
    }

    init() {
        const loginForm = document.getElementById('login-form');
        if (loginForm) {
            loginForm.addEventListener('submit', this.handleLogin.bind(this));
        }

        // Check if user is already logged in
        this.checkAuthStatus();
    }

    async handleLogin(event) {
        event.preventDefault();
        
        const formData = new FormData(event.target);
        const email = formData.get('email');
        const password = formData.get('password');
        const loginBtn = document.getElementById('login-btn');
        const errorMessage = document.getElementById('error-message');
        
        // Show loading state
        loginBtn.disabled = true;
        loginBtn.textContent = 'Logging in...';
        errorMessage.style.display = 'none';

        try {
            const response = await fetch(`${this.baseURL}/auth.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'login',
                    email: email,
                    password: password
                }),
                credentials: 'include'
            });

            const result = await response.json();

            if (result.success) {
                // Store user session
                sessionStorage.setItem('user', JSON.stringify(result.user));
                errorMessage.className = 'success-message';
                errorMessage.textContent = result.message;
                errorMessage.style.display = 'block';
                
                // Redirect to dashboard after successful login
                setTimeout(() => {
                    window.location.href = '../pages/dashboard.html';
                }, 1000);
            } else {
                errorMessage.className = 'error-message';
                errorMessage.textContent = result.message;
                errorMessage.style.display = 'block';
            }
        } catch (error) {
            console.error('Login error:', error);
            errorMessage.className = 'error-message';
            errorMessage.textContent = 'An error occurred. Please try again.';
            errorMessage.style.display = 'block';
        } finally {
            // Reset button state
            loginBtn.disabled = false;
            loginBtn.textContent = 'Login';
        }
    }

    async checkAuthStatus() {
        // Only redirect if on login page
        const currentPath = window.location.pathname;
        if (currentPath.includes('login.html') || currentPath === '/' || currentPath.endsWith('/hrms/')) {
            try {
                const response = await fetch(`${this.baseURL}/auth.php?action=check`, {
                    credentials: 'include'
                });
                const result = await response.json();

                if (result.authenticated) {
                    // User is logged in, redirect to dashboard
                    window.location.href = '../pages/dashboard.html';
                }
            } catch (error) {
                console.error('Auth check error:', error);
            }
        }
    }

    async logout() {
        try {
            const response = await fetch(`${this.baseURL}/auth.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'logout'
                }),
                credentials: 'include'
            });

            const result = await response.json();
            
            if (result.success) {
                sessionStorage.removeItem('user');
                window.location.href = '../pages/login.html';
            }
        } catch (error) {
            console.error('Logout error:', error);
            // Force logout on error
            sessionStorage.removeItem('user');
            window.location.href = '../pages/login.html';
        }
    }

    getCurrentUser() {
        const userStr = sessionStorage.getItem('user');
        return userStr ? JSON.parse(userStr) : null;
    }

    requireAuth() {
        const user = this.getCurrentUser();
        if (!user) {
            window.location.href = '../pages/login.html';
            return false;
        }
        return user;
    }

    requireAdmin() {
        const user = this.requireAuth();
        const adminRoles = ['owner', 'partner', 'cto', 'tl', 'admin'];
        if (!adminRoles.includes(user.role)) {
            alert('Access denied. Admin privileges required.');
            window.location.href = '../pages/dashboard.html';
            return false;
        }
        return user;
    }

    hasAdminAccess() {
        const user = this.getCurrentUser();
        if (!user) return false;
        const adminRoles = ['owner', 'partner', 'cto', 'tl', 'admin'];
        return adminRoles.includes(user.role);
    }
}

// Initialize auth manager
const auth = new AuthManager();

// Make auth available globally
window.auth = auth;

// Global functions for mobile sidebar (accessible from HTML onclick)
function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    const body = document.body;
    
    if (sidebar) {
        const isClosed = sidebar.classList.contains('closed');
        
        if (isClosed) {
            sidebar.classList.remove('closed');
            body.classList.add('sidebar-open');
            if (overlay) overlay.classList.add('active');
        } else {
            sidebar.classList.add('closed');
            body.classList.remove('sidebar-open');
            if (overlay) overlay.classList.remove('active');
        }
        
        // Save state to localStorage
        localStorage.setItem('sidebarState', isClosed ? 'open' : 'closed');
    }
}

function closeSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    const body = document.body;
    
    if (sidebar && !sidebar.classList.contains('closed')) {
        sidebar.classList.add('closed');
        body.classList.remove('sidebar-open');
        if (overlay) overlay.classList.remove('active');
        localStorage.setItem('sidebarState', 'closed');
    }
}

// Initialize sidebar state from localStorage
document.addEventListener('DOMContentLoaded', function() {
    const sidebar = document.querySelector('.sidebar');
    const savedState = localStorage.getItem('sidebarState');
    
    if (sidebar && savedState === 'closed') {
        sidebar.classList.add('closed');
    }
});
