import { useCallback, useEffect, useState } from 'react';
import { AdminDashboardLayout } from './components/layout/AdminDashboardLayout';
import { OfficerDashboardLayout } from './components/layout/OfficerDashboardLayout';
import { PublicLayout } from './components/layout/PublicLayout';
import { UserDashboardLayout } from './components/layout/UserDashboardLayout';
import { useCaseStore } from './hooks/useCaseStore';
import { AdminAuthGate } from './pages/admin/AdminAuthGate';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { OfficerAuthGate } from './pages/officer/OfficerAuthGate';
import { OfficerDashboardPage } from './pages/officer/OfficerDashboardPage';
import { AboutPage } from './pages/public/AboutPage';
import { ContactPage } from './pages/public/ContactPage';
import { EvidencePage } from './pages/public/EvidencePage';
import { HomeLandingPage } from './pages/public/HomeLandingPage';
import { LegalPage } from './pages/public/LegalPage';
import { ReportIncidentPage } from './pages/public/ReportIncidentPage';
import { SafetyResourcesPage } from './pages/public/SafetyResourcesPage';
import { TrackReportPage } from './pages/public/TrackReportPage';
import { UserCaseDetailPage } from './pages/user/UserCaseDetailPage';
import { UserCasesPage } from './pages/user/UserCasesPage';
import { UserDashboardPage } from './pages/user/UserDashboardPage';
import { UserProfilePage } from './pages/user/UserProfilePage';
import type { AppPath } from './types';

