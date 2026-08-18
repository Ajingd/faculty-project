<?php
class Controller {
    protected $db;

    public function __construct() {
        $this->db = Database::getInstance();
    }

    protected function getCurrentUser() {
        $token = JWT::getTokenFromHeader();

        if (!$token) {
            return null;
        }

        try {
            return JWT::decode($token);
        } catch (Exception $e) {
            return null;
        }
    }

    protected function validateRequired($data, $fields) {
        $errors = [];

        foreach ($fields as $field) {
            if (!isset($data[$field]) || empty(trim($data[$field]))) {
                $errors[] = "$field is required";
            }
        }

        return $errors;
    }

    protected function sanitize($data) {
        if (is_array($data)) {
            return array_map([$this, 'sanitize'], $data);
        }
        return htmlspecialchars(strip_tags(trim($data)), ENT_QUOTES, 'UTF-8');
    }

    protected function uploadFile($file, $directory = 'appraisals') {
        $uploadDir = __DIR__ . "/../uploads/$directory/";

        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }

        $allowedTypes = ['pdf', 'jpg', 'jpeg', 'png', 'webp', 'doc', 'docx'];
        $extension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));

        if (!in_array($extension, $allowedTypes)) {
            return ['error' => 'Invalid file type. Allowed: ' . implode(', ', $allowedTypes)];
        }

        if ($file['size'] > 10 * 1024 * 1024) {
            return ['error' => 'File size exceeds 10MB limit'];
        }

        $fileName = uniqid() . '_' . time() . '.' . $extension;
        $filePath = $uploadDir . $fileName;

        if (move_uploaded_file($file['tmp_name'], $filePath)) {
            return [
                'success' => true,
                'file_name' => $file['name'],
                'file_path' => "uploads/$directory/$fileName",
                'file_type' => $extension,
                'file_size' => $file['size']
            ];
        }

        return ['error' => 'Failed to upload file'];
    }
}
