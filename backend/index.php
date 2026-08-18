<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

error_reporting(E_ALL);
ini_set('display_errors', 0);
ini_set('log_errors', 1);
ini_set('error_log', __DIR__ . '/php_error.log');

$rawInput = file_get_contents('php://input');
error_log("[FPAS REQUEST] {$_SERVER['REQUEST_METHOD']} {$_SERVER['REQUEST_URI']} | Content-Type: " . ($_SERVER['CONTENT_TYPE'] ?? 'none') . " | Body: " . substr($rawInput, 0, 200));

require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/core/JWT.php';
require_once __DIR__ . '/core/Router.php';
require_once __DIR__ . '/core/Controller.php';
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/middleware/RoleMiddleware.php';
require_once __DIR__ . '/controllers/AuthController.php';
require_once __DIR__ . '/controllers/StaffController.php';
require_once __DIR__ . '/controllers/AppraisalController.php';
require_once __DIR__ . '/controllers/ApprovalController.php';
require_once __DIR__ . '/controllers/AnalyticsController.php';
require_once __DIR__ . '/controllers/DocumentController.php';
require_once __DIR__ . '/controllers/GalleryController.php';

$uri = urldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH));
$basePath = '/faculty project/backend';
$uri = str_replace($basePath, '', $uri);
$uri = trim($uri, '/');

$method = $_SERVER['REQUEST_METHOD'];

$router = new Router();

$router->post('login', [AuthController::class, 'login']);
$router->post('register', [AuthController::class, 'register']);
$router->post('forgot-password', [AuthController::class, 'forgotPassword']);
$router->post('reset-password', [AuthController::class, 'resetPassword']);

$router->get('staff/profile', [StaffController::class, 'getProfile'], ['AuthMiddleware']);
$router->put('staff/update', [StaffController::class, 'updateProfile'], ['AuthMiddleware']);
$router->put('staff/{id}/update', [StaffController::class, 'updateProfileById'], ['AuthMiddleware', 'RoleMiddleware:Admin']);
$router->get('staff/list', [StaffController::class, 'getAllStaff'], ['AuthMiddleware', 'RoleMiddleware:Admin,HOD,IQAC,Dean,Principal']);
$router->post('staff/create', [StaffController::class, 'createStaff'], ['AuthMiddleware', 'RoleMiddleware:Admin']);
$router->put('staff/{id}/toggle-active', [StaffController::class, 'toggleActive'], ['AuthMiddleware', 'RoleMiddleware:Admin']);
$router->post('staff/{id}/delete', [StaffController::class, 'deleteStaff'], ['AuthMiddleware', 'RoleMiddleware:Admin']);
$router->post('staff/profile/photo', [StaffController::class, 'uploadProfilePhoto'], ['AuthMiddleware']);
$router->post('staff/profile/photos', [StaffController::class, 'uploadProfilePhotoNew'], ['AuthMiddleware']);
$router->delete('staff/profile/photo', [StaffController::class, 'removeProfilePhoto'], ['AuthMiddleware']);
$router->post('staff/{id}/photo', [StaffController::class, 'uploadStaffPhoto'], ['AuthMiddleware', 'RoleMiddleware:Admin']);
$router->delete('staff/{id}/photo', [StaffController::class, 'removeStaffPhoto'], ['AuthMiddleware', 'RoleMiddleware:Admin']);
$router->get('staff/profile/photo/{filename}', [StaffController::class, 'serveProfilePhoto']);
$router->get('staff/profile/photos', [StaffController::class, 'getProfilePhotos'], ['AuthMiddleware']);
$router->put('staff/profile/photo/{id}/active', [StaffController::class, 'setActivePhoto'], ['AuthMiddleware']);
$router->delete('staff/profile/photo/{id}', [StaffController::class, 'deleteProfilePhoto'], ['AuthMiddleware']);
$router->get('staff/avatars', [StaffController::class, 'getAvatars'], ['AuthMiddleware']);
$router->put('staff/avatar', [StaffController::class, 'setAvatar'], ['AuthMiddleware']);
$router->get('staff/avatar/{filename}', [StaffController::class, 'serveAvatar']);

$router->get('academic-years', [StaffController::class, 'getAcademicYears'], ['AuthMiddleware']);
$router->post('academic-years', [StaffController::class, 'createAcademicYear'], ['AuthMiddleware', 'RoleMiddleware:Admin']);
$router->put('academic-years/{id}/activate', [StaffController::class, 'activateAcademicYear'], ['AuthMiddleware', 'RoleMiddleware:Admin']);
$router->post('academic-years/{id}/delete', [StaffController::class, 'deleteAcademicYear'], ['AuthMiddleware', 'RoleMiddleware:Admin']);

