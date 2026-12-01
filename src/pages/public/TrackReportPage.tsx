import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileCheck2,
  Lock,
  Search,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatDateOnly, formatDateTime } from '../../lib/api';
import type { AppPath, CaseStatus, PublicTrackedReport } from '../../types';

interface TrackReportPageProps {
  initialReference?: string;
  initialCode?: string;
  onLookup: (
    reference: string,
    code: string
  ) => { match: PublicTrackedReport | null; error?: string };
  onNavigate: (path: AppPath) => void;
  sampleHints: { reference: string; verificationCode: string; status: CaseStatus }[];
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
  onNavigate,
  sampleHints,
}: TrackReportPageProps) {
  const [referenceInput, setReferenceInput] = useState(initialReference);
  const [codeInput, setCodeInput] = useState(initialCode);
  const [lookupError, setLookupError] = useState('');
  const [trackedReport, setTrackedReport] = useState<PublicTrackedReport | null>(null);

  useEffect(() => {
    if (initialReference && initialCode) {
      setReferenceInput(initialReference);
      setCodeInput(initialCode);
      const res = onLookup(initialReference, initialCode);
      if (res.match) {
        setTrackedReport(res.match);
        setLookupError('');
      }
    }
  }, [initialReference, initialCode, onLookup]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onLookup(referenceInput, codeInput);
    if (res.match) {
      setTrackedReport(res.match);
      setLookupError('');
    } else {
      setTrackedReport(null);
      setLookupError(res.error || 'Unable to verify report details.');
    }
  };

  const loadSample = (ref: string, code: string) => {
    setReferenceInput(ref);
    setCodeInput(code);
    const res = onLookup(ref, code);
    if (res.match) {
      setTrackedReport(res.match);
      setLookupError('');
    }
  };

  const statusStepIndex = (status: CaseStatus): number => {
    if (status === 'New Submission') return 0;
    if (status === 'Under Review') return 1;
    if (status === 'Additional Information Required') return 2;
    return 3;
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="space-y-2">
        <p className="text-xs font-semibold text-[#174EA6]">Protected Report Tracking</p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1F45]">
          Track Your Report
        </h1>
        <p className="text-sm text-[#667085] leading-relaxed">
          Enter both your report reference number and verification code to check the current review
          stage. For privacy, sensitive case notes and attached files are not exposed on this
          public lookup page.
        </p>
      </div>

      {/* Lookup Card */}
      <div className="bg-white rounded-2xl border border-[#E5E9F0] p-6 sm:p-8 shadow-[0_1px_3px_rgba(11,31,69,0.04)]">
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
                className="form-control w-full h-10 px-3.5 rounded-lg border border-[#E5E9F0] bg-white font-mono text-sm text-[#172033] uppercase"
              />
            </FormField>

            <FormField
              id="track-code"
              label="Verification code"
              required
              helperText="Issued when the report was submitted."
            >
              <input
                id="track-code"
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="e.g. K7P2-9M"
                className="form-control w-full h-10 px-3.5 rounded-lg border border-[#E5E9F0] bg-white font-mono text-sm text-[#172033] uppercase"
              />
            </FormField>
          </div>

          {lookupError && (
            <div
              role="alert"
              className="animate-feedback-in flex items-start gap-2.5 p-3.5 rounded-lg bg-[#FDF0F0] border border-[#D64545]/35 text-xs text-[#172033]"
            >
              <AlertCircle className="w-4 h-4 text-[#D64545] mt-0.5 shrink-0" aria-hidden="true" />
              <span>{lookupError}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <Button type="submit" variant="primary">
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>Track Report</span>
            </Button>
            <span className="inline-flex items-center gap-1.5 text-xs text-[#667085]">
              <Lock className="w-3.5 h-3.5 text-[#174EA6]" aria-hidden="true" />
              <span>Two-factor verification enforced</span>
            </span>
          </div>
        </form>

        {/* Sample Records for Demonstration */}
        <div className="mt-6 pt-5 border-t border-[#E5E9F0]">
          <p className="text-xs font-semibold text-[#172033]">
            Fictional Sample Records (Prototype Demonstration)
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {sampleHints.map((sample) => (
              <button
                key={sample.reference}
                type="button"
                onClick={() => loadSample(sample.reference, sample.verificationCode)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#E5E9F0] bg-[#F5F7FA] hover:border-[#174EA6]/50 text-xs text-[#172033] transition-colors cursor-pointer"
              >
                <span className="font-mono font-semibold text-[#174EA6] tabular-nums">
                  {sample.reference}
                </span>
                <span className="text-[#667085]">· {sample.status}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sanitised Public Tracking Result */}
      {trackedReport && (
        <div
          key={trackedReport.id}
          className="animate-section-enter bg-white rounded-2xl border border-[#E5E9F0] overflow-hidden shadow-[0_1px_3px_rgba(11,31,69,0.04)]"
        >
          <div className="p-6 border-b border-[#E5E9F0] bg-[#F5F7FA] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#667085]">
                <span>
                  {trackedReport.isSampleRecord
                    ? 'Fictional Sample Record'
                    : 'Prototype Session Record'}
                </span>
                <span aria-hidden="true">·</span>
                <span>Submitted {formatDateOnly(trackedReport.submittedAt)}</span>
              </div>
              <h2 className="font-mono text-xl font-bold text-[#0B1F45] tabular-nums mt-1">
                {trackedReport.reference}
              </h2>
            </div>
            <StatusBadge status={trackedReport.status} animateChange />
          </div>

          <div className="p-6 space-y-6">
            <dl className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E9F0] pb-5 border-b border-[#E5E9F0] text-sm">
              <div className="pb-3 sm:pb-0 sm:pr-5">
                <dt className="text-xs text-[#667085]">Incident Category</dt>
                <dd className="font-semibold text-[#172033] mt-1">{trackedReport.category}</dd>
              </div>
              <div className="py-3 sm:py-0 sm:px-5">
                <dt className="text-xs text-[#667085]">Submission Date</dt>
                <dd className="font-semibold text-[#172033] tabular-nums mt-1">
                  {formatDateOnly(trackedReport.submittedAt)}
                </dd>
              </div>
              <div className="pt-3 sm:pt-0 sm:pl-5">
                <dt className="text-xs text-[#667085]">Last Updated</dt>
                <dd className="font-semibold text-[#172033] tabular-nums mt-1">
                  {formatDateTime(trackedReport.updatedAt)}
                </dd>
              </div>
            </dl>

            <div>
              <h3 className="font-display text-sm font-semibold text-[#172033] mb-3">
                Status Progress
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                {TIMELINE_ORDER.map((stage, idx) => {
                  const currentIdx = statusStepIndex(trackedReport.status);
                  const isPassed = idx < currentIdx || trackedReport.status === 'Resolved';
                  const isCurrent = stage === trackedReport.status;
                  return (
                    <div
                      key={stage}
                      className={`p-3.5 rounded-xl border text-xs ${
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

            <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#E5E9F0] flex items-start gap-3 text-xs text-[#667085]">
              <FileCheck2 className="w-4 h-4 text-[#174EA6] mt-0.5 shrink-0" aria-hidden="true" />
              <div className="space-y-1 leading-relaxed">
                <p className="font-semibold text-[#172033]">
                  Next Steps ({trackedReport.evidenceCount} attachment
                  {trackedReport.evidenceCount === 1 ? '' : 's'} on record)
                </p>
                {trackedReport.status === 'Additional Information Required' ? (
                  <p>
                    Additional clarification has been requested for this report. Open your{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate(`/dashboard/cases/${trackedReport.id}`)}
                      className="font-semibold text-[#174EA6] hover:underline cursor-pointer"
                    >
                      User Dashboard Case View
                    </button>{' '}
                    to submit a follow-up update securely.
                  </p>
                ) : (
                  <p>
                    You can review your unlocked case summary in your{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate(`/dashboard/cases/${trackedReport.id}`)}
                      className="font-semibold text-[#174EA6] hover:underline cursor-pointer"
                    >
                      User Dashboard
                    </button>{' '}
                    or consult Safety Resources while review continues.
                  </p>
                )}
              </div>
            </div>

            <div>
              <h3 className="font-display text-sm font-semibold text-[#172033] mb-3">
                Milestone History
              </h3>
              <ol className="space-y-2.5 border-l border-[#E5E9F0] pl-4 ml-1.5">
                {trackedReport.publicTimeline.map((item) => (
                  <li key={item.id} className="relative">
                    <span
                      aria-hidden="true"
                      className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-[#174EA6] border-2 border-white"
                    />
                    <p className="text-xs font-semibold text-[#172033]">{item.action}</p>
                    <p className="text-[11px] text-[#667085] tabular-nums">
                      {formatDateTime(item.timestamp)}
                    </p>
                  </li>
                ))}
              </ol>
            </div>

            <div className="pt-4 border-t border-[#E5E9F0] flex flex-wrap items-center justify-between gap-3">
              <Button
                variant="blue"
                size="sm"
                onClick={() => onNavigate(`/dashboard/cases/${trackedReport.id}`)}
              >
                <span>View in My Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => onNavigate('/resources')}>
                <span>Safety Resources</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
