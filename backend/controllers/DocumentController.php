<?php
class DocumentController extends Controller {
    public function upload($params, $input) {
        $user = $this->getCurrentUser();

        if (!isset($_FILES['file'])) {
            return ['status' => 400, 'error' => 'No file uploaded'];
        }

        $file = $_FILES['file'];
        $appraisalId = $_POST['appraisal_id'] ?? null;
        $section = $_POST['section'] ?? '';
        $entryIndex = $_POST['entry_index'] ?? 0;

        if (!$appraisalId) {
            return ['status' => 400, 'error' => 'Appraisal ID is required'];
        }

        $appraisal = $this->db->fetch(
            "SELECT id FROM appraisals WHERE id = ? AND staff_id = ?",
            [$appraisalId, $user['id']]
        );

        if (!$appraisal) {
            return ['status' => 404, 'error' => 'Appraisal not found'];
        }

        $uploadResult = $this->uploadFile($file, 'appraisals');

        if (isset($uploadResult['error'])) {
            return ['status' => 400, 'error' => $uploadResult['error']];
        }

        $this->db->query(
            "INSERT INTO documents (appraisal_id, section, entry_index, file_name, file_path, file_type, file_size)
             VALUES (?, ?, ?, ?, ?, ?, ?)",
            [
                $appraisalId,
                $this->sanitize($section),
                (int)$entryIndex,
                $this->sanitize($uploadResult['file_name']),
                $uploadResult['file_path'],
                $uploadResult['file_type'],
                $uploadResult['file_size']
            ]
        );
        $docId = $this->db->lastInsertId();
        $this->db->query(
            "INSERT INTO audit_logs (user_id, action, entity, entity_id, details) VALUES (?, 'upload', 'document', ?, ?)",
            [$user['id'], $docId, json_encode(['file_name' => $uploadResult['file_name'], 'section' => $section])]
        );

        return [
            'status' => 201,
            'message' => 'File uploaded successfully',
            'document_id' => $docId,
            'file_path' => $uploadResult['file_path']
        ];
    }

    public function getById($params, $input) {
        $id = $params['id'];
        $user = $this->getCurrentUser();

        $doc = $this->db->fetch(
            "SELECT d.*, a.staff_id
             FROM documents d
             JOIN appraisals a ON d.appraisal_id = a.id
             WHERE d.id = ?",
            [$id]
        );

        if (!$doc) {
            return ['status' => 404, 'error' => 'Document not found'];
        }

        $isOwner = $doc['staff_id'] == $user['id'];
        $isReviewer = in_array($user['role'], ['HOD', 'IQAC', 'Dean', 'Principal', 'Admin']);
        if (!$isOwner && !$isReviewer) {
            return ['status' => 403, 'error' => 'Access denied'];
        }

        return ['status' => 200, 'data' => $doc];
    }

    public function getByAppraisal($params, $input) {
        $appraisalId = $params['appraisal_id'];
        $user = $this->getCurrentUser();

        $appraisal = $this->db->fetch("SELECT staff_id FROM appraisals WHERE id = ?", [$appraisalId]);
        if (!$appraisal) {
            return ['status' => 404, 'error' => 'Appraisal not found'];
        }

        $isOwner = $appraisal['staff_id'] == $user['id'];
        $isReviewer = in_array($user['role'], ['HOD', 'IQAC', 'Dean', 'Principal', 'Admin']);
        if (!$isOwner && !$isReviewer) {
            return ['status' => 403, 'error' => 'Access denied'];
        }

        $docs = $this->db->fetchAll(
            "SELECT d.*, s.full_name as uploader_name, s.employee_id as uploader_emp_id
             FROM documents d
             JOIN appraisals a ON d.appraisal_id = a.id
             JOIN staff s ON a.staff_id = s.id
             WHERE d.appraisal_id = ?
             ORDER BY d.section, d.entry_index",
            [$appraisalId]
        );

        return ['status' => 200, 'data' => $docs];
    }

