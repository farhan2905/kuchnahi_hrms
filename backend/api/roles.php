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

// Check if user has permission to manage roles
$userRole = $_SESSION['user']['role'] ?? '';
$canManageRoles = in_array($userRole, ['owner', 'partner', 'cto']);

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    getRoles($conn);
} elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (isset($data['action'])) {
        switch ($data['action']) {
            case 'create':
                if (!$canManageRoles) {
                    echo json_encode(['success' => false, 'message' => 'Permission denied']);
                    exit;
                }
                createRole($data, $conn);
                break;
            case 'update':
                if (!$canManageRoles) {
                    echo json_encode(['success' => false, 'message' => 'Permission denied']);
                    exit;
                }
                updateRole($data, $conn);
                break;
            case 'delete':
                if (!$canManageRoles) {
                    echo json_encode(['success' => false, 'message' => 'Permission denied']);
                    exit;
                }
                deleteRole($data['id'], $conn);
                break;
            default:
                echo json_encode(['success' => false, 'message' => 'Invalid action']);
        }
    }
}

function getRoles($conn) {
    $query = "SELECT * FROM roles ORDER BY level DESC";
    $result = mysqli_query($conn, $query);
    
    $roles = [];
    while ($row = mysqli_fetch_assoc($result)) {
        $roles[] = $row;
    }
    
    echo json_encode(['success' => true, 'roles' => $roles]);
}

function createRole($data, $conn) {
    $name = mysqli_real_escape_string($conn, $data['name'] ?? '');
    $description = mysqli_real_escape_string($conn, $data['description'] ?? '');
    $level = mysqli_real_escape_string($conn, $data['level'] ?? 0);
    $permissions = mysqli_real_escape_string($conn, json_encode($data['permissions'] ?? []));
    
    if (empty($name)) {
        echo json_encode(['success' => false, 'message' => 'Role name is required']);
        return;
    }
    
    $query = "INSERT INTO roles (name, description, level, permissions) 
              VALUES ('$name', '$description', '$level', '$permissions')";
    
    if (mysqli_query($conn, $query)) {
        echo json_encode(['success' => true, 'message' => 'Role created successfully']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Error creating role: ' . mysqli_error($conn)]);
    }
}

function updateRole($data, $conn) {
    $id = mysqli_real_escape_string($conn, $data['id'] ?? 0);
    $name = mysqli_real_escape_string($conn, $data['name'] ?? '');
    $description = mysqli_real_escape_string($conn, $data['description'] ?? '');
    $level = mysqli_real_escape_string($conn, $data['level'] ?? 0);
    $permissions = mysqli_real_escape_string($conn, json_encode($data['permissions'] ?? []));
    
    if (empty($id)) {
        echo json_encode(['success' => false, 'message' => 'Role ID is required']);
        return;
    }
    
    // Prevent updating owner and partner roles
    $checkQuery = "SELECT name FROM roles WHERE id = '$id'";
    $checkResult = mysqli_query($conn, $checkQuery);
    $role = mysqli_fetch_assoc($checkResult);
    
    if (in_array($role['name'], ['owner', 'partner'])) {
        echo json_encode(['success' => false, 'message' => 'Cannot modify system roles']);
        return;
    }
    
    $query = "UPDATE roles SET 
              name = '$name', 
              description = '$description', 
              level = '$level', 
              permissions = '$permissions' 
              WHERE id = '$id'";
    
    if (mysqli_query($conn, $query)) {
        echo json_encode(['success' => true, 'message' => 'Role updated successfully']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Error updating role: ' . mysqli_error($conn)]);
    }
}

function deleteRole($id, $conn) {
    $id = mysqli_real_escape_string($conn, $id);
    
    if (empty($id)) {
        echo json_encode(['success' => false, 'message' => 'Role ID is required']);
        return;
    }
    
    // Prevent deleting owner and partner roles
    $checkQuery = "SELECT name FROM roles WHERE id = '$id'";
    $checkResult = mysqli_query($conn, $checkQuery);
    $role = mysqli_fetch_assoc($checkResult);
    
    if (in_array($role['name'], ['owner', 'partner', 'cto', 'admin'])) {
        echo json_encode(['success' => false, 'message' => 'Cannot delete system roles']);
        return;
    }
    
    // Check if any users have this role
    $userCheck = mysqli_query($conn, "SELECT id FROM users WHERE role_id = '$id' LIMIT 1");
    if (mysqli_num_rows($userCheck) > 0) {
        echo json_encode(['success' => false, 'message' => 'Cannot delete role with assigned users']);
        return;
    }
    
    $query = "DELETE FROM roles WHERE id = '$id'";
    
    if (mysqli_query($conn, $query)) {
        echo json_encode(['success' => true, 'message' => 'Role deleted successfully']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Error deleting role: ' . mysqli_error($conn)]);
    }
}
?>
