import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { approvalAPI, appraisalAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Eye, CheckCircle, XCircle, MessageSquare, AlertTriangle, ChevronRight, Loader2 } from 'lucide-react';

const NEXT_STATUS_MAP = {
  'Under HOD Review': 'Under IQAC Review',
  'Under IQAC Review': 'Under Dean Review',
  'Under Dean Review': 'Under Principal Review',
  'Under Principal Review': 'Approved',
};

const ROLE_FOR_STATUS = {
  'Under HOD Review': 'HOD',
  'Under IQAC Review': 'IQAC',
  'Under Dean Review': 'Dean',
  'Under Principal Review': 'Principal',
};

export default function ApprovalPage() {
  const { user, role } = useAuth();
  const [pending, setPending] = useState([]);
  const [allAppraisals, setAllAppraisals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [remarks, setRemarks] = useState({});
  const [filter, setFilter] = useState('');
  const [processing, setProcessing] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [pendingRes, listRes] = await Promise.all([
        approvalAPI.getPending(),
        appraisalAPI.getList(),
      ]);
      setPending(pendingRes.data.data || []);
      setAllAppraisals(listRes.data.data || []);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (id, action) => {
    setProcessing(id);
    try {
      await approvalAPI.review(id, { action, remarks: remarks[id] || '' });
      setRemarks(prev => { const n = { ...prev }; delete n[id]; return n; });
      setConfirmModal(null);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.error || 'Action failed');
    } finally {
      setProcessing(null);
    }
  };

  const openConfirm = (item, action) => {
    if (action === 'Rejected' && !(remarks[item.id] || '').trim()) {
      alert('Please provide a reason for rejection (remarks are required).');
      return;
    }
    const next = NEXT_STATUS_MAP[item.status];
    const nextRole = ROLE_FOR_STATUS[item.status];
    setConfirmModal({
      appraisal: { ...item, _remarks: remarks[item.id] || '' },
      action,
      nextStatus: action === 'Approved' ? next : 'Rejected',
      nextRole: action === 'Approved' ? nextRole : null,
    });
  };

  const statusColors = {
    'Draft': 'bg-slate-100 text-slate-700',
    'Submitted': 'bg-blue-100 text-blue-700',
    'Under HOD Review': 'bg-amber-100 text-amber-700',
    'Under IQAC Review': 'bg-purple-100 text-purple-700',
    'Under Dean Review': 'bg-indigo-100 text-indigo-700',
    'Under Principal Review': 'bg-orange-100 text-orange-700',
    'Approved': 'bg-emerald-100 text-emerald-700',
    'Rejected': 'bg-red-100 text-red-700',
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="flex flex-col items-center gap-4 animate-fadeIn">
          <div className="relative">
            <div className="w-14 h-14 rounded-full border-4 border-slate-200"></div>
            <div className="absolute inset-0 w-14 h-14 rounded-full border-4 border-transparent border-t-primary-500 animate-spin"></div>
          </div>
          <p className="text-fluid-sm text-slate-500 font-medium">Loading approvals...</p>
        </div>
      </div>
    );
  }

  const myRoleStatus = ROLE_FOR_STATUS;

  return (
    <div className="w-full space-y-fluid-lg">
      {/* Page Header */}
      <div className="page-header animate-fadeInUp">
        <h1 className="page-title">Approval Queue</h1>
        <p className="page-subtitle">
          Reviewing as <span className="font-semibold text-primary-700">{role}</span>
        </p>
      </div>

      {/* Pending Reviews */}
      <div className="card animate-fadeInUp stagger-1">
        <h3 className="text-fluid-lg font-semibold text-slate-900 mb-fluid-md flex items-center gap-2">
          <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
            <MessageSquare size={16} className="text-primary-600" />
          </div>
          Pending Reviews ({pending.length})
        </h3>
        {pending.length > 0 ? (
          <div className="table-container overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="text-left py-3 px-4 text-fluid-xs font-semibold text-slate-500 uppercase tracking-wider">Faculty</th>
                  <th className="text-left py-3 px-4 text-fluid-xs font-semibold text-slate-500 uppercase tracking-wider hidden sm:table-cell">Department</th>
                  <th className="text-left py-3 px-4 text-fluid-xs font-semibold text-slate-500 uppercase tracking-wider hidden md:table-cell">Score</th>
                  <th className="text-left py-3 px-4 text-fluid-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="text-left py-3 px-4 text-fluid-xs font-semibold text-slate-500 uppercase tracking-wider hidden lg:table-cell">Next Step</th>
                  <th className="text-left py-3 px-4 text-fluid-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pending.map((item) => {
                  const next = NEXT_STATUS_MAP[item.status];
                  const canReview = ROLE_FOR_STATUS[item.status] === role;
                  return (
                    <tr key={item.id} className="border-t border-slate-100 hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4">
                        <p className="text-fluid-sm font-semibold text-slate-800">{item.full_name}</p>
                        <p className="text-fluid-xs text-slate-500">{item.employee_id} &middot; {item.designation || '-'}</p>
                        <p className="text-fluid-xs text-slate-400 sm:hidden">{item.department}</p>
                      </td>
                      <td className="py-3 px-4 text-fluid-sm text-slate-600 hidden sm:table-cell">{item.department}</td>
                      <td className="py-3 px-4 text-fluid-sm font-semibold text-slate-800 hidden md:table-cell">{item.total_score ? `${Number(item.total_score).toFixed(1)}/100` : 'N/A'}</td>
                      <td className="py-3 px-4"><span className={`badge ${statusColors[item.status]}`}>{item.status}</span></td>
                      <td className="py-3 px-4 hidden lg:table-cell">
                        {next && (
                          <span className="flex items-center gap-1 text-fluid-xs text-slate-500">
                            <ChevronRight size={12} className="text-primary-400" /> {next}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1.5 items-center">
                          <Link to={`/appraisal/${item.id}`} className="p-2 hover:bg-slate-100 rounded-fluid-md text-slate-600 transition-colors" title="View Details">
                            <Eye size={16} />
                          </Link>
                          {canReview ? (
                            <>
                              <input
                                value={remarks[item.id] || ''}
                                onChange={(e) => setRemarks(prev => ({ ...prev, [item.id]: e.target.value }))}
                                className="input-field w-full sm:w-32 text-fluid-xs py-1.5"
                                placeholder="Remarks"
                              />
                              <button
                                onClick={() => openConfirm(item, 'Approved')}
                                disabled={processing === item.id}
                                className="p-2 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-fluid-md disabled:opacity-50 transition-colors"
                                title="Approve"
                              >
                                {processing === item.id ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle size={16} />}
                              </button>
                              <button
                                onClick={() => openConfirm(item, 'Rejected')}
                                disabled={processing === item.id}
                                className="p-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-fluid-md disabled:opacity-50 transition-colors"
                                title="Reject"
                              >
                                <XCircle size={16} />
                              </button>
                              <button
                                onClick={() => { if (remarks[item.id]?.trim()) handleAction(item.id, 'Commented'); else alert('Enter remarks to comment'); }}
                                disabled={processing === item.id || !remarks[item.id]?.trim()}
                                className="p-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-fluid-md disabled:opacity-50 transition-colors"
                                title="Add Comment"
                              >
                                <MessageSquare size={16} />
                              </button>
                            </>
                          ) : (
                            <span className="text-fluid-xs text-slate-400 italic">Awaiting {ROLE_FOR_STATUS[item.status]}</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-fluid-xl">
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <CheckCircle size={28} className="text-emerald-500" />
            </div>
            <p className="text-slate-500 text-fluid-sm font-medium">No pending reviews - all caught up!</p>
          </div>
        )}
      </div>

      {/* All Appraisals */}
      <div className="card animate-fadeInUp stagger-2">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-fluid-sm mb-fluid-md">
          <h3 className="text-fluid-lg font-semibold text-slate-900">All Appraisals</h3>
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="input-field w-full sm:w-auto sm:min-w-[180px]">
            <option value="">All Status</option>
            {Object.keys(statusColors).map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {allAppraisals.length > 0 ? (
          <div className="table-container overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="text-left py-3 px-4 text-fluid-xs font-semibold text-slate-500 uppercase tracking-wider">Faculty</th>
                  <th className="text-left py-3 px-4 text-fluid-xs font-semibold text-slate-500 uppercase tracking-wider hidden sm:table-cell">Year</th>
                  <th className="text-left py-3 px-4 text-fluid-xs font-semibold text-slate-500 uppercase tracking-wider hidden md:table-cell">Score</th>
                  <th className="text-left py-3 px-4 text-fluid-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="text-left py-3 px-4 text-fluid-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {allAppraisals.filter(a => !filter || a.status === filter).map((item) => (
                  <tr key={item.id} className="border-t border-slate-100 hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4">
                      <p className="text-fluid-sm font-semibold text-slate-800">{item.full_name}</p>
                      <p className="text-fluid-xs text-slate-500">{item.department} &middot; {item.designation || '-'}</p>
                      <p className="text-fluid-xs text-slate-400 sm:hidden">{item.academic_year}</p>
                    </td>
                    <td className="py-3 px-4 text-fluid-sm text-slate-600 hidden sm:table-cell">{item.academic_year}</td>
                    <td className="py-3 px-4 text-fluid-sm font-semibold text-slate-800 hidden md:table-cell">{item.total_score ? `${Number(item.total_score).toFixed(1)}/100` : 'N/A'}</td>
                    <td className="py-3 px-4"><span className={`badge ${statusColors[item.status]}`}>{item.status}</span></td>
                    <td className="py-3 px-4"><Link to={`/appraisal/${item.id}`} className="btn-secondary text-fluid-xs py-1.5 px-3">View</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-slate-400 text-center py-fluid-xl text-fluid-sm">No appraisals found</p>
        )}
      </div>

      {/* Confirmation Modal */}
      {confirmModal && (
        <div className="modal-backdrop" onClick={() => setConfirmModal(null)}>
          <div className="modal-content max-w-md p-fluid-lg" onClick={e => e.stopPropagation()}>
            <div className={`flex items-center gap-fluid-sm mb-fluid-md ${confirmModal.action === 'Approved' ? 'text-emerald-600' : 'text-red-600'}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${confirmModal.action === 'Approved' ? 'bg-emerald-100' : 'bg-red-100'}`}>
                {confirmModal.action === 'Approved' ? <CheckCircle size={22} /> : <AlertTriangle size={22} />}
              </div>
              <h3 className="text-fluid-lg font-bold">{confirmModal.action === 'Approved' ? 'Approve Appraisal' : 'Reject Appraisal'}</h3>
            </div>
            <div className="bg-slate-50 rounded-fluid-lg p-fluid-md mb-fluid-md border border-slate-100">
              <p className="font-semibold text-slate-800 text-fluid-sm">{confirmModal.appraisal.full_name}</p>
              <p className="text-fluid-xs text-slate-500">{confirmModal.appraisal.department} &middot; Score: {confirmModal.appraisal.total_score || 'N/A'}</p>
            </div>
            {confirmModal.action === 'Approved' ? (
              <p className="text-fluid-sm text-slate-600 mb-2">
                This will move the appraisal to <span className="font-semibold text-emerald-700">{confirmModal.nextStatus}</span> for <span className="font-semibold text-primary-700">{confirmModal.nextRole}</span> review.
              </p>
            ) : (
              <p className="text-fluid-sm text-slate-600 mb-2">
                This will <span className="font-semibold text-red-600">reject</span> the appraisal. The faculty member can revise and resubmit.
              </p>
            )}
            {confirmModal.appraisal._remarks && (
              <div className="bg-primary-50 rounded-fluid-lg p-fluid-md mb-fluid-md border border-primary-100">
                <p className="text-fluid-xs font-semibold text-primary-700 mb-1 uppercase tracking-wide">Your Remarks</p>
                <p className="text-fluid-sm text-primary-800">{confirmModal.appraisal._remarks}</p>
              </div>
            )}
            <div className="flex justify-end gap-fluid-sm mt-fluid-lg pt-fluid-md border-t border-slate-100">
              <button onClick={() => setConfirmModal(null)} className="btn-secondary">Cancel</button>
              <button
                onClick={() => handleAction(confirmModal.appraisal.id, confirmModal.action)}
                disabled={processing === confirmModal.appraisal.id}
                className={confirmModal.action === 'Approved' ? 'btn-success' : 'btn-danger'}
              >
                {processing === confirmModal.appraisal.id ? 'Processing...' : `Confirm ${confirmModal.action}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