    public function getAll($params, $input) {
        $user = $this->getCurrentUser();
        $limit = min((int)($_GET['limit'] ?? 25), 100);
        $offset = (int)($_GET['offset'] ?? 0);
        $status = $_GET['status'] ?? null;
        $department = $_GET['department'] ?? null;

        $where = "1=1";
        $queryParams = [];

        if ($status && in_array($status, ['Pending', 'Verified', 'Rejected'])) {
            $where .= " AND d.verification_status = ?";
            $queryParams[] = $status;
        }

        if ($department) {
            $where .= " AND s.department = ?";
            $queryParams[] = $department;
        }

        if ($user['role'] === 'Faculty') {
            $where .= " AND a.staff_id = ?";
            $queryParams[] = $user['id'];
        } elseif ($user['role'] === 'HOD') {
            $where .= " AND s.department = ?";
            $queryParams[] = $user['department'];
        }

        $docs = $this->db->fetchAll(
            "SELECT d.*, a.staff_id, s.full_name as faculty_name, s.employee_id, s.department,
                    ay.year_name as academic_year
             FROM documents d
             JOIN appraisals a ON d.appraisal_id = a.id
             JOIN staff s ON a.staff_id = s.id
             JOIN academic_years ay ON a.academic_year_id = ay.id
             WHERE $where
             ORDER BY d.created_at DESC
             LIMIT $limit OFFSET $offset",
            $queryParams
        );

        $total = $this->db->fetch(
            "SELECT COUNT(*) as count FROM documents d
             JOIN appraisals a ON d.appraisal_id = a.id
             JOIN staff s ON a.staff_id = s.id
             WHERE $where",
            $queryParams
        );

        return ['status' => 200, 'data' => $docs, 'total' => (int)$total['count']];
    }

    public function serveFile($params, $input) {
        $user = $this->getCurrentUser();
        $docId = $params['id'];

        $doc = $this->db->fetch(
            "SELECT d.*, a.staff_id FROM documents d
             JOIN appraisals a ON d.appraisal_id = a.id
             WHERE d.id = ?",
            [$docId]
        );

        if (!$doc) {
            return ['status' => 404, 'error' => 'Document not found'];
        }

        $isOwner = $doc['staff_id'] == $user['id'];
        $isReviewer = in_array($user['role'], ['HOD', 'IQAC', 'Dean', 'Principal', 'Admin']);
        if (!$isOwner && !$isReviewer) {
            return ['status' => 403, 'error' => 'Access denied'];
        }

        $filePath = __DIR__ . '/../' . ltrim($doc['file_path'], '/');

        if (!file_exists($filePath) || !is_file($filePath)) {
            return ['status' => 404, 'error' => 'File not found on disk'];
        }

        $mimeTypes = [
            'pdf' => 'application/pdf',
            'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg',
            'png' => 'image/png',
            'doc' => 'application/msword',
            'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ];

        $ext = strtolower(pathinfo($filePath, PATHINFO_EXTENSION));
        $mimeType = $mimeTypes[$ext] ?? 'application/octet-stream';

        header('Content-Type: ' . $mimeType);
        header('Content-Length: ' . filesize($filePath));
        header('Content-Disposition: inline; filename="' . $doc['file_name'] . '"');
        header('Cache-Control: private, max-age=3600');
        readfile($filePath);
        exit();
    }

    public function deleteDocument($params, $input) {
        $user = $this->getCurrentUser();
        $docId = $params['id'];

        $doc = $this->db->fetch(
            "SELECT d.*, a.staff_id FROM documents d
             JOIN appraisals a ON d.appraisal_id = a.id
             WHERE d.id = ?",
            [$docId]
        );

        if (!$doc) {
            return ['status' => 404, 'error' => 'Document not found'];
        }

        $isOwner = $doc['staff_id'] == $user['id'];
        $isAdmin = $user['role'] === 'Admin';
        if (!$isOwner && !$isAdmin) {
            return ['status' => 403, 'error' => 'Access denied'];
        }

        $filePath = __DIR__ . '/../' . ltrim($doc['file_path'], '/');
        if (file_exists($filePath)) {
            unlink($filePath);
        }

        $this->db->query("DELETE FROM documents WHERE id = ?", [$docId]);
        $this->db->query(
            "INSERT INTO audit_logs (user_id, action, entity, entity_id, details) VALUES (?, 'delete', 'document', ?, ?)",
            [$user['id'], $docId, json_encode(['file_name' => $doc['file_name']])]
        );

        return ['status' => 200, 'message' => 'Document deleted successfully'];
    }

    public function verify($params, $input) {
        $user = $this->getCurrentUser();
        $docId = $params['id'];
        $status = $input['verification_status'] ?? 'Verified';
        $remarks = $input['remarks'] ?? null;

        if (!in_array($status, ['Verified', 'Rejected'])) {
            return ['status' => 400, 'error' => 'Invalid verification status'];
        }

        $doc = $this->db->fetch("SELECT id FROM documents WHERE id = ?", [$docId]);
        if (!$doc) {
            return ['status' => 404, 'error' => 'Document not found'];
        }

        $this->db->query(
            "UPDATE documents SET verified_by = ?, verification_status = ? WHERE id = ?",
            [$user['id'], $status, $docId]
        );

        return ['status' => 200, 'message' => "Document $status successfully"];
    }
}
