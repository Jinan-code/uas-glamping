<?php
// SQLite Database Connection
$envPath = __DIR__ . '/.env';
$env = [];
if (is_readable($envPath)) {
    foreach (file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        if (strpos(trim($line), '#') === 0 || strpos($line, '=') === false) continue;
        [$key, $value] = explode('=', $line, 2);
        $env[trim($key)] = trim($value, " \t\n\r\0\x0B\"");
    }
}

// DB_PATH can point to a persistent volume (e.g. /data/glamping.db) so data survives redeploys.
// On first use the bundled database is copied there as the seed.
$seedDb = __DIR__ . '/glamping.db';
$dbPath = getenv('DB_PATH') ?: ($env['DB_PATH'] ?? $seedDb);
if ($dbPath !== $seedDb && !file_exists($dbPath)) {
    $dir = dirname($dbPath);
    if (!is_dir($dir)) @mkdir($dir, 0775, true);
    @copy($seedDb, $dbPath);
}
define('DB_PATH', $dbPath);
define('JWT_SECRET', getenv('JWT_SECRET') ?: ($env['JWT_SECRET'] ?? 'change-this-secret-in-env'));

// CORS Headers
header('Access-Control-Allow-Origin: http://localhost');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json');

if (($_SERVER['REQUEST_METHOD'] ?? 'CLI') === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Database Connection
function getDBConnection() {
    try {
        $db = new PDO('sqlite:' . DB_PATH);
        $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $db->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
        
        // Enable foreign keys
        $db->exec('PRAGMA foreign_keys = ON');
        
        return $db;
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['message' => 'Database connection failed', 'error' => $e->getMessage()]);
        exit;
    }
}

// JWT Functions
function generateToken($userId, $email, $role) {
    $payload = [
        'id' => $userId,
        'email' => $email,
        'role' => $role,
        'exp' => time() + (7 * 24 * 60 * 60)
    ];
    
    $header = json_encode(['typ' => 'JWT', 'alg' => 'HS256']);
    $payload = json_encode($payload);
    
    $base64UrlHeader = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($header));
    $base64UrlPayload = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($payload));
    
    $signature = hash_hmac('sha256', $base64UrlHeader . "." . $base64UrlPayload, JWT_SECRET, true);
    $base64UrlSignature = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($signature));
    
    return $base64UrlHeader . "." . $base64UrlPayload . "." . $base64UrlSignature;
}

function verifyToken($token) {
    try {
        $tokenParts = explode('.', $token);
        if (count($tokenParts) !== 3) {
            return null;
        }
        
        list($header, $payload, $signature) = $tokenParts;
        
        $validSignature = hash_hmac('sha256', $header . "." . $payload, JWT_SECRET, true);
        $base64UrlSignature = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($validSignature));
        
        if ($signature !== $base64UrlSignature) {
            return null;
        }
        
        $payload = json_decode(base64_decode(str_replace(['-', '_'], ['+', '/'], $payload)), true);
        
        if ($payload['exp'] < time()) {
            return null;
        }
        
        return $payload;
    } catch (Exception $e) {
        return null;
    }
}

function authenticate() {
    $headers = getallheaders();
    $authHeader = isset($headers['Authorization']) ? $headers['Authorization'] : '';
    
    if (empty($authHeader) || !preg_match('/Bearer\s(\S+)/', $authHeader, $matches)) {
        http_response_code(401);
        echo json_encode(['message' => 'Authentication required']);
        exit;
    }
    
    $token = $matches[1];
    $user = verifyToken($token);
    
    if (!$user) {
        http_response_code(401);
        echo json_encode(['message' => 'Invalid token']);
        exit;
    }
    
    return $user;
}

function requireRole($user, ...$roles) {
    if (!in_array($user['role'], $roles)) {
        http_response_code(403);
        echo json_encode(['message' => 'Access denied']);
        exit;
    }
}

function sendJSON($data, $code = 200) {
    http_response_code($code);
    echo json_encode($data);
    exit;
}

function getRequestData() {
    return json_decode(file_get_contents('php://input'), true);
}
?>
