import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { appraisalAPI, approvalAPI, documentAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  CheckCircle, XCircle, Clock, ArrowRight, Trash2, Edit, FileText, Eye, Download,
  AlertTriangle, MessageSquare, Shield, Mail, Phone, User,
  Building2, GraduationCap, Calendar, BadgeCheck, Gauge, FileSignature, ScrollText
} from 'lucide-react';

const STEPS = [
  { key: 'Under HOD Review', role: 'HOD', label: 'HOD' },
  { key: 'Under IQAC Review', role: 'IQAC', label: 'IQAC' },
  { key: 'Under Dean Review', role: 'Dean', label: 'Dean' },
  { key: 'Under Principal Review', role: 'Principal', label: 'Principal' },
  { key: 'Approved', role: null, label: 'Approved' },
];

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

export default function AppraisalDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const [appraisal, setAppraisal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [remarks, setRemarks] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [confirmModal, setConfirmModal] = useState(null);
  const [documents, setDocuments] = useState([]);

  useEffect(() => {
    fetchAppraisal();
    fetchDocuments();
  }, [id]);

  const fetchDocuments = async () => {
    try {
      const res = await documentAPI.getByAppraisal(id);
      setDocuments(res.data.data || []);
    } catch (error) {
      console.error('Failed to fetch documents:', error);
    }
  };

  const sectionLabels = {
    'section_a.departmental': 'A. Dept Activities', 'section_a.institutional': 'A. Inst Activities',
    'section_a.conference_fdp': 'A. Conference/FDP', 'section_b.qualifications': 'B. Qualifications',
    'section_b.fdp_courses': 'B. FDP Courses', 'section_c.subjects': 'C. Subjects',
    'section_d.papers': 'D. Papers', 'section_d.patents': 'D. Patents',
    'section_e.projects': 'E. Projects', 'section_f.mentoring': 'F. Mentoring',
    'section_f.certifications': 'F. Certifications', 'section_g.activities': 'G. Activities',
  };

  const previewFile = (docId) => {
    const token = localStorage.getItem('token');
    const url = documentAPI.serveFile(docId);
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.blob())
      .then(blob => {
        const objectUrl = URL.createObjectURL(blob);
        window.open(objectUrl, '_blank');
        setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
      });
  };

  const downloadFile = (docId, fileName) => {
    const token = localStorage.getItem('token');
    const url = documentAPI.serveFile(docId);
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.blob())
      .then(blob => {
        const objectUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = objectUrl;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(objectUrl);
      });
  };

  const fetchAppraisal = async () => {
    try {
      const res = await appraisalAPI.getById(id);
      setAppraisal(res.data.data);
    } catch (error) {
      console.error('Failed to fetch appraisal:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (action) => {
    setActionLoading(true);
    try {
      await approvalAPI.review(id, { action, remarks });
      setConfirmModal(null);
      setRemarks('');
      fetchAppraisal();
    } catch (error) {
      alert(error.response?.data?.error || 'Action failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDocVerify = async (docId, status) => {
    try {
      await documentAPI.verify(docId, { verification_status: status, remarks: `Verified by ${role}` });
      fetchDocuments();
    } catch (error) {
      alert(error.response?.data?.error || 'Verification failed');
    }
  };

  const handleDelete = async () => {
    try {
      await appraisalAPI.deleteAppraisal(id);
      alert('Appraisal deleted successfully');
      navigate('/appraisal/list');
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to delete appraisal');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="flex flex-col items-center gap-4 animate-fadeIn">
          <div className="relative">
            <div className="w-14 h-14 rounded-full border-4 border-slate-200"></div>
            <div className="absolute inset-0 w-14 h-14 rounded-full border-4 border-transparent border-t-primary-500 animate-spin"></div>
          </div>
          <p className="text-sm text-slate-500 font-medium">Loading appraisal details...</p>
        </div>
      </div>
    );
  }

  if (!appraisal) return (
    <div className="card text-center py-20 animate-fadeInUp">
      <p className="text-lg font-semibold text-slate-700">Appraisal not found</p>
    </div>
  );

  const canReview = ['HOD', 'IQAC', 'Dean', 'Principal'].includes(role);
  const currentStepIdx = STEPS.findIndex(s => s.key === appraisal.status);
  const isMyTurn = canReview && currentStepIdx >= 0 && STEPS[currentStepIdx]?.role === role;
  const isReviewable = canReview && appraisal.status.startsWith('Under');
  const isOwner = user?.id === appraisal.staff_id;

  const rejectionLog = appraisal.approval_history?.find(h => h.action === 'Rejected');
  const history = appraisal.approval_history || [];
  const reviewerEntries = ['HOD', 'IQAC', 'Dean', 'Principal']
    .map(r => history.find(h => h.reviewer_role === r && h.action !== 'Commented'))
    .filter(Boolean);

  const totalMax = SECTION_DEFS.reduce((s, d) => s + d.max, 0);
  const totalScore = parseFloat(appraisal.total_score) || 0;

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="page-header animate-fadeInUp">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="min-w-0">
            <h1 className="page-title">{appraisal.full_name}</h1>
            <p className="page-subtitle">{appraisal.designation} &middot; {appraisal.department} &middot; {appraisal.academic_year}</p>
            <p className="text-xs text-slate-400 mt-1">Employee ID: {appraisal.employee_id}</p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
            {appraisal.status === 'Draft' && isOwner && (
              <>
                <Link to={`/appraisal/edit/${id}`} className="btn-primary">
                  <Edit size={16} /> Edit
                </Link>
                <button onClick={() => setDeleteConfirm(true)} className="btn-danger">
                  <Trash2 size={16} /> Delete
                </button>
              </>
            )}
            {appraisal.status === 'Rejected' && isOwner && (
              <>
                <Link to={`/appraisal/edit/${id}`} className="btn-primary">
                  <Edit size={16} /> Revise & Resubmit
                </Link>
                <button onClick={() => setDeleteConfirm(true)} className="btn-danger">
                  <Trash2 size={16} /> Delete
                </button>
              </>
            )}
            <span className={`badge text-xs ${STATUS_COLORS[appraisal.status] || 'bg-gray-100'}`}>
              {appraisal.status}
            </span>
          </div>
        </div>
      </div>

      {/* Role validation notice */}
      {canReview && isReviewable && !isMyTurn && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 animate-fadeInUp stagger-1">
          <div className="w-9 h-9 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0 mt-0.5">
            <Shield size={18} className="text-amber-600" />
          </div>
          <p className="text-sm text-amber-800">
            This appraisal is awaiting <strong>{STEPS[currentStepIdx]?.role}</strong> review.
            {role !== STEPS[currentStepIdx]?.role && ' You do not have permission to review at this stage.'}
          </p>
        </div>
      )}

      {/* Rejection Reason Card */}
      {appraisal.status === 'Rejected' && rejectionLog && isOwner && (
        <div className="bg-red-50 border border-red-100 rounded-xl p-5 animate-fadeInUp stagger-2">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
              <XCircle size={24} className="text-red-600" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-bold text-red-800 mb-1">Appraisal Rejected</h3>
              <p className="text-sm text-red-700 mb-3">
                Rejected by <strong>{rejectionLog.reviewer_name}</strong> ({rejectionLog.reviewer_role})
                on {new Date(rejectionLog.created_at).toLocaleDateString()}.
              </p>
              {rejectionLog.remarks && (
                <div className="bg-white rounded-lg border border-red-100 p-4 mb-3">
                  <p className="text-xs font-semibold text-red-600 uppercase tracking-wide mb-1">Reason for Rejection</p>
                  <p className="text-sm text-slate-800">{rejectionLog.remarks}</p>
                </div>
              )}
              <div className="bg-white rounded-lg border border-slate-200 p-4">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Contact the Reviewer</p>
                <div className="flex flex-wrap items-center gap-4">
                  <span className="flex items-center gap-2 text-sm text-slate-700">
                    <User size={14} className="text-slate-400" /> {rejectionLog.reviewer_name}
                    <span className="badge bg-slate-100 text-slate-600">{rejectionLog.reviewer_role}</span>
                  </span>
                  {rejectionLog.reviewer_email && (
                    <a href={`mailto:${rejectionLog.reviewer_email}`} className="flex items-center gap-2 text-sm text-primary-600 hover:text-primary-800">
                      <Mail size={14} /> {rejectionLog.reviewer_email}
                    </a>
                  )}
                  {rejectionLog.reviewer_phone && (
                    <a href={`tel:${rejectionLog.reviewer_phone}`} className="flex items-center gap-2 text-sm text-primary-600 hover:text-primary-800">
                      <Phone size={14} /> {rejectionLog.reviewer_phone}
                    </a>
                  )}
                </div>
              </div>
              <div className="mt-4">
                <Link to={`/appraisal/edit/${id}`} className="btn-primary">
                  <Edit size={16} /> Revise & Resubmit
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Staff Profile */}
      <div className="card animate-fadeInUp stagger-2">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
            <User size={20} className="text-blue-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Staff Profile</h3>
            <p className="text-xs text-slate-500">Profile details of the appraisal owner</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <ProfileField icon={BadgeCheck} label="Staff ID" value={appraisal.employee_id} />
          <ProfileField icon={Building2} label="Department" value={appraisal.department} />
          <ProfileField icon={User} label="Designation" value={appraisal.designation} />
          <ProfileField icon={Mail} label="Email" value={appraisal.email} />
          <ProfileField icon={Calendar} label="Joining Date" value={appraisal.date_of_joining ? new Date(appraisal.date_of_joining).toLocaleDateString() : '-'} />
          <ProfileField icon={GraduationCap} label="Academic Qualification" value={appraisal.qualification || '-'} />
          {appraisal.specialization && (
            <ProfileField icon={GraduationCap} label="Specialization" value={appraisal.specialization} />
          )}
          {appraisal.phone && <ProfileField icon={Phone} label="Phone" value={appraisal.phone} />}
        </div>
      </div>

      {/* Score Summary */}
      <div className="card animate-fadeInUp stagger-3">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center">
            <Gauge size={20} className="text-purple-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Score Summary</h3>
            <p className="text-xs text-slate-500">Self-assessed and reviewer progression</p>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-5">
          <ScoreBox label="Self Score" value={`${totalScore.toFixed(1)}/100`} highlight />
          {['HOD', 'IQAC', 'Dean', 'Principal'].map(r => {
            const entry = reviewerEntries.find(h => h.reviewer_role === r);
            return (
              <div key={r} className="text-center bg-slate-50 rounded-xl p-4">
                <p className="text-xs text-slate-500 font-medium mb-1">{r}</p>
                {entry ? (
                  <>
                    <p className={`text-xl font-bold ${entry.action === 'Approved' ? 'text-emerald-600' : entry.action === 'Rejected' ? 'text-red-500' : 'text-blue-600'}`}>
                      {entry.action === 'Approved' ? 'Approved' : entry.action === 'Rejected' ? 'Rejected' : entry.action}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1">{new Date(entry.created_at).toLocaleDateString()}</p>
                  </>
                ) : (
                  <p className="text-sm text-slate-400">Pending</p>
                )}
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-4 bg-slate-50 rounded-xl p-4">
          <span className="text-2xl font-bold text-slate-900">Total: {totalScore.toFixed(1)}/100</span>
          <span className="text-lg text-slate-500">Normalized: {appraisal.normalized_score ? `${Number(appraisal.normalized_score).toFixed(0)}%` : '0%'}</span>
          <span className={`badge ${STATUS_COLORS[appraisal.status] || 'bg-gray-100'}`}>{appraisal.status}</span>
        </div>
      </div>

      {/* Section-wise Scores */}
      <div className="card animate-fadeInUp stagger-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center">
            <FileSignature size={20} className="text-primary-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Appraisal Sections</h3>
            <p className="text-xs text-slate-500">Section-wise self-assessed scores</p>
          </div>
        </div>
        <div className="table-container overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50">
                <th className="text-left py-3 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Section</th>
                <th className="text-right py-3 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Max Score</th>
                <th className="text-right py-3 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Staff Score</th>
                <th className="text-right py-3 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>%</th>
              </tr>
            </thead>
            <tbody>
              {SECTION_DEFS.map(s => {
                const value = parseFloat(appraisal[s.key]) || 0;
                const pct = s.max ? (value / s.max) * 100 : 0;
                return (
                  <tr key={s.key} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-700" style={{ fontSize: 'var(--text-sm)' }}>{s.label}</p>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mt-2 max-w-[220px]">
                        <div className="h-full rounded-full" style={{ width: `${Math.min(pct, 100)}%`, background: pct >= 70 ? '#10b981' : pct >= 40 ? '#f59e0b' : '#ef4444' }} />
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right text-slate-500" style={{ fontSize: 'var(--text-sm)' }}>{s.max}</td>
                    <td className="py-3 px-4 text-right font-bold text-primary-600" style={{ fontSize: 'var(--text-sm)' }}>{value.toFixed(1)}</td>
                    <td className="py-3 px-4 text-right text-slate-500" style={{ fontSize: 'var(--text-sm)' }}>{pct.toFixed(0)}%</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50/80 border-t-2 border-slate-200">
                <td className="py-3 px-4 font-bold text-slate-900">TOTAL</td>
                <td className="py-3 px-4 text-right font-semibold text-slate-600">{totalMax}</td>
                <td className="py-3 px-4 text-right font-bold text-primary-700">{totalScore.toFixed(1)}</td>
                <td className="py-3 px-4 text-right font-semibold text-slate-600">{totalMax ? ((totalScore / totalMax) * 100).toFixed(0) : 0}%</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Approval Timeline */}
      <div className="card animate-fadeInUp stagger-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
            <Clock size={20} className="text-amber-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Approval Workflow</h3>
            <p className="text-xs text-slate-500">Faculty → HOD → IQAC → Dean → Principal</p>
          </div>
        </div>
        <div className="relative">
          {STEPS.map((step, idx) => {
            const isComplete = appraisal.status === 'Approved' ? idx <= currentStepIdx : idx < currentStepIdx;
            const isCurrent = step.key === appraisal.status;
            const isRejectedHere = appraisal.status === 'Rejected' && rejectionLog &&
              STEPS.findIndex(s => s.role === rejectionLog.reviewer_role) === idx;

            return (
              <div key={step.key} className="flex items-start gap-4 pb-6 last:pb-0 relative">
                {idx < STEPS.length - 1 && (
                  <div className={`absolute left-4 top-8 w-0.5 h-full rounded-full transition-colors duration-500 ${isComplete ? 'bg-emerald-300' : 'bg-slate-200'}`} />
                )}
                <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 relative z-10 transition-all duration-300 shadow-sm
                  ${isComplete ? 'bg-gradient-to-br from-emerald-400 to-emerald-600' : isCurrent ? 'bg-gradient-to-br from-amber-400 to-amber-600' : isRejectedHere ? 'bg-gradient-to-br from-red-400 to-red-600' : 'bg-slate-200'}`}>
                  {isComplete ? <CheckCircle size={16} className="text-white" /> :
                   isCurrent ? <Clock size={16} className="text-white" /> :
                   isRejectedHere ? <XCircle size={16} className="text-white" /> :
                   <ArrowRight size={16} className="text-slate-400" />}
                </div>
                <div className="flex-1 pt-0.5 min-w-0">
                  <p className={`text-sm font-medium ${isComplete ? 'text-emerald-700' : isCurrent ? 'text-amber-700' : isRejectedHere ? 'text-red-600' : 'text-slate-400'}`}>
                    {step.label} Review
                    {isCurrent && <span className="ml-2 badge bg-amber-100 text-amber-700 text-[0.65rem]">Current</span>}
                    {isRejectedHere && <span className="ml-2 badge bg-red-100 text-red-700 text-[0.65rem]">Rejected</span>}
                    {isComplete && !isCurrent && <span className="ml-2 badge bg-emerald-100 text-emerald-700 text-[0.65rem]">Done</span>}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Remarks from reviewers */}
      {history.length > 0 && (
        <div className="card animate-fadeInUp stagger-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-cyan-50 flex items-center justify-center">
              <ScrollText size={20} className="text-cyan-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Remarks</h3>
              <p className="text-xs text-slate-500">Comments from the faculty and reviewers</p>
            </div>
          </div>
          <div className="space-y-3">
            {history.map((log) => (
              <div key={log.id} className={`flex items-start gap-3 p-4 rounded-xl transition-colors ${log.action === 'Rejected' ? 'bg-red-50 border border-red-100' : log.action === 'Approved' ? 'bg-emerald-50 border border-emerald-100' : log.action === 'Commented' ? 'bg-blue-50 border border-blue-100' : 'bg-slate-50 border border-slate-100'}`}>
                <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0
                  ${log.action === 'Approved' ? 'bg-emerald-100 text-emerald-600' : log.action === 'Rejected' ? 'bg-red-100 text-red-600' : log.action === 'Commented' ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-600'}`}>
                  {log.action === 'Approved' ? <CheckCircle size={16} /> : log.action === 'Rejected' ? <XCircle size={16} /> : <MessageSquare size={16} />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-slate-800">{log.reviewer_name || log.reviewer_role}</p>
                    <span className="badge bg-slate-100 text-slate-600">{log.reviewer_role}</span>
                    <span className={`badge ${log.action === 'Approved' ? 'bg-emerald-100 text-emerald-700' : log.action === 'Rejected' ? 'bg-red-100 text-red-700' : log.action === 'Commented' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-700'}`}>
                      {log.action}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{new Date(log.created_at).toLocaleString()}</p>
                  {log.remarks && <p className="text-sm text-slate-600 mt-2 bg-white rounded-lg px-3 py-2 border border-slate-100">{log.remarks}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Attached Documents / Proofs */}
      <div className="card animate-fadeInUp stagger-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center">
            <FileText size={20} className="text-rose-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Proofs & Documents ({documents.length})</h3>
            <p className="text-xs text-slate-500">Supporting evidence uploaded by the faculty</p>
          </div>
        </div>
        {documents.length > 0 ? (
          <div className="space-y-2">
            {documents.map((doc) => (
              <div key={doc.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 bg-primary-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <FileText size={18} className="text-primary-600" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">{doc.file_name}</p>
                    <p className="text-xs text-slate-500">
                      {sectionLabels[doc.section] || doc.section} &middot; {doc.file_type} {doc.file_size ? `(${Math.round(doc.file_size / 1024)}KB)` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0 pl-12 sm:pl-0">
                  {doc.verification_status === 'Verified' && (
                    <span className="badge bg-emerald-100 text-emerald-700 mr-1">Verified</span>
                  )}
                  {doc.verification_status === 'Rejected' && (
                    <span className="badge bg-red-100 text-red-700 mr-1">Rejected</span>
                  )}
                  {canReview && doc.verification_status !== 'Verified' && (
                    <button onClick={() => handleDocVerify(doc.id, 'Verified')} className="p-2 hover:bg-emerald-100 text-emerald-600 rounded-lg transition-colors" title="Verify Document">
                      <CheckCircle size={15} />
                    </button>
                  )}
                  {canReview && doc.verification_status !== 'Rejected' && (
                    <button onClick={() => handleDocVerify(doc.id, 'Rejected')} className="p-2 hover:bg-red-100 text-red-600 rounded-lg transition-colors" title="Reject Document">
                      <XCircle size={15} />
                    </button>
                  )}
                  <button onClick={() => previewFile(doc.id)} className="p-2 hover:bg-primary-100 text-primary-600 rounded-lg transition-colors" title="Preview">
                    <Eye size={15} />
                  </button>
                  <button onClick={() => downloadFile(doc.id, doc.file_name)} className="p-2 hover:bg-slate-200 text-slate-600 rounded-lg transition-colors" title="Download">
                    <Download size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-slate-400 text-center py-10 text-sm">No documents attached</p>
        )}
      </div>

      {/* Review Actions */}
      {isMyTurn && isReviewable && (
        <div className="card border-2 border-primary-200 animate-fadeInUp stagger-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
              <Shield size={16} className="text-primary-600" />
            </div>
            Your Review Action ({role})
          </h3>
          <div className="space-y-4">
            <textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="input-field min-h-[100px] resize-y"
              placeholder="Remarks required for rejection, optional for approval"
            />
            <div className="flex flex-wrap gap-3">
              <button onClick={() => setConfirmModal({ action: 'Approved' })} disabled={actionLoading} className="btn-success">
                <CheckCircle size={16} /> Approve
              </button>
              <button onClick={() => {
                if (!remarks.trim()) { alert('Please provide a reason for rejection (remarks are required).'); return; }
                setConfirmModal({ action: 'Rejected' });
              }} disabled={actionLoading} className="btn-danger">
                <XCircle size={16} /> Reject
              </button>
              <button
                onClick={() => { if (remarks.trim()) handleAction('Commented'); else alert('Enter remarks to add a comment'); }}
                disabled={actionLoading || !remarks.trim()}
                className="btn-secondary"
              >
                <MessageSquare size={16} /> Comment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="modal-backdrop" onClick={() => setDeleteConfirm(false)}>
          <div className="modal-content max-w-md p-6" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Delete Appraisal</h3>
            <p className="text-sm text-slate-600 mb-1">Are you sure you want to delete this appraisal for <strong>{appraisal.academic_year}</strong>?</p>
            <p className="text-sm text-red-500 font-medium mb-6">This action cannot be undone.</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setDeleteConfirm(false)} className="btn-secondary">Cancel</button>
              <button onClick={handleDelete} className="btn-danger">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Approve/Reject Confirmation Modal */}
      {confirmModal && (
        <div className="modal-backdrop" onClick={() => setConfirmModal(null)}>
          <div className="modal-content max-w-md p-6" onClick={e => e.stopPropagation()}>
            <div className={`flex items-center gap-3 mb-4 ${confirmModal.action === 'Approved' ? 'text-emerald-600' : 'text-red-600'}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${confirmModal.action === 'Approved' ? 'bg-emerald-100' : 'bg-red-100'}`}>
                {confirmModal.action === 'Approved' ? <CheckCircle size={22} /> : <AlertTriangle size={22} />}
              </div>
              <h3 className="text-lg font-bold">{confirmModal.action === 'Approved' ? 'Approve Appraisal' : 'Reject Appraisal'}</h3>
            </div>
            <div className="bg-slate-50 rounded-lg p-4 mb-4 border border-slate-100">
              <p className="font-semibold text-slate-800 text-sm">{appraisal.full_name}</p>
              <p className="text-xs text-slate-500">{appraisal.department} &middot; Score: {totalScore.toFixed(1)}/100</p>
            </div>
            {confirmModal.action === 'Approved' ? (
              <p className="text-sm text-slate-600 mb-2">
                This will move the appraisal to <strong className="text-emerald-700">{STEPS[currentStepIdx + 1]?.label || 'Approved'}</strong> for {STEPS[currentStepIdx + 1]?.role || 'final approval'}.
              </p>
            ) : (
              <p className="text-sm text-slate-600 mb-2">
                This will <span className="font-semibold text-red-600">reject</span> the appraisal. The faculty member can revise and resubmit.
              </p>
            )}
            {remarks && (
              <div className="bg-primary-50 rounded-lg p-4 mb-4 border border-primary-100">
                <p className="text-xs font-semibold text-primary-700 mb-1 uppercase tracking-wide">Your Remarks</p>
                <p className="text-sm text-primary-800">{remarks}</p>
              </div>
            )}
            <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-slate-100">
              <button onClick={() => setConfirmModal(null)} className="btn-secondary">Cancel</button>
              <button
                onClick={() => handleAction(confirmModal.action)}
                disabled={actionLoading}
                className={confirmModal.action === 'Approved' ? 'btn-success' : 'btn-danger'}
              >
                {actionLoading ? 'Processing...' : `Confirm ${confirmModal.action}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ProfileField({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-9 h-9 rounded-lg bg-slate-50 flex items-center justify-center flex-shrink-0">
        <Icon size={16} className="text-slate-500" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-slate-500 font-medium">{label}</p>
        <p className="text-sm font-medium text-slate-800 truncate">{value || '-'}</p>
      </div>
    </div>
  );
}

function ScoreBox({ label, value, highlight }) {
  return (
    <div className={`text-center rounded-xl p-4 ${highlight ? 'bg-gradient-to-br from-primary-500 to-primary-600 text-white shadow-lg shadow-primary-500/20' : 'bg-slate-50'}`}>
      <p className={`text-xs font-medium mb-1 ${highlight ? 'text-primary-100' : 'text-slate-500'}`}>{label}</p>
      <p className={`text-xl font-bold ${highlight ? 'text-white' : 'text-slate-900'}`}>{value}</p>
    </div>
  );
}
