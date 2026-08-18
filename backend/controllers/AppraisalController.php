<?php
require_once __DIR__ . '/../vendor/autoload.php';

use Dompdf\Dompdf;
use Dompdf\Options;

class AppraisalController extends Controller {
    public function deleteAppraisal($params, $input) {
        $id = $params['id'];
        $user = $this->getCurrentUser();

        if (!$user) {
            return ['status' => 401, 'error' => 'Unauthorized'];
        }

        $appraisal = $this->db->fetch(
            "SELECT id, staff_id, status FROM appraisals WHERE id = ?",
            [$id]
        );

        if (!$appraisal) {
            return ['status' => 404, 'error' => 'Appraisal not found'];
        }

        if ($appraisal['staff_id'] != $user['id']) {
            return ['status' => 403, 'error' => 'Access denied'];
        }

        if ($appraisal['status'] !== 'Draft' && $appraisal['status'] !== 'Rejected') {
            return ['status' => 400, 'error' => 'Only Draft or Rejected appraisals can be deleted'];
        }

        $this->db->query("DELETE FROM documents WHERE appraisal_id = ?", [$id]);
        $this->db->query("DELETE FROM approval_logs WHERE appraisal_id = ?", [$id]);
        $this->db->query("DELETE FROM appraisals WHERE id = ?", [$id]);

        $this->db->query(
            "INSERT INTO audit_logs (user_id, action, entity, entity_id) VALUES (?, 'delete', 'appraisal', ?)",
            [$user['id'], $id]
        );

        return ['status' => 200, 'message' => 'Appraisal deleted successfully'];
    }

    public function saveDraft($params, $input) {
        $user = $this->getCurrentUser();

        if (!$user) {
            return ['status' => 401, 'error' => 'Unauthorized'];
        }

        $academicYearId = $input['academic_year_id'] ?? null;
        if (!$academicYearId) {
            $activeYear = $this->db->fetch("SELECT id FROM academic_years WHERE is_active = 1");
            $academicYearId = $activeYear['id'] ?? 1;
        }

        $sectionsData = $input['sections_data'] ?? [];
        $scores = $this->calculateScores($sectionsData);

        $existing = $this->db->fetch(
            "SELECT id FROM appraisals WHERE staff_id = ? AND academic_year_id = ?",
            [$user['id'], $academicYearId]
        );

        if ($existing) {
            $current = $this->db->fetch("SELECT status FROM appraisals WHERE id = ?", [$existing['id']]);
            $currentStatus = $current['status'] ?? 'Draft';
            $newStatus = in_array($currentStatus, ['Draft', 'Rejected']) ? 'Draft' : $currentStatus;

            $this->db->query(
                "UPDATE appraisals SET section_a_admin = ?, section_b_prof_dev = ?, section_c_academic = ?,
                                        section_d_research = ?, section_e_funded = ?, section_f_student = ?,
                                        section_g_perception = ?, total_score = ?, normalized_score = ?,
                                        sections_data = ?, status = ?, updated_at = NOW()
                 WHERE id = ?",
                [
                    $scores['section_a'], $scores['section_b'], $scores['section_c'],
                    $scores['section_d'], $scores['section_e'], $scores['section_f'],
                    $scores['section_g'], $scores['total'], $scores['normalized'],
                    json_encode($sectionsData),
                    $newStatus,
                    $existing['id']
                ]
            );
            $this->db->query(
                "INSERT INTO audit_logs (user_id, action, entity, entity_id, details) VALUES (?, 'update', 'appraisal', ?, ?)",
                [$user['id'], $existing['id'], json_encode(['status' => $newStatus, 'scores' => $scores])]
            );
            return ['status' => 200, 'message' => 'Draft updated', 'appraisal_id' => $existing['id']];
        }

        $this->db->query(
            "INSERT INTO appraisals (staff_id, academic_year_id, section_a_admin, section_b_prof_dev,
                                     section_c_academic, section_d_research, section_e_funded,
                                     section_f_student, section_g_perception, total_score,
                                     normalized_score, sections_data, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Draft')",
            [
                $user['id'], $academicYearId,
                $scores['section_a'], $scores['section_b'], $scores['section_c'],
                $scores['section_d'], $scores['section_e'], $scores['section_f'],
                $scores['section_g'], $scores['total'], $scores['normalized'],
                json_encode($sectionsData)
            ]
        );
        $newId = $this->db->lastInsertId();
        $this->db->query(
            "INSERT INTO audit_logs (user_id, action, entity, entity_id, details) VALUES (?, 'create', 'appraisal', ?, ?)",
            [$user['id'], $newId, json_encode(['scores' => $scores])]
        );

        return ['status' => 201, 'message' => 'Draft saved', 'appraisal_id' => $newId];
    }

