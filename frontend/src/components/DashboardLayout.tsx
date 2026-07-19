import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, Users, CreditCard, FileText, BookOpen,
  Settings, Bell, Search, ChevronDown, ExternalLink,
  BarChart3, Webhook, Code, LogOut, Activity,
  Menu, X
} from 'lucide-react';

export const LayoutContext = React.createContext({ onMenuClick: () => {} });

const Logo = () => (
  <div className="flex items-center gap-3">
    <div className="flex items-end gap-[3px]">
      <div className="w-[4px] h-4 bg-revenue-green rounded-full" />
      <div className="w-[4px] h-6 bg-revenue-green rounded-full" />
      <div className="w-[4px] h-3 bg-revenue-green rounded-full" />
    </div>
    <span className="font-heading font-bold text-base tracking-tight text-white">BillStream</span>
  </div>
);

const navSections = [
  {
    label: 'MAIN',
    items: [
      { to: '/dashboard', icon: <LayoutDashboard size={16} />, label: 'Overview', end: true },
      { to: '/dashboard/customers', icon: <Users size={16} />, label: 'Customers' },
      { to: '/dashboard/pricing', icon: <CreditCard size={16} />, label: 'Pricing Plans' },
      { to: '/dashboard/invoices', icon: <FileText size={16} />, label: 'Invoices' },
      { to: '/dashboard/finance', icon: <BookOpen size={16} />, label: 'Finance & Compliance' },
    ],
  },
  {
    label: 'ANALYTICS',
    items: [
      { to: '/dashboard/analytics', icon: <BarChart3 size={16} />, label: 'Analytics' },
      { to: '/dashboard/usage-rating', icon: <Activity size={16} />, label: 'Usage & Rating' },
    ],
  },
  {
    label: 'DEVELOPER',
    items: [
      { to: '/dashboard/devtools', icon: <Code size={16} />, label: 'Developer Tools' },
      { to: '/dashboard/webhooks', icon: <Webhook size={16} />, label: 'Webhooks' },
    ],
  },
];

