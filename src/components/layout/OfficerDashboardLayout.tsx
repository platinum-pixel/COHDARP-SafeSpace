import {
  AlertCircle,
  Bell,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Clock,
  Globe,
  HelpCircle,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Shield,
  User,
  X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import type { AppPath, OfficerSession } from '../../types';

interface OfficerDashboardLayoutProps {
  currentPath: AppPath;
  onNavigate: (path: AppPath) => void;
  officerSession: OfficerSession;
  onLogout: () => void;
  newAssignmentsCount: number;
  unreadNotificationsCount: number;
  globalSearchQuery: string;
  onGlobalSearchSubmit: (query: string) => void;
  children: React.ReactNode;
}

function getBreadcrumbTitle(path: AppPath): string {
  if (path === '/officer/dashboard' || path === '/officer') return 'Overview';
  if (path === '/officer/cases') return 'My Assigned Cases';
  if (path.startsWith('/officer/cases/')) return 'Case Management Workspace';
  if (path === '/officer/new-assignments') return 'New Assignments';
  if (path === '/officer/under-review') return 'Under Review';
  if (path === '/officer/awaiting-info') return 'Awaiting Information';
  if (path === '/officer/resolved') return 'Resolved Cases';
  if (path === '/officer/notifications') return 'Notifications';
  if (path === '/officer/profile') return 'My Profile';
  if (path === '/officer/help') return 'Help and Support';
  return 'Case Officer Workspace';
}

export function OfficerDashboardLayout({
  currentPath,
  onNavigate,
  officerSession,
  onLogout,
  newAssignmentsCount,
  unreadNotificationsCount,
  globalSearchQuery,
  onGlobalSearchSubmit,
  children,
}: OfficerDashboardLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [searchDraft, setSearchDraft] = useState(globalSearchQuery);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSearchDraft(globalSearchQuery);
  }, [globalSearchQuery]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navItems: {
    label: string;
    path: AppPath;
    Icon: typeof LayoutDashboard;
    badge?: number;
  }[] = [
    { label: 'Overview', path: '/officer/dashboard', Icon: LayoutDashboard },
    { label: 'My Assigned Cases', path: '/officer/cases', Icon: Briefcase },
    {
      label: 'New Assignments',
      path: '/officer/new-assignments',
      Icon: Inbox,
      badge: newAssignmentsCount,
    },
    { label: 'Under Review', path: '/officer/under-review', Icon: Clock },
    { label: 'Awaiting Information', path: '/officer/awaiting-info', Icon: AlertCircle },
    { label: 'Resolved Cases', path: '/officer/resolved', Icon: CheckCircle2 },
    {
      label: 'Notifications',
      path: '/officer/notifications',
      Icon: Bell,
      badge: unreadNotificationsCount,
    },
    { label: 'My Profile', path: '/officer/profile', Icon: User },
    { label: 'Help and Support', path: '/officer/help', Icon: HelpCircle },
  ];

  const go = (path: AppPath) => {
    setMobileOpen(false);
    setProfileMenuOpen(false);
    onNavigate(path);
  };

  const handleSearchFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGlobalSearchSubmit(searchDraft);
  };

  const pageTitle = getBreadcrumbTitle(currentPath);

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
            onClick={() => go('/officer/dashboard')}
            className="inline-flex items-center gap-2.5 min-w-0 cursor-pointer"
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#174EA6] border border-white/15 shrink-0">
              <Shield className="w-4 h-4 text-[#F5B800]" strokeWidth={2.2} aria-hidden="true" />
            </span>
            {!isNarrow && (
              <div className="text-left min-w-0">
                <span className="font-display font-semibold text-sm tracking-tight block truncate">
                  COHDARP SafeSpace
                </span>
                <span className="text-[10px] text-[#F5B800] block truncate">
                  Case Officer Workspace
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
              aria-label="Close officer navigation"
              className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-white/80 hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
        </div>

        <nav
          aria-label="Case officer navigation"
          className="flex-1 px-3 py-4 space-y-1 overflow-y-auto"
        >
          {navItems.map((item) => {
            const Icon = item.Icon;
            const active =
              currentPath === item.path ||
              (item.path === '/officer/cases' && currentPath.startsWith('/officer/cases/')) ||
              (item.path === '/officer/dashboard' && currentPath === '/officer');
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
          {!isNarrow && (
            <div className="px-3 py-2.5 rounded-lg bg-white/5 border border-white/10 space-y-0.5">
              <p className="text-xs font-semibold text-white truncate">{officerSession.fullName}</p>
              <p className="text-[11px] text-white/65 truncate">{officerSession.email}</p>
              <p className="text-[10px] font-mono text-[#F5B800] pt-0.5">CASE_OFFICER</p>
            </div>
          )}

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
            {!isNarrow && <span>Sign Out</span>}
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
        {/* Compact Top Navigation */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#E5E9F0] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open officer navigation"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#E5E9F0] text-[#172033] hover:bg-[#F5F7FA] cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              <button
                type="button"
                onClick={() => go('/officer/dashboard')}
                className="text-xs font-medium text-[#667085] hover:text-[#174EA6] whitespace-nowrap cursor-pointer hidden sm:inline"
              >
                Case Officer
              </button>
              <span aria-hidden="true" className="text-[#E5E9F0] hidden sm:inline">
                /
              </span>
              <span className="font-semibold text-[#0B1F45] truncate">{pageTitle}</span>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <form onSubmit={handleSearchFormSubmit} className="hidden md:block relative">
              <Search
                className="w-3.5 h-3.5 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <label htmlFor="officer-topbar-search" className="sr-only">
                Search assigned cases by reference
              </label>
              <input
                id="officer-topbar-search"
                type="search"
                value={searchDraft}
                onChange={(e) => setSearchDraft(e.target.value)}
                placeholder="Search case reference…"
                className="form-control w-52 lg:w-64 h-9 pl-8 pr-3 rounded-lg border border-[#E5E9F0] bg-[#F5F7FA] focus:bg-white text-xs text-[#172033]"
              />
            </form>

            <button
              type="button"
              onClick={() => go('/officer/notifications')}
              aria-label={`Notifications (${unreadNotificationsCount} unread)`}
              className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E5E9F0] bg-white hover:bg-[#F5F7FA] text-[#172033] cursor-pointer"
            >
              <Bell className="w-4 h-4 text-[#172033]" aria-hidden="true" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#F5B800] text-[#0B1F45] text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>

            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-2 h-9 px-2.5 sm:px-3 rounded-lg border border-[#E5E9F0] bg-white hover:bg-[#F5F7FA] text-xs font-medium text-[#172033] cursor-pointer"
              >
                <span className="w-5 h-5 rounded-full bg-[#0B1F45] text-[#F5B800] text-[10px] font-bold inline-flex items-center justify-center shrink-0">
                  {officerSession.fullName.charAt(0)}
                </span>
                <span className="hidden sm:inline truncate max-w-[120px]">
                  {officerSession.fullName}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#667085]" aria-hidden="true" />
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  className="animate-dropdown-in absolute right-0 mt-2 w-56 rounded-xl bg-white border border-[#E5E9F0] shadow-[0_10px_28px_rgba(11,31,69,0.12)] py-1.5 z-40"
                >
                  <div className="px-3.5 py-2 border-b border-[#E5E9F0]">
                    <p className="text-xs font-semibold text-[#172033] truncate">
                      {officerSession.fullName}
                    </p>
                    <p className="text-[11px] text-[#667085] truncate">{officerSession.email}</p>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => go('/officer/profile')}
                    className="w-full text-left px-3.5 py-2 text-xs text-[#172033] hover:bg-[#F5F7FA] flex items-center gap-2 cursor-pointer"
                  >
                    <User className="w-3.5 h-3.5 text-[#174EA6]" aria-hidden="true" />
                    <span>My Profile</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs text-[#D64545] hover:bg-[#FDF0F0] flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1">
          <div
            key={currentPath}
            className="max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-8 animate-page-enter"
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
