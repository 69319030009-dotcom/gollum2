import React, { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BookOpen,
  CalendarRange,
  Clock,
  LayoutDashboard,
  LogOut,
  Menu,
  Play,
  Shield,
  TrendingUp,
  User,
  Utensils,
  X,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { NAV_LABELS, tr } from '../../data/i18n';
import { formatDuration } from '../../lib/utils';
import { UserAvatar } from '../ui/Common';

export function AppLayout() {
  const {
    currentUser,
    language,
    setLanguage,
    isDemoMode,
    logout,
    activeDraft,
  } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { to: '/', label: NAV_LABELS.dashboard[language], icon: LayoutDashboard },
    { to: '/exercises', label: NAV_LABELS.exercises[language], icon: BookOpen },
    { to: '/planner', label: NAV_LABELS.planner[language], icon: CalendarRange },
    { to: '/session', label: NAV_LABELS.session[language], icon: Activity },
    { to: '/progress', label: NAV_LABELS.progress[language], icon: TrendingUp },
    { to: '/nutrition', label: NAV_LABELS.nutrition[language], icon: Utensils },
    { to: '/tools', label: NAV_LABELS.tools[language], icon: Clock },
    { to: '/reports', label: NAV_LABELS.reports[language], icon: BarChart3 },
    ...(currentUser && (currentUser.role === 'admin' || currentUser.role === 'trainer')
      ? [{ to: '/admin', label: NAV_LABELS.admin[language], icon: Shield }]
      : []),
    { to: '/profile', label: NAV_LABELS.profile[language], icon: User },
  ];

  const currentNav = navItems.find((item) =>
    item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to)
  );

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0C0C0F] border-r border-zinc-800/90">
      {/* Brand Wordmark */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-zinc-800/80 shrink-0">
        <button
          type="button"
          onClick={() => {
            navigate('/');
            setMobileOpen(false);
          }}
          className="font-display text-2xl font-bold tracking-wide text-zinc-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          FITNESS <span className="text-[#A3FF12]">PRO</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-100 cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap min-h-[42px] ${
                  isActive
                    ? 'bg-[#A3FF12] text-[#09090B] font-semibold'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
              {item.to === '/session' && activeDraft && (
                <span className="ml-auto font-mono text-[11px] tabular-nums opacity-80">
                  {formatDuration(activeDraft.elapsedSeconds)}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Profile & Mode Info */}
      <div className="p-4 border-t border-zinc-800/80 space-y-3 shrink-0">
        <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
          <span className="truncate">
            {isDemoMode
              ? tr(language, 'โหมดทดลอง (LocalStorage)', 'Demo Mode (Local)')
              : 'Supabase Cloud'}
          </span>
          <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-md p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setLanguage('th')}
              className={`px-2 py-1 text-[11px] font-medium rounded cursor-pointer transition-colors ${
                language === 'th' ? 'bg-zinc-700 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              TH
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2 py-1 text-[11px] font-medium rounded cursor-pointer transition-colors ${
                language === 'en' ? 'bg-zinc-700 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        {currentUser && (
          <div className="flex items-center gap-3 pt-1">
            <UserAvatar name={currentUser.fullName} avatarUrl={currentUser.avatarUrl} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-zinc-100 truncate">{currentUser.fullName}</p>
              <p className="text-xs text-zinc-500 capitalize truncate">
                {currentUser.role} · {tr(language, 'บัญชีส่วนตัว', 'Private')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => logout()}
              title={tr(language, 'ออกจากระบบ', 'Sign out')}
              aria-label={tr(language, 'ออกจากระบบ', 'Sign out')}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-400 hover:text-red-400 hover:bg-zinc-900 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#09090B] text-zinc-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-[#09090B]/95 backdrop-blur-sm border-b border-zinc-800/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden w-10 h-10 rounded-lg flex items-center justify-center text-zinc-300 hover:bg-zinc-900 cursor-pointer shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-zinc-500 hidden sm:inline whitespace-nowrap">FITNESS PRO</span>
              <span className="text-zinc-700 hidden sm:inline">/</span>
              <span className="font-medium text-zinc-100 truncate">
                {currentNav?.label ?? NAV_LABELS.dashboard[language]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isDemoMode && (
              <span className="hidden md:inline text-xs text-amber-400/90 whitespace-nowrap">
                {tr(language, 'Demo Mode · ไม่ซิงก์ออนไลน์', 'Demo Mode · Local only')}
              </span>
            )}
            <button
              type="button"
              onClick={() => navigate('/session')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#A3FF12] text-[#09090B] text-xs font-semibold hover:bg-[#B8FF47] transition-colors whitespace-nowrap shrink-0 min-h-[38px] cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>
                {activeDraft
                  ? tr(language, 'กลับไปฝึกต่อ', 'Resume')
                  : tr(language, 'เริ่มฝึก', 'Start Workout')}
              </span>
            </button>
          </div>
        </header>

        {/* Active Workout Banner when away from /session */}
        {activeDraft && !location.pathname.startsWith('/session') && (
          <div className="bg-[#14170E] border-b border-[#A3FF12]/30 px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-4">
            <div className="text-xs sm:text-sm text-zinc-200 truncate">
              <span className="text-[#A3FF12] font-semibold mr-2">
                {activeDraft.isPaused
                  ? tr(language, 'พักชั่วคราว', 'Paused')
                  : tr(language, 'กำลังฝึกอยู่', 'Active')}
              </span>
              <span className="truncate">{activeDraft.programName}</span>
              <span className="mx-2 text-zinc-600">·</span>
              <span className="font-mono tabular-nums text-zinc-300">
                {formatDuration(activeDraft.elapsedSeconds)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/session')}
              className="text-xs font-semibold text-[#A3FF12] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {tr(language, 'เปิดหน้าบันทึกการฝึก', 'Open Session')}
            </button>
          </div>
        )}

        {/* Page Outlet */}
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
