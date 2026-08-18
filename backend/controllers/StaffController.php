<?php
class StaffController extends Controller {
    public function getProfile($params, $input) {
        $user = $this->getCurrentUser();

        if (!$user) {
            return ['status' => 401, 'error' => 'Unauthorized'];
        }

        $staff = $this->db->fetch(
            "SELECT id, employee_id, full_name, designation, department, email, phone,
                    date_of_joining, qualification, specialization, profile_photo, profile_avatar, role, is_active,
                    DATEDIFF(CURDATE(), date_of_joining) as experience_days
             FROM staff WHERE id = ?",
            [$user['id']]
        );

        if (!$staff) {
            return ['status' => 404, 'error' => 'Staff not found'];
        }

        $staff['experience'] = $this->calculateExperience($staff['date_of_joining']);

        $photos = $this->db->fetchAll(
            "SELECT id, file_name, filter_settings, is_active, created_at FROM profile_photos WHERE staff_id = ? ORDER BY created_at DESC",
            [$user['id']]
        );
        $staff['photos'] = $photos;

        return ['status' => 200, 'data' => $staff];
    }

    public function updateProfile($params, $input) {
        $currentUser = $this->getCurrentUser();

        if (!$currentUser) {
            return ['status' => 401, 'error' => 'Unauthorized'];
        }

        $updateId = $currentUser['id'];
        $result = $this->processProfileUpdate($updateId, $input, $currentUser['id']);
        if (isset($result['error'])) {
            return ['status' => $result['status'], 'error' => $result['error']];
        }

        return ['status' => 200, 'message' => 'Profile updated successfully'];
    }

    public function updateProfileById($params, $input) {
        $targetId = $params['id'];
        $currentUser = $this->getCurrentUser();

        if (!$currentUser) {
            return ['status' => 401, 'error' => 'Unauthorized'];
        }

        $staff = $this->db->fetch("SELECT id FROM staff WHERE id = ?", [$targetId]);
        if (!$staff) {
            return ['status' => 404, 'error' => 'Staff not found'];
        }

        $result = $this->processProfileUpdate($targetId, $input, $currentUser['id'], $currentUser['role']);
        if (isset($result['error'])) {
            return ['status' => $result['status'], 'error' => $result['error']];
        }

        return ['status' => 200, 'message' => 'Staff profile updated successfully'];
    }

    private function processProfileUpdate($updateId, $input, $operatorId, $operatorRole = 'Faculty') {
        $allowedFields = ['full_name', 'designation', 'department', 'email', 'phone', 'qualification', 'specialization', 'date_of_joining'];

        if ($operatorRole === 'Admin') {
            $allowedFields[] = 'role';
            $allowedFields[] = 'employee_id';
        }

        $updates = [];
        $values = [];

        foreach ($allowedFields as $field) {
            if (isset($input[$field])) {
                $updates[] = "$field = ?";
                $values[] = $this->sanitize($input[$field]);
            }
        }

        if (!empty($updates) && $operatorRole === 'Admin' && isset($input['employee_id'])) {
            $empCheck = $this->db->fetch("SELECT id FROM staff WHERE employee_id = ? AND id != ?", [$input['employee_id'], $updateId]);
            if ($empCheck) {
                return ['status' => 400, 'error' => 'Employee ID already exists'];
            }
        }

        if (empty($updates)) {
            return ['status' => 400, 'error' => 'No fields to update'];
        }

        $values[] = $updateId;
        $sql = "UPDATE staff SET " . implode(', ', $updates) . " WHERE id = ?";
        $this->db->query($sql, $values);

        $this->db->query(
            "INSERT INTO audit_logs (user_id, action, entity, entity_id, details) VALUES (?, 'update', 'staff', ?, ?)",
            [$operatorId, $updateId, json_encode(['fields' => array_keys($input)])]
        );
    }

