import { useState, useEffect, useCallback } from 'react';
import { documentAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { FileText, Download, Eye, Check, X, Trash2, Filter } from 'lucide-react';

const sectionLabels = {
  'section_a.departmental': 'A. Dept. Activities',
  'section_a.institutional': 'A. Inst. Activities',
  'section_a.conference_fdp': 'A. Conference/FDP',
  'section_b.qualifications': 'B. Qualifications',
  'section_b.fdp_courses': 'B. FDP Courses',
  'section_c.subjects': 'C. Subjects',
  'section_d.papers': 'D. Papers',
  'section_d.patents': 'D. Patents',
  'section_e.projects': 'E. Projects',
  'section_f.mentoring': 'F. Mentoring',
  'section_f.certifications': 'F. Certifications',
  'section_g.activities': 'G. Activities',
};

const statusColors = {
  'Pending': 'bg-yellow-100 text-yellow-700',
  'Verified': 'bg-green-100 text-green-700',
  'Rejected': 'bg-red-100 text-red-700',
};

export default function Documents() {
  const { role } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [previewUrl, setPreviewUrl] = useState(null);
  const [previewName, setPreviewName] = useState('');
  const [verifying, setVerifying] = useState(null);
  const limit = 20;

  const isReviewer = ['HOD', 'IQAC', 'Dean', 'Principal', 'Admin'].includes(role);

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit, offset: page * limit };
      if (statusFilter) params.status = statusFilter;
      const res = await documentAPI.getAll(params);
      setDocuments(res.data.data || []);
      setTotal(res.data.total || 0);
    } catch (error) {
      console.error('Failed to fetch documents:', error);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, limit]);

  useEffect(() => { fetchDocuments(); }, [fetchDocuments]);

  const handlePreview = (id, name) => {
    const token = localStorage.getItem('token');
    const url = documentAPI.serveFile(id);
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => res.blob())
      .then(blob => {
        const objectUrl = URL.createObjectURL(blob);
        setPreviewUrl(objectUrl);
        setPreviewName(name);
      });
  };

  const handleDownload = (id, fileName) => {
    const token = localStorage.getItem('token');
    const url = documentAPI.serveFile(id);
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => res.blob())
      .then(blob => {
        const objectUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = objectUrl;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(objectUrl);
      });
  };

  const handleVerify = async (id, status) => {
    try {
      setVerifying(id);
      await documentAPI.verify(id, { verification_status: status });
      fetchDocuments();
    } catch (error) {
      alert('Failed to verify document');
    } finally {
      setVerifying(null);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await documentAPI.delete(id);
      fetchDocuments();
    } catch (error) {
      alert('Failed to delete document');
    }
  };

  const totalPages = Math.ceil(total / limit);

  if (loading && documents.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-fluid-lg">
      <div className="page-header">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-fluid-md">
          <div className="animate-fadeInUp">
            <h1 className="page-title">Document Management</h1>
            <p className="page-subtitle">{total} document{total !== 1 ? 's' : ''} total</p>
          </div>
          <div className="flex items-center gap-fluid-sm animate-fadeInUp stagger-1">
            <Filter size={16} className="text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}
              className="input-field w-auto min-w-[140px]"
            >
              <option value="">All Status</option>
              <option value="Pending">Pending</option>
              <option value="Verified">Verified</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      <div className="table-container animate-fadeInUp stagger-2">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100 text-left text-slate-500">
                <th className="py-3 px-4 text-xs font-medium uppercase tracking-wider">Faculty</th>
                <th className="py-3 px-4 text-xs font-medium uppercase tracking-wider">File</th>
                <th className="py-3 px-4 text-xs font-medium uppercase tracking-wider hidden sm:table-cell">Section</th>
                <th className="py-3 px-4 text-xs font-medium uppercase tracking-wider hidden md:table-cell">Year</th>
                <th className="py-3 px-4 text-xs font-medium uppercase tracking-wider">Status</th>
                <th className="py-3 px-4 text-xs font-medium uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {documents.map((doc, idx) => (
                <tr key={doc.id} className={`border-b border-slate-50 hover:bg-slate-50/50 transition-colors animate-fadeInUp stagger-${Math.min(idx + 1, 6)}`}>
                  <td className="py-3 px-4">
                    <p className="text-sm font-medium text-slate-800">{doc.faculty_name}</p>
                    <p className="text-xs text-slate-400">{doc.employee_id} - {doc.department}</p>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="p-1.5 bg-primary-50 rounded-lg flex-shrink-0">
                        <FileText size={14} className="text-primary-500" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm text-slate-800 truncate max-w-[180px] sm:max-w-[220px]">{doc.file_name}</p>
                        <p className="text-xs text-slate-400">{doc.file_type} {doc.file_size ? `(${Math.round(doc.file_size / 1024)}KB)` : ''}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 hidden sm:table-cell">
                    <span className="badge bg-slate-100 text-slate-600">
                      {sectionLabels[doc.section] || doc.section}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-sm text-slate-500 hidden md:table-cell">{doc.academic_year}</td>
                  <td className="py-3 px-4">
                    <span className={`badge ${statusColors[doc.verification_status] || 'bg-slate-100 text-slate-600'}`}>
                      {doc.verification_status}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => handlePreview(doc.id, doc.file_name)}
                        className="p-1.5 hover:bg-primary-50 text-primary-500 rounded-lg transition-colors"
                        title="Preview"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        onClick={() => handleDownload(doc.id, doc.file_name)}
                        className="p-1.5 hover:bg-slate-100 text-slate-500 rounded-lg transition-colors"
                        title="Download"
                      >
                        <Download size={14} />
                      </button>
                      {isReviewer && doc.verification_status === 'Pending' && (
                        <>
                          <button
                            onClick={() => handleVerify(doc.id, 'Verified')}
                            disabled={verifying === doc.id}
                            className="p-1.5 hover:bg-green-50 text-green-500 rounded-lg transition-colors disabled:opacity-50"
                            title="Approve"
                          >
                            <Check size={14} />
                          </button>
                          <button
                            onClick={() => handleVerify(doc.id, 'Rejected')}
                            disabled={verifying === doc.id}
                            className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg transition-colors disabled:opacity-50"
                            title="Reject"
                          >
                            <X size={14} />
                          </button>
                        </>
                      )}
                      {doc.verification_status !== 'Pending' && isReviewer && (
                        <button
                          onClick={() => handleVerify(doc.id, 'Pending')}
                          className="px-2 py-1 hover:bg-yellow-50 text-yellow-600 rounded-lg text-xs font-medium transition-colors"
                          title="Reset to Pending"
                        >
                          Reset
                        </button>
                      )}
                      {(doc.staff_id?.toString() === localStorage.getItem('user_id') || role === 'Admin') && (
                        <button
                          onClick={() => handleDelete(doc.id)}
                          className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {documents.length === 0 && (
          <div className="text-center py-16">
            <FileText size={48} className="mx-auto text-slate-300 mb-3" />
            <p className="text-slate-400 text-sm">No documents found</p>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-fluid-sm animate-fadeInUp stagger-3">
          <button
            onClick={() => setPage(Math.max(0, page - 1))}
            disabled={page === 0}
            className="btn btn-secondary text-xs disabled:opacity-50"
          >
            Previous
          </button>
          <span className="text-sm text-slate-500 px-fluid-sm">Page {page + 1} of {totalPages}</span>
          <button
            onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
            disabled={page >= totalPages - 1}
            className="btn btn-secondary text-xs disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}

      {previewUrl && (
        <div className="modal-backdrop" onClick={() => { URL.revokeObjectURL(previewUrl); setPreviewUrl(null); }}>
          <div className="modal-content max-w-5xl h-[90vh] flex flex-col animate-scaleIn" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-fluid-md py-fluid-sm border-b border-slate-100">
              <h3 className="font-semibold text-sm text-slate-800 truncate">{previewName}</h3>
              <button
                onClick={() => { URL.revokeObjectURL(previewUrl); setPreviewUrl(null); }}
                className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors text-slate-500"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 p-2">
              <iframe src={previewUrl} className="w-full h-full border-0 rounded-lg" title={previewName}></iframe>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
