import { ArrowLeft } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import type { AppRoute } from '../../types';

interface LegalPageProps {
  mode: 'privacy' | 'terms';
  onNavigate: (route: AppRoute) => void;
}

export function LegalPage({ mode, onNavigate }: LegalPageProps) {
  const isPrivacy = mode === 'privacy';

  return (
    <div className="bg-[#F7F8FA] min-h-[calc(100vh-4rem)] py-10 sm:py-14">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <Button variant="ghost" size="sm" onClick={() => onNavigate('home')}>
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Home</span>
        </Button>

        <div className="bg-white rounded-2xl border border-[#D9DEE5] p-7 sm:p-10 space-y-6">
          <div>
            <p className="text-xs font-semibold text-[#158A7E]">COHDARP SafeSpace Governance</p>
            <h1 className="font-display text-3xl font-bold text-[#1A2A4A] mt-1">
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
              <h2 className="font-display text-base font-bold text-[#1A2A4A] pt-2">
                Controlled Evidence Access
              </h2>
              <p>
                In a production deployment, submitted evidence files are intended for isolated
                private object storage with role-gated access for authorised reviewers and audited
                retrieval logs.
              </p>
              <h2 className="font-display text-base font-bold text-[#1A2A4A] pt-2">
                Scope & Limitations
              </h2>
              <p>
                While every technical effort is made to protect submitted information, no online
                platform can promise absolute anonymity or guaranteed outcomes across third-party
                networks. Please avoid submitting unnecessary sensitive credentials.
              </p>
            </div>
          ) : (
            <div className="space-y-4 text-sm text-[#667085] leading-relaxed">
              <p>
                COHDARP SafeSpace provides structured incident documentation, safety guidance, and
                case-tracking tools. It is not a substitute for local emergency services, legal
                representation, or law enforcement reporting.
              </p>
              <h2 className="font-display text-base font-bold text-[#1A2A4A] pt-2">
                Appropriate Use
              </h2>
              <p>
                Users should submit truthful documentation regarding online harassment,
                cyberbullying, or digital abuse. In this frontend demonstration environment, please
                do not upload real sensitive personal documents or confidential victim records.
              </p>
              <h2 className="font-display text-base font-bold text-[#1A2A4A] pt-2">
                Prototype Status
              </h2>
              <p>
                All pre-populated case numbers, names, and evidence metadata shown in the tracking
                and administrative views are fictional sample data for demonstration purposes.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
