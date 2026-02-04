<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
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

$canViewSalary = in_array($userRole, ['owner', 'partner', 'cto', 'tl', 'admin']) || hasPermission('salary', $userPermissions);
$canManageSalary = in_array($userRole, ['owner', 'partner', 'cto', 'admin']) || hasPermission('salary', $userPermissions);

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (isset($_GET['action'])) {
        switch ($_GET['action']) {
            case 'list':
                getSalaryRecords($conn);
                break;
            case 'my-salary':
                getMySalary($conn);
                break;
            case 'get':
                getSalaryRecord($conn, $_GET['id']);
                break;
            case 'employee':
                getEmployeeSalary($conn, $_GET['user_id']);
                break;
            default:
                echo json_encode(['success' => false, 'message' => 'Invalid action']);
        }
    } else {
        getSalaryRecords($conn);
    }
} elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (isset($data['action'])) {
        switch ($data['action']) {
            case 'create':
                if (!$canManageSalary) {
                    echo json_encode(['success' => false, 'message' => 'Permission denied']);
                    exit;
                }
                createSalaryRecord($data, $conn);
                break;
            case 'update':
                if (!$canManageSalary) {
                    echo json_encode(['success' => false, 'message' => 'Permission denied']);
                    exit;
                }
                updateSalaryRecord($data, $conn);
                break;
            case 'mark-paid':
                if (!$canManageSalary) {
                    echo json_encode(['success' => false, 'message' => 'Permission denied']);
                    exit;
                }
                markSalaryPaid($data, $conn);
                break;
            default:
                echo json_encode(['success' => false, 'message' => 'Invalid action']);
        }
    }
}

function getSalaryRecords($conn) {
    global $canViewSalary;
    
    if (!$canViewSalary) {
        echo json_encode(['success' => false, 'message' => 'Permission denied']);
        return;
    }
    
    $query = "SELECT sr.*, u.name as employee_name, u.email as employee_email, 
              ep.position, ep.department_id, d.name as department_name
              FROM salary_records sr
              JOIN users u ON sr.user_id = u.id
              LEFT JOIN employee_profiles ep ON u.id = ep.user_id
              LEFT JOIN departments d ON ep.department_id = d.id
              ORDER BY sr.month DESC, sr.created_at DESC";
    
    $result = mysqli_query($conn, $query);
    
    $records = [];
    while ($row = mysqli_fetch_assoc($result)) {
        $records[] = $row;
    }
    
    echo json_encode(['success' => true, 'salary_records' => $records]);
}

function getMySalary($conn) {
    $userId = $_SESSION['user']['id'];
    
    $query = "SELECT * FROM salary_records 
              WHERE user_id = '$userId' 
              ORDER BY month DESC";
    
    $result = mysqli_query($conn, $query);
    
    $records = [];
    while ($row = mysqli_fetch_assoc($result)) {
        $records[] = $row;
    }
    
    echo json_encode(['success' => true, 'salary_records' => $records]);
}

