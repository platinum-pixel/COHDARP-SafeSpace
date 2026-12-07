import {
  BookOpen,
  FilePlus2,
  FolderLock,
  FolderOpen,
  Globe,
  HelpCircle,
  Home,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  User,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import type { AppPath } from '../../types';
import { Button } from '../ui/Button';

interface UserDashboardLayoutProps {
  currentPath: AppPath;
  onNavigate: (path: AppPath) => void;
  userDisplayName: string;
  userCasesCount: number;
  onLogout: () => void;
  children: React.ReactNode;
}

export function UserDashboardLayout({
  currentPath,
  onNavigate,
  userDisplayName,
  userCasesCount,
  onLogout,
  children,
}: UserDashboardLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { label: string; path: AppPath; Icon: typeof Home; badge?: number }[] = [
    { label: 'Overview', path: '/dashboard', Icon: Home },
    { label: 'My Cases', path: '/dashboard/cases', Icon: FolderOpen, badge: userCasesCount },
    { label: 'Report an Incident', path: '/report', Icon: FilePlus2 },
    { label: 'Track a Report', path: '/track', Icon: Search },
    { label: 'Evidence', path: '/dashboard/evidence', Icon: FolderLock },
    { label: 'Safety Resources', path: '/resources', Icon: BookOpen },
    { label: 'Profile / Account', path: '/dashboard/profile', Icon: User },
    { label: 'Help and Support', path: '/contact', Icon: HelpCircle },
  ];

  const go = (path: AppPath) => {
    setMobileOpen(false);
    onNavigate(path);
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
            onClick={() => go('/')}
            className="inline-flex items-center gap-2.5 min-w-0 cursor-pointer"
          >
            <img
              src="/assets/cohdarp-logo.jpeg"
              alt=""
              className="w-8 h-8 rounded-lg object-cover shrink-0"
              aria-hidden="true"
            />
            {!isNarrow && (
              <span className="font-display font-semibold text-sm tracking-tight truncate">
                COHDARP SafeSpace
              </span>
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
              aria-label="Close navigation menu"
              className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-white/80 hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
        </div>

        <nav aria-label="User dashboard navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.Icon;
            const active =
              currentPath === item.path ||
              (item.path === '/dashboard/cases' && currentPath.startsWith('/dashboard/cases/'));
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => go(item.path)}
                title={isNarrow ? item.label : undefined}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-all duration-[180ms] cursor-pointer ${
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

        <div className="p-3 border-t border-white/10 space-y-2">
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
            <LogOut className="w-4 h-4 text-[#F5B800] shrink-0" aria-hidden="true" />
            {!isNarrow && <span>Sign Out</span>}
          </button>

          {!isNarrow && (
            <div className="px-3 py-2 rounded-lg bg-white/5 text-xs">
              <p className="font-medium text-white truncate">{userDisplayName}</p>
              <p className="text-[11px] text-white/60">Reporter Dashboard</p>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-[#F5F7FA] text-[#172033]">
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[248px]'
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
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open user navigation"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#E5E9F0] text-[#172033] hover:bg-[#F5F7FA] cursor-pointer"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <span className="text-sm font-medium text-[#172033]">My Safety Dashboard</span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Button variant="secondary" size="sm" onClick={() => go('/track')}>
              Track a Report
            </Button>
            <Button variant="primary" size="sm" onClick={() => go('/report')}>
              Report an Incident
            </Button>
          </div>
        </header>

        <main className="flex-1">
          <div
            key={currentPath}
            className="max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-8 animate-page-enter"
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
