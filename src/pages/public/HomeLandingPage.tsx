import { ArrowRight, Mail, Menu, Shield, X } from 'lucide-react';
import { useState } from 'react';
import type { AppPath } from '../../types';

interface HomeLandingPageProps {
  onNavigate: (path: AppPath) => void;
}

export function HomeLandingPage({ onNavigate }: HomeLandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const go = (path: AppPath) => {
    setMobileMenuOpen(false);
    onNavigate(path);
  };

  return (
    <div
      className="min-h-screen w-full flex flex-col justify-between text-[#172033]"
      style={{
        background:
          'linear-gradient(155deg, #DCE7FF 0%, #ECF3FF 42%, #E2F6FB 76%, #D6F2FA 100%)',
      }}
    >
      {/* Clean Minimalist Public Header across the Full Viewport */}
      <header className="w-full">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 sm:h-20 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => go('/')}
            className="inline-flex items-center gap-2.5 font-display font-semibold text-base tracking-tight text-[#0B1F45] whitespace-nowrap shrink-0 cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-[#174EA6]"
          >
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#0B1F45] shrink-0">
              <Shield className="w-3.5 h-3.5 text-[#F5B800]" strokeWidth={2.2} aria-hidden="true" />
            </span>
            <span>COHDARP SafeSpace</span>
          </button>

          <nav
            aria-label="Homepage navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#0B1F45]/80"
          >
            <button
              type="button"
              onClick={() => go('/about')}
              className="hover:text-[#174EA6] transition-colors cursor-pointer whitespace-nowrap"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => go('/resources')}
              className="hover:text-[#174EA6] transition-colors cursor-pointer whitespace-nowrap"
            >
              Safety Resources
            </button>
            <button
              type="button"
              onClick={() => go('/contact')}
              className="hover:text-[#174EA6] transition-colors cursor-pointer whitespace-nowrap"
            >
              Contact
            </button>
          </nav>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => go('/dashboard')}
              className="px-3.5 py-2 rounded-lg bg-white/80 hover:bg-white border border-[#E5E9F0] text-xs font-medium text-[#0B1F45] transition-all duration-[180ms] hover:-translate-y-[1px] cursor-pointer whitespace-nowrap shrink-0"
            >
              My Dashboard
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg bg-white/80 border border-[#E5E9F0] text-[#0B1F45] cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden mx-4 mb-4 p-4 rounded-2xl bg-white border border-[#E5E9F0] shadow-lg space-y-2 animate-dropdown-in">
            <button
              type="button"
              onClick={() => go('/about')}
              className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-[#172033] hover:bg-[#F5F7FA]"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => go('/resources')}
              className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-[#172033] hover:bg-[#F5F7FA]"
            >
              Safety Resources
            </button>
            <button
              type="button"
              onClick={() => go('/contact')}
              className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-[#172033] hover:bg-[#F5F7FA]"
            >
              Contact
            </button>
            <button
              type="button"
              onClick={() => go('/dashboard')}
              className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-[#174EA6] hover:bg-[#EEF4FD]"
            >
              My Dashboard
            </button>
          </div>
        )}
      </header>

      {/* Centred Hero Section (Full Viewport Gradient Backdrop) */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-8 py-14 sm:py-20 lg:py-28">
        <div className="max-w-3xl mx-auto text-center">
          <h1
            className="animate-hero-title font-display font-semibold tracking-[-0.025em] text-[#0B1F45] mx-auto max-w-2xl leading-[1.12]"
            style={{
              fontSize: 'clamp(2.15rem, 4.4vw, 3.5rem)',
              textWrap: 'balance',
            }}
          >
            Your Voice Matters. Your Safety Comes First.
          </h1>

          <p className="animate-hero-subtitle mt-5 text-sm sm:text-base text-[#4B5565] leading-relaxed max-w-xl mx-auto">
            An accessible and secure platform to report online abuse, document incidents, preserve
            digital evidence and find the guidance you need to take the next step.
          </p>

          <div className="animate-hero-actions mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => go('/report')}
              className="group w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#174EA6] hover:bg-[#13428E] text-white text-sm font-medium transition-all duration-[180ms] ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.985] shadow-[0_2px_10px_rgba(23,78,166,0.22)] hover:shadow-[0_6px_18px_rgba(23,78,166,0.28)] cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B1F45]"
            >
              <span>Report an Incident</span>
              <ArrowRight
                className="w-4 h-4 text-[#F5B800] transition-transform duration-[180ms] group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => go('/track')}
              className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-white hover:bg-[#F5F7FA] text-[#0B1F45] border border-[#E5E9F0] hover:border-[#CFD7E3] text-sm font-medium transition-all duration-[180ms] ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.985] shadow-[0_1px_4px_rgba(11,31,69,0.06)] cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#174EA6]"
            >
              Track a Report
            </button>
          </div>
        </div>
      </main>

      {/* Large White Rounded Inset Footer Panel */}
      <div className="w-full px-4 sm:px-8 pb-6 sm:pb-8">
        <footer className="max-w-7xl mx-auto bg-white/95 rounded-[22px] sm:rounded-[26px] px-6 py-9 sm:px-10 sm:py-11 lg:px-12 lg:py-12 border border-white shadow-[0_4px_24px_rgba(11,31,69,0.04)]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-6">
            {/* Column 1 – Branding and contact */}
            <div className="sm:col-span-2 lg:col-span-4 space-y-3.5 pr-0 lg:pr-6">
              <div className="inline-flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#0B1F45] shrink-0">
                  <Shield
                    className="w-3.5 h-3.5 text-[#F5B800]"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                </span>
                <span className="font-display font-semibold text-base tracking-tight text-[#0B1F45]">
                  COHDARP SafeSpace
                </span>
              </div>

              <p className="text-xs text-[#667085] leading-relaxed max-w-xs">
                An accessible platform to document cyberbullying and online abuse, preserve digital
                evidence, and follow available reporting updates.
              </p>

              <div className="pt-1 text-xs text-[#667085]">
                <div className="inline-flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-[#174EA6] shrink-0" aria-hidden="true" />
                  <a href="mailto:group1c9EH@gmail.com" className="hover:text-[#174EA6] transition-colors">group1c9EH@gmail.com</a>
                </div>
              </div>
            </div>

            {/* Column 2 – Get Support */}
            <div className="lg:col-span-2 space-y-3">
              <h2 className="text-xs font-semibold text-[#172033]">Get Support</h2>
              <ul className="space-y-2.5 text-xs text-[#667085]">
                <li>
                  <button
                    type="button"
                    onClick={() => go('/report')}
                    className="hover:text-[#174EA6] transition-colors cursor-pointer text-left"
                  >
                    Report an Incident
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => go('/track')}
                    className="hover:text-[#174EA6] transition-colors cursor-pointer text-left"
                  >
                    Track a Report
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => go('/resources')}
                    className="hover:text-[#174EA6] transition-colors cursor-pointer text-left"
                  >
                    Safety Resources
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 3 – Learn */}
            <div className="lg:col-span-2 space-y-3">
              <h2 className="text-xs font-semibold text-[#172033]">Learn</h2>
              <ul className="space-y-2.5 text-xs text-[#667085]">
                <li>
                  <button
                    type="button"
                    onClick={() => go('/about')}
                    className="hover:text-[#174EA6] transition-colors cursor-pointer text-left"
                  >
                    About Us
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => go('/about')}
                    className="hover:text-[#174EA6] transition-colors cursor-pointer text-left"
                  >
                    How It Works
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => go('/resources')}
                    className="hover:text-[#174EA6] transition-colors cursor-pointer text-left"
                  >
                    Digital Safety Guidance
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 4 – Support */}
            <div className="lg:col-span-2 space-y-3">
              <h2 className="text-xs font-semibold text-[#172033]">Support</h2>
              <ul className="space-y-2.5 text-xs text-[#667085]">
                <li>
                  <button
                    type="button"
                    onClick={() => go('/contact')}
                    className="hover:text-[#174EA6] transition-colors cursor-pointer text-left"
                  >
                    Contact Us
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => go('/contact')}
                    className="hover:text-[#174EA6] transition-colors cursor-pointer text-left"
                  >
                    Help and Support
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => go('/dashboard')}
                    className="hover:text-[#174EA6] transition-colors cursor-pointer text-left"
                  >
                    User Dashboard
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 5 – Legal */}
            <div className="lg:col-span-2 space-y-3">
              <h2 className="text-xs font-semibold text-[#172033]">Legal</h2>
              <ul className="space-y-2.5 text-xs text-[#667085]">
                <li>
                  <button
                    type="button"
                    onClick={() => go('/privacy')}
                    className="hover:text-[#174EA6] transition-colors cursor-pointer text-left"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => go('/terms')}
                    className="hover:text-[#174EA6] transition-colors cursor-pointer text-left"
                  >
                    Terms of Use
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => go('/officer/dashboard')}
                    className="hover:text-[#174EA6] transition-colors cursor-pointer text-left"
                  >
                    Case Officer Portal
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => go('/admin')}
                    className="hover:text-[#174EA6] transition-colors cursor-pointer text-left"
                  >
                    Admin Portal
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-9 pt-6 border-t border-[#E5E9F0] text-center">
            <p className="text-xs text-[#667085]">
              © {new Date().getFullYear()} COHDARP SafeSpace. All rights reserved.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
