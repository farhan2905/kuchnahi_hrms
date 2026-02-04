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

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (isset($_GET['action'])) {
        $adminRoles = ['owner', 'partner', 'cto', 'tl', 'admin'];
        $isAdmin = in_array($user['role'], $adminRoles);

        switch ($_GET['action']) {
            case 'my_tasks':
                getMyTasks($conn, $user_id);
                break;
            case 'all_tasks':
                if ($isAdmin) {
                    getAllTasks($conn);
                } else {
                    http_response_code(403);
                    echo json_encode(['success' => false, 'message' => 'Access denied']);
                }
                break;
            case 'all_assignments':
                if ($isAdmin) {
                    getAllTaskAssignments($conn);
                } else {
                    http_response_code(403);
                    echo json_encode(['success' => false, 'message' => 'Access denied']);
                }
                break;
            default:
                getMyTasks($conn, $user_id);
        }
    } else {
        getMyTasks($conn, $user_id);
    }
} elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);

    if (isset($data['action'])) {
        $adminRoles = ['owner', 'partner', 'cto', 'tl', 'admin'];
        $isAdmin = in_array($user['role'], $adminRoles);

        switch ($data['action']) {
            case 'create':
                createTask($conn, $user_id, $data);
                break;
            case 'assign':
                if ($isAdmin) {
                    assignTask($conn, $user_id, $data);
                } else {
                    http_response_code(403);
                    echo json_encode(['success' => false, 'message' => 'Admin access required']);
                }
                break;
            case 'update_status':
                updateTaskStatus($conn, $user_id, $data);
                break;
            default:
                echo json_encode(['success' => false, 'message' => 'Invalid action']);
        }
    }
} elseif ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    $data = json_decode(file_get_contents('php://input'), true);
    updateTask($conn, $user_id, $data);
} elseif ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    if (isset($_GET['id'])) {
        deleteTask($conn, $user_id, $_GET['id']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Task ID required']);
    }
}

