<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Credentials: true');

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

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (isset($_GET['action'])) {
        switch ($_GET['action']) {
            case 'my_updates':
                getMyUpdates($conn, $user_id);
                break;
            case 'all_updates':
                if ($isAdmin) {
                    $employee_id = isset($_GET['employee_id']) ? $_GET['employee_id'] : null;
                    $month = isset($_GET['month']) ? $_GET['month'] : null;
                    getAllUpdates($conn, $employee_id, $month);
                } else {
                    http_response_code(403);
                    echo json_encode(['success' => false, 'message' => 'Access denied']);
                }
                break;
            default:
                getMyUpdates($conn, $user_id);
        }
    } else {
        getMyUpdates($conn, $user_id);
    }
} elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (isset($data['action'])) {
        switch ($data['action']) {
            case 'create':
                createUpdate($conn, $user_id, $data);
                break;
            default:
                echo json_encode(['success' => false, 'message' => 'Invalid action']);
        }
    }
} elseif ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    $data = json_decode(file_get_contents('php://input'), true);
    updateUpdate($conn, $user_id, $data);
} elseif ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    if (isset($_GET['id'])) {
        deleteUpdate($conn, $user_id, $_GET['id']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Update ID required']);
    }
}

function getMyUpdates($conn, $user_id) {
    $query = mysqli_query($conn, "
        SELECT * FROM daily_updates 
        WHERE user_id = '$user_id' 
        ORDER BY date DESC, created_at DESC
    ");
    
    $updates = [];
    while ($row = mysqli_fetch_assoc($query)) {
        $updates[] = $row;
    }
    
    echo json_encode([
        'success' => true,
        'updates' => $updates
    ]);
}

function getAllUpdates($conn, $employee_id = null, $month = null) {
    $where_clauses = [];

    if ($employee_id) {
        $employee_id = mysqli_real_escape_string($conn, $employee_id);
        $where_clauses[] = "d.user_id = '$employee_id'";
    }

    if ($month) {
        $month = mysqli_real_escape_string($conn, $month);
        // Extract year and month from YYYY-MM format
        $year = substr($month, 0, 4);
        $month_num = substr($month, 5, 2);
        $where_clauses[] = "YEAR(d.date) = '$year' AND MONTH(d.date) = '$month_num'";
    }

    $where_sql = !empty($where_clauses) ? "WHERE " . implode(" AND ", $where_clauses) : "";

    $query = mysqli_query($conn, "
        SELECT d.*, u.name, u.email
        FROM daily_updates d
        JOIN users u ON d.user_id = u.id
        $where_sql
        ORDER BY d.date DESC, d.created_at DESC
    ");

    $updates = [];
    while ($row = mysqli_fetch_assoc($query)) {
        $updates[] = $row;
    }

    echo json_encode([
        'success' => true,
        'updates' => $updates
    ]);
}

function createUpdate($conn, $user_id, $data) {
    $name = mysqli_real_escape_string($conn, $data['name']);
    $email = mysqli_real_escape_string($conn, $data['email']);
    $date = mysqli_real_escape_string($conn, $data['date']);
    $task_header = mysqli_real_escape_string($conn, $data['task_header']);
    $task_description = mysqli_real_escape_string($conn, $data['task_description']);
    
    $query = mysqli_query($conn, "
        INSERT INTO daily_updates (user_id, name, email, date, task_header, task_description) 
        VALUES ('$user_id', '$name', '$email', '$date', '$task_header', '$task_description')
    ");
    
    if ($query) {
        $update_id = mysqli_insert_id($conn);
        echo json_encode([
            'success' => true,
            'message' => 'Daily update submitted successfully',
            'update_id' => $update_id
        ]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Failed to submit daily update']);
    }
}

function updateUpdate($conn, $user_id, $data) {
    $update_id = mysqli_real_escape_string($conn, $data['id']);
    $name = mysqli_real_escape_string($conn, $data['name']);
    $email = mysqli_real_escape_string($conn, $data['email']);
    $date = mysqli_real_escape_string($conn, $data['date']);
    $task_header = mysqli_real_escape_string($conn, $data['task_header']);
    $task_description = mysqli_real_escape_string($conn, $data['task_description']);
    
    // Verify update belongs to user
    $check_query = mysqli_query($conn, "SELECT * FROM daily_updates WHERE id = '$update_id' AND user_id = '$user_id'");
    
    if (mysqli_num_rows($check_query) > 0) {
        $query = mysqli_query($conn, "
            UPDATE daily_updates 
            SET name = '$name',
                email = '$email',
                date = '$date',
                task_header = '$task_header',
                task_description = '$task_description'
            WHERE id = '$update_id' AND user_id = '$user_id'
        ");
        
        if ($query) {
            echo json_encode([
                'success' => true,
                'message' => 'Daily update updated successfully'
            ]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Failed to update daily update']);
        }
    } else {
        echo json_encode(['success' => false, 'message' => 'Update not found or access denied']);
    }
}

function deleteUpdate($conn, $user_id, $update_id) {
    $update_id = mysqli_real_escape_string($conn, $update_id);
    
    // Verify update belongs to user
    $check_query = mysqli_query($conn, "SELECT * FROM daily_updates WHERE id = '$update_id' AND user_id = '$user_id'");
    
    if (mysqli_num_rows($check_query) > 0) {
        $query = mysqli_query($conn, "DELETE FROM daily_updates WHERE id = '$update_id' AND user_id = '$user_id'");
        
        if ($query) {
            echo json_encode([
                'success' => true,
                'message' => 'Daily update deleted successfully'
            ]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Failed to delete daily update']);
        }
    } else {
        echo json_encode(['success' => false, 'message' => 'Update not found or access denied']);
    }
}
?>
