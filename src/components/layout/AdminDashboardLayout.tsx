import {
  Activity,
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Clock,
  FileCheck2,
  FolderOpen,
  Globe,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Shield,
  UserCheck,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import type { AdminSession, AppPath } from '../../types';

interface AdminDashboardLayoutProps {
  currentPath: AppPath;
  statusFilterHint: string;
  onNavigate: (path: AppPath, statusHint?: string) => void;
  adminSession: AdminSession;
  onLogout: () => void;
  newCount: number;
  children: React.ReactNode;
}

export function AdminDashboardLayout({
  currentPath,
  statusFilterHint,
  onNavigate,
  adminSession,
  onLogout,
  newCount,
  children,
}: AdminDashboardLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: {
    label: string;
    path: AppPath;
    statusHint?: string;
    Icon: typeof LayoutDashboard;
    badge?: number;
  }[] = [
    { label: 'Overview', path: '/admin', Icon: LayoutDashboard },
    { label: 'All Reports', path: '/admin/reports', statusHint: 'All', Icon: FolderOpen },
    {
      label: 'New Submissions',
      path: '/admin/reports',
      statusHint: 'New Submission',
      Icon: Inbox,
      badge: newCount,
    },
    { label: 'Under Review', path: '/admin/reports', statusHint: 'Under Review', Icon: Clock },
    {
      label: 'Info Required',
      path: '/admin/reports',
      statusHint: 'Additional Information Required',
      Icon: AlertCircle,
    },
    { label: 'Resolved Cases', path: '/admin/reports', statusHint: 'Resolved', Icon: CheckCircle2 },
    { label: 'Evidence Management', path: '/admin/evidence', Icon: FileCheck2 },
    { label: 'Case Assignments', path: '/admin/assignments', Icon: UserCheck },
    { label: 'Case Notes & Activity', path: '/admin/activity', Icon: MessageSquareText },
    { label: 'Reports & Analytics', path: '/admin/analytics', Icon: BarChart3 },
    { label: 'Audit Logs', path: '/admin/audit-logs', Icon: Activity },
    { label: 'Settings', path: '/admin/settings', Icon: Settings },
  ];

  const go = (path: AppPath, hint?: string) => {
    setMobileOpen(false);
    onNavigate(path, hint);
  };

  const renderSidebar = (isMobile: boolean) => {
    const isNarrow = !isMobile && collapsed;
    return (
      <div className="flex flex-col h-full bg-[#0B1F45] text-white select-none">
        <div
          className={`h-16 px-4 flex items-center border-b border-white/10 ${
            isNarrow ? 'justify-center' : 'justify-between gap-2'
          }`}
        >
          <button
            type="button"
            onClick={() => go('/admin')}
            className="inline-flex items-center gap-2.5 min-w-0 cursor-pointer"
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#174EA6] border border-white/15 shrink-0">
              <Shield className="w-4 h-4 text-[#F5B800]" strokeWidth={2.2} aria-hidden="true" />
            </span>
            {!isNarrow && (
              <div className="text-left min-w-0">
                <span className="font-display font-semibold text-sm tracking-tight block truncate">
                  COHDARP Admin
                </span>
                <span className="text-[10px] text-[#F5B800] block truncate">
                  Case Management
                </span>
              </div>
            )}
          </button>

          {!isMobile && (
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              aria-label={isNarrow ? 'Expand sidebar' : 'Collapse sidebar'}
              className="w-7 h-7 rounded-md inline-flex items-center justify-center text-white/65 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
            >
              {isNarrow ? (
                <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          )}

          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close admin menu"
              className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-white/80 hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
        </div>

        <nav aria-label="Administrative navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.Icon;
            const isReportsRoute =
              currentPath === '/admin/reports' || currentPath.startsWith('/admin/reports/');
            const active =
              item.path === '/admin/reports'
                ? isReportsRoute &&
                  (item.statusHint === statusFilterHint ||
                    (!statusFilterHint && item.statusHint === 'All'))
                : currentPath === item.path;
            return (
              <button
                key={`${item.path}-${item.label}`}
                type="button"
                onClick={() => go(item.path, item.statusHint)}
                title={isNarrow ? item.label : undefined}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] font-medium transition-all duration-[180ms] cursor-pointer ${
                  isNarrow ? 'justify-center' : ''
                } ${
                  active
                    ? 'bg-[#174EA6] text-white shadow-[0_1px_2px_rgba(11,31,69,0.2)]'
                    : 'text-white/75 hover:bg-white/8 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${active ? 'text-[#F5B800]' : 'text-white/70'}`}
                    aria-hidden="true"
                  />
                  {!isNarrow && <span className="truncate">{item.label}</span>}
                </span>
                {!isNarrow && typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#F5B800] text-[#0B1F45] text-[10px] font-bold tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-1.5">
          <button
            type="button"
            onClick={() => go('/')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-white/75 hover:bg-white/8 hover:text-white transition-colors cursor-pointer ${
              isNarrow ? 'justify-center' : ''
            }`}
          >
            <Globe className="w-4 h-4 text-[#F5B800] shrink-0" aria-hidden="true" />
            {!isNarrow && <span>Public Website</span>}
          </button>

          <button
            type="button"
            onClick={onLogout}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-white/75 hover:bg-white/8 hover:text-white transition-colors cursor-pointer ${
              isNarrow ? 'justify-center' : ''
            }`}
          >
            <LogOut className="w-4 h-4 text-white/70 shrink-0" aria-hidden="true" />
            {!isNarrow && <span>Sign Out ({adminSession.officerName})</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-[#F5F7FA] text-[#172033]">
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[256px]'
        }`}
      >
        {renderSidebar(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0B1F45]/50 animate-modal-backdrop"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl animate-drawer-left">
            {renderSidebar(true)}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#E5E9F0] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin navigation"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#E5E9F0] text-[#172033] hover:bg-[#F5F7FA] cursor-pointer"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <span className="text-sm font-semibold text-[#0B1F45] truncate">
              Administrative Case Workspace
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline-block text-xs text-[#667085]">
              Signed in as <strong className="text-[#172033]">{adminSession.officerName}</strong>
            </span>
            <button
              type="button"
              onClick={onLogout}
              className="px-3 py-1.5 rounded-lg border border-[#E5E9F0] bg-white hover:bg-[#F5F7FA] hover:border-[#CFD7E3] text-xs font-medium text-[#172033] transition-colors duration-150 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </header>

        <main className="flex-1">
          <div
            key={`${currentPath}-${statusFilterHint}`}
            className="max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-8 animate-page-enter"
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
