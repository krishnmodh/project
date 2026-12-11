import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Users,
  TrendingUp,
  Megaphone,
  CheckSquare,
  Bell,
  ShieldCheck,
  UserCircle,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Activity,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { ROLES } from '../utils/constants';

const DEMO_SITE_URL = import.meta.env.VITE_DEMO_SITE_URL || 'http://localhost:5174';

export default function Layout() {
  const { user, logout } = useAuth();
  const { unreadCount, liveToast, dismissToast } = useSocket();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/companies', label: 'Companies', icon: Building2 },
    { to: '/contacts', label: 'Contacts', icon: Users },
    { to: '/leads', label: 'Leads', icon: TrendingUp },
    { to: '/campaigns', label: 'Campaigns', icon: Megaphone },
    { to: '/tasks', label: 'Tasks', icon: CheckSquare },
    {
      to: '/notifications',
      label: 'Notifications',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : null,
    },
  ];

  if ([ROLES.ADMIN, ROLES.SALES_MANAGER].includes(user?.role)) {
    navItems.push({ to: '/users', label: 'User Management', icon: ShieldCheck });
  }
  navItems.push({ to: '/profile', label: 'Profile', icon: UserCircle });

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const renderLinks = (onNavigate) => (
    <ul className="space-y-1">
      {navItems.map(({ to, label, icon: Icon, end, badge }) => (
        <li key={to}>
          <NavLink
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 ${isActive ? 'text-white' : 'text-slate-500'}`}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </span>
                {badge ? (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      isActive ? 'bg-white text-blue-700' : 'bg-rose-600 text-white'
                    }`}
                  >
                    {badge}
                  </span>
                ) : null}
              </>
            )}
          </NavLink>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:flex lg:flex-col">
        <div className="flex items-center gap-2.5 border-b border-slate-200 px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Activity className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-slate-900">MarketPulse</div>
            <div className="text-xs text-slate-500">B2B Intent Intelligence</div>
          </div>
        </div>

        <nav aria-label="Primary" className="flex-1 overflow-y-auto p-3">
          {renderLinks()}
          <div className="mt-6 border-t border-slate-200 pt-4">
            <a
              href={DEMO_SITE_URL}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
            >
              <span>Open Demo Website</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </nav>

        <div className="border-t border-slate-200 p-4">
          <div className="mb-3">
            <div className="truncate text-sm font-semibold text-slate-900">{user?.name}</div>
            <div className="truncate text-xs text-slate-500">{user?.role}</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Header & Main Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Activity className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="font-bold text-slate-900">MarketPulse</span>
          </div>
          <div className="flex items-center gap-2">
            <NavLink
              to="/notifications"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadCount > 0 ? (
                <span className="absolute -top-1 -right-1 rounded-full bg-rose-600 px-1.5 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              ) : null}
            </NavLink>
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-expanded={mobileNavOpen}
              aria-label="Toggle navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700"
            >
              {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </header>

        {mobileNavOpen ? (
          <nav
            aria-label="Mobile Primary"
            className="border-b border-slate-200 bg-white p-4 lg:hidden"
          >
            {renderLinks(() => setMobileNavOpen(false))}
            <div className="mt-3 flex flex-col gap-2 border-t border-slate-200 pt-3">
              <a
                href={DEMO_SITE_URL}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700"
              >
                <span>Open Demo Website</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign out ({user?.name})</span>
              </button>
            </div>
          </nav>
        ) : null}

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      {/* Live Socket.IO Toast Alert */}
      {liveToast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-4 z-50 max-w-sm rounded-xl border border-blue-200 bg-white p-4 shadow-xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-semibold tracking-wide text-blue-600 uppercase">
                Live Alert
              </div>
              <div className="mt-0.5 text-sm font-semibold text-slate-900">{liveToast.title}</div>
              <p className="mt-1 text-xs text-slate-600">{liveToast.message}</p>
            </div>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
