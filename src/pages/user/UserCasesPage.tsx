import { ArrowRight, FilePlus2, FolderOpen, Search } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatDateOnly } from '../../lib/api';
import type { AppPath, CaseReport } from '../../types';

interface UserCasesPageProps {
  userCases: CaseReport[];
  onNavigate: (path: AppPath) => void;
}

export function UserCasesPage({ userCases, onNavigate }: UserCasesPageProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E5E9F0]">
        <div>
          <p className="text-xs font-semibold text-[#174EA6]">Personal Case Records</p>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[#0B1F45] mt-1">
            My Cases
          </h1>
          <p className="text-sm text-[#667085] mt-1">
            Reports you submitted or verified with a reference number and verification code.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button variant="secondary" size="sm" onClick={() => onNavigate('/track')}>
            <Search className="w-3.5 h-3.5 text-[#174EA6]" aria-hidden="true" />
            <span>Verify Reference</span>
          </Button>
          <Button variant="primary" size="sm" onClick={() => onNavigate('/report')}>
            <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New Report</span>
          </Button>
        </div>
      </div>

      {userCases.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5E9F0] p-10 text-center space-y-3">
          <FolderOpen className="w-8 h-8 text-[#174EA6] mx-auto" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-[#172033]">
            No Personal Cases Unlocked
          </h2>
          <p className="text-sm text-[#667085] max-w-md mx-auto">
            Submit a report or verify an existing reference and code on Track a Report to manage it
            here.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#E5E9F0] overflow-hidden">
          <div className="divide-y divide-[#E5E9F0]">
            {userCases.map((c) => (
              <div
                key={c.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F5F7FA]/60 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm font-bold text-[#0B1F45] tabular-nums">
                      {c.reference}
                    </span>
                    <StatusBadge status={c.status} size="sm" />
                  </div>
                  <p className="text-sm font-medium text-[#172033]">{c.category}</p>
                  <p className="text-xs text-[#667085]">
                    {c.platform} · Submitted {formatDateOnly(c.submittedAt)} · {c.evidence.length}{' '}
                    evidence file{c.evidence.length === 1 ? '' : 's'}
                  </p>
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onNavigate(`/dashboard/cases/${c.id}`)}
                >
                  <span>Case Details</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
