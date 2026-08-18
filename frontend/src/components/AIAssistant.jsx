import { useState, useRef, useEffect, useCallback, memo } from 'react';
import { Sparkles, X, Send, Lightbulb, TrendingUp, FileText, Zap, ChevronRight, Bot, User, Copy, Check } from 'lucide-react';

const sectionMeta = {
  dept: { name: 'Dept. Responsibilities', max: 5, key: 'section_a', sub: 'departmental' },
  inst: { name: 'Institutional Responsibilities', max: 10, key: 'section_a', sub: 'institutional' },
  events: { name: 'Events Organized', max: 10, key: 'section_a', sub: 'conference_fdp' },
  prof: { name: 'Professional Development', max: 10, key: 'section_b', sub: null },
  academic: { name: 'Academic Results', max: 25, key: 'section_c', sub: 'subjects' },
  research: { name: 'Research & Publications', max: 20, key: 'section_d', sub: null },
  funded: { name: 'Funded Projects', max: 10, key: 'section_e', sub: 'projects' },
  student: { name: 'Student Development', max: 10, key: 'section_f', sub: null },
  awards: { name: 'Awards & Perception', max: 10, key: 'section_g', sub: 'activities' },
};

const deptActivities = ['Teaching', 'Lab', 'Exam Duty', 'Committee', 'Department Review', 'NAAC Prep', 'Accreditation', 'Event Coordination', 'Other'];
const instRoles = ['Placement Officer', 'IQAC Member', 'NCC/NSS Officer', 'Sports Officer', 'Cultural Coordinator', 'Library Incharge', 'Lab Incharge', 'Training & Placement', 'Anti-Ragging', 'Women Cell', 'Grievance Cell', 'Environmental Club', 'Innovation Cell', 'Startup Cell', 'Other'];
const eventTypes = ['Conference', 'FDP', 'Workshop', 'Seminar', 'Symposium', 'Webinar', 'Industry Meet', 'Guest Lecture'];
const qualTypes = ['PDF', 'PhD', 'GATE', 'NET', 'SET', 'CSIR', 'JRF', 'SRF', 'SLET', 'IES'];
const paperQuartiles = ['Q1', 'Q2', 'Q3', 'Q4', 'Scopus', 'Web of Science', 'UGC Listed'];
const authorshipTypes = ['First Author', 'Corresponding Author', 'Single Author', 'Co-Author', 'Lead Author', 'Contributing Author'];
const patentStatuses = ['Filed', 'Published', 'Granted', 'Commercialized', 'Under Examination', 'Provisional'];
const awardCategories = ['Admission Drive', 'Resource Person', 'Award Received', 'Media Coverage', 'Social Media Academic', 'Community Service', 'Industry Interaction', 'Consultancy Work', 'Patent Filing', 'Book Publication', 'Editorial Board', 'Workshop Conducted', 'Other'];
const certTypes = ['NPTEL', 'GATE', 'Coursera', 'SWAYAM', 'Udemy', 'Certification Exam', 'Other'];
const eventRoles = ['Coordinator', 'Member', 'Chair', 'Organizer', 'Presenter'];

function getEntryCount(sections, key, sub) {
  if (!sections[key]) return 0;
  if (Array.isArray(sub)) return sub.reduce((acc, s) => acc + (sections[key]?.[s]?.length || 0), 0);
  return sections[key]?.[sub]?.length || 0;
}