    public function submit($params, $input) {
        $user = $this->getCurrentUser();
        $appraisalId = $input['appraisal_id'] ?? null;

        if (!$appraisalId) {
            return ['status' => 400, 'error' => 'Appraisal ID is required'];
        }

        $appraisal = $this->db->fetch(
            "SELECT * FROM appraisals WHERE id = ? AND staff_id = ?",
            [$appraisalId, $user['id']]
        );

        if (!$appraisal) {
            return ['status' => 404, 'error' => 'Appraisal not found'];
        }

        if ($appraisal['status'] !== 'Draft' && $appraisal['status'] !== 'Rejected') {
            return ['status' => 400, 'error' => 'Cannot submit: status is ' . $appraisal['status']];
        }

        $sectionsData = $input['sections_data'] ?? $appraisal['sections_data'];
        $scores = $this->calculateScores(is_string($sectionsData) ? json_decode($sectionsData, true) : $sectionsData);

        $this->db->query(
            "UPDATE appraisals SET section_a_admin = ?, section_b_prof_dev = ?, section_c_academic = ?,
                                    section_d_research = ?, section_e_funded = ?, section_f_student = ?,
                                    section_g_perception = ?, total_score = ?, normalized_score = ?,
                                    sections_data = ?, status = 'Under HOD Review', submitted_at = NOW()
             WHERE id = ?",
            [
                $scores['section_a'], $scores['section_b'], $scores['section_c'],
                $scores['section_d'], $scores['section_e'], $scores['section_f'],
                $scores['section_g'], $scores['total'], $scores['normalized'],
                json_encode(is_string($sectionsData) ? json_decode($sectionsData, true) : $sectionsData),
                $appraisalId
            ]
        );

        $this->db->query(
            "INSERT INTO approval_logs (appraisal_id, reviewer_id, reviewer_role, action, remarks)
             VALUES (?, ?, 'Faculty', 'Submitted', 'Form submitted for review')",
            [$appraisalId, $user['id']]
        );

        $this->db->query(
            "INSERT INTO audit_logs (user_id, action, entity, entity_id, details) VALUES (?, 'submit', 'appraisal', ?, ?)",
            [$user['id'], $appraisalId, json_encode(['scores' => $scores])]
        );

        $department = $user['department'];
        $hods = $this->db->fetchAll("SELECT id FROM staff WHERE role = 'HOD' AND department = ?", [$department]);
        $isResubmit = $appraisal['status'] === 'Rejected';
        $notifTitle = $isResubmit ? 'Appraisal Resubmitted' : 'New Appraisal Submitted';
        $notifMsg = $isResubmit
            ? "Revised appraisal submitted by {$user['full_name']} (previously rejected)"
            : "Appraisal submitted by {$user['full_name']}";
        foreach ($hods as $hod) {
            $this->db->query(
                "INSERT INTO notifications (user_id, title, message, link)
                 VALUES (?, ?, ?, ?)",
                [$hod['id'], $notifTitle, $notifMsg, "/appraisal/$appraisalId"]
            );
        }

        return ['status' => 200, 'message' => 'Appraisal submitted successfully'];
    }

