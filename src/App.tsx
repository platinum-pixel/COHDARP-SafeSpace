import { useCallback, useEffect, useState } from 'react';
import { Footer } from './components/layout/Footer';
import { Navbar } from './components/layout/Navbar';
import { useCaseStore } from './hooks/useCaseStore';
import { API_CONFIG } from './lib/api';
import { AdminDashboardPage } from './screens/admin/AdminDashboardPage';
import { AboutPage } from './screens/public/AboutPage';
import { ContactPage } from './screens/public/ContactPage';
import { LandingPage } from './screens/public/LandingPage';
import { LegalPage } from './screens/public/LegalPage';
import { ReportIncidentPage } from './screens/public/ReportIncidentPage';
import { SafetyResourcesPage } from './screens/public/SafetyResourcesPage';
import { TrackReportPage } from './screens/public/TrackReportPage';
import type { AppRoute } from './types';

function parseHashRoute(): AppRoute {
  if (typeof window === 'undefined') return 'home';
  const raw = window.location.hash.replace(/^#\/?/, '').trim() as AppRoute;
  if (raw === 'admin' && API_CONFIG.IS_PRODUCTION) return 'home';
  const valid: AppRoute[] = [
    'home',
    'about',
    'how-it-works',
    'safety-resources',
    'contact',
    'report',
    'track',
    'admin',
    'privacy',
    'terms',
  ];
  return valid.includes(raw) ? raw : 'home';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(parseHashRoute);
  const [trackingPrefill, setTrackingPrefill] = useState<{
    reference: string;
    code: string;
  }>({ reference: '', code: '' });

  const {
    cases,
    auditLogs,
    submitReport,
    findCaseByReferenceAndCode,
    addReporterFollowUp,
    updateCaseStatus,
    addCaseNote,
    resetDemoData,
  } = useCaseStore();

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute, sectionId?: string) => {
    if (nextRoute === 'admin' && API_CONFIG.IS_PRODUCTION) {
      setRoute('home');
      window.location.hash = '#/';
      return;
    }

    if (nextRoute === 'how-it-works') {
      setRoute('home');
      window.location.hash = '#/how-it-works';
      window.setTimeout(() => {
        const target = document.getElementById(sectionId || 'how-it-works');
        if (target) {
          target.scrollIntoView({ behavior: 'smooth' });
        }
      }, 60);
      return;
    }

    setRoute(nextRoute);
    window.location.hash = nextRoute === 'home' ? '#/' : `#/${nextRoute}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleTrackSubmitted = useCallback(
    (reference: string, verificationCode: string) => {
      setTrackingPrefill({ reference, code: verificationCode });
      navigate('track');
    },
    [navigate]
  );

  // Admin dashboard uses its own full-viewport sidebar layout
  if (route === 'admin') {
    return (
      <AdminDashboardPage
        cases={cases}
        auditLogs={auditLogs}
        onUpdateCaseStatus={updateCaseStatus}
        onAddCaseNote={addCaseNote}
        onResetDemoData={resetDemoData}
        onNavigate={navigate}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#1A2A4A]">
      <Navbar currentRoute={route} onNavigate={navigate} />

      <main className="flex-1">
        {(route === 'home' || route === 'how-it-works') && (
          <LandingPage onNavigate={navigate} />
        )}
        {route === 'about' && <AboutPage onNavigate={navigate} />}
        {route === 'safety-resources' && <SafetyResourcesPage onNavigate={navigate} />}
        {route === 'contact' && <ContactPage onNavigate={navigate} />}
        {route === 'report' && (
          <ReportIncidentPage
            onSubmitReport={submitReport}
            onNavigate={navigate}
            onTrackSubmitted={handleTrackSubmitted}
          />
        )}
        {route === 'track' && (
          <TrackReportPage
            initialReference={trackingPrefill.reference}
            initialCode={trackingPrefill.code}
            onLookup={findCaseByReferenceAndCode}
            onAddFollowUp={addReporterFollowUp}
            onNavigate={navigate}
            sampleCases={cases}
          />
        )}
        {(route === 'privacy' || route === 'terms') && (
          <LegalPage mode={route} onNavigate={navigate} />
        )}
      </main>

      <Footer onNavigate={navigate} />
    </div>
  );
}
