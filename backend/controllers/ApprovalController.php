<?php
class ApprovalController extends Controller {
    public function review($params, $input) {
        $user = $this->getCurrentUser();
        $appraisalId = $params['id'];
        $action = $input['action'] ?? '';
        $remarks = $input['remarks'] ?? '';

        if (!in_array($action, ['Approved', 'Rejected', 'Commented'])) {
            return ['status' => 400, 'error' => 'Invalid action. Use: Approved, Rejected, Commented'];
        }

        $appraisal = $this->db->fetch(
            "SELECT a.*, s.department, s.role as staff_role
             FROM appraisals a
             JOIN staff s ON a.staff_id = s.id
             WHERE a.id = ?",
            [$appraisalId]
        );

        if (!$appraisal) {
            return ['status' => 404, 'error' => 'Appraisal not found'];
        }

        $reviewerRole = $user['role'];
        if (!in_array($reviewerRole, ['HOD', 'IQAC', 'Dean', 'Principal'])) {
            return ['status' => 403, 'error' => 'Only reviewers can approve'];
        }

        $currentStatus = $appraisal['status'];
        $nextStatus = $this->getNextStatus($currentStatus, $reviewerRole, $action);

        if ($nextStatus === null) {
            return ['status' => 400, 'error' => 'Invalid workflow transition'];
        }

        $this->db->beginTransaction();

        try {
            $this->db->query(
                "INSERT INTO approval_logs (appraisal_id, reviewer_id, reviewer_role, action, remarks)
                 VALUES (?, ?, ?, ?, ?)",
                [$appraisalId, $user['id'], $reviewerRole, $action, $this->sanitize($remarks)]
            );

            $this->db->query(
                "INSERT INTO audit_logs (user_id, action, entity, entity_id, details) VALUES (?, ?, 'appraisal', ?, ?)",
                [$user['id'], strtolower($action), $appraisalId, json_encode(['from_status' => $currentStatus, 'to_status' => $action === 'Rejected' ? 'Rejected' : $nextStatus, 'remarks' => $remarks])]
            );

            if ($action === 'Rejected') {
                $nextStatus = 'Rejected';
            }

            $this->db->query(
                "UPDATE appraisals SET status = ? WHERE id = ?",
                [$nextStatus, $appraisalId]
            );

            if ($action === 'Approved' && $nextStatus !== 'Approved') {
                $this->notifyNextReviewer($appraisalId, $appraisal['department'], $nextStatus, $appraisal['staff_id']);
            }

            $this->notifyFaculty($appraisal['staff_id'], $appraisalId, $action, $reviewerRole, $user['full_name'], $remarks);

            $this->db->commit();

            return ['status' => 200, 'message' => "Appraisal $action successfully", 'new_status' => $nextStatus];
        } catch (Exception $e) {
            $this->db->rollBack();
            return ['status' => 500, 'error' => 'Failed to process approval', 'message' => $e->getMessage()];
        }
    }

    public function getPending($params, $input) {
        $user = $this->getCurrentUser();

        $sql = "SELECT a.*, s.full_name, s.employee_id, s.department, s.designation,
                       ay.year_name as academic_year
                FROM appraisals a
                JOIN staff s ON a.staff_id = s.id
                JOIN academic_years ay ON a.academic_year_id = ay.id
                WHERE ";

        $queryParams = [];

        switch ($user['role']) {
            case 'HOD':
                $sql .= "a.status = 'Under HOD Review' AND s.department = ?";
                $queryParams[] = $user['department'];
                break;
            case 'IQAC':
                $sql .= "a.status = 'Under IQAC Review'";
                break;
            case 'Dean':
                $sql .= "a.status = 'Under Dean Review'";
                break;
            case 'Principal':
                $sql .= "a.status = 'Under Principal Review'";
                break;
            default:
                return ['status' => 403, 'error' => 'Not a reviewer role'];
        }

        $sql .= " ORDER BY a.submitted_at ASC";

        $pending = $this->db->fetchAll($sql, $queryParams);

        return ['status' => 200, 'data' => $pending];
    }

    public function getHistory($params, $input) {
        $appraisalId = $params['appraisal_id'];

        $history = $this->db->fetchAll(
            "SELECT al.*, s.full_name as reviewer_name, s.designation as reviewer_designation, s.email as reviewer_email, s.phone as reviewer_phone
             FROM approval_logs al
             JOIN staff s ON al.reviewer_id = s.id
             WHERE al.appraisal_id = ?
             ORDER BY al.created_at ASC",
            [$appraisalId]
        );

        return ['status' => 200, 'data' => $history];
    }

    public function getByDepartment($params, $input) {
        $user = $this->getCurrentUser();
        $department = $params['dept'] ?? $user['department'];

        $appraisals = $this->db->fetchAll(
            "SELECT a.*, s.full_name, s.employee_id, s.designation, ay.year_name
             FROM appraisals a
             JOIN staff s ON a.staff_id = s.id
             JOIN academic_years ay ON a.academic_year_id = ay.id
             WHERE s.department = ?
             ORDER BY a.created_at DESC",
            [$department]
        );

        return ['status' => 200, 'data' => $appraisals];
    }

    private function getNextStatus($currentStatus, $reviewerRole, $action) {
        if ($action === 'Rejected') {
            return 'Rejected';
        }

        $transitions = [
            'Under HOD Review' => ['HOD' => 'Under IQAC Review'],
            'Under IQAC Review' => ['IQAC' => 'Under Dean Review'],
            'Under Dean Review' => ['Dean' => 'Under Principal Review'],
            'Under Principal Review' => ['Principal' => 'Approved']
        ];

        return $transitions[$currentStatus][$reviewerRole] ?? null;
    }

    private function notifyNextReviewer($appraisalId, $department, $status, $facultyId) {
        $faculty = $this->db->fetch("SELECT full_name FROM staff WHERE id = ?", [$facultyId]);

        switch ($status) {
            case 'Under IQAC Review':
                $reviewers = $this->db->fetchAll("SELECT id FROM staff WHERE role = 'IQAC'");
                break;
            case 'Under Dean Review':
                $reviewers = $this->db->fetchAll("SELECT id FROM staff WHERE role = 'Dean'");
                break;
            case 'Under Principal Review':
                $reviewers = $this->db->fetchAll("SELECT id FROM staff WHERE role = 'Principal'");
                break;
            default:
                return;
        }

        foreach ($reviewers as $reviewer) {
            $this->db->query(
                "INSERT INTO notifications (user_id, title, message, link)
                 VALUES (?, 'Appraisal Awaiting Review', ?, ?)",
                [$reviewer['id'], "Appraisal from {$faculty['full_name']} needs review", "/appraisal/$appraisalId"]
            );
        }
    }

    private function notifyFaculty($facultyId, $appraisalId, $action, $reviewerRole, $reviewerName = '', $remarks = '') {
        $title = $action === 'Approved' ? 'Appraisal Approved' : 'Appraisal ' . $action;
        $message = "Your appraisal has been $action by $reviewerRole";
        if ($action === 'Rejected' && $reviewerName) {
            $message .= " ($reviewerName)";
            if ($remarks) {
                $message .= ". Reason: $remarks";
            }
        } elseif ($reviewerName) {
            $message .= " ($reviewerName)";
        }

        $this->db->query(
            "INSERT INTO notifications (user_id, title, message, link)
             VALUES (?, ?, ?, ?)",
            [$facultyId, $title, $message, "/appraisal/$appraisalId"]
        );
    }
}