const Sidebar = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  
  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden" onClick={onClose} />
      )}
      <aside className={`w-60 shrink-0 border-r border-brand-border bg-brand-primary flex flex-col h-screen fixed inset-y-0 left-0 z-50 transform transition-transform duration-200 ease-in-out lg:relative lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        {/* Logo area */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-brand-border shrink-0">
          <Logo />
          <button onClick={onClose} className="lg:hidden text-text-muted hover:text-white">
            <X size={20} />
          </button>
        </div>

      {/* Tenant badge */}
      <div className="px-4 py-3 border-b border-brand-border">
        <div className="flex items-center justify-between px-3 py-2 rounded-card bg-brand-surface border border-brand-border cursor-pointer hover:bg-brand-elevated transition-colors">
          <div className="truncate pr-2">
            <div className="text-xs text-text-muted font-mono">Workspace</div>
            <div className="text-sm font-medium text-white truncate">{user?.tenant_name || 'Acme Corp'}</div>
          </div>
          <ChevronDown size={14} className="text-text-muted shrink-0" />
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
        {navSections.map((section) => (
          <div key={section.label}>
            <div className="px-3 mb-1.5 text-[10px] font-mono font-medium text-text-muted tracking-wider">{section.label}</div>
            <div className="space-y-0.5">
              {section.items.map(({ to, icon, label, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `sidebar-link ${isActive ? 'active' : ''}`
                  }
                >
                  {icon}
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom */}
      <div className="p-3 border-t border-brand-border space-y-0.5">
        <NavLink to="/dashboard/settings" onClick={onClose} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
          <Settings size={16} /><span>Settings</span>
        </NavLink>
        <button
          onClick={() => {
            onClose();
            navigate('/');
          }}
          className="sidebar-link w-full text-left"
        >
          <ExternalLink size={16} /><span>Marketing Site</span>
        </button>
        <button
          onClick={() => {
            onClose();
            logout();
            window.location.replace('/');
          }}
          className="sidebar-link w-full text-left text-error-coral/80 hover:text-error-coral cursor-pointer"
        >
          <LogOut size={16} /><span>Sign Out</span>
        </button>
      </div>
    </aside>
    </>
  );
};

const Header = ({ title, subtitle }: { title: string; subtitle?: string }) => {
  const { onMenuClick } = React.useContext(LayoutContext);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [notifications, setNotifications] = useState<any[]>(() => {
    const saved = localStorage.getItem('billstream_notifications');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // ignore
      }
    }
    return [
      { id: 1, type: 'success', title: 'Invoice finalized', message: 'Stark Industries ($22,000.00) was successfully drafted.', time: 'Just now' },
      { id: 2, type: 'warning', title: 'Entitlement warning', message: 'Acme Corp is at 95% of Scale subscription API ceiling.', time: '10m ago' },
      { id: 3, type: 'info', title: 'ClickHouse OLAP Ingestion', message: 'Database node synchronization is healthy, 0 delayed logs.', time: '1h ago' }
    ];
  });

  const [unreadNotifications, setUnreadNotifications] = useState<boolean>(() => {
    const saved = localStorage.getItem('billstream_unread_notifications');
    return saved === null ? true : saved === 'true';
  });

  useEffect(() => {
    localStorage.setItem('billstream_notifications', JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem('billstream_unread_notifications', String(unreadNotifications));
  }, [unreadNotifications]);

  useEffect(() => {
    const handleNotification = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      setNotifications(prev => [
        {
          id: Date.now(),
          type: detail.type || 'info',
          title: detail.title || 'Alert',
          message: detail.message || '',
          time: 'Just now'
        },
        ...prev
      ]);
      setUnreadNotifications(true);
    };

    window.addEventListener('billstream-notification', handleNotification);
    return () => window.removeEventListener('billstream-notification', handleNotification);
  }, []);

  const notificationRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setShowProfile(false);
      }
    }
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);
  
  const initials = user?.full_name
    ? user.full_name.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase()
    : 'AW';

  return (
    <header className="h-16 border-b border-brand-border bg-brand-primary flex items-center justify-between px-4 sm:px-6 shrink-0 relative">
      <div className="flex items-center gap-3">
        <button onClick={onMenuClick} className="lg:hidden text-text-muted hover:text-white">
          <Menu size={20} />
        </button>
        <div>
          <h1 className="font-heading font-semibold text-white text-base leading-tight">{title}</h1>
          {subtitle && <p className="text-xs text-text-muted hidden sm:block">{subtitle}</p>}
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="relative hidden sm:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={14} />
          <input
            type="text"
            placeholder="Search..."
            className="bg-brand-surface border border-brand-border rounded-input py-1.5 pl-8 pr-4 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-revenue-green transition-colors w-52"
          />
        </div>

        {/* Notifications Dropdown */}
        <div className="relative" ref={notificationRef}>
          <button 
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowProfile(false);
            }}
            className="relative text-text-secondary hover:text-white transition-colors p-1.5 rounded-full hover:bg-brand-surface/50"
          >
            <Bell size={18} />
            {unreadNotifications && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-error-coral rounded-full" />
            )}
          </button>
          
          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-brand-surface border border-brand-border rounded-card shadow-brand z-50 p-4 animate-fadeIn">
              <div className="flex justify-between items-center border-b border-brand-border pb-2 mb-3">
                <span className="text-xs font-mono font-bold text-white uppercase">System Alerts</span>
                <span 
                  onClick={() => setUnreadNotifications(false)}
                  className="text-[10px] text-text-muted hover:text-white cursor-pointer font-sans select-none"
                >
                  Mark all read
                </span>
              </div>
              <div className="space-y-3 max-h-64 overflow-y-auto pr-1 select-none">
                {notifications.length === 0 ? (
                  <p className="text-xs text-text-muted text-center py-4">No notifications</p>
                ) : (
                  notifications.map((n) => (
                    <div key={n.id} className="flex gap-3 items-start text-xs border-b border-brand-border/40 pb-2 last:border-0 last:pb-0">
                      <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                        n.type === 'success' ? 'bg-revenue-green' :
                        n.type === 'warning' ? 'bg-warning-amber' :
                        n.type === 'danger' ? 'bg-error-coral' : 'bg-analytics-cyan'
                      }`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-center">
                          <span className="font-semibold text-white truncate">{n.title}</span>
                          <span className="text-[9px] text-text-muted shrink-0 ml-1">{n.time || 'Just now'}</span>
                        </div>
                        <p className="text-[10px] text-text-secondary mt-0.5 break-words">{n.message}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile Dropdown */}
        <div className="relative" ref={profileRef}>
          <div 
            onClick={() => {
              setShowProfile(!showProfile);
              setShowNotifications(false);
            }}
            className="flex items-center gap-2 cursor-pointer group p-1.5 rounded-card hover:bg-brand-surface/50 transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-info-purple/20 border border-info-purple/30 flex items-center justify-center text-xs font-mono text-info-purple font-medium">{initials}</div>
            <ChevronDown size={14} className="text-text-muted group-hover:text-white transition-colors" />
          </div>
          
          {showProfile && (
            <div className="absolute right-0 mt-2 w-56 bg-brand-surface border border-brand-border rounded-card shadow-brand z-50 overflow-hidden animate-fadeIn">
              {/* Credentials / Details */}
              <div className="p-4 bg-brand-primary border-b border-brand-border">
                <span className="text-[9px] font-mono font-bold text-revenue-green uppercase tracking-wider">Authenticated User</span>
                <h4 className="font-heading font-semibold text-sm text-white mt-1">{user?.full_name || 'Abdul Wasay'}</h4>
                <p className="text-xs text-text-muted truncate mt-0.5">{user?.email || 'admin@acme.com'}</p>
                <div className="mt-2 text-[10px] font-mono bg-info-purple/10 border border-info-purple/20 text-info-purple px-1.5 py-0.5 rounded w-max">
                  {user?.role || 'Administrator'}
                </div>
              </div>
              
              {/* Actions */}
              <div className="p-1 space-y-0.5">
                <button
                  onClick={() => {
                    setShowProfile(false);
                    navigate('/dashboard/devtools');
                  }}
                  className="flex items-center gap-2 w-full text-left px-3 py-2 text-xs text-text-secondary hover:text-white hover:bg-brand-surface rounded transition-colors"
                >
                  <Code size={13} /> Developer Tools
                </button>
                <button
                  onClick={() => {
                    setShowProfile(false);
                    navigate('/dashboard/settings');
                  }}
                  className="flex items-center gap-2 w-full text-left px-3 py-2 text-xs text-text-secondary hover:text-white hover:bg-brand-surface rounded transition-colors"
                >
                  <Settings size={13} /> Settings
                </button>
                <div className="h-px bg-brand-border my-1" />
                <button
                  onClick={() => {
                    logout();
                    window.location.replace('/');
                  }}
                  className="flex items-center gap-2 w-full text-left px-3 py-2 text-xs text-error-coral/80 hover:text-error-coral hover:bg-error-coral/5 rounded transition-colors"
                >
                  <LogOut size={13} /> Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

const DashboardLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen bg-brand-app items-center justify-center">
        <div className="w-8 h-8 border-4 border-brand-border border-t-revenue-green rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth?mode=login" replace />;
  }

  return (
    <div className="flex h-screen bg-brand-app overflow-hidden">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="flex-1 flex flex-col min-w-0">
        <LayoutContext.Provider value={{ onMenuClick: () => setSidebarOpen(true) }}>
          <Outlet />
        </LayoutContext.Provider>
      </main>
    </div>
  );
};

export { Header };
export default DashboardLayout;