function analyzeScores(scores) {
  const tips = [];
  const sections = [
    { key: 'dept', name: 'Dept. Responsibilities', max: 5 },
    { key: 'inst', name: 'Institutional Responsibilities', max: 10 },
    { key: 'events', name: 'Events Organized', max: 10 },
    { key: 'prof', name: 'Professional Development', max: 10 },
    { key: 'academic', name: 'Academic Results', max: 25 },
    { key: 'research', name: 'Research & Publications', max: 20 },
    { key: 'funded', name: 'Funded Projects', max: 10 },
    { key: 'student', name: 'Student Development', max: 10 },
    { key: 'awards', name: 'Awards & Perception', max: 10 },
  ];

  const sorted = [...sections].sort((a, b) => (scores[a.key] || 0) / a.max - (scores[b.key] || 0) / b.max);
  const weakest = sorted[0];
  const weakestPct = ((scores[weakest.key] || 0) / weakest.max) * 100;

  if (weakestPct === 0) {
    tips.push({ type: 'critical', text: `${weakest.name} has zero entries. Adding even 1-2 items could boost your score significantly.` });
  } else if (weakestPct < 30) {
    tips.push({ type: 'warning', text: `${weakest.name} is your weakest area (${weakestPct.toFixed(0)}%). Consider adding more entries here.` });
  }

  const strong = sorted[sorted.length - 1];
  const strongPct = ((scores[strong.key] || 0) / strong.max) * 100;
  if (strongPct >= 80) {
    tips.push({ type: 'success', text: `Great work on ${strong.name}! (${strongPct.toFixed(0)}% of max)` });
  }

  const total = scores.total || 0;
  if (total === 0) {
    tips.push({ type: 'info', text: 'Start filling in your achievements. Even a few entries will give you a baseline score.' });
  } else if (total < 30) {
    tips.push({ type: 'warning', text: `Your total score is ${total.toFixed(1)}/100. Focus on sections with zero or low scores.` });
  } else if (total < 60) {
    tips.push({ type: 'info', text: `Score: ${total.toFixed(1)}/100. You're making progress! Target the weakest sections next.` });
  } else if (total < 80) {
    tips.push({ type: 'success', text: `Score: ${total.toFixed(1)}/100. Solid performance! A few more entries could push you above 80.` });
  } else {
    tips.push({ type: 'success', text: `Excellent score of ${total.toFixed(1)}/100! Make sure all entries have proofs attached.` });
  }

  const zeroSections = sections.filter(s => (scores[s.key] || 0) === 0);
  if (zeroSections.length > 0) {
    tips.push({ type: 'info', text: `Sections with no score yet: ${zeroSections.map(s => s.name).join(', ')}.` });
  }

  return tips;
}

