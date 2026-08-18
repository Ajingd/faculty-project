import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { appraisalAPI } from '../services/api';
import { FileText, Download, Eye, X } from 'lucide-react';

export default function Reports() {
  const [appraisals, setAppraisals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [previewTitle, setPreviewTitle] = useState('');
  const [generating, setGenerating] = useState(null);

  useEffect(() => {
    fetchAppraisals();
  }, []);

  useEffect(() => {
    return () => { if (previewUrl) URL.revokeObjectURL(previewUrl); };
  }, [previewUrl]);

  const fetchAppraisals = async () => {
    try {
      const res = await appraisalAPI.getList();
      setAppraisals(res.data.data || []);
    } catch (error) {
      console.error('Failed to fetch appraisals:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async (id) => {
    try {
      setGenerating(`pdf-${id}`);
      const res = await appraisalAPI.generatePDF(id);
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `appraisal_report_${id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      alert('Failed to generate PDF');
    } finally {
      setGenerating(null);
    }
  };

  const handlePreviewPDF = async (id, title) => {
    try {
      setGenerating(`preview-${id}`);
      const res = await appraisalAPI.generatePDF(id);
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setPreviewUrl(url);
      setPreviewTitle(title || 'Appraisal Report');
    } catch (error) {
      alert('Failed to generate preview');
    } finally {
      setGenerating(null);
    }
  };

  const handlePreviewCertificate = async (id, title) => {
    try {
      setGenerating(`cert-${id}`);
      const res = await appraisalAPI.generateCertificate(id);
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setPreviewUrl(url);
      setPreviewTitle(title || 'Certificate');
    } catch (error) {
      alert('Failed to generate certificate');
    } finally {
      setGenerating(null);
    }
  };

  const handleDownloadCertificate = async (id) => {
    try {
      setGenerating(`certdl-${id}`);
      const res = await appraisalAPI.generateCertificate(id);
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `certificate_${id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      alert('Failed to generate certificate');
    } finally {
      setGenerating(null);
    }
  };

  const isGenerating = (key) => generating === key;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="flex flex-col items-center gap-4 animate-fadeIn">
          <div className="relative">
            <div className="w-14 h-14 rounded-full border-4 border-slate-200"></div>
            <div className="absolute inset-0 w-14 h-14 rounded-full border-4 border-transparent border-t-primary-500 animate-spin"></div>
          </div>
          <p className="text-fluid-sm text-slate-500 font-medium">Loading reports...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-fluid-lg">
      {/* Page Header */}
      <div className="page-header animate-fadeInUp">
        <h1 className="page-title">Reports & Certificates</h1>
        <p className="page-subtitle">Generate and download appraisal reports and certificates</p>
      </div>

      {/* Table */}
      <div className="card animate-fadeInUp stagger-1 overflow-hidden">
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
              {appraisals.map((item) => (
                <tr key={item.id} className="border-t border-slate-100 hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-4">
                    <p className="text-fluid-sm font-semibold text-slate-800">{item.full_name}</p>
                    <p className="text-fluid-xs text-slate-500">{item.employee_id}</p>
                    <p className="text-fluid-xs text-slate-400 sm:hidden">{item.academic_year}</p>
                  </td>
                  <td className="py-3 px-4 text-fluid-sm text-slate-600 hidden sm:table-cell">{item.academic_year}</td>
                  <td className="py-3 px-4 text-fluid-sm font-semibold text-slate-800 hidden md:table-cell">{item.total_score || 'N/A'}</td>
                  <td className="py-3 px-4">
                    <span className={`badge ${item.status === 'Approved' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-700'}`}>
                      {item.status}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex gap-1 flex-wrap">
                      <Link to={`/appraisal/${item.id}`} className="p-2 hover:bg-slate-100 rounded-fluid-md text-slate-600 transition-colors" title="View Details">
                        <Eye size={16} />
                      </Link>
                      <button
                        onClick={() => handlePreviewPDF(item.id, `Report - ${item.full_name}`)}
                        disabled={isGenerating(`preview-${item.id}`)}
                        className="p-2 hover:bg-blue-50 text-blue-600 rounded-fluid-md disabled:opacity-50 transition-colors"
                        title="Preview Report"
                      >
                        {isGenerating(`preview-${item.id}`) ? (
                          <div className="relative w-4 h-4">
                            <div className="absolute inset-0 rounded-full border-2 border-blue-200"></div>
                            <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-blue-600 animate-spin"></div>
                          </div>
                        ) : <Eye size={16} />}
                      </button>
                      <button
                        onClick={() => handleDownloadPDF(item.id)}
                        disabled={isGenerating(`pdf-${item.id}`)}
                        className="p-2 hover:bg-blue-50 text-blue-600 rounded-fluid-md disabled:opacity-50 transition-colors"
                        title="Download Report PDF"
                      >
                        {isGenerating(`pdf-${item.id}`) ? (
                          <div className="relative w-4 h-4">
                            <div className="absolute inset-0 rounded-full border-2 border-blue-200"></div>
                            <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-blue-600 animate-spin"></div>
                          </div>
                        ) : <Download size={16} />}
                      </button>
                      {item.status === 'Approved' && (
                        <>
                          <button
                            onClick={() => handlePreviewCertificate(item.id, `Certificate - ${item.full_name}`)}
                            disabled={isGenerating(`cert-${item.id}`)}
                            className="p-2 hover:bg-emerald-50 text-emerald-600 rounded-fluid-md disabled:opacity-50 transition-colors"
                            title="Preview Certificate"
                          >
                            {isGenerating(`cert-${item.id}`) ? (
                              <div className="relative w-4 h-4">
                                <div className="absolute inset-0 rounded-full border-2 border-emerald-200"></div>
                                <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-emerald-600 animate-spin"></div>
                              </div>
                            ) : <FileText size={16} />}
                          </button>
                          <button
                            onClick={() => handleDownloadCertificate(item.id)}
                            disabled={isGenerating(`certdl-${item.id}`)}
                            className="p-2 hover:bg-emerald-50 text-emerald-600 rounded-fluid-md disabled:opacity-50 transition-colors"
                            title="Download Certificate PDF"
                          >
                            {isGenerating(`certdl-${item.id}`) ? (
                              <div className="relative w-4 h-4">
                                <div className="absolute inset-0 rounded-full border-2 border-emerald-200"></div>
                                <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-emerald-600 animate-spin"></div>
                              </div>
                            ) : <Download size={16} />}
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* PDF Preview Modal */}
      {previewUrl && (
        <div className="modal-backdrop" onClick={() => { URL.revokeObjectURL(previewUrl); setPreviewUrl(null); }}>
          <div className="modal-content max-w-5xl h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-fluid-md py-fluid-sm border-b border-slate-200">
              <h3 className="font-semibold text-slate-800 text-fluid-sm">{previewTitle}</h3>
              <button
                onClick={() => { URL.revokeObjectURL(previewUrl); setPreviewUrl(null); }}
                className="p-2 hover:bg-slate-100 rounded-fluid-md text-slate-500 hover:text-slate-700 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 p-2 min-h-0">
              <iframe src={previewUrl} className="w-full h-full border-0 rounded-fluid-md" title={previewTitle}></iframe>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