    public function getList($params, $input) {
        $user = $this->getCurrentUser();
        $status = $_GET['status'] ?? null;
        $department = $_GET['department'] ?? null;

        $sql = "SELECT a.*, s.full_name, s.employee_id, s.department, s.designation, s.role as staff_role,
                       ay.year_name as academic_year
                FROM appraisals a
                JOIN staff s ON a.staff_id = s.id
                JOIN academic_years ay ON a.academic_year_id = ay.id
                WHERE 1=1";
        $queryParams = [];

        if ($user['role'] === 'Faculty') {
            $sql .= " AND a.staff_id = ?";
            $queryParams[] = $user['id'];
        } elseif ($user['role'] === 'HOD') {
            $sql .= " AND s.department = ?";
            $queryParams[] = $user['department'];
        }

        if ($status) {
            $sql .= " AND a.status = ?";
            $queryParams[] = $status;
        }

        if ($department && $user['role'] !== 'HOD') {
            $sql .= " AND s.department = ?";
            $queryParams[] = $department;
        }

        $sql .= " ORDER BY a.created_at DESC";

        $appraisals = $this->db->fetchAll($sql, $queryParams);

        foreach ($appraisals as &$a) {
            $a['sections_data'] = json_decode($a['sections_data'], true);
        }

        return ['status' => 200, 'data' => $appraisals];
    }

    public function getById($params, $input) {
        $id = $params['id'];
        $user = $this->getCurrentUser();

        $sql = "SELECT a.*, s.full_name, s.employee_id, s.department, s.designation, s.role as staff_role,
                       s.email, s.phone, s.qualification, s.specialization, s.date_of_joining, s.profile_photo,
                       ay.year_name as academic_year
                FROM appraisals a
                JOIN staff s ON a.staff_id = s.id
                JOIN academic_years ay ON a.academic_year_id = ay.id
                WHERE a.id = ?";

        $appraisal = $this->db->fetch($sql, [$id]);

        if (!$appraisal) {
            return ['status' => 404, 'error' => 'Appraisal not found'];
        }

        if ($user['role'] === 'Faculty' && $appraisal['staff_id'] != $user['id']) {
            return ['status' => 403, 'error' => 'Access denied'];
        }

        $appraisal['sections_data'] = json_decode($appraisal['sections_data'], true);

        $approvalHistory = $this->db->fetchAll(
            "SELECT al.*, s.full_name as reviewer_name, s.email as reviewer_email, s.phone as reviewer_phone, s.designation as reviewer_designation
             FROM approval_logs al
             JOIN staff s ON al.reviewer_id = s.id
             WHERE al.appraisal_id = ?
             ORDER BY al.created_at ASC",
            [$id]
        );

        $appraisal['approval_history'] = $approvalHistory;

        return ['status' => 200, 'data' => $appraisal];
    }

    public function getByStaffAndYear($params, $input) {
        $staffId = $params['staff_id'];
        $yearId = $params['year_id'];

        $appraisal = $this->db->fetch(
            "SELECT a.*, ay.year_name
             FROM appraisals a
             JOIN academic_years ay ON a.academic_year_id = ay.id
             WHERE a.staff_id = ? AND a.academic_year_id = ?",
            [$staffId, $yearId]
        );

        if ($appraisal) {
            $appraisal['sections_data'] = json_decode($appraisal['sections_data'], true);
        }

        return ['status' => 200, 'data' => $appraisal];
    }

