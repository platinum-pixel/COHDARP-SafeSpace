import {
  ArrowRight,
  BookOpen,
  FilePlus2,
  FolderOpen,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatDateOnly } from '../../lib/api';
import { SAFETY_RESOURCES } from '../../lib/mockData';
import type { AppPath, CaseReport } from '../../types';

interface UserDashboardPageProps {
  userCases: CaseReport[];
  userDisplayName: string;
  onNavigate: (path: AppPath) => void;
}

export function UserDashboardPage({
  userCases,
  userDisplayName,
  onNavigate,
}: UserDashboardPageProps) {
  return (
    <div className="space-y-10">
      {/* 1. Open Welcoming Header + Primary Actions */}
      <header className="pb-6 border-b border-[#E5E9F0] flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-semibold text-[#174EA6]">Personal Safety Workspace</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1F45] tracking-[-0.02em]">
            Welcome, {userDisplayName}
          </h1>
          <p className="text-sm text-[#667085] leading-relaxed">
            Review reports you have submitted or verified in this session, submit a new incident,
            or access digital safety guidance. Only your own authorised records are displayed here.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Button variant="secondary" onClick={() => onNavigate('/track')}>
            <Search className="w-4 h-4 text-[#174EA6]" aria-hidden="true" />
            <span>Track a Report</span>
          </Button>
          <Button variant="primary" onClick={() => onNavigate('/report')}>
            <FilePlus2 className="w-4 h-4" aria-hidden="true" />
            <span>Report an Incident</span>
          </Button>
        </div>
      </header>

      {/* 2. My Cases Section (Strictly User's Own Cases) */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <div className="flex items-baseline gap-2">
            <h2 className="font-display text-lg font-semibold text-[#172033]">My Cases</h2>
            <span className="text-xs text-[#667085] tabular-nums">
              · {userCases.length} record{userCases.length === 1 ? '' : 's'}
            </span>
          </div>
          {userCases.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('/dashboard/cases')}
              className="text-xs font-medium text-[#174EA6] hover:underline cursor-pointer"
            >
              View all my cases →
            </button>
          )}
        </div>

        {userCases.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E5E9F0] p-8 sm:p-10 text-center space-y-3">
            <div className="mx-auto w-11 h-11 rounded-xl bg-[#EEF4FD] text-[#174EA6] flex items-center justify-center">
              <FolderOpen className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="font-display text-base font-semibold text-[#172033]">
              No Cases in Your Session Yet
            </h3>
            <p className="text-sm text-[#667085] max-w-md mx-auto leading-relaxed">
              Submit a new incident report or verify an existing report reference and code on the
              Track a Report page to follow it here.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <Button variant="primary" size="sm" onClick={() => onNavigate('/report')}>
                Report an Incident
              </Button>
              <Button variant="secondary" size="sm" onClick={() => onNavigate('/track')}>
                Track an Existing Report
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {userCases.slice(0, 4).map((c) => (
              <div
                key={c.id}
                className="interactive-card bg-white rounded-2xl border border-[#E5E9F0] p-5 flex flex-col justify-between gap-4 shadow-[0_1px_2px_rgba(11,31,69,0.03)]"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-[#0B1F45] tabular-nums">
                      {c.reference}
                    </span>
                    <StatusBadge status={c.status} size="sm" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#172033]">
                      {c.category}
                    </h3>
                    <p className="text-xs text-[#667085] mt-0.5">
                      {c.platform} · Submitted {formatDateOnly(c.submittedAt)}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E5E9F0] flex items-center justify-between gap-3">
                  <span className="text-xs text-[#667085] tabular-nums">
                    {c.evidence.length} evidence file{c.evidence.length === 1 ? '' : 's'}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onNavigate(`/dashboard/cases/${c.id}`)}
                  >
                    <span>View Case</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Relevant Safety Resources — Calm Open Reading Strip */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-lg font-semibold text-[#172033]">
            Relevant Safety Resources
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('/resources')}
            className="text-xs font-medium text-[#174EA6] hover:underline cursor-pointer"
          >
            Open Safety Resources →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SAFETY_RESOURCES.slice(0, 3).map((res) => (
            <button
              key={res.id}
              type="button"
              onClick={() => onNavigate('/resources')}
              className="group text-left border-t border-[#E5E9F0] hover:border-[#174EA6]/50 pt-4 space-y-2 transition-colors duration-200 cursor-pointer"
            >
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#174EA6]">
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{res.topic}</span>
              </div>
              <h3 className="font-display text-sm font-semibold text-[#172033] group-hover:text-[#174EA6] transition-colors">
                {res.title}
              </h3>
              <p className="text-xs text-[#667085] leading-relaxed line-clamp-2">{res.summary}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Calm Privacy Assurance */}
      <div className="pt-4 border-t border-[#E5E9F0] flex items-center gap-2.5 text-xs text-[#667085]">
        <ShieldCheck className="w-4 h-4 text-[#16865B] shrink-0" aria-hidden="true" />
        <span>
          Anonymous reporting remains fully supported—you never need a permanent account to submit
          or track a report.
        </span>
      </div>
    </div>
  );
}
