import { Menu, Shield, X } from 'lucide-react';
import React, { useState } from 'react';
import type { AppPath } from '../../types';
import { Button } from '../ui/Button';

interface PublicLayoutProps {
  currentPath: AppPath;
  onNavigate: (path: AppPath) => void;
  children: React.ReactNode;
}

const PUBLIC_NAV_LINKS: { label: string; path: AppPath }[] = [
  { label: 'Home', path: '/' },
  { label: 'About', path: '/about' },
  { label: 'Safety Resources', path: '/resources' },
  { label: 'Contact', path: '/contact' },
];

export function PublicLayout({ currentPath, onNavigate, children }: PublicLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const go = (path: AppPath) => {
    setMobileOpen(false);
    onNavigate(path);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] text-[#172033]">
      {/* Consistent Public Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E5E9F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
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
            aria-label="Public website navigation"
            className="hidden lg:flex items-center gap-7 text-sm font-medium"
          >
            {PUBLIC_NAV_LINKS.map((item) => {
              const active = currentPath === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => go(item.path)}
                  className={`relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active ? 'text-[#174EA6] font-semibold' : 'text-[#667085] hover:text-[#172033]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[#174EA6]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="hidden lg:flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => go('/dashboard')}
              className="text-xs font-medium text-[#667085] hover:text-[#174EA6] px-2.5 py-2 rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              My Dashboard
            </button>
            <Button variant="secondary" size="sm" onClick={() => go('/track')}>
              Track a Report
            </Button>
            <Button variant="blue" size="sm" onClick={() => go('/report')}>
              Report an Incident
            </Button>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#E5E9F0] text-[#172033] hover:bg-[#F5F7FA] cursor-pointer"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-[#E5E9F0] bg-white px-4 py-4 space-y-2 animate-dropdown-in">
            <nav aria-label="Mobile navigation" className="flex flex-col space-y-1">
              {PUBLIC_NAV_LINKS.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => go(item.path)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                    currentPath === item.path
                      ? 'bg-[#EEF4FD] text-[#174EA6]'
                      : 'text-[#172033] hover:bg-[#F5F7FA]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => go('/dashboard')}
                className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#172033] hover:bg-[#F5F7FA] cursor-pointer"
              >
                My Dashboard
              </button>
            </nav>

            <div className="pt-3 border-t border-[#E5E9F0] flex flex-col gap-2">
              <Button variant="secondary" size="md" className="w-full" onClick={() => go('/track')}>
                Track a Report
              </Button>
              <Button variant="blue" size="md" className="w-full" onClick={() => go('/report')}>
                Report an Incident
              </Button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <div
          key={currentPath}
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 animate-page-enter"
        >
          {children}
        </div>
      </main>

      {/* Consistent Public Footer */}
      <footer className="bg-white border-t border-[#E5E9F0] px-4 sm:px-6 lg:px-8 py-10 text-xs text-[#667085]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 pb-8 border-b border-[#E5E9F0]">
          <div className="sm:col-span-2 lg:col-span-4 space-y-2.5">
            <div className="inline-flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[#0B1F45] shrink-0">
                <Shield className="w-3.5 h-3.5 text-[#F5B800]" aria-hidden="true" />
              </span>
              <span className="font-display font-semibold text-sm text-[#0B1F45]">
                COHDARP SafeSpace
              </span>
            </div>
            <p className="leading-relaxed max-w-xs">
              Document online abuse, preserve digital evidence, and access practical safety
              guidance.
            </p>
            <p><a href="mailto:group1c9EH@gmail.com" className="hover:text-[#174EA6] transition-colors">group1c9EH@gmail.com</a></p>
          </div>

          <div className="lg:col-span-2 space-y-2">
            <h3 className="font-semibold text-[#172033]">Get Support</h3>
            <ul className="space-y-1.5">
              <li>
                <button type="button" onClick={() => go('/report')} className="hover:text-[#174EA6] cursor-pointer">
                  Report an Incident
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('/track')} className="hover:text-[#174EA6] cursor-pointer">
                  Track a Report
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('/resources')} className="hover:text-[#174EA6] cursor-pointer">
                  Safety Resources
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-2">
            <h3 className="font-semibold text-[#172033]">Learn</h3>
            <ul className="space-y-1.5">
              <li>
                <button type="button" onClick={() => go('/about')} className="hover:text-[#174EA6] cursor-pointer">
                  About Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('/about')} className="hover:text-[#174EA6] cursor-pointer">
                  How It Works
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('/resources')} className="hover:text-[#174EA6] cursor-pointer">
                  Digital Safety Guidance
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-2">
            <h3 className="font-semibold text-[#172033]">Portals</h3>
            <ul className="space-y-1.5">
              <li>
                <button type="button" onClick={() => go('/dashboard')} className="hover:text-[#174EA6] cursor-pointer">
                  User Dashboard
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('/officer/dashboard')} className="hover:text-[#174EA6] cursor-pointer">
                  Case Officer Portal
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('/admin')} className="hover:text-[#174EA6] cursor-pointer">
                  Admin Portal
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('/contact')} className="hover:text-[#174EA6] cursor-pointer">
                  Contact Us
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-2">
            <h3 className="font-semibold text-[#172033]">Legal</h3>
            <ul className="space-y-1.5">
              <li>
                <button type="button" onClick={() => go('/privacy')} className="hover:text-[#174EA6] cursor-pointer">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('/terms')} className="hover:text-[#174EA6] cursor-pointer">
                  Terms of Use
                </button>
              </li>
            </ul>
          </div>
        </div>

        <p className="pt-6 text-center">
          © {new Date().getFullYear()} COHDARP SafeSpace. All rights reserved.
        </p>
      </footer>
    </div>
  );
}