    public function recalculateScores($params, $input) {
        $appraisalId = $params['id'];
        $user = $this->getCurrentUser();

        $appraisal = $this->db->fetch(
            "SELECT * FROM appraisals WHERE id = ? AND staff_id = ? AND status = 'Draft'",
            [$appraisalId, $user['id']]
        );

        if (!$appraisal) {
            return ['status' => 404, 'error' => 'Draft appraisal not found'];
        }

        $sectionsData = json_decode($appraisal['sections_data'], true);
        $scores = $this->calculateScores($sectionsData);

        $this->db->query(
            "UPDATE appraisals SET section_a_admin = ?, section_b_prof_dev = ?, section_c_academic = ?,
                                    section_d_research = ?, section_e_funded = ?, section_f_student = ?,
                                    section_g_perception = ?, total_score = ?, normalized_score = ?
             WHERE id = ?",
            [
                $scores['section_a'], $scores['section_b'], $scores['section_c'],
                $scores['section_d'], $scores['section_e'], $scores['section_f'],
                $scores['section_g'], $scores['total'], $scores['normalized'],
                $appraisalId
            ]
        );

        return ['status' => 200, 'message' => 'Scores recalculated', 'scores' => $scores];
    }

    private function calculateScores($data) {
        $data = $data ?: [];
        $scores = [
            'section_a' => 0, 'section_b' => 0, 'section_c' => 0,
            'section_d' => 0, 'section_e' => 0, 'section_f' => 0,
            'section_g' => 0, 'total' => 0, 'normalized' => 0
        ];

        // Section A: Administrative Responsibilities (Max: 15)
        $deptPoints = ['Teaching' => 3, 'Lab' => 2, 'Exam Duty' => 2, 'Committee' => 1, 'Department Review' => 2, 'NAAC Prep' => 3, 'Accreditation' => 3, 'Event Coordination' => 2, 'Other' => 1];
        $instPoints = ['Placement Officer' => 5, 'IQAC Member' => 3, 'NCC/NSS Officer' => 4, 'Sports Officer' => 3, 'Cultural Coordinator' => 3, 'Library Incharge' => 2, 'Lab Incharge' => 2, 'Training & Placement' => 5, 'Anti-Ragging' => 2, 'Women Cell' => 2, 'Grievance Cell' => 2, 'Environmental Club' => 2, 'Innovation Cell' => 3, 'Startup Cell' => 3, 'Other' => 1];
        $confPoints = ['Conference' => 4, 'FDP' => 3, 'Seminar' => 2, 'Workshop' => 2, 'Symposium' => 3, 'Webinar' => 1, 'Industry Meet' => 3, 'Guest Lecture' => 2];

        $sectionA = $data['section_a'] ?? [];
        $aDept = 0;
        foreach ($sectionA['departmental'] ?? [] as $item) {
            $type = $item['responsibility_type'] ?? '';
            $aDept += $deptPoints[$type] ?? (float)($item['points'] ?? 0);
        }
        $scores['section_a_dept'] = min($aDept, 5);

        $aInst = 0;
        foreach ($sectionA['institutional'] ?? [] as $item) {
            $role = $item['role'] ?? '';
            $aInst += $instPoints[$role] ?? (float)($item['points'] ?? 0);
        }
        $scores['section_a_inst'] = min($aInst, 10);

        $aConf = 0;
        foreach ($sectionA['conference_fdp'] ?? [] as $item) {
            $type = $item['event_type'] ?? '';
            $pts = $confPoints[$type] ?? (float)($item['points'] ?? 0);
            if (($item['with_funding'] ?? '') === '1') $pts += 1;
            $aConf += $pts;
        }
        $scores['section_a_conf'] = min(($aConf / 2) * 1.5, 10);

        $scores['section_a'] = min($scores['section_a_dept'] + $scores['section_a_inst'] + $scores['section_a_conf'], 15);

        // Section B: Professional Development (Max: 10)
        $sectionB = $data['section_b'] ?? [];
        $qualPoints = ['PDF' => 5, 'PhD' => 5, 'GATE' => 3, 'NET' => 3, 'SET' => 3, 'CSIR' => 4, 'JRF' => 4, 'SRF' => 5, 'SLET' => 3, 'IES' => 4];
        $bQual = 0;
        foreach ($sectionB['qualifications'] ?? [] as $item) {
            $type = $item['type'] ?? '';
            $bQual += $qualPoints[$type] ?? 0;
        }
        $scores['section_b_qual'] = min($bQual, 5);

        $bFdp = 0;
        foreach ($sectionB['fdp_courses'] ?? [] as $item) {
            $duration = (float)($item['duration_days'] ?? 0);
            $bFdp += $duration >= 5 ? 2 : 1;
        }
        $scores['section_b_fdp'] = min($bFdp, 5);

        $scores['section_b'] = min($scores['section_b_qual'] + $scores['section_b_fdp'], 10);

        // Section C: Academic Achievement (Max: 25)
        $sectionC = $data['section_c'] ?? [];
        $cTotal = 0;
        foreach ($sectionC['subjects'] ?? [] as $item) {
            $registered = (float)($item['students_registered'] ?? 0);
            $passed = (float)($item['students_passed'] ?? 0);
            $resultPercent = $registered > 0 ? ($passed / $registered) * 100 : 0;
            $cTotal += $this->getAcademicPoints($resultPercent);
        }
        $scores['section_c'] = min(($cTotal / 4) * 2.5, 25);

        // Section D: Research & Innovation (Max: 20)
        $sectionD = $data['section_d'] ?? [];
        $quartilePoints = ['Q1' => 5, 'Q2' => 4, 'Q3' => 3, 'Q4' => 2, 'Scopus' => 5, 'Web of Science' => 4, 'UGC Listed' => 3];
        $authorPoints = ['First Author' => 5, 'Corresponding Author' => 4, 'Single Author' => 5, 'Co-Author' => 2, 'Lead Author' => 5, 'Contributing Author' => 2];
        $dPapers = 0;
        foreach ($sectionD['papers'] ?? [] as $item) {
            $q = $item['quartile'] ?? 'Q4';
            $a = $item['authorship'] ?? 'Co-Author';
            $qp = $quartilePoints[$q] ?? 2;
            $ap = $authorPoints[$a] ?? 2;
            $dPapers += max($qp, $ap);
        }
        $scores['section_d_papers'] = min($dPapers, 10);

        $patentPoints = ['Filed' => 2, 'Published' => 3, 'Granted' => 5, 'Commercialized' => 8, 'Under Examination' => 2, 'Provisional' => 3];
        $dPatents = 0;
        foreach ($sectionD['patents'] ?? [] as $item) {
            $status = $item['status'] ?? 'Filed';
            $dPatents += $patentPoints[$status] ?? 2;
        }
        $scores['section_d_patents'] = min($dPatents, 5);

        $dCitations = (float)($sectionD['citation_count'] ?? 0);
        $scores['section_d_citations'] = min(($dCitations / 3) * 2, 5);

        $scores['section_d'] = min($scores['section_d_papers'] + $scores['section_d_patents'] + $scores['section_d_citations'], 20);

        // Section E: Funded Projects (Max: 10)
        $sectionE = $data['section_e'] ?? [];
        $roleMulti = ['PI' => 1, 'Co-PI' => 0.5];
        $eTotal = 0;
        foreach ($sectionE['projects'] ?? [] as $item) {
            $amount = (float)($item['amount'] ?? 0);
            $role = $item['role'] ?? 'Co-PI';
            $points = $amount >= 1000000 ? 5 : ($amount >= 500000 ? 3 : 2);
            $eTotal += $points * ($roleMulti[$role] ?? 0.5);
        }
        $scores['section_e'] = min($eTotal, 10);

        // Section F: Student Development (Max: 10)
        $sectionF = $data['section_f'] ?? [];
        $positionPoints = ['Winner' => 3, 'Runner-up' => 2, 'Participant' => 1, 'Best Paper' => 4, 'Judge' => 2, 'Session Chair' => 3, 'Invited Speaker' => 3];
        $fMentoring = 0;
        foreach ($sectionF['mentoring'] ?? [] as $item) {
            $position = $item['position'] ?? 'Participant';
            $fMentoring += $positionPoints[$position] ?? 1;
        }
        $scores['section_f_mentoring'] = min($fMentoring, 5);

        $fCert = 0;
        foreach ($sectionF['certifications'] ?? [] as $item) {
            $students = (float)($item['students_certified'] ?? 0);
            $fCert += $students > 10 ? 3 : ($students > 5 ? 2 : 1);
        }
        $scores['section_f_cert'] = min($fCert, 5);

        $scores['section_f'] = min($scores['section_f_mentoring'] + $scores['section_f_cert'], 10);

        // Section G: Perception/Society Connect (Max: 10)
        $sectionG = $data['section_g'] ?? [];
        $gPoints = ['Admission Drive' => 3, 'Resource Person' => 3, 'Award Received' => 4, 'Media Coverage' => 2, 'Social Media Academic' => 2, 'Community Service' => 2, 'Industry Interaction' => 3, 'Consultancy Work' => 4, 'Patent Filing' => 3, 'Book Publication' => 4, 'Editorial Board' => 2, 'Workshop Conducted' => 3, 'Other' => 1];
        $gTotal = 0;
        foreach ($sectionG['activities'] ?? [] as $item) {
            $category = $item['category'] ?? '';
            $gTotal += $gPoints[$category] ?? (float)($item['points'] ?? 0);
        }
        $scores['section_g'] = min($gTotal, 10);

        $scores['total'] = round($scores['section_a'] + $scores['section_b'] + $scores['section_c'] +
                                  $scores['section_d'] + $scores['section_e'] + $scores['section_f'] +
                                  $scores['section_g'], 2);
        $scores['normalized'] = round(($scores['total'] / 100) * 100, 2);

        return $scores;
    }

