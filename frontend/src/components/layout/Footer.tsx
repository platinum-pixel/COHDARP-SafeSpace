import { Lock, Mail } from 'lucide-react';
import type { AppRoute } from '../../types';
import { API_CONFIG } from '../../lib/api';

interface FooterProps {
  onNavigate: (route: AppRoute, sectionId?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-[#1A2A4A] text-white border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          <div className="md:col-span-5 space-y-4">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-2.5 font-display font-bold text-lg tracking-tight text-white cursor-pointer"
            >
              <img
                src="/assets/cohdarp-logo.png"
                alt=""
                className="w-9 h-9 rounded-lg object-cover"
                aria-hidden="true"
              />
              <span>COHDARP SafeSpace</span>
            </button>
            <p className="text-sm text-white/75 leading-relaxed max-w-md">
              Cyberbullying, Online Harassment and Digital Abuse Reporting Platform. Built to help
              individuals document digital incidents, preserve evidence clearly, and access calm,
              practical safety guidance.
            </p>
            <div className="flex items-center gap-2 text-xs text-white/70 pt-1">
              <Mail className="w-4 h-4 text-[#2EC4B6] shrink-0" aria-hidden="true" />
              <span>support@cohdarp-safespace.example</span>
            </div>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="font-display text-sm font-semibold text-white">Platform</h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-[#2EC4B6] transition-colors cursor-pointer"
                >
                  About
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('how-it-works', 'how-it-works')}
                  className="hover:text-[#2EC4B6] transition-colors cursor-pointer"
                >
                  How It Works
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('safety-resources')}
                  className="hover:text-[#2EC4B6] transition-colors cursor-pointer"
                >
                  Safety Resources
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="hover:text-[#2EC4B6] transition-colors cursor-pointer"
                >
                  Contact
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="font-display text-sm font-semibold text-white">Reporting & Case Access</h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('report')}
                  className="hover:text-[#2EC4B6] transition-colors cursor-pointer"
                >
                  Report an Incident
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('track')}
                  className="hover:text-[#2EC4B6] transition-colors cursor-pointer"
                >
                  Track a Report
                </button>
              </li>
              {!API_CONFIG.IS_PRODUCTION && (
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('admin')}
                    className="inline-flex items-center gap-1.5 hover:text-[#2EC4B6] transition-colors cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5 text-[#2EC4B6]" aria-hidden="true" />
                    <span>Case Officer Dashboard</span>
                  </button>
                </li>
              )}
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="font-display text-sm font-semibold text-white">Governance</h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('privacy')}
                  className="hover:text-[#2EC4B6] transition-colors cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('terms')}
                  className="hover:text-[#2EC4B6] transition-colors cursor-pointer"
                >
                  Terms of Use
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-white/65">
          <p>
            © {new Date().getFullYear()} COHDARP SafeSpace.
            {!API_CONFIG.IS_PRODUCTION && ' Frontend prototype with fictional sample records for demonstration.'}
          </p>
          <p>
            Not an emergency service — contact local emergency services if you are in immediate
            physical danger.
          </p>
        </div>
      </div>
    </footer>
  );
}