    public function getAllStaff($params, $input) {
        $user = $this->getCurrentUser();
        $department = $_GET['department'] ?? null;
        $role = $_GET['role'] ?? null;

        $sql = "SELECT id, employee_id, full_name, designation, department, email, phone,
                       date_of_joining, qualification, specialization, profile_photo, profile_avatar, role, is_active
                FROM staff WHERE 1=1";
        $params_list = [];

        if ($user['role'] === 'HOD' && !$department) {
            $sql .= " AND department = ?";
            $params_list[] = $user['department'];
        } elseif ($department) {
            $sql .= " AND department = ?";
            $params_list[] = $department;
        }

        if ($role) {
            $sql .= " AND role = ?";
            $params_list[] = $role;
        }

        $sql .= " ORDER BY full_name ASC";

        $staff = $this->db->fetchAll($sql, $params_list);

        foreach ($staff as &$s) {
            $s['experience'] = $this->calculateExperience($s['date_of_joining']);
        }

        return ['status' => 200, 'data' => $staff];
    }

    public function createStaff($params, $input) {
        $required = ['employee_id', 'full_name', 'email', 'password', 'role'];
        $errors = $this->validateRequired($input, $required);

        if (!empty($errors)) {
            return ['status' => 400, 'error' => $errors];
        }

        $emailCheck = $this->db->fetch("SELECT id FROM staff WHERE email = ?", [$input['email']]);
        if ($emailCheck) {
            return ['status' => 400, 'error' => 'Email already exists'];
        }

        $empCheck = $this->db->fetch("SELECT id FROM staff WHERE employee_id = ?", [$input['employee_id']]);
        if ($empCheck) {
            return ['status' => 400, 'error' => 'Employee ID already exists'];
        }

        $hashedPassword = password_hash($input['password'], PASSWORD_BCRYPT);

        $this->db->query(
            "INSERT INTO staff (employee_id, full_name, email, password, role, department, designation, phone, qualification, specialization, date_of_joining)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [
                $this->sanitize($input['employee_id']),
                $this->sanitize($input['full_name']),
                $this->sanitize($input['email']),
                $hashedPassword,
                $this->sanitize($input['role']),
                $this->sanitize($input['department'] ?? ''),
                $this->sanitize($input['designation'] ?? ''),
                $this->sanitize($input['phone'] ?? ''),
                $this->sanitize($input['qualification'] ?? 'PG'),
                $this->sanitize($input['specialization'] ?? ''),
                $input['date_of_joining'] ?? null
            ]
        );