function getSectionSuggestions(activeTab, sections) {
  const suggestions = [];

  switch (activeTab) {
    case 'dept': {
      const items = sections.section_a?.departmental || [];
      if (items.length === 0) {
        suggestions.push({ title: 'Add Teaching Responsibilities', desc: 'Include subjects taught, lab sessions handled, and exam duties performed.', action: { type: 'addEntry', section: 'section_a', subSection: 'departmental', defaults: { semester: 'Odd', activity: 'Subject teaching and lab sessions', responsibility_type: 'Teaching', points: 3 } } });
        suggestions.push({ title: 'NAAC Preparation', desc: 'Document your contribution to NAAC accreditation preparation activities.', action: { type: 'addEntry', section: 'section_a', subSection: 'departmental', defaults: { semester: 'Even', activity: 'NAAC documentation and data compilation', responsibility_type: 'NAAC Prep', points: 3 } } });
      }
      if (!items.some(i => i.responsibility_type === 'Exam Duty')) {
        suggestions.push({ title: 'Add Exam Duty', desc: 'Include examinvigilation, paper setting, or evaluation duties.', action: { type: 'addEntry', section: 'section_a', subSection: 'departmental', defaults: { semester: 'Odd', activity: 'University exam invigilation and answer script evaluation', responsibility_type: 'Exam Duty', points: 2 } } });
      }
      if (!items.some(i => i.responsibility_type === 'Committee')) {
        suggestions.push({ title: 'Add Committee Work', desc: 'Department committees like curriculum, timetable, or event committees.', action: { type: 'addEntry', section: 'section_a', subSection: 'departmental', defaults: { semester: 'Even', activity: 'Member - Department Academic Committee', responsibility_type: 'Committee', points: 1 } } });
      }
      break;
    }
    case 'inst': {
      const items = sections.section_a?.institutional || [];
      if (items.length === 0) {
        suggestions.push({ title: 'Add IQAC Membership', desc: 'Institutional Quality Assurance Cell participation.', action: { type: 'addEntry', section: 'section_a', subSection: 'institutional', defaults: { role: 'IQAC Member', description: 'Active participation in IQAC meetings and quality initiatives', points: 3 } } });
        suggestions.push({ title: 'Add Anti-Ragging Duty', desc: 'Anti-Ragging Committee or Squad membership.', action: { type: 'addEntry', section: 'section_a', subSection: 'institutional', defaults: { role: 'Anti-Ragging', description: 'Anti-ragging squad member, conducting awareness sessions', points: 2 } } });
      }
      if (!items.some(i => i.role === 'Placement Officer' || i.role === 'Training & Placement')) {
        suggestions.push({ title: 'Training & Placement Role', desc: 'If involved in placements, this role earns 5 points.', action: { type: 'addEntry', section: 'section_a', subSection: 'institutional', defaults: { role: 'Training & Placement', description: 'Coordinating campus recruitment drives and student training', points: 5 } } });
      }
      break;
    }
    case 'events': {
      const items = sections.section_a?.conference_fdp || [];
      if (items.length === 0) {
        suggestions.push({ title: 'Add FDP Participation', desc: 'Faculty Development Programs you organized or attended.', action: { type: 'addEntry', section: 'section_a', subSection: 'conference_fdp', defaults: { event_type: 'FDP', role: 'Coordinator', name: 'Faculty Development Program on Modern Teaching Methods', with_funding: '1', points: 3 } } });
        suggestions.push({ title: 'Add Workshop/Seminar', desc: 'Workshops or seminars organized at department/institution level.', action: { type: 'addEntry', section: 'section_a', subSection: 'conference_fdp', defaults: { event_type: 'Workshop', role: 'Organizer', name: 'Workshop on Research Methodology', with_funding: '', points: 2 } } });
      }
      if (!items.some(i => i.with_funding === '1')) {
        suggestions.push({ title: 'Add Funded Event', desc: 'Events with funding earn +1 bonus point each.', action: { type: 'addEntry', section: 'section_a', subSection: 'conference_fdp', defaults: { event_type: 'Conference', role: 'Coordinator', name: 'National Conference on Emerging Trends in Engineering', with_funding: '1', points: 4 } } });
      }
      break;
    }
    case 'prof': {
      const quals = sections.section_b?.qualifications || [];
      const fdps = sections.section_b?.fdp_courses || [];
      if (quals.length === 0 && fdps.length === 0) {
        suggestions.push({ title: 'Add FDP Course', desc: 'Faculty Development Programs or online courses completed.', action: { type: 'addEntry', section: 'section_b', subSection: 'fdp_courses', defaults: { title: 'FDP on Outcome-Based Education', organizer: 'NPTEL/AICTE', duration_days: 7 } } });
        suggestions.push({ title: 'Add Qualification', desc: 'Professional qualifications like PhD, GATE, NET, etc.', action: { type: 'addEntry', section: 'section_a', subSection: 'qualifications', defaults: {} } });
      }
      if (fdps.length < 3) {
        suggestions.push({ title: 'Add More FDP Courses', desc: 'Each course ≥5 days = 2pts, <5 days = 1pt. Aim for 3+ courses.', action: { type: 'addEntry', section: 'section_b', subSection: 'fdp_courses', defaults: { title: 'Online Course on Data Science', organizer: 'Coursera/SWAYAM', duration_days: 6 } } });
      }
      if (!quals.some(i => i.type === 'PhD' || i.type === 'PDF')) {
        suggestions.push({ title: 'Add PhD/PDF if applicable', desc: 'PhD or Post-Doctoral Fellowship earns 5 points each.', action: { type: 'addEntry', section: 'section_b', subSection: 'qualifications', defaults: {} } });
      }
      break;
    }
    case 'academic': {
      const items = sections.section_c?.subjects || [];
      if (items.length === 0) {
        suggestions.push({ title: 'Add Subject Results', desc: 'Enter student pass percentages for each subject you taught.', action: { type: 'addEntry', section: 'section_c', subSection: 'subjects', defaults: { course: 'Subject Name', course_type: 'T/L', students_registered: 60, students_passed: 54 } } });
      }
      if (items.length < 4) {
        suggestions.push({ title: 'Add More Subjects', desc: 'Score is normalized as (Total/4) * 2.5. Adding 4+ subjects maximizes this section.', action: { type: 'addEntry', section: 'section_c', subSection: 'subjects', defaults: { course: 'Another Subject', course_type: 'T/PA', students_registered: 50, students_passed: 45 } } });
      }
      const lowPass = items.filter(i => {
        const reg = parseFloat(i.students_registered) || 0;
        const passed = parseFloat(i.students_passed) || 0;
        return reg > 0 && (passed / reg) < 0.7;
      });
      if (lowPass.length > 0) {
        suggestions.push({ type: 'warning', title: 'Low Pass Rate Alert', desc: `${lowPass.length} subject(s) have pass rate below 70%. This significantly impacts your academic score.` });
      }
      break;
    }
    case 'research': {
      const papers = sections.section_d?.papers || [];
      const patents = sections.section_d?.patents || [];
      const citations = parseFloat(sections.section_d?.citation_count) || 0;
      if (papers.length === 0 && patents.length === 0) {
        suggestions.push({ title: 'Add Research Paper', desc: 'Journal publications in Q1/Q2 quartiles earn the highest points.', action: { type: 'addEntry', section: 'section_d', subSection: 'papers', defaults: { title: 'Research Paper Title', quartile: 'Q2', authorship: 'First Author' } } });
        suggestions.push({ title: 'Add Patent', desc: 'Filed patents earn 2pts, Granted patents earn 5pts.', action: { type: 'addEntry', section: 'section_d', subSection: 'patents', defaults: { title: 'Innovation Title', status: 'Filed' } } });
      }
      if (papers.length > 0 && !papers.some(i => i.quartile === 'Q1')) {
        suggestions.push({ title: 'Target Q1 Journals', desc: 'Q1 quartile papers earn 5 points. Consider submitting to high-impact journals.', action: null });
      }
      if (citations === 0 && papers.length > 0) {
        suggestions.push({ title: 'Add Citation Count', desc: 'Citations are counted as (Count/3) * 2, max 5pts. Update your Google Scholar citations.', action: null });
      }
      break;
    }
    case 'funded': {
      const items = sections.section_e?.projects || [];
      if (items.length === 0) {
        suggestions.push({ title: 'Add Funded Project', desc: 'Research grants from DST, AICTE, UGC, or industry consulting.', action: { type: 'addEntry', section: 'section_e', subSection: 'projects', defaults: { title: 'Project Title', agency: 'DST/AICTE/UGC', amount: 500000, role: 'PI' } } });
      }
      if (items.length > 0 && !items.some(i => i.role === 'PI')) {
        suggestions.push({ title: 'Apply as PI', desc: 'Principal Investigators earn full points. Co-PIs earn half.', action: null });
      }
      if (items.every(i => (parseFloat(i.amount) || 0) < 500000)) {
        suggestions.push({ title: 'Target Higher Funding', desc: 'Projects ≥10L earn 5pts, ≥5L earn 3pts. Apply for larger grants.', action: null });
      }
      break;
    }
    case 'student': {
      const mentoring = sections.section_f?.mentoring || [];
      const certs = sections.section_f?.certifications || [];
      if (mentoring.length === 0 && certs.length === 0) {
        suggestions.push({ title: 'Add Project Mentoring', desc: 'Guide student projects and document TRL levels achieved.', action: { type: 'addEntry', section: 'section_f', subSection: 'mentoring', defaults: { event: 'Student Project Guidance - Final Year', trl_level: 5 } } });
        suggestions.push({ title: 'Add Student Certifications', desc: 'Students certified in NPTEL, GATE, Coursera, etc.', action: { type: 'addEntry', section: 'section_f', subSection: 'certifications', defaults: { exam_type: 'NPTEL', students_certified: 12 } } });
      }
      if (certs.length > 0 && certs.every(i => (parseFloat(i.students_certified) || 0) <= 5)) {
        suggestions.push({ title: 'Increase Certification Numbers', desc: 'More than 10 students certified = 3pts vs 1pt for ≤5 students.', action: null });
      }
      break;
    }
    case 'awards': {
      const items = sections.section_g?.activities || [];
      if (items.length === 0) {
        suggestions.push({ title: 'Add Community Service', desc: 'Community outreach, social initiatives, or industry interactions.', action: { type: 'addEntry', section: 'section_g', subSection: 'activities', defaults: { category: 'Community Service', activity: 'Community outreach and social service activities', points: 2 } } });
        suggestions.push({ title: 'Add Workshop Conducted', desc: 'Workshops you conducted for students or faculty.', action: { type: 'addEntry', section: 'section_g', subSection: 'activities', defaults: { category: 'Workshop Conducted', activity: 'Technical workshop for students', points: 3 } } });
      }
      if (!items.some(i => i.category === 'Consultancy Work')) {
        suggestions.push({ title: 'Add Consultancy Work', desc: 'Industry consultancy earns 4 points - one of the highest in this section.', action: { type: 'addEntry', section: 'section_g', subSection: 'activities', defaults: { category: 'Consultancy Work', activity: 'Technical consultancy for industry partner', points: 4 } } });
      }
      break;
    }
    default:
      break;
  }

  return suggestions;
}

