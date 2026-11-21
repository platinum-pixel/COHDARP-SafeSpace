import { ArrowRight, CheckCircle2, FileCheck2, Lock, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import type { AppRoute } from '../../types';
import { StatusBadge } from '../ui/StatusBadge';

interface EmergingDashboardPreviewProps {
  onNavigate: (route: AppRoute) => void;
}

export function EmergingDashboardPreview({ onNavigate }: EmergingDashboardPreviewProps) {
  const [activeView, setActiveView] = useState<'reporter' | 'officer'>('reporter');

  return (
    <div className="relative z-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 -mt-20 sm:-mt-24">
      <div className="bg-white rounded-2xl border border-[#D9DEE5] shadow-[0_24px_60px_-15px_rgba(26,42,74,0.18)] overflow-hidden">
        {/* Top workspace bar */}
        <div className="bg-[#F7F8FA] border-b border-[#D9DEE5] px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-4 h-4 text-[#158A7E] shrink-0" aria-hidden="true" />
            <span className="font-display text-sm font-semibold text-[#1A2A4A]">
              SafeSpace Case Workspace Preview
            </span>
            <span className="text-xs text-[#667085] hidden md:inline">
              · Sample Demonstration Record
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Workspace preview perspective"
            className="inline-flex items-center p-1 bg-white border border-[#D9DEE5] rounded-lg self-start sm:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'reporter'}
              onClick={() => setActiveView('reporter')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'reporter'
                  ? 'bg-[#1A2A4A] text-white'
                  : 'text-[#667085] hover:text-[#1A2A4A]'
              }`}
            >
              Reporter Tracking
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'officer'}
              onClick={() => setActiveView('officer')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'officer'
                  ? 'bg-[#1A2A4A] text-white'
                  : 'text-[#667085] hover:text-[#1A2A4A]'
              }`}
            >
              Case Officer View
            </button>
          </div>
        </div>

        {/* Workspace body */}
        {activeView === 'reporter' ? (
          <div className="p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#667085]">Sample Reference · Verification Required</p>
                  <h3 className="font-mono text-lg font-semibold text-[#1A2A4A] tabular-nums mt-0.5">
                    CS-2026-1042
                  </h3>
                </div>
                <StatusBadge status="Under Review" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                <div className="p-3.5 rounded-lg bg-[#F7F8FA] border border-[#D9DEE5]">
                  <p className="text-xs text-[#667085]">Category</p>
                  <p className="font-semibold text-[#1A2A4A] mt-0.5">Impersonation</p>
                </div>
                <div className="p-3.5 rounded-lg bg-[#F7F8FA] border border-[#D9DEE5]">
                  <p className="text-xs text-[#667085]">Platform</p>
                  <p className="font-semibold text-[#1A2A4A] mt-0.5">Instagram</p>
                </div>
                <div className="p-3.5 rounded-lg bg-[#F7F8FA] border border-[#D9DEE5]">
                  <p className="text-xs text-[#667085]">Evidence Files</p>
                  <p className="font-semibold text-[#1A2A4A] tabular-nums mt-0.5">2 Verified</p>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <p className="text-xs font-semibold text-[#1A2A4A]">Case Progress Timeline</p>
                <ol className="space-y-2.5 text-sm">
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-[#158A7E] mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                      <p className="font-medium text-[#1A2A4A]">Incident documented & reference issued</p>
                      <p className="text-xs text-[#667085]">17 Nov 2026 · 09:15</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-[#158A7E] mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                      <p className="font-medium text-[#1A2A4A]">Evidence integrity digests recorded</p>
                      <p className="text-xs text-[#667085]">17 Nov 2026 · 10:30</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-4 h-4 rounded-full border-2 border-[#2EC4B6] bg-[#E6F8F6] mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                      <p className="font-medium text-[#1A2A4A]">Under review by assigned case officer</p>
                      <p className="text-xs text-[#667085]">19 Nov 2026 · Platform guidance prepared</p>
                    </div>
                  </li>
                </ol>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#F7F8FA] rounded-xl border border-[#D9DEE5] p-5 space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1A2A4A]">
                <FileCheck2 className="w-4 h-4 text-[#5B4EDB]" aria-hidden="true" />
                <span>Preserved Evidence Summary</span>
              </div>
              <div className="space-y-2.5">
                <div className="bg-white rounded-lg border border-[#D9DEE5] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#1A2A4A] truncate">
                      profile_impersonation_capture.png
                    </span>
                    <span className="text-xs text-[#667085] tabular-nums shrink-0">1.4 MB</span>
                  </div>
                  <p className="font-mono text-[11px] text-[#667085] mt-1 truncate">
                    SHA-256: 8f3a91c4e2d7...4b90e112
                  </p>
                </div>
                <div className="bg-white rounded-lg border border-[#D9DEE5] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#1A2A4A] truncate">
                      message_thread_archive.pdf
                    </span>
                    <span className="text-xs text-[#667085] tabular-nums shrink-0">822 KB</span>
                  </div>
                  <p className="font-mono text-[11px] text-[#667085] mt-1 truncate">
                    SHA-256: 3c19b82d00f4...91a82e07
                  </p>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('track')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1A2A4A] text-white text-xs font-semibold hover:bg-[#253A63] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Try Report Tracking</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('report')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-[#D9DEE5] text-[#1A2A4A] text-xs font-semibold hover:bg-[#F7F8FA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Start a Report</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-5 sm:p-8 space-y-5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-4 rounded-xl bg-[#F7F8FA] border border-[#D9DEE5]">
                <p className="text-xs text-[#667085]">Sample Queue Total</p>
                <p className="font-display text-2xl font-bold text-[#1A2A4A] tabular-nums mt-1">
                  06
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#F0EEFE] border border-[#7C6FF0]/30">
                <p className="text-xs text-[#1A2A4A]">New Submissions</p>
                <p className="font-display text-2xl font-bold text-[#1A2A4A] tabular-nums mt-1">
                  02
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#E6F8F6] border border-[#2EC4B6]/40">
                <p className="text-xs text-[#1A2A4A]">Under Review</p>
                <p className="font-display text-2xl font-bold text-[#1A2A4A] tabular-nums mt-1">
                  02
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#FFF4E8] border border-[#FF9F45]/45">
                <p className="text-xs text-[#1A2A4A]">Info Requested</p>
                <p className="font-display text-2xl font-bold text-[#1A2A4A] tabular-nums mt-1">
                  01
                </p>
              </div>
            </div>

            <div className="overflow-x-auto border border-[#D9DEE5] rounded-xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F7F8FA] border-b border-[#D9DEE5] text-xs font-semibold text-[#667085]">
                    <th className="py-2.5 px-4">Reference</th>
                    <th className="py-2.5 px-4">Category</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 hidden sm:table-cell">Assigned Officer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9DEE5]">
                  <tr className="hover:bg-[#F7F8FA]/70">
                    <td className="py-3 px-4 font-mono text-xs font-medium text-[#1A2A4A] tabular-nums">
                      CS-2026-1259
                    </td>
                    <td className="py-3 px-4 text-[#1A2A4A]">Blackmail & extortion</td>
                    <td className="py-3 px-4">
                      <StatusBadge status="New Submission" size="sm" />
                    </td>
                    <td className="py-3 px-4 text-[#667085] hidden sm:table-cell">Unassigned</td>
                  </tr>
                  <tr className="hover:bg-[#F7F8FA]/70">
                    <td className="py-3 px-4 font-mono text-xs font-medium text-[#1A2A4A] tabular-nums">
                      CS-2026-1042
                    </td>
                    <td className="py-3 px-4 text-[#1A2A4A]">Impersonation</td>
                    <td className="py-3 px-4">
                      <StatusBadge status="Under Review" size="sm" />
                    </td>
                    <td className="py-3 px-4 text-[#667085] hidden sm:table-cell">N. Okafor</td>
                  </tr>
                  <tr className="hover:bg-[#F7F8FA]/70">
                    <td className="py-3 px-4 font-mono text-xs font-medium text-[#1A2A4A] tabular-nums">
                      CS-2026-1187
                    </td>
                    <td className="py-3 px-4 text-[#1A2A4A]">Online harassment</td>
                    <td className="py-3 px-4">
                      <StatusBadge status="Additional Information Required" size="sm" />
                    </td>
                    <td className="py-3 px-4 text-[#667085] hidden sm:table-cell">E. Lindqvist</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-[#667085] inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#1A2A4A]" aria-hidden="true" />
                <span>Authorised case-management interface preview using fictional sample data.</span>
              </p>
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2EC4B6] text-[#1A2A4A] text-xs font-semibold hover:bg-[#27B2A5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Open Case Officer Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