    private function getAcademicPoints($percentage) {
        if ($percentage >= 90) return 5;
        if ($percentage >= 80) return 4;
        if ($percentage >= 70) return 3;
        if ($percentage >= 60) return 2;
        if ($percentage >= 50) return 1;
        return 0;
    }

    public function generatePDF($params, $input) {
        $id = $params['id'];
        $user = $this->getCurrentUser();

        $appraisal = $this->db->fetch(
            "SELECT a.*, s.full_name, s.employee_id, s.department, s.designation, s.qualification,
                    s.specialization, s.date_of_joining, s.email, s.phone,
                    ay.year_name as academic_year
             FROM appraisals a
             JOIN staff s ON a.staff_id = s.id
             JOIN academic_years ay ON a.academic_year_id = ay.id
             WHERE a.id = ?",
            [$id]
        );

        if (!$appraisal) {
            return ['status' => 404, 'error' => 'Appraisal not found'];
        }

        $appraisal['sections_data'] = json_decode($appraisal['sections_data'], true);
        $html = $this->generatePDFContent($appraisal);

        $options = new Options();
        $options->set('isRemoteEnabled', false);
        $options->set('isHtml5ParserEnabled', true);
        $options->set('defaultFont', 'sans-serif');

        $dompdf = new Dompdf($options);
        $dompdf->loadHtml($html);
        $dompdf->setPaper('A4', 'portrait');
        $dompdf->render();

        $fileName = "appraisal_{$appraisal['employee_id']}_{$appraisal['academic_year']}.pdf";

        header('Content-Type: application/pdf');
        header('Content-Disposition: inline; filename="' . $fileName . '"');
        header('Cache-Control: private, max-age=0, must-revalidate');
        echo $dompdf->output();
        exit();
    }

