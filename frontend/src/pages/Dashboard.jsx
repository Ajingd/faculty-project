import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { analyticsAPI, appraisalAPI, approvalAPI, documentAPI } from '../services/api';
import {
  Users, FileText, CheckCircle, Clock, TrendingUp, Award, AlertCircle, ChevronRight,
  Eye, Shield, Building2, ClipboardList, FileSignature, Gauge, XCircle, Upload, ListChecks
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];

const STATUS_COLORS = {
  'Draft': 'bg-gray-100 text-gray-700',
  'Submitted': 'bg-blue-100 text-blue-700',
  'Under HOD Review': 'bg-amber-100 text-amber-700',
  'Under IQAC Review': 'bg-purple-100 text-purple-700',
  'Under Dean Review': 'bg-indigo-100 text-indigo-700',
  'Under Principal Review': 'bg-orange-100 text-orange-700',
  'Approved': 'bg-emerald-100 text-emerald-700',
  'Rejected': 'bg-red-100 text-red-700',
};

const SECTION_DEFS = [
  { key: 'section_a_admin', label: 'A. Admin & Institutional', short: 'Admin', max: 15 },
  { key: 'section_b_prof_dev', label: 'B. Professional Development', short: 'Prof. Dev.', max: 10 },
  { key: 'section_c_academic', label: 'C. Academic Results', short: 'Academic', max: 25 },
  { key: 'section_d_research', label: 'D. Research & Publications', short: 'Research', max: 20 },
  { key: 'section_e_funded', label: 'E. Funded Projects', short: 'Funded', max: 10 },
  { key: 'section_f_student', label: 'F. Student Development', short: 'Student', max: 10 },
  { key: 'section_g_perception', label: 'G. Community & Awards', short: 'Society', max: 10 },
];

const SUB_SECTIONS = [
  'section_a.departmental', 'section_a.institutional', 'section_a.conference_fdp',
  'section_b.qualifications', 'section_b.fdp_courses', 'section_c.subjects',
  'section_d.papers', 'section_d.patents', 'section_e.projects',
  'section_f.mentoring', 'section_f.certifications', 'section_g.activities',
];

function StatCard({ icon: Icon, label, value, sub, color, onClick }) {
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      onClick={onClick}
      className={`card ${onClick ? 'hover-lift hover:shadow-lg transition-shadow cursor-pointer text-left' : ''}`}
    >
      <div className="flex items-center gap-4">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
          <Icon size={24} className="text-white" />
        </div>
        <div className="min-w-0">
          <p className="text-sm text-gray-500">{label}</p>
          <p className="text-2xl font-bold leading-tight">{value}</p>
          {sub && <p className="text-xs text-gray-400 truncate">{sub}</p>}
        </div>
      </div>
    </Comp>
  );
}