function generateDescription(category, context) {
  const templates = {
    dept: {
      Teaching: `Conducted ${context.subject || 'multiple'} theory and lab sessions for ${context.semester || 'the academic year'} semester, ensuring comprehensive coverage of ${context.topic || 'course'} curriculum with practical demonstrations and student assessments.`,
      Lab: `Handled ${context.labName || 'laboratory'} sessions with ${context.students || '60+'} students, maintaining safety protocols and ensuring hands-on learning outcomes aligned with ${context.department || 'department'} objectives.`,
      'Exam Duty': `Performed university examination duties including ${context.dutyType || 'invigilation, answer script evaluation, and result compilation'} for ${context.semester || 'the semester'} examinations.`,
      Committee: `Active member of ${context.committeeName || 'Department Academic Committee'}, contributing to ${context.contribution || 'curriculum development, timetable planning, and academic policy discussions'}.`,
      'Department Review': `Participated in department-level review meetings, contributing to ${context.reviewType || 'academic performance analysis, curriculum feedback, and improvement planning'}.`,
      'NAAC Prep': `Contributed to NAAC accreditation preparation by ${context.naacTask || 'compiling documentation, analyzing learning outcomes, and preparing指标 evidence documents'}.`,
      Accreditation: `Supported ${context.accreditationType || 'NBA/NAAC'} accreditation process through ${context.task || 'data collection, report preparation, and evidence compilation'}.`,
      'Event Coordination': `Coordinated department-level ${context.eventType || 'technical events'} with ${context.participants || '100+'} participants, managing logistics and ensuring successful execution.`,
    },
    inst: {
      'Placement Officer': `Managed campus placement activities, coordinating with ${context.companies || '20+'} companies and facilitating placements for ${context.studentsPlaced || '150+'} students with ${context.placementRate || '85%+'} placement rate.`,
      'IQAC Member': `Actively participated in IQAC meetings and quality assurance initiatives, contributing to ${context.initiatives || 'institutional assessment, quality指标 development, and accreditation preparations'}.`,
      'NCC/NSS Officer': `Led NCC/NSS activities with ${context.cadets || '100+'} cadets/volunteers, organizing ${context.events || 'community service camps, leadership training, and national integration programs'}.`,
      'Sports Officer': `Organized inter-college and intra-college sports tournaments with ${context.participants || '200+'} participants across ${context.sports || '10+'} disciplines.`,
    },
    events: {
      Conference: `Organized ${context.funded ? 'funded ' : ''}national/international conference on "${context.title || 'Emerging Trends'}" with ${context.participants || '100+'} delegates and ${context.papers || '50+'} paper presentations.`,
      FDP: `Coordinated ${context.funded ? 'funded ' : ''}Faculty Development Program on "${context.title || 'Modern Pedagogy'}" with ${context.duration || '7-day'} duration and ${context.participants || '40+'} faculty participants.`,
      Workshop: `Organized hands-on workshop on "${context.title || 'Technical Skills'}" with ${context.participants || '50+'} participants, featuring ${context.speakers || 'industry experts'} as resource persons.`,
      Seminar: `Conducted seminar on "${context.title || 'Recent Advances'}" with participation from ${context.participants || '60+'} faculty and students from ${context.institutions || 'multiple'} institutions.`,
    },
    research: {
      paper: `Published research paper "${context.title || 'Research Article'}" in ${context.quartile || 'Q2'} quartile journal with ${context.impact || 'significant'} impact in the field of ${context.field || 'the discipline'}.`,
      patent: `Filed/Published patent for "${context.title || 'Innovation'}" in ${context.status || ' Filed'} status, contributing to ${context.domain || 'institutional'} intellectual property portfolio.`,
    },
    academic: {
      subject: `Taught ${context.course || 'subject'} to ${context.registered || '60'} students with ${context.passRate || '90%'} pass rate, implementing ${context.methodology || 'innovative teaching methodologies and continuous assessment'}.`,
    },
    funded: {
      project: `Principal Investigator/Co-PI for ${context.fundingType || 'funded'} project "${context.title || 'Research Project'}" sanctioned by ${context.agency || 'DST/AICTE'} with a grant of Rs. ${context.amount || '5,00,000'}/-.`,
    },
    student: {
      mentoring: `Guided ${context.students || '10+'} student projects at TRL Level ${context.trl || '5'}, focusing on ${context.domain || 'practical applications and innovation'}.`,
      certification: `Facilitated ${context.students || '12'} students to achieve ${context.examType || 'NPTEL'} certification with ${context.successRate || '85%+'} completion rate.`,
    },
    awards: {
      'Community Service': `Led community service initiative ${context.name || 'reaching out to local communities'} with ${context.impact || 'measurable social impact'}.`,
      'Consultancy Work': `Provided technical consultancy to ${context.client || 'industry partner'} for ${context.project || 'project'} valued at Rs. ${context.amount || '2,00,000'}/-.`,
      'Workshop Conducted': `Conducted ${context.duration || '2-day'} workshop on "${context.title || 'Technical Topic'}" with ${context.participants || '30+'} participants and ${context.feedback || 'positive'} feedback.`,
      'Award Received': `Received ${context.awardName || 'Best Paper/Best Faculty'} award at ${context.event || 'national level conference/competition'} for ${context.achievement || 'excellence in research/teaching'}.`,
    },
  };

  const sectionTemplates = templates[context.section] || {};
  return sectionTemplates[category] || `Completed ${category} activity with documented contributions and achievements for the academic year.`;
}

