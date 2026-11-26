import {
  Activity,
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileCheck2,
  FileText,
  FolderOpen,
  Inbox,
  LayoutDashboard,
  Menu,
  RotateCcw,
  Search,
  Settings,
  Shield,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { API_CONFIG, formatBytes, formatDateOnly, formatDateTime } from '../../lib/api';
import { INCIDENT_CATEGORIES, SAMPLE_REVIEWERS } from '../../lib/mockData';
import type {
  AdminNavSection,
  AppRoute,
  AuditLogEntry,
  CaseReport,
  CaseStatus,
  EvidenceFile,
} from '../../types';

interface AdminDashboardPageProps {
  cases: CaseReport[];
  auditLogs: AuditLogEntry[];
  onUpdateCaseStatus: (caseId: string, status: CaseStatus, reviewer?: string) => void;
  onAddCaseNote: (
    caseId: string,
    content: string,
    author?: string,
    role?: string,
    isInternal?: boolean
  ) => void;
  onResetDemoData: () => void;
  onNavigate: (route: AppRoute) => void;
}

const SIDEBAR_ITEMS: {
  id: AdminNavSection;
  label: string;
  Icon: typeof LayoutDashboard;
}[] = [
  { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
  { id: 'all-reports', label: 'All Reports', Icon: FolderOpen },
  { id: 'new-submissions', label: 'New Submissions', Icon: Inbox },
  { id: 'under-review', label: 'Under Review', Icon: Clock },
  { id: 'info-required', label: 'Additional Info Required', Icon: AlertCircle },
  { id: 'resolved', label: 'Resolved Cases', Icon: CheckCircle2 },
  { id: 'evidence', label: 'Evidence', Icon: FileCheck2 },
  { id: 'audit-logs', label: 'Audit Logs', Icon: Activity },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

const PAGE_SIZE = 5;

export function AdminDashboardPage({
  cases,
  auditLogs,
  onUpdateCaseStatus,
  onAddCaseNote,
  onResetDemoData,
  onNavigate,
}: AdminDashboardPageProps) {
  const [activeSection, setActiveSection] = useState<AdminNavSection>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Table filtering & pagination state
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [page, setPage] = useState(1);

  // Selected case detail state
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<CaseStatus>('New Submission');
  const [draftReviewer, setDraftReviewer] = useState<string>('Unassigned');
  const [draftNote, setDraftNote] = useState('');
  const [updateSavedBanner, setUpdateSavedBanner] = useState(false);

  // Evidence preview & reset confirm modals
  const [inspectEvidence, setInspectEvidence] = useState<{
    file: EvidenceFile;
    caseRef: string;
  } | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  // Live computed KPI counts
  const kpis = useMemo(() => {
    const total = cases.length;
    const newCount = cases.filter((c) => c.status === 'New Submission').length;
    const reviewCount = cases.filter((c) => c.status === 'Under Review').length;
    const resolvedCount = cases.filter((c) => c.status === 'Resolved').length;
    return { total, newCount, reviewCount, resolvedCount };
  }, [cases]);

  // Determine effective status filter from sidebar section
  const sectionForcedStatus: CaseStatus | null = useMemo(() => {
    if (activeSection === 'new-submissions') return 'New Submission';
    if (activeSection === 'under-review') return 'Under Review';
    if (activeSection === 'info-required') return 'Additional Information Required';
    if (activeSection === 'resolved') return 'Resolved';
    return null;
  }, [activeSection]);

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cases.filter((item) => {
      const effectiveStatus = sectionForcedStatus ?? (statusFilter === 'All' ? null : statusFilter);
      if (effectiveStatus && item.status !== effectiveStatus) return false;
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (q) {
        const hay = `${item.reference} ${item.category} ${item.platform} ${item.assignedReviewer}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [cases, searchQuery, categoryFilter, statusFilter, sectionForcedStatus]);

  const totalPages = Math.max(1, Math.ceil(filteredCases.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedCases = filteredCases.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const selectedCase = selectedCaseId
    ? cases.find((c) => c.id === selectedCaseId) ?? null
    : null;

  const openCaseDetail = (c: CaseReport) => {
    setSelectedCaseId(c.id);
    setDraftStatus(c.status);
    setDraftReviewer(c.assignedReviewer);
    setDraftNote('');
    setUpdateSavedBanner(false);
  };

  const handleSaveCaseControls = () => {
    if (!selectedCase) return;
    onUpdateCaseStatus(selectedCase.id, draftStatus, draftReviewer);
    setUpdateSavedBanner(true);
    window.setTimeout(() => setUpdateSavedBanner(false), 2500);
  };

  const handleAddInternalNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCase || !draftNote.trim()) return;
    const authorName =
      draftReviewer !== 'Unassigned' ? draftReviewer.split(' (')[0] : 'Case Officer';
    onAddCaseNote(selectedCase.id, draftNote, authorName, 'Case Officer', true);
    setDraftNote('');
  };

  const handleConfirmReset = () => {
    onResetDemoData();
    setSearchQuery('');
    setCategoryFilter('All');
    setStatusFilter('All');
    setPage(1);
    setSelectedCaseId(null);
    setDraftNote('');
    setUpdateSavedBanner(false);
    setConfirmResetOpen(false);
  };

  const allEvidenceEntries = useMemo(() => {
    return cases.flatMap((c) =>
      c.evidence.map((ev) => ({
        caseId: c.id,
        caseRef: c.reference,
        category: c.category,
        status: c.status,
        file: ev,
      }))
    );
  }, [cases]);

  const handleSelectSection = (sec: AdminNavSection) => {
    setActiveSection(sec);
    setSelectedCaseId(null);
    setPage(1);
    setMobileSidebarOpen(false);
  };

  const isTableSection = [
    'overview',
    'all-reports',
    'new-submissions',
    'under-review',
    'info-required',
    'resolved',
  ].includes(activeSection);

  const currentSectionLabel =
    SIDEBAR_ITEMS.find((s) => s.id === activeSection)?.label ?? 'Overview';

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex flex-col lg:flex-row">
      {/* Mobile Admin Header Bar */}
      <div className="lg:hidden bg-[#1A2A4A] text-white px-4 h-14 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <Shield className="w-5 h-5 text-[#2EC4B6]" aria-hidden="true" />
          <span className="font-display font-bold text-sm">COHDARP SafeSpace · Officer</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileSidebarOpen((v) => !v)}
          aria-label="Toggle dashboard navigation"
          className="inline-flex items-center justify-center w-10 h-10 rounded-lg hover:bg-white/10 cursor-pointer"
        >
          {mobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Deep Navy Sidebar */}
      <aside
        aria-label="Case management navigation"
        className={`${
          mobileSidebarOpen ? 'block' : 'hidden'
        } lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-[#1A2A4A] text-white border-r border-white/10`}
      >
        <div className="hidden lg:flex items-center gap-2.5 px-5 h-16 border-b border-white/10">
          <Shield className="w-5 h-5 text-[#2EC4B6] shrink-0" aria-hidden="true" />
          <span className="font-display font-bold text-base tracking-tight whitespace-nowrap">
            COHDARP SafeSpace
          </span>
        </div>

        <div className="px-4 py-3 border-b border-white/10">
          <p className="text-xs font-medium text-white/65">Administrative Workspace</p>
          <p className="text-xs font-semibold text-[#2EC4B6] mt-0.5">
            Sample Case Management
          </p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.Icon;
            const active = activeSection === item.id && !selectedCase;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectSection(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer text-left ${
                  active
                    ? 'bg-[#2EC4B6] text-[#1A2A4A] font-semibold'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'new-submissions' && kpis.newCount > 0 && (
                  <span
                    className={`text-xs tabular-nums px-1.5 py-0.5 rounded ${
                      active ? 'bg-[#1A2A4A] text-white' : 'bg-white/15 text-white'
                    }`}
                  >
                    {kpis.newCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold text-white/85 hover:bg-white/10 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#2EC4B6]" aria-hidden="true" />
            <span>Return to Public Site</span>
          </button>
        </div>
      </aside>

      {/* Main Off-white Content Canvas */}
      <main className="flex-1 min-w-0">
        {/* Top Breadcrumb Bar */}
        <div className="bg-white border-b border-[#D9DEE5] px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="text-[#667085] hidden sm:inline">Case Officer Console</span>
            <span className="text-[#667085] hidden sm:inline">/</span>
            <span className="font-display font-bold text-[#1A2A4A] truncate">
              {selectedCase ? `Case ${selectedCase.reference}` : currentSectionLabel}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs text-[#667085] hidden md:inline">
              Fictional Sample Dataset
            </span>
            <Button variant="secondary" size="sm" onClick={() => onNavigate('report')}>
              New Sample Intake
            </Button>
          </div>
        </div>

        <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-6">
          {/* CASE DETAILS VIEW */}
          {selectedCase ? (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <Button variant="secondary" size="sm" onClick={() => setSelectedCaseId(null)}>
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Back to Reports List</span>
                </Button>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-[#667085]">
                    {selectedCase.isSampleRecord ? 'Sample Record' : 'Session Submission'}
                  </span>
                  <StatusBadge status={selectedCase.status} />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column: Case Details, Evidence, Activity History */}
                <div className="lg:col-span-8 space-y-6">
                  <div className="bg-white rounded-xl border border-[#D9DEE5] p-6 space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#D9DEE5]">
                      <div>
                        <p className="text-xs text-[#667085]">Report Reference</p>
                        <h1 className="font-mono text-2xl font-bold text-[#1A2A4A] tabular-nums mt-0.5">
                          {selectedCase.reference}
                        </h1>
                      </div>
                      <div className="text-left sm:text-right text-xs text-[#667085] space-y-1">
                        <p className="tabular-nums">
                          Submitted: {formatDateTime(selectedCase.submittedAt)}
                        </p>
                        <p className="tabular-nums">
                          Verification Code:{' '}
                          <span className="font-mono font-semibold text-[#1A2A4A]">
                            {selectedCase.verificationCode}
                          </span>
                        </p>
                      </div>
                    </div>

                    <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                      <div>
                        <dt className="text-xs text-[#667085]">Incident Category</dt>
                        <dd className="font-semibold text-[#1A2A4A] mt-0.5">
                          {selectedCase.category}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#667085]">Platform</dt>
                        <dd className="font-semibold text-[#1A2A4A] mt-0.5">
                          {selectedCase.platform}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#667085]">Ongoing Status</dt>
                        <dd className="font-semibold text-[#1A2A4A] capitalize mt-0.5">
                          {selectedCase.isOngoing}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#667085]">Incident Date</dt>
                        <dd className="font-medium text-[#1A2A4A] tabular-nums mt-0.5">
                          {selectedCase.incidentDate} ({selectedCase.incidentTime || 'Approx.'})
                        </dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="text-xs text-[#667085]">Involved Handle / Account</dt>
                        <dd className="font-mono text-xs text-[#1A2A4A] mt-1">
                          {selectedCase.involvedHandle || 'Not supplied'}
                        </dd>
                      </div>
                    </dl>

                    <div className="pt-4 border-t border-[#D9DEE5]">
                      <h2 className="text-xs font-bold text-[#1A2A4A] mb-2">
                        Incident Description
                      </h2>
                      <p className="text-sm text-[#1A2A4A] leading-relaxed whitespace-pre-wrap">
                        {selectedCase.description}
                      </p>
                    </div>
                  </div>

                  {/* Evidence Attachments */}
                  <div className="bg-white rounded-xl border border-[#D9DEE5] p-6 space-y-4">
                    <h2 className="font-display text-base font-bold text-[#1A2A4A]">
                      Evidence Attachments ({selectedCase.evidence.length})
                    </h2>
                    {selectedCase.evidence.length === 0 ? (
                      <p className="text-sm text-[#667085]">
                        No evidence files attached to this case record.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {selectedCase.evidence.map((ev) => (
                          <div
                            key={ev.id}
                            className="p-3.5 rounded-lg border border-[#D9DEE5] bg-[#F7F8FA] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <FileText
                                className="w-4 h-4 text-[#5B4EDB] shrink-0"
                                aria-hidden="true"
                              />
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-[#1A2A4A] truncate">
                                  {ev.name}
                                </p>
                                <p className="font-mono text-[11px] text-[#667085] truncate">
                                  {formatBytes(ev.sizeBytes)} · SHA-256: {ev.sha256Preview}
                                </p>
                              </div>
                            </div>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() =>
                                setInspectEvidence({ file: ev, caseRef: selectedCase.reference })
                              }
                            >
                              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Inspect</span>
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Notes & Activity History */}
                  <div className="bg-white rounded-xl border border-[#D9DEE5] p-6 space-y-5">
                    <h2 className="font-display text-base font-bold text-[#1A2A4A]">
                      Administrative Notes & Activity History
                    </h2>

                    <form onSubmit={handleAddInternalNote} className="space-y-3">
                      <label htmlFor="admin-note-input" className="block text-xs font-semibold text-[#1A2A4A]">
                        Record Internal Case Note
                      </label>
                      <textarea
                        id="admin-note-input"
                        rows={3}
                        value={draftNote}
                        onChange={(e) => setDraftNote(e.target.value)}
                        placeholder="Record review findings, platform escalation guidance, or verification notes…"
                        className="w-full p-3 rounded-lg border border-[#D9DEE5] bg-[#F7F8FA] focus:bg-white text-sm text-[#1A2A4A] focus:border-[#2EC4B6] focus:outline-none"
                      />
                      <Button type="submit" variant="navy" size="sm" disabled={!draftNote.trim()}>
                        Save Case Note
                      </Button>
                    </form>

                    {selectedCase.notes.length > 0 && (
                      <div className="space-y-2.5 pt-2">
                        <h3 className="text-xs font-bold text-[#667085]">Recorded Notes</h3>
                        {selectedCase.notes.map((n) => (
                          <div
                            key={n.id}
                            className="p-4 rounded-lg bg-[#F7F8FA] border border-[#D9DEE5] space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-semibold text-[#1A2A4A]">
                                {n.author} · {n.role}
                              </span>
                              <span className="text-[#667085] tabular-nums">
                                {formatDateTime(n.createdAt)}
                              </span>
                            </div>
                            <p className="text-sm text-[#1A2A4A] leading-relaxed">{n.content}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="pt-2">
                      <h3 className="text-xs font-bold text-[#667085] mb-3">Activity Timeline</h3>
                      <ol className="space-y-3 border-l border-[#D9DEE5] pl-4 ml-1.5">
                        {selectedCase.activityHistory.map((act) => (
                          <li key={act.id} className="relative">
                            <span
                              aria-hidden="true"
                              className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-[#2EC4B6] border-2 border-white"
                            />
                            <p className="text-xs font-semibold text-[#1A2A4A]">{act.action}</p>
                            <p className="text-xs text-[#667085] mt-0.5">{act.detail}</p>
                            <p className="text-[11px] text-[#667085] tabular-nums mt-0.5">
                              {formatDateTime(act.timestamp)} · {act.actor}
                            </p>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                </div>

                {/* Right Column: Case Controls */}
                <div className="lg:col-span-4 bg-white rounded-xl border border-[#D9DEE5] p-6 space-y-5">
                  <h2 className="font-display text-base font-bold text-[#1A2A4A]">
                    Case Management Controls
                  </h2>

                  <div className="space-y-4">
                    <div>
                      <label
                        htmlFor="case-status-select"
                        className="block text-xs font-semibold text-[#1A2A4A] mb-1.5"
                      >
                        Case Status
                      </label>
                      <select
                        id="case-status-select"
                        value={draftStatus}
                        onChange={(e) => setDraftStatus(e.target.value as CaseStatus)}
                        className="w-full h-11 px-3 rounded-lg border border-[#D9DEE5] bg-white text-sm text-[#1A2A4A] focus:border-[#2EC4B6] focus:outline-none"
                      >
                        <option value="New Submission">New Submission</option>
                        <option value="Under Review">Under Review</option>
                        <option value="Additional Information Required">
                          Additional Information Required
                        </option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="case-reviewer-select"
                        className="block text-xs font-semibold text-[#1A2A4A] mb-1.5"
                      >
                        Assigned Reviewer
                      </label>
                      <select
                        id="case-reviewer-select"
                        value={draftReviewer}
                        onChange={(e) => setDraftReviewer(e.target.value)}
                        className="w-full h-11 px-3 rounded-lg border border-[#D9DEE5] bg-white text-sm text-[#1A2A4A] focus:border-[#2EC4B6] focus:outline-none"
                      >
                        {SAMPLE_REVIEWERS.map((rev) => (
                          <option key={rev} value={rev}>
                            {rev}
                          </option>
                        ))}
                      </select>
                    </div>

                    <Button
                      variant="primary"
                      className="w-full"
                      onClick={handleSaveCaseControls}
                    >
                      Update Case Status
                    </Button>

                    {updateSavedBanner && (
                      <p
                        role="status"
                        className="text-xs font-semibold text-[#158A7E] flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Case status updated in prototype session.</span>
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* KPI CARDS (Shown on Overview) */}
              {activeSection === 'overview' && (
                <section aria-label="Case overview metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white rounded-xl border border-[#D9DEE5] p-5">
                    <p className="text-xs font-medium text-[#667085]">Total Reports</p>
                    <p className="font-display text-3xl font-bold text-[#1A2A4A] tabular-nums mt-2">
                      {kpis.total}
                    </p>
                    <p className="text-xs text-[#667085] mt-1">Sample & session records</p>
                  </div>

                  <div className="bg-white rounded-xl border border-[#D9DEE5] p-5">
                    <p className="text-xs font-medium text-[#667085]">New Submissions</p>
                    <p className="font-display text-3xl font-bold text-[#1A2A4A] tabular-nums mt-2">
                      {kpis.newCount}
                    </p>
                    <p className="text-xs text-[#5B4EDB] font-medium mt-1">Awaiting initial triage</p>
                  </div>

                  <div className="bg-white rounded-xl border border-[#D9DEE5] p-5">
                    <p className="text-xs font-medium text-[#667085]">Under Review</p>
                    <p className="font-display text-3xl font-bold text-[#1A2A4A] tabular-nums mt-2">
                      {kpis.reviewCount}
                    </p>
                    <p className="text-xs text-[#158A7E] font-medium mt-1">Active officer assessment</p>
                  </div>

                  <div className="bg-white rounded-xl border border-[#D9DEE5] p-5">
                    <p className="text-xs font-medium text-[#667085]">Resolved Cases</p>
                    <p className="font-display text-3xl font-bold text-[#1A2A4A] tabular-nums mt-2">
                      {kpis.resolvedCount}
                    </p>
                    <p className="text-xs text-[#667085] mt-1">Completed documentation</p>
                  </div>
                </section>
              )}

              {/* REPORTS TABLE SECTION */}
              {isTableSection && (
                <section className="bg-white rounded-xl border border-[#D9DEE5] overflow-hidden">
                  <div className="p-5 border-b border-[#D9DEE5] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div>
                      <h1 className="font-display text-lg font-bold text-[#1A2A4A]">
                        {activeSection === 'overview' ? 'Recent Incident Reports' : currentSectionLabel}
                      </h1>
                      <p className="text-xs text-[#667085] mt-0.5 tabular-nums">
                        Showing {filteredCases.length} record{filteredCases.length === 1 ? '' : 's'}
                      </p>
                    </div>

                    {/* Search and Filters */}
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <div className="relative">
                        <Search
                          className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2"
                          aria-hidden="true"
                        />
                        <label htmlFor="admin-case-search" className="sr-only">
                          Search reports
                        </label>
                        <input
                          id="admin-case-search"
                          type="search"
                          value={searchQuery}
                          onChange={(e) => {
                            setSearchQuery(e.target.value);
                            setPage(1);
                          }}
                          placeholder="Search reference or platform…"
                          className="w-full sm:w-56 h-10 pl-9 pr-3 rounded-lg border border-[#D9DEE5] bg-[#F7F8FA] focus:bg-white text-xs text-[#1A2A4A] focus:border-[#2EC4B6] focus:outline-none"
                        />
                      </div>

                      <select
                        aria-label="Filter by category"
                        value={categoryFilter}
                        onChange={(e) => {
                          setCategoryFilter(e.target.value);
                          setPage(1);
                        }}
                        className="h-10 px-3 rounded-lg border border-[#D9DEE5] bg-white text-xs text-[#1A2A4A] focus:border-[#2EC4B6] focus:outline-none"
                      >
                        <option value="All">All Categories</option>
                        {INCIDENT_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>

                      {!sectionForcedStatus && (
                        <select
                          aria-label="Filter by status"
                          value={statusFilter}
                          onChange={(e) => {
                            setStatusFilter(e.target.value);
                            setPage(1);
                          }}
                          className="h-10 px-3 rounded-lg border border-[#D9DEE5] bg-white text-xs text-[#1A2A4A] focus:border-[#2EC4B6] focus:outline-none"
                        >
                          <option value="All">All Statuses</option>
                          <option value="New Submission">New Submission</option>
                          <option value="Under Review">Under Review</option>
                          <option value="Additional Information Required">
                            Additional Information Required
                          </option>
                          <option value="Resolved">Resolved</option>
                        </select>
                      )}
                    </div>
                  </div>

                  {paginatedCases.length === 0 ? (
                    <div className="p-10 text-center space-y-2">
                      <p className="font-display text-base font-bold text-[#1A2A4A]">
                        No matching cases
                      </p>
                      <p className="text-sm text-[#667085]">
                        Adjust your search or filter criteria to see available sample reports.
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Desktop Data Table */}
                      <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                          <thead>
                            <tr className="bg-[#F7F8FA] border-b border-[#D9DEE5] text-xs font-semibold text-[#667085]">
                              <th className="py-3 px-5">Report Reference</th>
                              <th className="py-3 px-4">Incident Category</th>
                              <th className="py-3 px-4">Date Submitted</th>
                              <th className="py-3 px-4">Case Status</th>
                              <th className="py-3 px-4">Assigned Reviewer</th>
                              <th className="py-3 px-5 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#D9DEE5]">
                            {paginatedCases.map((c) => (
                              <tr
                                key={c.id}
                                className="hover:bg-[#F7F8FA]/80 transition-colors"
                              >
                                <td className="py-3.5 px-5 font-mono text-xs font-semibold text-[#1A2A4A] tabular-nums">
                                  {c.reference}
                                </td>
                                <td className="py-3.5 px-4 text-[#1A2A4A]">
                                  <div className="font-medium">{c.category}</div>
                                  <div className="text-xs text-[#667085]">{c.platform}</div>
                                </td>
                                <td className="py-3.5 px-4 text-xs text-[#667085] tabular-nums whitespace-nowrap">
                                  {formatDateOnly(c.submittedAt)}
                                </td>
                                <td className="py-3.5 px-4">
                                  <StatusBadge status={c.status} size="sm" />
                                </td>
                                <td className="py-3.5 px-4 text-xs text-[#1A2A4A]">
                                  {c.assignedReviewer}
                                </td>
                                <td className="py-3.5 px-5 text-right">
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => openCaseDetail(c)}
                                  >
                                    <span>View Case</span>
                                  </Button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile Responsive Card List */}
                      <div className="md:hidden divide-y divide-[#D9DEE5]">
                        {paginatedCases.map((c) => (
                          <div key={c.id} className="p-4 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-xs font-bold text-[#1A2A4A] tabular-nums">
                                {c.reference}
                              </span>
                              <StatusBadge status={c.status} size="sm" />
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-[#1A2A4A]">{c.category}</p>
                              <p className="text-xs text-[#667085] mt-0.5">
                                {c.platform} · {formatDateOnly(c.submittedAt)}
                              </p>
                            </div>
                            <div className="flex items-center justify-between gap-3 pt-1">
                              <span className="text-xs text-[#667085] truncate">
                                {c.assignedReviewer}
                              </span>
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => openCaseDetail(c)}
                              >
                                View Case
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Pagination Footer */}
                      <div className="px-5 py-3.5 bg-[#F7F8FA] border-t border-[#D9DEE5] flex items-center justify-between gap-4 text-xs text-[#667085]">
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
              )}

              {/* EVIDENCE REGISTRY VIEW */}
              {activeSection === 'evidence' && (
                <section className="bg-white rounded-xl border border-[#D9DEE5] overflow-hidden">
                  <div className="p-5 border-b border-[#D9DEE5]">
                    <h1 className="font-display text-lg font-bold text-[#1A2A4A]">
                      Evidence Registry
                    </h1>
                    <p className="text-xs text-[#667085] mt-0.5">
                      Centralised index of submitted attachment placeholders and integrity previews
                      across sample cases.
                    </p>
                  </div>
                  <div className="divide-y divide-[#D9DEE5]">
                    {allEvidenceEntries.map((entry) => (
                      <div
                        key={`${entry.caseId}-${entry.file.id}`}
                        className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F7F8FA]/70"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-[#158A7E] tabular-nums">
                              {entry.caseRef}
                            </span>
                            <span className="text-xs text-[#667085]">· {entry.category}</span>
                          </div>
                          <p className="text-sm font-semibold text-[#1A2A4A] truncate">
                            {entry.file.name}
                          </p>
                          <p className="font-mono text-[11px] text-[#667085] truncate">
                            {formatBytes(entry.file.sizeBytes)} · SHA-256:{' '}
                            {entry.file.sha256Preview}
                          </p>
                        </div>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            setInspectEvidence({ file: entry.file, caseRef: entry.caseRef })
                          }
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Inspect Metadata</span>
                        </Button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* AUDIT LOGS VIEW */}
              {activeSection === 'audit-logs' && (
                <section className="bg-white rounded-xl border border-[#D9DEE5] overflow-hidden">
                  <div className="p-5 border-b border-[#D9DEE5]">
                    <h1 className="font-display text-lg font-bold text-[#1A2A4A]">Audit Logs</h1>
                    <p className="text-xs text-[#667085] mt-0.5">
                      Chronological prototype record of case intake, status changes, and note
                      additions.
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-[#F7F8FA] border-b border-[#D9DEE5] text-xs font-semibold text-[#667085]">
                          <th className="py-3 px-5">Timestamp</th>
                          <th className="py-3 px-4">Case Ref</th>
                          <th className="py-3 px-4">Event</th>
                          <th className="py-3 px-4">Actor</th>
                          <th className="py-3 px-5">Summary</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D9DEE5]">
                        {auditLogs.map((log) => (
                          <tr key={log.id} className="hover:bg-[#F7F8FA]/70">
                            <td className="py-3 px-5 text-xs text-[#667085] tabular-nums whitespace-nowrap">
                              {formatDateTime(log.timestamp)}
                            </td>
                            <td className="py-3 px-4 font-mono text-xs font-semibold text-[#1A2A4A] tabular-nums">
                              {log.caseReference}
                            </td>
                            <td className="py-3 px-4 text-xs font-medium text-[#1A2A4A] whitespace-nowrap">
                              {log.eventType}
                            </td>
                            <td className="py-3 px-4 text-xs text-[#667085] whitespace-nowrap">
                              {log.actor}
                            </td>
                            <td className="py-3 px-5 text-xs text-[#1A2A4A]">{log.summary}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* SETTINGS & BACKEND INTEGRATION READINESS */}
              {activeSection === 'settings' && (
                <section className="space-y-6">
                  <div className="bg-white rounded-xl border border-[#D9DEE5] p-6 space-y-4">
                    <h1 className="font-display text-lg font-bold text-[#1A2A4A]">
                      Prototype Settings & Backend Integration Readiness
                    </h1>
                    <p className="text-sm text-[#667085] leading-relaxed">
                      This frontend operates in demonstration mode using local session state and
                      fictional sample records. Structured REST service contracts are isolated in
                      the client API module for future connection to a Node.js + Express.js backend,
                      PostgreSQL database, and private object storage.
                    </p>

                    <div className="p-4 rounded-xl bg-[#F7F8FA] border border-[#D9DEE5] space-y-2">
                      <p className="text-xs font-bold text-[#1A2A4A]">Configured API Endpoints</p>
                      <ul className="font-mono text-xs text-[#667085] space-y-1">
                        <li>POST {API_CONFIG.BASE_URL}{API_CONFIG.ENDPOINTS.SUBMIT_REPORT}</li>
                        <li>POST {API_CONFIG.BASE_URL}{API_CONFIG.ENDPOINTS.TRACK_REPORT}</li>
                        <li>POST {API_CONFIG.BASE_URL}{API_CONFIG.ENDPOINTS.UPLOAD_EVIDENCE}</li>
                        <li>GET/PATCH {API_CONFIG.BASE_URL}{API_CONFIG.ENDPOINTS.ADMIN_CASES}</li>
                        <li>GET {API_CONFIG.BASE_URL}{API_CONFIG.ENDPOINTS.ADMIN_AUDIT_LOGS}</li>
                      </ul>
                    </div>

                    <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-[#D9DEE5]">
                      <div>
                        <p className="text-sm font-semibold text-[#1A2A4A]">
                          Reset Demonstration Dataset
                        </p>
                        <p className="text-xs text-[#667085]">
                          Restore the initial fictional sample records and clear prototype changes
                          from this browser session.
                        </p>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setConfirmResetOpen(true)}
                      >
                        <RotateCcw className="w-4 h-4" aria-hidden="true" />
                        <span>Reset Sample Data</span>
                      </Button>
                    </div>
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </main>

      {/* Evidence Inspection Modal */}
      <Modal
        isOpen={Boolean(inspectEvidence)}
        onClose={() => setInspectEvidence(null)}
        title="Evidence Record Preview"
        description={
          inspectEvidence ? `Associated Case: ${inspectEvidence.caseRef}` : undefined
        }
      >
        {inspectEvidence && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[#F7F8FA] border border-[#D9DEE5] space-y-2 text-sm">
              <div>
                <span className="text-xs text-[#667085]">Filename</span>
                <p className="font-semibold text-[#1A2A4A]">{inspectEvidence.file.name}</p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <span className="text-xs text-[#667085]">MIME Type</span>
                  <p className="font-mono text-xs text-[#1A2A4A]">{inspectEvidence.file.mimeType}</p>
                </div>
                <div>
                  <span className="text-xs text-[#667085]">File Size</span>
                  <p className="font-mono text-xs text-[#1A2A4A] tabular-nums">
                    {formatBytes(inspectEvidence.file.sizeBytes)}
                  </p>
                </div>
              </div>
              <div className="pt-1">
                <span className="text-xs text-[#667085]">Integrity Digest (SHA-256 Preview)</span>
                <p className="font-mono text-xs text-[#158A7E] break-all">
                  {inspectEvidence.file.sha256Preview}
                </p>
              </div>
            </div>

            {inspectEvidence.file.previewUrl ? (
              <img
                src={inspectEvidence.file.previewUrl}
                alt={`Evidence attachment ${inspectEvidence.file.name}`}
                className="w-full max-h-72 object-contain rounded-lg border border-[#D9DEE5] bg-[#F7F8FA]"
              />
            ) : (
              <div className="p-6 rounded-xl border border-dashed border-[#D9DEE5] text-center text-xs text-[#667085]">
                Sample attachment placeholder. In production, authorised reviewers retrieve encrypted
                objects via time-limited signed URLs from private storage.
              </div>
            )}

            <div className="flex justify-end">
              <Button variant="navy" size="sm" onClick={() => setInspectEvidence(null)}>
                Close Preview
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Reset Confirmation Modal */}
      <Modal
        isOpen={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Reset Sample Data?"
        description="This will restore the default fictional case records and audit logs in your browser session."
      >
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" size="sm" onClick={() => setConfirmResetOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleConfirmReset}
          >
            Confirm Reset
          </Button>
        </div>
      </Modal>
    </div>
  );
}
