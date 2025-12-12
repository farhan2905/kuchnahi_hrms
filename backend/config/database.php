<?php
$host = "localhost";
$user = "root"; // default XAMPP username
$pass = "";     // default XAMPP password (empty)
$db   = "hrms_db";

$conn = mysqli_connect($host, $user, $pass, $db);

if (!$conn) {
    die("Database connection failed: " . mysqli_connect_error());
}
?>
