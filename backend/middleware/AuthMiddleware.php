<?php
class AuthMiddleware {
    public function handle($args = []) {
        $token = JWT::getTokenFromHeader();

        if (!$token) {
            return [
                'status' => 401,
                'error' => 'Authentication required',
                'message' => 'No token provided'
            ];
        }

        try {
            $payload = JWT::decode($token);
            return true;
        } catch (Exception $e) {
            return [
                'status' => 401,
                'error' => 'Invalid or expired token',
                'message' => $e->getMessage()
            ];
        }
    }
}
