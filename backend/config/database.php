<?php
$host = "localhost";
$user = "root"; // default XAMPP username
$pass = "";     // default XAMPP password (empty)
$db   = "hrms_db";
$port = "3300"; // MySQL port

$conn = mysqli_connect($host, $user, $pass, $db, $port);

if (!$conn) {
    die("Database connection failed: " . mysqli_connect_error());
}
?>
