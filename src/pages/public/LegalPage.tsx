import { ArrowLeft } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import type { AppPath } from '../../types';

interface LegalPageProps {
  mode: 'privacy' | 'terms';
  onNavigate: (path: AppPath) => void;
}

export function LegalPage({ mode, onNavigate }: LegalPageProps) {
  const isPrivacy = mode === 'privacy';

  return (
    <div className="max-w-3xl space-y-6">
      <Button variant="ghost" size="sm" onClick={() => onNavigate('/')}>
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to Home</span>
      </Button>

      <div className="bg-white rounded-2xl border border-[#E5E9F0] p-6 sm:p-8 space-y-5">
        <div>
          <p className="text-xs font-semibold text-[#174EA6]">COHDARP SafeSpace Governance</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#172033] mt-1">
            {isPrivacy ? 'Privacy & Data Handling Policy' : 'Terms of Use'}
          </h1>
          <p className="text-xs text-[#667085] mt-1">Prototype Reference Document</p>
        </div>

        {isPrivacy ? (
          <div className="space-y-4 text-sm text-[#667085] leading-relaxed">
            <p>
              COHDARP SafeSpace is designed around responsible handling of sensitive incident
              documentation. This frontend prototype does not transmit or store information on an
              external server; sample records and user-created demonstration reports reside solely
              within your active browser session.
            </p>
            <h2 className="font-display text-base font-semibold text-[#172033] pt-2">
              Controlled Evidence Access
            </h2>
            <p>
              In a production deployment, submitted evidence files are intended for isolated private
              object storage with role-gated access for authorised reviewers and audited retrieval
              logs.
            </p>
            <h2 className="font-display text-base font-semibold text-[#172033] pt-2">
              Scope &amp; Limitations
            </h2>
            <p>
              While every technical effort is made to protect submitted information, no online
              platform can promise absolute anonymity or guaranteed outcomes across third-party
              networks.
            </p>
          </div>
        ) : (
          <div className="space-y-4 text-sm text-[#667085] leading-relaxed">
            <p>
              COHDARP SafeSpace provides structured incident documentation, safety guidance, and
              case-tracking tools. It is not a substitute for local emergency services, legal
              representation, or law enforcement reporting.
            </p>
            <h2 className="font-display text-base font-semibold text-[#172033] pt-2">
              Appropriate Use
            </h2>
            <p>
              Users should submit truthful documentation regarding online harassment, cyberbullying,
              or digital abuse. In this frontend demonstration environment, please do not upload
              real sensitive personal documents.
            </p>
            <h2 className="font-display text-base font-semibold text-[#172033] pt-2">
              Prototype Status
            </h2>
            <p>
              All pre-populated case numbers, names, and evidence metadata shown in the tracking and
              administrative views are fictional sample data for demonstration purposes.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
