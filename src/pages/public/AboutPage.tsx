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
    detail: 'Record the category, platform, timeframe, and a clear description of what happened.',
  },
  {
    step: '02',
    title: 'Submit supporting evidence',
    detail: 'Attach supporting PNG, JPG, or PDF files. The backend calculates a SHA-256 checksum for uploaded evidence.',
  },
  {
    step: '03',
    title: 'Receive a report reference',
    detail: 'Receive a unique report reference and a separate verification code for secure report tracking.',
  },
  {
    step: '04',
    title: 'Follow reporting updates',
    detail: 'Check your report status, review relevant guidance, or provide additional information when requested.',
  },
];

const CORE_VALUES = [
  {
    name: 'Safety',
    detail: 'Calm, supportive reporting workflows designed to help users document difficult experiences.',
  },
  {
    name: 'Trust',
    detail: 'Clear information about evidence handling, platform capabilities, and the limits of the service.',
  },
  {
    name: 'Privacy',
    detail: 'Optional reporter identity details, reference-based tracking, and separate verification credentials.',
  },
  {
    name: 'Accessibility',
    detail: 'Readable contrast, visible keyboard-focus indicators, and support for reduced-motion preferences.',
  },
  {
    name: 'Simplicity',
    detail: 'A guided reporting process that helps users move from incident details to report submission.',
  },
  {
    name: 'Credibility',
    detail: 'Organised incident records that users can refer to when seeking further help or using platform reporting channels.',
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
          helps people document distressing online experiences and organise incident records for
          review and possible next steps.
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

      {/* How It Works */}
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

      {/* Core Values */}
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

      {/* Architecture and Honest Boundaries */}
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
            The frontend communicates with a REST API backed by Node.js and Express. Structured
            report information is stored in PostgreSQL, while uploaded evidence is handled through
            separate S3-compatible object storage. Service availability depends on the deployment
            configuration.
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
            third-party networks, or direct law-enforcement dispatch. It is not an emergency-response
            service. Contact local emergency services if you face immediate physical danger.
          </p>
          <div className="pt-1.5">
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F5B800] hover:underline cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Authorised Admin Portal</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