function getSalaryRecord($conn, $id) {
    global $canViewSalary;
    
    if (!$canViewSalary) {
        echo json_encode(['success' => false, 'message' => 'Permission denied']);
        return;
    }
    
    $id = mysqli_real_escape_string($conn, $id);
    
    $query = "SELECT sr.*, u.name as employee_name, u.email as employee_email
              FROM salary_records sr
              JOIN users u ON sr.user_id = u.id
              WHERE sr.id = '$id'";
    
    $result = mysqli_query($conn, $query);
    
    if (mysqli_num_rows($result) > 0) {
        $record = mysqli_fetch_assoc($result);
        echo json_encode(['success' => true, 'salary_record' => $record]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Salary record not found']);
    }
}

function getEmployeeSalary($conn, $userId) {
    global $canViewSalary;
    
    if (!$canViewSalary) {
        echo json_encode(['success' => false, 'message' => 'Permission denied']);
        return;
    }
    
    $userId = mysqli_real_escape_string($conn, $userId);
    
    $query = "SELECT * FROM salary_records 
              WHERE user_id = '$userId' 
              ORDER BY month DESC";
    
    $result = mysqli_query($conn, $query);
    
    $records = [];
    while ($row = mysqli_fetch_assoc($result)) {
        $records[] = $row;
    }
    
    echo json_encode(['success' => true, 'salary_records' => $records]);
}

function createSalaryRecord($data, $conn) {
    $user_id = mysqli_real_escape_string($conn, $data['user_id'] ?? '');
    $month = mysqli_real_escape_string($conn, $data['month'] ?? '');
    $basic_salary = mysqli_real_escape_string($conn, $data['basic_salary'] ?? 0);
    $allowances = mysqli_real_escape_string($conn, $data['allowances'] ?? 0);
    $deductions = mysqli_real_escape_string($conn, $data['deductions'] ?? 0);
    $net_salary = mysqli_real_escape_string($conn, $data['net_salary'] ?? 0);
    $notes = mysqli_real_escape_string($conn, $data['notes'] ?? '');
    
    if (empty($user_id) || empty($month)) {
        echo json_encode(['success' => false, 'message' => 'User ID and month are required']);
        return;
    }
    
    // Calculate net salary if not provided
    if (empty($net_salary)) {
        $net_salary = $basic_salary + $allowances - $deductions;
    }
    
    // Check for duplicate
    $checkQuery = "SELECT id FROM salary_records WHERE user_id = '$user_id' AND month = '$month'";
    $checkResult = mysqli_query($conn, $checkQuery);
    
    if (mysqli_num_rows($checkResult) > 0) {
        echo json_encode(['success' => false, 'message' => 'Salary record for this month already exists']);
        return;
    }
    
    $query = "INSERT INTO salary_records (user_id, month, basic_salary, allowances, deductions, net_salary, notes, status)
              VALUES ('$user_id', '$month', '$basic_salary', '$allowances', '$deductions', '$net_salary', '$notes', 'pending')";
    
    if (mysqli_query($conn, $query)) {
        echo json_encode(['success' => true, 'message' => 'Salary record created successfully']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Error creating salary record: ' . mysqli_error($conn)]);
    }
}

function updateSalaryRecord($data, $conn) {
    $id = mysqli_real_escape_string($conn, $data['id'] ?? 0);
    $basic_salary = mysqli_real_escape_string($conn, $data['basic_salary'] ?? 0);
    $allowances = mysqli_real_escape_string($conn, $data['allowances'] ?? 0);
    $deductions = mysqli_real_escape_string($conn, $data['deductions'] ?? 0);
    $net_salary = mysqli_real_escape_string($conn, $data['net_salary'] ?? 0);
    $notes = mysqli_real_escape_string($conn, $data['notes'] ?? '');
    
    if (empty($id)) {
        echo json_encode(['success' => false, 'message' => 'Salary record ID is required']);
        return;
    }
    
    // Calculate net salary if not provided
    if (empty($net_salary)) {
        $net_salary = $basic_salary + $allowances - $deductions;
    }
    
    $query = "UPDATE salary_records SET 
              basic_salary = '$basic_salary', 
              allowances = '$allowances', 
              deductions = '$deductions', 
              net_salary = '$net_salary', 
              notes = '$notes' 
              WHERE id = '$id'";
    
    if (mysqli_query($conn, $query)) {
        echo json_encode(['success' => true, 'message' => 'Salary record updated successfully']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Error updating salary record: ' . mysqli_error($conn)]);
    }
}

function markSalaryPaid($data, $conn) {
    $id = mysqli_real_escape_string($conn, $data['id'] ?? 0);
    $payment_date = mysqli_real_escape_string($conn, $data['payment_date'] ?? date('Y-m-d'));
    
    if (empty($id)) {
        echo json_encode(['success' => false, 'message' => 'Salary record ID is required']);
        return;
    }
    
    $query = "UPDATE salary_records SET 
              status = 'paid', 
              payment_date = '$payment_date' 
              WHERE id = '$id'";
    
    if (mysqli_query($conn, $query)) {
        echo json_encode(['success' => true, 'message' => 'Salary marked as paid']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Error updating salary record: ' . mysqli_error($conn)]);
    }
}

// Get list of employees for dropdown
if (isset($_GET['action']) && $_GET['action'] === 'employees') {
    $query = "SELECT u.id, u.name, u.email, ep.salary, ep.position, d.name as department
              FROM users u
              LEFT JOIN employee_profiles ep ON u.id = ep.user_id
              LEFT JOIN departments d ON ep.department_id = d.id
              WHERE u.role NOT IN ('owner', 'partner')
              ORDER BY u.name";
    $result = mysqli_query($conn, $query);
    
    $employees = [];
    while ($row = mysqli_fetch_assoc($result)) {
        $employees[] = $row;
    }
    
    echo json_encode(['success' => true, 'employees' => $employees]);
}
?>