        return ['status' => 201, 'message' => 'Staff created successfully', 'staff_id' => $this->db->lastInsertId()];
    }

    public function deleteStaff($params, $input) {
        $staffId = $params['id'];
        $currentUser = $this->getCurrentUser();

        if (!$currentUser) {
            return ['status' => 401, 'error' => 'Unauthorized'];
        }

        if ($currentUser['id'] == $staffId) {
            return ['status' => 400, 'error' => 'Cannot delete your own account'];
        }

        $staff = $this->db->fetch("SELECT id, employee_id, full_name FROM staff WHERE id = ?", [$staffId]);
        if (!$staff) {
            return ['status' => 404, 'error' => 'Staff not found'];
        }

        $this->db->query("DELETE FROM staff WHERE id = ?", [$staffId]);

        $this->db->query(
            "INSERT INTO audit_logs (user_id, action, entity, entity_id, details) VALUES (?, 'delete', 'staff', ?, ?)",
            [$currentUser['id'], $staffId, json_encode(['deleted_employee_id' => $staff['employee_id'], 'deleted_name' => $staff['full_name']])]
        );

        return ['status' => 200, 'message' => 'Staff deleted successfully'];
    }

    public function toggleActive($params, $input) {
        $staffId = $params['id'];

        $staff = $this->db->fetch("SELECT is_active FROM staff WHERE id = ?", [$staffId]);
        if (!$staff) {
            return ['status' => 404, 'error' => 'Staff not found'];
        }

        $newStatus = $staff['is_active'] ? 0 : 1;
        $this->db->query("UPDATE staff SET is_active = ? WHERE id = ?", [$newStatus, $staffId]);

        return ['status' => 200, 'message' => 'Staff status updated', 'is_active' => (bool)$newStatus];
    }

    public function getAcademicYears($params, $input) {
        $years = $this->db->fetchAll("SELECT * FROM academic_years ORDER BY start_date DESC");
        return ['status' => 200, 'data' => $years];
    }

    public function createAcademicYear($params, $input) {
        $required = ['year_name', 'start_date', 'end_date'];
        $errors = $this->validateRequired($input, $required);

        if (!empty($errors)) {
            return ['status' => 400, 'error' => $errors];
        }

        if ($input['is_active'] ?? false) {
            $this->db->query("UPDATE academic_years SET is_active = 0");
        }

        $this->db->query(
            "INSERT INTO academic_years (year_name, start_date, end_date, is_active) VALUES (?, ?, ?, ?)",
            [$this->sanitize($input['year_name']), $input['start_date'], $input['end_date'], $input['is_active'] ? 1 : 0]
        );

        return ['status' => 201, 'message' => 'Academic year created'];
    }

    public function deleteAcademicYear($params, $input) {
        $id = $params['id'];

        $year = $this->db->fetch("SELECT * FROM academic_years WHERE id = ?", [$id]);
        if (!$year) {
            return ['status' => 404, 'error' => 'Academic year not found'];
        }

        $this->db->query("DELETE FROM academic_years WHERE id = ?", [$id]);
        return ['status' => 200, 'message' => 'Academic year deleted'];
    }

    public function activateAcademicYear($params, $input) {
        $id = $params['id'];

        $year = $this->db->fetch("SELECT * FROM academic_years WHERE id = ?", [$id]);
        if (!$year) {
            return ['status' => 404, 'error' => 'Academic year not found'];
        }

        $this->db->query("UPDATE academic_years SET is_active = 0");
        $this->db->query("UPDATE academic_years SET is_active = 1 WHERE id = ?", [$id]);

        return ['status' => 200, 'message' => 'Academic year activated'];
    }

    public function getNotifications($params, $input) {
        $user = $this->getCurrentUser();
        $notifications = $this->db->fetchAll(
            "SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50",
            [$user['id']]
        );
        return ['status' => 200, 'data' => $notifications];
    }

    public function markNotificationRead($params, $input) {
        $id = $params['id'];
        $user = $this->getCurrentUser();

        $this->db->query("UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?", [$id, $user['id']]);

        return ['status' => 200, 'message' => 'Notification marked as read'];
    }

    public function markAllNotificationsRead($params, $input) {
        $user = $this->getCurrentUser();
        $this->db->query("UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0", [$user['id']]);
        return ['status' => 200, 'message' => 'All notifications marked as read'];
    }

    public function getAuditLogs($params, $input) {
        $limit = min((int)($_GET['limit'] ?? 50), 200);
        $offset = (int)($_GET['offset'] ?? 0);
        $action = $_GET['action'] ?? null;
        $entity = $_GET['entity'] ?? null;
        $search = $_GET['search'] ?? null;

        $sql = "SELECT al.*, s.full_name as user_name, s.employee_id
                FROM audit_logs al
                LEFT JOIN staff s ON al.user_id = s.id
                WHERE (al.is_deleted = 0 OR al.is_deleted IS NULL)";
        $params_list = [];

        if ($action) {
            $sql .= " AND al.action = ?";
            $params_list[] = $action;
        }
        if ($entity) {
            $sql .= " AND al.entity = ?";
            $params_list[] = $entity;
        }
        if ($search) {
            $sql .= " AND (s.full_name LIKE ? OR s.employee_id LIKE ? OR al.action LIKE ? OR al.entity LIKE ?)";
            $like = "%$search%";
            $params_list[] = $like;
            $params_list[] = $like;
            $params_list[] = $like;
            $params_list[] = $like;
        }

        $countSql = str_replace('SELECT al.*, s.full_name as user_name, s.employee_id', 'SELECT COUNT(*) as count', $sql);
        $total = $this->db->fetch($countSql, $params_list);

        $sql .= " ORDER BY al.created_at DESC LIMIT $limit OFFSET $offset";
        $logs = $this->db->fetchAll($sql, $params_list);

        return ['status' => 200, 'data' => $logs, 'total' => (int)$total['count']];
    }

    public function deleteAuditLog($params, $input) {
        $currentUser = $this->getCurrentUser();
        if (!$currentUser || $currentUser['role'] !== 'Admin') {
            return ['status' => 403, 'error' => 'Admin access required'];
        }

        $logId = $params['id'];
        $log = $this->db->fetch("SELECT id FROM audit_logs WHERE id = ? AND (is_deleted = 0 OR is_deleted IS NULL)", [$logId]);
        if (!$log) {
            return ['status' => 404, 'error' => 'Audit log not found'];
        }

        $this->db->query("UPDATE audit_logs SET is_deleted = 1 WHERE id = ?", [$logId]);

        $this->db->query(
            "INSERT INTO audit_logs (user_id, action, entity, entity_id, details, ip_address, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [
                $currentUser['id'],
                'delete',
                'audit_log',
                $logId,
                json_encode(['deleted_log_id' => $logId]),
                $_SERVER['REMOTE_ADDR'] ?? null,
                $_SERVER['HTTP_USER_AGENT'] ?? null
            ]
        );

        return ['status' => 200, 'message' => 'Audit log deleted successfully'];
    }

    public function deleteAuditLogsByUser($params, $input) {
        $currentUser = $this->getCurrentUser();
        if (!$currentUser || $currentUser['role'] !== 'Admin') {
            return ['status' => 403, 'error' => 'Admin access required'];
        }

        $userId = $params['user_id'];
        $staff = $this->db->fetch("SELECT id, full_name FROM staff WHERE id = ?", [$userId]);
        if (!$staff) {
            return ['status' => 404, 'error' => 'User not found'];
        }

        $count = $this->db->fetch("SELECT COUNT(*) as count FROM audit_logs WHERE user_id = ? AND (is_deleted = 0 OR is_deleted IS NULL)", [$userId]);
        $deletedCount = (int)$count['count'];

        $this->db->query("UPDATE audit_logs SET is_deleted = 1 WHERE user_id = ? AND (is_deleted = 0 OR is_deleted IS NULL)", [$userId]);

        $this->db->query(
            "INSERT INTO audit_logs (user_id, action, entity, entity_id, details, ip_address, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [
                $currentUser['id'],
                'delete',
                'audit_log',
                null,
                json_encode(['bulk_delete_user_id' => $userId, 'count' => $deletedCount]),
                $_SERVER['REMOTE_ADDR'] ?? null,
                $_SERVER['HTTP_USER_AGENT'] ?? null
            ]
        );

        return ['status' => 200, 'message' => "Deleted $deletedCount logs for {$staff['full_name']}"];
    }

    public function clearAuditLogs($params, $input) {
        $currentUser = $this->getCurrentUser();
        if (!$currentUser || $currentUser['role'] !== 'Admin') {
            return ['status' => 403, 'error' => 'Admin access required'];
        }

        $count = $this->db->fetch("SELECT COUNT(*) as count FROM audit_logs WHERE (is_deleted = 0 OR is_deleted IS NULL)", []);
        $deletedCount = (int)$count['count'];

        $this->db->query("UPDATE audit_logs SET is_deleted = 1 WHERE (is_deleted = 0 OR is_deleted IS NULL)", []);

        $this->db->query(
            "INSERT INTO audit_logs (user_id, action, entity, entity_id, details, ip_address, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [
                $currentUser['id'],
                'delete',
                'audit_log',
                null,
                json_encode(['clear_all' => true, 'count' => $deletedCount]),
                $_SERVER['REMOTE_ADDR'] ?? null,
                $_SERVER['HTTP_USER_AGENT'] ?? null
            ]
        );

        return ['status' => 200, 'message' => 'All audit logs cleared'];
    }

    public function deleteAuditLogsByDateRange($params, $input) {
        $currentUser = $this->getCurrentUser();
        if (!$currentUser || $currentUser['role'] !== 'Admin') {
            return ['status' => 403, 'error' => 'Admin access required'];
        }

        $from = $input['from'] ?? null;
        $to = $input['to'] ?? null;

        if (!$from || !$to) {
            return ['status' => 400, 'error' => 'Both "from" and "to" dates are required'];
        }

        $count = $this->db->fetch("SELECT COUNT(*) as count FROM audit_logs WHERE DATE(created_at) BETWEEN ? AND ? AND (is_deleted = 0 OR is_deleted IS NULL)", [$from, $to]);
        $deletedCount = (int)$count['count'];

        $this->db->query("UPDATE audit_logs SET is_deleted = 1 WHERE DATE(created_at) BETWEEN ? AND ? AND (is_deleted = 0 OR is_deleted IS NULL)", [$from, $to]);

        $this->db->query(
            "INSERT INTO audit_logs (user_id, action, entity, entity_id, details, ip_address, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [
                $currentUser['id'],
                'delete',
                'audit_log',
                null,
                json_encode(['date_range' => ['from' => $from, 'to' => $to], 'count' => $deletedCount]),
                $_SERVER['REMOTE_ADDR'] ?? null,
                $_SERVER['HTTP_USER_AGENT'] ?? null
            ]
        );

        return ['status' => 200, 'message' => "Deleted $deletedCount logs from $from to $to"];
    }

    public function bulkDeleteAuditLogs($params, $input) {
        $currentUser = $this->getCurrentUser();
        if (!$currentUser || $currentUser['role'] !== 'Admin') {
            return ['status' => 403, 'error' => 'Admin access required'];
        }

        $ids = $input['ids'] ?? [];
        if (empty($ids) || !is_array($ids)) {
            return ['status' => 400, 'error' => 'No log IDs provided'];
        }

        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $this->db->query("UPDATE audit_logs SET is_deleted = 1 WHERE id IN ($placeholders) AND (is_deleted = 0 OR is_deleted IS NULL)", $ids);

        $this->db->query(
            "INSERT INTO audit_logs (user_id, action, entity, entity_id, details, ip_address, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [
                $currentUser['id'],
                'delete',
                'audit_log',
                null,
                json_encode(['bulk_ids' => $ids, 'count' => count($ids)]),
                $_SERVER['REMOTE_ADDR'] ?? null,
                $_SERVER['HTTP_USER_AGENT'] ?? null
            ]
        );

        return ['status' => 200, 'message' => 'Selected audit logs deleted'];
    }

    public function uploadProfilePhoto($params, $input) {
        $user = $this->getCurrentUser();
        if (!$user) {
            return ['status' => 401, 'error' => 'Unauthorized'];
        }

        if (!isset($_FILES['photo'])) {
            return ['status' => 400, 'error' => 'No file uploaded'];
        }

        $file = $_FILES['photo'];
        if ($file['size'] > 5 * 1024 * 1024) {
            return ['status' => 400, 'error' => 'File size exceeds 5MB limit'];
        }

        $validTypes = ['image/jpeg', 'image/png', 'image/webp'];
        if (!in_array($file['type'], $validTypes)) {
            return ['status' => 400, 'error' => 'Invalid file type. Accepted: JPG, PNG, WEBP'];
        }

        $uploadResult = $this->uploadFile($file, 'profiles');

        if (isset($uploadResult['error'])) {
            return ['status' => 400, 'error' => $uploadResult['error']];
        }

        $fileName = basename($uploadResult['file_path']);

        $oldPhoto = $this->db->fetch("SELECT profile_photo FROM staff WHERE id = ?", [$user['id']]);
        if ($oldPhoto && $oldPhoto['profile_photo']) {
            $oldPath = __DIR__ . '/../uploads/profiles/' . basename($oldPhoto['profile_photo']);
            if (file_exists($oldPath)) {
                unlink($oldPath);
            }
        }

        $this->db->query(
            "UPDATE staff SET profile_photo = ? WHERE id = ?",
            [$fileName, $user['id']]
        );

        return ['status' => 200, 'message' => 'Profile photo uploaded successfully', 'profile_photo' => $fileName];
    }

    public function uploadStaffPhoto($params, $input) {
        $currentUser = $this->getCurrentUser();
        if (!$currentUser || $currentUser['role'] !== 'Admin') {
            return ['status' => 403, 'error' => 'Admin access required'];
        }

        $staffId = $params['id'];
        $staff = $this->db->fetch("SELECT id FROM staff WHERE id = ?", [$staffId]);
        if (!$staff) {
            return ['status' => 404, 'error' => 'Staff not found'];
        }

        if (!isset($_FILES['photo'])) {
            return ['status' => 400, 'error' => 'No file uploaded'];
        }

        $file = $_FILES['photo'];
        if ($file['size'] > 5 * 1024 * 1024) {
            return ['status' => 400, 'error' => 'File size exceeds 5MB limit'];
        }

        $validTypes = ['image/jpeg', 'image/png', 'image/webp'];
        if (!in_array($file['type'], $validTypes)) {
            return ['status' => 400, 'error' => 'Invalid file type. Accepted: JPG, PNG, WEBP'];
        }

        $uploadResult = $this->uploadFile($file, 'profiles');

        if (isset($uploadResult['error'])) {
            return ['status' => 400, 'error' => $uploadResult['error']];
        }

        $fileName = basename($uploadResult['file_path']);

        $oldPhoto = $this->db->fetch("SELECT profile_photo FROM staff WHERE id = ?", [$staffId]);
        if ($oldPhoto && $oldPhoto['profile_photo']) {
            $oldPath = __DIR__ . '/../uploads/profiles/' . basename($oldPhoto['profile_photo']);
            if (file_exists($oldPath)) {
                unlink($oldPath);
            }
        }

        $this->db->query(
            "UPDATE staff SET profile_photo = ? WHERE id = ?",
            [$fileName, $staffId]
        );

        return ['status' => 200, 'message' => 'Staff photo uploaded successfully', 'profile_photo' => $fileName];
    }

    public function serveProfilePhoto($params, $input) {
        $fileName = $params['filename'];
        $filePath = __DIR__ . '/../uploads/profiles/' . basename($fileName);

        if (!file_exists($filePath) || !is_file($filePath)) {
            header('Content-Type: application/json');
            http_response_code(404);
            echo json_encode(['error' => 'File not found']);
            exit();
        }

        $mimeTypes = [
            'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png',
            'gif' => 'image/gif', 'webp' => 'image/webp'
        ];
        $ext = strtolower(pathinfo($filePath, PATHINFO_EXTENSION));
        $mimeType = $mimeTypes[$ext] ?? 'application/octet-stream';

        header_remove('Content-Type');
        header('Content-Type: ' . $mimeType);
        header('Content-Length: ' . filesize($filePath));
        header('Cache-Control: public, max-age=86400');
        header('Access-Control-Allow-Origin: *');
        readfile($filePath);
        exit();
    }

    public function removeProfilePhoto($params, $input) {
        $user = $this->getCurrentUser();
        if (!$user) {
            return ['status' => 401, 'error' => 'Unauthorized'];
        }

        $staff = $this->db->fetch("SELECT profile_photo FROM staff WHERE id = ?", [$user['id']]);
        if (!$staff || !$staff['profile_photo']) {
            return ['status' => 404, 'error' => 'No profile photo to remove'];
        }

        $filePath = __DIR__ . '/../uploads/profiles/' . basename($staff['profile_photo']);
        if (file_exists($filePath)) {
            unlink($filePath);
        }

        $this->db->query("UPDATE staff SET profile_photo = NULL WHERE id = ?", [$user['id']]);

        return ['status' => 200, 'message' => 'Profile photo removed successfully'];
    }

    public function removeStaffPhoto($params, $input) {
        $currentUser = $this->getCurrentUser();
        if (!$currentUser || $currentUser['role'] !== 'Admin') {
            return ['status' => 403, 'error' => 'Admin access required'];
        }

        $staffId = $params['id'];
        $staff = $this->db->fetch("SELECT profile_photo FROM staff WHERE id = ?", [$staffId]);
        if (!$staff) {
            return ['status' => 404, 'error' => 'Staff not found'];
        }

        if ($staff['profile_photo']) {
            $filePath = __DIR__ . '/../uploads/profiles/' . basename($staff['profile_photo']);
            if (file_exists($filePath)) {
                unlink($filePath);
            }
        }

        $this->db->query("UPDATE staff SET profile_photo = NULL WHERE id = ?", [$staffId]);

        return ['status' => 200, 'message' => 'Staff photo removed successfully'];
    }

    public function getProfilePhotos($params, $input) {
        $user = $this->getCurrentUser();
        if (!$user) {
            return ['status' => 401, 'error' => 'Unauthorized'];
        }

        $photos = $this->db->fetchAll(
            "SELECT id, file_name, filter_settings, is_active, created_at FROM profile_photos WHERE staff_id = ? ORDER BY created_at DESC",
            [$user['id']]
        );

        return ['status' => 200, 'data' => $photos];
    }

    public function uploadProfilePhotoNew($params, $input) {
        $user = $this->getCurrentUser();
        if (!$user) {
            return ['status' => 401, 'error' => 'Unauthorized'];
        }

        $count = $this->db->fetch("SELECT COUNT(*) as count FROM profile_photos WHERE staff_id = ?", [$user['id']]);
        if ((int)$count['count'] >= 5) {
            return ['status' => 400, 'error' => 'Maximum 5 profile photos allowed'];
        }

        if (!isset($_FILES['photo'])) {
            return ['status' => 400, 'error' => 'No file uploaded'];
        }

        $file = $_FILES['photo'];
        if ($file['size'] > 5 * 1024 * 1024) {
            return ['status' => 400, 'error' => 'File size exceeds 5MB limit'];
        }

        $validTypes = ['image/jpeg', 'image/png', 'image/webp'];
        if (!in_array($file['type'], $validTypes)) {
            return ['status' => 400, 'error' => 'Invalid file type. Accepted: JPG, PNG, WEBP'];
        }

        $uploadResult = $this->uploadFile($file, 'profiles');
        if (isset($uploadResult['error'])) {
            return ['status' => 400, 'error' => $uploadResult['error']];
        }

        $fileName = basename($uploadResult['file_path']);
        $filterSettings = isset($input['filter_settings']) ? json_encode($input['filter_settings']) : null;

        $existingPhotos = $this->db->fetch("SELECT COUNT(*) as count FROM profile_photos WHERE staff_id = ?", [$user['id']]);
        $isActive = (int)$existingPhotos['count'] === 0 ? 1 : 0;

        $this->db->query(
            "INSERT INTO profile_photos (staff_id, file_name, filter_settings, is_active) VALUES (?, ?, ?, ?)",
            [$user['id'], $fileName, $filterSettings, $isActive]
        );

        $photoId = $this->db->lastInsertId();

        if ($isActive) {
            $this->db->query("UPDATE staff SET profile_photo = ? WHERE id = ?", [$fileName, $user['id']]);
        }

        $photo = $this->db->fetch("SELECT id, file_name, filter_settings, is_active, created_at FROM profile_photos WHERE id = ?", [$photoId]);

        return ['status' => 201, 'message' => 'Photo uploaded successfully', 'data' => $photo];
    }

    public function deleteProfilePhoto($params, $input) {
        $user = $this->getCurrentUser();
        if (!$user) {
            return ['status' => 401, 'error' => 'Unauthorized'];
        }

        $photoId = $params['id'];
        $photo = $this->db->fetch("SELECT id, file_name, is_active FROM profile_photos WHERE id = ? AND staff_id = ?", [$photoId, $user['id']]);
        if (!$photo) {
            return ['status' => 404, 'error' => 'Photo not found'];
        }

        $filePath = __DIR__ . '/../uploads/profiles/' . basename($photo['file_name']);
        if (file_exists($filePath)) {
            unlink($filePath);
        }

        $this->db->query("DELETE FROM profile_photos WHERE id = ?", [$photoId]);

        if ($photo['is_active']) {
            $this->db->query("UPDATE staff SET profile_photo = NULL WHERE id = ?", [$user['id']]);

            $nextPhoto = $this->db->fetch(
                "SELECT id, file_name FROM profile_photos WHERE staff_id = ? ORDER BY created_at DESC LIMIT 1",
                [$user['id']]
            );
            if ($nextPhoto) {
                $this->db->query("UPDATE profile_photos SET is_active = 1 WHERE id = ?", [$nextPhoto['id']]);
                $this->db->query("UPDATE staff SET profile_photo = ? WHERE id = ?", [$nextPhoto['file_name'], $user['id']]);
            }
        }

        return ['status' => 200, 'message' => 'Photo deleted successfully'];
    }

    public function setActivePhoto($params, $input) {
        $user = $this->getCurrentUser();
        if (!$user) {
            return ['status' => 401, 'error' => 'Unauthorized'];
        }

        $photoId = $params['id'];
        $photo = $this->db->fetch("SELECT id, file_name FROM profile_photos WHERE id = ? AND staff_id = ?", [$photoId, $user['id']]);
        if (!$photo) {
            return ['status' => 404, 'error' => 'Photo not found'];
        }

        $this->db->query("UPDATE profile_photos SET is_active = 0 WHERE staff_id = ?", [$user['id']]);
        $this->db->query("UPDATE profile_photos SET is_active = 1 WHERE id = ?", [$photoId]);
        $this->db->query("UPDATE staff SET profile_photo = ?, profile_avatar = NULL WHERE id = ?", [$photo['file_name'], $user['id']]);

        return ['status' => 200, 'message' => 'Active photo updated'];
    }

    public function getAvatars($params, $input) {
        $avatarsDir = __DIR__ . '/../uploads/avatars/';
        $avatars = [];

        if (is_dir($avatarsDir)) {
            $files = glob($avatarsDir . 'avatar-*.svg');
            foreach ($files as $file) {
                $name = basename($file, '.svg');
                $avatars[] = [
                    'id' => $name,
                    'filename' => basename($file),
                    'url' => '/my%20faculty/backend/staff/avatar/' . basename($file),
                ];
            }
        }

        usort($avatars, function($a, $b) {
            $numA = (int)str_replace('avatar-', '', $a['id']);
            $numB = (int)str_replace('avatar-', '', $b['id']);
            return $numA - $numB;
        });

        return ['status' => 200, 'data' => $avatars];
    }

    public function setAvatar($params, $input) {
        $user = $this->getCurrentUser();
        if (!$user) {
            return ['status' => 401, 'error' => 'Unauthorized'];
        }

        $avatarId = $input['avatar_id'] ?? null;
        if (!$avatarId) {
            return ['status' => 400, 'error' => 'avatar_id is required'];
        }

        $avatarFile = __DIR__ . '/../uploads/avatars/' . basename($avatarId) . '.svg';
        if (!file_exists($avatarFile)) {
            return ['status' => 404, 'error' => 'Avatar not found'];
        }

        $this->db->query("UPDATE staff SET profile_avatar = ?, profile_photo = NULL WHERE id = ?", [$avatarId, $user['id']]);

        $this->db->query("UPDATE profile_photos SET is_active = 0 WHERE staff_id = ?", [$user['id']]);

        return ['status' => 200, 'message' => 'Avatar selected', 'profile_avatar' => $avatarId];
    }

    public function serveAvatar($params, $input) {
        $filename = $params['filename'];
        $safeFilename = basename($filename);
        $filePath = __DIR__ . '/../uploads/avatars/' . $safeFilename;

        if (!file_exists($filePath) || !is_file($filePath)) {
            header('Content-Type: application/json');
            http_response_code(404);
            echo json_encode(['error' => 'Avatar not found']);
            exit();
        }

        header_remove('Content-Type');
        header('Content-Type: image/svg+xml');
        header('Content-Length: ' . filesize($filePath));
        header('Cache-Control: public, max-age=86400');
        header('Access-Control-Allow-Origin: *');
        readfile($filePath);
        exit();
    }

    private function calculateExperience($dateOfJoining) {
        if (!$dateOfJoining) return '';
        $joinDate = new DateTime($dateOfJoining);
        $now = new DateTime();
        $diff = $joinDate->diff($now);
        return $diff->y . ' years ' . $diff->m . ' months';
    }
}
