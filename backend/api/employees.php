<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../config/database.php';
require_once '../middleware/auth-check.php';

session_start();

// Check if user is authenticated
if (!isset($_SESSION['user'])) {
    echo json_encode(['success' => false, 'message' => 'Unauthorized access']);
    exit;
}

// Get user role and permissions
$userRole = $_SESSION['user']['role'] ?? '';
$userPermissions = $_SESSION['user']['permissions'] ?? [];

// Helper function to check permissions
function hasPermission($permission, $userPermissions) {
    if (isset($userPermissions['all']) && $userPermissions['all'] === true) {
        return true;
    }
    return isset($userPermissions[$permission]) && $userPermissions[$permission];
}

// Role hierarchy check
$canManageEmployees = in_array($userRole, ['owner', 'partner', 'cto', 'tl', 'admin']);

// Handle file upload POST requests separately
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action'])) {
    $data = $_POST;

    switch ($data['action']) {
        case 'add':
            if (!$canManageEmployees) {
                echo json_encode(['success' => false, 'message' => 'Permission denied']);
                exit;
            }
            addEmployee($data, $conn);
            break;
        case 'update':
            if (!$canManageEmployees) {
                echo json_encode(['success' => false, 'message' => 'Permission denied']);
                exit;
            }
            updateEmployee($data, $conn);
            break;
        case 'delete':
            if (!$canManageEmployees || !hasPermission('employees', $userPermissions)) {
                echo json_encode(['success' => false, 'message' => 'Permission denied']);
                exit;
            }
            deleteEmployee($data['id'], $conn);
            break;
        default:
            echo json_encode(['success' => false, 'message' => 'Invalid action']);
    }
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (isset($_GET['action'])) {
        switch ($_GET['action']) {
            case 'list':
                getEmployees($conn);
                break;
            case 'get':
                getEmployee($conn, $_GET['id']);
                break;
            case 'roles':
                getRoles($conn);
                break;
            case 'my-profile':
                getMyProfile($conn);
                break;
            default:
                echo json_encode(['success' => false, 'message' => 'Invalid action']);
        }
    } else {
        getEmployees($conn);
    }
} elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (isset($data['action'])) {
        switch ($data['action']) {
            case 'add':
                if (!$canManageEmployees) {
                    echo json_encode(['success' => false, 'message' => 'Permission denied']);
                    exit;
                }
                addEmployee($data, $conn);
                break;
            case 'update':
                if (!$canManageEmployees) {
                    echo json_encode(['success' => false, 'message' => 'Permission denied']);
                    exit;
                }
                updateEmployee($data, $conn);
                break;
            case 'delete':
                if (!$canManageEmployees || !hasPermission('employees', $userPermissions)) {
                    echo json_encode(['success' => false, 'message' => 'Permission denied']);
                    exit;
                }
                deleteEmployee($data['id'], $conn);
                break;
            default:
                echo json_encode(['success' => false, 'message' => 'Invalid action']);
        }
    }
}

function getEmployees($conn) {
    // Try to get profile_image if column exists
    $profileImageColumn = "";
    $testQuery = "SHOW COLUMNS FROM employee_profiles LIKE 'profile_image'";
    $testResult = mysqli_query($conn, $testQuery);
    if (mysqli_num_rows($testResult) > 0) {
        $profileImageColumn = ", ep.profile_image";
    }

    $query = "SELECT u.id, u.name, u.email, u.role, u.role_id, u.created_at,
              ep.department_id, ep.position, ep.phone, ep.address, ep.date_of_birth,
              ep.hire_date, ep.salary{$profileImageColumn}, d.name as department_name
              FROM users u
              LEFT JOIN employee_profiles ep ON u.id = ep.user_id
              LEFT JOIN departments d ON ep.department_id = d.id
              WHERE u.role NOT IN ('owner', 'partner')
              ORDER BY u.created_at DESC";

    $result = mysqli_query($conn, $query);

    if (!$result) {
        // If query fails, try without profile_image
        $fallbackQuery = "SELECT u.id, u.name, u.email, u.role, u.role_id, u.created_at,
                         ep.department_id, ep.position, ep.phone, ep.address, ep.date_of_birth,
                         ep.hire_date, ep.salary, d.name as department_name
                         FROM users u
                         LEFT JOIN employee_profiles ep ON u.id = ep.user_id
                         LEFT JOIN departments d ON ep.department_id = d.id
                         WHERE u.role NOT IN ('owner', 'partner')
                         ORDER BY u.created_at DESC";
        $result = mysqli_query($conn, $fallbackQuery);
    }

    $employees = [];
    while ($row = mysqli_fetch_assoc($result)) {
        // Add profile_image as null if not in result
        if (!isset($row['profile_image'])) {
            $row['profile_image'] = null;
        }
        $employees[] = $row;
    }

    echo json_encode(['success' => true, 'employees' => $employees]);
}

