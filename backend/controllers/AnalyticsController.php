<?php
class AnalyticsController extends Controller {
    public function getDashboard($params, $input) {
        $user = $this->getCurrentUser();

        $activeYear = $this->db->fetch("SELECT id, year_name FROM academic_years WHERE is_active = 1");
        $yearId = $activeYear['id'] ?? 1;

        $baseWhere = "a.academic_year_id = ?";
        $baseParams = [$yearId];

        if ($user['role'] === 'HOD') {
            $baseWhere .= " AND s.department = ?";
            $baseParams[] = $user['department'];
        } elseif ($user['role'] === 'Faculty') {
            $baseWhere .= " AND a.staff_id = ?";
            $baseParams[] = $user['id'];
        }

        $staffWhere = "is_active = 1";
        $staffParams = [];
        if ($user['role'] === 'HOD') {
            $staffWhere .= " AND department = ?";
            $staffParams[] = $user['department'];
        }

        $totalStaff = $this->db->fetch(
            "SELECT COUNT(*) as count FROM staff WHERE $staffWhere",
            $staffParams
        );

        $totalAppraisals = $this->db->fetch(
            "SELECT COUNT(*) as count FROM appraisals a JOIN staff s ON a.staff_id = s.id WHERE $baseWhere",
            $baseParams
        );

        $approvedCount = $this->db->fetch(
            "SELECT COUNT(*) as count FROM appraisals a JOIN staff s ON a.staff_id = s.id WHERE $baseWhere AND a.status = 'Approved'",
            $baseParams
        );

        $pendingCount = $this->db->fetch(
            "SELECT COUNT(*) as count FROM appraisals a JOIN staff s ON a.staff_id = s.id WHERE $baseWhere AND a.status NOT IN ('Approved', 'Rejected', 'Draft')",
            $baseParams
        );

        $draftCount = $this->db->fetch(
            "SELECT COUNT(*) as count FROM appraisals a JOIN staff s ON a.staff_id = s.id WHERE $baseWhere AND a.status = 'Draft'",
            $baseParams
        );

        $avgScore = $this->db->fetch(
            "SELECT AVG(a.total_score) as avg FROM appraisals a JOIN staff s ON a.staff_id = s.id WHERE $baseWhere AND a.status = 'Approved'",
            $baseParams
        );

        $deptStatsParams = [$yearId];
        $departmentStats = $this->db->fetchAll(
            "SELECT s.department, COUNT(a.id) as total,
                    AVG(a.total_score) as avg_score,
                    SUM(CASE WHEN a.status = 'Approved' THEN 1 ELSE 0 END) as approved
             FROM appraisals a JOIN staff s ON a.staff_id = s.id
             WHERE a.academic_year_id = ?
             GROUP BY s.department",
            $deptStatsParams
        );

        $statusDistParams = array_values($baseParams);
        $statusDistribution = $this->db->fetchAll(
            "SELECT a.status, COUNT(*) as count
             FROM appraisals a JOIN staff s ON a.staff_id = s.id
             WHERE $baseWhere
             GROUP BY a.status",
            $statusDistParams
        );

        return [
            'status' => 200,
            'data' => [
                'total_staff' => (int)$totalStaff['count'],
                'total_appraisals' => (int)$totalAppraisals['count'],
                'approved' => (int)$approvedCount['count'],
                'pending' => (int)$pendingCount['count'],
                'draft' => (int)$draftCount['count'],
                'average_score' => round((float)$avgScore['avg'], 2),
                'department_stats' => $departmentStats,
                'status_distribution' => $statusDistribution,
                'academic_year' => $activeYear['year_name'] ?? 'N/A'
            ]
        ];
    }

    public function getDepartmentWise($params, $input) {
        $activeYear = $this->db->fetch("SELECT id FROM academic_years WHERE is_active = 1");
        $yearId = $activeYear['id'] ?? 1;

        $departments = $this->db->fetchAll(
            "SELECT s.department,
                    COUNT(a.id) as total_appraisals,
                    ROUND(AVG(a.total_score), 2) as avg_score,
                    MAX(a.total_score) as highest_score,
                    MIN(a.total_score) as lowest_score,
                    SUM(CASE WHEN a.status = 'Approved' THEN 1 ELSE 0 END) as approved_count
             FROM staff s
             LEFT JOIN appraisals a ON s.id = a.staff_id AND a.academic_year_id = ?
             WHERE s.role = 'Faculty' OR s.role = 'HOD'
             GROUP BY s.department
             ORDER BY avg_score DESC",
            [$yearId]
        );

        return ['status' => 200, 'data' => $departments];
    }

    public function getLeaderboard($params, $input) {
        $activeYear = $this->db->fetch("SELECT id, year_name FROM academic_years WHERE is_active = 1");
        $yearId = $activeYear['id'] ?? 1;

        $limit = (int)($_GET['limit'] ?? 10);

        $leaderboard = $this->db->fetchAll(
            "SELECT a.total_score, a.normalized_score, a.status,
                    s.full_name, s.employee_id, s.department, s.designation
             FROM appraisals a
             JOIN staff s ON a.staff_id = s.id
             WHERE a.academic_year_id = ? AND a.status = 'Approved'
             ORDER BY a.total_score DESC
             LIMIT $limit",
            [$yearId]
        );

        return ['status' => 200, 'data' => $leaderboard];
    }

    public function getYearlyTrends($params, $input) {
        $trends = $this->db->fetchAll(
            "SELECT ay.year_name,
                    COUNT(a.id) as total_appraisals,
                    ROUND(AVG(a.total_score), 2) as avg_score,
                    SUM(CASE WHEN a.status = 'Approved' THEN 1 ELSE 0 END) as approved_count
             FROM appraisals a
             JOIN academic_years ay ON a.academic_year_id = ay.id
             GROUP BY ay.id, ay.year_name
             ORDER BY ay.start_date ASC"
        );

        return ['status' => 200, 'data' => $trends];
    }
}
