import {
  Activity,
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
  MessageSquareText,
  Search,
  UserCheck,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { FolderCard } from '../../components/ui/FolderCard';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { API_CONFIG, formatBytes, formatDateOnly, formatDateTime } from '../../lib/api';
import { useEvidencePreview } from '../../hooks/useEvidencePreview';
import { INCIDENT_CATEGORIES } from '../../lib/mockData';
import type {
  AppPath,
  AuditLogEntry,
  CaseReport,
  CaseStatus,
  EvidenceFile,
  OfficerAccount,
} from '../../types';

interface AdminDashboardPageProps {
  currentPath: AppPath;
  statusFilterHint: string;
  onNavigate: (path: AppPath, statusHint?: string) => void;
  adminCases: CaseReport[];
  adminAuditLogs: AuditLogEntry[];
  onUpdateCaseStatus: (caseId: string, status: CaseStatus, officerId?: string) => Promise<void>;
  onAddAdminCaseNote: (caseId: string, content: string, isInternal?: boolean) => Promise<void>;
  onCreateOfficer: (
    input: { email: string; fullName: string; department?: string }
  ) => Promise<{ invitationToken: string }>;
  onRotateOfficerInvitation: (officerId: string) => Promise<{ invitationToken: string }>;
  officers: OfficerAccount[];
}

const PAGE_SIZE = 6;

const STATUS_LIST: CaseStatus[] = [
  'New Submission',
  'Under Review',
  'Additional Information Required',
  'Resolved',
];

export function AdminDashboardPage({
  currentPath,
  statusFilterHint,
  onNavigate,
  adminCases,
  adminAuditLogs,
  onUpdateCaseStatus,
  onAddAdminCaseNote,
  onCreateOfficer,
  onRotateOfficerInvitation,
  officers,
}: AdminDashboardPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>(statusFilterHint || 'All');
  const [page, setPage] = useState(1);

  const [evidenceSearch, setEvidenceSearch] = useState('');
  const [activityFilter, setActivityFilter] = useState<'all' | 'internal' | 'public'>('all');
  const [assignmentSavedId, setAssignmentSavedId] = useState<string | null>(null);

  const detailCaseId = currentPath.startsWith('/admin/reports/')
    ? currentPath.replace('/admin/reports/', '').trim()
    : null;
  const selectedCase = detailCaseId
    ? adminCases.find((c) => c.id === detailCaseId) ?? null
    : null;

  const [draftStatus, setDraftStatus] = useState<CaseStatus>('New Submission');
  const [draftReviewer, setDraftReviewer] = useState<string>('Unassigned');
  const [draftNote, setDraftNote] = useState('');
  const [noteIsInternal, setNoteIsInternal] = useState(true);
  const [updateSavedBanner, setUpdateSavedBanner] = useState(false);
  const [noteSaved, setNoteSaved] = useState(false);
  const [actionError, setActionError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [newOfficerName, setNewOfficerName] = useState('');
  const [newOfficerEmail, setNewOfficerEmail] = useState('');
  const [newOfficerDepartment, setNewOfficerDepartment] = useState('');
  const [officerProvisionError, setOfficerProvisionError] = useState('');
  const [officerProvisionSuccess, setOfficerProvisionSuccess] = useState('');
  const [isProvisioningOfficer, setIsProvisioningOfficer] = useState(false);
  const [officerInvitation, setOfficerInvitation] = useState<{
    email: string;
    token: string;
  } | null>(null);
  const [rotatingInvitationId, setRotatingInvitationId] = useState<string | null>(null);

  const [inspectEvidence, setInspectEvidence] = useState<{
    file: EvidenceFile;
    caseRef: string;
  } | null>(null);
  const evidencePreview = useEvidencePreview(
    inspectEvidence?.caseRef ?? null,
    inspectEvidence?.file ?? null,
    Boolean(inspectEvidence)
  );

  async function handleCreateOfficer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOfficerProvisionError('');
    setOfficerProvisionSuccess('');
    setIsProvisioningOfficer(true);
    try {
      const result = await onCreateOfficer({
        email: newOfficerEmail.trim(),
        fullName: newOfficerName.trim(),
        ...(newOfficerDepartment.trim()
          ? { department: newOfficerDepartment.trim() }
          : {}),
      });
      setOfficerInvitation({ email: newOfficerEmail.trim(), token: result.invitationToken });
      setOfficerProvisionSuccess('Share this one-time invitation with the officer securely.');
      setNewOfficerName('');
      setNewOfficerEmail('');
      setNewOfficerDepartment('');
    } catch (error) {
      setOfficerProvisionError(
        error instanceof Error ? error.message : 'Unable to provision this case officer.'
      );
    } finally {
      setIsProvisioningOfficer(false);
    }
  }

  async function handleRotateOfficerInvitation(officerId: string, email: string) {
    setOfficerProvisionError('');
    setOfficerProvisionSuccess('');
    setRotatingInvitationId(officerId);
    try {
      const result = await onRotateOfficerInvitation(officerId);
      setOfficerInvitation({ email, token: result.invitationToken });
      setOfficerProvisionSuccess('A new one-time invitation was created. The previous code is invalid.');
    } catch (error) {
      setOfficerProvisionError(
        error instanceof Error ? error.message : 'Unable to create a new staff invitation.'
      );
    } finally {
      setRotatingInvitationId(null);
    }
  }

  useEffect(() => {
    setStatusFilter(statusFilterHint || 'All');
    setPage(1);
  }, [statusFilterHint]);

  useEffect(() => {
    if (selectedCase) {
      setDraftStatus(selectedCase.status);
      setDraftReviewer(selectedCase.assignedOfficerId ?? 'Unassigned');
      setDraftNote('');
      setUpdateSavedBanner(false);
      setNoteSaved(false);
      setActionError('');
    }
  }, [selectedCase]);

  const kpis = useMemo(() => {
    const total = adminCases.length;
    const newCount = adminCases.filter((c) => c.status === 'New Submission').length;
    const reviewCount = adminCases.filter((c) => c.status === 'Under Review').length;
    const infoCount = adminCases.filter(
      (c) => c.status === 'Additional Information Required'
    ).length;
    const resolvedCount = adminCases.filter((c) => c.status === 'Resolved').length;
    const assignedCount = adminCases.filter((c) => c.assignedReviewer !== 'Unassigned').length;
    const totalEvidence = adminCases.reduce((sum, c) => sum + c.evidence.length, 0);
    return {
      total,
      newCount,
      reviewCount,
      infoCount,
      resolvedCount,
      assignedCount,
      totalEvidence,
    };
  }, [adminCases]);

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return adminCases.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (q) {
        const hay = `${item.reference} ${item.category} ${item.platform} ${item.assignedReviewer}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [adminCases, searchQuery, categoryFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredCases.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedCases = filteredCases.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const allEvidenceEntries = useMemo(() => {
    const q = evidenceSearch.trim().toLowerCase();
    return adminCases
      .flatMap((c) =>
        c.evidence.map((ev) => ({
          caseId: c.id,
          caseRef: c.reference,
          category: c.category,
          status: c.status,
          file: ev,
        }))
      )
      .filter((entry) => {
        if (!q) return true;
        return `${entry.caseRef} ${entry.file.name} ${entry.category}`
          .toLowerCase()
          .includes(q);
      });
  }, [adminCases, evidenceSearch]);

  const unifiedNotes = useMemo(() => {
    return adminCases
      .flatMap((c) =>
        c.notes.map((n) => ({
          caseId: c.id,
          caseRef: c.reference,
          category: c.category,
          status: c.status,
          note: n,
        }))
      )
      .filter((item) => {
        if (activityFilter === 'internal') return item.note.isInternal;
        if (activityFilter === 'public') return !item.note.isInternal;
        return true;
      })
      .sort((a, b) => b.note.createdAt.localeCompare(a.note.createdAt));
  }, [adminCases, activityFilter]);

  const categoryBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of adminCases) {
      counts.set(c.category, (counts.get(c.category) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [adminCases]);

  const handleSaveCaseControls = async () => {
    if (!selectedCase) return;
    setIsSaving(true);
    setActionError('');
    try {
      await onUpdateCaseStatus(selectedCase.id, draftStatus, draftReviewer);
      setUpdateSavedBanner(true);
      window.setTimeout(() => setUpdateSavedBanner(false), 2500);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to update the case.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddNoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCase || !draftNote.trim()) return;
    setIsSaving(true);
    setActionError('');
    try {
      await onAddAdminCaseNote(selectedCase.id, draftNote, noteIsInternal);
      setDraftNote('');
      setNoteSaved(true);
      window.setTimeout(() => setNoteSaved(false), 2400);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to add the case note.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickAssign = async (c: CaseReport, nextReviewer: string) => {
    setActionError('');
    try {
      await onUpdateCaseStatus(c.id, c.status, nextReviewer);
      setAssignmentSavedId(c.id);
      window.setTimeout(() => setAssignmentSavedId(null), 1800);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to update the assignment.');
    }
  };

  return (
    <div className="space-y-7">
      {actionError && (
        <p role="alert" className="rounded-lg border border-[#D64545]/35 bg-[#FDF0F0] p-3 text-xs text-[#8F2424]">
          {actionError}
        </p>
      )}
      {/* CASE DETAIL VIEW (/admin/reports/[id]) */}
      {detailCaseId ? (
        selectedCase ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <Button variant="secondary" size="sm" onClick={() => onNavigate('/admin/reports', statusFilter)}>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Back to Reports</span>
              </Button>
              <div className="flex items-center gap-3">
                <span className="text-xs text-[#667085]">
                  {selectedCase.isSampleRecord ? 'Sample Record' : 'Session Submission'}
                </span>
                <StatusBadge status={selectedCase.status} animateChange />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8 space-y-6">
                <div className="bg-white rounded-2xl border border-[#E5E9F0] p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E5E9F0]">
                    <div>
                      <p className="text-xs text-[#667085]">Report Reference</p>
                      <h1 className="font-mono text-2xl font-bold text-[#0B1F45] tabular-nums mt-0.5">
                        {selectedCase.reference}
                      </h1>
                    </div>
                    <div className="text-left sm:text-right text-xs text-[#667085] space-y-1">
                      <p className="tabular-nums">
                        Submitted: {formatDateTime(selectedCase.submittedAt)}
                      </p>
                      <p className="tabular-nums">
                        Verification Code:{' '}
                        <span className="font-mono font-semibold text-[#172033]">
                          {selectedCase.verificationCode}
                        </span>
                      </p>
                    </div>
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                    <div>
                      <dt className="text-xs text-[#667085]">Incident Category</dt>
                      <dd className="font-semibold text-[#172033] mt-0.5">{selectedCase.category}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#667085]">Platform</dt>
                      <dd className="font-semibold text-[#172033] mt-0.5">{selectedCase.platform}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#667085]">Ongoing Status</dt>
                      <dd className="font-semibold text-[#172033] capitalize mt-0.5">
                        {selectedCase.isOngoing}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#667085]">Incident Date</dt>
                      <dd className="font-medium text-[#172033] tabular-nums mt-0.5">
                        {selectedCase.incidentDate} ({selectedCase.incidentTime || 'Approx.'})
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-[#667085]">Involved Handle / Account</dt>
                      <dd className="font-mono text-xs text-[#172033] mt-1">
                        {selectedCase.involvedHandle || 'Not supplied'}
                      </dd>
                    </div>
                  </dl>

                  <div className="pt-4 border-t border-[#E5E9F0]">
                    <h2 className="text-xs font-semibold text-[#172033] mb-2">
                      Incident Description
                    </h2>
                    <p className="text-sm text-[#172033] leading-relaxed whitespace-pre-wrap">
                      {selectedCase.description}
                    </p>
                  </div>
                </div>

                {/* Evidence Attachments */}
                <div className="bg-white rounded-2xl border border-[#E5E9F0] p-6 space-y-4">
                  <h2 className="font-display text-base font-semibold text-[#172033]">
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
                          className="p-3.5 rounded-xl border border-[#E5E9F0] bg-[#F5F7FA] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <FileText
                              className="w-4 h-4 text-[#174EA6] shrink-0"
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[#172033] truncate">{ev.name}</p>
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

                {/* Administrative Notes & Timeline */}
                <div className="bg-white rounded-2xl border border-[#E5E9F0] p-6 space-y-5">
                  <h2 className="font-display text-base font-semibold text-[#172033]">
                    Case Notes &amp; Activity History
                  </h2>

                  <form onSubmit={handleAddNoteSubmit} className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="admin-note-input"
                        className="text-xs font-semibold text-[#172033]"
                      >
                        Record Case Note
                      </label>
                      <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F5F7FA] border border-[#E5E9F0] text-xs">
                        <button
                          type="button"
                          onClick={() => setNoteIsInternal(true)}
                          className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors duration-150 ${
                            noteIsInternal
                              ? 'bg-white text-[#0B1F45] shadow-xs'
                              : 'text-[#667085] hover:text-[#172033]'
                          }`}
                        >
                          Internal Note
                        </button>
                        <button
                          type="button"
                          onClick={() => setNoteIsInternal(false)}
                          className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors duration-150 ${
                            !noteIsInternal
                              ? 'bg-white text-[#0B1F45] shadow-xs'
                              : 'text-[#667085] hover:text-[#172033]'
                          }`}
                        >
                          Reporter Guidance
                        </button>
                      </div>
                    </div>

                    <textarea
                      id="admin-note-input"
                      rows={3}
                      value={draftNote}
                      onChange={(e) => setDraftNote(e.target.value)}
                      placeholder={
                        noteIsInternal
                          ? 'Record internal assessment findings or verification notes…'
                          : 'Record guidance visible to the reporter in their User Dashboard…'
                      }
                      className="form-control w-full p-3 rounded-lg border border-[#E5E9F0] bg-[#F5F7FA] focus:bg-white text-sm text-[#172033]"
                    />
                    <div className="flex flex-wrap items-center gap-3">
                      <Button type="submit" variant="blue" size="sm" disabled={!draftNote.trim()}>
                        {noteIsInternal ? 'Save Internal Note' : 'Save Guidance Note'}
                      </Button>
                      {noteSaved && (
                        <span
                          role="status"
                          className="animate-feedback-in inline-flex items-center gap-1.5 text-xs font-semibold text-[#16865B]"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Note recorded in case timeline.</span>
                        </span>
                      )}
                    </div>
                  </form>

                  {selectedCase.notes.length > 0 && (
                    <div className="space-y-2.5 pt-2">
                      <h3 className="text-xs font-semibold text-[#667085]">Recorded Notes</h3>
                      {selectedCase.notes.map((n) => (
                        <div
                          key={n.id}
                          className="p-4 rounded-xl bg-[#F5F7FA] border border-[#E5E9F0] space-y-1.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#172033]">
                              {n.author} · {n.role}
                            </span>
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                                  n.isInternal
                                    ? 'bg-[#EEF4FD] text-[#174EA6]'
                                    : 'bg-[#EDF7F2] text-[#16865B]'
                                }`}
                              >
                                {n.isInternal ? 'Internal Only' : 'Reporter Visible'}
                              </span>
                              <span className="text-[#667085] tabular-nums">
                                {formatDateTime(n.createdAt)}
                              </span>
                            </div>
                          </div>
                          <p className="text-sm text-[#172033] leading-relaxed">{n.content}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="pt-2">
                    <h3 className="text-xs font-semibold text-[#667085] mb-3">Activity Timeline</h3>
                    <ol className="space-y-3 border-l border-[#E5E9F0] pl-4 ml-1.5">
                      {selectedCase.activityHistory.map((act) => (
                        <li key={act.id} className="relative">
                          <span
                            aria-hidden="true"
                            className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-[#174EA6] border-2 border-white"
                          />
                          <p className="text-xs font-semibold text-[#172033]">{act.action}</p>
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

              {/* Right Controls */}
              <div className="lg:col-span-4 bg-white rounded-2xl border border-[#E5E9F0] p-6 space-y-5">
                <h2 className="font-display text-base font-semibold text-[#172033]">
                  Case Management Controls
                </h2>

                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="case-status-select"
                      className="block text-xs font-semibold text-[#172033] mb-1.5"
                    >
                      Case Status
                    </label>
                    <select
                      id="case-status-select"
                      value={draftStatus}
                      onChange={(e) => setDraftStatus(e.target.value as CaseStatus)}
                      className="form-control w-full h-10 px-3 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
                    >
                      {STATUS_LIST.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="case-reviewer-select"
                      className="block text-xs font-semibold text-[#172033] mb-1.5"
                    >
                      Assigned Reviewer
                    </label>
                    <select
                      id="case-reviewer-select"
                      value={draftReviewer}
                      onChange={(e) => setDraftReviewer(e.target.value)}
                      className="form-control w-full h-10 px-3 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
                    >
                      <option value="Unassigned">Unassigned</option>
                      {officers.map((officer) => (
                        <option key={officer.id} value={officer.id}>
                          {officer.displayLabel}
                        </option>
                      ))}
                    </select>
                  </div>

                  <Button variant="primary" className="w-full" onClick={handleSaveCaseControls} disabled={isSaving}>
                    {isSaving ? 'Saving…' : 'Update Case Status'}
                  </Button>

                  {updateSavedBanner && (
                    <p
                      role="status"
                      className="animate-feedback-in text-xs font-semibold text-[#16865B] flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Case status and assignment saved.</span>
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[#E5E9F0] p-10 text-center space-y-3">
            <h1 className="font-display text-lg font-semibold text-[#172033]">
              Case Record Not Found
            </h1>
            <p className="text-sm text-[#667085]">
              The requested case identifier could not be located in the current session.
            </p>
            <Button variant="secondary" size="sm" onClick={() => onNavigate('/admin/reports', 'All')}>
              Back to All Reports
            </Button>
          </div>
        )
      ) : null}

      {/* OVERVIEW (/admin) — Summary KPIs + Floe-inspired Folder Cards + Recent Activity */}
      {currentPath === '/admin' && (
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E5E9F0]">
            <div>
              <p className="text-xs font-semibold text-[#174EA6]">Authorised Case Operations</p>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#0B1F45] mt-1">
                Admin Overview
              </h1>
              <p className="text-sm text-[#667085] mt-1">
                Monitor incoming incident reports, manage reviewer assignments, and audit system
                activity.
              </p>
            </div>
            <Button
              variant="blue"
              size="sm"
              onClick={() => onNavigate('/admin/reports', 'New Submission')}
            >
              Review New Submissions ({kpis.newCount})
            </Button>
          </div>

          {/* Unified Single-Elevation KPI Metric Strip */}
          <section
            aria-label="Case overview metrics"
            className="bg-white rounded-xl border border-[#E5E9F0] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E9F0] overflow-hidden shadow-[0_1px_2px_rgba(11,31,69,0.03)]"
          >
            <button
              type="button"
              onClick={() => onNavigate('/admin/reports', 'All')}
              className="p-4 sm:p-5 text-left hover:bg-[#F5F7FA]/75 transition-colors cursor-pointer"
            >
              <p className="text-xs font-medium text-[#667085]">Total Reports</p>
              <p className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1F45] tabular-nums mt-1">
                {kpis.total}
              </p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/admin/reports', 'New Submission')}
              className="p-4 sm:p-5 text-left hover:bg-[#F5F7FA]/75 transition-colors cursor-pointer"
            >
              <p className="text-xs font-medium text-[#667085]">New Submissions</p>
              <p className="font-display text-2xl sm:text-3xl font-semibold text-[#174EA6] tabular-nums mt-1">
                {kpis.newCount}
              </p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/admin/reports', 'Under Review')}
              className="p-4 sm:p-5 text-left hover:bg-[#F5F7FA]/75 transition-colors cursor-pointer"
            >
              <p className="text-xs font-medium text-[#667085]">Under Review</p>
              <p className="font-display text-2xl sm:text-3xl font-semibold text-[#D99A16] tabular-nums mt-1">
                {kpis.reviewCount}
              </p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/admin/reports', 'Additional Information Required')}
              className="p-4 sm:p-5 text-left hover:bg-[#F5F7FA]/75 transition-colors cursor-pointer"
            >
              <p className="text-xs font-medium text-[#667085]">Info Required</p>
              <p className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1F45] tabular-nums mt-1">
                {kpis.infoCount}
              </p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/admin/reports', 'Resolved')}
              className="p-4 sm:p-5 text-left hover:bg-[#F5F7FA]/75 transition-colors cursor-pointer col-span-2 sm:col-span-1"
            >
              <p className="text-xs font-medium text-[#667085]">Resolved</p>
              <p className="font-display text-2xl sm:text-3xl font-semibold text-[#16865B] tabular-nums mt-1">
                {kpis.resolvedCount}
              </p>
            </button>
          </section>

          {/* Floe-Inspired Organised Folder-Like Cards */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-2.5">
                <h2 className="font-display text-base font-semibold text-[#172033]">
                  Case &amp; Operations Folders
                </h2>
                <span className="text-xs text-[#667085] tabular-nums">· 6 workspaces</span>
              </div>
              <span className="text-xs text-[#667085]">Select a folder to open</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              <FolderCard
                title="ALL REPORTS"
                description="Full queue & filtering across statuses"
                itemCountLabel={`${kpis.total} report${kpis.total === 1 ? '' : 's'}`}
                tone="blue"
                icon={<FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />}
                onClick={() => onNavigate('/admin/reports', 'All')}
              />
              <FolderCard
                title="NEW SUBMISSIONS"
                description="Awaiting initial case officer triage"
                itemCountLabel={`${kpis.newCount} awaiting triage`}
                tone="yellow"
                icon={<Inbox className="w-3.5 h-3.5" aria-hidden="true" />}
                onClick={() => onNavigate('/admin/reports', 'New Submission')}
              />
              <FolderCard
                title="UNDER REVIEW"
                description="Active assessments & evidence verification"
                itemCountLabel={`${kpis.reviewCount} active`}
                tone="blue"
                icon={<Clock className="w-3.5 h-3.5" aria-hidden="true" />}
                onClick={() => onNavigate('/admin/reports', 'Under Review')}
              />
              <FolderCard
                title="EVIDENCE MANAGEMENT"
                description="SHA-256 digests & attachment previews"
                itemCountLabel={`${kpis.totalEvidence} file${kpis.totalEvidence === 1 ? '' : 's'}`}
                tone="mint"
                icon={<FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />}
                onClick={() => onNavigate('/admin/evidence')}
              />
              <FolderCard
                title="CASE ASSIGNMENTS"
                description="Manage case officer ownership & routing"
                itemCountLabel={`${kpis.assignedCount}/${kpis.total} assigned`}
                tone="slate"
                icon={<UserCheck className="w-3.5 h-3.5" aria-hidden="true" />}
                onClick={() => onNavigate('/admin/assignments')}
              />
              <FolderCard
                title="AUDIT LOGS"
                description="Chronological trail of case & status actions"
                itemCountLabel={`${adminAuditLogs.length} entries`}
                tone="slate"
                icon={<Activity className="w-3.5 h-3.5" aria-hidden="true" />}
                onClick={() => onNavigate('/admin/audit-logs')}
              />
            </div>
          </section>

          {/* Recent Administrative Activity */}
          <section className="bg-white rounded-2xl border border-[#E5E9F0] overflow-hidden">
            <div className="p-5 border-b border-[#E5E9F0] flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#172033]">
                  Recent Administrative Activity
                </h2>
                <p className="text-xs text-[#667085] mt-0.5">
                  Latest actions recorded across the case workspace.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/admin/audit-logs')}
                className="text-xs font-medium text-[#174EA6] hover:underline cursor-pointer"
              >
                View All Audit Logs →
              </button>
            </div>
            <div className="divide-y divide-[#E5E9F0]">
              {adminAuditLogs.slice(0, 5).map((log) => (
                <div
                  key={log.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-[#F5F7FA]/60 transition-colors"
                >
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="font-mono font-semibold text-[#0B1F45] tabular-nums">
                      {log.caseReference}
                    </span>
                    <span className="font-semibold text-[#172033]">· {log.eventType}</span>
                    <span className="text-[#667085] truncate">{log.summary}</span>
                  </div>
                  <span className="text-[#667085] tabular-nums shrink-0">
                    {formatDateTime(log.timestamp)} · {log.actor}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* REPORTS LIST (/admin/reports) */}
      {currentPath === '/admin/reports' && (
        <div className="space-y-6">
          <div className="pb-5 border-b border-[#E5E9F0]">
            <p className="text-xs font-semibold text-[#174EA6]">Case Queue</p>
            <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[#0B1F45] mt-1">
              {statusFilter === 'All' ? 'All Incident Reports' : statusFilter}
            </h1>
            <p className="text-sm text-[#667085] mt-1">
              Search, filter, and open individual case records for review.
            </p>
          </div>

          <section className="bg-white rounded-2xl border border-[#E5E9F0] overflow-hidden shadow-[0_1px_2px_rgba(11,31,69,0.03)]">
            <div className="p-5 border-b border-[#E5E9F0] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <p className="text-xs font-medium text-[#667085] tabular-nums">
                Showing {filteredCases.length} record{filteredCases.length === 1 ? '' : 's'}
              </p>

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
                    className="form-control w-full sm:w-56 h-9 pl-9 pr-3 rounded-lg border border-[#E5E9F0] bg-[#F5F7FA] focus:bg-white text-xs text-[#172033]"
                  />
                </div>

                <select
                  aria-label="Filter by category"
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
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className="form-control h-9 px-3 rounded-lg border border-[#E5E9F0] bg-white text-xs text-[#172033]"
                >
                  <option value="All">All Statuses</option>
                  {STATUS_LIST.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {paginatedCases.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <p className="font-display text-base font-semibold text-[#172033]">
                  No matching cases
                </p>
                <p className="text-sm text-[#667085]">
                  Adjust your search or filter criteria to view available reports.
                </p>
              </div>
            ) : (
              <>
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[#F5F7FA] border-b border-[#E5E9F0] text-xs font-semibold text-[#667085]">
                        <th className="py-3 px-5">Report Reference</th>
                        <th className="py-3 px-4">Incident Category</th>
                        <th className="py-3 px-4">Date Submitted</th>
                        <th className="py-3 px-4">Case Status</th>
                        <th className="py-3 px-4">Assigned Reviewer</th>
                        <th className="py-3 px-5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E9F0]">
                      {paginatedCases.map((c) => (
                        <tr key={c.id} className="hover:bg-[#F5F7FA]/75 transition-colors">
                          <td className="py-3.5 px-5 font-mono text-xs font-semibold text-[#0B1F45] tabular-nums">
                            {c.reference}
                          </td>
                          <td className="py-3.5 px-4 text-[#172033]">
                            <div className="font-medium">{c.category}</div>
                            <div className="text-xs text-[#667085]">{c.platform}</div>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#667085] tabular-nums whitespace-nowrap">
                            {formatDateOnly(c.submittedAt)}
                          </td>
                          <td className="py-3.5 px-4">
                            <StatusBadge status={c.status} size="sm" />
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#172033]">
                            {c.assignedReviewer}
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => onNavigate(`/admin/reports/${c.id}`)}
                            >
                              View Case
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden divide-y divide-[#E5E9F0]">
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
                          onClick={() => onNavigate(`/admin/reports/${c.id}`)}
                        >
                          View Case
                        </Button>
                      </div>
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
      )}

      {/* EVIDENCE MANAGEMENT (/admin/evidence) */}
      {currentPath === '/admin/evidence' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E5E9F0]">
            <div>
              <p className="text-xs font-semibold text-[#174EA6]">Controlled Evidence Registry</p>
              <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[#0B1F45] mt-1">
                Evidence Management
              </h1>
              <p className="text-sm text-[#667085] mt-1">
                Inspect attachment metadata and SHA-256 integrity previews across submitted cases.
              </p>
            </div>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={evidenceSearch}
                onChange={(e) => setEvidenceSearch(e.target.value)}
                placeholder="Search file or reference…"
                aria-label="Search evidence"
                className="form-control w-full sm:w-64 h-9 pl-9 pr-3 rounded-lg border border-[#E5E9F0] bg-white text-xs text-[#172033]"
              />
            </div>
          </div>

          <section className="bg-white rounded-2xl border border-[#E5E9F0] overflow-hidden">
            {allEvidenceEntries.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#667085]">
                No matching evidence files found.
              </div>
            ) : (
              <div className="divide-y divide-[#E5E9F0]">
                {allEvidenceEntries.map((entry) => (
                  <div
                    key={`${entry.caseId}-${entry.file.id}`}
                    className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F5F7FA]/70"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onNavigate(`/admin/reports/${entry.caseId}`)}
                          className="font-mono text-xs font-semibold text-[#174EA6] hover:underline tabular-nums cursor-pointer"
                        >
                          {entry.caseRef}
                        </button>
                        <span className="text-xs text-[#667085]">· {entry.category}</span>
                        <StatusBadge status={entry.status} size="sm" />
                      </div>
                      <p className="text-sm font-medium text-[#172033] truncate">
                        {entry.file.name}
                      </p>
                      <p className="font-mono text-[11px] text-[#667085] truncate">
                        {formatBytes(entry.file.sizeBytes)} · SHA-256: {entry.file.sha256Preview}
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
            )}
          </section>
        </div>
      )}

      {/* CASE ASSIGNMENTS (/admin/assignments) */}
      {currentPath === '/admin/assignments' && (
        <div className="space-y-6">
          <div className="pb-5 border-b border-[#E5E9F0]">
            <p className="text-xs font-semibold text-[#174EA6]">Workload &amp; Ownership</p>
            <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[#0B1F45] mt-1">
              Case Assignments
            </h1>
            <p className="text-sm text-[#667085] mt-1">
              Assign or reassign authorised case reviewers across active reports.
            </p>
          </div>

          <section className="bg-white rounded-2xl border border-[#E5E9F0] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F5F7FA] border-b border-[#E5E9F0] text-xs font-semibold text-[#667085]">
                    <th className="py-3 px-5">Case Reference</th>
                    <th className="py-3 px-4">Category &amp; Platform</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Assigned Reviewer</th>
                    <th className="py-3 px-5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E9F0]">
                  {adminCases.map((c) => (
                    <tr key={c.id} className="hover:bg-[#F5F7FA]/60 transition-colors">
                      <td className="py-3.5 px-5 font-mono text-xs font-semibold text-[#0B1F45] tabular-nums">
                        {c.reference}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-[#172033]">{c.category}</div>
                        <div className="text-xs text-[#667085]">{c.platform}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={c.status} size="sm" />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Assign reviewer for ${c.reference}`}
                            value={c.assignedOfficerId ?? 'Unassigned'}
                            onChange={(e) => void handleQuickAssign(c, e.target.value)}
                            className="form-control h-9 px-3 rounded-lg border border-[#E5E9F0] bg-white text-xs text-[#172033]"
                          >
                            <option value="Unassigned">Unassigned</option>
                            {officers.map((officer) => (
                              <option key={officer.id} value={officer.id}>
                                {officer.displayLabel}
                              </option>
                            ))}
                          </select>
                          {assignmentSavedId === c.id && (
                            <span className="animate-feedback-in text-xs font-semibold text-[#16865B]">
                              Saved
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => onNavigate(`/admin/reports/${c.id}`)}
                        >
                          Open Case
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* CASE NOTES & ACTIVITY HISTORY (/admin/activity) */}
      {currentPath === '/admin/activity' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E5E9F0]">
            <div>
              <p className="text-xs font-semibold text-[#174EA6]">Case Communications</p>
              <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[#0B1F45] mt-1">
                Case Notes &amp; Activity History
              </h1>
              <p className="text-sm text-[#667085] mt-1">
                Review internal administrative notes and reporter follow-up submissions across cases.
              </p>
            </div>

            <div className="inline-flex items-center p-0.5 rounded-lg bg-white border border-[#E5E9F0] text-xs shrink-0">
              {(
                [
                  { id: 'all', label: 'All Notes' },
                  { id: 'internal', label: 'Internal Only' },
                  { id: 'public', label: 'Reporter / Public' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActivityFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-md font-medium cursor-pointer transition-colors duration-150 ${
                    activityFilter === tab.id
                      ? 'bg-[#0B1F45] text-white'
                      : 'text-[#667085] hover:text-[#172033]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <section className="space-y-3">
            {unifiedNotes.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#E5E9F0] p-10 text-center space-y-2">
                <MessageSquareText className="w-7 h-7 text-[#174EA6] mx-auto" aria-hidden="true" />
                <p className="text-sm font-semibold text-[#172033]">No notes match this filter</p>
              </div>
            ) : (
              unifiedNotes.map((entry) => (
                <div
                  key={entry.note.id}
                  className="bg-white rounded-2xl border border-[#E5E9F0] p-5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/admin/reports/${entry.caseId}`)}
                        className="font-mono font-bold text-[#174EA6] hover:underline tabular-nums cursor-pointer"
                      >
                        {entry.caseRef}
                      </button>
                      <span className="text-[#667085]">· {entry.category}</span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                          entry.note.isInternal
                            ? 'bg-[#EEF4FD] text-[#174EA6]'
                            : 'bg-[#EDF7F2] text-[#16865B]'
                        }`}
                      >
                        {entry.note.isInternal ? 'Internal Only' : 'Reporter Visible'}
                      </span>
                    </div>
                    <span className="text-xs text-[#667085] tabular-nums">
                      {formatDateTime(entry.note.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-[#172033] leading-relaxed">{entry.note.content}</p>
                  <p className="text-xs text-[#667085]">
                    Recorded by {entry.note.author} ({entry.note.role})
                  </p>
                </div>
              ))
            )}
          </section>
        </div>
      )}

      {/* REPORTS & ANALYTICS (/admin/analytics) */}
      {currentPath === '/admin/analytics' && (
        <div className="space-y-6">
          <div className="pb-5 border-b border-[#E5E9F0]">
            <p className="text-xs font-semibold text-[#174EA6]">Operational Insights</p>
            <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[#0B1F45] mt-1">
              Reports &amp; Analytics
            </h1>
            <p className="text-sm text-[#667085] mt-1">
              Live category distribution and case status breakdown across the active dataset.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white rounded-2xl border border-[#E5E9F0] p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-[#172033]">
                Reports by Status
              </h2>
              <div className="space-y-3.5">
                {STATUS_LIST.map((st) => {
                  const count = adminCases.filter((c) => c.status === st).length;
                  const pct = adminCases.length > 0 ? Math.round((count / adminCases.length) * 100) : 0;
                  return (
                    <div key={st} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#172033]">{st}</span>
                        <span className="font-mono text-[#667085] tabular-nums">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#F5F7FA] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#174EA6] transition-all duration-500 ease-out"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="bg-white rounded-2xl border border-[#E5E9F0] p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-[#172033]">
                Reports by Incident Category
              </h2>
              <div className="space-y-3.5">
                {categoryBreakdown.map(([cat, count]) => {
                  const pct = adminCases.length > 0 ? Math.round((count / adminCases.length) * 100) : 0;
                  return (
                    <div key={cat} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="font-medium text-[#172033] truncate">{cat}</span>
                        <span className="font-mono text-[#667085] tabular-nums shrink-0">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#F5F7FA] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#F5B800] transition-all duration-500 ease-out"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* AUDIT LOGS (/admin/audit-logs) */}
      {currentPath === '/admin/audit-logs' && (
        <div className="space-y-6">
          <div className="pb-5 border-b border-[#E5E9F0]">
            <p className="text-xs font-semibold text-[#174EA6]">Governance &amp; Traceability</p>
            <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[#0B1F45] mt-1">
              Audit Logs
            </h1>
            <p className="text-sm text-[#667085] mt-1">
              Chronological record of submissions, status transitions, and administrative notes.
            </p>
          </div>

          <section className="bg-white rounded-2xl border border-[#E5E9F0] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F5F7FA] border-b border-[#E5E9F0] text-xs font-semibold text-[#667085]">
                    <th className="py-3 px-5">Timestamp</th>
                    <th className="py-3 px-4">Case Ref</th>
                    <th className="py-3 px-4">Event</th>
                    <th className="py-3 px-4">Actor</th>
                    <th className="py-3 px-5">Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E9F0]">
                  {adminAuditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#F5F7FA]/70 transition-colors">
                      <td className="py-3 px-5 text-xs text-[#667085] tabular-nums whitespace-nowrap">
                        {formatDateTime(log.timestamp)}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0B1F45] tabular-nums">
                        {log.caseReference}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-[#172033] whitespace-nowrap">
                        {log.eventType}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#667085] whitespace-nowrap">
                        {log.actor}
                      </td>
                      <td className="py-3 px-5 text-xs text-[#172033]">{log.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* SETTINGS (/admin/settings) */}
      {currentPath === '/admin/settings' && (
        <div className="space-y-6">
          <div className="pb-5 border-b border-[#E5E9F0]">
            <p className="text-xs font-semibold text-[#174EA6]">Workspace Configuration</p>
            <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[#0B1F45] mt-1">
              Admin Settings
            </h1>
            <p className="text-sm text-[#667085] mt-1">
              Review the connected backend workflows.
            </p>
          </div>

          <section className="bg-white rounded-2xl border border-[#E5E9F0] p-6 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#172033]">
                Provision a Case Officer
              </h2>
              <p className="text-sm text-[#667085] mt-1">
                Provide a one-time invitation code to the officer out of band. It expires after
                seven days and is required to activate staff access.
              </p>
            </div>
            <form onSubmit={handleCreateOfficer} className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1 text-sm text-[#344054]">
                <span>Full name</span>
                <input
                  required
                  maxLength={100}
                  value={newOfficerName}
                  onChange={(event) => setNewOfficerName(event.target.value)}
                  className="form-control h-10 w-full rounded-lg border border-[#E5E9F0] px-3"
                />
              </label>
              <label className="space-y-1 text-sm text-[#344054]">
                <span>Work email</span>
                <input
                  required
                  type="email"
                  value={newOfficerEmail}
                  onChange={(event) => setNewOfficerEmail(event.target.value)}
                  className="form-control h-10 w-full rounded-lg border border-[#E5E9F0] px-3"
                />
              </label>
              <label className="space-y-1 text-sm text-[#344054] sm:col-span-2">
                <span>Department (optional)</span>
                <input
                  maxLength={100}
                  value={newOfficerDepartment}
                  onChange={(event) => setNewOfficerDepartment(event.target.value)}
                  className="form-control h-10 w-full rounded-lg border border-[#E5E9F0] px-3"
                />
              </label>
              {officerProvisionError && (
                <p className="text-sm text-[#B42318] sm:col-span-2" role="alert">
                  {officerProvisionError}
                </p>
              )}
              {officerProvisionSuccess && (
                <p className="text-sm text-[#16865B] sm:col-span-2" role="status">
                  {officerProvisionSuccess}
                </p>
              )}
              {officerInvitation && (
                <div className="sm:col-span-2 rounded-lg border border-[#E5E9F0] bg-[#F5F7FA] p-3">
                  <p className="text-xs text-[#667085]">
                    One-time setup code for {officerInvitation.email}. Copy and share it securely;
                    it is stored only as a hash and expires in seven days.
                  </p>
                  <code className="mt-2 block break-all rounded bg-white p-2 text-sm text-[#172033]">
                    {officerInvitation.token}
                  </code>
                </div>
              )}
              <div className="sm:col-span-2">
                <Button type="submit" variant="navy" size="sm" disabled={isProvisioningOfficer}>
                  {isProvisioningOfficer ? 'Provisioning…' : 'Provision Officer'}
                </Button>
              </div>
            </form>
            {officers.some((officer) => !officer.hasAccount) && (
              <div className="space-y-2 border-t border-[#E5E9F0] pt-4">
                <p className="text-sm font-medium text-[#172033]">Pending staff invitations</p>
                {officers
                  .filter((officer) => !officer.hasAccount)
                  .map((officer) => (
                    <div
                      key={officer.id}
                      className="flex flex-col gap-2 rounded-lg border border-[#E5E9F0] p-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#172033]">{officer.fullName}</p>
                        <p className="text-xs text-[#667085]">{officer.email}</p>
                      </div>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={rotatingInvitationId === officer.id}
                        onClick={() => void handleRotateOfficerInvitation(officer.id, officer.email)}
                      >
                        {rotatingInvitationId === officer.id ? 'Generating…' : 'Generate new code'}
                      </Button>
                    </div>
                  ))}
              </div>
            )}
          </section>

          <section className="bg-white rounded-2xl border border-[#E5E9F0] p-6 space-y-5">
            <div>
              <h2 className="font-display text-base font-semibold text-[#172033]">
                Backend Integration Readiness
              </h2>
              <p className="text-sm text-[#667085] mt-1 leading-relaxed">
                Reporter sign-in uses an email and password without email codes. Staff roles require a
                one-time setup token or administrator-issued invitation; authorization is enforced by
                the API.
                Reports, notes, assignments, notifications, and audit activity are stored in the
                development database.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#E5E9F0] space-y-2">
              <p className="text-xs font-semibold text-[#172033]">Configured API Endpoints</p>
              <ul className="font-mono text-xs text-[#667085] space-y-1">
                <li>
                  POST {API_CONFIG.BASE_URL}
                  {API_CONFIG.ENDPOINTS.SUBMIT_REPORT}
                </li>
                <li>
                  POST {API_CONFIG.BASE_URL}
                  {API_CONFIG.ENDPOINTS.TRACK_REPORT}
                </li>
                <li>
                  POST {API_CONFIG.BASE_URL}
                  {API_CONFIG.ENDPOINTS.UPLOAD_EVIDENCE}
                </li>
                <li>
                  GET/PATCH {API_CONFIG.BASE_URL}/staff/cases
                </li>
                <li>
                  GET {API_CONFIG.BASE_URL}/staff/audit-log
                </li>
              </ul>
            </div>
          </section>
        </div>
      )}

      {/* Evidence Modal */}
      <Modal
        isOpen={Boolean(inspectEvidence)}
        onClose={() => setInspectEvidence(null)}
        title="Evidence Record Preview"
        description={inspectEvidence ? `Associated Case: ${inspectEvidence.caseRef}` : undefined}
      >
        {inspectEvidence && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#E5E9F0] space-y-2 text-sm">
              <div>
                <span className="text-xs text-[#667085]">Filename</span>
                <p className="font-semibold text-[#172033]">{inspectEvidence.file.name}</p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <span className="text-xs text-[#667085]">MIME Type</span>
                  <p className="font-mono text-xs text-[#172033]">
                    {inspectEvidence.file.mimeType}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-[#667085]">File Size</span>
                  <p className="font-mono text-xs text-[#172033] tabular-nums">
                    {formatBytes(inspectEvidence.file.sizeBytes)}
                  </p>
                </div>
              </div>
              <div className="pt-1">
                <span className="text-xs text-[#667085]">Integrity Digest (SHA-256 Preview)</span>
                <p className="font-mono text-xs text-[#16865B] break-all">
                  {inspectEvidence.file.sha256Preview}
                </p>
              </div>
            </div>

            {evidencePreview.loading ? (
              <p className="p-6 text-center text-sm text-[#667085]" role="status">
                Retrieving authorised evidence…
              </p>
            ) : evidencePreview.error ? (
              <p className="p-6 text-center text-sm text-[#B42318]" role="alert">
                {evidencePreview.error}
              </p>
            ) : inspectEvidence.file.mimeType.startsWith('image/') && evidencePreview.previewUrl ? (
              <img
                src={evidencePreview.previewUrl}
                alt={`Evidence attachment ${inspectEvidence.file.name}`}
                className="w-full max-h-72 object-contain rounded-lg border border-[#E5E9F0] bg-[#F5F7FA]"
              />
            ) : inspectEvidence.file.mimeType === 'application/pdf' && evidencePreview.previewUrl ? (
              <a
                href={evidencePreview.previewUrl}
                download={inspectEvidence.file.name}
                className="inline-flex items-center gap-2 rounded-lg border border-[#E5E9F0] px-4 py-2 text-sm font-medium text-[#174EA6] hover:bg-[#F5F7FA]"
              >
                Download authorised PDF
              </a>
            ) : (
              <div className="p-6 rounded-xl border border-dashed border-[#E5E9F0] text-center text-xs text-[#667085]">
                This evidence file is not available for preview.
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

    </div>
  );
}
