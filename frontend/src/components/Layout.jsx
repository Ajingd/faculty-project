import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { staffAPI } from '../services/api';
import {
  LayoutDashboard, User, FileText, CheckSquare, BarChart3, Users, FileBarChart,
  Menu, X, LogOut, ChevronDown, Bell, Check, GalleryHorizontalEnd, ClipboardList, Calendar
} from 'lucide-react';

const menuItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard', roles: ['Faculty', 'HOD', 'IQAC', 'Dean', 'Principal', 'Admin'] },
  { icon: User, label: 'Profile', path: '/profile', roles: ['Faculty', 'HOD', 'IQAC', 'Dean', 'Principal', 'Admin'] },
  { icon: FileText, label: 'Appraisal Form', path: '/appraisal/new', roles: ['Faculty'] },
  { icon: FileText, label: 'My Appraisals', path: '/appraisal/list', roles: ['Faculty'] },
  { icon: FileText, label: 'All Appraisals', path: '/appraisal/list', roles: ['HOD', 'IQAC', 'Dean', 'Principal', 'Admin'] },
  { icon: CheckSquare, label: 'Approvals', path: '/approval', roles: ['HOD', 'IQAC', 'Dean', 'Principal'] },
  { icon: BarChart3, label: 'Analytics', path: '/analytics', roles: ['HOD', 'IQAC', 'Dean', 'Principal', 'Admin'] },
  { icon: Users, label: 'Staff Management', path: '/staff', roles: ['Admin'] },
  { icon: Calendar, label: 'Academic Years', path: '/academic-years', roles: ['Admin'] },
  { icon: FileBarChart, label: 'Reports', path: '/reports', roles: ['Faculty', 'HOD', 'IQAC', 'Dean', 'Principal', 'Admin'] },
  { icon: FileText, label: 'Documents', path: '/documents', roles: ['Faculty', 'HOD', 'IQAC', 'Dean', 'Principal', 'Admin'] },
  { icon: GalleryHorizontalEnd, label: 'Gallery', path: '/gallery', roles: ['Faculty', 'HOD', 'IQAC', 'Dean', 'Principal', 'Admin'] },
  { icon: ClipboardList, label: 'Audit Logs', path: '/audit-logs', roles: ['Admin'] },
];

