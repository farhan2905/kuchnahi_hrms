<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../config/database.php';
require_once '../middleware/auth-check.php';

session_start();

// Check authentication
if (!isset($_SESSION['user'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit();
}

$user = $_SESSION['user'];
$user_id = $user['id'];
$userRole = $user['role'] ?? '';
$adminRoles = ['owner', 'partner', 'cto', 'tl', 'admin'];
$isAdmin = in_array($userRole, $adminRoles);

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (isset($data['action'])) {
        switch ($data['action']) {
            case 'check_in':
                handleCheckIn($conn, $user_id);
                break;
            case 'check_out':
                handleCheckOut($conn, $user_id);
                break;
            default:
                echo json_encode(['success' => false, 'message' => 'Invalid action']);
        }
    }
} elseif ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (isset($_GET['action'])) {
        switch ($_GET['action']) {
            case 'today':
                getTodayAttendance($conn, $user_id);
                break;
            case 'week':
                getWeekAttendance($conn, $user_id);
                break;
            case 'all':
                if ($isAdmin) {
                    getAllAttendance($conn);
                } else {
                    http_response_code(403);
                    echo json_encode(['success' => false, 'message' => 'Access denied']);
                }
                break;
            default:
                getTodayAttendance($conn, $user_id);
        }
    } else {
        getTodayAttendance($conn, $user_id);
    }
}

function handleCheckIn($conn, $user_id) {
    $date = date('Y-m-d');
    $time = date('H:i:s');
    
    // Check if there's an open check-in (not checked out) today
    $check_query = mysqli_query($conn, "SELECT * FROM attendance WHERE user_id='$user_id' AND date='$date' AND check_out IS NULL");
    
    if (mysqli_num_rows($check_query) == 0) {
        // No open check-in, create new one
        $query = mysqli_query($conn, "INSERT INTO attendance (user_id, date, check_in) VALUES ('$user_id', '$date', '$time')");
        if ($query) {
            echo json_encode([
                'success' => true, 
                'message' => "Checked in successfully at $time",
                'check_in_time' => $time
            ]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Failed to check in']);
        }
    } else {
        echo json_encode(['success' => false, 'message' => 'You already have an active check-in. Please check out first.']);
    }
}

function handleCheckOut($conn, $user_id) {
    $date = date('Y-m-d');
    $time = date('H:i:s');
    
    // Find the most recent check-in that hasn't been checked out
    $check_query = mysqli_query($conn, "SELECT * FROM attendance WHERE user_id='$user_id' AND date='$date' AND check_out IS NULL ORDER BY check_in DESC LIMIT 1");
    
    if (mysqli_num_rows($check_query) > 0) {
        $row = mysqli_fetch_assoc($check_query);
        $attendance_id = $row['id'];
        
        $query = mysqli_query($conn, "UPDATE attendance SET check_out='$time' WHERE id='$attendance_id'");
        if ($query) {
            echo json_encode([
                'success' => true, 
                'message' => "Checked out successfully at $time",
                'check_out_time' => $time
            ]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Failed to check out']);
        }
    } else {
        echo json_encode(['success' => false, 'message' => 'You need to check in first']);
    }
}

function getTodayAttendance($conn, $user_id) {
    $today = date('Y-m-d');
    $query = mysqli_query($conn, "SELECT * FROM attendance WHERE user_id='$user_id' AND date='$today' ORDER BY check_in DESC LIMIT 1");
    
    if ($attendance = mysqli_fetch_assoc($query)) {
        $status = $attendance['check_out'] ? 'completed' : 'checked_in';
        echo json_encode([
            'success' => true,
            'attendance' => $attendance,
            'status' => $status
        ]);
    } else {
        echo json_encode([
            'success' => true,
            'attendance' => null,
            'status' => 'not_started'
        ]);
    }
}

function getWeekAttendance($conn, $user_id) {
    $week_start = date('Y-m-d', strtotime('monday this week'));
    $query = mysqli_query($conn, "SELECT * FROM attendance WHERE user_id='$user_id' AND date >= '$week_start' ORDER BY date DESC");
    
    $attendance_records = [];
    while ($row = mysqli_fetch_assoc($query)) {
        $attendance_records[] = $row;
    }
    
    echo json_encode([
        'success' => true,
        'attendance' => $attendance_records
    ]);
}

function getAllAttendance($conn) {
    $query = mysqli_query($conn, "
        SELECT a.*, u.name, u.email 
        FROM attendance a 
        JOIN users u ON a.user_id = u.id 
        ORDER BY a.date DESC, a.check_in DESC
    ");
    
    $attendance_records = [];
    while ($row = mysqli_fetch_assoc($query)) {
        $attendance_records[] = $row;
    }
    
    echo json_encode([
        'success' => true,
        'attendance' => $attendance_records
    ]);
}
?>