const SectionScoreTable = ({ appraisal }) => {
  if (!appraisal) {
    return (
      <div className="card text-center py-10 text-gray-500">
        <Gauge size={28} className="mx-auto mb-2 text-gray-300" />
        <p className="text-sm">No appraisal submitted for this academic year yet.</p>
        <Link to="/appraisal/new" className="btn-primary inline-flex mt-4">
          <ClipboardList size={16} /> Fill Appraisal Form
        </Link>
      </div>
    );
  }

  const rows = SECTION_DEFS.map(s => ({
    ...s,
    value: parseFloat(appraisal[s.key]) || 0,
  }));
  const total = rows.reduce((sum, r) => sum + r.value, 0);
  const maxTotal = rows.reduce((sum, r) => sum + r.max, 0);

  return (
    <div className="table-container overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-slate-100 bg-slate-50/50">
            <th className="text-left py-3 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Section</th>
            <th className="text-right py-3 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Maximum Score</th>
            <th className="text-right py-3 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Staff Score</th>
            <th className="text-right py-3 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>%</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const pct = row.max ? (row.value / row.max) * 100 : 0;
            return (
              <tr key={row.key} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                <td className="py-3 px-4">
                  <p className="font-medium text-slate-700" style={{ fontSize: 'var(--text-sm)' }}>{row.label}</p>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mt-2 max-w-[220px]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${Math.min(pct, 100)}%`, background: pct >= 70 ? '#10b981' : pct >= 40 ? '#f59e0b' : '#ef4444' }}
                    />
                  </div>
                </td>
                <td className="py-3 px-4 text-right text-slate-500" style={{ fontSize: 'var(--text-sm)' }}>{row.max}</td>
                <td className="py-3 px-4 text-right font-bold text-primary-600" style={{ fontSize: 'var(--text-sm)' }}>{row.value.toFixed(1)}</td>
                <td className="py-3 px-4 text-right text-slate-500" style={{ fontSize: 'var(--text-sm)' }}>{pct.toFixed(0)}%</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="bg-slate-50/80 border-t-2 border-slate-200">
            <td className="py-3 px-4 font-bold text-slate-900">Total</td>
            <td className="py-3 px-4 text-right font-semibold text-slate-600">{maxTotal}</td>
            <td className="py-3 px-4 text-right font-bold text-primary-700">{total.toFixed(1)}</td>
            <td className="py-3 px-4 text-right font-semibold text-slate-600">{maxTotal ? ((total / maxTotal) * 100).toFixed(0) : 0}%</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
};

const getLatestAppraisal = (appraisals) => {
  if (!appraisals?.length) return null;
  return [...appraisals].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];
};

const countProofs = (sectionsData) => {
  if (!sectionsData) return 0;
  let count = 0;
  Object.values(sectionsData).forEach((group) => {
    Object.values(group).forEach((entries) => {
      if (Array.isArray(entries)) {
        entries.forEach((entry) => { if (entry?.proof) count += 1; });
      }
    });
  });
  return count;
};

const countCompletedSections = (sectionsData) => {
  if (!sectionsData) return 0;
  return SUB_SECTIONS.filter((key) => {
    const [section, sub] = key.split('.');
    return Array.isArray(sectionsData[section]?.[sub]) && sectionsData[section][sub].length > 0;
  }).length;
};

export default function Dashboard() {
  const { user, role } = useAuth();
  const [stats, setStats] = useState(null);
  const [appraisals, setAppraisals] = useState([]);
  const [pendingReviews, setPendingReviews] = useState([]);
  const [deptStats, setDeptStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDept, setSelectedDept] = useState(null);

  const isReviewer = ['HOD', 'IQAC', 'Dean', 'Principal'].includes(role);
  const isFaculty = role === 'Faculty';

  const fetchData = useCallback(async () => {
    try {
      const promises = [
        analyticsAPI.getDashboard(),
        appraisalAPI.getList(),
        analyticsAPI.getDepartmentWise(),
      ];
      if (isReviewer) promises.push(approvalAPI.getPending());

      const results = await Promise.all(promises);
      setStats(results[0].data.data);
      setAppraisals(results[1].data.data || []);
      setDeptStats(results[2].data.data || []);
      if (isReviewer && results[3]) setPendingReviews(results[3].data.data || []);
    } catch (error) {
      console.error('Failed to fetch dashboard:', error);
    } finally {
      setLoading(false);
    }
  }, [isReviewer]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const latestAppraisal = useMemo(() => getLatestAppraisal(appraisals), [appraisals]);
  const myProofs = useMemo(() => countProofs(latestAppraisal?.sections_data), [latestAppraisal]);
  const completedSections = useMemo(() => countCompletedSections(latestAppraisal?.sections_data), [latestAppraisal]);

  const facultyRows = useMemo(() => {
    if (!isReviewer) return [];
    const map = new Map();
    [...appraisals].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).forEach(a => {
      if (!map.has(a.staff_id)) map.set(a.staff_id, a);
    });
    return [...map.values()];
  }, [appraisals, isReviewer]);

  const iqacStats = useMemo(() => {
    if (role !== 'IQAC') return null;
    const hodApproved = appraisals.filter(a => !['Draft', 'Submitted'].includes(a.status) && a.status !== 'Rejected').length;
    const iqacPending = appraisals.filter(a => a.status === 'Under IQAC Review').length;
    const iqacApproved = appraisals.filter(a => ['Under Dean Review', 'Under Principal Review', 'Approved'].includes(a.status)).length;
    const rejected = appraisals.filter(a => a.status === 'Rejected').length;
    return { hodApproved, iqacPending, iqacApproved, rejected };
  }, [appraisals, role]);

  const principalStats = useMemo(() => {
    if (role !== 'Principal') return null;
    const submitted = appraisals.filter(a => a.status !== 'Draft').length;
    const fullyApproved = appraisals.filter(a => a.status === 'Approved').length;
    const pending = appraisals.filter(a => !['Approved', 'Rejected', 'Draft'].includes(a.status)).length;
    const rejected = appraisals.filter(a => a.status === 'Rejected').length;
    return { submitted, fullyApproved, pending, rejected };
  }, [appraisals, role]);

  const deptRanking = useMemo(() => {
    if (!['Dean', 'Principal'].includes(role)) return [];
    return [...deptStats].sort((a, b) => (parseFloat(b.avg_score) || 0) - (parseFloat(a.avg_score) || 0));
  }, [deptStats, role]);

  const selectedDeptAppraisals = useMemo(() => {
    if (!selectedDept) return [];
    return appraisals.filter(a => a.department === selectedDept);
  }, [selectedDept, appraisals]);

  const pendingInReview = isFaculty
    ? appraisals.filter(a => !['Draft', 'Approved', 'Rejected'].includes(a.status))
    : [];

  const reviewerDataReady = !isFaculty && stats;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="flex flex-col items-center gap-4 animate-fadeIn">
          <div className="relative">
            <div className="w-14 h-14 rounded-full border-4 border-slate-200"></div>
            <div className="absolute inset-0 w-14 h-14 rounded-full border-4 border-transparent border-t-primary-500 animate-spin"></div>
          </div>
          <p className="text-sm text-slate-500 font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const titleMap = {
    Faculty: 'Faculty Dashboard',
    HOD: 'HOD Dashboard',
    IQAC: 'IQAC Dashboard',
    Dean: 'Dean Dashboard',
    Principal: 'Principal Dashboard',
    Admin: 'Admin Dashboard',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Welcome back, {user?.full_name?.split(' ')[0]}!</h1>
          <p className="text-gray-500 mt-1">{titleMap[role] || 'Dashboard'} &middot; Academic Year: {stats?.academic_year || 'N/A'}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="badge bg-primary-100 text-primary-700">{role}</span>
          {user?.department && <span className="badge bg-slate-100 text-slate-700">{user.department}</span>}
        </div>
      </div>

      {/* ================= FACULTY DASHBOARD ================= */}
      {isFaculty && (
        <>
          {/* Dashboard cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={Gauge} label="Total Appraisal Score" value={latestAppraisal ? `${(parseFloat(latestAppraisal.total_score) || 0).toFixed(1)}/100` : 'N/A'} sub={latestAppraisal ? `${(parseFloat(latestAppraisal.normalized_score) || 0).toFixed(0)}% normalized` : 'Not submitted yet'} color="bg-blue-500" />
            <StatCard icon={CheckCircle} label="Current Status" value={latestAppraisal ? latestAppraisal.status : 'No Appraisal'} sub={latestAppraisal?.academic_year || ''} color={latestAppraisal?.status === 'Approved' ? 'bg-emerald-500' : latestAppraisal?.status === 'Rejected' ? 'bg-red-500' : 'bg-amber-500'} />
            <StatCard icon={Upload} label="Proofs Uploaded" value={myProofs} sub={`${completedSections}/12 sections completed`} color="bg-purple-500" />
            <StatCard icon={AlertCircle} label="Pending Actions" value={pendingInReview.length} sub={pendingInReview.length ? 'Awaiting review' : 'Nothing pending'} color="bg-rose-500" />
          </div>

          {/* Quick actions */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Link to="/appraisal/list" className="card hover-lift p-4 flex items-center gap-3 hover:shadow-md transition-shadow">
              <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center"><ListChecks size={20} className="text-blue-600" /></div>
              <div>
                <p className="text-sm font-semibold text-slate-800">My Appraisals</p>
                <p className="text-xs text-slate-500">View & track</p>
              </div>
            </Link>
            <Link to="/appraisal/new" className="card hover-lift p-4 flex items-center gap-3 hover:shadow-md transition-shadow">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center"><FileText size={20} className="text-emerald-600" /></div>
              <div>
                <p className="text-sm font-semibold text-slate-800">Fill Appraisal</p>
                <p className="text-xs text-slate-500">New form</p>
              </div>
            </Link>
            <Link to="/reports" className="card hover-lift p-4 flex items-center gap-3 hover:shadow-md transition-shadow">
              <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center"><FileSignature size={20} className="text-amber-600" /></div>
              <div>
                <p className="text-sm font-semibold text-slate-800">Reports</p>
                <p className="text-xs text-slate-500">Download final</p>
              </div>
            </Link>
            <Link to="/profile" className="card hover-lift p-4 flex items-center gap-3 hover:shadow-md transition-shadow">
              <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center"><Users size={20} className="text-purple-600" /></div>
              <div>
                <p className="text-sm font-semibold text-slate-800">My Profile</p>
                <p className="text-xs text-slate-500">View / edit</p>
              </div>
            </Link>
          </div>

          {/* My Appraisal Details */}
          <div className="card">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center">
                  <Gauge size={20} className="text-primary-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">My Appraisal Details</h3>
                  <p className="text-xs text-slate-500">{latestAppraisal ? `${latestAppraisal.academic_year} · Self-assessed scores` : 'Section-wise scores'}</p>
                </div>
              </div>
              {latestAppraisal && (
                <Link to={`/appraisal/${latestAppraisal.id}`} className="text-sm text-primary-600 hover:text-primary-800 font-medium flex items-center gap-1">
                  View full details <ChevronRight size={14} />
                </Link>
              )}
            </div>
            <SectionScoreTable appraisal={latestAppraisal} />
          </div>

          {/* Approval status tracking */}
          <div className="card">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
                <Shield size={20} className="text-amber-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Approval Status</h3>
                <p className="text-xs text-slate-500">Track your appraisal through the workflow</p>
              </div>
            </div>
            {latestAppraisal ? (
              <ApprovalTracker status={latestAppraisal.status} />
            ) : (
              <p className="text-slate-400 text-center py-6 text-sm">Submit an appraisal to see your approval status.</p>
            )}
          </div>
        </>
      )}

      {/* ================= REVIEWER DASHBOARDS ================= */}
      {isReviewer && reviewerDataReady && (
        <>
          {/* Review stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={AlertCircle} label="Pending My Review" value={pendingReviews.length} color="bg-amber-500" />
            <StatCard icon={FileText} label="Total Appraisals" value={stats?.total_appraisals || 0} sub={role === 'HOD' ? 'In my department' : 'Institution-wide'} color="bg-blue-500" />
            <StatCard icon={CheckCircle} label="Approved" value={stats?.approved || 0} color="bg-emerald-500" />
            <StatCard icon={TrendingUp} label="Avg Score" value={stats?.average_score ? `${stats.average_score}/100` : 'N/A'} sub="Approved appraisals" color="bg-purple-500" />
          </div>

          {/* Pending Reviews Quick Access */}
          {pendingReviews.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-amber-900 flex items-center gap-2">
                  <AlertCircle size={18} /> Pending Reviews ({pendingReviews.length})
                </h3>
                <Link to="/approval" className="text-sm text-primary-600 hover:text-primary-800 font-medium flex items-center gap-1">
                  Review Queue <ChevronRight size={14} />
                </Link>
              </div>
              <div className="space-y-2">
                {pendingReviews.slice(0, 4).map(a => (
                  <Link key={a.id} to={`/appraisal/${a.id}`} className="flex items-center justify-between bg-white rounded-lg px-4 py-2.5 border border-amber-100 hover:border-amber-300 transition-colors">
                    <div>
                      <p className="font-medium text-sm">{a.full_name}</p>
                      <p className="text-xs text-gray-500">{a.department} &middot; {a.employee_id}</p>
                    </div>
                    <span className={`badge text-xs ${STATUS_COLORS[a.status] || 'bg-gray-100'}`}>{a.status}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* ===== HOD: Department Faculty List ===== */}
          {role === 'HOD' && (
            <div className="card">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
                    <Users size={20} className="text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900">Department Faculty</h3>
                    <p className="text-xs text-slate-500">{user?.department} &middot; {facultyRows.length} faculty</p>
                  </div>
                </div>
                <Link to="/appraisal/list" className="text-sm text-primary-600 hover:text-primary-800 font-medium flex items-center gap-1">
                  View all <ChevronRight size={14} />
                </Link>
              </div>
              <FacultyListTable appraisals={facultyRows} />
            </div>
          )}

          {/* ===== IQAC: Statistics + Faculty Score Table ===== */}
          {role === 'IQAC' && iqacStats && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard icon={Users} label="Total Faculty" value={stats?.total_staff || 0} color="bg-blue-500" />
                <StatCard icon={CheckCircle} label="HOD Approved" value={iqacStats.hodApproved} sub="Moved past HOD" color="bg-emerald-500" />
                <StatCard icon={Clock} label="IQAC Pending" value={iqacStats.iqacPending} color="bg-amber-500" />
                <StatCard icon={Award} label="IQAC Approved" value={iqacStats.iqacApproved} sub={`${iqacStats.rejected} rejected`} color="bg-purple-500" />
              </div>
              <div className="card">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center">
                    <ClipboardList size={20} className="text-purple-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900">Faculty Appraisals</h3>
                    <p className="text-xs text-slate-500">All HOD-forwarded appraisal forms</p>
                  </div>
                </div>
                <FacultyListTable appraisals={facultyRows} showDepartment />
              </div>
            </>
          )}

          {/* ===== DEAN: Department Performance ===== */}
          {role === 'Dean' && (
            <div className="card">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center">
                  <Building2 size={20} className="text-indigo-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">Department Performance</h3>
                  <p className="text-xs text-slate-500">IQAC-approved appraisals · Click a department to drill down</p>
                </div>
              </div>
              <DepartmentPerformanceTable deptStats={deptRanking} onSelect={setSelectedDept} />
              {selectedDept && (
                <div className="mt-6">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-slate-800">{selectedDept} Faculty</h4>
                    <button onClick={() => setSelectedDept(null)} className="text-sm text-slate-500 hover:text-slate-700 font-medium">Clear</button>
                  </div>
                  <FacultyListTable appraisals={selectedDeptAppraisals} />
                </div>
              )}
            </div>
          )}

          {/* ===== PRINCIPAL: Institution Analytics ===== */}
          {role === 'Principal' && principalStats && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard icon={Users} label="Total Faculty" value={stats?.total_staff || 0} color="bg-blue-500" />
                <StatCard icon={FileText} label="Submitted" value={principalStats.submitted} color="bg-cyan-500" />
                <StatCard icon={CheckCircle} label="Fully Approved" value={principalStats.fullyApproved} color="bg-emerald-500" />
                <StatCard icon={TrendingUp} label="Institution Avg Score" value={stats?.average_score ? `${stats.average_score}/100` : 'N/A'} sub={`${principalStats.pending} pending · ${principalStats.rejected} rejected`} color="bg-purple-500" />
              </div>

              <div className="card">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                    <Award size={20} className="text-emerald-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900">Department Ranking</h3>
                    <p className="text-xs text-slate-500">Ranked by average appraisal score</p>
                  </div>
                </div>
                <DepartmentRankingTable deptStats={deptRanking} />
              </div>
            </>
          )}

          {/* Charts for reviewers */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Status Distribution</h3>
              {stats?.status_distribution?.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={stats.status_distribution}
                      cx="50%" cy="50%"
                      labelLine={false}
                      label={({ status, count }) => `${status}: ${count}`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="count"
                    >
                      {stats.status_distribution.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : <p className="text-gray-500 text-center py-8">No data available</p>}
            </div>

            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Department Performance</h3>
              {stats?.department_stats?.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={stats.department_stats}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="department" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Bar dataKey="avg_score" fill="#3b82f6" name="Avg Score" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <p className="text-gray-500 text-center py-8">No data available</p>}
            </div>
          </div>
        </>
      )}

      {/* ================= ADMIN DASHBOARD ================= */}
      {role === 'Admin' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={Users} label="Total Staff" value={stats?.total_staff || 0} color="bg-blue-500" />
            <StatCard icon={FileText} label="Appraisals" value={stats?.total_appraisals || 0} color="bg-emerald-500" />
            <StatCard icon={CheckCircle} label="Approved" value={stats?.approved || 0} color="bg-purple-500" />
            <StatCard icon={TrendingUp} label="Avg Score" value={stats?.average_score ? `${stats.average_score}/100` : 'N/A'} color="bg-amber-500" />
          </div>
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Recent Appraisals</h3>
            <FacultyListTable appraisals={appraisals} showDepartment />
          </div>
        </>
      )}
    </div>
  );
}

/* ---------- Shared sub-components ---------- */

function FacultyListTable({ appraisals, showDepartment }) {
  return (
    <div className="table-container overflow-x-auto">
      {appraisals.length > 0 ? (
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/50">
              <th className="text-left py-3 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Staff ID</th>
              <th className="text-left py-3 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Faculty Name</th>
              {showDepartment && <th className="text-left py-3 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Department</th>}
              <th className="text-left py-3 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Designation</th>
              <th className="text-left py-3 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Score</th>
              <th className="text-left py-3 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Status</th>
              <th className="text-left py-3 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {appraisals.map(item => (
              <tr key={item.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                <td className="py-3 px-4 text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>{item.employee_id}</td>
                <td className="py-3 px-4">
                  <p className="font-medium text-slate-800" style={{ fontSize: 'var(--text-sm)' }}>{item.full_name}</p>
                  {!showDepartment && <p className="text-slate-400" style={{ fontSize: 'var(--text-xs)' }}>{item.department}</p>}
                </td>
                {showDepartment && <td className="py-3 px-4 text-slate-600" style={{ fontSize: 'var(--text-sm)' }}>{item.department}</td>}
                <td className="py-3 px-4 text-slate-600" style={{ fontSize: 'var(--text-sm)' }}>{item.designation || '-'}</td>
                <td className="py-3 px-4">
                  <span className="font-bold text-primary-700" style={{ fontSize: 'var(--text-sm)' }}>{item.total_score ? `${Number(item.total_score).toFixed(1)}/100` : 'N/A'}</span>
                </td>
                <td className="py-3 px-4">
                  <span className={`badge ${STATUS_COLORS[item.status] || 'bg-gray-100'}`}>{item.status}</span>
                </td>
                <td className="py-3 px-4">
                  <Link to={`/appraisal/${item.id}`} className="btn-secondary text-xs py-1.5 px-3 inline-flex items-center gap-1">
                    <Eye size={13} /> View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="text-slate-400 text-center py-8 text-sm">No appraisals found</p>
      )}
    </div>
  );
}

function DepartmentPerformanceTable({ deptStats, onSelect }) {
  return (
    <div className="table-container overflow-x-auto">
      {deptStats.length > 0 ? (
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/50">
              <th className="text-left py-3 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Department</th>
              <th className="text-left py-3 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Faculty</th>
              <th className="text-left py-3 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Average</th>
              <th className="text-left py-3 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Highest</th>
              <th className="text-left py-3 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Lowest</th>
              <th className="text-left py-3 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {deptStats.map(d => (
              <tr key={d.department} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                <td className="py-3 px-4">
                  <p className="font-semibold text-slate-800" style={{ fontSize: 'var(--text-sm)' }}>{d.department}</p>
                </td>
                <td className="py-3 px-4 text-slate-600" style={{ fontSize: 'var(--text-sm)' }}>{d.total_appraisals || d.approved_count || 0}</td>
                <td className="py-3 px-4 font-bold text-primary-700" style={{ fontSize: 'var(--text-sm)' }}>{d.avg_score ? `${Number(d.avg_score).toFixed(1)}` : 'N/A'}</td>
                <td className="py-3 px-4 text-emerald-600 font-medium" style={{ fontSize: 'var(--text-sm)' }}>{d.highest_score ? Number(d.highest_score).toFixed(1) : '-'}</td>
                <td className="py-3 px-4 text-red-500 font-medium" style={{ fontSize: 'var(--text-sm)' }}>{d.lowest_score ? Number(d.lowest_score).toFixed(1) : '-'}</td>
                <td className="py-3 px-4">
                  {onSelect && (
                    <button onClick={() => onSelect(d.department)} className="btn-secondary text-xs py-1.5 px-3 inline-flex items-center gap-1">
                      <Eye size={13} /> View Faculty
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p className="text-slate-400 text-center py-8 text-sm">No department data available</p>}
    </div>
  );
}

function DepartmentRankingTable({ deptStats }) {
  return (
    <div className="table-container overflow-x-auto">
      {deptStats.length > 0 ? (
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/50">
              <th className="text-left py-3 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Rank</th>
              <th className="text-left py-3 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Department</th>
              <th className="text-left py-3 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Faculty</th>
              <th className="text-left py-3 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Average Score</th>
            </tr>
          </thead>
          <tbody>
            {deptStats.map((d, idx) => (
              <tr key={d.department} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                <td className="py-3 px-4">
                  <span className={`inline-flex items-center justify-center w-9 h-9 rounded-full font-bold text-xs
                    ${idx === 0 ? 'bg-gradient-to-br from-amber-300 to-amber-500 text-white' : idx === 1 ? 'bg-gradient-to-br from-slate-300 to-slate-400 text-white' : idx === 2 ? 'bg-gradient-to-br from-orange-300 to-orange-500 text-white' : 'bg-slate-100 text-slate-600'}`}>
                    {idx + 1}
                  </span>
                </td>
                <td className="py-3 px-4 font-semibold text-slate-800" style={{ fontSize: 'var(--text-sm)' }}>{d.department}</td>
                <td className="py-3 px-4 text-slate-600" style={{ fontSize: 'var(--text-sm)' }}>{d.total_appraisals || d.approved_count || 0}</td>
                <td className="py-3 px-4 font-bold text-primary-700" style={{ fontSize: 'var(--text-sm)' }}>
                  {d.avg_score ? `${Number(d.avg_score).toFixed(1)}/100` : 'N/A'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p className="text-slate-400 text-center py-8 text-sm">No department data available</p>}
    </div>
  );
}

function ApprovalTracker({ status }) {
  const steps = [
    { label: 'Submitted', done: status !== 'Draft' },
    { label: 'HOD Review', done: ['Under IQAC Review', 'Under Dean Review', 'Under Principal Review', 'Approved'].includes(status) },
    { label: 'IQAC Review', done: ['Under Dean Review', 'Under Principal Review', 'Approved'].includes(status) },
    { label: 'Dean Review', done: ['Under Principal Review', 'Approved'].includes(status) },
    { label: 'Principal Approval', done: status === 'Approved' },
  ];

  const rejected = status === 'Rejected';
  const currentLabel = status?.replace('Under ', '').replace(' Review', '') || 'Draft';

  return (
    <div>
      {rejected && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-100 rounded-xl px-4 py-3 mb-4">
          <XCircle size={20} className="text-red-500" />
          <p className="text-sm text-red-700 font-medium">This appraisal was <strong>Rejected</strong>. Revise and resubmit to continue the workflow.</p>
        </div>
      )}
      <div className="flex flex-col md:flex-row items-start md:items-center gap-3">
        {steps.map((step, idx) => {
          const isRejectedHere = rejected && idx === 1;
          return (
            <div key={step.label} className="flex items-center flex-1 w-full md:w-auto">
              <div className="flex items-center gap-2 flex-1">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0
                  ${step.done ? 'bg-emerald-500 text-white' : isRejectedHere ? 'bg-red-500 text-white' : 'bg-slate-200 text-slate-500'}`}>
                  {step.done ? <CheckCircle size={15} /> : isRejectedHere ? <XCircle size={15} /> : <Clock size={15} />}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-700">{step.label}</p>
                  <p className="text-[10px] text-slate-400">{step.done ? 'Done' : isRejectedHere ? 'Rejected' : 'Pending'}</p>
                </div>
              </div>
              {idx < steps.length - 1 && (
                <div className={`hidden md:block flex-1 h-0.5 min-w-[24px] mx-1 ${step.done ? 'bg-emerald-400' : 'bg-slate-200'}`} />
              )}
            </div>
          );
        })}
      </div>
      {!rejected && (
        <p className="text-xs text-slate-500 mt-4">
          Current stage: <span className={`badge ${STATUS_COLORS[status] || 'bg-gray-100'}`}>{currentLabel}</span>
        </p>
      )}
    </div>
  );
}
