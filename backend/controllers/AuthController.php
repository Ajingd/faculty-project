<?php
class AuthController extends Controller {
    public function login($params, $input) {
        $identifier = $input['employee_id'] ?? $input['email'] ?? '';
        $password = $input['password'] ?? '';

        error_log("[FPAS LOGIN] identifier=" . var_export($identifier, true) . " password_len=" . strlen($password));

        if (empty($identifier) || empty($password)) {
            error_log("[FPAS LOGIN] FAIL: empty identifier or password");
            return ['status' => 400, 'error' => 'Employee ID/Email and password are required'];
        }

        $stmt = $this->db->query(
            "SELECT id, employee_id, full_name, email, password, role, department, designation, is_active, profile_photo
             FROM staff WHERE employee_id = ? OR email = ?",
            [$identifier, $identifier]
        );
        $user = $stmt->fetch();

        if (!$user) {
            error_log("[FPAS LOGIN] FAIL: user not found for identifier=" . var_export($identifier, true));
            return ['status' => 401, 'error' => 'Invalid credentials'];
        }

        if (!password_verify($password, $user['password'])) {
            error_log("[FPAS LOGIN] FAIL: password mismatch for user=" . $user['employee_id']);
            return ['status' => 401, 'error' => 'Invalid credentials'];
        }

        if (!$user['is_active']) {
            error_log("[FPAS LOGIN] FAIL: account deactivated for user=" . $user['employee_id']);
            return ['status' => 403, 'error' => 'Account is deactivated'];
        }

        $this->db->query(
            "INSERT INTO audit_logs (user_id, action, entity, ip_address, user_agent)
             VALUES (?, 'login', 'auth', ?, ?)",
            [$user['id'], $_SERVER['REMOTE_ADDR'] ?? '', $_SERVER['HTTP_USER_AGENT'] ?? '']
        );

        $tokenPayload = [
            'id' => $user['id'],
            'employee_id' => $user['employee_id'],
            'full_name' => $user['full_name'],
            'email' => $user['email'],
            'role' => $user['role'],
            'department' => $user['department'],
            'designation' => $user['designation'],
            'profile_photo' => $user['profile_photo']
        ];

        $token = JWT::encode($tokenPayload);

        return [
            'status' => 200,
            'message' => 'Login successful',
            'token' => $token,
            'user' => $tokenPayload
        ];
    }

    public function register($params, $input) {
        $required = ['employee_id', 'full_name', 'email', 'password', 'role'];
        $errors = $this->validateRequired($input, $required);

        if (!empty($errors)) {
            return ['status' => 400, 'error' => $errors];
        }

        $emailCheck = $this->db->fetch("SELECT id FROM staff WHERE email = ?", [$input['email']]);
        if ($emailCheck) {
            return ['status' => 400, 'error' => 'Email already registered'];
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

        $staffId = $this->db->lastInsertId();

        $this->db->query(
            "INSERT INTO audit_logs (user_id, action, entity, entity_id) VALUES (?, 'register', 'staff', ?)",
            [$staffId, $staffId]
        );

        return ['status' => 201, 'message' => 'Staff account created successfully', 'staff_id' => $staffId];
    }

    public function forgotPassword($params, $input) {
        $email = $input['email'] ?? '';

        if (empty($email)) {
            return ['status' => 400, 'error' => 'Email is required'];
        }

        $user = $this->db->fetch("SELECT id, email FROM staff WHERE email = ?", [$email]);

        if (!$user) {
            return ['status' => 200, 'message' => 'If the email exists, a reset link has been sent'];
        }

        $otp = rand(100000, 999999);
        $expiry = date('Y-m-d H:i:s', strtotime('+15 minutes'));

        $this->db->query(
            "INSERT INTO password_resets (staff_id, otp, expires_at) VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE otp = ?, expires_at = ?",
            [$user['id'], $otp, $expiry, $otp, $expiry]
        );

        return ['status' => 200, 'message' => 'OTP sent to email', 'debug_otp' => $otp];
    }

    public function resetPassword($params, $input) {
        $email = $input['email'] ?? '';
        $otp = $input['otp'] ?? '';
        $newPassword = $input['new_password'] ?? '';

        if (empty($email) || empty($otp) || empty($newPassword)) {
            return ['status' => 400, 'error' => 'Email, OTP and new password are required'];
        }

        $user = $this->db->fetch("SELECT id FROM staff WHERE email = ?", [$email]);

        if (!$user) {
            return ['status' => 404, 'error' => 'User not found'];
        }

        $reset = $this->db->fetch(
            "SELECT * FROM password_resets WHERE staff_id = ? AND otp = ? AND expires_at > NOW()",
            [$user['id'], $otp]
        );

        if (!$reset) {
            return ['status' => 400, 'error' => 'Invalid or expired OTP'];
        }

        $hashedPassword = password_hash($newPassword, PASSWORD_BCRYPT);

        $this->db->query("UPDATE staff SET password = ? WHERE id = ?", [$hashedPassword, $user['id']]);
        $this->db->query("DELETE FROM password_resets WHERE staff_id = ?", [$user['id']]);

        return ['status' => 200, 'message' => 'Password reset successful'];
    }
}
