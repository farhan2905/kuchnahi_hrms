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

// Check if user is authenticated
if (!isset($_SESSION['user'])) {
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$userRole = $_SESSION['user']['role'] ?? '';
$userPermissions = $_SESSION['user']['permissions'] ?? [];

// Helper function to check permissions
function hasPermission($permission, $userPermissions) {
    if (isset($userPermissions['all']) && $userPermissions['all'] === true) {
        return true;
    }
    return isset($userPermissions[$permission]) && $userPermissions[$permission];
}

$canManageLeave = in_array($userRole, ['owner', 'partner', 'cto', 'tl', 'admin']) || hasPermission('leave', $userPermissions);

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (isset($_GET['action'])) {
        switch ($_GET['action']) {
            case 'my-balance':
                getMyLeaveBalance($conn);
                break;
            case 'all':
                if (!$canManageLeave) {
                    echo json_encode(['success' => false, 'message' => 'Permission denied']);
                    exit;
                }
                getAllLeaveBalances($conn);
                break;
            case 'employee':
                if (!$canManageLeave) {
                    echo json_encode(['success' => false, 'message' => 'Permission denied']);
                    exit;
                }
                getEmployeeLeaveBalance($conn, $_GET['user_id']);
                break;
            default:
                getMyLeaveBalance($conn);
        }
    } else {
        getMyLeaveBalance($conn);
    }
} elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (isset($data['action'])) {
        switch ($data['action']) {
            case 'adjust':
                if (!$canManageLeave) {
                    echo json_encode(['success' => false, 'message' => 'Permission denied']);
                    exit;
                }
                adjustLeaveBalance($data, $conn);
                break;
            case 'initialize':
                if (!$canManageLeave) {
                    echo json_encode(['success' => false, 'message' => 'Permission denied']);
                    exit;
                }
                initializeLeaveBalance($data, $conn);
                break;
            default:
                echo json_encode(['success' => false, 'message' => 'Invalid action']);
        }
    }
}

function getMyLeaveBalance($conn) {
    $userId = $_SESSION['user']['id'];
    $year = $_GET['year'] ?? date('Y');
    
    $query = "SELECT lb.*, lt.name as leave_type_name, lt.days_allowed
              FROM leave_balances lb
              JOIN leave_types lt ON lb.leave_type_id = lt.id
              WHERE lb.user_id = '$userId' AND lb.year = '$year'";
    
    $result = mysqli_query($conn, $query);
    
    $balances = [];
    while ($row = mysqli_fetch_assoc($result)) {
        $balances[] = $row;
    }
    
    // Get leave types that might not have balances yet
    $allTypesQuery = "SELECT * FROM leave_types";
    $allTypesResult = mysqli_query($conn, $allTypesQuery);
    
    $allTypes = [];
    while ($row = mysqli_fetch_assoc($allTypesResult)) {
        $allTypes[] = $row;
    }
    
    echo json_encode([
        'success' => true, 
        'balances' => $balances,
        'leave_types' => $allTypes
    ]);
}

function getAllLeaveBalances($conn) {
    $year = $_GET['year'] ?? date('Y');
    
    $query = "SELECT lb.*, lt.name as leave_type_name, u.name as employee_name, u.email as employee_email
              FROM leave_balances lb
              JOIN leave_types lt ON lb.leave_type_id = lt.id
              JOIN users u ON lb.user_id = u.id
              WHERE lb.year = '$year'
              ORDER BY u.name, lt.name";
    
    $result = mysqli_query($conn, $query);
    
    $balances = [];
    while ($row = mysqli_fetch_assoc($result)) {
        $balances[] = $row;
    }
    
    echo json_encode(['success' => true, 'balances' => $balances]);
}

function getEmployeeLeaveBalance($conn, $userId) {
    $userId = mysqli_real_escape_string($conn, $userId);
    $year = $_GET['year'] ?? date('Y');
    
    $query = "SELECT lb.*, lt.name as leave_type_name
              FROM leave_balances lb
              JOIN leave_types lt ON lb.leave_type_id = lt.id
              WHERE lb.user_id = '$userId' AND lb.year = '$year'";
    
    $result = mysqli_query($conn, $query);
    
    $balances = [];
    while ($row = mysqli_fetch_assoc($result)) {
        $balances[] = $row;
    }
    
    echo json_encode(['success' => true, 'balances' => $balances]);
}

