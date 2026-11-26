import { ArrowRight, CheckCircle2, Lock, Shield, Users } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import type { AppRoute } from '../../types';

interface AboutPageProps {
  onNavigate: (route: AppRoute) => void;
}

const CORE_VALUES = [
  {
    name: 'Safety',
    detail: 'Calm, supportive workflows free from aggressive warnings or overwhelming clutter.',
  },
  {
    name: 'Trust',
    detail: 'Transparent statements about evidence handling, platform scope, and review timelines.',
  },
  {
    name: 'Privacy',
    detail: 'Data minimisation, optional identity fields, and two-part reference verification.',
  },
  {
    name: 'Accessibility',
    detail: 'High-contrast Deep Navy typography, keyboard navigation, and reduced-motion support.',
  },
  {
    name: 'Simplicity',
    detail: 'Step-by-step reporting that guides users clearly from incident context to review.',
  },
  {
    name: 'Digital Empowerment',
    detail: 'Actionable safety checklists so individuals know how to preserve records and protect accounts.',
  },
];

export function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <div className="bg-[#F7F8FA] min-h-[calc(100vh-4rem)] py-10 sm:py-14">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="bg-white rounded-2xl border border-[#D9DEE5] p-7 sm:p-10 space-y-5">
          <p className="text-xs font-semibold text-[#158A7E]">About COHDARP SafeSpace</p>
          <h1
            className="font-display text-3xl sm:text-4xl font-bold text-[#1A2A4A] tracking-tight"
            style={{ textWrap: 'balance' }}
          >
            A structured environment to document digital harm with clarity.
          </h1>
          <p className="text-base text-[#667085] leading-relaxed max-w-3xl">
            COHDARP SafeSpace (Cyberbullying, Online Harassment and Digital Abuse Reporting Platform)
            was designed to bridge the gap between experiencing distressing online behaviour and
            organising clear, verifiable records for next steps.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Button variant="primary" onClick={() => onNavigate('report')}>
              <span>Report an Incident</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
            <Button variant="secondary" onClick={() => onNavigate('track')}>
              <span>Track a Report</span>
            </Button>
          </div>
        </div>

        {/* Core Values Grid */}
        <section className="space-y-5">
          <h2 className="font-display text-2xl font-bold text-[#1A2A4A]">Core Platform Values</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {CORE_VALUES.map((val) => (
              <div
                key={val.name}
                className="bg-white rounded-xl border border-[#D9DEE5] p-6 space-y-2"
              >
                <div className="inline-flex items-center gap-2 text-sm font-bold text-[#1A2A4A]">
                  <CheckCircle2 className="w-4 h-4 text-[#158A7E]" aria-hidden="true" />
                  <span>{val.name}</span>
                </div>
                <p className="text-sm text-[#667085] leading-relaxed">{val.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Architecture & Privacy Readiness */}
        <section className="bg-[#1A2A4A] text-white rounded-2xl p-7 sm:p-10 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#2EC4B6]">
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>Responsible Data Architecture</span>
            </div>
            <h2 className="font-display text-xl font-bold">
              Designed for separated storage and controlled review
            </h2>
            <p className="text-sm text-white/75 leading-relaxed">
              This frontend architecture is structured to connect via REST APIs to a Node.js and
              Express.js service layer, with PostgreSQL storing structured case metadata and a
              separate private object storage service isolating uploaded evidence files.
            </p>
          </div>

          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#2EC4B6]">
              <Users className="w-4 h-4" aria-hidden="true" />
              <span>Important Scope Clarification</span>
            </div>
            <h2 className="font-display text-xl font-bold">
              Honest boundaries for user safety
            </h2>
            <p className="text-sm text-white/75 leading-relaxed">
              COHDARP SafeSpace does not claim absolute anonymity, guaranteed confidentiality in
              every external circumstance, or direct law-enforcement dispatch. Always contact local
              emergency services if you face immediate physical risk.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2EC4B6] hover:underline cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Inspect Case Officer Dashboard Prototype →</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