    public function generateCertificate($params, $input) {
        $id = $params['id'];

        $appraisal = $this->db->fetch(
            "SELECT a.*, s.full_name, s.employee_id, s.department, s.designation,
                    ay.year_name as academic_year
             FROM appraisals a
             JOIN staff s ON a.staff_id = s.id
             JOIN academic_years ay ON a.academic_year_id = ay.id
             WHERE a.id = ? AND a.status = 'Approved'",
            [$id]
        );

        if (!$appraisal) {
            return ['status' => 404, 'error' => 'Approved appraisal not found'];
        }

        $html = $this->generateCertificateContent($appraisal);

        $options = new Options();
        $options->set('isRemoteEnabled', false);
        $options->set('isHtml5ParserEnabled', true);
        $options->set('defaultFont', 'sans-serif');

        $dompdf = new Dompdf($options);
        $dompdf->loadHtml($html);
        $dompdf->setPaper('A4', 'landscape');
        $dompdf->render();

        $fileName = "certificate_{$appraisal['employee_id']}_{$appraisal['academic_year']}.pdf";

        header('Content-Type: application/pdf');
        header('Content-Disposition: inline; filename="' . $fileName . '"');
        header('Cache-Control: private, max-age=0, must-revalidate');
        echo $dompdf->output();
        exit();
    }