$router->post('appraisal/save', [AppraisalController::class, 'saveDraft'], ['AuthMiddleware']);
$router->post('appraisal/submit', [AppraisalController::class, 'submit'], ['AuthMiddleware']);
$router->post('appraisal/{id}/delete', [AppraisalController::class, 'deleteAppraisal'], ['AuthMiddleware']);
$router->get('appraisal/list', [AppraisalController::class, 'getList'], ['AuthMiddleware']);
$router->get('appraisal/{id}', [AppraisalController::class, 'getById'], ['AuthMiddleware']);
$router->get('appraisal/staff/{staff_id}/year/{year_id}', [AppraisalController::class, 'getByStaffAndYear'], ['AuthMiddleware']);
$router->post('appraisal/{id}/recalculate', [AppraisalController::class, 'recalculateScores'], ['AuthMiddleware']);

$router->post('approval/{id}', [ApprovalController::class, 'review'], ['AuthMiddleware', 'RoleMiddleware:HOD,IQAC,Dean,Principal']);
$router->get('approval/pending', [ApprovalController::class, 'getPending'], ['AuthMiddleware', 'RoleMiddleware:HOD,IQAC,Dean,Principal']);
$router->get('approval/history/{appraisal_id}', [ApprovalController::class, 'getHistory'], ['AuthMiddleware']);
$router->get('approval/department/{dept}', [ApprovalController::class, 'getByDepartment'], ['AuthMiddleware', 'RoleMiddleware:HOD,IQAC,Dean,Principal']);

$router->get('analytics/dashboard', [AnalyticsController::class, 'getDashboard'], ['AuthMiddleware']);
$router->get('analytics/department', [AnalyticsController::class, 'getDepartmentWise'], ['AuthMiddleware']);
$router->get('analytics/leaderboard', [AnalyticsController::class, 'getLeaderboard'], ['AuthMiddleware']);
$router->get('analytics/trends', [AnalyticsController::class, 'getYearlyTrends'], ['AuthMiddleware']);

$router->post('document/upload', [DocumentController::class, 'upload'], ['AuthMiddleware']);
$router->get('document/list', [DocumentController::class, 'getAll'], ['AuthMiddleware']);
$router->get('document/appraisal/{appraisal_id}', [DocumentController::class, 'getByAppraisal'], ['AuthMiddleware']);
$router->get('document/{id}', [DocumentController::class, 'getById'], ['AuthMiddleware']);
$router->get('document/{id}/serve', [DocumentController::class, 'serveFile'], ['AuthMiddleware']);
$router->post('document/{id}/verify', [DocumentController::class, 'verify'], ['AuthMiddleware', 'RoleMiddleware:HOD,IQAC,Dean,Principal']);
$router->post('document/{id}/delete', [DocumentController::class, 'deleteDocument'], ['AuthMiddleware']);

$router->post('gallery/upload', [GalleryController::class, 'upload'], ['AuthMiddleware']);
$router->get('gallery/list', [GalleryController::class, 'getAll'], ['AuthMiddleware']);
$router->get('gallery/photo/{filename}', [GalleryController::class, 'servePhoto']);
$router->post('gallery/{id}/delete', [GalleryController::class, 'deletePhoto'], ['AuthMiddleware']);

$router->get('report/{id}/pdf', [AppraisalController::class, 'generatePDF'], ['AuthMiddleware']);
$router->get('report/{id}/certificate', [AppraisalController::class, 'generateCertificate'], ['AuthMiddleware']);
    $router->get('notifications', [StaffController::class, 'getNotifications'], ['AuthMiddleware']);

    $router->post('notifications/{id}/read', [StaffController::class, 'markNotificationRead'], ['AuthMiddleware']);
    $router->post('notifications/read-all', [StaffController::class, 'markAllNotificationsRead'], ['AuthMiddleware']);

$router->get('audit-logs', [StaffController::class, 'getAuditLogs'], ['AuthMiddleware', 'RoleMiddleware:Admin']);
$router->delete('audit-logs/{id}', [StaffController::class, 'deleteAuditLog'], ['AuthMiddleware', 'RoleMiddleware:Admin']);
$router->post('audit-logs/user/{user_id}/delete', [StaffController::class, 'deleteAuditLogsByUser'], ['AuthMiddleware', 'RoleMiddleware:Admin']);
$router->post('audit-logs/clear', [StaffController::class, 'clearAuditLogs'], ['AuthMiddleware', 'RoleMiddleware:Admin']);
$router->post('audit-logs/delete-by-date', [StaffController::class, 'deleteAuditLogsByDateRange'], ['AuthMiddleware', 'RoleMiddleware:Admin']);
$router->post('audit-logs/bulk-delete', [StaffController::class, 'bulkDeleteAuditLogs'], ['AuthMiddleware', 'RoleMiddleware:Admin']);

$router->handle($uri, $method);
