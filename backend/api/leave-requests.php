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

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (isset($data['action'])) {
        switch ($data['action']) {
            case 'create':
                handleCreateLeaveRequest($conn, $user_id);
                break;
            case 'update_status':
                if ($user['role'] === 'admin') {
                    handleUpdateStatus($conn);
                } else {
                    http_response_code(403);
                    echo json_encode(['success' => false, 'message' => 'Access denied']);
                }
                break;
            default:
                echo json_encode(['success' => false, 'message' => 'Invalid action']);
        }
    }
} elseif ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (isset($_GET['action'])) {
        switch ($_GET['action']) {
            case 'my_requests':
                getMyLeaveRequests($conn, $user_id);
                break;
            case 'all':
                if ($user['role'] === 'admin') {
                    getAllLeaveRequests($conn);
                } else {
                    http_response_code(403);
                    echo json_encode(['success' => false, 'message' => 'Access denied']);
                }
                break;
            default:
                getMyLeaveRequests($conn, $user_id);
        }
    } else {
        getMyLeaveRequests($conn, $user_id);
    }
}

function handleCreateLeaveRequest($conn, $user_id) {
    $data = json_decode(file_get_contents('php://input'), true);

    $name = mysqli_real_escape_string($conn, $data['name']);
    $email = mysqli_real_escape_string($conn, $data['email']);
    $leave_type = mysqli_real_escape_string($conn, $data['leave_type']);
    $start_date = mysqli_real_escape_string($conn, $data['start_date']);
    $end_date = mysqli_real_escape_string($conn, $data['end_date']);
    $reason = mysqli_real_escape_string($conn, $data['reason']);

    // Handle file attachment upload
    $attachmentPath = null;
    if (isset($_FILES['attachment']) && $_FILES['attachment']['error'] === UPLOAD_ERR_OK) {
        $uploadDir = '../../uploads/attachments/';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }

        $fileExtension = pathinfo($_FILES['attachment']['name'], PATHINFO_EXTENSION);
        $fileName = 'leave_' . $user_id . '_' . time() . '.' . $fileExtension;
        $uploadPath = $uploadDir . $fileName;

        if (move_uploaded_file($_FILES['attachment']['tmp_name'], $uploadPath)) {
            $attachmentPath = 'uploads/attachments/' . $fileName;
        }
    }
    
    // Validate dates
    $start = new DateTime($start_date);
    $end = new DateTime($end_date);
    $today = new DateTime();
    $today->setTime(0, 0, 0);
    
    if ($start < $today) {
        echo json_encode(['success' => false, 'message' => 'Start date cannot be in the past']);
        return;
    }
    
    if ($end < $start) {
        echo json_encode(['success' => false, 'message' => 'End date must be after start date']);
        return;
    }
    
    // Check for overlapping leave requests
    $overlap_check = mysqli_query($conn, "
        SELECT * FROM leave_requests 
        WHERE user_id = '$user_id' 
        AND status IN ('pending', 'approved')
        AND (
            (start_date <= '$start_date' AND end_date >= '$start_date') OR
            (start_date <= '$end_date' AND end_date >= '$end_date') OR
            (start_date >= '$start_date' AND end_date <= '$end_date')
        )
    ");
    
    if (mysqli_num_rows($overlap_check) > 0) {
        echo json_encode(['success' => false, 'message' => 'You already have a leave request for this period']);
        return;
    }
    
    $query = mysqli_query($conn, "
        INSERT INTO leave_requests (user_id, name, email, leave_type, start_date, end_date, reason, status, attachment)
        VALUES ('$user_id', '$name', '$email', '$leave_type', '$start_date', '$end_date', '$reason', 'pending', " .
        ($attachmentPath ? "'$attachmentPath'" : 'NULL') . ")
    ");
    
    if ($query) {
        echo json_encode([
            'success' => true, 
            'message' => 'Leave request submitted successfully'
        ]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Failed to submit leave request']);
    }
}

function getMyLeaveRequests($conn, $user_id) {
    $query = mysqli_query($conn, "
        SELECT * FROM leave_requests 
        WHERE user_id = '$user_id' 
        ORDER BY created_at DESC
    ");
    
    $requests = [];
    while ($row = mysqli_fetch_assoc($query)) {
        $requests[] = $row;
    }
    
    echo json_encode([
        'success' => true,
        'requests' => $requests
    ]);
}

function getAllLeaveRequests($conn) {
    $query = mysqli_query($conn, "
        SELECT lr.*, u.name as user_name, u.email as user_email 
        FROM leave_requests lr 
        JOIN users u ON lr.user_id = u.id 
        ORDER BY lr.created_at DESC
    ");
    
    $requests = [];
    while ($row = mysqli_fetch_assoc($query)) {
        $requests[] = $row;
    }
    
    echo json_encode([
        'success' => true,
        'requests' => $requests
    ]);
}

function handleUpdateStatus($conn) {
    $data = json_decode(file_get_contents('php://input'), true);
    $request_id = mysqli_real_escape_string($conn, $data['request_id']);
    $status = mysqli_real_escape_string($conn, $data['status']);
    $admin_notes = mysqli_real_escape_string($conn, $data['admin_notes'] ?? '');
    
    if (!in_array($status, ['approved', 'rejected'])) {
        echo json_encode(['success' => false, 'message' => 'Invalid status']);
        return;
    }
    
    $query = mysqli_query($conn, "
        UPDATE leave_requests 
        SET status = '$status', admin_notes = '$admin_notes', updated_at = NOW()
        WHERE id = '$request_id'
    ");
    
    if ($query) {
        echo json_encode(['success' => true, 'message' => "Leave request $status successfully"]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Failed to update leave request']);
    }
}
?>