function quickActions(activeTab, sections, scores) {
  const actions = [
    { id: 'analyze', label: 'Analyze My Score', icon: TrendingUp, color: '#3b82f6' },
    { id: 'suggest', label: 'Get Suggestions', icon: Lightbulb, color: '#f59e0b' },
    { id: 'fill', label: 'Quick Fill Empty', icon: Zap, color: '#10b981' },
  ];

  if (activeTab) {
    actions.push({ id: 'describe', label: 'Generate Description', icon: FileText, color: '#8b5cf6' });
  }

  return actions;
}

const MessageBubble = memo(function MessageBubble({ msg, onCopy }) {
  const [copied, setCopied] = useState(false);
  const isAI = msg.role === 'ai';

  const handleCopy = () => {
    navigator.clipboard.writeText(msg.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`flex gap-2.5 ${isAI ? '' : 'flex-row-reverse'} animate-fadeInUp`}>
      <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${isAI ? 'bg-gradient-to-br from-blue-500 to-indigo-600' : 'bg-slate-200'}`}>
        {isAI ? <Bot size={14} className="text-white" /> : <User size={14} className="text-slate-600" />}
      </div>
      <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 ${isAI ? 'bg-slate-50 border border-slate-100' : 'bg-primary-500 text-white'}`}>
        <p className={`text-sm leading-relaxed whitespace-pre-line ${isAI ? 'text-slate-700' : 'text-white'}`}>{msg.text}</p>
        {msg.suggestions && msg.suggestions.length > 0 && (
          <div className="mt-2.5 space-y-1.5">
            {msg.suggestions.map((s, i) => (
              s.action ? (
                <button key={i} onClick={() => s.action && msg.onApply(s.action)} className="w-full text-left p-2 rounded-xl bg-white border border-slate-100 hover:border-primary-200 hover:bg-primary-50/50 transition-all group">
                  <p className="text-xs font-semibold text-slate-700 group-hover:text-primary-700">{s.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{s.desc}</p>
                </button>
              ) : (
                <div key={i} className="p-2 rounded-xl bg-white border border-slate-100">
                  <p className="text-xs font-semibold text-slate-700">{s.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{s.desc}</p>
                </div>
              )
            ))}
          </div>
        )}
        {msg.actions && msg.actions.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {msg.actions.map((a, i) => (
              <button key={i} onClick={a.onClick} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-100 hover:border-primary-200 hover:bg-primary-50 transition-all text-slate-600 hover:text-primary-700">
                <a.icon size={12} style={{ color: a.color }} /> {a.label}
              </button>
            ))}
          </div>
        )}
        {isAI && (
          <button onClick={handleCopy} className="mt-1.5 flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 transition-colors">
            {copied ? <Check size={10} /> : <Copy size={10} />} {copied ? 'Copied' : 'Copy'}
          </button>
        )}
      </div>
    </div>
  );
});

