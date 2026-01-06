<?php
require_once '../config/database.php';
require_once '../middleware/auth-check.php';

session_start();

// Check authentication and admin role
if (!isset($_SESSION['user']) || $_SESSION['user']['role'] !== 'admin') {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Access denied']);
    exit;
}

$type = $_GET['type'] ?? '';
$month = $_GET['month'] ?? '';

switch ($type) {
    case 'employee':
        exportEmployeeReport($conn);
        break;
    case 'attendance':
        exportAttendanceReport($conn, $month);
        break;
    case 'leave':
        exportLeaveReport($conn, $month);
        break;
    case 'task':
        exportTaskReport($conn, $month);
        break;
    default:
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid export type']);
}

function exportEmployeeReport($conn) {
    $query = mysqli_query($conn, "
        SELECT u.id, u.name, u.email, u.role, u.created_at,
               ep.position, d.name as department_name, ep.hire_date, ep.phone
        FROM users u
        LEFT JOIN employee_profiles ep ON u.id = ep.user_id
        LEFT JOIN departments d ON ep.department_id = d.id
        WHERE u.role = 'employee'
        ORDER BY u.created_at DESC
    ");

    $data = [];
    while ($row = mysqli_fetch_assoc($query)) {
        $data[] = $row;
    }

    outputCSV($data, 'employee_report.csv');
}

function exportAttendanceReport($conn, $month) {
    $whereClause = '';
    $monthStr = $month ?? date('Y-m');

    if ($month) {
        $year = substr($month, 0, 4);
        $month_num = substr($month, 5, 2);
        $whereClause = "WHERE YEAR(date) = '$year' AND MONTH(date) = '$month_num'";
    } else {
        $whereClause = "WHERE DATE_FORMAT(date, '%Y-%m') = '$monthStr'";
    }

    $query = mysqli_query($conn, "
        SELECT u.name, u.email, a.date, a.check_in, a.check_out
        FROM attendance a
        JOIN users u ON a.user_id = u.id
        $whereClause
        ORDER BY a.date DESC, u.name
    ");

    $data = [];
    while ($row = mysqli_fetch_assoc($query)) {
        $data[] = $row;
    }

    outputCSV($data, 'attendance_report_' . $monthStr . '.csv');
}

function exportLeaveReport($conn, $month) {
    $whereClause = '';
    $monthStr = $month ?? date('Y-m');

    if ($month) {
        $year = substr($month, 0, 4);
        $month_num = substr($month, 5, 2);
        $whereClause = "WHERE YEAR(lr.created_at) = '$year' AND MONTH(lr.created_at) = '$month_num'";
    } else {
        $whereClause = "WHERE DATE_FORMAT(lr.created_at, '%Y-%m') = '$monthStr'";
    }

    $query = mysqli_query($conn, "
        SELECT u.name, u.email, lr.leave_type, lr.start_date, lr.end_date,
               lr.reason, lr.status, lr.created_at, lr.admin_notes
        FROM leave_requests lr
        JOIN users u ON lr.user_id = u.id
        $whereClause
        ORDER BY lr.created_at DESC
    ");

    $data = [];
    while ($row = mysqli_fetch_assoc($query)) {
        $data[] = $row;
    }

    outputCSV($data, 'leave_report_' . $monthStr . '.csv');
}

function exportTaskReport($conn, $month) {
    $whereClause = '';
    $monthStr = $month ?? date('Y-m');

    if ($month) {
        $year = substr($month, 0, 4);
        $month_num = substr($month, 5, 2);
        $whereClause = "WHERE YEAR(t.created_at) = '$year' AND MONTH(t.created_at) = '$month_num'";
    } else {
        $whereClause = "WHERE DATE_FORMAT(t.created_at, '%Y-%m') = '$monthStr'";
    }

    $query = mysqli_query($conn, "
        SELECT u.name, u.email, t.title, t.description, t.due_date, t.status,
               t.priority, t.completed_at, t.created_at
        FROM tasks t
        JOIN users u ON t.user_id = u.id
        $whereClause
        ORDER BY t.created_at DESC
    ");

    $data = [];
    while ($row = mysqli_fetch_assoc($query)) {
        $data[] = $row;
    }

    outputCSV($data, 'task_report_' . $monthStr . '.csv');
}

function outputCSV($data, $filename) {
    header('Content-Type: text/csv');
    header('Content-Disposition: attachment; filename="' . $filename . '"');
    header('Pragma: no-cache');
    header('Expires: 0');

    if (empty($data)) {
        echo "No data available";
        return;
    }

    $output = fopen('php://output', 'w');

    // Write CSV headers
    $headers = array_keys($data[0]);
    fputcsv($output, $headers);

    // Write data rows
    foreach ($data as $row) {
        fputcsv($output, $row);
    }

    fclose($output);
    exit;
}
?>
