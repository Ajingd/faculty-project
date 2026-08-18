<?php
class GalleryController extends Controller {
    public function upload($params, $input) {
        $user = $this->getCurrentUser();
        if (!$user) {
            return ['status' => 401, 'error' => 'Unauthorized'];
        }

        if (!isset($_FILES['photo'])) {
            return ['status' => 400, 'error' => 'No file uploaded'];
        }

        $file = $_FILES['photo'];
        if ($file['size'] > 10 * 1024 * 1024) {
            return ['status' => 400, 'error' => 'File size exceeds 10MB limit'];
        }

        $validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
        if (!in_array($file['type'], $validTypes)) {
            return ['status' => 400, 'error' => 'Invalid file type. Accepted: JPG, PNG, WEBP, GIF'];
        }

        $uploadResult = $this->uploadFile($file, 'gallery');

        if (isset($uploadResult['error'])) {
            return ['status' => 400, 'error' => $uploadResult['error']];
        }

        $fileName = basename($uploadResult['file_path']);
        $caption = $this->sanitize($_POST['caption'] ?? '');

        $this->db->query(
            "INSERT INTO gallery_photos (staff_id, file_name, file_path, file_type, file_size, caption) VALUES (?, ?, ?, ?, ?, ?)",
            [$user['id'], $uploadResult['file_name'], $fileName, $uploadResult['file_type'], $uploadResult['file_size'], $caption]
        );

        $photoId = $this->db->lastInsertId();
        $photo = $this->db->fetch("SELECT * FROM gallery_photos WHERE id = ?", [$photoId]);

        return ['status' => 201, 'message' => 'Photo uploaded successfully', 'data' => $photo];
    }

    public function getAll($params, $input) {
        $user = $this->getCurrentUser();
        if (!$user) {
            return ['status' => 401, 'error' => 'Unauthorized'];
        }

        $limit = min((int)($_GET['limit'] ?? 50), 200);
        $offset = (int)($_GET['offset'] ?? 0);

        $photos = $this->db->fetchAll(
            "SELECT * FROM gallery_photos WHERE staff_id = ? ORDER BY created_at DESC LIMIT $limit OFFSET $offset",
            [$user['id']]
        );

        $total = $this->db->fetch("SELECT COUNT(*) as count FROM gallery_photos WHERE staff_id = ?", [$user['id']]);

        return ['status' => 200, 'data' => $photos, 'total' => (int)$total['count']];
    }

    public function servePhoto($params, $input) {
        $fileName = $params['filename'];
        $filePath = __DIR__ . '/../uploads/gallery/' . basename($fileName);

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

    public function deletePhoto($params, $input) {
        $user = $this->getCurrentUser();
        if (!$user) {
            return ['status' => 401, 'error' => 'Unauthorized'];
        }

        $photoId = $params['id'];
        $photo = $this->db->fetch("SELECT * FROM gallery_photos WHERE id = ? AND staff_id = ?", [$photoId, $user['id']]);

        if (!$photo) {
            return ['status' => 404, 'error' => 'Photo not found'];
        }

        $filePath = __DIR__ . '/../uploads/gallery/' . basename($photo['file_path']);
        if (file_exists($filePath)) {
            unlink($filePath);
        }

        $this->db->query("DELETE FROM gallery_photos WHERE id = ?", [$photoId]);

        return ['status' => 200, 'message' => 'Photo deleted successfully'];
    }
}
