import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileCheck,
  FolderLock,
  Layers,
  LifeBuoy,
  Lock,
  Search,
  Shield,
  ShieldAlert,
  UploadCloud,
} from 'lucide-react';
import { useState } from 'react';
import { EmergingDashboardPreview } from '../../components/hero/EmergingDashboardPreview';
import { ProtectiveHaloCanvas } from '../../components/hero/ProtectiveHaloCanvas';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { INCIDENT_CATEGORIES, SAFETY_RESOURCES } from '../../lib/mockData';
import type { AppRoute, SafetyResourceItem } from '../../types';

interface LandingPageProps {
  onNavigate: (route: AppRoute, sectionId?: string) => void;
}

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Document the incident',
    description:
      'Describe what happened at your own pace using structured, calm prompts covering the platform, approximate time, and nature of the abuse.',
  },
  {
    step: '02',
    title: 'Submit supporting evidence',
    description:
      'Attach screenshots, message captures, or PDF exports. Files are checked for supported formats and accompanied by an integrity digest.',
  },
  {
    step: '03',
    title: 'Receive a report reference',
    description:
      'Every completed submission receives a unique report reference and verification code so details stay gated behind two-factor lookup.',
  },
  {
    step: '04',
    title: 'Follow available updates',
    description:
      'Check case review milestones, view guidance notes, or provide requested clarification whenever you feel ready.',
  },
];

