<?php
require_once '../config/config_sqlite.php';

$user = authenticate();
requireRole($user, 'staff', 'admin');

$conn = getDBConnection();

if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['action']) && $_GET['action'] === 'stats') {
    // Dashboard statistics
    
    // Total bookings this month
    $today = date('Y-m-d');
    $monthStart = date('Y-m-01');
    $sixMonthsAgo = date('Y-m-d', strtotime('-6 months'));
    $stmt = $conn->prepare("
        SELECT COUNT(*) as total, SUM(total_price + insurance_fee) as revenue
        FROM bookings
        WHERE created_at >= ?
          AND status IN ('confirmed', 'completed')
    ");
    $stmt->execute([$monthStart]);
    $monthStats = $stmt->fetch(PDO::FETCH_ASSOC);
    
    // Today's bookings
    $stmt = $conn->prepare("
        SELECT COUNT(*) as today_bookings
        FROM bookings
        WHERE (DATE(created_at) = ? OR start_date = ?)
          AND status IN ('pending', 'confirmed')
    ");
    $stmt->execute([$today, $today]);
    $todayStats = $stmt->fetch(PDO::FETCH_ASSOC);
    
    // Pending cancellations
    $stmt = $conn->prepare("
        SELECT COUNT(*) as pending_cancellations
        FROM cancellations
        WHERE status = 'pending'
    ");
    $stmt->execute();
    $cancelStats = $stmt->fetch(PDO::FETCH_ASSOC);
    
    // Equipment usage
    $stmt = $conn->query("
        SELECT e.name, COUNT(b.id) as booking_count, SUM(b.quantity) as total_quantity
        FROM equipment e
        LEFT JOIN bookings b ON e.id = b.equipment_id AND b.status IN ('confirmed', 'completed')
        GROUP BY e.id
        ORDER BY booking_count DESC
        LIMIT 5
    ");
    $equipmentUsage = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Monthly revenue chart (last 6 months)
    $stmt = $conn->prepare("
        SELECT 
            strftime('%Y-%m', created_at) as month,
            SUM(total_price + insurance_fee) as revenue,
            COUNT(*) as bookings
        FROM bookings
         WHERE created_at >= ?
          AND status IN ('confirmed', 'completed')
         GROUP BY strftime('%Y-%m', created_at)
         ORDER BY month ASC
    ");
    $stmt->execute([$sixMonthsAgo]);
    $monthlyRevenue = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    sendJSON([
        'total_bookings' => $monthStats['total'],
        'revenue' => $monthStats['revenue'] ?? 0,
        'today_bookings' => $todayStats['today_bookings'],
        'pending_cancellations' => $cancelStats['pending_cancellations'],
        'equipment_usage' => $equipmentUsage,
        'monthly_revenue' => $monthlyRevenue
    ]);
}

if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['action']) && $_GET['action'] === 'logs') {
    // Staff logs (admin only)
    requireRole($user, 'admin');
    
    $stmt = $conn->query("
        SELECT l.*, u.name as staff_name, u.email as staff_email
        FROM staff_logs l
        JOIN users u ON l.staff_id = u.id
        ORDER BY l.created_at DESC
        LIMIT 100
    ");
    $logs = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    sendJSON($logs);
}
?>