    private function generatePDFContent($appraisal) {
        $sectionsData = $appraisal['sections_data'] ?: [];
        $scores = $this->calculateScores($sectionsData);

        $html = "<!DOCTYPE html><html><head><meta charset='UTF-8'>
        <style>
            body { font-family: Arial, sans-serif; margin: 40px; }
            h1 { text-align: center; color: #1a365d; }
            h2 { color: #2d3748; border-bottom: 2px solid #4299e1; padding-bottom: 5px; }
            h3 { color: #4a5568; }
            table { width: 100%; border-collapse: collapse; margin: 15px 0; }
            th, td { border: 1px solid #e2e8f0; padding: 10px; text-align: left; }
            th { background: #edf2f7; }
            .header { text-align: center; margin-bottom: 30px; }
            .score-box { background: #ebf8ff; padding: 15px; border-radius: 5px; margin: 10px 0; }
            .footer { margin-top: 50px; text-align: center; font-size: 12px; color: #718096; }
            .signature { margin-top: 80px; display: flex; justify-content: space-between; }
        </style></head><body>";

        $html .= "<div class='header'><h1>Faculty Performance Appraisal Report</h1>";
        $html .= "<p><strong>Academic Year:</strong> {$appraisal['academic_year']}</p></div>";

        $html .= "<h2>Staff Details</h2>";
        $html .= "<table><tr><td><strong>Name:</strong> {$appraisal['full_name']}</td>";
        $html .= "<td><strong>Employee ID:</strong> {$appraisal['employee_id']}</td></tr>";
        $html .= "<tr><td><strong>Department:</strong> {$appraisal['department']}</td>";
        $html .= "<td><strong>Designation:</strong> {$appraisal['designation']}</td></tr>";
        $html .= "<tr><td><strong>Qualification:</strong> {$appraisal['qualification']}</td>";
        $html .= "<td><strong>Specialization:</strong> {$appraisal['specialization']}</td></tr>";
        $html .= "<tr><td><strong>Email:</strong> {$appraisal['email']}</td>";
        $html .= "<td><strong>Phone:</strong> {$appraisal['phone']}</td></tr></table>";

        $html .= "<h2>Section-wise Scores</h2>";
        $html .= "<table><tr><th>Section</th><th>Score</th><th>Maximum</th></tr>";
        $html .= "<tr><td>A. Administrative Responsibilities</td><td>{$scores['section_a']}</td><td>15</td></tr>";
        $html .= "<tr><td>B. Professional Development</td><td>{$scores['section_b']}</td><td>10</td></tr>";
        $html .= "<tr><td>C. Academic Achievement</td><td>{$scores['section_c']}</td><td>25</td></tr>";
        $html .= "<tr><td>D. Research & Innovation</td><td>{$scores['section_d']}</td><td>20</td></tr>";
        $html .= "<tr><td>E. Funded Projects/Consultancy</td><td>{$scores['section_e']}</td><td>10</td></tr>";
        $html .= "<tr><td>F. Student Development</td><td>{$scores['section_f']}</td><td>10</td></tr>";
        $html .= "<tr><td>G. Perception/Society Connect</td><td>{$scores['section_g']}</td><td>10</td></tr>";
        $html .= "<tr><td><strong>Total</strong></td><td><strong>{$scores['total']}</strong></td><td><strong>100</strong></td></tr>";
        $html .= "</table>";

        $html .= "<div class='score-box'><h3>Normalized Score: {$scores['normalized']}%</h3></div>";

        $html .= "<h2>Approval Status</h2>";
        $html .= "<p><strong>Current Status:</strong> {$appraisal['status']}</p>";
        $html .= "<p><strong>Submitted:</strong> " . ($appraisal['submitted_at'] ?? 'N/A') . "</p>";

        $approvalHistory = $this->db->fetchAll(
            "SELECT al.*, s.full_name as reviewer_name
             FROM approval_logs al
             JOIN staff s ON al.reviewer_id = s.id
             WHERE al.appraisal_id = ?
             ORDER BY al.created_at ASC",
            [$appraisal['id']]
        );

        if (!empty($approvalHistory)) {
            $html .= "<table><tr><th>Reviewer</th><th>Role</th><th>Action</th><th>Remarks</th><th>Date</th></tr>";
            foreach ($approvalHistory as $log) {
                $html .= "<tr><td>{$log['reviewer_name']}</td><td>{$log['reviewer_role']}</td>";
                $html .= "<td>{$log['action']}</td><td>{$log['remarks']}</td><td>{$log['created_at']}</td></tr>";
            }
            $html .= "</table>";
        }

        $html .= "<div class='signature'>
            <div><p>_______________________</p><p>HOD Signature</p></div>
            <div><p>_______________________</p><p>Principal Signature</p></div>
        </div>";

        $html .= "<div class='footer'><p>Generated on " . date('Y-m-d H:i:s') . " | FPAS System</p></div>";
        $html .= "</body></html>";

        return $html;
    }

    private function generateCertificateContent($appraisal) {
        $html = "<!DOCTYPE html><html><head><meta charset='UTF-8'>
        <style>
            body { font-family: Georgia, serif; margin: 0; padding: 40px; background: #f7fafc; }
            .certificate { border: 10px solid #1a365d; padding: 60px; text-align: center; background: white; max-width: 800px; margin: 0 auto; }
            .title { font-size: 36px; color: #1a365d; margin-bottom: 10px; }
            .subtitle { font-size: 18px; color: #4a5568; margin-bottom: 30px; }
            .name { font-size: 28px; color: #2d3748; font-weight: bold; margin: 20px 0; }
            .details { font-size: 16px; color: #4a5568; margin: 20px 0; line-height: 1.8; }
            .date { margin-top: 40px; font-size: 14px; color: #718096; }
        </style></head><body>";

        $html .= "<div class='certificate'>";
        $html .= "<div class='title'>CERTIFICATE OF APPRECIATION</div>";
        $html .= "<div class='subtitle'>Faculty Performance Appraisal System</div>";
        $html .= "<div class='details'>This is to certify that</div>";
        $html .= "<div class='name'>{$appraisal['full_name']}</div>";
        $html .= "<div class='details'>{$appraisal['designation']}, {$appraisal['department']}<br>";
        $html .= "has successfully completed the Faculty Performance Appraisal<br>";
        $html .= "for the Academic Year <strong>{$appraisal['academic_year']}</strong><br>";
        $html .= "with a Total Score of <strong>{$appraisal['total_score']}</strong>/100</div>";
        $html .= "<div class='date'>Generated on: " . date('F j, Y') . "</div>";
        $html .= "</div></body></html>";

        return $html;
    }
}
