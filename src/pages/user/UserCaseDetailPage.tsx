import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileCheck2,
  MessageSquarePlus,
} from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatBytes, formatDateOnly, formatDateTime } from '../../lib/api';
import type { AppPath, CaseReport, CaseStatus } from '../../types';

interface UserCaseDetailPageProps {
  caseRecord: CaseReport | null;
  onAddFollowUp: (caseId: string, content: string) => Promise<boolean>;
  onNavigate: (path: AppPath) => void;
}

const TIMELINE_ORDER: CaseStatus[] = [
  'New Submission',
  'Under Review',
  'Additional Information Required',
  'Resolved',
];

export function UserCaseDetailPage({
  caseRecord,
  onAddFollowUp,
  onNavigate,
}: UserCaseDetailPageProps) {
  const [followUpText, setFollowUpText] = useState('');
  const [submittedNote, setSubmittedNote] = useState(false);
  const [followUpError, setFollowUpError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!caseRecord) {
    return (
      <div className="bg-white rounded-2xl border border-[#E5E9F0] p-8 text-center space-y-3">
        <h1 className="font-display text-lg font-semibold text-[#172033]">
          Case Not Available in This Session
        </h1>
        <p className="text-sm text-[#667085] max-w-md mx-auto">
          To view a case here, please verify its reference number and verification code on the
          Track a Report page.
        </p>
        <div className="pt-2 flex justify-center gap-3">
          <Button variant="primary" size="sm" onClick={() => onNavigate('/track')}>
            Verify Report Reference
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onNavigate('/dashboard/cases')}>
            Back to My Cases
          </Button>
        </div>
      </div>
    );
  }

  const handleFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUpText.trim()) return;
    setIsSubmitting(true);
    setFollowUpError('');
    try {
      if (await onAddFollowUp(caseRecord.id, followUpText)) {
        setFollowUpText('');
        setSubmittedNote(true);
      } else {
        setFollowUpError('Unable to verify this report session. Track it again before submitting.');
      }
    } catch {
      setFollowUpError('We could not submit your update. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentIdx = TIMELINE_ORDER.indexOf(caseRecord.status);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button variant="secondary" size="sm" onClick={() => onNavigate('/dashboard/cases')}>
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to My Cases</span>
        </Button>
        <StatusBadge status={caseRecord.status} animateChange />
      </div>

      <div className="bg-white rounded-2xl border border-[#E5E9F0] p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E5E9F0]">
          <div>
            <p className="text-xs text-[#667085]">Your Report Reference</p>
            <h1 className="font-mono text-2xl font-bold text-[#0B1F45] tabular-nums mt-0.5">
              {caseRecord.reference}
            </h1>
          </div>
          <div className="text-left sm:text-right text-xs text-[#667085] space-y-1">
            <p className="tabular-nums">Submitted: {formatDateOnly(caseRecord.submittedAt)}</p>
            <p className="tabular-nums">Last Updated: {formatDateTime(caseRecord.updatedAt)}</p>
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E9F0] pb-5 border-b border-[#E5E9F0] text-sm">
          <div className="pb-3 sm:pb-0 sm:pr-5">
            <dt className="text-xs text-[#667085]">Category</dt>
            <dd className="font-semibold text-[#172033] mt-0.5">{caseRecord.category}</dd>
          </div>
          <div className="py-3 sm:py-0 sm:px-5">
            <dt className="text-xs text-[#667085]">Platform</dt>
            <dd className="font-semibold text-[#172033] mt-0.5">{caseRecord.platform}</dd>
          </div>
          <div className="pt-3 sm:pt-0 sm:pl-5">
            <dt className="text-xs text-[#667085]">Incident Date</dt>
            <dd className="font-semibold text-[#172033] tabular-nums mt-0.5">
              {caseRecord.incidentDate}
            </dd>
          </div>
        </dl>

        <div>
          <h2 className="text-xs font-semibold text-[#172033] mb-1.5">Your Incident Summary</h2>
          <p className="text-sm text-[#172033] leading-relaxed whitespace-pre-wrap">
            {caseRecord.description}
          </p>
        </div>

        <div>
          <h2 className="text-xs font-semibold text-[#172033] mb-3">Status Timeline</h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            {TIMELINE_ORDER.map((stage, idx) => {
              const isPassed = idx < currentIdx || caseRecord.status === 'Resolved';
              const isCurrent = stage === caseRecord.status;
              return (
                <div
                  key={stage}
                  className={`p-3 rounded-xl border text-xs ${
                    isCurrent
                      ? 'bg-[#EEF4FD] border-[#174EA6] text-[#0B1F45]'
                      : isPassed
                      ? 'bg-white border-[#E5E9F0] text-[#172033]'
                      : 'bg-[#F5F7FA] border-[#E5E9F0] text-[#667085]'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold">
                    {isPassed ? (
                      <CheckCircle2 className="w-4 h-4 text-[#16865B] shrink-0" aria-hidden="true" />
                    ) : isCurrent ? (
                      <Clock className="w-4 h-4 text-[#174EA6] shrink-0" aria-hidden="true" />
                    ) : (
                      <span className="w-4 h-4 rounded-full border border-[#E5E9F0] shrink-0" aria-hidden="true" />
                    )}
                    <span>{stage}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {caseRecord.status === 'Additional Information Required' && (
          <form
            onSubmit={handleFollowUp}
            className="p-5 rounded-xl border border-[#174EA6]/35 bg-[#EEF4FD]/50 space-y-3"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0B1F45]">
              <MessageSquarePlus className="w-4 h-4 text-[#174EA6]" aria-hidden="true" />
              <span>Submit Requested Clarification</span>
            </div>
            <textarea
              rows={3}
              value={followUpText}
              onChange={(e) => setFollowUpText(e.target.value)}
              placeholder="Share additional context, links, or timeline details…"
              className="form-control w-full p-3 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
            />
            {followUpError && (
              <p role="alert" className="text-xs text-[#D64545]">
                {followUpError}
              </p>
            )}
            <div className="flex items-center justify-between gap-3">
              <Button
                type="submit"
                variant="blue"
                size="sm"
                disabled={!followUpText.trim() || isSubmitting}
              >
                {isSubmitting ? 'Sending…' : 'Send Update'}
              </Button>
              {submittedNote && (
                <span className="animate-feedback-in text-xs font-semibold text-[#16865B]">
                  Follow-up recorded.
                </span>
              )}
            </div>
          </form>
        )}

        <div>
          <h2 className="text-xs font-semibold text-[#172033] mb-3">
            Your Attached Evidence ({caseRecord.evidence.length})
          </h2>
          {caseRecord.evidence.length === 0 ? (
            <p className="text-sm text-[#667085]">No files attached.</p>
          ) : (
            <ul className="space-y-2">
              {caseRecord.evidence.map((ev) => (
                <li
                  key={ev.id}
                  className="p-3 rounded-xl border border-[#E5E9F0] bg-[#F5F7FA] flex items-center gap-3"
                >
                  <FileCheck2 className="w-4 h-4 text-[#16865B] shrink-0" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#172033] truncate">{ev.name}</p>
                    <p className="font-mono text-[11px] text-[#667085] truncate">
                      {formatBytes(ev.sizeBytes)} · SHA-256 preview: {ev.sha256Preview}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
