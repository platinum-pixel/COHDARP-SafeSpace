import {
  Eye,
  FileCheck2,
  FileText,
  FolderLock,
  Image as ImageIcon,
  Lock,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { FolderCard } from '../../components/ui/FolderCard';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatBytes, formatDateOnly, formatDateTime } from '../../lib/api';
import type { AppPath, CaseReport, EvidenceFile } from '../../types';

interface EvidencePageProps {
  userCases: CaseReport[];
  onNavigate: (path: AppPath) => void;
}

type EvidenceFolderFilter = 'all' | 'images' | 'documents';

export function EvidencePage({ userCases, onNavigate }: EvidencePageProps) {
  const [folderFilter, setFolderFilter] = useState<EvidenceFolderFilter>('all');
  const [inspectItem, setInspectItem] = useState<{
    file: EvidenceFile;
    caseRef: string;
    caseStatus: CaseReport['status'];
  } | null>(null);

  const evidenceRecords = useMemo(() => {
    return userCases.flatMap((c) =>
      c.evidence.map((file) => ({
        caseId: c.id,
        caseRef: c.reference,
        caseStatus: c.status,
        category: c.category,
        file,
      }))
    );
  }, [userCases]);

  const filteredRecords = useMemo(() => {
    return evidenceRecords.filter((rec) => {
      if (folderFilter === 'images') {
        return rec.file.mimeType.startsWith('image/');
      }
      if (folderFilter === 'documents') {
        return rec.file.mimeType === 'application/pdf';
      }
      return true;
    });
  }, [evidenceRecords, folderFilter]);

  const imageCount = evidenceRecords.filter((r) => r.file.mimeType.startsWith('image/')).length;
  const docCount = evidenceRecords.filter((r) => r.file.mimeType === 'application/pdf').length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5E9F0]">
        <div>
          <p className="text-xs font-semibold text-[#174EA6]">Controlled Evidence Access</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#172033] mt-1">
            Evidence Management
          </h1>
          <p className="text-sm text-[#667085] mt-1 max-w-2xl">
            View supporting files attached to reports you have submitted or unlocked with a reference
            and verification code.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Button variant="secondary" size="sm" onClick={() => onNavigate('/track')}>
            <Search className="w-3.5 h-3.5 text-[#174EA6]" aria-hidden="true" />
            <span>Unlock Report</span>
          </Button>
          <Button variant="primary" size="sm" onClick={() => onNavigate('/report')}>
            <span>Submit New Evidence</span>
          </Button>
        </div>
      </div>

      {/* Private Storage Notice */}
      <div className="bg-[#F5F7FA] rounded-xl border border-[#E5E9F0] p-4 flex items-start gap-3 text-xs text-[#172033]">
        <Lock className="w-4 h-4 text-[#174EA6] mt-0.5 shrink-0" aria-hidden="true" />
        <p className="leading-relaxed text-[#667085]">
          <strong className="text-[#172033]">Privacy Boundary:</strong> Evidence files are never
          exposed through public URLs. In production deployments, files are stored in isolated
          private object storage and served only via short-lived, permission-checked tokens.
        </p>
      </div>

      {/* Folder Category Cards */}
      <section className="space-y-4">
        <div className="flex items-baseline gap-2">
          <h2 className="font-display text-sm font-semibold text-[#172033]">Evidence Folders</h2>
          <span className="text-xs text-[#667085] tabular-nums">· 3 categories</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <FolderCard
            title="All Accessible Files"
            itemCountLabel={`${evidenceRecords.length} item${
              evidenceRecords.length === 1 ? '' : 's'
            }`}
            tone="blue"
            icon={<FolderLock className="w-3.5 h-3.5" aria-hidden="true" />}
            onClick={() => setFolderFilter('all')}
          />
          <FolderCard
            title="Screenshots & Images"
            itemCountLabel={`${imageCount} PNG/JPG`}
            tone="mint"
            icon={<ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />}
            onClick={() => setFolderFilter('images')}
          />
          <FolderCard
            title="Document Exports"
            itemCountLabel={`${docCount} PDF`}
            tone="yellow"
            icon={<FileText className="w-3.5 h-3.5" aria-hidden="true" />}
            onClick={() => setFolderFilter('documents')}
          />
        </div>
      </section>

      {/* File Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold text-[#172033]">
            {folderFilter === 'all'
              ? 'All Accessible Evidence'
              : folderFilter === 'images'
              ? 'Screenshots & Image Captures'
              : 'PDF Document Exports'}
          </h2>

          <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F5F7FA] border border-[#E5E9F0]">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'images', label: 'Images' },
                { id: 'documents', label: 'PDFs' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFolderFilter(tab.id)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  folderFilter === tab.id
                    ? 'bg-white text-[#172033] shadow-xs'
                    : 'text-[#667085] hover:text-[#172033]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="bg-[#F5F7FA] rounded-2xl border border-[#E5E9F0] p-10 text-center space-y-3">
            <div className="mx-auto w-11 h-11 rounded-xl bg-white border border-[#E5E9F0] flex items-center justify-center text-[#174EA6]">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="font-display text-base font-semibold text-[#172033]">
              No Unlocked Evidence in This Session
            </h3>
            <p className="text-sm text-[#667085] max-w-md mx-auto leading-relaxed">
              For privacy, evidence files remain hidden until you submit a report in this session
              or verify a report reference and verification code on the Track a Report page.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <Button variant="blue" size="sm" onClick={() => onNavigate('/track')}>
                Verify a Report Reference
              </Button>
              <Button variant="primary" size="sm" onClick={() => onNavigate('/report')}>
                Start New Report
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRecords.map((rec) => {
              const isPdf = rec.file.mimeType === 'application/pdf';
              return (
                <div
                  key={`${rec.caseId}-${rec.file.id}`}
                  className="interactive-card bg-white rounded-xl border border-[#E5E9F0] p-4 flex flex-col justify-between gap-4 shadow-[0_1px_2px_rgba(11,31,69,0.03)]"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="w-9 h-9 rounded-lg bg-[#F5F7FA] border border-[#E5E9F0] flex items-center justify-center text-[#174EA6] shrink-0">
                        {isPdf ? (
                          <FileText className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <ImageIcon className="w-4 h-4" aria-hidden="true" />
                        )}
                      </div>
                      <StatusBadge status={rec.caseStatus} size="sm" />
                    </div>

                    <div>
                      <p className="font-display text-sm font-semibold text-[#172033] truncate">
                        {rec.file.name}
                      </p>
                      <p className="text-xs text-[#667085] mt-0.5 tabular-nums">
                        {formatBytes(rec.file.sizeBytes)} · Uploaded{' '}
                        {formatDateOnly(rec.file.uploadedAt)}
                      </p>
                    </div>

                    <div className="p-2.5 rounded-lg bg-[#F5F7FA] border border-[#E5E9F0] space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#667085]">Case Reference</span>
                        <span className="font-mono font-semibold text-[#0B1F45] tabular-nums">
                          {rec.caseRef}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] text-[#667085] truncate">
                        SHA-256: {rec.file.sha256Preview}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#E5E9F0]">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/dashboard/cases/${rec.caseId}`)}
                      className="text-xs font-medium text-[#174EA6] hover:underline cursor-pointer"
                    >
                      View Case →
                    </button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setInspectItem({
                          file: rec.file,
                          caseRef: rec.caseRef,
                          caseStatus: rec.caseStatus,
                        })
                      }
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Inspect</span>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Evidence Inspection Modal */}
      <Modal
        isOpen={Boolean(inspectItem)}
        onClose={() => setInspectItem(null)}
        title="Controlled Evidence Metadata"
        description={inspectItem ? `Case ${inspectItem.caseRef}` : undefined}
      >
        {inspectItem && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[#F5F7FA] border border-[#E5E9F0] space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[#667085]">Filename</span>
                <StatusBadge status={inspectItem.caseStatus} size="sm" />
              </div>
              <p className="font-semibold text-[#172033]">{inspectItem.file.name}</p>

              <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
                <div>
                  <span className="text-[#667085] block">Size</span>
                  <span className="font-mono text-[#172033] tabular-nums">
                    {formatBytes(inspectItem.file.sizeBytes)}
                  </span>
                </div>
                <div>
                  <span className="text-[#667085] block">Uploaded</span>
                  <span className="text-[#172033] tabular-nums">
                    {formatDateTime(inspectItem.file.uploadedAt)}
                  </span>
                </div>
              </div>

              <div className="pt-1">
                <span className="text-xs text-[#667085] block">SHA-256 Digest Preview</span>
                <p className="font-mono text-xs text-[#16865B] break-all mt-0.5">
                  {inspectItem.file.sha256Preview}
                </p>
              </div>
            </div>

            {inspectItem.file.previewUrl ? (
              <img
                src={inspectItem.file.previewUrl}
                alt={`Uploaded preview of ${inspectItem.file.name}`}
                className="w-full max-h-72 object-contain rounded-xl border border-[#E5E9F0] bg-[#F5F7FA]"
              />
            ) : (
              <div className="p-6 rounded-xl border border-dashed border-[#E5E9F0] bg-[#F5F7FA] text-center space-y-1.5">
                <FileCheck2 className="w-6 h-6 text-[#174EA6] mx-auto" aria-hidden="true" />
                <p className="text-xs text-[#667085]">
                  Sample attachment placeholder. No public URL is generated for private evidence.
                </p>
              </div>
            )}

            <div className="flex justify-end">
              <Button variant="navy" size="sm" onClick={() => setInspectItem(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
