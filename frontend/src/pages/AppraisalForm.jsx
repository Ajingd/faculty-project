import { useState, useEffect, useMemo, useCallback, useRef, memo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { appraisalAPI, staffAPI, documentAPI } from '../services/api';
import { Plus, Trash2, Save, Send, Upload, FileText, Loader2, User, ClipboardList, Building2, Calendar, GraduationCap, BarChart3, FlaskConical, DollarSign, Users, Trophy, Sparkles } from 'lucide-react';
import AIAssistant from '../components/AIAssistant';

const ProofUploadInner = memo(function ProofUploadInner({ section, subSection, idx, item, isUploading, onFileUpload }) {
  return (
    <td className="py-2.5 px-3" style={{ minWidth: '120px' }}>
      {isUploading ? (
        <span className="flex items-center gap-1.5 text-xs text-slate-400"><Loader2 size={14} className="animate-spin" /> Uploading...</span>
      ) : (
        <label className="flex items-center gap-1.5 text-xs font-medium text-primary-600 hover:text-primary-700 cursor-pointer transition-colors">
          <Upload size={14} /> Upload
          <input type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" onChange={(e) => { if (e.target.files[0]) onFileUpload(section, subSection, idx, e.target.files[0]); }} />
        </label>
      )}
      {item.proof && <span className="text-xs text-emerald-600 flex items-center gap-1 mt-1 font-medium"><FileText size={10} /> {item.proof}</span>}
    </td>
  );
});

function ProofUpload({ section, subSection, idx, item, uploadingFiles, onFileUpload }) {
  return (
    <ProofUploadInner section={section} subSection={subSection} idx={idx} item={item} isUploading={!!uploadingFiles[`${section}.${subSection}.${idx}`]} onFileUpload={onFileUpload} />
  );
}

function SectionHeader({ icon: Icon, title, subtitle }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center flex-shrink-0">
        <Icon size={20} className="text-primary-600" />
      </div>
      <div>
        <h2 className="font-bold text-slate-900" style={{ fontSize: 'var(--text-lg)' }}>{title}</h2>
        <p className="text-slate-500" style={{ fontSize: 'var(--text-xs)' }}>{subtitle}</p>
      </div>
    </div>
  );
}