function getMyTasks($conn, $user_id)
{
    $query = mysqli_query($conn, "
        SELECT * FROM tasks 
        WHERE user_id = '$user_id' 
        ORDER BY created_at DESC
    ");

    $tasks = [];
    while ($row = mysqli_fetch_assoc($query)) {
        $tasks[] = $row;
    }

    echo json_encode([
        'success' => true,
        'tasks' => $tasks
    ]);
}

function getAllTasks($conn)
{
    $query = mysqli_query($conn, "
        SELECT t.*, u.name, u.email 
        FROM tasks t 
        JOIN users u ON t.user_id = u.id 
        ORDER BY t.created_at DESC
    ");

    $tasks = [];
    while ($row = mysqli_fetch_assoc($query)) {
        $tasks[] = $row;
    }

    echo json_encode([
        'success' => true,
        'tasks' => $tasks
    ]);
}

function createTask($conn, $user_id, $data)
{
    $title = mysqli_real_escape_string($conn, $data['title']);
    $description = mysqli_real_escape_string($conn, $data['description'] ?? '');
    $due_date = mysqli_real_escape_string($conn, $data['due_date'] ?? null);
    $priority = mysqli_real_escape_string($conn, $data['priority'] ?? 'medium');

    $query = mysqli_query($conn, "
        INSERT INTO tasks (user_id, title, description, due_date, priority) 
        VALUES ('$user_id', '$title', '$description', " . ($due_date ? "'$due_date'" : "NULL") . ", '$priority')
    ");

    if ($query) {
        $task_id = mysqli_insert_id($conn);
        echo json_encode([
            'success' => true,
            'message' => 'Task created successfully',
            'task_id' => $task_id
        ]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Failed to create task']);
    }
}

function updateTaskStatus($conn, $user_id, $data)
{
    $task_id = mysqli_real_escape_string($conn, $data['task_id']);
    $status = mysqli_real_escape_string($conn, $data['status']);

    // Verify task belongs to user
    $check_query = mysqli_query($conn, "SELECT * FROM tasks WHERE id = '$task_id' AND user_id = '$user_id'");

    if (mysqli_num_rows($check_query) > 0) {
        $completed_at = ($status === 'completed') ? 'NOW()' : 'NULL';

        $query = mysqli_query($conn, "
            UPDATE tasks 
            SET status = '$status', 
                completed_at = $completed_at,
                updated_at = NOW()
            WHERE id = '$task_id' AND user_id = '$user_id'
        ");

        if ($query) {
            echo json_encode([
                'success' => true,
                'message' => 'Task status updated successfully'
            ]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Failed to update task status']);
        }
    } else {
        echo json_encode(['success' => false, 'message' => 'Task not found or access denied']);
    }
}

function updateTask($conn, $user_id, $data)
{
    $task_id = mysqli_real_escape_string($conn, $data['id']);
    $title = mysqli_real_escape_string($conn, $data['title']);
    $description = mysqli_real_escape_string($conn, $data['description'] ?? '');
    $due_date = mysqli_real_escape_string($conn, $data['due_date'] ?? null);
    $status = mysqli_real_escape_string($conn, $data['status'] ?? 'pending');
    $priority = mysqli_real_escape_string($conn, $data['priority'] ?? 'medium');

    // Verify task belongs to user
    $check_query = mysqli_query($conn, "SELECT * FROM tasks WHERE id = '$task_id' AND user_id = '$user_id'");

    if (mysqli_num_rows($check_query) > 0) {
        $completed_at = ($status === 'completed') ? 'NOW()' : 'NULL';

        $query = mysqli_query($conn, "
            UPDATE tasks 
            SET title = '$title',
                description = '$description',
                due_date = " . ($due_date ? "'$due_date'" : "NULL") . ",
                status = '$status',
                priority = '$priority',
                completed_at = $completed_at,
                updated_at = NOW()
            WHERE id = '$task_id' AND user_id = '$user_id'
        ");

        if ($query) {
            echo json_encode([
                'success' => true,
                'message' => 'Task updated successfully'
            ]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Failed to update task']);
        }
    } else {
        echo json_encode(['success' => false, 'message' => 'Task not found or access denied']);
    }
}

function assignTask($conn, $admin_id, $data)
{
    $employee_id = mysqli_real_escape_string($conn, $data['employee_id']);
    $title = mysqli_real_escape_string($conn, $data['title']);
    $description = mysqli_real_escape_string($conn, $data['description'] ?? '');
    $due_date = mysqli_real_escape_string($conn, $data['due_date'] ?? null);
    $priority = mysqli_real_escape_string($conn, $data['priority'] ?? 'medium');

    // Verify employee exists and is not an admin (admins shouldn't get assigned tasks)
    $adminRoles = ['owner', 'partner', 'cto', 'tl', 'admin'];
    $adminRolesStr = "'" . implode("','", $adminRoles) . "'";
    $employee_check = mysqli_query($conn, "SELECT * FROM users WHERE id = '$employee_id' AND role NOT IN ($adminRolesStr)");
    if (mysqli_num_rows($employee_check) === 0) {
        echo json_encode(['success' => false, 'message' => 'Invalid employee or cannot assign tasks to admin users']);
        return;
    }

    $query = mysqli_query($conn, "
        INSERT INTO tasks (user_id, title, description, due_date, priority, assigned_by)
        VALUES ('$employee_id', '$title', '$description', " . ($due_date ? "'$due_date'" : "NULL") . ", '$priority', '$admin_id')
    ");

    if ($query) {
        $task_id = mysqli_insert_id($conn);
        echo json_encode([
            'success' => true,
            'message' => 'Task assigned successfully',
            'task_id' => $task_id
        ]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Failed to assign task']);
    }
}

function deleteTask($conn, $user_id, $task_id)
{
    $task_id = mysqli_real_escape_string($conn, $task_id);

    // Verify task belongs to user
    $check_query = mysqli_query($conn, "SELECT * FROM tasks WHERE id = '$task_id' AND user_id = '$user_id'");

    if (mysqli_num_rows($check_query) > 0) {
        $query = mysqli_query($conn, "DELETE FROM tasks WHERE id = '$task_id' AND user_id = '$user_id'");

        if ($query) {
            echo json_encode([
                'success' => true,
                'message' => 'Task deleted successfully'
            ]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Failed to delete task']);
        }
    } else {
        echo json_encode(['success' => false, 'message' => 'Task not found or access denied']);
    }
}

function getAllTaskAssignments($conn)
{
    $query = mysqli_query($conn, "
        SELECT t.*, u.name as employee_name, u.email as employee_email
        FROM tasks t
        JOIN users u ON t.user_id = u.id
        ORDER BY t.created_at DESC
    ");

    $assignments = [];
    while ($row = mysqli_fetch_assoc($query)) {
        $assignments[] = $row;
    }

    echo json_encode([
        'success' => true,
        'assignments' => $assignments
    ]);
}

?>