export function LandingPage({ onNavigate }: LandingPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>(INCIDENT_CATEGORIES[0]);
  const [activeResourceModal, setActiveResourceModal] = useState<SafetyResourceItem | null>(null);

  const scrollToHowItWorks = () => {
    const el = document.getElementById('how-it-works');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="bg-[#F7F8FA]">
      {/* 1. IMMERSIVE HERO SECTION (HorizonX Emberline-inspired vertical stage) */}
      <section className="relative bg-gradient-to-b from-[#111D35] via-[#1A2A4A] to-[#1A2A4A] text-white pt-14 sm:pt-20 pb-28 sm:pb-36 overflow-hidden">
        {/* Subtle atmospheric lighting backdrop */}
        <div
          aria-hidden="true"
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[420px] pointer-events-none opacity-40"
          style={{
            background:
              'radial-gradient(ellipse at 50% 20%, rgba(124, 111, 240, 0.28) 0%, rgba(46, 196, 182, 0.14) 45%, transparent 72%)',
          }}
        />

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="font-display text-sm font-semibold tracking-wide text-[#2EC4B6] mb-4">
            COHDARP SafeSpace
          </p>

          <h1
            className="font-display font-bold tracking-tight text-white mx-auto max-w-3xl leading-[1.12]"
            style={{
              fontSize: 'clamp(2.25rem, 4.4vw, 3.85rem)',
              textWrap: 'balance',
            }}
          >
            Your Voice Matters. Your Safety Comes First.
          </h1>

          <p className="mt-6 text-base sm:text-lg text-white/80 leading-relaxed max-w-2xl mx-auto">
            An accessible and secure platform to document online abuse, preserve digital evidence
            and find the guidance you need to take the next step.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Button
              variant="primary"
              size="lg"
              className="w-full sm:w-auto"
              onClick={() => onNavigate('report')}
            >
              <span>Report an Incident</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>

            <Button
              variant="outline-light"
              size="lg"
              className="w-full sm:w-auto"
              onClick={scrollToHowItWorks}
            >
              <span>Explore How It Works</span>
            </Button>
          </div>
        </div>

        {/* Abstract Digital-Safety Protective Halo */}
        <div className="relative z-10 mt-6 sm:mt-8">
          <ProtectiveHaloCanvas />
        </div>
      </section>

      {/* Emerging Dashboard Preview bridging the hero fold into Off-white */}
      <EmergingDashboardPreview onNavigate={onNavigate} />

      {/* 2. HOW IT WORKS SECTION */}
      <section id="how-it-works" className="py-20 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-[#158A7E]">How It Works</p>
          <h2
            className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1A2A4A] mt-2"
            style={{ textWrap: 'balance' }}
          >
            A calm, structured process designed around your pace.
          </h2>
          <p className="mt-3 text-base text-[#667085] leading-relaxed">
            Whether an incident happened once or is ongoing, you can record key details step by
            step without navigating overwhelming legal or technical forms.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {HOW_IT_WORKS_STEPS.map((item) => (
            <div
              key={item.step}
              className="bg-white rounded-xl border border-[#D9DEE5] p-6 flex flex-col justify-between transition-colors duration-150 hover:border-[#2EC4B6]"
            >
              <div>
                <span className="font-mono text-sm font-semibold text-[#158A7E] tabular-nums">
                  {item.step}.
                </span>
                <h3 className="font-display text-lg font-bold text-[#1A2A4A] mt-3">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm text-[#667085] leading-relaxed">
                  {item.description}
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#F7F8FA] text-xs font-medium text-[#667085]">
                Step {item.step} of 04
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. PLATFORM FEATURES / CAPABILITIES (Asymmetric Bento Architecture) */}
      <section className="py-20 bg-white border-y border-[#D9DEE5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#5B4EDB]">Platform Capabilities</p>
              <h2
                className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1A2A4A] mt-2"
                style={{ textWrap: 'balance' }}
              >
                Purpose-built tools for documenting digital abuse clearly.
              </h2>
            </div>
            <Button variant="secondary" onClick={() => onNavigate('report')}>
              <span>Open Reporting Flow</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Lead capability card spanning 2 columns */}
            <div className="lg:col-span-2 bg-[#F7F8FA] rounded-xl border border-[#D9DEE5] p-7 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-4">
                <div className="max-w-xl">
                  <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#E6F8F6] text-[#158A7E] mb-4">
                    <Shield className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#1A2A4A]">
                    Secure Incident Reporting & Structured Intake
                  </h3>
                  <p className="mt-2.5 text-sm sm:text-base text-[#667085] leading-relaxed">
                    Multi-step reporting breaks complex situations into manageable stages—collecting
                    only essential incident context while keeping optional personal fields clearly
                    marked.
                  </p>
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-[#D9DEE5] flex flex-wrap gap-6 text-sm text-[#1A2A4A]">
                <span className="inline-flex items-center gap-2 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-[#158A7E]" aria-hidden="true" />
                  5-Stage Guided Form
                </span>
                <span className="inline-flex items-center gap-2 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-[#158A7E]" aria-hidden="true" />
                  Review Before Submission
                </span>
                <span className="inline-flex items-center gap-2 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-[#158A7E]" aria-hidden="true" />
                  Immediate Reference Generation
                </span>
              </div>
            </div>

            {/* Digital evidence submission */}
            <div className="bg-white rounded-xl border border-[#D9DEE5] p-7">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#F0EEFE] text-[#5B4EDB] mb-4">
                <UploadCloud className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-bold text-[#1A2A4A]">
                Digital Evidence Submission
              </h3>
              <p className="mt-2 text-sm text-[#667085] leading-relaxed">
                Drag-and-drop uploads for PNG, JPG/JPEG, and PDF captures with clear file-size limits,
                progress feedback, and attachment removal before submitting.
              </p>
            </div>

            {/* Evidence integrity verification */}
            <div className="bg-white rounded-xl border border-[#D9DEE5] p-7">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#E6F8F6] text-[#158A7E] mb-4">
                <FileCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-bold text-[#1A2A4A]">
                Evidence Integrity Verification
              </h3>
              <p className="mt-2 text-sm text-[#667085] leading-relaxed">
                Each attached file generates a SHA-256 fingerprint preview on intake so reviewers can
                confirm that stored records match the original submission.
              </p>
            </div>

            {/* Interactive Incident Categorisation card */}
            <div className="lg:col-span-2 bg-white rounded-xl border border-[#D9DEE5] p-7">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#FFF4E8] text-[#C4660E] shrink-0">
                    <Layers className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#1A2A4A]">
                      Incident Categorisation
                    </h3>
                    <p className="text-xs text-[#667085]">
                      Select a category to preview reporting guidance
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 mt-3">
                {INCIDENT_CATEGORIES.map((category) => {
                  const active = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setSelectedCategory(category)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#1A2A4A] text-white border-[#1A2A4A]'
                          : 'bg-[#F7F8FA] text-[#1A2A4A] border-[#D9DEE5] hover:border-[#2EC4B6]'
                      }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 pt-4 border-t border-[#F7F8FA] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
                <p className="text-[#667085]">
                  Selected focus:{' '}
                  <strong className="font-semibold text-[#1A2A4A]">{selectedCategory}</strong> —
                  tagged automatically for case officer triage.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('report')}
                  className="text-xs font-semibold text-[#158A7E] hover:underline whitespace-nowrap shrink-0 cursor-pointer text-left"
                >
                  Report under this category →
                </button>
              </div>
            </div>

            {/* Case management */}
            <div className="bg-white rounded-xl border border-[#D9DEE5] p-7">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#F7F8FA] text-[#1A2A4A] mb-4">
                <FolderLock className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-bold text-[#1A2A4A]">
                Structured Case Management
              </h3>
              <p className="mt-2 text-sm text-[#667085] leading-relaxed">
                Dedicated administrative workspace for authorised reviewers to triage submissions,
                inspect evidence, record internal notes, and update statuses.
              </p>
            </div>

            {/* Report tracking */}
            <div className="bg-white rounded-xl border border-[#D9DEE5] p-7">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#E6F8F6] text-[#158A7E] mb-4">
                <Search className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-bold text-[#1A2A4A]">
                Protected Report Tracking
              </h3>
              <p className="mt-2 text-sm text-[#667085] leading-relaxed">
                Follow case progress using both your report reference and verification code—never
                exposing case records from a reference number alone.
              </p>
            </div>

            {/* Online safety guidance */}
            <div className="bg-white rounded-xl border border-[#D9DEE5] p-7">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#F0EEFE] text-[#5B4EDB] mb-4">
                <BookOpen className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-bold text-[#1A2A4A]">
                Online Safety Guidance
              </h3>
              <p className="mt-2 text-sm text-[#667085] leading-relaxed">
                Practical checklists on evidence preservation, platform takedowns, privacy
                hardening, and crisis support pathways.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. PRIVACY AND TRUST SECTION */}
      <section className="py-20 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#1A2A4A] text-white rounded-2xl p-8 sm:p-12 lg:p-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#2EC4B6]">
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>Privacy & Responsible Handling</span>
            </div>
            <h2
              className="font-display text-3xl font-bold tracking-tight text-white"
              style={{ textWrap: 'balance' }}
            >
              Clear expectations about how sensitive information is handled.
            </h2>
            <p className="text-sm sm:text-base text-white/75 leading-relaxed">
              Trust depends on honesty. We are transparent about what COHDARP SafeSpace is designed
              to do—and where external emergency or specialist services are required.
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="p-5 rounded-xl bg-white/5 border border-white/10">
              <h3 className="font-display text-base font-bold text-white">
                Controlled Evidence Access
              </h3>
              <p className="mt-2 text-sm text-white/75 leading-relaxed">
                In production deployments, uploaded files are designed for isolated private object
                storage, accessible only to authorised case reviewers with logged access history.
              </p>
            </div>

            <div className="p-5 rounded-xl bg-white/5 border border-white/10">
              <h3 className="font-display text-base font-bold text-white">
                Data Minimisation by Default
              </h3>
              <p className="mt-2 text-sm text-white/75 leading-relaxed">
                You choose whether to include your name or contact details. Optional fields are
                clearly separated from core incident documentation.
              </p>
            </div>

            <div className="p-5 rounded-xl bg-white/5 border border-white/10">
              <h3 className="font-display text-base font-bold text-white">
                Two-Part Case Lookup
              </h3>
              <p className="mt-2 text-sm text-white/75 leading-relaxed">
                Report tracking requires both your unique reference number and a separate
                verification code so casual guessing cannot reveal report details.
              </p>
            </div>

            <div className="p-5 rounded-xl bg-white/5 border border-white/10">
              <h3 className="font-display text-base font-bold text-white">
                Honest Scope & Boundaries
              </h3>
              <p className="mt-2 text-sm text-white/75 leading-relaxed">
                COHDARP SafeSpace supports documentation and guidance. It does not guarantee
                absolute anonymity or act as a law-enforcement or emergency response agency.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. SAFETY RESOURCES SECTION */}
      <section className="pb-20 sm:pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#158A7E]">Safety Resources</p>
            <h2
              className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1A2A4A] mt-2"
              style={{ textWrap: 'balance' }}
            >
              Practical guidance before, during, and after reporting.
            </h2>
          </div>
          <Button variant="secondary" onClick={() => onNavigate('safety-resources')}>
            <span>View All Resources</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {SAFETY_RESOURCES.map((item) => {
            const isEmergency = item.topic === 'Emergency and support resources';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveResourceModal(item)}
                className="group text-left bg-white rounded-xl border border-[#D9DEE5] p-6 flex flex-col justify-between transition-all duration-150 hover:border-[#2EC4B6] hover:shadow-sm cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#667085]">
                    <span>{item.topic}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.readTime}</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#1A2A4A] mt-3 group-hover:text-[#158A7E] transition-colors">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#667085] leading-relaxed">{item.summary}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-[#F7F8FA] flex items-center justify-between text-xs font-semibold text-[#1A2A4A]">
                  <span className="inline-flex items-center gap-1.5">
                    {isEmergency ? (
                      <LifeBuoy className="w-4 h-4 text-[#C4660E]" aria-hidden="true" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 text-[#158A7E]" aria-hidden="true" />
                    )}
                    <span>Read guidance</span>
                  </span>
                  <ArrowRight
                    className="w-3.5 h-3.5 text-[#667085] group-hover:translate-x-0.5 transition-transform"
                    aria-hidden="true"
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 6. FINAL CALL-TO-ACTION SECTION */}
      <section className="py-20 bg-white border-t border-[#D9DEE5]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2
            className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1A2A4A]"
            style={{ textWrap: 'balance' }}
          >
            You Don&apos;t Have to Navigate Online Abuse Alone.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[#667085] max-w-2xl mx-auto leading-relaxed">
            Take the first step towards documenting what happened and understanding your reporting
            options.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Button
              variant="primary"
              size="lg"
              className="w-full sm:w-auto"
              onClick={() => onNavigate('report')}
            >
              <span>Start Your Report</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
            <Button
              variant="secondary"
              size="lg"
              className="w-full sm:w-auto"
              onClick={() => onNavigate('safety-resources')}
            >
              <span>Browse Safety Guidance</span>
            </Button>
          </div>
        </div>
      </section>

      {/* Resource Quick-Read Modal */}
      <Modal
        isOpen={Boolean(activeResourceModal)}
        onClose={() => setActiveResourceModal(null)}
        title={activeResourceModal?.title ?? ''}
        description={
          activeResourceModal
            ? `${activeResourceModal.topic} · ${activeResourceModal.readTime}`
            : undefined
        }
      >
        {activeResourceModal && (
          <div className="space-y-5">
            <p className="text-sm text-[#667085] leading-relaxed">
              {activeResourceModal.summary}
            </p>

            <div>
              <h4 className="font-display text-sm font-bold text-[#1A2A4A] mb-2.5">
                Recommended Steps
              </h4>
              <ul className="space-y-2.5">
                {activeResourceModal.keyActions.map((action, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-[#1A2A4A]">
                    <CheckCircle2
                      className="w-4 h-4 text-[#158A7E] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="leading-relaxed">{action}</span>
                  </li>
                ))}
              </ul>
            </div>

            {activeResourceModal.checklist && (
              <div className="p-4 rounded-xl bg-[#F7F8FA] border border-[#D9DEE5]">
                <h4 className="font-display text-xs font-bold text-[#1A2A4A] mb-2">
                  Quick Checklist
                </h4>
                <ul className="space-y-1.5 text-xs text-[#667085]">
                  {activeResourceModal.checklist.map((item, idx) => (
                    <li key={idx}>• {item}</li>
                  ))}
                </ul>
              </div>
            )}

            {activeResourceModal.externalNote && (
              <div className="p-4 rounded-xl bg-[#FFF4E8] border border-[#FF9F45]/50 text-xs text-[#1A2A4A] leading-relaxed">
                {activeResourceModal.externalNote}
              </div>
            )}

            <div className="pt-2 flex flex-wrap justify-end gap-2.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setActiveResourceModal(null);
                  onNavigate('safety-resources');
                }}
              >
                Open Full Resource Centre
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setActiveResourceModal(null);
                  onNavigate('report');
                }}
              >
                Start a Report
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
