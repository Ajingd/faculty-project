import { useState, useEffect, useCallback } from 'react';
import { auditAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Trash2, Search, Filter, ChevronLeft, ChevronRight, X, UserX, Info, Calendar } from 'lucide-react';

const ACTION_COLORS = {
  login: 'bg-blue-100 text-blue-700',
  register: 'bg-indigo-100 text-indigo-700',
  create: 'bg-green-100 text-green-700',
  update: 'bg-yellow-100 text-yellow-700',
  delete: 'bg-red-100 text-red-700',
  submit: 'bg-purple-100 text-purple-700',
  upload: 'bg-cyan-100 text-cyan-700',
  approve: 'bg-emerald-100 text-emerald-700',
  reject: 'bg-rose-100 text-rose-700',
};

function ConfirmModal({ title, message, onConfirm, onCancel, loading, danger }) {
  return (
    <div className="modal-backdrop">
      <div className="modal-content max-w-sm animate-scaleIn" onClick={(e) => e.stopPropagation()}>
        <div className="p-fluid-lg">
          <h3 className="text-lg font-semibold text-slate-900 mb-2">{title}</h3>
          <p className="text-sm text-slate-600">{message}</p>
        </div>
        <div className="flex gap-3 px-fluid-lg pb-fluid-lg">
          <button onClick={onCancel} className="btn-secondary flex-1">Cancel</button>
          <button onClick={onConfirm} disabled={loading}
            className={`flex-1 btn ${danger ? 'btn-danger' : 'btn-primary'}`}>
            {loading ? <><div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" /> Deleting...</> : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

function LogDetailModal({ log, onClose }) {
  if (!log) return null;
  let details = log.details;
  if (typeof details === 'string') {
    try { details = JSON.parse(details); } catch { /* keep as string */ }
  }
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content max-w-md animate-scaleIn" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-fluid-lg py-fluid-md border-b border-slate-100">
          <h3 className="text-lg font-semibold text-slate-900">Log Details</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors"><X size={20} /></button>
        </div>
        <div className="p-fluid-lg space-y-3 text-sm">
          <div className="flex justify-between"><span className="text-slate-500">Log ID</span><span className="font-medium text-slate-800">#{log.id}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">User</span><span className="font-medium text-slate-800">{log.user_name || 'System'} ({log.employee_id || '-'})</span></div>
          <div className="flex justify-between items-center"><span className="text-slate-500">Action</span><span className={`badge ${ACTION_COLORS[log.action] || 'bg-slate-100 text-slate-600'}`}>{log.action}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Entity</span><span className="font-medium text-slate-800 capitalize">{log.entity?.replace('_', ' ') || '-'}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Entity ID</span><span className="font-medium text-slate-800">{log.entity_id || '-'}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">IP Address</span><span className="font-medium text-slate-800">{log.ip_address || '-'}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">User Agent</span><span className="font-medium text-slate-800 truncate max-w-[200px]" title={log.user_agent}>{log.user_agent || '-'}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Date</span><span className="font-medium text-slate-800">{new Date(log.created_at).toLocaleString()}</span></div>
          {details && (
            <div>
              <span className="text-slate-500 block mb-1">Details</span>
              <pre className="bg-slate-50 rounded-xl p-3 text-xs text-slate-700 overflow-x-auto whitespace-pre-wrap break-all border border-slate-100">{typeof details === 'string' ? details : JSON.stringify(details, null, 2)}</pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AuditLogs() {
  const { role } = useAuth();
  const isAdmin = role === 'Admin';
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState('');
  const [filterAction, setFilterAction] = useState('');
  const [filterEntity, setFilterEntity] = useState('');
  const [deleteId, setDeleteId] = useState(null);
  const [deleteUserId, setDeleteUserId] = useState(null);
  const [deleteUserName, setDeleteUserName] = useState('');
  const [clearAll, setClearAll] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [message, setMessage] = useState('');
  const [detailLog, setDetailLog] = useState(null);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [deleteDateRange, setDeleteDateRange] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit, offset: (page - 1) * limit };
      if (search) params.search = search;
      if (filterAction) params.action = filterAction;
      if (filterEntity) params.entity = filterEntity;
      const res = await auditAPI.getAll(params);
      setLogs(res.data.data || []);
      setTotal(res.data.total || 0);
    } catch {
      setMessage({ type: 'error', text: 'Failed to load audit logs. Please try again.' });
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, filterAction, filterEntity]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(''), 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    setDeletingId(deleteId);
    try {
      await auditAPI.delete(deleteId);
      setMessage({ type: 'success', text: 'Audit log deleted successfully.' });
      setDeleteId(null);
      fetchLogs();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Failed to delete audit log. Please try again.' });
    } finally {
      setDeleting(false);
      setDeletingId(null);
    }
  };

  const handleDeleteByUser = async () => {
    if (!deleteUserId) return;
    setDeleting(true);
    try {
      const res = await auditAPI.deleteByUser(deleteUserId);
      setMessage({ type: 'success', text: res.data.message || 'User logs deleted successfully.' });
      setDeleteUserId(null);
      setDeleteUserName('');
      fetchLogs();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Failed to delete user logs. Please try again.' });
    } finally {
      setDeleting(false);
    }
  };

  const handleClearAll = async () => {
    setDeleting(true);
    try {
      await auditAPI.clear();
      setMessage({ type: 'success', text: 'All audit logs cleared successfully.' });
      setClearAll(false);
      setPage(1);
      fetchLogs();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Failed to clear logs. Please try again.' });
    } finally {
      setDeleting(false);
    }
  };

  const handleDeleteByDateRange = async () => {
    if (!dateFrom || !dateTo) {
      setMessage({ type: 'error', text: 'Please select both start and end dates.' });
      return;
    }
    setDeleting(true);
    try {
      const res = await auditAPI.deleteByDateRange(dateFrom, dateTo);
      setMessage({ type: 'success', text: res.data.message || 'Logs deleted by date range.' });
      setDeleteDateRange(false);
      setPage(1);
      fetchLogs();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Failed to delete logs by date range. Please try again.' });
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    setDeleting(true);
    try {
      await auditAPI.bulkDelete(selectedIds);
      setMessage({ type: 'success', text: `Deleted ${selectedIds.length} selected logs successfully.` });
      setSelectedIds([]);
      setBulkDeleteConfirm(false);
      fetchLogs();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Failed to delete selected logs. Please try again.' });
    } finally {
      setDeleting(false);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === logs.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(logs.map(l => l.id));
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const totalPages = Math.ceil(total / limit);

  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;
    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      let start = Math.max(1, page - 2);
      let end = Math.min(totalPages, start + maxVisible - 1);
      if (end - start < maxVisible - 1) start = Math.max(1, end - maxVisible + 1);
      for (let i = start; i <= end; i++) pages.push(i);
    }
    return pages;
  };

  return (
    <div className="space-y-fluid-lg">
      <div className="page-header">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-fluid-md">
          <div className="animate-fadeInUp">
            <h1 className="page-title">Audit Logs</h1>
            <p className="page-subtitle">{total} total entries &middot; Page {page} of {totalPages || 1}</p>
          </div>
          {isAdmin && (
            <div className="flex items-center gap-fluid-sm animate-fadeInUp stagger-1">
              <button onClick={() => setDeleteDateRange(true)} className="btn bg-orange-500 text-white hover:bg-orange-600 shadow-sm hover:shadow-md transition-all">
                <Calendar size={16} /> <span className="hidden sm:inline">Date Range</span>
              </button>
              <button onClick={() => setClearAll(true)} className="btn-danger">
                <Trash2 size={16} /> <span className="hidden sm:inline">Clear All</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {message && (
        <div className={`p-3 rounded-xl flex items-center justify-between text-sm font-medium animate-fadeInDown ${message.type === 'error' ? 'bg-red-50 text-red-700 border border-red-100' : 'bg-green-50 text-green-700 border border-green-100'}`}>
          <span>{message.text}</span>
          <button onClick={() => setMessage('')} className="p-1 hover:bg-black/5 rounded-lg transition-colors"><X size={14} /></button>
        </div>
      )}

      {isAdmin && selectedIds.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 flex items-center justify-between animate-fadeInDown">
          <span className="text-sm font-medium text-orange-700">{selectedIds.length} log(s) selected</span>
          <button onClick={() => setBulkDeleteConfirm(true)} className="btn-danger text-xs">
            <Trash2 size={14} /> Delete Selected
          </button>
        </div>
      )}

      <div className="card animate-fadeInUp stagger-2">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="text" placeholder="Search by name, employee ID, action..." value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-10" />
          </div>
          <select value={filterAction} onChange={(e) => { setFilterAction(e.target.value); setPage(1); }} className="input-field sm:w-auto">
            <option value="">All Actions</option>
            {['login', 'register', 'create', 'update', 'delete', 'submit', 'upload'].map(a => (
              <option key={a} value={a}>{a.charAt(0).toUpperCase() + a.slice(1)}</option>
            ))}
          </select>
          <select value={filterEntity} onChange={(e) => { setFilterEntity(e.target.value); setPage(1); }} className="input-field sm:w-auto">
            <option value="">All Entities</option>
            {['staff', 'appraisal', 'document', 'gallery', 'academic_year'].map(e => (
              <option key={e} value={e}>{e.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>
            ))}
          </select>
          <button type="submit" className="btn-primary">
            <Filter size={16} /> Filter
          </button>
        </form>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600" />
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-12 text-slate-400">No audit logs found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-slate-500">
                  {isAdmin && (
                    <th className="pb-3 font-medium w-10">
                      <input type="checkbox" checked={selectedIds.length === logs.length && logs.length > 0} onChange={toggleSelectAll}
                        className="rounded border-slate-300 text-primary-600 focus:ring-primary-500" />
                    </th>
                  )}
                  <th className="pb-3 font-medium">User</th>
                  <th className="pb-3 font-medium">Action</th>
                  <th className="pb-3 font-medium hidden sm:table-cell">Entity</th>
                  <th className="pb-3 font-medium hidden xl:table-cell">IP Address</th>
                  <th className="pb-3 font-medium hidden xl:table-cell">User Agent</th>
                  <th className="pb-3 font-medium">Date</th>
                  <th className="pb-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log, idx) => (
                  <tr key={log.id} className={`border-b border-slate-50 hover:bg-slate-50/50 transition-colors animate-fadeInUp stagger-${Math.min(idx % 6 + 1, 6)} ${selectedIds.includes(log.id) ? 'bg-primary-50/50' : ''}`}>
                    {isAdmin && (
                      <td className="py-3">
                        <input type="checkbox" checked={selectedIds.includes(log.id)} onChange={() => toggleSelect(log.id)}
                          className="rounded border-slate-300 text-primary-600 focus:ring-primary-500" />
                      </td>
                    )}
                    <td className="py-3">
                      <div className="font-medium text-slate-800">{log.user_name || 'System'}</div>
                      <div className="text-xs text-slate-400">{log.employee_id || ''}</div>
                    </td>
                    <td className="py-3">
                      <span className={`badge ${ACTION_COLORS[log.action] || 'bg-slate-100 text-slate-600'}`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 text-slate-600 capitalize hidden sm:table-cell">{log.entity?.replace('_', ' ') || '-'}</td>
                    <td className="py-3 text-slate-500 text-xs hidden xl:table-cell">{log.ip_address || '-'}</td>
                    <td className="py-3 text-slate-500 text-xs hidden xl:table-cell truncate max-w-[180px]" title={log.user_agent}>{log.user_agent || '-'}</td>
                    <td className="py-3 text-slate-500 text-xs">{new Date(log.created_at).toLocaleString()}</td>
                    <td className="py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => setDetailLog(log)} className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition-colors" title="View details">
                          <Info size={14} /> <span className="hidden sm:inline">View</span>
                        </button>
                        {isAdmin && log.user_id && (
                          <button onClick={() => { setDeleteUserId(log.user_id); setDeleteUserName(log.user_name || 'this user'); }}
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded-lg hover:bg-orange-50 text-orange-500 hover:text-orange-700 transition-colors" title={`Delete all logs for ${log.user_name}`}>
                            <UserX size={14} /> <span className="hidden sm:inline">User</span>
                          </button>
                        )}
                        {isAdmin && (
                          <button onClick={() => setDeleteId(log.id)} disabled={deletingId === log.id}
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded-lg hover:bg-red-50 text-red-500 hover:text-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed" title="Delete this log">
                            {deletingId === log.id ? (
                              <><div className="animate-spin rounded-full h-3 w-3 border-2 border-red-500 border-t-transparent" /> <span className="hidden sm:inline">...</span></>
                            ) : (
                              <><Trash2 size={14} /> <span className="hidden sm:inline">Delete</span></>
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between mt-4 pt-4 border-t border-slate-100 gap-3">
            <p className="text-sm text-slate-500">Showing {((page - 1) * limit) + 1}-{Math.min(page * limit, total)} of {total}</p>
            <div className="flex items-center gap-1">
              <button onClick={() => setPage(1)} disabled={page === 1}
                className="px-2 py-1.5 text-xs rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">First</button>
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                className="p-1.5 rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"><ChevronLeft size={16} /></button>
              {getPageNumbers().map(num => (
                <button key={num} onClick={() => setPage(num)}
                  className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-all ${num === page ? 'bg-primary-600 text-white shadow-sm' : 'hover:bg-slate-100 text-slate-600'}`}>
                  {num}
                </button>
              ))}
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                className="p-1.5 rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"><ChevronRight size={16} /></button>
              <button onClick={() => setPage(totalPages)} disabled={page === totalPages}
                className="px-2 py-1.5 text-xs rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">Last</button>
            </div>
          </div>
        )}
      </div>

      {detailLog && <LogDetailModal log={detailLog} onClose={() => setDetailLog(null)} />}

      {deleteId && (
        <ConfirmModal
          title="Delete Audit Log?"
          message="Are you sure you want to permanently delete this audit log? This action cannot be undone."
          onConfirm={handleDelete} onCancel={() => setDeleteId(null)} loading={deleting} danger
        />
      )}
      {deleteUserId && (
        <ConfirmModal title={`Delete All Logs for ${deleteUserName}`} message={`This will permanently delete ALL audit log entries for ${deleteUserName}. This action cannot be undone.`}
          onConfirm={handleDeleteByUser} onCancel={() => { setDeleteUserId(null); setDeleteUserName(''); }} loading={deleting} danger />
      )}
      {clearAll && (
        <ConfirmModal title="Clear All Audit Logs?" message="Are you sure you want to permanently delete ALL audit log entries? This action cannot be undone."
          onConfirm={handleClearAll} onCancel={() => setClearAll(false)} loading={deleting} danger />
      )}
      {deleteDateRange && (
        <div className="modal-backdrop" onClick={() => { setDeleteDateRange(false); setDateFrom(''); setDateTo(''); }}>
          <div className="modal-content max-w-sm animate-scaleIn" onClick={(e) => e.stopPropagation()}>
            <div className="p-fluid-lg">
              <h3 className="text-lg font-semibold text-slate-900 mb-2">Delete Logs by Date Range</h3>
              <p className="text-sm text-slate-600 mb-4">Select a date range to permanently delete all audit logs within that period.</p>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">From</label>
                  <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)}
                    className="input-field" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">To</label>
                  <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)}
                    className="input-field" />
                </div>
              </div>
            </div>
            <div className="flex gap-3 px-fluid-lg pb-fluid-lg">
              <button onClick={() => { setDeleteDateRange(false); setDateFrom(''); setDateTo(''); }}
                className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleDeleteByDateRange} disabled={deleting || !dateFrom || !dateTo}
                className="btn-danger flex-1 disabled:opacity-50">
                {deleting ? <><div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" /> Deleting...</> : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
      {bulkDeleteConfirm && (
        <ConfirmModal title={`Delete ${selectedIds.length} Selected Logs`}
          message={`Are you sure you want to permanently delete ${selectedIds.length} selected audit log entries? This action cannot be undone.`}
          onConfirm={handleBulkDelete} onCancel={() => setBulkDeleteConfirm(false)} loading={deleting} danger />
      )}
    </div>
  );
}