function adjustLeaveBalance($data, $conn) {
    $user_id = mysqli_real_escape_string($conn, $data['user_id'] ?? '');
    $leave_type_id = mysqli_real_escape_string($conn, $data['leave_type_id'] ?? '');
    $year = mysqli_real_escape_string($conn, $data['year'] ?? date('Y'));
    $adjustment = (int)($data['adjustment'] ?? 0);
    $reason = mysqli_real_escape_string($conn, $data['reason'] ?? '');
    
    if (empty($user_id) || empty($leave_type_id)) {
        echo json_encode(['success' => false, 'message' => 'User ID and leave type are required']);
        return;
    }
    
    // Check if balance exists
    $checkQuery = "SELECT * FROM leave_balances 
                   WHERE user_id = '$user_id' AND leave_type_id = '$leave_type_id' AND year = '$year'";
    $checkResult = mysqli_query($conn, $checkQuery);
    
    if (mysqli_num_rows($checkResult) > 0) {
        $balance = mysqli_fetch_assoc($checkResult);
        $newTotal = $balance['total_allowed'] + $adjustment;
        $newUsed = $balance['used'];
        $newRemaining = $newTotal - $newUsed;
        
        if ($newRemaining < 0) {
            echo json_encode(['success' => false, 'message' => 'Adjustment would result in negative balance']);
            return;
        }
        
        $query = "UPDATE leave_balances 
                  SET total_allowed = '$newTotal', remaining = '$newRemaining' 
                  WHERE id = '{$balance['id']}'";
    } else {
        $newTotal = $adjustment;
        $newRemaining = $adjustment;
        
        $query = "INSERT INTO leave_balances (user_id, leave_type_id, year, total_allowed, used, remaining)
                  VALUES ('$user_id', '$leave_type_id', '$year', '$newTotal', 0, '$newRemaining')";
    }
    
    if (mysqli_query($conn, $query)) {
        echo json_encode(['success' => true, 'message' => 'Leave balance adjusted successfully']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Error adjusting leave balance: ' . mysqli_error($conn)]);
    }
}

function initializeLeaveBalance($data, $conn) {
    $user_id = mysqli_real_escape_string($conn, $data['user_id'] ?? '');
    $year = mysqli_real_escape_string($conn, $data['year'] ?? date('Y'));
    
    if (empty($user_id)) {
        echo json_encode(['success' => false, 'message' => 'User ID is required']);
        return;
    }
    
    // Get all leave types
    $typesQuery = "SELECT * FROM leave_types";
    $typesResult = mysqli_query($conn, $typesQuery);
    
    $success = true;
    while ($type = mysqli_fetch_assoc($typesResult)) {
        $lt_id = $type['id'];
        $daysAllowed = $type['days_allowed'];
        
        $query = "INSERT INTO leave_balances (user_id, leave_type_id, year, total_allowed, used, remaining)
                  VALUES ('$user_id', '$lt_id', '$year', '$daysAllowed', 0, '$daysAllowed')
                  ON DUPLICATE KEY UPDATE total_allowed = '$daysAllowed'";
        
        if (!mysqli_query($conn, $query)) {
            $success = false;
        }
    }
    
    if ($success) {
        echo json_encode(['success' => true, 'message' => 'Leave balances initialized successfully']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Error initializing leave balances']);
    }
}

// Function to deduct leave balance (called by leave-requests.php)
function deductLeaveBalance($user_id, $leave_type, $days, $conn) {
    $user_id = mysqli_real_escape_string($conn, $user_id);
    $days = (int)$days;
    $year = date('Y');
    
    // Get leave type ID from name
    $typeQuery = "SELECT id FROM leave_types WHERE name = '$leave_type' OR name LIKE '%$leave_type%'";
    $typeResult = mysqli_query($conn, $typeQuery);
    
    if (mysqli_num_rows($typeResult) === 0) {
        return false;
    }
    
    $typeRow = mysqli_fetch_assoc($typeResult);
    $leave_type_id = $typeRow['id'];
    
    // Update balance
    $query = "UPDATE leave_balances 
              SET used = used + $days, remaining = remaining - $days 
              WHERE user_id = '$user_id' AND leave_type_id = '$leave_type_id' AND year = '$year'";
    
    return mysqli_query($conn, $query);
}

// Function to restore leave balance (called by leave-requests.php)
function restoreLeaveBalance($user_id, $leave_type, $days, $conn) {
    $user_id = mysqli_real_escape_string($conn, $user_id);
    $days = (int)$days;
    $year = date('Y');
    
    // Get leave type ID from name
    $typeQuery = "SELECT id FROM leave_types WHERE name = '$leave_type' OR name LIKE '%$leave_type%'";
    $typeResult = mysqli_query($conn, $typeQuery);
    
    if (mysqli_num_rows($typeResult) === 0) {
        return false;
    }
    
    $typeRow = mysqli_fetch_assoc($typeResult);
    $leave_type_id = $typeRow['id'];
    
    // Update balance
    $query = "UPDATE leave_balances 
              SET used = used - $days, remaining = remaining + $days 
              WHERE user_id = '$user_id' AND leave_type_id = '$leave_type_id' AND year = '$year'";
    
    return mysqli_query($conn, $query);
}
?>