export default function Layout({ children }) {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await staffAPI.getNotifications();
      setNotifications(res.data.data || []);
    } catch (e) { /* silent */ }
  }, []);

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 60000);
    return () => clearInterval(interval);
  }, [loadNotifications]);

  useEffect(() => {
    const handleClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const handleMarkRead = async (id) => {
    try {
      await staffAPI.markNotificationRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: 1 } : n));
    } catch (e) { /* silent */ }
  };

  const handleMarkAllRead = async () => {
    try {
      await staffAPI.markAllNotificationsRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: 1 })));
    } catch (e) { /* silent */ }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const filteredMenu = menuItems.filter(item => item.roles.includes(role));

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile header */}
      <div className="lg:hidden bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <button onClick={() => setMobileOpen(!mobileOpen)} className="p-2 rounded-lg hover:bg-gray-100">
          {mobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
        <h1 className="text-lg font-bold text-primary-700">FPAS</h1>
        <div ref={notifRef} className="relative">
          <button onClick={() => setNotifOpen(!notifOpen)} className="p-2 rounded-lg hover:bg-gray-100 relative">
            <Bell size={20} />
            {unreadCount > 0 && <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">{unreadCount > 9 ? '9+' : unreadCount}</span>}
          </button>
          {notifOpen && <NotificationDropdown notifications={notifications} onRead={handleMarkRead} onMarkAllRead={handleMarkAllRead} />}
        </div>
      </div>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-40" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed top-0 left-0 h-full bg-white border-r border-gray-200 z-50 transition-all duration-300
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0
        ${sidebarOpen ? 'w-64' : 'w-20'}`}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary-600 rounded-lg flex items-center justify-center">
                <FileText className="text-white" size={20} />
              </div>
              {sidebarOpen && (
                <div>
                  <h1 className="text-lg font-bold text-primary-700">FPAS</h1>
                  <p className="text-xs text-gray-500">Performance Appraisal</p>
                </div>
              )}
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            {filteredMenu.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors duration-200
                    ${isActive ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-100'}`}
                >
                  <item.icon size={20} className="flex-shrink-0" />
                  {sidebarOpen && <span className="text-sm font-medium">{item.label}</span>}
                </Link>
              );
            })}
          </nav>

          {/* User section */}
          <div className="p-4 border-t border-gray-200">
            <div className={`flex items-center gap-3 ${!sidebarOpen ? 'justify-center' : ''}`}>
              {user?.profile_photo ? (
                <img
                  src={staffAPI.getProfilePhotoUrl(user.profile_photo)}
                  alt={user.full_name}
                  className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                />
              ) : user?.profile_avatar ? (
                <img
                  src={staffAPI.getAvatarUrl(`${user.profile_avatar}.svg`)}
                  alt={user.full_name}
                  className="w-10 h-10 rounded-full flex-shrink-0"
                />
              ) : (
                <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-primary-700 font-semibold text-sm">
                    {user?.full_name?.charAt(0) || 'U'}
                  </span>
                </div>
              )}
              {sidebarOpen && (
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{user?.full_name}</p>
                  <p className="text-xs text-gray-500 truncate">{role}</p>
                </div>
              )}
              {sidebarOpen && (
                <button onClick={handleLogout} className="p-1.5 hover:bg-gray-100 rounded-lg" title="Logout">
                  <LogOut size={18} className="text-gray-500" />
                </button>
              )}
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className={`transition-[margin] duration-300 ${sidebarOpen ? 'lg:ml-64' : 'lg:ml-20'}`}>
        {/* Desktop header */}
        <header className="hidden lg:flex bg-white border-b border-gray-200 px-6 py-4 items-center justify-between">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 hover:bg-gray-100 rounded-lg">
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-500">{user?.department}</span>
            <span className="badge bg-primary-100 text-primary-700">{role}</span>
            <div ref={notifRef} className="relative">
              <button onClick={() => setNotifOpen(!notifOpen)} className="p-2 rounded-lg hover:bg-gray-100 relative">
                <Bell size={20} />
                {unreadCount > 0 && <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">{unreadCount > 9 ? '9+' : unreadCount}</span>}
              </button>
              {notifOpen && <NotificationDropdown notifications={notifications} onRead={handleMarkRead} onMarkAllRead={handleMarkAllRead} />}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

function NotificationDropdown({ notifications, onRead, onMarkAllRead }) {
  return (
    <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-200 z-50 max-h-96 flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <h3 className="font-semibold text-gray-900 text-sm">Notifications</h3>
        {notifications.some(n => !n.is_read) && (
          <button onClick={onMarkAllRead} className="text-xs text-primary-600 hover:text-primary-800 font-medium flex items-center gap-1">
            <Check size={12} /> Mark all read
          </button>
        )}
      </div>
      <div className="overflow-y-auto flex-1">
        {notifications.length === 0 ? (
          <p className="text-center text-gray-400 text-sm py-8">No notifications</p>
        ) : (
          notifications.slice(0, 20).map(n => (
            <div
              key={n.id}
              onClick={() => !n.is_read && onRead(n.id)}
              className={`px-4 py-3 border-b border-gray-50 cursor-pointer transition-colors ${n.is_read ? 'bg-white hover:bg-gray-50' : 'bg-primary-50/50 hover:bg-primary-50'}`}
            >
              <div className="flex items-start gap-2">
                {!n.is_read && <span className="w-2 h-2 bg-primary-500 rounded-full mt-1.5 flex-shrink-0" />}
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${n.is_read ? 'text-gray-700' : 'text-gray-900'}`}>{n.title}</p>
                  <p className="text-xs text-gray-500 mt-0.5 truncate">{n.message}</p>
                  <p className="text-[10px] text-gray-400 mt-1">{new Date(n.created_at).toLocaleString()}</p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
