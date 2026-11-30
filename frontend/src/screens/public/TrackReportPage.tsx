import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileCheck2,
  Lock,
  MessageSquarePlus,
  Search,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { API_CONFIG, formatBytes, formatDateOnly, formatDateTime } from '../../lib/api';
import type { AppRoute, CaseReport, CaseStatus } from '../../types';

interface TrackReportPageProps {
  initialReference?: string;
  initialCode?: string;
  onLookup: (
    reference: string,
    code: string
  ) => Promise<{ match: CaseReport | null; error?: string }>;
  onAddFollowUp: (
    reference: string,
    code: string,
    content: string
  ) => Promise<{ note: CaseReport['notes'][number]; updatedAt: string }>;
  onNavigate: (route: AppRoute) => void;
  sampleCases: CaseReport[];
}

const TIMELINE_ORDER: CaseStatus[] = [
  'New Submission',
  'Under Review',
  'Additional Information Required',
  'Resolved',
];

export function TrackReportPage({
  initialReference = '',
  initialCode = '',
  onLookup,
  onAddFollowUp,
  onNavigate,
  sampleCases,
}: TrackReportPageProps) {
  const [referenceInput, setReferenceInput] = useState(initialReference);
  const [codeInput, setCodeInput] = useState(initialCode);
  const [lookupError, setLookupError] = useState('');
  const [activeCase, setActiveCase] = useState<CaseReport | null>(null);
  const [followUpText, setFollowUpText] = useState('');
  const [followUpSuccess, setFollowUpSuccess] = useState(false);
  const [followUpError, setFollowUpError] = useState('');
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [isSubmittingFollowUp, setIsSubmittingFollowUp] = useState(false);

  // Run automatic lookup after report submission.
  useEffect(() => {
    if (!initialReference || !initialCode) return;

    let active = true;
    setReferenceInput(initialReference);
    setCodeInput(initialCode);
    setIsLookingUp(true);
    setLookupError('');

    void onLookup(initialReference, initialCode)
      .then((result) => {
        if (!active) return;
        setActiveCase(result.match);
        setLookupError(result.error || '');
      })
      .catch((error: unknown) => {
        if (!active) return;
        setActiveCase(null);
        setLookupError(
          error instanceof Error ? error.message : 'Unable to verify report details.'
        );
      })
      .finally(() => {
        if (active) setIsLookingUp(false);
      });

    return () => {
      active = false;
    };
  }, [initialReference, initialCode, onLookup]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFollowUpSuccess(false);
    setLookupError('');
    setActiveCase(null);
    setIsLookingUp(true);
    try {
      const result = await onLookup(referenceInput, codeInput);
      setActiveCase(result.match);
      setLookupError(result.error || '');
    } catch (error) {
      setLookupError(error instanceof Error ? error.message : 'Unable to verify report details.');
    } finally {
      setIsLookingUp(false);
    }
  };

  const loadSample = async (ref: string, code: string) => {
    setReferenceInput(ref);
    setCodeInput(code);
    setFollowUpSuccess(false);
    setLookupError('');
    setActiveCase(null);
    setIsLookingUp(true);
    try {
      const result = await onLookup(ref, code);
      setActiveCase(result.match);
      setLookupError(result.error || '');
    } catch (error) {
      setLookupError(error instanceof Error ? error.message : 'Unable to verify report details.');
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleFollowUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCase || !followUpText.trim()) return;
    setFollowUpError('');
    setFollowUpSuccess(false);
    setIsSubmittingFollowUp(true);
    try {
      const result = await onAddFollowUp(referenceInput, codeInput, followUpText);
      setActiveCase((current) =>
        current
          ? {
              ...current,
              updatedAt: result.updatedAt,
              notes: [...current.notes, result.note],
              activityHistory: [
                {
                  id: result.note.id,
                  timestamp: result.note.createdAt,
                  actor: 'Reporter',
                  action: 'Follow-up Added',
                  detail: result.note.content,
                },
                ...current.activityHistory,
              ],
            }
          : current
      );
      setFollowUpText('');
      setFollowUpSuccess(true);
    } catch (error) {
      setFollowUpError(error instanceof Error ? error.message : 'Unable to submit follow-up.');
    } finally {
      setIsSubmittingFollowUp(false);
    }
  };

  const statusStepIndex = (status: CaseStatus): number => {
    if (status === 'New Submission') return 0;
    if (status === 'Under Review') return 1;
    if (status === 'Additional Information Required') return 2;
    return 3;
  };

  return (
    <div className="bg-[#F7F8FA] min-h-[calc(100vh-4rem)] py-10 sm:py-14">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <p className="text-xs font-semibold text-[#158A7E]">Protected Case Lookup</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A2A4A] mt-1">
            Track a Submitted Report
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#667085] leading-relaxed">
            Enter both your report reference number and your verification code to view progress
            milestones. Two-factor verification prevents case details from being accessed by
            reference number alone.
          </p>
        </div>

        {/* Lookup Form */}
        <div className="bg-white rounded-2xl border border-[#D9DEE5] p-6 sm:p-8 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <FormField
                id="track-reference"
                label="Report reference number"
                required
                helperText="Format example: CS-2026-1042"
              >
                <input
                  id="track-reference"
                  type="text"
                  value={referenceInput}
                  onChange={(e) => setReferenceInput(e.target.value)}
                  placeholder="CS-2026-XXXX"
                  className="w-full h-11 px-3.5 rounded-lg border border-[#D9DEE5] bg-white font-mono text-sm text-[#1A2A4A] uppercase focus:border-[#2EC4B6] focus:outline-none"
                />
              </FormField>

              <FormField
                id="track-code"
                label="Verification code"
                required
                helperText="Issued at submission to protect record privacy."
              >
                <input
                  id="track-code"
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="e.g. K7P2-9M"
                  className="w-full h-11 px-3.5 rounded-lg border border-[#D9DEE5] bg-white font-mono text-sm text-[#1A2A4A] uppercase focus:border-[#2EC4B6] focus:outline-none"
                />
              </FormField>
            </div>

            {lookupError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#FFF4E8] border border-[#FF9F45]/60 text-sm text-[#1A2A4A]"
              >
                <AlertCircle className="w-4 h-4 text-[#C4660E] mt-0.5 shrink-0" aria-hidden="true" />
                <span>{lookupError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <Button type="submit" variant="primary" disabled={isLookingUp}>
                <Search className="w-4 h-4" aria-hidden="true" />
                <span>{isLookingUp ? 'Checking…' : 'Check Report Status'}</span>
              </Button>
              <span className="inline-flex items-center gap-1.5 text-xs text-[#667085]">
                <Lock className="w-3.5 h-3.5 text-[#1A2A4A]" aria-hidden="true" />
                <span>Verification code required for all lookups</span>
              </span>
            </div>
          </form>

          {API_CONFIG.USE_MOCK_BACKEND && (
            <div className="mt-6 pt-5 border-t border-[#D9DEE5]">
              <p className="text-xs font-semibold text-[#1A2A4A]">
                Try Fictional Sample Records (Frontend Prototype)
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {sampleCases.slice(0, 4).map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => void loadSample(sample.reference, sample.verificationCode)}
                    disabled={isLookingUp}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#D9DEE5] bg-[#F7F8FA] hover:border-[#2EC4B6] text-xs text-[#1A2A4A] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <span className="font-mono font-semibold tabular-nums">{sample.reference}</span>
                    <span className="text-[#667085]">· {sample.status}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Matched Case Display */}
        {activeCase && (
          <div className="bg-white rounded-2xl border border-[#D9DEE5] overflow-hidden shadow-sm">
            <div className="p-6 sm:p-8 border-b border-[#D9DEE5] bg-[#F7F8FA]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#667085]">
                  <span>
                    {activeCase.isSampleRecord
                      ? 'Fictional Sample Record'
                      : API_CONFIG.USE_MOCK_BACKEND
                        ? 'Prototype Session Submission'
                        : 'Database-backed Report'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Submitted {formatDateOnly(activeCase.submittedAt)}</span>
                </div>
                <h2 className="font-mono text-2xl font-bold text-[#1A2A4A] tabular-nums mt-1">
                  {activeCase.reference}
                </h2>
              </div>
              <StatusBadge status={activeCase.status} />
            </div>

            <div className="p-6 sm:p-8 space-y-8">
              {/* Summary metadata grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div className="p-4 rounded-xl bg-[#F7F8FA] border border-[#D9DEE5]">
                  <p className="text-xs text-[#667085]">Incident Category</p>
                  <p className="font-semibold text-[#1A2A4A] mt-1">{activeCase.category}</p>
                </div>
                <div className="p-4 rounded-xl bg-[#F7F8FA] border border-[#D9DEE5]">
                  <p className="text-xs text-[#667085]">Platform Involved</p>
                  <p className="font-semibold text-[#1A2A4A] mt-1">{activeCase.platform}</p>
                </div>
                <div className="p-4 rounded-xl bg-[#F7F8FA] border border-[#D9DEE5]">
                  <p className="text-xs text-[#667085]">Last Updated</p>
                  <p className="font-semibold text-[#1A2A4A] tabular-nums mt-1">
                    {formatDateTime(activeCase.updatedAt)}
                  </p>
                </div>
              </div>

              {/* Visual Progress Milestones */}
              <div>
                <h3 className="font-display text-sm font-bold text-[#1A2A4A] mb-4">
                  Review Stage Overview
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  {TIMELINE_ORDER.map((stage, idx) => {
                    const currentIdx = statusStepIndex(activeCase.status);
                    const isPassed = idx < currentIdx || activeCase.status === 'Resolved';
                    const isCurrent = stage === activeCase.status;
                    return (
                      <div
                        key={stage}
                        className={`p-3.5 rounded-xl border text-xs ${
                          isCurrent
                            ? 'bg-[#E6F8F6] border-[#2EC4B6] text-[#1A2A4A]'
                            : isPassed
                            ? 'bg-white border-[#D9DEE5] text-[#1A2A4A]'
                            : 'bg-[#F7F8FA] border-[#D9DEE5] text-[#667085]'
                        }`}
                      >
                        <div className="flex items-center gap-2 font-semibold">
                          {isPassed ? (
                            <CheckCircle2 className="w-4 h-4 text-[#158A7E] shrink-0" aria-hidden="true" />
                          ) : isCurrent ? (
                            <Clock className="w-4 h-4 text-[#158A7E] shrink-0" aria-hidden="true" />
                          ) : (
                            <span className="w-4 h-4 rounded-full border border-[#D9DEE5] shrink-0" aria-hidden="true" />
                          )}
                          <span>{stage}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Relevant Instructions based on status */}
              <div className="p-5 rounded-xl bg-[#F7F8FA] border border-[#D9DEE5] space-y-2">
                <h3 className="font-display text-sm font-bold text-[#1A2A4A]">
                  Guidance for Current Status
                </h3>
                {activeCase.status === 'New Submission' && (
                  <p className="text-sm text-[#667085] leading-relaxed">
                    Your report is logged in the intake queue awaiting initial assignment to a case
                    officer. Continue preserving any new screenshots or message URLs safely on your
                    device.
                  </p>
                )}
                {activeCase.status === 'Under Review' && (
                  <p className="text-sm text-[#667085] leading-relaxed">
                    {activeCase.assignedReviewer !== 'Unassigned'
                      ? `An assigned reviewer (${activeCase.assignedReviewer}) is examining the submitted incident details and evidence records to prepare appropriate platform reporting and safety guidance.`
                      : 'Your report is being reviewed. Continue preserving any new screenshots or message URLs safely on your device.'}
                  </p>
                )}
                {activeCase.status === 'Additional Information Required' && (
                  <p className="text-sm text-[#1A2A4A] leading-relaxed">
                    A reviewer has requested minor clarification (for example, exact post links or
                    un-cropped timestamps) to complete the documentation record. You can add a
                    follow-up note below.
                  </p>
                )}
                {activeCase.status === 'Resolved' && (
                  <p className="text-sm text-[#667085] leading-relaxed">
                    This documentation record has been marked as resolved. If new incidents occur,
                    you may submit a new report or revisit our online safety resources at any time.
                  </p>
                )}
              </div>

              {/* Optional Follow-Up Clarification Form */}
              {activeCase.status === 'Additional Information Required' && (
                <form
                  onSubmit={handleFollowUpSubmit}
                  className="p-5 rounded-xl border border-[#2EC4B6]/60 bg-[#E6F8F6]/40 space-y-3"
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-[#1A2A4A]">
                    <MessageSquarePlus className="w-4 h-4 text-[#158A7E]" aria-hidden="true" />
                    <span>Provide Requested Clarification</span>
                  </div>
                  <textarea
                    rows={3}
                    value={followUpText}
                    onChange={(e) => setFollowUpText(e.target.value)}
                    placeholder="Add extra context, URLs, or timeline notes…"
                    className="w-full p-3 rounded-lg border border-[#D9DEE5] bg-white text-sm text-[#1A2A4A] focus:border-[#2EC4B6] focus:outline-none"
                  />
                  <div className="flex items-center justify-between gap-3">
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      disabled={isSubmittingFollowUp || !followUpText.trim()}
                    >
                      {isSubmittingFollowUp ? 'Submitting…' : 'Submit Follow-Up Note'}
                    </Button>
                    {followUpSuccess && (
                      <span className="text-xs font-semibold text-[#158A7E]">
                        Note saved to the report.
                      </span>
                    )}
                  </div>
                  {followUpError && (
                    <p role="alert" className="text-sm text-[#C4660E]">
                      {followUpError}
                    </p>
                  )}
                </form>
              )}

              {/* Evidence & Activity History */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#1A2A4A] mb-3">
                    Submitted Evidence ({activeCase.evidence.length})
                  </h3>
                  {activeCase.evidence.length === 0 ? (
                    <p className="text-sm text-[#667085]">No files attached to this report.</p>
                  ) : (
                    <ul className="space-y-2.5">
                      {activeCase.evidence.map((ev) => (
                        <li
                          key={ev.id}
                          className="p-3.5 rounded-lg border border-[#D9DEE5] bg-white flex items-center gap-3"
                        >
                          <FileCheck2
                            className="w-4 h-4 text-[#158A7E] shrink-0"
                            aria-hidden="true"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-[#1A2A4A] truncate">
                              {ev.name}
                            </p>
                            <p className="font-mono text-[11px] text-[#667085] truncate mt-0.5">
                              {formatBytes(ev.sizeBytes)} · SHA-256: {ev.sha256Preview}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <h3 className="font-display text-sm font-bold text-[#1A2A4A] mb-3">
                    Case Activity Timeline
                  </h3>
                  <ol className="space-y-3 border-l border-[#D9DEE5] pl-4 ml-1.5">
                    {activeCase.activityHistory.map((act) => (
                      <li key={act.id} className="relative">
                        <span
                          aria-hidden="true"
                          className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-[#2EC4B6] border-2 border-white"
                        />
                        <p className="text-xs font-semibold text-[#1A2A4A]">{act.action}</p>
                        <p className="text-xs text-[#667085] mt-0.5 leading-relaxed">
                          {act.detail}
                        </p>
                        <p className="text-[11px] text-[#667085] tabular-nums mt-0.5">
                          {formatDateTime(act.timestamp)} · {act.actor}
                        </p>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              <div className="pt-4 border-t border-[#D9DEE5] flex flex-wrap items-center justify-between gap-3">
                <Button variant="secondary" size="sm" onClick={() => onNavigate('safety-resources')}>
                  <span>Access Safety Resources</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Button>
                <Button variant="ghost" size="sm" onClick={() => onNavigate('report')}>
                  <span>Submit Another Report</span>
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
