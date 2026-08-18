<?php
class RoleMiddleware {
    public function handle($args = []) {
        $token = JWT::getTokenFromHeader();

        if (!$token) {
            return [
                'status' => 401,
                'error' => 'Authentication required'
            ];
        }

        try {
            $payload = JWT::decode($token);

            if (empty($args)) {
                return true;
            }

            $userRole = $payload['role'] ?? '';

            if (!in_array($userRole, $args)) {
                return [
                    'status' => 403,
                    'error' => 'Insufficient permissions',
                    'message' => "Required role: " . implode(', ', $args)
                ];
            }

            return true;
        } catch (Exception $e) {
            return [
                'status' => 401,
                'error' => 'Invalid token',
                'message' => $e->getMessage()
            ];
        }
    }
}
