import { ArrowUpRight, Mail, ShieldAlert } from 'lucide-react';
import type { AppPath } from '../../types';

interface ContactPageProps {
  onNavigate: (path: AppPath) => void;
}

export function ContactPage({ onNavigate }: ContactPageProps) {
  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="pb-5 border-b border-[#E5E9F0]">
        <p className="text-xs font-semibold text-[#174EA6]">
          Contact the Project Team
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1F45] tracking-[-0.02em] mt-1">
          Contact &amp; Help
        </h1>
        <p className="mt-1.5 text-sm text-[#667085] leading-relaxed max-w-2xl">
          Have a question about COHDARP SafeSpace, feedback about the platform,
          or an institutional enquiry? You can reach the project team by email.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white rounded-2xl border border-[#E5E9F0] p-6 sm:p-8 shadow-[0_1px_3px_rgba(11,31,69,0.04)]">
          <div className="w-11 h-11 rounded-xl bg-[#EDF3FC] text-[#174EA6] flex items-center justify-center">
            <Mail className="w-5 h-5" aria-hidden="true" />
          </div>

          <h2 className="font-display text-lg font-semibold text-[#172033] mt-5">
            Email the project team
          </h2>

          <p className="text-sm text-[#667085] leading-relaxed mt-2">
            Use our group email address for general project enquiries,
            platform feedback, and collaboration opportunities.
          </p>

          <a
            href="mailto:group1c9EH@gmail.com"
            className="mt-5 inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-[#174EA6] hover:underline break-all"
          >
            group1c9EH@gmail.com
            <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </a>

          <p className="text-xs text-[#667085] leading-relaxed mt-4">
            Selecting the email address will open your default email application,
            where you can compose and send your message.
          </p>
        </section>

        <aside className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-2xl border border-[#E5E9F0] p-6">
            <h2 className="font-display text-base font-semibold text-[#172033]">
              Need to report an incident?
            </h2>
            <p className="text-sm text-[#667085] leading-relaxed mt-2">
              If you are documenting cyberbullying, online harassment, or
              digital abuse, use the incident reporting process rather than
              sending sensitive evidence to the project email address.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/report')}
              className="mt-5 inline-flex items-center justify-center rounded-lg bg-[#174EA6] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#123F88] transition-colors"
            >
              Report an Incident
            </button>
          </div>

          <div className="rounded-xl border border-[#F0DDAF] bg-[#FFFAED] p-5">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-[#A66B08] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold text-[#694B12]">
                  Important safety information
                </h2>
                <p className="text-xs text-[#775F31] leading-relaxed mt-1.5">
                  COHDARP SafeSpace is not an emergency-response service.
                  This email address is not intended for urgent assistance.
                  If you or someone else is in immediate danger, contact
                  appropriate emergency services in your area.
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}