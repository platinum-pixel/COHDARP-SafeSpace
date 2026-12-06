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
          <p className="text-xs font-semibold text-[#174EA6]">
            COHDARP SafeSpace Governance
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#172033] mt-1">
            {isPrivacy ? 'Privacy & Data Handling' : 'Terms of Use'}
          </h1>
          <p className="text-xs text-[#667085] mt-1">
            Plain-language platform information
          </p>
        </div>

        {isPrivacy ? (
          <div className="space-y-4 text-sm text-[#667085] leading-relaxed">
            <p>
              COHDARP SafeSpace is designed to help people document incidents
              of cyberbullying, online harassment and digital abuse. Information
              submitted through the platform may include incident descriptions,
              contact details supplied by the reporter and supporting evidence.
              This information is processed through the platform's backend
              services to support report submission, case management and
              tracking.
            </p>

            <h2 className="font-display text-base font-semibold text-[#172033] pt-2">
              Information Storage and Evidence
            </h2>
            <p>
              The platform's backend is designed to store structured report
              information in a PostgreSQL database. Uploaded evidence files
              are handled separately through an S3-compatible object storage
              service. The backend calculates a SHA-256 checksum for uploaded
              evidence files as part of its evidence-handling process.
            </p>
            <p>
              The availability and operation of these services depend on the
              relevant backend and storage configuration.
            </p>

            <h2 className="font-display text-base font-semibold text-[#172033] pt-2">
              Staff Access and Case Management
            </h2>
            <p>
              Staff functions require a verified identity and an active
              authorised staff account. Case officers are restricted to cases
              assigned to their accounts, while administrators have broader
              case-management permissions. Evidence retrieval is handled
              through authenticated staff routes and is checked against the
              relevant case.
            </p>

            <h2 className="font-display text-base font-semibold text-[#172033] pt-2">
              Your Information and Personal Safety
            </h2>
            <p>
              Only provide information that is relevant to the incident being
              reported. Avoid including unrelated personal details about
              yourself or other people. Consider your own safety before
              submitting material that could expose your identity or put you
              at further risk.
            </p>
            <p>
              COHDARP SafeSpace does not promise absolute anonymity or
              guaranteed confidentiality across the internet and third-party
              services.
            </p>

            <h2 className="font-display text-base font-semibold text-[#172033] pt-2">
              Platform Scope
            </h2>
            <p>
              COHDARP SafeSpace is a documentation, reporting and case-tracking
              platform. It is not an emergency-response service, law
              enforcement agency or provider of legal representation. If you
              are in immediate physical danger, contact the appropriate local
              emergency services.
            </p>
          </div>
        ) : (
          <div className="space-y-4 text-sm text-[#667085] leading-relaxed">
            <p>
              By using COHDARP SafeSpace, you agree to use the platform
              responsibly and for its intended purpose: documenting and
              reporting incidents of cyberbullying, online harassment and
              digital abuse.
            </p>

            <h2 className="font-display text-base font-semibold text-[#172033] pt-2">
              Responsible Use
            </h2>
            <p>
              Reports should be truthful and submitted in good faith. Do not
              knowingly provide false information, impersonate another person,
              submit fabricated evidence or use the platform to harass,
              threaten or target others.
            </p>
            <p>
              Only upload material that is relevant to your report and that
              you are authorised to share. Do not use the platform to
              distribute malicious files, unrelated private information or
              material intended to harm another person.
            </p>

            <h2 className="font-display text-base font-semibold text-[#172033] pt-2">
              Evidence and Report Information
            </h2>
            <p>
              Supporting evidence should relate directly to the incident
              being reported. Where possible, preserve original files and
              avoid altering screenshots or other material before submission.
              Do not submit information obtained through unauthorised access
              to another person's account or device.
            </p>

            <h2 className="font-display text-base font-semibold text-[#172033] pt-2">
              Report Tracking and Review
            </h2>
            <p>
              A report reference and its associated verification details
              should be kept secure. Do not share them with people who should
              not have access to your report. Submission does not guarantee
              a particular review outcome, response time or resolution.
            </p>

            <h2 className="font-display text-base font-semibold text-[#172033] pt-2">
              Limitations of the Platform
            </h2>
            <p>
              COHDARP SafeSpace does not replace emergency services, law
              enforcement, legal advice or professional counselling. Users
              facing immediate danger should seek appropriate local assistance
              rather than relying on this platform for urgent intervention.
            </p>

            <h2 className="font-display text-base font-semibold text-[#172033] pt-2">
              Responsible Platform Use
            </h2>
            <p>
              Access to staff functions is restricted to authorised personnel.
              Attempts to gain unauthorised access, interfere with platform
              operations or misuse report information are not permitted.
            </p>
          </div>
        )}

        <div className="border-t border-[#E5E9F0] pt-4">
          <p className="text-xs text-[#667085] leading-relaxed">
            This page provides a general explanation of the platform's
            operation and expected use. It is not a substitute for a
            comprehensive, formally approved privacy policy or legal terms.
            The project team should review and approve the applicable data
            retention, deletion, access and user-rights procedures before
            public release.
          </p>
        </div>
      </div>
    </div>
  );
}
