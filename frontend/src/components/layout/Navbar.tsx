import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { AppRoute } from '../../types';
import { Button } from '../ui/Button';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
}

const NAV_LINKS: { label: string; route: AppRoute; sectionId?: string }[] = [
  { label: 'Home', route: 'home' },
  { label: 'About', route: 'about' },
  { label: 'How It Works', route: 'how-it-works', sectionId: 'how-it-works' },
  { label: 'Safety Resources', route: 'safety-resources' },
  { label: 'Contact', route: 'contact' },
];

export function Navbar({ currentRoute, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isDarkHero = currentRoute === 'home';

  const handleNav = (route: AppRoute, sectionId?: string) => {
    setMobileOpen(false);
    onNavigate(route, sectionId);
  };

  return (
    <header
      className={`sticky top-0 z-40 transition-colors duration-200 border-b ${
        isDarkHero
          ? 'bg-[#111D35]/90 backdrop-blur-md border-white/10 text-white'
          : 'bg-white/95 backdrop-blur-md border-[#D9DEE5] text-[#1A2A4A]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6 lg:gap-8">
        {/* Zone 1: Brand wordmark (single line, no subtitle/pill clutter) */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="inline-flex items-center gap-2.5 text-left font-display font-bold text-base sm:text-lg tracking-tight whitespace-nowrap shrink-0 cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2EC4B6]"
        >
          <img
            src="/assets/cohdarp-logo.png"
            alt=""
            className="w-9 h-9 rounded-lg object-cover shrink-0"
            aria-hidden="true"
          />
          <span>COHDARP SafeSpace</span>
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_LINKS.map((item) => {
            const isActive =
              currentRoute === item.route ||
              (item.route === 'how-it-works' && currentRoute === 'how-it-works');
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNav(item.route, item.sectionId)}
                className={`relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                  isDarkHero
                    ? isActive
                      ? 'text-[#2EC4B6]'
                      : 'text-white/80 hover:text-white'
                    : isActive
                    ? 'text-[#1A2A4A] font-semibold'
                    : 'text-[#667085] hover:text-[#1A2A4A]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[#2EC4B6]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Navigation actions */}
        <div className="hidden lg:flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('track')}
            className={`text-sm font-semibold px-3 py-2 rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
              isDarkHero
                ? 'text-white/90 hover:text-white hover:bg-white/10'
                : currentRoute === 'track'
                ? 'text-[#1A2A4A] bg-[#F7F8FA]'
                : 'text-[#1A2A4A] hover:bg-[#F7F8FA]'
            }`}
          >
            Track a Report
          </button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => handleNav('report')}
            aria-current={currentRoute === 'report' ? 'page' : undefined}
          >
            Report an Incident
          </Button>
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className={`lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg transition-colors cursor-pointer ${
            isDarkHero
              ? 'text-white hover:bg-white/10'
              : 'text-[#1A2A4A] hover:bg-[#F7F8FA]'
          }`}
        >
          {mobileOpen ? (
            <X className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Menu className="w-5 h-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Responsive mobile drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className={`lg:hidden border-t px-4 py-4 space-y-2 ${
            isDarkHero
              ? 'bg-[#111D35] border-white/10 text-white'
              : 'bg-white border-[#D9DEE5] text-[#1A2A4A]'
          }`}
        >
          <nav aria-label="Mobile navigation" className="flex flex-col space-y-1">
            {NAV_LINKS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNav(item.route, item.sectionId)}
                className={`w-full text-left px-3 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  isDarkHero
                    ? 'text-white/90 hover:bg-white/10'
                    : 'text-[#1A2A4A] hover:bg-[#F7F8FA]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div
            className={`pt-3 mt-2 border-t flex flex-col gap-2.5 ${
              isDarkHero ? 'border-white/10' : 'border-[#D9DEE5]'
            }`}
          >
            <Button
              variant={isDarkHero ? 'outline-light' : 'secondary'}
              size="md"
              className="w-full"
              onClick={() => handleNav('track')}
            >
              Track a Report
            </Button>
            <Button
              variant="primary"
              size="md"
              className="w-full"
              onClick={() => handleNav('report')}
            >
              Report an Incident
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
