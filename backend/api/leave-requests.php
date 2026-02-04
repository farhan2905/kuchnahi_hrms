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
$userPermissions = $user['permissions'] ?? [];

// Helper function to check permissions
function hasPermission($permission, $userPermissions) {
    if (isset($userPermissions['all']) && $userPermissions['all'] === true) {
        return true;
    }
    return isset($userPermissions[$permission]) && $userPermissions[$permission];
}

// Only admin, tl, cto, partner, owner can approve/reject
$canApproveLeave = in_array($userRole, ['owner', 'partner', 'cto', 'tl', 'admin']) || hasPermission('leave', $userPermissions);

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (isset($data['action'])) {
        switch ($data['action']) {
            case 'create':
                handleCreateLeaveRequest($conn, $user_id);
                break;
            case 'update_status':
                if ($canApproveLeave) {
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
                if ($canApproveLeave) {
                    getAllLeaveRequests($conn);
                } else {
                    http_response_code(403);
                    echo json_encode(['success' => false, 'message' => 'Access denied']);
                }
                break;
            case 'pending':
                if ($canApproveLeave) {
                    getPendingLeaveRequests($conn);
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
    
    // Calculate number of days
    $days = $end->diff($start)->days + 1;
    
    // Check leave balance
    $year = date('Y');
    $typeQuery = "SELECT id FROM leave_types WHERE name = '$leave_type' OR name LIKE '%$leave_type%'";
    $typeResult = mysqli_query($conn, $typeQuery);
    
    if (mysqli_num_rows($typeResult) > 0) {
        $typeRow = mysqli_fetch_assoc($typeResult);
        $leave_type_id = $typeRow['id'];
        
        $balanceQuery = "SELECT remaining FROM leave_balances 
                          WHERE user_id = '$user_id' AND leave_type_id = '$leave_type_id' AND year = '$year'";
        $balanceResult = mysqli_query($conn, $balanceQuery);
        
        if (mysqli_num_rows($balanceResult) > 0) {
            $balance = mysqli_fetch_assoc($balanceResult);
            if ($balance['remaining'] < $days) {
                echo json_encode(['success' => false, 'message' => 'Insufficient leave balance. Available: ' . $balance['remaining'] . ' days']);
                return;
            }
        }
        // If no balance record exists, allow the request but it will need admin approval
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
        INSERT INTO leave_requests (user_id, name, email, leave_type, start_date, end_date, reason, status, attachment, days)
        VALUES ('$user_id', '$name', '$email', '$leave_type', '$start_date', '$end_date', '$reason', 'pending', " .
        ($attachmentPath ? "'$attachmentPath'" : 'NULL') . ", '$days')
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
        SELECT lr.*, u.name as user_name, u.email as user_email, u.role as user_role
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

function getPendingLeaveRequests($conn) {
    $query = mysqli_query($conn, "
        SELECT lr.*, u.name as user_name, u.email as user_email, u.role as user_role
        FROM leave_requests lr 
        JOIN users u ON lr.user_id = u.id 
        WHERE lr.status = 'pending'
        ORDER BY lr.created_at ASC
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
    
    // Get the leave request details
    $requestQuery = "SELECT * FROM leave_requests WHERE id = '$request_id'";
    $requestResult = mysqli_query($conn, $requestQuery);
    
    if (mysqli_num_rows($requestResult) === 0) {
        echo json_encode(['success' => false, 'message' => 'Leave request not found']);
        return;
    }
    
    $request = mysqli_fetch_assoc($requestResult);
    $request_user_id = $request['user_id'];
    $leave_type = $request['leave_type'];
    $days = $request['days'];
    
    // Start transaction
    mysqli_begin_transaction($conn);
    
    try {
        $query = mysqli_query($conn, "
            UPDATE leave_requests 
            SET status = '$status', admin_notes = '$admin_notes', updated_at = NOW()
            WHERE id = '$request_id'
        ");
        
        if (!$query) {
            throw new Exception('Failed to update leave request');
        }
        
        // If approved, deduct from leave balance
        if ($status === 'approved') {
            $year = date('Y');
            
            // Get leave type ID
            $typeQuery = "SELECT id FROM leave_types WHERE name = '$leave_type' OR name LIKE '%$leave_type%'";
            $typeResult = mysqli_query($conn, $typeQuery);
            
            if (mysqli_num_rows($typeResult) > 0) {
                $typeRow = mysqli_fetch_assoc($typeResult);
                $leave_type_id = $typeRow['id'];
                
                // Check and update balance
                $balanceQuery = "SELECT * FROM leave_balances 
                                 WHERE user_id = '$request_user_id' AND leave_type_id = '$leave_type_id' AND year = '$year'";
                $balanceResult = mysqli_query($conn, $balanceQuery);
                
                if (mysqli_num_rows($balanceResult) > 0) {
                    $balance = mysqli_fetch_assoc($balanceResult);
                    
                    if ($balance['remaining'] < $days) {
                        mysqli_rollback($conn);
                        echo json_encode(['success' => false, 'message' => 'Insufficient leave balance for this employee']);
                        return;
                    }
                    
                    // Deduct leave balance
                    $updateBalance = mysqli_query($conn, "
                        UPDATE leave_balances 
                        SET used = used + $days, remaining = remaining - $days 
                        WHERE id = '{$balance['id']}'");
                    
                    if (!$updateBalance) {
                        throw new Exception('Failed to update leave balance');
                    }
                }
            }
        }
        
        // If rejected and was previously approved, restore the balance
        if ($status === 'rejected' && $request['status'] === 'approved') {
            $year = date('Y');
            
            // Get leave type ID
            $typeQuery = "SELECT id FROM leave_types WHERE name = '$leave_type' OR name LIKE '%$leave_type%'";
            $typeResult = mysqli_query($conn, $typeQuery);
            
            if (mysqli_num_rows($typeResult) > 0) {
                $typeRow = mysqli_fetch_assoc($typeResult);
                $leave_type_id = $typeRow['id'];
                
                // Restore leave balance
                $updateBalance = mysqli_query($conn, "
                    UPDATE leave_balances 
                    SET used = used - $days, remaining = remaining + $days 
                    WHERE user_id = '$request_user_id' AND leave_type_id = '$leave_type_id' AND year = '$year'");
                
                if (!$updateBalance) {
                    throw new Exception('Failed to restore leave balance');
                }
            }
        }
        
        mysqli_commit($conn);
        
        $statusMessage = $status === 'approved' ? 'Leave request approved and balance deducted' : 'Leave request rejected';
        echo json_encode(['success' => true, 'message' => $statusMessage]);
    } catch (Exception $e) {
        mysqli_rollback($conn);
        echo json_encode(['success' => false, 'message' => 'Error updating leave request: ' . $e->getMessage()]);
    }
}
?>
