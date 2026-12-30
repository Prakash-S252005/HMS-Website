import React, { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  FileHeart,
  LayoutDashboard,
  LogOut,
  Menu,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';
import { useAuth, type UserRole } from '../context/AuthContext';
import { useToast } from './ToastContext';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    to: '/',
    label: 'Dashboard',
    icon: LayoutDashboard,
    description: 'Hospital overview & recent activity',
  },
  {
    to: '/patients',
    label: 'Patients',
    icon: Users,
    description: 'Patient registry, contacts & insurance',
  },
  {
    to: '/doctors',
    label: 'Doctors & Depts',
    icon: Stethoscope,
    description: 'Medical staff, departments & availability',
  },
  {
    to: '/appointments',
    label: 'Appointments',
    icon: CalendarCheck,
    description: 'Scheduling, status workflow & history',
  },
  {
    to: '/medical-records',
    label: 'Medical Records',
    icon: FileHeart,
    description: 'Diagnoses, prescriptions & medicines',
  },
];

const ROLE_BADGE_STYLES: Record<UserRole, string> = {
  ADMIN: 'bg-teal-50 text-teal-700 border-teal-200',
  DOCTOR: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PATIENT: 'bg-cyan-50 text-cyan-700 border-cyan-200',
};

export const Layout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isPatient, logout } = useAuth();
  const toast = useToast();

  const visibleNavItems = isPatient
    ? NAV_ITEMS.filter(
        (item) => item.to === '/appointments' || item.to === '/medical-records'
      ).map((item) => ({
        ...item,
        label: item.to === '/appointments' ? 'My Appointments' : 'My Medical Records',
      }))
    : NAV_ITEMS;

  const currentNav =
    visibleNavItems.find((item) =>
      item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to)
    ) ?? visibleNavItems[0];

  const handleLogout = () => {
    logout();
    toast.info('Signed out of MedCare HMS');
    navigate('/login', { replace: true });
  };

  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => (
    <div className="flex h-full flex-col justify-between">
      <div>
        {/* Brand */}
        <div className="flex items-center justify-between px-4 py-5">
          <div className="flex items-center gap-3 overflow-hidden">
            <img
              src="/medcare-logo.svg"
              alt="MedCare HMS"
              className="h-10 w-10 shrink-0 rounded-2xl shadow-md shadow-teal-600/20"
            />
            {(!collapsed || isMobile) && (
              <div className="min-w-0">
                <h1 className="truncate text-base font-bold tracking-tight text-slate-900">
                  MedCare HMS
                </h1>
                <p className="truncate text-xs font-medium text-teal-600">Clinical Portal</p>
              </div>
            )}
          </div>
          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="hidden rounded-xl border border-slate-200/80 bg-white p-1.5 text-slate-500 shadow-xs transition-colors hover:bg-slate-50 hover:text-slate-800 lg:inline-flex"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="mt-2 space-y-1.5 px-3">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                title={collapsed && !isMobile ? item.label : undefined}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-gradient-to-r from-teal-500/12 to-emerald-500/10 text-teal-800 shadow-xs ring-1 ring-teal-500/20'
                      : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                  } ${collapsed && !isMobile ? 'justify-center px-2' : ''}`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`h-5 w-5 shrink-0 transition-colors ${
                        isActive
                          ? 'text-teal-600'
                          : 'text-slate-400 group-hover:text-slate-700'
                      }`}
                    />
                    {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Footer: Logged-in User Profile, Role Badge, Logout & Gateway */}
      <div className="space-y-2.5 p-3">
        {user && (
          <div
            className={`rounded-2xl border border-slate-200/80 bg-slate-50/90 p-3 ${
              collapsed && !isMobile ? 'flex flex-col items-center gap-2' : ''
            }`}
          >
            {collapsed && !isMobile ? (
              <>
                <div
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-600 text-xs font-bold text-white"
                  title={`${user.name} (${user.role})`}
                >
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="rounded-xl p-1.5 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">{user.name}</p>
                    <p className="truncate text-[11px] text-slate-500">{user.title}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold tracking-wide ${
                      ROLE_BADGE_STYLES[user.role]
                    }`}
                  >
                    {user.role}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </>
            )}
          </div>
        )}

        <div
          className={`rounded-2xl border border-slate-200/80 bg-white px-3 py-2.5 ${
            collapsed && !isMobile ? 'flex justify-center' : ''
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
            </span>
            {(!collapsed || isMobile) && (
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-slate-700">API Gateway</p>
                <p className="truncate text-[10px] text-slate-500">localhost:9090/api</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-800">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-slate-200/80 bg-white/95 backdrop-blur-sm transition-all duration-300 lg:block ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="h-full w-68 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <SidebarContent isMobile />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/85 px-4 py-4 backdrop-blur-md sm:px-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h2 className="text-xl font-bold tracking-tight text-slate-900">
                  {currentNav.label}
                </h2>
                <p className="text-xs text-slate-500 sm:text-sm">{currentNav.description}</p>
              </div>
            </div>

            {user && (
              <div className="hidden items-center gap-2 sm:flex">
                <span className="text-xs text-slate-500">Signed in as</span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                    ROLE_BADGE_STYLES[user.role]
                  }`}
                >
                  {user.role}
                </span>
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
