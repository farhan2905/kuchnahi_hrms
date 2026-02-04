# UI Consistency and Cleanup Plan

## Overview
This plan addresses UI inconsistencies across HRMS pages including design, colors, and removing unused elements.

---

## Current Issues Identified

### 1. Missing Mobile Menu Toggle
**Affected Pages:** All pages except `dashboard.html`
- Currently only `dashboard.html` has the mobile menu toggle button
- Other pages need: `<button class="menu-toggle" onclick="toggleSidebar()">`

### 2. Redundant Inline Styles
**Affected Pages:**
- `assign-tasks.html` (lines 102-303)
- `leave-management.html` (lines 93-258)
- `employees.html` (lines 67-181)

These pages duplicate styles already defined in `main.css`:
- Form styles (`.form-group`, `.form-row`, etc.)
- Button styles (`.btn`, `.btn-primary`, etc.)
- Card/item styles (`.task-assignment-item`, `.leave-request-item`, etc.)

### 3. Role Check Inconsistency
**Issue:** `employees.html` line 196 checks `user.role !== 'admin'`
- Should be: `!['owner', 'partner', 'cto', 'tl', 'admin'].includes(user.role)`

---

## Changes Required

### A. Add Mobile Menu Toggle to All Pages

Add these elements after `<div class="app-container">`:
```html
<!-- Mobile Menu Toggle -->
<button class="menu-toggle" id="menu-toggle" onclick="toggleSidebar()">
    <span>☰</span> Menu
</button>

<!-- Sidebar Overlay for Mobile -->
<div class="sidebar-overlay" id="sidebar-overlay" onclick="closeSidebar()"></div>
```

**Files to modify:**
- `all-attendance.html`
- `assign-tasks.html`
- `attendance.html`
- `daily-updates-admin.html`
- `daily-updates.html`
- `employees.html`
- `leave-balances.html`
- `leave-management.html`
- `leave-requests.html`
- `my-leave-balances.html`
- `my-salary.html`
- `reports.html`
- `salary-management.html`
- `tasks.html`

### B. Remove Redundant Inline Styles

#### `assign-tasks.html` - Remove lines 102-303
Keep only minimal page-specific styles if needed.

#### `leave-management.html` - Remove lines 93-258
Keep only minimal page-specific styles if needed.

#### `employees.html` - Remove lines 67-181
Keep only minimal page-specific styles if needed.

### C. Fix Role Check in `employees.html`

Change line 196:
```javascript
// FROM:
if (!user || user.role !== 'admin') {

// TO:
if (!user || !['owner', 'partner', 'cto', 'tl', 'admin'].includes(user.role)) {
```

---

## Color Scheme Consistency

Current primary color: `#003366` (Dark Blue)
Secondary colors: `#005599`, `#0077cc`

### All pages should use:
- Primary buttons: `linear-gradient(135deg, #003366, #005599)`
- Card borders: `#003366`
- Headings: `#003366`
- Sidebar background: `linear-gradient(135deg, #003366, #005599)`

---

## Files to Modify (Priority)

### High Priority (Core Functionality)
1. `employees.html` - Role check fix + mobile toggle
2. `assign-tasks.html` - Mobile toggle + style cleanup
3. `leave-management.html` - Mobile toggle + style cleanup

### Medium Priority (Admin Pages)
4. `reports.html` - Mobile toggle
5. `salary-management.html` - Mobile toggle + style cleanup
6. `leave-balances.html` - Mobile toggle + style cleanup
7. `all-attendance.html` - Mobile toggle

### Low Priority (Employee Pages)
8. `attendance.html` - Mobile toggle
9. `tasks.html` - Mobile toggle + style cleanup
10. `daily-updates.html` - Mobile toggle
11. `daily-updates-admin.html` - Mobile toggle
12. `leave-requests.html` - Mobile toggle + style cleanup
13. `my-salary.html` - Mobile toggle
14. `my-leave-balances.html` - Mobile toggle

---

## Estimated Effort

This is a moderate-sized task requiring:
- 14 HTML file modifications
- ~30-50 minutes of work

Would you like me to proceed with implementing these changes? I recommend starting with the high-priority files first.