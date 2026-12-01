import { ArrowRight, Lock, Shield, Users } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import type { AppPath } from '../../types';

interface AboutPageProps {
  onNavigate: (path: AppPath) => void;
}

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Document the incident',
    detail: 'Record the category, platform, timeframe, and clear description at your own pace.',
  },
  {
    step: '02',
    title: 'Submit supporting evidence',
    detail: 'Attach PNG, JPG, or PDF captures with automatic SHA-256 digest previews.',
  },
  {
    step: '03',
    title: 'Receive a report reference',
    detail: 'Get a unique reference number and separate verification code for gated tracking.',
  },
  {
    step: '04',
    title: 'Follow reporting updates',
    detail: 'Track review milestones, read guidance, or provide clarification whenever ready.',
  },
];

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
    detail: 'High-contrast typography, keyboard navigation, and reduced-motion support.',
  },
  {
    name: 'Simplicity',
    detail: 'Step-by-step reporting that guides users clearly from incident context to review.',
  },
  {
    name: 'Credibility',
    detail: 'Structured documentation designed for real-world review and platform escalation.',
  },
];

export function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <div className="max-w-5xl mx-auto space-y-12">
      {/* Open Editorial Intro */}
      <header className="pb-8 border-b border-[#E5E9F0] space-y-4">
        <p className="text-xs font-semibold text-[#174EA6]">About COHDARP SafeSpace</p>
        <h1 className="font-display text-2xl sm:text-4xl font-semibold text-[#0B1F45] tracking-[-0.02em] max-w-3xl leading-[1.18]">
          A structured space to document online harm with clarity and dignity.
        </h1>
        <p className="text-sm sm:text-base text-[#667085] leading-relaxed max-w-2xl">
          COHDARP SafeSpace (Cyberbullying, Online Harassment and Digital Abuse Reporting Platform)
          bridges the gap between experiencing distressing online behaviour and organising clear,
          verifiable records for next steps.
        </p>
        <div className="pt-2 flex flex-wrap gap-3">
          <Button variant="primary" onClick={() => onNavigate('/report')}>
            <span>Report an Incident</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Button>
          <Button variant="secondary" onClick={() => onNavigate('/track')}>
            <span>Track a Report</span>
          </Button>
        </div>
      </header>

      {/* How It Works — Open Editorial Step Strip */}
      <section className="space-y-5">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-lg font-semibold text-[#0B1F45]">How It Works</h2>
          <span className="text-xs text-[#667085]">Four guided stages</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {HOW_IT_WORKS_STEPS.map((item) => (
            <div key={item.step} className="border-t-2 border-[#0B1F45]/15 pt-4 space-y-2">
              <span className="font-mono text-xs font-semibold text-[#174EA6] tabular-nums block">
                {item.step}
              </span>
              <h3 className="font-display text-sm font-semibold text-[#172033]">{item.title}</h3>
              <p className="text-xs sm:text-[13px] text-[#667085] leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Core Values — Clean Hairline Grid without Redundant Card Boxes */}
      <section className="space-y-5">
        <h2 className="font-display text-lg font-semibold text-[#0B1F45]">Core Platform Values</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6">
          {CORE_VALUES.map((val) => (
            <div key={val.name} className="border-t border-[#E5E9F0] pt-4 space-y-1.5">
              <h3 className="font-display text-sm font-semibold text-[#172033]">{val.name}</h3>
              <p className="text-xs sm:text-sm text-[#667085] leading-relaxed">{val.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Architecture & Honest Boundaries */}
      <section className="bg-[#0B1F45] text-white rounded-2xl p-7 sm:p-9 grid grid-cols-1 md:grid-cols-2 gap-8 shadow-[0_8px_24px_rgba(11,31,69,0.08)]">
        <div className="space-y-2.5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#F5B800]">
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>Responsible Data Architecture</span>
          </div>
          <h2 className="font-display text-lg font-semibold">
            Separated storage and controlled review
          </h2>
          <p className="text-sm text-white/80 leading-relaxed">
            This frontend is structured to connect via REST APIs to a Node.js and Express.js
            backend, with PostgreSQL storing structured case metadata and a separate private object
            storage service isolating uploaded evidence files.
          </p>
        </div>

        <div className="space-y-2.5 md:border-l md:border-white/10 md:pl-8">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#F5B800]">
            <Users className="w-4 h-4" aria-hidden="true" />
            <span>Important Scope Clarification</span>
          </div>
          <h2 className="font-display text-lg font-semibold">Honest boundaries for safety</h2>
          <p className="text-sm text-white/80 leading-relaxed">
            COHDARP SafeSpace does not claim absolute anonymity, guaranteed confidentiality across
            third-party networks, or direct law-enforcement dispatch. Always contact local emergency
            services if you face immediate physical risk.
          </p>
          <div className="pt-1.5">
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F5B800] hover:underline cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Authorised Admin Portal →</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
