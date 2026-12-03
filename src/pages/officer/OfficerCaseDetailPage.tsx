import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  FileText,
  Lock,
  ShieldAlert,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatBytes, formatDateTime } from '../../lib/api';
import { ALLOWED_OFFICER_STATUS_TRANSITIONS, CASE_STATUS_TO_CODE } from '../../lib/mockData';
import { useEvidencePreview } from '../../hooks/useEvidencePreview';
import type { AppPath, CaseReport, CaseStatus, EvidenceFile } from '../../types';

interface OfficerCaseDetailPageProps {
  caseRecord: CaseReport | null;
  onUpdateStatus: (caseId: string, nextStatus: CaseStatus) => Promise<{ ok: boolean; error?: string }>;
  onAddInternalNote: (caseId: string, content: string) => Promise<{ ok: boolean; error?: string }>;
  onNavigate: (path: AppPath) => void;
}

export function OfficerCaseDetailPage({
  caseRecord,
  onUpdateStatus,
  onAddInternalNote,
  onNavigate,
}: OfficerCaseDetailPageProps) {
  const [selectedNextStatus, setSelectedNextStatus] = useState<CaseStatus | ''>('');
  const [statusFeedback, setStatusFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [noteError, setNoteError] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [inspectEvidence, setInspectEvidence] = useState<EvidenceFile | null>(null);
  const evidencePreview = useEvidencePreview(
    caseRecord?.reference ?? null,
    inspectEvidence,
    Boolean(inspectEvidence)
  );

  const allowedTransitions = caseRecord
    ? ALLOWED_OFFICER_STATUS_TRANSITIONS[caseRecord.status]
    : [];

  useEffect(() => {
    if (caseRecord) {
      const next = ALLOWED_OFFICER_STATUS_TRANSITIONS[caseRecord.status];
      setSelectedNextStatus(next[0] ?? '');
      setStatusFeedback(null);
      setNoteError('');
    }
  }, [caseRecord?.id, caseRecord?.status]);

  if (!caseRecord) {
    return (
      <div className="bg-white rounded-2xl border border-[#E5E9F0] p-10 text-center space-y-4">
        <div className="mx-auto w-11 h-11 rounded-xl bg-[#FDF0F0] text-[#D64545] flex items-center justify-center">
          <ShieldAlert className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h1 className="font-display text-lg font-semibold text-[#0B1F45]">
            Case Unavailable or Not Assigned
          </h1>
          <p className="text-sm text-[#667085] max-w-md mx-auto leading-relaxed">
            You can only view and manage incident reports explicitly assigned to your Case Officer
            account.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => onNavigate('/officer/cases')}>
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to My Assigned Cases</span>
        </Button>
      </div>
    );
  }

  const handleStatusUpdate = async () => {
    if (!selectedNextStatus) return;
    setIsSaving(true);
    try {
      const res = await onUpdateStatus(caseRecord.id, selectedNextStatus);
      if (res.ok) {
        setStatusFeedback({
          type: 'success',
          message: `Status updated to "${selectedNextStatus}".`,
        });
      } else {
        setStatusFeedback({
          type: 'error',
          message: res.error || 'Unable to update status.',
        });
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleNoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await onAddInternalNote(caseRecord.id, noteDraft);
      if (res.ok) {
        setNoteDraft('');
        setNoteError('');
        setNoteSaved(true);
        window.setTimeout(() => setNoteSaved(false), 2400);
      } else {
        setNoteError(res.error || 'Unable to record internal note.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button variant="secondary" size="sm" onClick={() => onNavigate('/officer/cases')}>
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Assigned Cases</span>
        </Button>

        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-[#667085]">
            {CASE_STATUS_TO_CODE[caseRecord.status]}
          </span>
          <StatusBadge status={caseRecord.status} animateChange />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Left Column: A. Overview, B. Evidence, C. Case Notes, D. Activity History */}
        <div className="lg:col-span-8 space-y-6">
          {/* A. Case Overview */}
          <section className="bg-white rounded-2xl border border-[#E5E9F0] p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E5E9F0]">
              <div>
                <p className="text-xs text-[#667085]">Report Reference</p>
                <h1 className="font-mono text-2xl font-bold text-[#0B1F45] tabular-nums mt-0.5">
                  {caseRecord.reference}
                </h1>
              </div>
              <div className="text-left sm:text-right text-xs text-[#667085] space-y-1">
                <p className="tabular-nums">Submitted: {formatDateTime(caseRecord.submittedAt)}</p>
                <p className="tabular-nums">
                  Assigned:{' '}
                  {caseRecord.assignedAt
                    ? formatDateTime(caseRecord.assignedAt)
                    : formatDateTime(caseRecord.submittedAt)}
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div>
                <dt className="text-xs text-[#667085]">Incident Category</dt>
                <dd className="font-semibold text-[#172033] mt-0.5">{caseRecord.category}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#667085]">Platform</dt>
                <dd className="font-semibold text-[#172033] mt-0.5">{caseRecord.platform}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#667085]">Ongoing Status</dt>
                <dd className="font-semibold text-[#172033] capitalize mt-0.5">
                  {caseRecord.isOngoing}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#667085]">Incident Date &amp; Time</dt>
                <dd className="font-medium text-[#172033] tabular-nums mt-0.5">
                  {caseRecord.incidentDate} ({caseRecord.incidentTime || 'Approx.'})
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#667085]">Assigned Officer</dt>
                <dd className="font-medium text-[#172033] mt-0.5">{caseRecord.assignedReviewer}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#667085]">Reporter Contact Mode</dt>
                <dd className="font-medium text-[#172033] mt-0.5">
                  {caseRecord.reporterPreferredContact === 'email' && caseRecord.reporterContactDetail
                    ? caseRecord.reporterContactDetail
                    : 'Reference-only / Anonymous'}
                </dd>
              </div>
              <div className="sm:col-span-3">
                <dt className="text-xs text-[#667085]">Involved Account / Handle</dt>
                <dd className="font-mono text-xs text-[#172033] mt-1">
                  {caseRecord.involvedHandle || 'Not supplied'}
                </dd>
              </div>
            </dl>

            <div className="pt-4 border-t border-[#E5E9F0]">
              <h2 className="text-xs font-semibold text-[#172033] mb-2">Incident Description</h2>
              <p className="text-sm text-[#172033] leading-relaxed whitespace-pre-wrap">
                {caseRecord.description}
              </p>
            </div>
          </section>

          {/* B. Evidence */}
          <section className="bg-white rounded-2xl border border-[#E5E9F0] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-[#172033]">
                Authorised Evidence ({caseRecord.evidence.length})
              </h2>
              <span className="inline-flex items-center gap-1.5 text-xs text-[#667085]">
                <Lock className="w-3.5 h-3.5 text-[#174EA6]" aria-hidden="true" />
                <span>Private Storage · No Public URLs</span>
              </span>
            </div>

            {caseRecord.evidence.length === 0 ? (
              <p className="text-sm text-[#667085]">
                No evidence files attached to this incident report.
              </p>
            ) : (
              <div className="space-y-2.5">
                {caseRecord.evidence.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-3.5 rounded-xl border border-[#E5E9F0] bg-[#F5F7FA] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FileText className="w-4 h-4 text-[#174EA6] shrink-0" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#172033] truncate">{ev.name}</p>
                        <p className="font-mono text-[11px] text-[#667085] truncate">
                          {ev.mimeType} · {formatBytes(ev.sizeBytes)} · Uploaded{' '}
                          {formatDateTime(ev.uploadedAt)}
                        </p>
                        <p className="font-mono text-[11px] text-[#16865B] truncate">
                          SHA-256: {ev.sha256Preview}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setInspectEvidence(ev)}
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Inspect Metadata</span>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* C. Internal Case Notes */}
          <section className="bg-white rounded-2xl border border-[#E5E9F0] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-[#172033]">
                Internal Case Notes
              </h2>
              <span className="text-xs text-[#667085]">
                Hidden from public tracking
              </span>
            </div>

            <form onSubmit={handleNoteSubmit} className="space-y-3">
              <label
                htmlFor="officer-internal-note"
                className="block text-xs font-semibold text-[#172033]"
              >
                Add Internal Review Note
              </label>
              <textarea
                id="officer-internal-note"
                rows={3}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Record evidence verification findings, triage reasoning, or follow-up observations…"
                className="form-control w-full p-3 rounded-lg border border-[#E5E9F0] bg-[#F5F7FA] focus:bg-white text-sm text-[#172033]"
              />
              {noteError && (
                <p role="alert" className="animate-feedback-in text-xs text-[#D64545]">
                  {noteError}
                </p>
              )}
              <div className="flex items-center gap-3">
                <Button type="submit" variant="blue" size="sm" disabled={!noteDraft.trim() || isSaving}>
                  {isSaving ? 'Saving…' : 'Save Internal Note'}
                </Button>
                {noteSaved && (
                  <span
                    role="status"
                    className="animate-feedback-in inline-flex items-center gap-1.5 text-xs font-medium text-[#16865B]"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Internal note recorded</span>
                  </span>
                )}
              </div>
            </form>

            {caseRecord.notes.length === 0 ? (
              <p className="text-xs text-[#667085]">
                No internal notes recorded on this case yet.
              </p>
            ) : (
              <div className="space-y-2.5 pt-2">
                {caseRecord.notes.map((n) => (
                  <div
                    key={n.id}
                    className="p-4 rounded-xl bg-[#F5F7FA] border border-[#E5E9F0] space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#172033]">
                        {n.author} · {n.role}
                      </span>
                      <span className="text-[#667085] tabular-nums">
                        {formatDateTime(n.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-[#172033] leading-relaxed">{n.content}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* D. Case Activity History */}
          <section className="bg-white rounded-2xl border border-[#E5E9F0] p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-[#172033]">
              Case Activity History
            </h2>
            <ol className="space-y-3 border-l border-[#E5E9F0] pl-4 ml-1.5">
              {caseRecord.activityHistory.map((act) => (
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
          </section>
        </div>

        {/* E. Case Status Management (Right Column) */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-[#E5E9F0] p-6 space-y-5">
            <div>
              <h2 className="font-display text-base font-semibold text-[#172033]">
                Case Status Management
              </h2>
              <p className="text-xs text-[#667085] mt-1">
                Advance the case along permitted workflow transitions. Updates are logged
                automatically.
              </p>
            </div>

            <div className="pb-4 border-b border-[#E5E9F0] space-y-1.5">
              <span className="text-[11px] text-[#667085] block">Current Status</span>
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <StatusBadge status={caseRecord.status} size="sm" animateChange />
                <span className="font-mono text-[11px] text-[#667085]">
                  {CASE_STATUS_TO_CODE[caseRecord.status]}
                </span>
              </div>
            </div>

            {allowedTransitions.length === 0 ? (
              <div className="p-4 rounded-xl bg-[#EDF7F2] border border-[#16865B]/25 text-xs text-[#0B1F45] leading-relaxed">
                This case has reached <strong>Resolved</strong> status. No further officer status
                transitions apply.
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="officer-next-status"
                    className="block text-xs font-semibold text-[#172033] mb-1.5"
                  >
                    Permitted Next Status
                  </label>
                  <select
                    id="officer-next-status"
                    value={selectedNextStatus}
                    onChange={(e) => setSelectedNextStatus(e.target.value as CaseStatus)}
                    className="form-control w-full h-10 px-3 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
                  >
                    {allowedTransitions.map((st) => (
                      <option key={st} value={st}>
                        {st} ({CASE_STATUS_TO_CODE[st]})
                      </option>
                    ))}
                  </select>
                </div>

                <Button variant="primary" className="w-full" onClick={handleStatusUpdate} disabled={isSaving}>
                  {isSaving ? 'Saving…' : 'Update Case Status'}
                </Button>
              </div>
            )}

            {statusFeedback && (
              <div
                role="status"
                className={`animate-feedback-in flex items-start gap-2 text-xs font-medium ${
                  statusFeedback.type === 'success' ? 'text-[#16865B]' : 'text-[#D64545]'
                }`}
              >
                {statusFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <span>{statusFeedback.message}</span>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-[#E5E9F0] p-5 space-y-2 text-xs text-[#667085]">
            <p className="font-semibold text-[#172033]">Role Boundary</p>
            <p className="leading-relaxed">
              Case Officers manage assigned reviews, evidence verification, internal notes, and
              status updates. Case reassignments remain under Administrator control.
            </p>
          </div>
        </aside>
      </div>

      {/* Evidence Inspection Modal */}
      <Modal
        isOpen={Boolean(inspectEvidence)}
        onClose={() => setInspectEvidence(null)}
        title="Authorised Evidence Metadata"
        description={`Case ${caseRecord.reference}`}
      >
        {inspectEvidence && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#E5E9F0] space-y-2 text-sm">
              <div>
                <span className="text-xs text-[#667085]">Filename</span>
                <p className="font-semibold text-[#172033]">{inspectEvidence.name}</p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <span className="text-xs text-[#667085]">MIME Type</span>
                  <p className="font-mono text-xs text-[#172033]">{inspectEvidence.mimeType}</p>
                </div>
                <div>
                  <span className="text-xs text-[#667085]">File Size</span>
                  <p className="font-mono text-xs text-[#172033] tabular-nums">
                    {formatBytes(inspectEvidence.sizeBytes)}
                  </p>
                </div>
              </div>
              <div className="pt-1">
                <span className="text-xs text-[#667085]">Uploaded</span>
                <p className="text-xs text-[#172033] tabular-nums">
                  {formatDateTime(inspectEvidence.uploadedAt)}
                </p>
              </div>
              <div className="pt-1">
                <span className="text-xs text-[#667085]">Integrity Digest (SHA-256 Preview)</span>
                <p className="font-mono text-xs text-[#16865B] break-all">
                  {inspectEvidence.sha256Preview}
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
            ) : inspectEvidence.mimeType.startsWith('image/') && evidencePreview.previewUrl ? (
              <img
                src={evidencePreview.previewUrl}
                alt={`Evidence attachment ${inspectEvidence.name}`}
                className="w-full max-h-72 object-contain rounded-lg border border-[#E5E9F0] bg-[#F5F7FA]"
              />
            ) : inspectEvidence.mimeType === 'application/pdf' && evidencePreview.previewUrl ? (
              <a
                href={evidencePreview.previewUrl}
                download={inspectEvidence.name}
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
