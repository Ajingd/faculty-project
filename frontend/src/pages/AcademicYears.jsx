import { useState, useEffect, useCallback } from 'react';
import { staffAPI } from '../services/api';
import { Plus, Trash2, CheckCircle, XCircle, Calendar } from 'lucide-react';

export default function AcademicYears() {
  const [years, setYears] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ year_name: '', start_date: '', end_date: '' });
  const [creating, setCreating] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [activating, setActivating] = useState(null);

  const loadYears = useCallback(async () => {
    try {
      const res = await staffAPI.getAcademicYears();
      setYears(res.data.data || []);
    } catch (e) {
      console.error('Failed to load academic years:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadYears(); }, [loadYears]);

  const createYear = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await staffAPI.createAcademicYear({ ...form, is_active: 0 });
      if (res.data.status === 201) {
        setForm({ year_name: '', start_date: '', end_date: '' });
        setShowForm(false);
        loadYears();
      } else {
        alert(res.data.error || 'Failed to create academic year');
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to create academic year');
    } finally {
      setCreating(false);
    }
  };

  const activateYear = async (id) => {
    setActivating(id);
    try {
      const res = await staffAPI.activateAcademicYear(id);
      if (res.data.status === 200) {
        loadYears();
      } else {
        alert(res.data.error || 'Failed to activate');
      }
    } catch (err) {
      alert('Failed to activate academic year');
    } finally {
      setActivating(null);
    }
  };

  const deleteYear = async (id) => {
    try {
      const res = await staffAPI.deleteAcademicYear(id);
      if (res.data.status === 200) {
        setDeleteConfirm(null);
        loadYears();
      } else {
        alert(res.data.error || 'Failed to delete');
      }
    } catch (err) {
      alert('Failed to delete academic year');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }

  return (
    <div className="space-y-fluid-lg">
      <div className="page-header">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-fluid-md">
          <div className="animate-fadeInUp">
            <h1 className="page-title">Academic Years</h1>
            <p className="page-subtitle">Manage academic year periods for appraisals</p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="btn-primary animate-fadeInUp stagger-1"
          >
            <Plus size={18} />
            New Academic Year
          </button>
        </div>
      </div>

      {showForm && (
        <div className="card animate-fadeInUp stagger-2">
          <h3 className="text-sm font-semibold text-slate-800 mb-4">Create Academic Year</h3>
          <form onSubmit={createYear}>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Year Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 2026-2027"
                  value={form.year_name}
                  onChange={e => setForm(f => ({ ...f, year_name: e.target.value }))}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Start Date *</label>
                <input
                  type="date"
                  required
                  value={form.start_date}
                  onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">End Date *</label>
                <input
                  type="date"
                  required
                  value={form.end_date}
                  onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))}
                  className="input-field"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="btn-primary"
              >
                {creating ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                    Creating...
                  </>
                ) : 'Create'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="table-container animate-fadeInUp stagger-3">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100 text-left text-slate-500">
                <th className="py-3 px-4 text-xs font-medium uppercase tracking-wider">Year</th>
                <th className="py-3 px-4 text-xs font-medium uppercase tracking-wider hidden sm:table-cell">Start Date</th>
                <th className="py-3 px-4 text-xs font-medium uppercase tracking-wider hidden sm:table-cell">End Date</th>
                <th className="py-3 px-4 text-xs font-medium uppercase tracking-wider">Status</th>
                <th className="py-3 px-4 text-xs font-medium uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {years.map((y, idx) => (
                <tr key={y.id} className={`border-b border-slate-50 last:border-b-0 hover:bg-slate-50/50 transition-colors animate-fadeInUp stagger-${Math.min(idx + 1, 6)}`}>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-primary-50 rounded-lg">
                        <Calendar size={14} className="text-primary-500" />
                      </div>
                      <div>
                        <span className="font-medium text-slate-800">{y.year_name}</span>
                        <p className="text-xs text-slate-400 sm:hidden mt-0.5">{y.start_date} - {y.end_date}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-sm text-slate-600 hidden sm:table-cell">{y.start_date}</td>
                  <td className="py-3 px-4 text-sm text-slate-600 hidden sm:table-cell">{y.end_date}</td>
                  <td className="py-3 px-4">
                    {y.is_active ? (
                      <span className="badge bg-green-100 text-green-700">
                        <CheckCircle size={12} /> Active
                      </span>
                    ) : (
                      <span className="badge bg-slate-100 text-slate-500">
                        <XCircle size={12} /> Inactive
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {!y.is_active && (
                        <button
                          onClick={() => activateYear(y.id)}
                          disabled={activating === y.id}
                          className="px-2.5 py-1 text-xs font-medium text-primary-600 hover:bg-primary-50 rounded-lg transition-colors disabled:opacity-50"
                        >
                          {activating === y.id ? 'Activating...' : 'Set Active'}
                        </button>
                      )}
                      <button
                        onClick={() => setDeleteConfirm(y)}
                        className="px-2.5 py-1 text-xs font-medium text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {years.length === 0 && (
          <div className="text-center py-16">
            <Calendar size={48} className="mx-auto text-slate-300 mb-3" />
            <p className="text-slate-400 text-sm">No academic years configured</p>
          </div>
        )}
      </div>

      {deleteConfirm && (
        <div className="modal-backdrop" onClick={() => setDeleteConfirm(null)}>
          <div className="modal-content max-w-md animate-scaleIn" onClick={(e) => e.stopPropagation()}>
            <div className="p-fluid-lg">
              <h3 className="text-lg font-semibold text-slate-900 mb-2">Delete Academic Year</h3>
              <p className="text-sm text-slate-600">
                Are you sure you want to delete <strong>{deleteConfirm.year_name}</strong>?
              </p>
              <p className="text-sm text-red-500 mt-2">
                This action cannot be undone. Associated appraisals will also be deleted.
              </p>
            </div>
            <div className="flex gap-3 px-fluid-lg pb-fluid-lg">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteYear(deleteConfirm.id)}
                className="btn-danger flex-1"
              >
                <Trash2 size={16} /> Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
