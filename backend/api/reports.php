<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../config/database.php';
require_once '../middleware/auth-check.php';

session_start();

// Check authentication and admin role
if (!isset($_SESSION['user']) || $_SESSION['user']['role'] !== 'admin') {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Access denied']);
    exit;
}

if (!isset($_GET['action'])) {
    echo json_encode(['success' => false, 'message' => 'Action required']);
    exit;
}

switch ($_GET['action']) {
    case 'employee_report':
        getEmployeeReport($conn);
        break;
    case 'attendance_report':
        getAttendanceReport($conn, $_GET['month'] ?? null);
        break;
    case 'leave_report':
        getLeaveReport($conn, $_GET['month'] ?? null);
        break;
    case 'task_report':
        getTaskReport($conn, $_GET['month'] ?? null);
        break;
    default:
        echo json_encode(['success' => false, 'message' => 'Invalid action']);
}

function getEmployeeReport($conn) {
    // Total employees
    $totalQuery = mysqli_query($conn, "SELECT COUNT(*) as total FROM users WHERE role = 'employee'");
    $total = mysqli_fetch_assoc($totalQuery)['total'];

    // Total admins
    $adminQuery = mysqli_query($conn, "SELECT COUNT(*) as total FROM users WHERE role = 'admin'");
    $admins = mysqli_fetch_assoc($adminQuery)['total'];

    // New employees this month
    $currentMonth = date('Y-m');
    $newQuery = mysqli_query($conn, "SELECT COUNT(*) as total FROM users WHERE role = 'employee' AND DATE_FORMAT(created_at, '%Y-%m') = '$currentMonth'");
    $newEmployees = mysqli_fetch_assoc($newQuery)['total'];

    // Employees with details
    $employeesQuery = mysqli_query($conn, "
        SELECT u.id, u.name, u.email, u.role, u.created_at,
               ep.position, d.name as department_name
        FROM users u
        LEFT JOIN employee_profiles ep ON u.id = ep.user_id
        LEFT JOIN departments d ON ep.department_id = d.id
        WHERE u.role = 'employee'
        ORDER BY u.created_at DESC
    ");

    $employees = [];
    while ($row = mysqli_fetch_assoc($employeesQuery)) {
        $employees[] = $row;
    }

    echo json_encode([
        'success' => true,
        'total_employees' => $total,
        'total_admins' => $admins,
        'total_regular' => $total, // regular employees
        'new_employees' => $newEmployees,
        'employees' => $employees
    ]);
}

function getAttendanceReport($conn, $month = null) {
    $whereClause = '';
    $monthStr = $month ?? date('Y-m');

    if ($month) {
        $year = substr($month, 0, 4);
        $month_num = substr($month, 5, 2);
        $whereClause = "WHERE YEAR(date) = '$year' AND MONTH(date) = '$month_num'";
    } else {
        // Current month by default
        $monthStr = date('Y-m');
        $whereClause = "WHERE DATE_FORMAT(date, '%Y-%m') = '$monthStr'";
    }

    // Get attendance statistics
    $statsQuery = mysqli_query($conn, "
        SELECT
            COUNT(CASE WHEN check_out IS NOT NULL THEN 1 END) as present_days,
            COUNT(CASE WHEN check_out IS NULL THEN 1 END) as incomplete_days,
            COUNT(*) as total_records
        FROM attendance
        $whereClause
    ");

    $stats = mysqli_fetch_assoc($statsQuery);

    // Get employees and their attendance
    $empQuery = mysqli_query($conn, "
        SELECT u.name, u.email,
               COUNT(a.id) as total_days,
               COUNT(CASE WHEN a.check_out IS NOT NULL THEN 1 END) as present_days,
               COUNT(CASE WHEN a.check_out IS NULL THEN 1 END) as absent_days
        FROM users u
        LEFT JOIN attendance a ON u.id = a.user_id $whereClause
        WHERE u.role = 'employee'
        GROUP BY u.id, u.name, u.email
        ORDER BY u.name
    ");

    $employeeStats = [];
    while ($row = mysqli_fetch_assoc($empQuery)) {
        $employeeStats[] = $row;
    }

    // Calculate total working days in month (approximate)
    $year = explode('-', $monthStr)[0];
    $month_num = explode('-', $monthStr)[1];
    $workingDays = cal_days_in_month(CAL_GREGORIAN, $month_num, $year);

    // Assuming 5 working days per week (Mon-Fri)
    $totalEmployees = count($employeeStats);
    $expectedAttendance = $totalEmployees * $workingDays;

    echo json_encode([
        'success' => true,
        'month' => $monthStr,
        'stats' => [
            'total_present' => $stats['present_days'],
            'total_absent' => $stats['incomplete_days'],
            'total_records' => $stats['total_records'],
            'working_days' => $workingDays,
            'total_employees' => $totalEmployees,
            'average_attendance' => $expectedAttendance > 0 ? round(($stats['present_days'] / $expectedAttendance) * 100, 1) : 0
        ],
        'employee_stats' => $employeeStats
    ]);
}

function getLeaveReport($conn, $month = null) {
    $whereClause = '';
    $monthStr = $month ?? date('Y-m');

    if ($month) {
        $year = substr($month, 0, 4);
        $month_num = substr($month, 5, 2);
        $whereClause = "WHERE YEAR(lr.created_at) = '$year' AND MONTH(lr.created_at) = '$month_num'";
    } else {
        $whereClause = "WHERE DATE_FORMAT(lr.created_at, '%Y-%m') = '$monthStr'";
    }

    // Get leave statistics
    $statsQuery = mysqli_query($conn, "
        SELECT
            COUNT(*) as total_requests,
            COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_requests,
            COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_requests,
            COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_requests
        FROM leave_requests lr
        $whereClause
    ");

    $stats = mysqli_fetch_assoc($statsQuery);

    // Get detailed leave requests
    $requestsQuery = mysqli_query($conn, "
        SELECT lr.*, u.name as employee_name, u.email as employee_email
        FROM leave_requests lr
        JOIN users u ON lr.user_id = u.id
        $whereClause
        ORDER BY lr.created_at DESC
    ");

    $requests = [];
    while ($row = mysqli_fetch_assoc($requestsQuery)) {
        $requests[] = $row;
    }

    echo json_encode([
        'success' => true,
        'month' => $monthStr,
        'stats' => $stats,
        'requests' => $requests
    ]);
}

function getTaskReport($conn, $month = null) {
    $whereClause = '';
    $monthStr = $month ?? date('Y-m');

    if ($month) {
        $year = substr($month, 0, 4);
        $month_num = substr($month, 5, 2);
        $whereClause = "WHERE YEAR(t.created_at) = '$year' AND MONTH(t.created_at) = '$month_num'";
    } else {
        $whereClause = "WHERE DATE_FORMAT(t.created_at, '%Y-%m') = '$monthStr'";
    }

    // Get task statistics
    $statsQuery = mysqli_query($conn, "
        SELECT
            COUNT(*) as total_tasks,
            COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_tasks,
            COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_tasks,
            COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as in_progress_tasks
        FROM tasks t
        $whereClause
    ");

    $stats = mysqli_fetch_assoc($statsQuery);

    // Get tasks by employee
    $empQuery = mysqli_query($conn, "
        SELECT u.name, u.email,
               COUNT(t.id) as total_tasks,
               COUNT(CASE WHEN t.status = 'completed' THEN 1 END) as completed_tasks,
               COUNT(CASE WHEN t.status = 'in_progress' THEN 1 END) as in_progress_tasks,
               COUNT(CASE WHEN t.status = 'pending' THEN 1 END) as pending_tasks
        FROM users u
        LEFT JOIN tasks t ON u.id = t.user_id $whereClause
        WHERE u.role = 'employee'
        GROUP BY u.id, u.name, u.email
        ORDER BY u.name
    ");

    $employeeStats = [];
    while ($row = mysqli_fetch_assoc($empQuery)) {
        $employeeStats[] = $row;
    }

    echo json_encode([
        'success' => true,
        'month' => $monthStr,
        'stats' => $stats,
        'employee_stats' => $employeeStats
    ]);
}
?>