function normalizeHashPath(): AppPath {
  if (typeof window === 'undefined') return '/';
  const raw = window.location.hash.replace(/^#/, '').trim();
  if (!raw || raw === '/') return '/';

  const withLeadingSlash = raw.startsWith('/') ? raw : `/${raw}`;

  if (withLeadingSlash.startsWith('/dashboard/cases/')) {
    return withLeadingSlash as AppPath;
  }
  if (withLeadingSlash.startsWith('/admin/reports/')) {
    return withLeadingSlash as AppPath;
  }
  if (withLeadingSlash.startsWith('/officer/cases/')) {
    return withLeadingSlash as AppPath;
  }

  const staticPaths: AppPath[] = [
    '/',
    '/report',
    '/track',
    '/about',
    '/resources',
    '/contact',
    '/privacy',
    '/terms',
    '/dashboard',
    '/dashboard/cases',
    '/dashboard/evidence',
    '/dashboard/profile',
    '/officer',
    '/officer/dashboard',
    '/officer/cases',
    '/officer/new-assignments',
    '/officer/under-review',
    '/officer/awaiting-info',
    '/officer/resolved',
    '/officer/notifications',
    '/officer/profile',
    '/officer/help',
    '/admin',
    '/admin/reports',
    '/admin/evidence',
    '/admin/assignments',
    '/admin/activity',
    '/admin/analytics',
    '/admin/audit-logs',
    '/admin/settings',
  ];

  return staticPaths.includes(withLeadingSlash as AppPath)
    ? (withLeadingSlash as AppPath)
    : '/';
}

export default function App() {
  const [currentPath, setCurrentPath] = useState<AppPath>(normalizeHashPath);
  const [adminStatusHint, setAdminStatusHint] = useState<string>('All');
  const [officerSearchHint, setOfficerSearchHint] = useState<string>('');
  const [trackingPrefill, setTrackingPrefill] = useState<{
    reference: string;
    code: string;
  }>({ reference: '', code: '' });

  const {
    userCases,
    unlockedCaseIds,
    userProfile,
    setUserProfile,
    clearUserSessionCases,
    submitPrototypeReport,
    findPublicTrackedReport,
    addReporterFollowUp,
    sampleTrackHints,
    officerSession,
    authenticateOfficer,
    logoutOfficer,
    officerCases,
    findOfficerCaseById,
    updateOfficerCaseStatus,
    addOfficerCaseNote,
    officerNotifications,
    markOfficerNotificationRead,
    markAllOfficerNotificationsRead,
    adminSession,
    authenticateAdmin,
    logoutAdmin,
    adminCases,
    adminAuditLogs,
    updateCaseStatus,
    addAdminCaseNote,
    resetDemoData,
  } = useCaseStore();

  useEffect(() => {
    const onHashChange = () => {
      setCurrentPath(normalizeHashPath());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((nextPath: AppPath, statusHint?: string) => {
    if (typeof statusHint === 'string') {
      setAdminStatusHint(statusHint);
    } else if (nextPath === '/admin/reports') {
      setAdminStatusHint('All');
    }
    setCurrentPath(nextPath);
    window.location.hash = nextPath === '/' ? '#/' : `#${nextPath}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleTrackSubmitted = useCallback(
    (reference: string, verificationCode: string) => {
      setTrackingPrefill({ reference, code: verificationCode });
      navigate('/track');
    },
    [navigate]
  );

  // 1. PUBLIC HOMEPAGE (/) — Full-viewport blue-to-cyan gradient landing page
  if (currentPath === '/') {
    return <HomeLandingPage onNavigate={navigate} />;
  }

  // 2. CASE OFFICER DASHBOARD (/officer*) — Role-gated & strictly assignment-scoped
  if (currentPath === '/officer' || currentPath.startsWith('/officer/')) {
    if (!officerSession?.isAuthenticated || officerSession.role !== 'CASE_OFFICER') {
      return (
        <OfficerAuthGate
          onAuthenticate={(email, passcode) => {
            const res = authenticateOfficer(email, passcode);
            if (res.ok && currentPath === '/officer') {
              navigate('/officer/dashboard');
            }
            return res;
          }}
          onNavigatePublic={() => navigate('/')}
        />
      );
    }

    const newAssignmentsCount = officerCases.filter((c) => c.status === 'New Submission').length;
    const unreadNotificationsCount = officerNotifications.filter((n) => !n.read).length;

    return (
      <OfficerDashboardLayout
        currentPath={currentPath}
        onNavigate={navigate}
        officerSession={officerSession}
        onLogout={() => {
          logoutOfficer();
          setOfficerSearchHint('');
          navigate('/');
        }}
        newAssignmentsCount={newAssignmentsCount}
        unreadNotificationsCount={unreadNotificationsCount}
        globalSearchQuery={officerSearchHint}
        onGlobalSearchSubmit={(query) => {
          setOfficerSearchHint(query);
          navigate('/officer/cases');
        }}
      >
        <OfficerDashboardPage
          currentPath={currentPath}
          onNavigate={navigate}
          officerSession={officerSession}
          officerCases={officerCases}
          findOfficerCaseById={findOfficerCaseById}
          onUpdateStatus={updateOfficerCaseStatus}
          onAddInternalNote={addOfficerCaseNote}
          notifications={officerNotifications}
          onMarkNotificationRead={markOfficerNotificationRead}
          onMarkAllNotificationsRead={markAllOfficerNotificationsRead}
          searchHint={officerSearchHint}
        />
      </OfficerDashboardLayout>
    );
  }

  // 3. ADMIN DASHBOARD (/admin*) — Role-gated & strictly separated
  if (currentPath === '/admin' || currentPath.startsWith('/admin/')) {
    if (!adminSession?.isAuthenticated || adminSession.role !== 'ADMIN') {
      return (
        <AdminAuthGate
          onAuthenticate={authenticateAdmin}
          onNavigatePublic={() => navigate('/')}
        />
      );
    }

    const newCount = adminCases.filter((c) => c.status === 'New Submission').length;

    return (
      <AdminDashboardLayout
        currentPath={currentPath}
        statusFilterHint={adminStatusHint}
        onNavigate={navigate}
        adminSession={adminSession}
        onLogout={() => {
          logoutAdmin();
          navigate('/');
        }}
        newCount={newCount}
      >
        <AdminDashboardPage
          currentPath={currentPath}
          statusFilterHint={adminStatusHint}
          onNavigate={navigate}
          adminCases={adminCases}
          adminAuditLogs={adminAuditLogs}
          onUpdateCaseStatus={updateCaseStatus}
          onAddAdminCaseNote={addAdminCaseNote}
          onResetDemoData={resetDemoData}
        />
      </AdminDashboardLayout>
    );
  }

  // 4. USER DASHBOARD (/dashboard*) — Strictly scoped to ordinary reporter's own cases
  if (currentPath === '/dashboard' || currentPath.startsWith('/dashboard/')) {
    const userCaseId = currentPath.startsWith('/dashboard/cases/')
      ? currentPath.replace('/dashboard/cases/', '').trim()
      : null;
    const matchedUserCase = userCaseId
      ? userCases.find((c) => c.id === userCaseId) ?? null
      : null;

    return (
      <UserDashboardLayout
        currentPath={currentPath}
        onNavigate={navigate}
        userDisplayName={userProfile.displayName}
        userCasesCount={userCases.length}
      >
        {currentPath === '/dashboard' && (
          <UserDashboardPage
            userCases={userCases}
            userDisplayName={userProfile.displayName}
            onNavigate={navigate}
          />
        )}
        {currentPath === '/dashboard/cases' && (
          <UserCasesPage userCases={userCases} onNavigate={navigate} />
        )}
        {userCaseId && (
          <UserCaseDetailPage
            caseRecord={matchedUserCase}
            onAddFollowUp={addReporterFollowUp}
            onNavigate={navigate}
          />
        )}
        {currentPath === '/dashboard/evidence' && (
          <EvidencePage userCases={userCases} onNavigate={navigate} />
        )}
        {currentPath === '/dashboard/profile' && (
          <UserProfilePage
            profile={userProfile}
            onUpdateProfile={setUserProfile}
            unlockedCount={unlockedCaseIds.length}
            onClearSessionCases={clearUserSessionCases}
            onNavigate={navigate}
          />
        )}
      </UserDashboardLayout>
    );
  }

  // 4. PUBLIC WEBSITE PAGES (/report, /track, /about, /resources, /contact, /privacy, /terms)
  return (
    <PublicLayout currentPath={currentPath} onNavigate={navigate}>
      {currentPath === '/report' && (
        <ReportIncidentPage
          onSubmitReport={submitPrototypeReport}
          onNavigate={navigate}
          onTrackSubmitted={handleTrackSubmitted}
        />
      )}
      {currentPath === '/track' && (
        <TrackReportPage
          initialReference={trackingPrefill.reference}
          initialCode={trackingPrefill.code}
          onLookup={findPublicTrackedReport}
          onNavigate={navigate}
          sampleHints={sampleTrackHints}
        />
      )}
      {currentPath === '/about' && <AboutPage onNavigate={navigate} />}
      {currentPath === '/resources' && <SafetyResourcesPage onNavigate={navigate} />}
      {currentPath === '/contact' && <ContactPage onNavigate={navigate} />}
      {(currentPath === '/privacy' || currentPath === '/terms') && (
        <LegalPage
          mode={currentPath === '/privacy' ? 'privacy' : 'terms'}
          onNavigate={navigate}
        />
      )}
    </PublicLayout>
  );
}
