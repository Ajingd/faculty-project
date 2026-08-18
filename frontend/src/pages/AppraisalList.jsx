import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { appraisalAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Plus, Eye, Edit, Trash2, FileText } from 'lucide-react';

export default function AppraisalList() {
  const { user, role } = useAuth();
  const [appraisals, setAppraisals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    fetchAppraisals();
  }, [filter]);

  const fetchAppraisals = async () => {
    setLoading(true);
    try {
      const res = await appraisalAPI.getList(filter ? { status: filter } : {});
      setAppraisals(res.data.data || []);
    } catch (error) {
      console.error('Failed to fetch appraisals:', error);
    } finally {
      setLoading(false);
    }
  };

  const statusColors = {
    'Draft': 'bg-slate-100 text-slate-700',
    'Submitted': 'bg-blue-50 text-blue-600 border border-blue-100',
    'Under HOD Review': 'bg-amber-50 text-amber-600 border border-amber-100',
    'Under IQAC Review': 'bg-purple-50 text-purple-600 border border-purple-100',
    'Under Dean Review': 'bg-indigo-50 text-indigo-600 border border-indigo-100',
    'Under Principal Review': 'bg-orange-50 text-orange-600 border border-orange-100',
    'Approved': 'bg-emerald-50 text-emerald-600 border border-emerald-100',
    'Rejected': 'bg-red-50 text-red-600 border border-red-100',
  };

  const isFaculty = role === 'Faculty';
  const listTitle = isFaculty ? 'My Appraisals' : 'All Appraisals';
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const handleDelete = async (id) => {
    try {
      await appraisalAPI.deleteAppraisal(id);
      setDeleteConfirm(null);
      fetchAppraisals();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to delete appraisal');
    }
  };

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto' }} className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fadeInUp">
        <div className="page-header">
          <h1 className="page-title">{listTitle}</h1>
          <p className="page-subtitle">Manage and track your faculty appraisal submissions</p>
        </div>
        {isFaculty && (
          <Link to="/appraisal/new" className="btn-primary flex-shrink-0">
            <Plus size={18} /> New Appraisal
          </Link>
        )}
      </div>

      {/* Filter Bar */}
      <div className="card animate-fadeInUp stagger-1 py-3">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-slate-500 font-medium" style={{ fontSize: 'var(--text-sm)' }}>Filter by status:</span>
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="input-field" style={{ width: 'auto', minWidth: '180px' }}>
            <option value="">All Status</option>
            <option value="Draft">Draft</option>
            <option value="Submitted">Submitted</option>
            <option value="Under HOD Review">Under HOD Review</option>
            <option value="Under IQAC Review">Under IQAC Review</option>
            <option value="Under Dean Review">Under Dean Review</option>
            <option value="Under Principal Review">Under Principal Review</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
          {filter && (
            <button onClick={() => setFilter('')} className="text-xs text-primary-600 hover:text-primary-800 font-medium transition-colors">
              Clear filter
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center" style={{ minHeight: '40vh' }}>
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-200 border-t-primary-600"></div>
        </div>
      ) : appraisals.length > 0 ? (
        <div className="table-container overflow-x-auto animate-fadeInUp stagger-2">
          <table className="w-full" style={{ minWidth: '700px' }}>
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50">
                {!isFaculty && <th className="text-left py-3.5 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Faculty</th>}
                <th className="text-left py-3.5 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Designation</th>
                <th className="text-left py-3.5 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Academic Year</th>
                <th className="text-left py-3.5 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Score</th>
                <th className="text-left py-3.5 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Normalized</th>
                <th className="text-left py-3.5 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Status</th>
                <th className="text-left py-3.5 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Submitted</th>
                <th className="text-left py-3.5 px-4 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {appraisals.map((item) => (
                <tr key={item.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                  {!isFaculty && (
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-800" style={{ fontSize: 'var(--text-sm)' }}>{item.full_name}</p>
                      <p className="text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>{item.employee_id}</p>
                    </td>
                  )}
                  <td className="py-3.5 px-4 text-slate-600" style={{ fontSize: 'var(--text-sm)' }}>{item.designation || '-'}</td>
                  <td className="py-3.5 px-4 font-medium text-slate-700" style={{ fontSize: 'var(--text-sm)' }}>{item.academic_year}</td>
                  <td className="py-3.5 px-4">
                    <span className="font-bold text-primary-700" style={{ fontSize: 'var(--text-sm)' }}>{item.total_score ? `${Number(item.total_score).toFixed(1)}/100` : 'N/A'}</span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>{item.normalized_score ? `${Number(item.normalized_score).toFixed(0)}%` : '-'}</td>
                  <td className="py-3.5 px-4">
                    <span className={`badge ${statusColors[item.status]}`}>{item.status}</span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>{item.submitted_at ? new Date(item.submitted_at).toLocaleDateString() : '-'}</td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-1">
                      <Link to={`/appraisal/${item.id}`} className="p-2 text-slate-500 hover:text-primary-600 hover:bg-primary-50 rounded-xl transition-all" title="View">
                        <Eye size={16} />
                      </Link>
                      {item.status === 'Draft' && isFaculty && (
                        <Link to={`/appraisal/edit/${item.id}`} className="p-2 text-slate-500 hover:text-primary-600 hover:bg-primary-50 rounded-xl transition-all" title="Edit">
                          <Edit size={16} />
                        </Link>
                      )}
                      {item.status === 'Rejected' && isFaculty && (
                        <Link to={`/appraisal/edit/${item.id}`} className="p-2 text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded-xl transition-all" title="Revise & Resubmit">
                          <Edit size={16} />
                        </Link>
                      )}
                      {(item.status === 'Draft' || item.status === 'Rejected') && isFaculty && (
                        <button onClick={() => setDeleteConfirm(item)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all" title="Delete appraisal">
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card text-center animate-fadeInUp" style={{ padding: 'var(--space-2xl)' }}>
          <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
            <FileText size={28} className="text-slate-300" />
          </div>
          <h3 className="font-bold text-slate-700 mb-1" style={{ fontSize: 'var(--text-lg)' }}>No appraisals found</h3>
          <p className="text-slate-400 mb-5" style={{ fontSize: 'var(--text-sm)' }}>
            {filter ? 'Try changing the filter to see more results.' : 'Get started by creating your first appraisal.'}
          </p>
          {isFaculty && (
            <Link to="/appraisal/new" className="btn-primary inline-flex">
              <Plus size={16} /> Create your first appraisal
            </Link>
          )}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="modal-backdrop" onClick={() => setDeleteConfirm(null)}>
          <div className="modal-content max-w-md p-0" onClick={(e) => e.stopPropagation()}>
            <div className="p-6">
              <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-4">
                <Trash2 size={24} className="text-red-500" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 text-center mb-2">Delete Appraisal</h3>
              <p className="text-slate-600 text-center" style={{ fontSize: 'var(--text-sm)' }}>
                Are you sure you want to delete this appraisal for <strong className="text-slate-800">{deleteConfirm.academic_year}</strong>?
              </p>
              <p className="text-red-500 text-center mt-2" style={{ fontSize: 'var(--text-xs)' }}>This action cannot be undone.</p>
            </div>
            <div className="flex gap-3 px-6 pb-6">
              <button onClick={() => setDeleteConfirm(null)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={() => handleDelete(deleteConfirm.id)} className="btn-danger flex-1">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
