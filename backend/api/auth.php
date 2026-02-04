<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Credentials: true');

// Set session cookie parameters for cross-origin requests
session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'domain' => '',
    'secure' => false,
    'httponly' => true,
    'samesite' => 'Lax'
]);

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../config/database.php';

session_start();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (isset($data['action'])) {
        switch ($data['action']) {
            case 'login':
                handleLogin($data, $conn);
                break;
            case 'logout':
                handleLogout();
                break;
            case 'change-password':
                handleChangePassword($data, $conn);
                break;
            default:
                echo json_encode(['success' => false, 'message' => 'Invalid action']);
        }
    }
} elseif ($_SERVER['REQUEST_METHOD'] === 'GET') {
    handleAuthCheck();
}

function handleLogin($data, $conn) {
    $email = mysqli_real_escape_string($conn, $data['email'] ?? '');
    $password = $data['password'] ?? '';

    if (empty($email) || empty($password)) {
        echo json_encode(['success' => false, 'message' => 'Email and password are required']);
        return;
    }

    // Get user with role_id - handle both new and old users
    $query = mysqli_query($conn, "SELECT u.*, r.name as role_name, r.permissions 
                                    FROM users u 
                                    LEFT JOIN roles r ON u.role_id = r.id 
                                    WHERE u.email = '$email'");

    if (mysqli_num_rows($query) > 0) {
        $user = mysqli_fetch_assoc($query);

        // Check password using password_hash if available, otherwise fallback to plain text
        $passwordValid = false;
        if (!empty($user['password_hash'])) {
            // Use hashed password verification
            $passwordValid = password_verify($password, $user['password_hash']);
            
            // If password is plain text, verify and then update to hash
            if (!$passwordValid && $user['password'] === $password) {
                $passwordValid = true;
                // Update to hashed password
                $newHash = password_hash($password, PASSWORD_DEFAULT);
                mysqli_query($conn, "UPDATE users SET password_hash = '$newHash' WHERE id = {$user['id']}");
            }
        } else {
            // Fallback to plain text for backward compatibility
            $passwordValid = ($password === $user['password']);
            // Update to hashed if plain text matches
            if ($passwordValid) {
                $newHash = password_hash($password, PASSWORD_DEFAULT);
                mysqli_query($conn, "UPDATE users SET password_hash = '$newHash' WHERE id = {$user['id']}");
            }
        }

        if ($passwordValid) {
            // Get role from role_name or fallback to old role column
            $roleName = $user['role_name'] ?: ($user['role'] ?? 'employee');
            $roleId = $user['role_id'] ?? 6; // Default to employee if no role_id
            
            // Store user data in session (excluding sensitive data)
            $_SESSION['user'] = [
                'id' => $user['id'],
                'name' => $user['name'],
                'email' => $user['email'],
                'role' => $roleName,
                'role_id' => $roleId,
                'permissions' => $user['permissions'] ? json_decode($user['permissions'], true) : []
            ];
            
            echo json_encode([
                'success' => true, 
                'message' => 'Login successful',
                'user' => [
                    'id' => $user['id'],
                    'name' => $user['name'],
                    'email' => $user['email'],
                    'role' => $roleName,
                    'role_id' => $roleId
                ]
            ]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Incorrect password']);
        }
    } else {
        echo json_encode(['success' => false, 'message' => 'User not found']);
    }
}

function handleLogout() {
    session_destroy();
    echo json_encode(['success' => true, 'message' => 'Logged out successfully']);
}

function handleAuthCheck() {
    if (isset($_SESSION['user'])) {
        $user = $_SESSION['user'];
        echo json_encode([
            'success' => true,
            'authenticated' => true,
            'user' => [
                'id' => $user['id'],
                'name' => $user['name'],
                'email' => $user['email'],
                'role' => $user['role'],
                'role_id' => $user['role_id']
            ]
        ]);
    } else {
        echo json_encode([
            'success' => true,
            'authenticated' => false
        ]);
    }
}

function handleChangePassword($data, $conn) {
    if (!isset($_SESSION['user'])) {
        echo json_encode(['success' => false, 'message' => 'Unauthorized']);
        return;
    }

    $userId = $_SESSION['user']['id'];
    $currentPassword = $data['current_password'] ?? '';
    $newPassword = $data['new_password'] ?? '';

    if (empty($currentPassword) || empty($newPassword)) {
        echo json_encode(['success' => false, 'message' => 'Current and new password are required']);
        return;
    }

    // Get current password hash
    $query = mysqli_query($conn, "SELECT password_hash FROM users WHERE id = '$userId'");
    $user = mysqli_fetch_assoc($query);

    // Verify current password
    $passwordValid = false;
    if (!empty($user['password_hash'])) {
        $passwordValid = password_verify($currentPassword, $user['password_hash']);
        if (!$passwordValid && $user['password_hash'] === $currentPassword) {
            $passwordValid = true;
        }
    }

    if (!$passwordValid) {
        echo json_encode(['success' => false, 'message' => 'Current password is incorrect']);
        return;
    }

    // Hash new password and update
    $newHash = password_hash($newPassword, PASSWORD_DEFAULT);
    mysqli_query($conn, "UPDATE users SET password_hash = '$newHash' WHERE id = '$userId'");

    echo json_encode(['success' => true, 'message' => 'Password changed successfully']);
}
?>
