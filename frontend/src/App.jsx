import { useState, useEffect, Component } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import AppraisalForm from './pages/AppraisalForm';
import AppraisalList from './pages/AppraisalList';
import AppraisalDetail from './pages/AppraisalDetail';
import ApprovalPage from './pages/ApprovalPage';
import Analytics from './pages/Analytics';
import StaffManagement from './pages/StaffManagement';
import Reports from './pages/Reports';
import Documents from './pages/Documents';
import Gallery from './pages/Gallery';
import AuditLogs from './pages/AuditLogs';
import AcademicYears from './pages/AcademicYears';
import Layout from './components/Layout';
import ConnectionError, { ConnectionBanner } from './components/ConnectionError';
import { AlertTriangle, RefreshCw } from 'lucide-react';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen px-4 bg-slate-900">
          <div className="w-20 h-20 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-6">
            <AlertTriangle size={40} className="text-red-400" />
          </div>
          <h2 className="text-xl font-bold text-slate-200 mb-2">Something went wrong</h2>
          <p className="text-sm text-slate-400 text-center max-w-md mb-6">
            {this.state.error?.message || 'An unexpected error occurred while loading the application.'}
          </p>
          <button
            onClick={() => { this.setState({ hasError: false, error: null }); window.location.reload(); }}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors shadow-lg shadow-blue-500/20"
          >
            <RefreshCw size={16} />
            Reload Application
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, role, loading } = useAuth();

  if (loading) {
    return <div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to="/dashboard" />;
  }

  return children;
};

function AppRoutes() {
  const { isAuthenticated } = useAuth();
  const [connectionError, setConnectionError] = useState(null);
  const [fatalError, setFatalError] = useState(null);

  useEffect(() => {
    const handler = (event) => {
      setConnectionError(event.detail?.message);
    };
    window.addEventListener('api:connection-error', handler);
    return () => window.removeEventListener('api:connection-error', handler);
  }, []);

  useEffect(() => {
    const handleGlobalError = (event) => {
      if (event.error?.message?.includes('NetworkError') ||
          event.error?.message?.includes('Failed to fetch') ||
          event.message?.includes('NetworkError')) {
        setConnectionError('Network connection lost. Please check your connection.');
      }
    };
    window.addEventListener('error', handleGlobalError);
    window.addEventListener('unhandledrejection', handleGlobalError);
    return () => {
      window.removeEventListener('error', handleGlobalError);
      window.removeEventListener('unhandledrejection', handleGlobalError);
    };
  }, []);

  if (fatalError) {
    return <ConnectionBanner message={fatalError} onRetry={() => { setFatalError(null); window.location.reload(); }} />;
  }

  return (
    <>
      {connectionError && <ConnectionError message={connectionError} />}
      <Routes>
        <Route path="/login" element={isAuthenticated ? <Navigate to="/dashboard" /> : <Login />} />
        <Route path="/" element={<Navigate to="/dashboard" />} />

        <Route path="/dashboard" element={<ProtectedRoute><Layout><Dashboard /></Layout></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Layout><Profile /></Layout></ProtectedRoute>} />
        <Route path="/appraisal/new" element={<ProtectedRoute allowedRoles={['Faculty']}><Layout><AppraisalForm /></Layout></ProtectedRoute>} />
        <Route path="/appraisal/edit/:id" element={<ProtectedRoute allowedRoles={['Faculty']}><Layout><AppraisalForm /></Layout></ProtectedRoute>} />
        <Route path="/appraisal/list" element={<ProtectedRoute><Layout><AppraisalList /></Layout></ProtectedRoute>} />
        <Route path="/appraisal/:id" element={<ProtectedRoute><Layout><AppraisalDetail /></Layout></ProtectedRoute>} />
        <Route path="/approval" element={<ProtectedRoute allowedRoles={['HOD', 'IQAC', 'Dean', 'Principal']}><Layout><ApprovalPage /></Layout></ProtectedRoute>} />
        <Route path="/analytics" element={<ProtectedRoute allowedRoles={['HOD', 'IQAC', 'Dean', 'Principal', 'Admin']}><Layout><Analytics /></Layout></ProtectedRoute>} />
        <Route path="/staff" element={<ProtectedRoute allowedRoles={['Admin']}><Layout><StaffManagement /></Layout></ProtectedRoute>} />
        <Route path="/academic-years" element={<ProtectedRoute allowedRoles={['Admin']}><Layout><AcademicYears /></Layout></ProtectedRoute>} />
        <Route path="/reports" element={<ProtectedRoute><Layout><Reports /></Layout></ProtectedRoute>} />
        <Route path="/documents" element={<ProtectedRoute><Layout><Documents /></Layout></ProtectedRoute>} />
        <Route path="/gallery" element={<ProtectedRoute><Layout><Gallery /></Layout></ProtectedRoute>} />
        <Route path="/audit-logs" element={<ProtectedRoute allowedRoles={['Admin']}><Layout><AuditLogs /></Layout></ProtectedRoute>} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <Router>
      <ErrorBoundary>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ErrorBoundary>
    </Router>
  );
}