function TableShell({ headers, children, colWidths, isReadonly }) {
  return (
    <div className="table-container overflow-x-auto">
      <table className="w-full" style={{ minWidth: '600px' }}>
        <thead>
          <tr className="border-b border-slate-100 bg-slate-50/50">
            {headers.map((h, i) => (
              <th key={i} className="text-left py-3 px-3 font-medium text-slate-500" style={{ fontSize: 'var(--text-xs)', width: colWidths?.[i] || 'auto' }}>{h}</th>
            ))}
            {!isReadonly && <th style={{ width: '48px' }}></th>}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

const sectionTabs = [
  { key: 'dept', label: 'Dept. Responsibilities', icon: ClipboardList, max: 5 },
  { key: 'inst', label: 'Inst. Responsibilities', icon: Building2, max: 10 },
  { key: 'events', label: 'Events Organized', icon: Calendar, max: 10 },
  { key: 'prof', label: 'Prof. Development', icon: GraduationCap, max: 10 },
  { key: 'academic', label: 'Academic Results', icon: BarChart3, max: 25 },
  { key: 'research', label: 'Research & Pubs', icon: FlaskConical, max: 20 },
  { key: 'funded', label: 'Funded Projects', icon: DollarSign, max: 10 },
  { key: 'student', label: 'Student Dev.', icon: Users, max: 10 },
  { key: 'awards', label: 'Awards & Perception', icon: Trophy, max: 10 },
];

const ScoreCards = memo(function ScoreCards({ scores, activeTab, onSelectTab }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-3 animate-fadeInUp stagger-1">
      {sectionTabs.map(tab => {
        const score = scores[tab.key] || 0;
        const pct = (score / tab.max) * 100;
        const isActive = activeTab === tab.key;
        const Icon = tab.icon;
        return (
          <button
            key={tab.key}
            onClick={() => onSelectTab(tab.key)}
            className={`text-left p-4 rounded-2xl transition-all duration-200 hover-lift ${
              isActive ? 'bg-white border-2 shadow-lg' : 'bg-white border border-slate-100 hover:border-slate-200 hover:shadow-md'
            }`}
            style={isActive ? { borderColor: '#3b82f6', boxShadow: '0 4px 20px rgba(59,130,246,0.12)' } : {}}
          >
            <div className="flex items-center justify-between mb-2.5">
              <Icon size={20} className="text-primary-500" />
              <span className="font-semibold" style={{ fontSize: 'var(--text-xs)', color: pct >= 70 ? '#10b981' : pct >= 30 ? '#f59e0b' : '#94a3b8' }}>{pct.toFixed(0)}%</span>
            </div>
            <p className="font-medium text-slate-700" style={{ fontSize: 'var(--text-sm)' }}>{tab.label}</p>
            <p className="text-slate-500 mt-0.5" style={{ fontSize: 'var(--text-xs)' }}>Score: <span className="font-bold text-slate-900">{score.toFixed(1)}</span> / {tab.max}</p>
            <div className="mt-2.5 h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(pct, 100)}%`, background: pct >= 70 ? 'linear-gradient(90deg, #10b981, #34d399)' : pct >= 30 ? 'linear-gradient(90deg, #f59e0b, #fbbf24)' : 'linear-gradient(90deg, #3b82f6, #60a5fa)' }} />
            </div>
          </button>
        );
      })}
    </div>
  );
});

export default function AppraisalForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [appraisalId, setAppraisalId] = useState(id || null);
  const [sections, setSections] = useState({});
  const [academicYears, setAcademicYears] = useState([]);
  const [selectedYear, setSelectedYear] = useState(null);
  const [yearName, setYearName] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [appraisalStatus, setAppraisalStatus] = useState(null);
  const [activeTab, setActiveTab] = useState('dept');
  const [uploadingFiles, setUploadingFiles] = useState({});
  const [aiOpen, setAiOpen] = useState(false);
  const sectionsRef = useRef(sections);
  sectionsRef.current = sections;
  const appraisalIdRef = useRef(appraisalId);
  appraisalIdRef.current = appraisalId;
  const selectedYearRef = useRef(selectedYear);
  selectedYearRef.current = selectedYear;

  useEffect(() => { fetchAcademicYears(); if (id) fetchAppraisal(); }, [id]);

  const fetchAcademicYears = async () => {
    try {
      const res = await staffAPI.getAcademicYears();
      setAcademicYears(res.data.data);
      const active = res.data.data.find(y => y.is_active);
      if (active) { setSelectedYear(active.id); setYearName(active.year_name); }
      else if (res.data.data.length) { setSelectedYear(res.data.data[0].id); setYearName(res.data.data[0].year_name); }
    } catch (error) { console.error('Failed to fetch academic years:', error); }
  };

  const fetchAppraisal = async () => {
    try {
      const res = await appraisalAPI.getById(id);
      const data = res.data.data;
      if (data.sections_data) setSections(data.sections_data);
      setSelectedYear(data.academic_year_id);
      setAppraisalId(data.id);
      setAppraisalStatus(data.status);
      setYearName(data.academic_year);
    } catch (error) { console.error('Failed to fetch appraisal:', error); }
  };

  const updateEntry = useCallback((section, subSection, index, field, value) => {
    setSections(prev => {
      const entries = [...(prev[section]?.[subSection] || [])];
      entries[index] = { ...entries[index], [field]: value };
      return { ...prev, [section]: { ...prev[section], [subSection]: entries } };
    });
  }, []);

  const updateNestedField = useCallback((section, field, value) => {
    setSections(prev => ({ ...prev, [section]: { ...prev[section], [field]: value } }));
  }, []);

  const addEntry = useCallback((section, subSection) => {
    setSections(prev => {
      const updated = { ...prev };
      if (!updated[section]) updated[section] = {};
      if (!updated[section][subSection]) updated[section][subSection] = [];
      return { ...updated, [section]: { ...updated[section], [subSection]: [...(updated[section][subSection] || []), {}] } };
    });
  }, []);

  const removeEntry = useCallback((section, subSection, index) => {
    setSections(prev => ({ ...prev, [section]: { ...prev[section], [subSection]: (prev[section]?.[subSection] || []).filter((_, i) => i !== index) } }));
  }, []);

  const ensureDraft = useCallback(async () => {
    const currentId = appraisalIdRef.current;
    if (currentId) return currentId;
    try {
      const res = await appraisalAPI.saveDraft({ academic_year_id: selectedYearRef.current, sections_data: sectionsRef.current });
      const newId = res.data.appraisal_id;
      setAppraisalId(newId);
      return newId;
    } catch (error) { console.error('Failed to save draft:', error); return null; }
  }, []);

  const handleFileUpload = useCallback(async (section, subSection, index, file) => {
    const uploadKey = `${section}.${subSection}.${index}`;
    setUploadingFiles(prev => ({ ...prev, [uploadKey]: true }));
    try {
      const draftId = await ensureDraft();
      if (!draftId) { alert('Failed to save draft before upload'); return; }
      const formData = new FormData();
      formData.append('file', file);
      formData.append('appraisal_id', draftId);
      formData.append('section', `${section}.${subSection}`);
      formData.append('entry_index', index);
      const res = await documentAPI.upload(formData);
      const docId = res.data.document_id;
      updateEntry(section, subSection, index, 'proof', file.name);
      updateEntry(section, subSection, index, 'proof_doc_id', docId);
    } catch (error) { alert(error.response?.data?.error || 'Failed to upload file'); }
    finally { setUploadingFiles(prev => { const n = { ...prev }; delete n[uploadKey]; return n; }); }
  }, [ensureDraft, updateEntry]);

  const calculateScores = () => {
    let s = {};
    const deptPoints = { Teaching: 3, Lab: 2, 'Exam Duty': 2, Committee: 1, 'Department Review': 2, 'NAAC Prep': 3, Accreditation: 3, 'Event Coordination': 2, Other: 1 };
    const instPoints = { 'Placement Officer': 5, 'IQAC Member': 3, 'NCC/NSS Officer': 4, 'Sports Officer': 3, 'Cultural Coordinator': 3, 'Library Incharge': 2, 'Lab Incharge': 2, 'Training & Placement': 5, 'Anti-Ragging': 2, 'Women Cell': 2, 'Grievance Cell': 2, 'Environmental Club': 2, 'Innovation Cell': 3, 'Startup Cell': 3, Other: 1 };
    const confPoints = { Conference: 4, FDP: 3, Seminar: 2, Workshop: 2, Symposium: 3, Webinar: 1, 'Industry Meet': 3, 'Guest Lecture': 2 };
    let aDept = (sections.section_a?.departmental || []).reduce((sum, i) => sum + (deptPoints[i.responsibility_type] || parseFloat(i.points) || 0), 0);
    let aInst = (sections.section_a?.institutional || []).reduce((sum, i) => sum + (instPoints[i.role] || parseFloat(i.points) || 0), 0);
    let aConf = (sections.section_a?.conference_fdp || []).reduce((sum, i) => { let pts = confPoints[i.event_type] || parseFloat(i.points) || 0; if (i.with_funding === '1' || i.with_funding === 1) pts += 1; return sum + pts; }, 0);
    s.dept = Math.min(aDept, 5); s.inst = Math.min(aInst, 10); s.events = Math.min((aConf / 2) * 1.5, 10);
    const qualPoints = { PDF: 5, PhD: 5, GATE: 3, NET: 3, SET: 3, CSIR: 4, JRF: 4, SRF: 5, SLET: 3, IES: 4 };
    let bQual = (sections.section_b?.qualifications || []).reduce((sum, i) => sum + (qualPoints[i.type] || 0), 0);
    let bFdp = (sections.section_b?.fdp_courses || []).reduce((sum, i) => { const d = parseFloat(i.duration_days) || 0; return sum + (d >= 5 ? 2 : 1); }, 0);
    s.prof = Math.min(bQual + bFdp, 10);
    let cTotal = (sections.section_c?.subjects || []).reduce((sum, i) => { const reg = parseFloat(i.students_registered) || 0; const passed = parseFloat(i.students_passed) || 0; const pct = reg > 0 ? (passed / reg) * 100 : 0; return sum + (pct >= 90 ? 5 : pct >= 80 ? 4 : pct >= 70 ? 3 : pct >= 60 ? 2 : pct >= 50 ? 1 : 0); }, 0);
    s.academic = Math.min((cTotal / 4) * 2.5, 25);
    const qPoints = { Q1: 5, Q2: 4, Q3: 3, Q4: 2, Scopus: 5, 'Web of Science': 4, 'UGC Listed': 3 };
    const aPoints = { 'First Author': 5, 'Corresponding Author': 4, 'Single Author': 5, 'Co-Author': 2, 'Lead Author': 5, 'Contributing Author': 2 };
    let dPapers = (sections.section_d?.papers || []).reduce((sum, i) => { const qp = qPoints[i.quartile] || 2; const ap = aPoints[i.authorship] || 2; return sum + Math.max(qp, ap); }, 0);
    const pPoints = { Filed: 2, Published: 3, Granted: 5, Commercialized: 8, 'Under Examination': 2, Provisional: 3 };
    let dPatents = (sections.section_d?.patents || []).reduce((sum, i) => sum + (pPoints[i.status] || 2), 0);
    let dCit = (parseFloat(sections.section_d?.citation_count) || 0) / 3 * 2;
    s.research = Math.min(dPapers, 10) + Math.min(dPatents, 5) + Math.min(dCit, 5);
    let eTotal = (sections.section_e?.projects || []).reduce((sum, i) => { const amt = parseFloat(i.amount) || 0; const pts = amt >= 1000000 ? 5 : amt >= 500000 ? 3 : 2; return sum + (i.role === 'PI' ? pts : pts * 0.5); }, 0);
    s.funded = Math.min(eTotal, 10);
    const posPoints = { Winner: 3, 'Runner-up': 2, Participant: 1, 'Best Paper': 4, Judge: 2, 'Session Chair': 3, 'Invited Speaker': 3 };
    let fMent = (sections.section_f?.mentoring || []).reduce((sum, i) => sum + (posPoints[i.position] || 1), 0);
    let fCert = (sections.section_f?.certifications || []).reduce((sum, i) => { const n = parseFloat(i.students_certified) || 0; return sum + (n > 10 ? 3 : n > 5 ? 2 : 1); }, 0);
    s.student = Math.min(fMent, 5) + Math.min(fCert, 5);
    const gPoints = { 'Admission Drive': 3, 'Resource Person': 3, 'Award Received': 4, 'Media Coverage': 2, 'Social Media Academic': 2, 'Community Service': 2, 'Industry Interaction': 3, 'Consultancy Work': 4, 'Patent Filing': 3, 'Book Publication': 4, 'Editorial Board': 2, 'Workshop Conducted': 3, Other: 1 };
    let gTotal = (sections.section_g?.activities || []).reduce((sum, i) => sum + (gPoints[i.category] || parseFloat(i.points) || 0), 0);
    s.awards = Math.min(gTotal, 10);
    s.total = Math.round((s.dept + s.inst + s.events + s.prof + s.academic + s.research + s.funded + s.student + s.awards) * 100) / 100;
    return s;
  };

  const prevScoresRef = useRef({});
  const scores = useMemo(() => { const next = calculateScores(); const prev = prevScoresRef.current; const keys = Object.keys(next); const changed = keys.length !== Object.keys(prev).length || keys.some(k => next[k] !== prev[k]); if (changed) { prevScoresRef.current = next; return next; } return prev; }, [sections]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await appraisalAPI.saveDraft({ academic_year_id: selectedYear, sections_data: sections, appraisal_id: appraisalId });
      if (!appraisalId && res.data.appraisal_id) setAppraisalId(res.data.appraisal_id);
      alert('Draft saved successfully!');
    } catch (error) { alert(error.response?.data?.error || 'Failed to save draft'); }
    finally { setSaving(false); }
  };

  const handleSubmit = async () => {
    if (!confirm('Are you sure you want to submit? This will lock the form.')) return;
    setLoading(true);
    try {
      const draftRes = await appraisalAPI.saveDraft({ academic_year_id: selectedYear, sections_data: sections, appraisal_id: appraisalId });
      const submitId = appraisalId || draftRes.data.appraisal_id;
      await appraisalAPI.submit({ appraisal_id: submitId, sections_data: sections });
      alert('Appraisal submitted successfully!');
      navigate('/appraisal/list');
    } catch (error) { alert(error.response?.data?.error || 'Failed to submit'); }
    finally { setLoading(false); }
  };

  const isEdit = !!id;
  const isReadonly = appraisalStatus && appraisalStatus !== 'Draft' && appraisalStatus !== 'Rejected';

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto' }} className="space-y-6">
      {/* Header Card */}
      <div className="card animate-fadeInUp">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0" style={{ background: 'linear-gradient(135deg, rgba(59,130,246,0.1), rgba(139,92,246,0.1))' }}>
              <User size={24} className="text-primary-600" />
            </div>
            <div>
              <h1 className="font-bold text-slate-900" style={{ fontSize: 'var(--text-2xl)' }}>Appraisal Form</h1>
              <p className="text-slate-500 mt-0.5" style={{ fontSize: 'var(--text-sm)' }}>{user?.full_name} &middot; {user?.employee_id} &middot; {user?.department}</p>
              <p className="text-slate-400 mt-0.5" style={{ fontSize: 'var(--text-xs)' }}>Fill in your achievements for <strong className="text-slate-600">{yearName || '...'}</strong></p>
              {isEdit && appraisalStatus && (
                <span className={`badge mt-2 ${appraisalStatus === 'Draft' ? 'bg-slate-100 text-slate-700' : appraisalStatus === 'Rejected' ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-blue-50 text-blue-600 border border-blue-100'}`}>{appraisalStatus}</span>
              )}
            </div>
          </div>
          <div className="text-center sm:text-right bg-slate-50 rounded-2xl px-6 py-4 border border-slate-100">
            <p className="text-slate-500 uppercase tracking-wider font-medium" style={{ fontSize: 'var(--text-xs)' }}>Total Score</p>
            <p className="font-bold text-primary-700" style={{ fontSize: 'var(--text-3xl)' }}>
              {scores.total?.toFixed(1) || '0.0'} <span className="text-slate-400 font-normal" style={{ fontSize: 'var(--text-lg)' }}>/ 100</span>
            </p>
          </div>
        </div>
      </div>

      {/* Score Cards */}
      <ScoreCards scores={scores} activeTab={activeTab} onSelectTab={setActiveTab} />

      {/* Form Sections */}
      <div className="card animate-fadeInUp stagger-2">

        {/* Dept Responsibilities */}
        {activeTab === 'dept' && (
          <div className="space-y-5 animate-fadeInUp">
            <SectionHeader icon={ClipboardList} title="Departmental Responsibilities" subtitle="Enter your contributions at the department level (Max: 5 points)" />
            <TableShell headers={['Semester', 'Activity', 'Responsibility Type', 'Points', 'Proof']} colWidths={['90px', 'auto', '160px', '80px', '120px']} isReadonly={isReadonly}>
              {(sections.section_a?.departmental || []).map((item, idx) => (
                <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                  <td className="py-2.5 px-3"><select className="input-field text-sm" value={item.semester ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_a', 'departmental', idx, 'semester', e.target.value)}><option value="">Select</option><option>Odd</option><option>Even</option></select></td>
                  <td className="py-2.5 px-3"><input className="input-field text-sm" placeholder="Description" value={item.activity ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_a', 'departmental', idx, 'activity', e.target.value)} /></td>
                  <td className="py-2.5 px-3"><select className="input-field text-sm" value={item.responsibility_type ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_a', 'departmental', idx, 'responsibility_type', e.target.value)}><option value="">Select</option><option>Teaching</option><option>Lab</option><option>Exam Duty</option><option>Committee</option><option>Department Review</option><option>NAAC Prep</option><option>Accreditation</option><option>Event Coordination</option><option>Other</option></select></td>
                  <td className="py-2.5 px-3"><input type="number" className="input-field text-sm" value={item.points ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_a', 'departmental', idx, 'points', e.target.value)} /></td>
                  <ProofUpload section="section_a" subSection="departmental" idx={idx} item={item} uploadingFiles={uploadingFiles} onFileUpload={handleFileUpload} />
                  {!isReadonly && <td className="py-2.5 px-3"><button onClick={() => removeEntry('section_a', 'departmental', idx)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={14} /></button></td>}
                </tr>
              ))}
            </TableShell>
            {!isReadonly && <button onClick={() => addEntry('section_a', 'departmental')} className="btn-secondary text-sm mt-3"><Plus size={14} /> Add Entry</button>}
            <p className="text-xs text-slate-400 italic mt-2">Remember to upload proofs for each entry in the final submission.</p>
          </div>
        )}

        {/* Institutional Responsibilities */}
        {activeTab === 'inst' && (
          <div className="space-y-5 animate-fadeInUp">
            <SectionHeader icon={Building2} title="Institutional Responsibilities" subtitle="Contributions at the institutional level (Max: 10 points)" />
            <TableShell headers={['Role', 'Description', 'Points', 'Proof']} colWidths={['auto', 'auto', '80px', '120px']} isReadonly={isReadonly}>
              {(sections.section_a?.institutional || []).map((item, idx) => (
                <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                  <td className="py-2.5 px-3"><select className="input-field text-sm" value={item.role ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_a', 'institutional', idx, 'role', e.target.value)}><option value="">Select</option><option>Placement Officer</option><option>IQAC Member</option><option>NCC/NSS Officer</option><option>Sports Officer</option><option>Cultural Coordinator</option><option>Library Incharge</option><option>Lab Incharge</option><option>Training & Placement</option><option>Anti-Ragging</option><option>Women Cell</option><option>Grievance Cell</option><option>Environmental Club</option><option>Innovation Cell</option><option>Startup Cell</option><option>Other</option></select></td>
                  <td className="py-2.5 px-3"><input className="input-field text-sm" value={item.description ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_a', 'institutional', idx, 'description', e.target.value)} /></td>
                  <td className="py-2.5 px-3"><input type="number" className="input-field text-sm" value={item.points ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_a', 'institutional', idx, 'points', e.target.value)} /></td>
                  <ProofUpload section="section_a" subSection="institutional" idx={idx} item={item} uploadingFiles={uploadingFiles} onFileUpload={handleFileUpload} />
                  {!isReadonly && <td className="py-2.5 px-3"><button onClick={() => removeEntry('section_a', 'institutional', idx)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={14} /></button></td>}
                </tr>
              ))}
            </TableShell>
            {!isReadonly && <button onClick={() => addEntry('section_a', 'institutional')} className="btn-secondary text-sm mt-3"><Plus size={14} /> Add Entry</button>}
          </div>
        )}

        {/* Events Organized */}
        {activeTab === 'events' && (
          <div className="space-y-5 animate-fadeInUp">
            <SectionHeader icon={Calendar} title="Events Organized" subtitle="Conferences, FDPs, Workshops organized (Max: 10 points, Normalized: Total/2 * 1.5)" />
            <TableShell headers={['Type', 'Role', 'Name / Title', 'Funded?', 'Points', 'Proof']} colWidths={['140px', '120px', 'auto', '100px', '80px', '120px']} isReadonly={isReadonly}>
              {(sections.section_a?.conference_fdp || []).map((item, idx) => (
                <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                  <td className="py-2.5 px-3"><select className="input-field text-sm" value={item.event_type ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_a', 'conference_fdp', idx, 'event_type', e.target.value)}><option value="">Select</option><option>Conference</option><option>FDP</option><option>Workshop</option><option>Seminar</option><option>Symposium</option><option>Webinar</option><option>Industry Meet</option><option>Guest Lecture</option></select></td>
                  <td className="py-2.5 px-3"><select className="input-field text-sm" value={item.role ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_a', 'conference_fdp', idx, 'role', e.target.value)}><option value="">Select</option><option>Coordinator</option><option>Member</option><option>Chair</option><option>Organizer</option><option>Presenter</option></select></td>
                  <td className="py-2.5 px-3"><input className="input-field text-sm" placeholder="Name / Title" value={item.name ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_a', 'conference_fdp', idx, 'name', e.target.value)} /></td>
                  <td className="py-2.5 px-3"><select className="input-field text-sm" value={item.with_funding ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_a', 'conference_fdp', idx, 'with_funding', e.target.value)}><option value="">No</option><option value="1">Yes (+1 pt)</option></select></td>
                  <td className="py-2.5 px-3"><input type="number" className="input-field text-sm" value={item.points ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_a', 'conference_fdp', idx, 'points', e.target.value)} /></td>
                  <ProofUpload section="section_a" subSection="conference_fdp" idx={idx} item={item} uploadingFiles={uploadingFiles} onFileUpload={handleFileUpload} />
                  {!isReadonly && <td className="py-2.5 px-3"><button onClick={() => removeEntry('section_a', 'conference_fdp', idx)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={14} /></button></td>}
                </tr>
              ))}
            </TableShell>
            {!isReadonly && <button onClick={() => addEntry('section_a', 'conference_fdp')} className="btn-secondary text-sm mt-3"><Plus size={14} /> Add Entry</button>}
          </div>
        )}

        {/* Professional Development */}
        {activeTab === 'prof' && (
          <div className="space-y-6 animate-fadeInUp">
            <SectionHeader icon={GraduationCap} title="Professional Development" subtitle="Qualifications & FDP courses (Max: 10 points)" />
            <div>
              <h3 className="font-medium text-slate-700 mb-3" style={{ fontSize: 'var(--text-sm)' }}>Qualifications <span className="text-slate-400 font-normal">(PDF: 5, PhD: 5, GATE: 3, NET: 3)</span></h3>
              <TableShell headers={['Type', 'Year', 'Proof']} colWidths={['auto', '160px', '120px']} isReadonly={isReadonly}>
                {(sections.section_b?.qualifications || []).map((item, idx) => (
                  <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                    <td className="py-2.5 px-3"><select className="input-field text-sm" value={item.type ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_b', 'qualifications', idx, 'type', e.target.value)}><option value="">Select</option><option>PDF</option><option>PhD</option><option>GATE</option><option>NET</option><option>SET</option><option>CSIR</option><option>JRF</option><option>SRF</option><option>SLET</option><option>IES</option></select></td>
                    <td className="py-2.5 px-3"><input type="number" className="input-field text-sm" value={item.year ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_b', 'qualifications', idx, 'year', e.target.value)} /></td>
                    <ProofUpload section="section_b" subSection="qualifications" idx={idx} item={item} uploadingFiles={uploadingFiles} onFileUpload={handleFileUpload} />
                    {!isReadonly && <td className="py-2.5 px-3"><button onClick={() => removeEntry('section_b', 'qualifications', idx)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={14} /></button></td>}
                  </tr>
                ))}
              </TableShell>
              {!isReadonly && <button onClick={() => addEntry('section_b', 'qualifications')} className="btn-secondary text-sm mt-3"><Plus size={14} /> Add Qualification</button>}
            </div>
            <div>
              <h3 className="font-medium text-slate-700 mb-3" style={{ fontSize: 'var(--text-sm)' }}>FDP/Online Courses <span className="text-slate-400 font-normal">(&#8805; 5 days: 2 pts, &lt; 5 days: 1 pt)</span></h3>
              <TableShell headers={['Title', 'Organizer', 'Days', 'Proof']} colWidths={['auto', 'auto', '100px', '120px']} isReadonly={isReadonly}>
                {(sections.section_b?.fdp_courses || []).map((item, idx) => (
                  <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                    <td className="py-2.5 px-3"><input className="input-field text-sm" value={item.title ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_b', 'fdp_courses', idx, 'title', e.target.value)} /></td>
                    <td className="py-2.5 px-3"><input className="input-field text-sm" value={item.organizer ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_b', 'fdp_courses', idx, 'organizer', e.target.value)} /></td>
                    <td className="py-2.5 px-3"><input type="number" className="input-field text-sm" value={item.duration_days ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_b', 'fdp_courses', idx, 'duration_days', e.target.value)} /></td>
                    <ProofUpload section="section_b" subSection="fdp_courses" idx={idx} item={item} uploadingFiles={uploadingFiles} onFileUpload={handleFileUpload} />
                    {!isReadonly && <td className="py-2.5 px-3"><button onClick={() => removeEntry('section_b', 'fdp_courses', idx)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={14} /></button></td>}
                  </tr>
                ))}
              </TableShell>
              {!isReadonly && <button onClick={() => addEntry('section_b', 'fdp_courses')} className="btn-secondary text-sm mt-3"><Plus size={14} /> Add FDP Course</button>}
            </div>
          </div>
        )}

        {/* Academic Results */}
        {activeTab === 'academic' && (
          <div className="space-y-5 animate-fadeInUp">
            <SectionHeader icon={BarChart3} title="Academic Results" subtitle="Subject-wise student performance (Max: 25 points, Normalized: Total/4 * 2.5)" />
            <TableShell headers={['Course', 'Type', 'Registered', 'Passed', 'Result %', 'Proof']} colWidths={['auto', '120px', '120px', '100px', '100px', '120px']} isReadonly={isReadonly}>
              {(sections.section_c?.subjects || []).map((item, idx) => {
                const reg = parseFloat(item.students_registered) || 0;
                const passed = parseFloat(item.students_passed) || 0;
                const pct = reg > 0 ? ((passed / reg) * 100).toFixed(1) : '0';
                return (
                  <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                    <td className="py-2.5 px-3"><input className="input-field text-sm" value={item.course ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_c', 'subjects', idx, 'course', e.target.value)} /></td>
                    <td className="py-2.5 px-3"><select className="input-field text-sm" value={item.course_type ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_c', 'subjects', idx, 'course_type', e.target.value)}><option value="">Select</option><option>T/L</option><option>T/PA</option><option>A</option></select></td>
                    <td className="py-2.5 px-3"><input type="number" className="input-field text-sm" value={item.students_registered ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_c', 'subjects', idx, 'students_registered', e.target.value)} /></td>
                    <td className="py-2.5 px-3"><input type="number" className="input-field text-sm" value={item.students_passed ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_c', 'subjects', idx, 'students_passed', e.target.value)} /></td>
                    <td className="py-2.5 px-3"><span className="text-sm font-semibold text-slate-700">{pct}%</span></td>
                    <ProofUpload section="section_c" subSection="subjects" idx={idx} item={item} uploadingFiles={uploadingFiles} onFileUpload={handleFileUpload} />
                    {!isReadonly && <td className="py-2.5 px-3"><button onClick={() => removeEntry('section_c', 'subjects', idx)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={14} /></button></td>}
                  </tr>
                );
              })}
            </TableShell>
            {!isReadonly && <button onClick={() => addEntry('section_c', 'subjects')} className="btn-secondary text-sm mt-3"><Plus size={14} /> Add Subject</button>}
          </div>
        )}

        {/* Research & Publications */}
        {activeTab === 'research' && (
          <div className="space-y-6 animate-fadeInUp">
            <SectionHeader icon={FlaskConical} title="Research & Publications" subtitle="Papers, Patents & Citations (Max: 20 points)" />
            <div>
              <h3 className="font-medium text-slate-700 mb-3" style={{ fontSize: 'var(--text-sm)' }}>Research Papers <span className="text-slate-400 font-normal">(Q1: 5, Q2: 4, Q3: 3, Q4: 2)</span></h3>
              <TableShell headers={['Title', 'Quartile', 'Authorship', 'Proof']} colWidths={['auto', '160px', '180px', '120px']} isReadonly={isReadonly}>
                {(sections.section_d?.papers || []).map((item, idx) => (
                  <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                    <td className="py-2.5 px-3"><input className="input-field text-sm" value={item.title ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_d', 'papers', idx, 'title', e.target.value)} /></td>
                    <td className="py-2.5 px-3"><select className="input-field text-sm" value={item.quartile ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_d', 'papers', idx, 'quartile', e.target.value)}><option value="">Select</option><option>Q1</option><option>Q2</option><option>Q3</option><option>Q4</option><option>Scopus</option><option>Web of Science</option><option>UGC Listed</option></select></td>
                    <td className="py-2.5 px-3"><select className="input-field text-sm" value={item.authorship ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_d', 'papers', idx, 'authorship', e.target.value)}><option value="">Select</option><option>First Author</option><option>Corresponding Author</option><option>Single Author</option><option>Co-Author</option><option>Lead Author</option><option>Contributing Author</option></select></td>
                    <ProofUpload section="section_d" subSection="papers" idx={idx} item={item} uploadingFiles={uploadingFiles} onFileUpload={handleFileUpload} />
                    {!isReadonly && <td className="py-2.5 px-3"><button onClick={() => removeEntry('section_d', 'papers', idx)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={14} /></button></td>}
                  </tr>
                ))}
              </TableShell>
              {!isReadonly && <button onClick={() => addEntry('section_d', 'papers')} className="btn-secondary text-sm mt-3"><Plus size={14} /> Add Paper</button>}
            </div>
            <div>
              <h3 className="font-medium text-slate-700 mb-3" style={{ fontSize: 'var(--text-sm)' }}>Patents <span className="text-slate-400 font-normal">(Filed: 2, Published: 3, Granted: 5, Commercialized: 8)</span></h3>
              <TableShell headers={['Title', 'Status', 'Proof']} colWidths={['auto', '200px', '120px']} isReadonly={isReadonly}>
                {(sections.section_d?.patents || []).map((item, idx) => (
                  <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                    <td className="py-2.5 px-3"><input className="input-field text-sm" value={item.title ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_d', 'patents', idx, 'title', e.target.value)} /></td>
                    <td className="py-2.5 px-3"><select className="input-field text-sm" value={item.status ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_d', 'patents', idx, 'status', e.target.value)}><option value="">Select</option><option>Filed</option><option>Published</option><option>Granted</option><option>Commercialized</option><option>Under Examination</option><option>Provisional</option></select></td>
                    <ProofUpload section="section_d" subSection="patents" idx={idx} item={item} uploadingFiles={uploadingFiles} onFileUpload={handleFileUpload} />
                    {!isReadonly && <td className="py-2.5 px-3"><button onClick={() => removeEntry('section_d', 'patents', idx)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={14} /></button></td>}
                  </tr>
                ))}
              </TableShell>
              {!isReadonly && <button onClick={() => addEntry('section_d', 'patents')} className="btn-secondary text-sm mt-3"><Plus size={14} /> Add Patent</button>}
            </div>
            <div>
              <h3 className="font-medium text-slate-700 mb-3" style={{ fontSize: 'var(--text-sm)' }}>Citation Index <span className="text-slate-400 font-normal">(Count/3 * 2, Max: 5)</span></h3>
              <div style={{ maxWidth: '240px' }}>
                <label className="text-xs text-slate-500 font-medium">Total Citations</label>
                <input type="number" className="input-field text-sm mt-1" value={sections.section_d?.citation_count ?? ''} disabled={isReadonly} onChange={(e) => updateNestedField('section_d', 'citation_count', e.target.value)} />
              </div>
            </div>
          </div>
        )}

        {/* Funded Projects */}
        {activeTab === 'funded' && (
          <div className="space-y-5 animate-fadeInUp">
            <SectionHeader icon={DollarSign} title="Funded Projects / Consultancy" subtitle="Research grants and consultancy projects (Max: 10 points)" />
            <TableShell headers={['Project Title', 'Funding Agency', 'Amount', 'Role', 'Proof']} colWidths={['auto', 'auto', '140px', '100px', '120px']} isReadonly={isReadonly}>
              {(sections.section_e?.projects || []).map((item, idx) => (
                <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                  <td className="py-2.5 px-3"><input className="input-field text-sm" value={item.title ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_e', 'projects', idx, 'title', e.target.value)} /></td>
                  <td className="py-2.5 px-3"><input className="input-field text-sm" value={item.agency ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_e', 'projects', idx, 'agency', e.target.value)} /></td>
                  <td className="py-2.5 px-3"><input type="number" className="input-field text-sm" value={item.amount ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_e', 'projects', idx, 'amount', e.target.value)} /></td>
                  <td className="py-2.5 px-3"><select className="input-field text-sm" value={item.role ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_e', 'projects', idx, 'role', e.target.value)}><option value="">Select</option><option>PI</option><option>Co-PI</option></select></td>
                  <ProofUpload section="section_e" subSection="projects" idx={idx} item={item} uploadingFiles={uploadingFiles} onFileUpload={handleFileUpload} />
                  {!isReadonly && <td className="py-2.5 px-3"><button onClick={() => removeEntry('section_e', 'projects', idx)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={14} /></button></td>}
                </tr>
              ))}
            </TableShell>
            {!isReadonly && <button onClick={() => addEntry('section_e', 'projects')} className="btn-secondary text-sm mt-3"><Plus size={14} /> Add Project</button>}
          </div>
        )}

        {/* Student Development */}
        {activeTab === 'student' && (
          <div className="space-y-6 animate-fadeInUp">
            <SectionHeader icon={Users} title="Student Development" subtitle="Project mentoring & certifications (Max: 10 points)" />
            <div>
              <h3 className="font-medium text-slate-700 mb-3" style={{ fontSize: 'var(--text-sm)' }}>Project Mentoring <span className="text-slate-400 font-normal">(TRL Level * 0.5)</span></h3>
              <TableShell headers={['Event/Project', 'TRL Level (1-9)', 'Proof']} colWidths={['auto', '160px', '120px']} isReadonly={isReadonly}>
                {(sections.section_f?.mentoring || []).map((item, idx) => (
                  <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                    <td className="py-2.5 px-3"><input className="input-field text-sm" value={item.event ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_f', 'mentoring', idx, 'event', e.target.value)} /></td>
                    <td className="py-2.5 px-3"><input type="number" min="1" max="9" className="input-field text-sm" value={item.trl_level ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_f', 'mentoring', idx, 'trl_level', e.target.value)} /></td>
                    <ProofUpload section="section_f" subSection="mentoring" idx={idx} item={item} uploadingFiles={uploadingFiles} onFileUpload={handleFileUpload} />
                    {!isReadonly && <td className="py-2.5 px-3"><button onClick={() => removeEntry('section_f', 'mentoring', idx)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={14} /></button></td>}
                  </tr>
                ))}
              </TableShell>
              {!isReadonly && <button onClick={() => addEntry('section_f', 'mentoring')} className="btn-secondary text-sm mt-3"><Plus size={14} /> Add Entry</button>}
            </div>
            <div>
              <h3 className="font-medium text-slate-700 mb-3" style={{ fontSize: 'var(--text-sm)' }}>Student Certifications <span className="text-slate-400 font-normal">(&gt;10: 3pts, &gt;5: 2pts, else: 1pt)</span></h3>
              <TableShell headers={['Exam Type', 'Students Certified', 'Proof']} colWidths={['auto', '180px', '120px']} isReadonly={isReadonly}>
                {(sections.section_f?.certifications || []).map((item, idx) => (
                  <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                    <td className="py-2.5 px-3"><select className="input-field text-sm" value={item.exam_type ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_f', 'certifications', idx, 'exam_type', e.target.value)}><option value="">Select</option><option>NPTEL</option><option>GATE</option><option>Coursera</option><option>SWAYAM</option><option>Udemy</option><option>Certification Exam</option><option>Other</option></select></td>
                    <td className="py-2.5 px-3"><input type="number" className="input-field text-sm" value={item.students_certified ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_f', 'certifications', idx, 'students_certified', e.target.value)} /></td>
                    <ProofUpload section="section_f" subSection="certifications" idx={idx} item={item} uploadingFiles={uploadingFiles} onFileUpload={handleFileUpload} />
                    {!isReadonly && <td className="py-2.5 px-3"><button onClick={() => removeEntry('section_f', 'certifications', idx)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={14} /></button></td>}
                  </tr>
                ))}
              </TableShell>
              {!isReadonly && <button onClick={() => addEntry('section_f', 'certifications')} className="btn-secondary text-sm mt-3"><Plus size={14} /> Add Certification</button>}
            </div>
          </div>
        )}

        {/* Awards & Perception */}
        {activeTab === 'awards' && (
          <div className="space-y-5 animate-fadeInUp">
            <SectionHeader icon={Trophy} title="Awards & Perception" subtitle="Community connect, awards, and societal contributions (Max: 10 points)" />
            <TableShell headers={['Category', 'Activity', 'Points', 'Proof']} colWidths={['auto', 'auto', '80px', '120px']} isReadonly={isReadonly}>
              {(sections.section_g?.activities || []).map((item, idx) => (
                <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                  <td className="py-2.5 px-3"><select className="input-field text-sm" value={item.category ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_g', 'activities', idx, 'category', e.target.value)}><option value="">Select</option><option>Admission Drive</option><option>Resource Person</option><option>Award Received</option><option>Media Coverage</option><option>Social Media Academic</option><option>Community Service</option><option>Industry Interaction</option><option>Consultancy Work</option><option>Patent Filing</option><option>Book Publication</option><option>Editorial Board</option><option>Workshop Conducted</option><option>Other</option></select></td>
                  <td className="py-2.5 px-3"><input className="input-field text-sm" placeholder="Description" value={item.activity ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_g', 'activities', idx, 'activity', e.target.value)} /></td>
                  <td className="py-2.5 px-3"><input type="number" className="input-field text-sm" value={item.points ?? ''} disabled={isReadonly} onChange={(e) => updateEntry('section_g', 'activities', idx, 'points', e.target.value)} /></td>
                  <ProofUpload section="section_g" subSection="activities" idx={idx} item={item} uploadingFiles={uploadingFiles} onFileUpload={handleFileUpload} />
                  {!isReadonly && <td className="py-2.5 px-3"><button onClick={() => removeEntry('section_g', 'activities', idx)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={14} /></button></td>}
                </tr>
              ))}
            </TableShell>
            {!isReadonly && <button onClick={() => addEntry('section_g', 'activities')} className="btn-secondary text-sm mt-3"><Plus size={14} /> Add Activity</button>}
          </div>
        )}
      </div>

      {/* Sticky Action Bar */}
      {!isReadonly && (
        <div
          className="sticky bottom-0 z-40 flex flex-col sm:flex-row items-center gap-3 rounded-2xl border border-slate-100 px-5 py-4"
          style={{ background: 'rgba(248, 250, 252, 0.85)', backdropFilter: 'blur(12px)', boxShadow: '0 -4px 20px rgba(0,0,0,0.04)' }}
        >
          <button
            onClick={() => setAiOpen(!aiOpen)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${aiOpen ? 'bg-slate-700 text-white shadow-lg' : 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white hover:from-blue-600 hover:to-indigo-700 shadow-md hover:shadow-lg'}`}
          >
            <Sparkles size={16} /> AI Assistant
          </button>
          <div className="flex-1" />
          <button onClick={() => navigate('/appraisal/list')} className="btn-secondary">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary"><Save size={16} /> {saving ? 'Saving...' : 'Save Draft'}</button>
          <button onClick={handleSubmit} disabled={loading} className="btn-success"><Send size={16} /> {loading ? 'Submitting...' : 'Submit'}</button>
        </div>
      )}
      {isReadonly && (
        <div className="text-center rounded-2xl border border-slate-100 bg-slate-50/80 px-5 py-4" style={{ backdropFilter: 'blur(12px)' }}>
          <p className="text-slate-500" style={{ fontSize: 'var(--text-sm)' }}>This appraisal is <strong className="text-slate-700">{appraisalStatus}</strong> and cannot be edited.</p>
        </div>
      )}

      {/* AI Assistant */}
      {!isReadonly && <AIAssistant sections={sections} setSections={setSections} scores={scores} activeTab={activeTab} isOpen={aiOpen} onToggle={() => setAiOpen(!aiOpen)} />}
    </div>
  );
}
