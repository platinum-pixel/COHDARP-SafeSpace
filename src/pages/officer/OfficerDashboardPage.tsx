import {
  AlertCircle,
  ArrowRight,
  Bell,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  HelpCircle,
  Inbox,
  Search,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { API_CONFIG, formatDateOnly, formatDateTime } from '../../lib/api';
import { INCIDENT_CATEGORIES } from '../../lib/mockData';
import type {
  AppPath,
  CaseReport,
  CaseStatus,
  OfficerNotification,
  OfficerSession,
} from '../../types';
import { OfficerCaseDetailPage } from './OfficerCaseDetailPage';

interface OfficerDashboardPageProps {
  currentPath: AppPath;
  onNavigate: (path: AppPath) => void;
  officerSession: OfficerSession;
  officerCases: CaseReport[];
  findOfficerCaseById: (caseId: string) => CaseReport | null;
  onUpdateStatus: (caseId: string, nextStatus: CaseStatus) => Promise<{ ok: boolean; error?: string }>;
  onAddInternalNote: (caseId: string, content: string) => Promise<{ ok: boolean; error?: string }>;
  notifications: OfficerNotification[];
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  searchHint: string;
}

const PAGE_SIZE = 6;

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function OfficerDashboardPage({
  currentPath,
  onNavigate,
  officerSession,
  officerCases,
  findOfficerCaseById,
  onUpdateStatus,
  onAddInternalNote,
  notifications,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  searchHint,
}: OfficerDashboardPageProps) {
  const [searchQuery, setSearchQuery] = useState(searchHint);
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'updated-desc' | 'submitted-desc' | 'submitted-asc'>(
    'updated-desc'
  );
  const [page, setPage] = useState(1);
  const [compactRows, setCompactRows] = useState(false);

  useEffect(() => {
    setSearchQuery(searchHint);
    setPage(1);
  }, [searchHint]);

  const detailCaseId = currentPath.startsWith('/officer/cases/')
    ? currentPath.replace('/officer/cases/', '').trim()
    : null;

  // KPI Counts strictly from officerCases
  const stats = useMemo(() => {
    const total = officerCases.length;
    const newAssignments = officerCases.filter((c) => c.status === 'New Submission').length;
    const underReview = officerCases.filter((c) => c.status === 'Under Review').length;
    const awaitingInfo = officerCases.filter(
      (c) => c.status === 'Additional Information Required'
    ).length;
    const resolved = officerCases.filter((c) => c.status === 'Resolved').length;
    return { total, newAssignments, underReview, awaitingInfo, resolved };
  }, [officerCases]);

  // Overview derived lists (strictly officer-scoped)
  const recentAssignments = useMemo(() => {
    return [...officerCases]
      .sort((a, b) => (b.assignedAt || b.submittedAt).localeCompare(a.assignedAt || a.submittedAt))
      .slice(0, 4);
  }, [officerCases]);

  const attentionCases = useMemo(() => {
    return officerCases.filter(
      (c) => c.status === 'New Submission' || c.status === 'Additional Information Required'
    );
  }, [officerCases]);

  const recentOfficerActivity = useMemo(() => {
    return officerCases
      .flatMap((c) =>
        c.activityHistory.map((act) => ({
          caseId: c.id,
          caseRef: c.reference,
          ...act,
        }))
      )
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, 6);
  }, [officerCases]);

  // Filtered & sorted list for /officer/cases
  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = officerCases.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (q) {
        const hay = `${item.reference} ${item.category} ${item.platform}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'submitted-desc') return b.submittedAt.localeCompare(a.submittedAt);
      if (sortBy === 'submitted-asc') return a.submittedAt.localeCompare(b.submittedAt);
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [officerCases, searchQuery, statusFilter, categoryFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredCases.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedCases = filteredCases.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // Status-specific slices
  const newAssignmentCases = useMemo(
    () => officerCases.filter((c) => c.status === 'New Submission'),
    [officerCases]
  );
  const underReviewCases = useMemo(
    () => officerCases.filter((c) => c.status === 'Under Review'),
    [officerCases]
  );
  const awaitingInfoCases = useMemo(
    () => officerCases.filter((c) => c.status === 'Additional Information Required'),
    [officerCases]
  );
  const resolvedCases = useMemo(
    () => officerCases.filter((c) => c.status === 'Resolved'),
    [officerCases]
  );

  // 1. INDIVIDUAL CASE WORKSPACE (/officer/cases/[id])
  if (detailCaseId) {
    return (
      <OfficerCaseDetailPage
        caseRecord={findOfficerCaseById(detailCaseId)}
        onUpdateStatus={onUpdateStatus}
        onAddInternalNote={onAddInternalNote}
        onNavigate={onNavigate}
      />
    );
  }

  // 2. OVERVIEW (/officer/dashboard or /officer)
  if (currentPath === '/officer/dashboard' || currentPath === '/officer') {
    return (
      <div className="space-y-7">
        {/* Open Operational Header */}
        <header className="pb-5 border-b border-[#E5E9F0] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#174EA6]">{officerSession.department}</p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1F45] tracking-[-0.02em]">
              {getGreeting()}, {officerSession.fullName}
            </h1>
            <p className="text-sm text-[#667085] max-w-2xl leading-relaxed">
              Here&apos;s an overview of the cases assigned to you and the progress of your current
              workload.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onNavigate('/officer/cases')}
            >
              View All Assigned Cases
            </Button>
            {stats.newAssignments > 0 && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => onNavigate('/officer/new-assignments')}
              >
                Review New Assignments ({stats.newAssignments})
              </Button>
            )}
          </div>
        </header>

        {/* Unified Single-Elevation Workload Metric Bar */}
        <section
          aria-label="Assigned workload summary"
          className="bg-white rounded-xl border border-[#E5E9F0] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E9F0] overflow-hidden shadow-[0_1px_2px_rgba(11,31,69,0.03)]"
        >
          <button
            type="button"
            onClick={() => onNavigate('/officer/cases')}
            className="text-left p-5 hover:bg-[#F5F7FA] transition-colors duration-150 cursor-pointer"
          >
            <p className="text-xs font-medium text-[#667085]">Total Assigned Cases</p>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1F45] tabular-nums mt-1.5">
              {stats.total}
            </p>
            <p className="text-xs text-[#667085] mt-1">Assigned to you</p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/officer/new-assignments')}
            className="text-left p-5 hover:bg-[#F5F7FA] transition-colors duration-150 cursor-pointer"
          >
            <p className="text-xs font-medium text-[#667085]">New Assignments</p>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-[#2873C8] tabular-nums mt-1.5">
              {stats.newAssignments}
            </p>
            <p className="text-xs text-[#2873C8] font-medium mt-1">Awaiting initial review</p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/officer/under-review')}
            className="text-left p-5 hover:bg-[#F5F7FA] transition-colors duration-150 cursor-pointer"
          >
            <p className="text-xs font-medium text-[#667085]">Under Review</p>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-[#D99A16] tabular-nums mt-1.5">
              {stats.underReview}
            </p>
            <p className="text-xs text-[#D99A16] font-medium mt-1">Active assessment</p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/officer/awaiting-info')}
            className="text-left p-5 hover:bg-[#F5F7FA] transition-colors duration-150 cursor-pointer"
          >
            <p className="text-xs font-medium text-[#667085]">Awaiting Information</p>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-[#D64545] tabular-nums mt-1.5">
              {stats.awaitingInfo}
            </p>
            <p className="text-xs text-[#667085] mt-1">Follow-up requested</p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/officer/resolved')}
            className="text-left p-5 hover:bg-[#F5F7FA] transition-colors duration-150 cursor-pointer col-span-2 sm:col-span-1"
          >
            <p className="text-xs font-medium text-[#667085]">Resolved Cases</p>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-[#16865B] tabular-nums mt-1.5">
              {stats.resolved}
            </p>
            <p className="text-xs text-[#16865B] font-medium mt-1">Documentation closed</p>
          </button>
        </section>

        {/* A. Recent Assignments & B. Cases Requiring Attention */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 bg-white rounded-2xl border border-[#E5E9F0] overflow-hidden">
            <div className="p-5 border-b border-[#E5E9F0] flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#172033]">
                  Recent Assignments
                </h2>
                <p className="text-xs text-[#667085] mt-0.5">
                  Cases assigned directly to your officer account.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/officer/cases')}
                className="text-xs font-medium text-[#174EA6] hover:underline cursor-pointer"
              >
                All cases →
              </button>
            </div>

            {recentAssignments.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#667085]">
                No cases are currently assigned to your account.
              </div>
            ) : (
              <div className="divide-y divide-[#E5E9F0]">
                {recentAssignments.map((c) => (
                  <div
                    key={c.id}
                    className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F5F7FA]/60 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#0B1F45] tabular-nums">
                          {c.reference}
                        </span>
                        <StatusBadge status={c.status} size="sm" />
                      </div>
                      <p className="text-sm font-medium text-[#172033] truncate">{c.category}</p>
                      <p className="text-xs text-[#667085] tabular-nums">
                        Assigned {formatDateOnly(c.assignedAt || c.submittedAt)} · {c.platform}
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onNavigate(`/officer/cases/${c.id}`)}
                    >
                      <span>View Case</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="lg:col-span-5 bg-white rounded-2xl border border-[#E5E9F0] overflow-hidden">
            <div className="p-5 border-b border-[#E5E9F0]">
              <h2 className="font-display text-base font-semibold text-[#172033]">
                Cases Requiring Attention
              </h2>
              <p className="text-xs text-[#667085] mt-0.5">
                New assignments and cases awaiting follow-up.
              </p>
            </div>

            {attentionCases.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <CheckCircle2 className="w-6 h-6 text-[#16865B] mx-auto" aria-hidden="true" />
                <p className="text-sm font-semibold text-[#172033]">All caught up</p>
                <p className="text-xs text-[#667085]">
                  No new assignments or pending follow-ups require immediate action.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#E5E9F0]">
                {attentionCases.map((c) => (
                  <div key={c.id} className="p-4 sm:px-5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#0B1F45] tabular-nums">
                        {c.reference}
                      </span>
                      <StatusBadge status={c.status} size="sm" />
                    </div>
                    <p className="text-xs text-[#667085] line-clamp-2">{c.description}</p>
                    <Button
                      variant={c.status === 'New Submission' ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => onNavigate(`/officer/cases/${c.id}`)}
                    >
                      <span>
                        {c.status === 'New Submission' ? 'Begin Review' : 'Open Case'}
                      </span>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* C. Recent Activity (Strictly Scoped to Officer's Own Cases) */}
        <section className="bg-white rounded-2xl border border-[#E5E9F0] overflow-hidden">
          <div className="p-5 border-b border-[#E5E9F0]">
            <h2 className="font-display text-base font-semibold text-[#172033]">
              Recent Case Activity
            </h2>
            <p className="text-xs text-[#667085] mt-0.5">
              Timeline events recorded across cases assigned to your account.
            </p>
          </div>
          {recentOfficerActivity.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#667085]">
              No activity recorded on your assigned cases yet.
            </div>
          ) : (
            <div className="divide-y divide-[#E5E9F0]">
              {recentOfficerActivity.map((act) => (
                <div
                  key={`${act.caseId}-${act.id}`}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/officer/cases/${act.caseId}`)}
                      className="font-mono font-bold text-[#174EA6] hover:underline tabular-nums cursor-pointer"
                    >
                      {act.caseRef}
                    </button>
                    <span className="font-semibold text-[#172033]">{act.action}</span>
                    <span className="text-[#667085] truncate">{act.detail}</span>
                  </div>
                  <span className="text-[#667085] tabular-nums shrink-0">
                    {formatDateTime(act.timestamp)} · {act.actor}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  // 3. MY ASSIGNED CASES (/officer/cases)
  if (currentPath === '/officer/cases') {
    return (
      <div className="space-y-6">
        <div className="pb-5 border-b border-[#E5E9F0]">
          <p className="text-xs font-semibold text-[#174EA6]">Officer Caseload</p>
          <h1 className="font-display text-2xl font-semibold text-[#0B1F45] mt-1">
            My Assigned Cases
          </h1>
          <p className="text-sm text-[#667085] mt-1">
            Only incident reports explicitly assigned to {officerSession.fullName} are visible here.
          </p>
        </div>

        <section className="bg-white rounded-2xl border border-[#E5E9F0] overflow-hidden shadow-[0_1px_2px_rgba(11,31,69,0.03)]">
          <div className="p-5 border-b border-[#E5E9F0] flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <p className="text-xs font-medium text-[#667085] tabular-nums">
              Showing {filteredCases.length} assigned case{filteredCases.length === 1 ? '' : 's'}
            </p>

            <div className="flex flex-wrap gap-2.5">
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <label htmlFor="officer-cases-search" className="sr-only">
                  Search by reference number
                </label>
                <input
                  id="officer-cases-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search reference or platform…"
                  className="form-control w-full sm:w-52 h-9 pl-9 pr-3 rounded-lg border border-[#E5E9F0] bg-[#F5F7FA] focus:bg-white text-xs text-[#172033]"
                />
              </div>

              <select
                aria-label="Filter by case status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="form-control h-9 px-3 rounded-lg border border-[#E5E9F0] bg-white text-xs text-[#172033]"
              >
                <option value="All">All Statuses</option>
                <option value="New Submission">New Submission</option>
                <option value="Under Review">Under Review</option>
                <option value="Additional Information Required">
                  Additional Information Required
                </option>
                <option value="Resolved">Resolved</option>
              </select>

              <select
                aria-label="Filter by incident category"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                className="form-control h-9 px-3 rounded-lg border border-[#E5E9F0] bg-white text-xs text-[#172033]"
              >
                <option value="All">All Categories</option>
                {INCIDENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                aria-label="Sort assigned cases"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as 'updated-desc' | 'submitted-desc' | 'submitted-asc')
                }
                className="form-control h-9 px-3 rounded-lg border border-[#E5E9F0] bg-white text-xs text-[#172033]"
              >
                <option value="updated-desc">Sort: Last Updated (Newest)</option>
                <option value="submitted-desc">Sort: Submitted (Newest)</option>
                <option value="submitted-asc">Sort: Submitted (Oldest)</option>
              </select>
            </div>
          </div>

          {paginatedCases.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Briefcase className="w-7 h-7 text-[#174EA6] mx-auto" aria-hidden="true" />
              <p className="font-display text-base font-semibold text-[#172033]">
                No matching assigned cases
              </p>
              <p className="text-sm text-[#667085]">
                Adjust your search or filter criteria, or return to Overview.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#F5F7FA] border-b border-[#E5E9F0] text-xs font-semibold text-[#667085]">
                      <th className="py-3 px-5">Report Reference</th>
                      <th className="py-3 px-4">Incident Category</th>
                      <th className="py-3 px-4">Platform</th>
                      <th className="py-3 px-4">Submitted</th>
                      <th className="py-3 px-4">Assigned</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Last Updated</th>
                      <th className="py-3 px-5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E9F0]">
                    {paginatedCases.map((c) => (
                      <tr key={c.id} className="hover:bg-[#F5F7FA]/75 transition-colors">
                        <td
                          className={`${
                            compactRows ? 'py-2.5' : 'py-3.5'
                          } px-5 font-mono text-xs font-semibold text-[#0B1F45] tabular-nums whitespace-nowrap`}
                        >
                          {c.reference}
                        </td>
                        <td className={`${compactRows ? 'py-2.5' : 'py-3.5'} px-4 text-[#172033]`}>
                          <span className="font-medium">{c.category}</span>
                        </td>
                        <td
                          className={`${
                            compactRows ? 'py-2.5' : 'py-3.5'
                          } px-4 text-xs text-[#667085]`}
                        >
                          {c.platform}
                        </td>
                        <td
                          className={`${
                            compactRows ? 'py-2.5' : 'py-3.5'
                          } px-4 text-xs text-[#667085] tabular-nums whitespace-nowrap`}
                        >
                          {formatDateOnly(c.submittedAt)}
                        </td>
                        <td
                          className={`${
                            compactRows ? 'py-2.5' : 'py-3.5'
                          } px-4 text-xs text-[#667085] tabular-nums whitespace-nowrap`}
                        >
                          {formatDateOnly(c.assignedAt || c.submittedAt)}
                        </td>
                        <td className={`${compactRows ? 'py-2.5' : 'py-3.5'} px-4`}>
                          <StatusBadge status={c.status} size="sm" />
                        </td>
                        <td
                          className={`${
                            compactRows ? 'py-2.5' : 'py-3.5'
                          } px-4 text-xs text-[#667085] tabular-nums whitespace-nowrap`}
                        >
                          {formatDateOnly(c.updatedAt)}
                        </td>
                        <td className={`${compactRows ? 'py-2.5' : 'py-3.5'} px-5 text-right`}>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => onNavigate(`/officer/cases/${c.id}`)}
                          >
                            View Details
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile / Tablet Responsive Card Layout */}
              <div className="lg:hidden divide-y divide-[#E5E9F0]">
                {paginatedCases.map((c) => (
                  <div key={c.id} className="p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#0B1F45] tabular-nums">
                        {c.reference}
                      </span>
                      <StatusBadge status={c.status} size="sm" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#172033]">{c.category}</p>
                      <p className="text-xs text-[#667085] mt-0.5 tabular-nums">
                        {c.platform} · Assigned {formatDateOnly(c.assignedAt || c.submittedAt)} ·
                        Updated {formatDateOnly(c.updatedAt)}
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full"
                      onClick={() => onNavigate(`/officer/cases/${c.id}`)}
                    >
                      View Details
                    </Button>
                  </div>
                ))}
              </div>

              <div className="px-5 py-3.5 bg-[#F5F7FA] border-t border-[#E5E9F0] flex items-center justify-between gap-4 text-xs text-[#667085]">
                <span className="tabular-nums">
                  Page {safePage} of {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Previous</span>
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    );
  }

  // 4. NEW ASSIGNMENTS (/officer/new-assignments)
  if (currentPath === '/officer/new-assignments') {
    return (
      <div className="space-y-6">
        <div className="pb-5 border-b border-[#E5E9F0]">
          <p className="text-xs font-semibold text-[#174EA6]">Initial Triage Queue</p>
          <h1 className="font-display text-2xl font-semibold text-[#0B1F45] mt-1">
            New Assignments
          </h1>
          <p className="text-sm text-[#667085] mt-1">
            Cases newly assigned to you that have not yet begun initial officer review.
          </p>
        </div>

        {newAssignmentCases.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E5E9F0] p-10 text-center space-y-2">
            <Inbox className="w-7 h-7 text-[#174EA6] mx-auto" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-[#172033]">
              No New Assignments Pending
            </h2>
            <p className="text-sm text-[#667085]">
              Every case currently assigned to you has progressed beyond initial submission.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {newAssignmentCases.map((c) => (
              <div
                key={c.id}
                className="interactive-card bg-white rounded-2xl border border-[#E5E9F0] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-[#0B1F45] tabular-nums">
                      {c.reference}
                    </span>
                    <StatusBadge status={c.status} size="sm" />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-semibold text-[#172033]">
                      {c.category}
                    </h2>
                    <p className="text-xs text-[#667085] mt-0.5 tabular-nums">
                      Submitted {formatDateOnly(c.submittedAt)} · Assigned{' '}
                      {formatDateOnly(c.assignedAt || c.submittedAt)}
                    </p>
                  </div>
                  <p className="text-xs text-[#172033] leading-relaxed line-clamp-3">
                    {c.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E5E9F0] flex items-center justify-between gap-3">
                  <span className="text-xs text-[#667085]">{c.platform}</span>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => onNavigate(`/officer/cases/${c.id}`)}
                  >
                    <span>Review Case</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // 5. UNDER REVIEW (/officer/under-review)
  if (currentPath === '/officer/under-review') {
    return (
      <div className="space-y-6">
        <div className="pb-5 border-b border-[#E5E9F0]">
          <p className="text-xs font-semibold text-[#174EA6]">Active Assessments</p>
          <h1 className="font-display text-2xl font-semibold text-[#0B1F45] mt-1">Under Review</h1>
          <p className="text-sm text-[#667085] mt-1">
            Assigned cases currently undergoing active review and evidence verification.
          </p>
        </div>

        {underReviewCases.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E5E9F0] p-10 text-center space-y-2">
            <Clock className="w-7 h-7 text-[#D99A16] mx-auto" aria-hidden="true" />
            <p className="font-display text-base font-semibold text-[#172033]">
              No Cases Currently Under Review
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[#E5E9F0] divide-y divide-[#E5E9F0]">
            {underReviewCases.map((c) => (
              <div
                key={c.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#0B1F45] tabular-nums">
                      {c.reference}
                    </span>
                    <StatusBadge status={c.status} size="sm" />
                  </div>
                  <p className="text-sm font-medium text-[#172033]">{c.category}</p>
                  <p className="text-xs text-[#667085] tabular-nums">
                    {c.platform} · Updated {formatDateTime(c.updatedAt)} · {c.evidence.length}{' '}
                    evidence attachment{c.evidence.length === 1 ? '' : 's'}
                  </p>
                </div>
                <Button
                  variant="blue"
                  size="sm"
                  onClick={() => onNavigate(`/officer/cases/${c.id}`)}
                >
                  Open Case Workspace
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // 6. AWAITING INFORMATION (/officer/awaiting-info)
  if (currentPath === '/officer/awaiting-info') {
    return (
      <div className="space-y-6">
        <div className="pb-5 border-b border-[#E5E9F0]">
          <p className="text-xs font-semibold text-[#174EA6]">Follow-Up Status</p>
          <h1 className="font-display text-2xl font-semibold text-[#0B1F45] mt-1">
            Awaiting Information
          </h1>
          <p className="text-sm text-[#667085] mt-1">
            Cases requiring additional clarification before review can progress further.
          </p>
        </div>

        {awaitingInfoCases.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E5E9F0] p-10 text-center space-y-2">
            <AlertCircle className="w-7 h-7 text-[#174EA6] mx-auto" aria-hidden="true" />
            <p className="font-display text-base font-semibold text-[#172033]">
              No Cases Awaiting Information
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {awaitingInfoCases.map((c) => {
              const latestEvent = c.activityHistory[0];
              return (
                <div
                  key={c.id}
                  className="bg-white rounded-2xl border border-[#E5E9F0] p-5 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-bold text-[#0B1F45] tabular-nums">
                        {c.reference}
                      </span>
                      <StatusBadge status={c.status} size="sm" />
                      <span className="text-xs text-[#667085]">· {c.category}</span>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onNavigate(`/officer/cases/${c.id}`)}
                    >
                      Open Case Workspace
                    </Button>
                  </div>

                  {latestEvent && (
                    <div className="p-3.5 rounded-xl bg-[#F5F7FA] border border-[#E5E9F0] text-xs">
                      <span className="font-semibold text-[#172033]">
                        Latest History ({formatDateTime(latestEvent.timestamp)}):{' '}
                      </span>
                      <span className="text-[#667085]">
                        {latestEvent.action} — {latestEvent.detail}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // 7. RESOLVED CASES (/officer/resolved)
  if (currentPath === '/officer/resolved') {
    return (
      <div className="space-y-6">
        <div className="pb-5 border-b border-[#E5E9F0]">
          <p className="text-xs font-semibold text-[#174EA6]">Completed Documentation</p>
          <h1 className="font-display text-2xl font-semibold text-[#0B1F45] mt-1">
            Resolved Cases
          </h1>
          <p className="text-sm text-[#667085] mt-1">
            Cases assigned to you that have reached resolved status, preserved for authorised
            reference.
          </p>
        </div>

        {resolvedCases.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E5E9F0] p-10 text-center space-y-2">
            <CheckCircle2 className="w-7 h-7 text-[#16865B] mx-auto" aria-hidden="true" />
            <p className="font-display text-base font-semibold text-[#172033]">
              No Resolved Cases Recorded
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[#E5E9F0] overflow-hidden">
            <div className="divide-y divide-[#E5E9F0]">
              {resolvedCases.map((c) => (
                <div
                  key={c.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-bold text-[#0B1F45] tabular-nums">
                        {c.reference}
                      </span>
                      <StatusBadge status={c.status} size="sm" />
                    </div>
                    <p className="text-sm font-medium text-[#172033]">{c.category}</p>
                    <p className="text-xs text-[#667085] tabular-nums">
                      Submitted {formatDateOnly(c.submittedAt)} · Resolved{' '}
                      {formatDateOnly(c.updatedAt)}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onNavigate(`/officer/cases/${c.id}`)}
                  >
                    Case Details
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // 8. NOTIFICATIONS (/officer/notifications)
  if (currentPath === '/officer/notifications') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E5E9F0]">
          <div>
            <p className="text-xs font-semibold text-[#174EA6]">Case Event Feed</p>
            <h1 className="font-display text-2xl font-semibold text-[#0B1F45] mt-1">
              Notifications
            </h1>
            <p className="text-sm text-[#667085] mt-1">
              Alerts for newly assigned cases, reassignments, and cases requiring attention.
            </p>
          </div>

          {notifications.length > 0 && (
            <Button variant="secondary" size="sm" onClick={onMarkAllNotificationsRead}>
              Mark All as Read
            </Button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E5E9F0] p-8 sm:p-10 space-y-5">
            <div className="flex items-start gap-3.5">
              <span className="w-10 h-10 rounded-xl bg-[#EEF4FD] text-[#174EA6] flex items-center justify-center shrink-0">
                <Bell className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="space-y-1.5">
                <h2 className="font-display text-base font-semibold text-[#172033]">
                  No Live Notifications in Current Session
                </h2>
                <p className="text-sm text-[#667085] leading-relaxed max-w-2xl">
                  Real-time officer notifications are not simulated with placeholder alerts. When
                  connected to the backend notification service (
                  <code className="font-mono text-xs text-[#174EA6]">
                    {API_CONFIG.BASE_URL}
                    {API_CONFIG.ENDPOINTS.OFFICER_NOTIFICATIONS}
                  </code>
                  ) or when an Administrator assigns a case to you during this session, alerts
                  appear here automatically.
                </p>
              </div>
            </div>

            <div className="pt-5 border-t border-[#E5E9F0] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-xs">
              {[
                { title: 'New case assigned', detail: 'Triggered on triage assignment' },
                { title: 'Case reassigned', detail: 'Triggered when ownership changes' },
                { title: 'Case requiring attention', detail: 'Triggered on follow-up replies' },
                { title: 'Administrative updates', detail: 'Triggered on supervisory guidance' },
              ].map((evt) => (
                <div
                  key={evt.title}
                  className="border-t border-[#E5E9F0] pt-3 space-y-1"
                >
                  <p className="font-semibold text-[#172033]">{evt.title}</p>
                  <p className="text-[#667085]">{evt.detail}</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[#E5E9F0] divide-y divide-[#E5E9F0]">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  n.read ? 'bg-white' : 'bg-[#EEF4FD]/45'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#0B1F45]">
                      {n.caseReference}
                    </span>
                    {!n.read && (
                      <span className="text-[11px] font-semibold text-[#174EA6]">· Unread</span>
                    )}
                    <span className="text-xs text-[#667085] tabular-nums">
                      · {formatDateTime(n.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#172033]">{n.title}</p>
                  <p className="text-xs text-[#667085]">{n.message}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!n.read && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onMarkNotificationRead(n.id)}
                    >
                      Mark Read
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      onMarkNotificationRead(n.id);
                      onNavigate(`/officer/cases/${n.caseId}`);
                    }}
                  >
                    Open Case
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // 9. MY PROFILE (/officer/profile)
  if (currentPath === '/officer/profile') {
    return (
      <div className="max-w-3xl space-y-6">
        <div className="pb-5 border-b border-[#E5E9F0]">
          <p className="text-xs font-semibold text-[#174EA6]">Account Information</p>
          <h1 className="font-display text-2xl font-semibold text-[#0B1F45] mt-1">My Profile</h1>
          <p className="text-sm text-[#667085] mt-1">
            Your Case Officer identity, assigned unit, and workspace display preferences.
          </p>
        </div>

        <section className="bg-white rounded-2xl border border-[#E5E9F0] p-6 space-y-5">
          <div className="flex items-center gap-3.5 pb-4 border-b border-[#E5E9F0]">
            <span className="w-11 h-11 rounded-full bg-[#0B1F45] text-[#F5B800] flex items-center justify-center">
              <User className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-base font-semibold text-[#0B1F45]">
                {officerSession.fullName}
              </p>
              <p className="text-xs text-[#667085]">{officerSession.department}</p>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
            <div>
              <dt className="text-xs text-[#667085]">Full Name</dt>
              <dd className="font-medium text-[#172033] mt-0.5">{officerSession.fullName}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#667085]">Email Address</dt>
              <dd className="font-medium text-[#172033] mt-0.5">{officerSession.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#667085]">Account Role (Read-Only)</dt>
              <dd className="font-mono text-xs font-semibold text-[#174EA6] mt-1">
                {officerSession.role}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#667085]">Session Authenticated</dt>
              <dd className="text-xs text-[#172033] tabular-nums mt-1">
                {formatDateTime(officerSession.authenticatedAt)}
              </dd>
            </div>
          </dl>

          <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#E5E9F0] flex items-start gap-3 text-xs text-[#667085]">
            <ShieldCheck className="w-4 h-4 text-[#16865B] mt-0.5 shrink-0" aria-hidden="true" />
            <p className="leading-relaxed">
              Account roles and administrative permissions are centrally managed and cannot be
              modified from the Case Officer Dashboard.
            </p>
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-[#E5E9F0] p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#172033]">
            Workspace Preferences
          </h2>
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-[#172033]">Compact case table rows</p>
              <p className="text-xs text-[#667085]">
                Reduces vertical padding in My Assigned Cases table for denser review.
              </p>
            </div>
            <input
              type="checkbox"
              checked={compactRows}
              onChange={(e) => setCompactRows(e.target.checked)}
              className="w-4 h-4 accent-[#174EA6]"
            />
          </label>
        </section>
      </div>
    );
  }

  // 10. HELP AND SUPPORT (/officer/help)
  return (
    <div className="max-w-4xl space-y-6">
      <div className="pb-5 border-b border-[#E5E9F0]">
        <p className="text-xs font-semibold text-[#174EA6]">Officer Guidance</p>
        <h1 className="font-display text-2xl font-semibold text-[#0B1F45] mt-1">
          Help and Support
        </h1>
        <p className="text-sm text-[#667085] mt-1">
          Operational guidance for reviewing assigned reports, handling evidence safely, and
          recording internal notes.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-[#E5E9F0] p-6 space-y-2.5">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B1F45]">
            <HelpCircle className="w-4 h-4 text-[#174EA6]" aria-hidden="true" />
            <span>Status Transition Policy</span>
          </div>
          <p className="text-xs text-[#667085] leading-relaxed">
            New assignments transition to <strong>Under Review</strong> once assessment begins. From
            there, cases may move to <strong>Additional Information Required</strong> or{' '}
            <strong>Resolved</strong>. Every update is logged in Case Activity History.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5E9F0] p-6 space-y-2.5">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B1F45]">
            <BookOpen className="w-4 h-4 text-[#174EA6]" aria-hidden="true" />
            <span>Evidence &amp; Privacy Boundaries</span>
          </div>
          <p className="text-xs text-[#667085] leading-relaxed">
            Internal notes are visible only inside authorised officer/admin workspaces and are never
            exposed on public tracking. Evidence files never generate public URLs.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E5E9F0] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-sm font-semibold text-[#172033]">
            Need operational or technical assistance?
          </h2>
          <p className="text-xs text-[#667085] mt-0.5">
            Consult the Safety Resources library or submit an internal help desk inquiry.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="secondary" size="sm" onClick={() => onNavigate('/resources')}>
            Safety Resources
          </Button>
          <Button variant="blue" size="sm" onClick={() => onNavigate('/contact')}>
            Contact Support Desk
          </Button>
        </div>
      </div>
    </div>
  );
}