export default function AIAssistant({ sections, setSections, scores, activeTab, isOpen, onToggle }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  const addMessage = useCallback((role, text, extra = {}) => {
    setMessages(prev => [...prev, { id: Date.now() + Math.random(), role, text, ...extra }]);
  }, []);

  const simulateTyping = useCallback((callback, delay = 600) => {
    setIsThinking(true);
    setTimeout(() => { setIsThinking(false); callback(); }, delay);
  }, []);

  const applySuggestion = useCallback((action) => {
    if (!action || action.type !== 'addEntry') return;
    setSections(prev => {
      const updated = { ...prev };
      if (!updated[action.section]) updated[action.section] = {};
      if (!updated[action.section][action.subSection]) updated[action.section][action.subSection] = [];
      return { ...updated, [action.section]: { ...updated[action.section], [action.subSection]: [...(updated[action.section][action.subSection] || []), { ...action.defaults }] } };
    });
    addMessage('user', `Added: ${action.defaults.activity || action.defaults.title || action.defaults.role || action.defaults.category || 'New entry'}`);
    simulateTyping(() => {
      addMessage('ai', 'Entry added successfully! You can edit the details in the form. The AI has pre-filled sensible defaults based on your section.');
    });
  }, [setSections, addMessage, simulateTyping]);

  const handleQuickAction = useCallback((actionId) => {
    switch (actionId) {
      case 'analyze': {
        addMessage('user', 'Analyze my appraisal score');
        simulateTyping(() => {
          const tips = analyzeScores(scores);
          const total = scores.total || 0;
          let text = `Score Analysis\n━━━━━━━━━━━━━\n`;
          text += `Total: ${total.toFixed(1)} / 100\n\n`;
          const sectionKeys = ['dept', 'inst', 'events', 'prof', 'academic', 'research', 'funded', 'student', 'awards'];
          sectionKeys.forEach(k => {
            const s = sectionMeta[k];
            const val = scores[k] || 0;
            const pct = ((val / s.max) * 100).toFixed(0);
            const bar = pct >= 70 ? '🟢' : pct >= 30 ? '🟡' : '🔴';
            text += `${bar} ${s.name}: ${val.toFixed(1)}/${s.max} (${pct}%)\n`;
          });
          text += `\nRecommendations:\n`;
          tips.forEach(t => { text += `• ${t.text}\n`; });
          addMessage('ai', text);
        });
        break;
      }
      case 'suggest': {
        addMessage('user', 'What should I add next?');
        simulateTyping(() => {
          const suggestions = getSectionSuggestions(activeTab, sections);
          if (suggestions.length === 0) {
            addMessage('ai', `Great job! You have good coverage in ${sectionMeta[activeTab]?.name || 'this section'}. Consider reviewing your entries for accuracy and adding proofs.`, { actions: quickActions(activeTab, sections, scores).filter(a => a.id !== 'suggest').map(a => ({ ...a, onClick: () => handleQuickAction(a.id) })) });
          } else {
            addMessage('ai', `Here are smart suggestions for ${sectionMeta[activeTab]?.name || 'your form'}:`, { suggestions: suggestions.map(s => ({ ...s, action: s.action ? { ...s.action } : null })), onApply: applySuggestion });
          }
        });
        break;
      }
      case 'fill': {
        addMessage('user', 'Auto-fill empty sections');
        simulateTyping(() => {
          const filled = [];
          const tab = activeTab || 'dept';
          const meta = sectionMeta[tab];
          if (!meta) { addMessage('ai', 'Select a section tab first to auto-fill.'); return; }
          const suggestions = getSectionSuggestions(tab, sections).filter(s => s.action);
          if (suggestions.length === 0) {
            addMessage('ai', `${meta.name} already has entries. Try the "Get Suggestions" button for improvement ideas.`);
            return;
          }
          const first = suggestions[0];
          setSections(prev => {
            const updated = { ...prev };
            if (!updated[first.action.section]) updated[first.action.section] = {};
            if (!updated[first.action.section][first.action.subSection]) updated[first.action.section][first.action.subSection] = [];
            return { ...updated, [first.action.section]: { ...updated[first.action.section], [first.action.subSection]: [...(updated[first.action.section][first.action.subSection] || []), { ...first.action.defaults }] } };
          });
          filled.push(first.title);
          addMessage('ai', `Auto-filled: ${first.title}\n\n${first.desc}\n\nTip: Edit the entry to add your specific details. Use "Quick Fill" again to add more entries.`);
        });
        break;
      }
      case 'describe': {
        addMessage('user', 'Generate a professional description');
        simulateTyping(() => {
          const meta = sectionMeta[activeTab];
          if (!meta) { addMessage('ai', 'Select a section tab first.'); return; }
          const items = meta.sub ? (sections[meta.key]?.[meta.sub] || []) : [];
          if (items.length === 0) {
            addMessage('ai', `Add at least one entry in ${meta.name} first, then I can generate a professional description for it.`);
            return;
          }
          const last = items[items.length - 1];
          const category = last.responsibility_type || last.role || last.event_type || last.type || last.category || last.course_type || last.quartile || last.status || last.exam_type || 'activity';
          const desc = generateDescription(category, { section: activeTab, ...last });
          addMessage('ai', `Generated Description:\n\n"${desc}"\n\nYou can copy this and paste it into the relevant field.`, { actions: [{ icon: Copy, label: 'Copy to Clipboard', color: '#3b82f6', onClick: () => { navigator.clipboard.writeText(desc); addMessage('ai', 'Description copied to clipboard!'); } }] });
        });
        break;
      }
      default:
        break;
    }
  }, [activeTab, sections, scores, addMessage, simulateTyping, applySuggestion, setSections]);

  const handleSend = useCallback(() => {
    if (!input.trim()) return;
    const query = input.trim().toLowerCase();
    setInput('');
    addMessage('user', input.trim());

    simulateTyping(() => {
      if (query.includes('score') || query.includes('analyze') || query.includes('performance') || query.includes('report')) {
        handleQuickAction('analyze');
      } else if (query.includes('suggest') || query.includes('improve') || query.includes('tip') || query.includes('advice') || query.includes('what should') || query.includes('next')) {
        handleQuickAction('suggest');
      } else if (query.includes('fill') || query.includes('auto') || query.includes('add')) {
        handleQuickAction('fill');
      } else if (query.includes('description') || query.includes('write') || query.includes('generate') || query.includes('draft')) {
        handleQuickAction('describe');
      } else if (query.includes('help') || query.includes('what can')) {
        addMessage('ai', `I can help you with:\n\n📊 Analyze Score - Get a detailed breakdown of your appraisal score\n💡 Get Suggestions - Smart recommendations for current section\n⚡ Quick Fill - Auto-add entries with sensible defaults\n📝 Generate Description - Create professional descriptions for activities\n\nOr ask me anything about your appraisal form!`, { actions: quickActions(activeTab, sections, scores).map(a => ({ ...a, onClick: () => handleQuickAction(a.id) })) });
      } else if (query.includes('hello') || query.includes('hi') || query.includes('hey')) {
        addMessage('ai', `Hello! I'm your AI appraisal assistant. I can help you:\n\n• Analyze your current score\n• Suggest entries to improve your score\n• Auto-fill sections with smart defaults\n• Generate professional descriptions\n\nTry the quick action buttons or ask me anything!`, { actions: quickActions(activeTab, sections, scores).map(a => ({ ...a, onClick: () => handleQuickAction(a.id) })) });
      } else {
        const meta = sectionMeta[activeTab];
        addMessage('ai', `I'm not sure how to help with that specific query. Here's what I can do:\n\n${meta ? `You're currently on: ${meta.name}` : ''}\n\nTry:\n• "Analyze my score"\n• "Suggest improvements"\n• "Generate description"\n• "Help" for full options`, { actions: quickActions(activeTab, sections, scores).map(a => ({ ...a, onClick: () => handleQuickAction(a.id) })) });
      }
    });
  }, [input, activeTab, sections, scores, addMessage, simulateTyping, handleQuickAction]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  return (
    <>
      {/* Panel */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 z-50 w-[380px] max-w-[calc(100vw-3rem)] rounded-2xl border border-slate-200 overflow-hidden animate-fadeInUp" style={{ background: 'rgba(255,255,255,0.97)', backdropFilter: 'blur(20px)', boxShadow: '0 25px 60px rgba(0,0,0,0.15), 0 0 0 1px rgba(0,0,0,0.05)' }}>
          {/* Header */}
          <div className="px-5 py-4 border-b border-slate-100" style={{ background: 'linear-gradient(135deg, rgba(59,130,246,0.05), rgba(139,92,246,0.05))' }}>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
                <Sparkles size={16} className="text-white" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 text-sm">AI Assistant</h3>
                <p className="text-xs text-slate-400">Ask me anything about your appraisal</p>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="px-4 py-3 border-b border-slate-50 flex gap-2 overflow-x-auto">
            {quickActions(activeTab, sections, scores).map(a => (
              <button key={a.id} onClick={() => handleQuickAction(a.id)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-slate-100 hover:border-slate-200 transition-all whitespace-nowrap bg-white hover:shadow-sm" style={{ color: a.color }}>
                <a.icon size={12} /> {a.label}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="px-4 py-4 space-y-3 overflow-y-auto" style={{ height: '320px' }}>
            {messages.length === 0 && (
              <div className="text-center py-8">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center mx-auto mb-3">
                  <Bot size={24} className="text-blue-500" />
                </div>
                <p className="text-sm font-medium text-slate-600">How can I help you today?</p>
                <p className="text-xs text-slate-400 mt-1">Try the quick actions above or ask a question</p>
              </div>
            )}
            {messages.map(msg => (
              <MessageBubble key={msg.id} msg={msg} />
            ))}
            {isThinking && (
              <div className="flex gap-2.5">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
                  <Bot size={14} className="text-white" />
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3">
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="px-4 py-3 border-t border-slate-100 bg-white/50">
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about your appraisal..."
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-700 placeholder-slate-400 outline-none focus:border-primary-300 focus:ring-2 focus:ring-primary-100 transition-all"
              />
              <button onClick={handleSend} disabled={!input.trim()} className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white hover:shadow-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed">
                <Send size={14} />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