function getEmployee($conn, $id) {
    $id = mysqli_real_escape_string($conn, $id);
    $query = "SELECT u.id, u.name, u.email, u.role, u.role_id,
              ep.department_id, ep.position, ep.phone, ep.address, ep.date_of_birth, 
              ep.hire_date, ep.salary
              FROM users u
              LEFT JOIN employee_profiles ep ON u.id = ep.user_id
              WHERE u.id = '$id'";
    
    $result = mysqli_query($conn, $query);
    
    if (mysqli_num_rows($result) > 0) {
        $employee = mysqli_fetch_assoc($result);
        echo json_encode(['success' => true, 'employee' => $employee]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Employee not found']);
    }
}

function getMyProfile($conn) {
    if (!isset($_SESSION['user'])) {
        echo json_encode(['success' => false, 'message' => 'Unauthorized']);
        return;
    }
    
    $userId = $_SESSION['user']['id'];
    $query = "SELECT u.id, u.name, u.email, u.role, u.role_id,
              ep.department_id, ep.position, ep.phone, ep.address, ep.date_of_birth, 
              ep.hire_date, ep.salary, d.name as department_name
              FROM users u
              LEFT JOIN employee_profiles ep ON u.id = ep.user_id
              LEFT JOIN departments d ON ep.department_id = d.id
              WHERE u.id = '$userId'";
    
    $result = mysqli_query($conn, $query);
    
    if (mysqli_num_rows($result) > 0) {
        $employee = mysqli_fetch_assoc($result);
        echo json_encode(['success' => true, 'employee' => $employee]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Profile not found']);
    }
}

function getRoles($conn) {
    $query = "SELECT id, name, description, level FROM roles ORDER BY level DESC";
    $result = mysqli_query($conn, $query);
    
    $roles = [];
    while ($row = mysqli_fetch_assoc($result)) {
        $roles[] = $row;
    }
    
    echo json_encode(['success' => true, 'roles' => $roles]);
}

function addEmployee($data, $conn) {
    $name = mysqli_real_escape_string($conn, $data['name']);
    $email = mysqli_real_escape_string($conn, $data['email']);
    $password = $data['password'] ?? 'emp123';
    $role = mysqli_real_escape_string($conn, $data['role'] ?? 'employee');
    $role_id = mysqli_real_escape_string($conn, $data['role_id'] ?? NULL);
    $department_id = mysqli_real_escape_string($conn, $data['department_id'] ?? NULL);
    $position = mysqli_real_escape_string($conn, $data['position'] ?? NULL);
    $phone = mysqli_real_escape_string($conn, $data['phone'] ?? NULL);
    $address = mysqli_real_escape_string($conn, $data['address'] ?? NULL);
    $date_of_birth = mysqli_real_escape_string($conn, $data['date_of_birth'] ?? NULL);
    $hire_date = mysqli_real_escape_string($conn, $data['hire_date'] ?? NULL);
    $salary = mysqli_real_escape_string($conn, $data['salary'] ?? NULL);

    // Check if email already exists
    $checkQuery = "SELECT id FROM users WHERE email = '$email'";
    $checkResult = mysqli_query($conn, $checkQuery);

    if (mysqli_num_rows($checkResult) > 0) {
        echo json_encode(['success' => false, 'message' => 'Email already exists']);
        return;
    }

    // Get role_id if not provided
    if (empty($role_id)) {
        $roleQuery = mysqli_query($conn, "SELECT id FROM roles WHERE name = '$role'");
        if (mysqli_num_rows($roleQuery) > 0) {
            $roleRow = mysqli_fetch_assoc($roleQuery);
            $role_id = $roleRow['id'];
        }
    }

    // Start transaction
    mysqli_begin_transaction($conn);

    try {
        // Hash the password
        $passwordHash = password_hash($password, PASSWORD_DEFAULT);
        
        // Insert user with hashed password
        $userQuery = "INSERT INTO users (name, email, password, password_hash, role, role_id) 
                      VALUES ('$name', '$email', '$password', '$passwordHash', '$role', " . ($role_id ? "'$role_id'" : 'NULL') . ")";
        mysqli_query($conn, $userQuery);
        $user_id = mysqli_insert_id($conn);

        // Handle profile image upload
        $profileImagePath = null;
        if (isset($_FILES['profile_image']) && $_FILES['profile_image']['error'] === UPLOAD_ERR_OK) {
            $uploadDir = '../../uploads/profiles/';
            if (!is_dir($uploadDir)) {
                mkdir($uploadDir, 0755, true);
            }

            $fileExtension = pathinfo($_FILES['profile_image']['name'], PATHINFO_EXTENSION);
            $fileName = 'profile_' . $user_id . '_' . time() . '.' . $fileExtension;
            $uploadPath = $uploadDir . $fileName;

            if (move_uploaded_file($_FILES['profile_image']['tmp_name'], $uploadPath)) {
                $profileImagePath = 'uploads/profiles/' . $fileName;
            }
        }

        // Insert employee profile
        $profileQuery = "INSERT INTO employee_profiles (user_id, department_id, position, phone, address, date_of_birth, hire_date, salary, profile_image)
                        VALUES ('$user_id', " . ($department_id ? "'$department_id'" : 'NULL') . ", " .
                        ($position ? "'$position'" : 'NULL') . ", " .
                        ($phone ? "'$phone'" : 'NULL') . ", " .
                        ($address ? "'$address'" : 'NULL') . ", " .
                        ($date_of_birth ? "'$date_of_birth'" : 'NULL') . ", " .
                        ($hire_date ? "'$hire_date'" : 'NULL') . ", " .
                        ($salary ? "'$salary'" : 'NULL') . ", " .
                        ($profileImagePath ? "'$profileImagePath'" : 'NULL') . ")";

        mysqli_query($conn, $profileQuery);

        // Initialize leave balances for this employee
        $year = date('Y');
        $ltQuery = "SELECT id, days_allowed FROM leave_types";
        $ltResult = mysqli_query($conn, $ltQuery);
        while ($ltRow = mysqli_fetch_assoc($ltResult)) {
            $ltId = $ltRow['id'];
            $daysAllowed = $ltRow['days_allowed'];
            mysqli_query($conn, "INSERT INTO leave_balances (user_id, leave_type_id, year, total_allowed, used, remaining)
                                 VALUES ('$user_id', '$ltId', '$year', '$daysAllowed', 0, '$daysAllowed')
                                 ON DUPLICATE KEY UPDATE total_allowed = '$daysAllowed'");
        }

        mysqli_commit($conn);
        echo json_encode(['success' => true, 'message' => 'Employee added successfully']);
    } catch (Exception $e) {
        mysqli_rollback($conn);
        echo json_encode(['success' => false, 'message' => 'Error adding employee: ' . $e->getMessage()]);
    }
}

function updateEmployee($data, $conn) {
    $id = mysqli_real_escape_string($conn, $data['id']);
    $name = mysqli_real_escape_string($conn, $data['name']);
    $email = mysqli_real_escape_string($conn, $data['email']);
    $role = mysqli_real_escape_string($conn, $data['role'] ?? NULL);
    $role_id = mysqli_real_escape_string($conn, $data['role_id'] ?? NULL);
    $department_id = mysqli_real_escape_string($conn, $data['department_id'] ?? NULL);
    $position = mysqli_real_escape_string($conn, $data['position'] ?? NULL);
    $phone = mysqli_real_escape_string($conn, $data['phone'] ?? NULL);
    $address = mysqli_real_escape_string($conn, $data['address'] ?? NULL);
    $date_of_birth = mysqli_real_escape_string($conn, $data['date_of_birth'] ?? NULL);
    $hire_date = mysqli_real_escape_string($conn, $data['hire_date'] ?? NULL);
    $salary = mysqli_real_escape_string($conn, $data['salary'] ?? NULL);

    // Check if email already exists for another user
    $checkQuery = "SELECT id FROM users WHERE email = '$email' AND id != '$id'";
    $checkResult = mysqli_query($conn, $checkQuery);

    if (mysqli_num_rows($checkResult) > 0) {
        echo json_encode(['success' => false, 'message' => 'Email already exists']);
        return;
    }

    // Start transaction
    mysqli_begin_transaction($conn);

    try {
        // Update user
        $userQuery = "UPDATE users SET name = '$name', email = '$email'";
        if (!empty($role)) {
            $userQuery .= ", role = '$role'";
        }
        if (!empty($role_id)) {
            $userQuery .= ", role_id = '$role_id'";
        }
        $userQuery .= " WHERE id = '$id'";
        mysqli_query($conn, $userQuery);

        // Update or insert employee profile
        $profileCheckQuery = "SELECT id FROM employee_profiles WHERE user_id = '$id'";
        $profileCheckResult = mysqli_query($conn, $profileCheckQuery);

        if (mysqli_num_rows($profileCheckResult) > 0) {
            $profileQuery = "UPDATE employee_profiles SET
                           department_id = " . ($department_id ? "'$department_id'" : 'NULL') . ",
                           position = " . ($position ? "'$position'" : 'NULL') . ",
                           phone = " . ($phone ? "'$phone'" : 'NULL') . ",
                           address = " . ($address ? "'$address'" : 'NULL') . ",
                           date_of_birth = " . ($date_of_birth ? "'$date_of_birth'" : 'NULL') . ",
                           hire_date = " . ($hire_date ? "'$hire_date'" : 'NULL') . ",
                           salary = " . ($salary ? "'$salary'" : 'NULL') .
                           " WHERE user_id = '$id'";
        } else {
            $profileQuery = "INSERT INTO employee_profiles (user_id, department_id, position, phone, address, date_of_birth, hire_date, salary)
                           VALUES ('$id', " . ($department_id ? "'$department_id'" : 'NULL') . ", " .
                           ($position ? "'$position'" : 'NULL') . ", " .
                           ($phone ? "'$phone'" : 'NULL') . ", " .
                           ($address ? "'$address'" : 'NULL') . ", " .
                           ($date_of_birth ? "'$date_of_birth'" : 'NULL') . ", " .
                           ($hire_date ? "'$hire_date'" : 'NULL') . ", " .
                           ($salary ? "'$salary'" : 'NULL') . ")";
        }
        mysqli_query($conn, $profileQuery);

        mysqli_commit($conn);
        echo json_encode(['success' => true, 'message' => 'Employee updated successfully']);
    } catch (Exception $e) {
        mysqli_rollback($conn);
        echo json_encode(['success' => false, 'message' => 'Error updating employee: ' . $e->getMessage()]);
    }
}

function deleteEmployee($id, $conn) {
    $id = mysqli_real_escape_string($conn, $id);

    // Start transaction
    mysqli_begin_transaction($conn);

    try {
        // Delete related attendance records
        mysqli_query($conn, "DELETE FROM attendance WHERE user_id = '$id'");

        // Delete related tasks
        mysqli_query($conn, "DELETE FROM tasks WHERE user_id = '$id'");

        // Delete related daily updates
        mysqli_query($conn, "DELETE FROM daily_updates WHERE user_id = '$id'");

        // Delete related leave requests
        mysqli_query($conn, "DELETE FROM leave_requests WHERE user_id = '$id'");

        // Delete related leave balances
        mysqli_query($conn, "DELETE FROM leave_balances WHERE user_id = '$id'");

        // Delete related salary records
        mysqli_query($conn, "DELETE FROM salary_records WHERE user_id = '$id'");

        // Delete employee profile
        mysqli_query($conn, "DELETE FROM employee_profiles WHERE user_id = '$id'");
        
        // Delete user
        mysqli_query($conn, "DELETE FROM users WHERE id = '$id' AND role NOT IN ('owner', 'partner')");

        mysqli_commit($conn);
        echo json_encode(['success' => true, 'message' => 'Employee deleted successfully']);
    } catch (Exception $e) {
        mysqli_rollback($conn);
        echo json_encode(['success' => false, 'message' => 'Error deleting employee: ' . $e->getMessage()]);
    }
}

// Get departments for dropdown
if (isset($_GET['action']) && $_GET['action'] === 'departments') {
    $query = "SELECT id, name FROM departments ORDER BY name";
    $result = mysqli_query($conn, $query);
    
    $departments = [];
    while ($row = mysqli_fetch_assoc($result)) {
        $departments[] = $row;
    }
    
    echo json_encode(['success' => true, 'departments' => $departments]);
}
?>
