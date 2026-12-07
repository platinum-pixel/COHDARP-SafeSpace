import { useCallback, useEffect, useMemo, useState } from 'react';
import { authClient } from '../lib/auth';
import { backendApi } from '../lib/backend-api';
import type {
  AdminSession,
  AuditLogEntry,
  CaseReport,
  CaseStatus,
  OfficerAccount,
  OfficerNotification,
  OfficerSession,
  PublicTrackedReport,
  ReportFormData,
  UserSession,
  UserSessionProfile,
} from '../types';

type AuthResult = { ok: boolean; error?: string; requiresOtp?: boolean };

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function isAdminSession(staff: Awaited<ReturnType<typeof backendApi.staffMe>>): AdminSession {
  return {
    isAuthenticated: true,
    officerName: staff.fullName,
    officerEmail: staff.email,
    role: 'ADMIN',
    authenticatedAt: new Date().toISOString(),
  };
}

function isOfficerSession(staff: Awaited<ReturnType<typeof backendApi.staffMe>>): OfficerSession {
  return {
    isAuthenticated: true,
    officerId: staff.id,
    fullName: staff.fullName,
    displayLabel: staff.fullName,
    email: staff.email,
    department: staff.department ?? 'Case Operations',
    role: 'CASE_OFFICER',
    authenticatedAt: new Date().toISOString(),
  };
}

export function useCaseStore() {
  const [userCases, setUserCases] = useState<CaseReport[]>([]);
  const [userProfile, setUserProfile] = useState<UserSessionProfile>({
    displayName: 'Reporter Session',
    sessionType: 'Anonymous / Reference Session',
    preferredLanguage: 'English',
  });
  const [adminSession, setAdminSession] = useState<AdminSession | null>(null);
  const [officerSession, setOfficerSession] = useState<OfficerSession | null>(null);
  const [userSession, setUserSession] = useState<UserSession | null>(null);
  const [adminCases, setAdminCases] = useState<CaseReport[]>([]);
  const [adminAuditLogs, setAdminAuditLogs] = useState<AuditLogEntry[]>([]);
  const [officerCases, setOfficerCases] = useState<CaseReport[]>([]);
  const [officerAccounts, setOfficerAccounts] = useState<OfficerAccount[]>([]);
  const [officerNotifications, setOfficerNotifications] = useState<OfficerNotification[]>([]);
  const [authLoading, setAuthLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState('');

  const unlockedCaseIds = useMemo(() => userCases.map((item) => item.id), [userCases]);

  const refreshStaffData = useCallback(async (role: 'ADMIN' | 'CASE_OFFICER') => {
    setDashboardError('');
    try {
      const reports = await backendApi.staffCases();
      if (role === 'ADMIN') {
        const [auditLogs, officers] = await Promise.all([
          backendApi.auditLog(),
          backendApi.officers(),
        ]);
        setAdminCases(reports);
        setAdminAuditLogs(auditLogs);
        setOfficerAccounts(officers);
      } else {
        const notifications = await backendApi.notifications();
        setOfficerCases(reports);
        setOfficerNotifications(notifications);
      }
    } catch (error) {
      setDashboardError(errorMessage(error, 'Unable to load the staff dashboard.'));
      throw error;
    }
  }, []);

  const applyStaffSession = useCallback(
    async (staff: Awaited<ReturnType<typeof backendApi.staffMe>>) => {
      if (staff.role === 'ADMIN') {
        setOfficerSession(null);
        setAdminSession(isAdminSession(staff));
      } else {
        setAdminSession(null);
        setOfficerSession(isOfficerSession(staff));
      }
      await refreshStaffData(staff.role);
    },
    [refreshStaffData]
  );

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const result = await authClient.getSession({ query: {} });
        if (result.error || !result.data?.session) return;

        const sessionUser = result.data.user;
        try {
          const staff = await backendApi.staffMe();
          if (active) await applyStaffSession(staff);
        } catch {
          // A verified session that is not a staff account → ordinary reporter session.
          if (active) {
            setUserSession({
              isAuthenticated: true,
              email: sessionUser.email,
              name:
                typeof sessionUser.name === 'string' && sessionUser.name
                  ? sessionUser.name
                  : sessionUser.email,
              authenticatedAt: new Date().toISOString(),
            });
            setUserProfile((prev) => ({
              ...prev,
              displayName:
                typeof sessionUser.name === 'string' && sessionUser.name
                  ? sessionUser.name
                  : sessionUser.email,
              sessionType: 'Standard Reporter Session',
            }));
          }
        }
      } catch (error) {
        if (active) {
          setDashboardError(errorMessage(error, 'Unable to restore the session.'));
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [applyStaffSession]);

  const beginSignIn = useCallback(
    async (email: string, password: string) => {
      const result = await authClient.signIn.email({ email: email.trim(), password });
      if (result.error) {
        return { ok: false, error: result.error.message || 'Unable to sign in.' };
      }

      if (!result.data || !('twoFactorRedirect' in result.data) || !result.data.twoFactorRedirect) {
        await authClient.signOut({});
        return {
          ok: false,
          error: 'Second-factor verification was not required. Sign-in was blocked.',
        };
      }

      const challenge = await authClient.twoFactor.sendOtp({ trustDevice: false });
      if (challenge.error) {
        return {
          ok: false,
          error: challenge.error.message || 'Unable to send the sign-in code.',
        };
      }
      return { ok: true, requiresOtp: true };
    },
    []
  );

  const authenticateAdmin = useCallback(
    (email: string, password: string): Promise<AuthResult> =>
      beginSignIn(email, password),
    [beginSignIn]
  );

  const authenticateOfficer = useCallback(
    (email: string, password: string): Promise<AuthResult> =>
      beginSignIn(email, password),
    [beginSignIn]
  );

  const registerStaff = useCallback(
    async (email: string, name: string, password: string): Promise<AuthResult> => {
      const result = await authClient.signUp.email({
        email: email.trim(),
        name: name.trim(),
        password,
      });
      if (result.error) {
        return { ok: false, error: result.error.message || 'Unable to create the account.' };
      }
      return { ok: true };
    },
    []
  );

  const verifyStaffEmail = useCallback(
    async (email: string, otp: string): Promise<AuthResult> => {
      const verification = await authClient.emailOtp.verifyEmail({
        email: email.trim(),
        otp: otp.trim(),
      });
      if (verification.error) {
        return {
          ok: false,
          error: verification.error.message || 'The verification code was not accepted.',
        };
      }
      return { ok: true };
    },
    []
  );

  const resendVerificationEmail = useCallback(
    async (email: string): Promise<AuthResult> => {
      const result = await authClient.emailOtp.sendVerificationOtp({
        email: email.trim(),
        type: 'email-verification',
      });
      if (result.error) {
        return {
          ok: false,
          error:
            result.error.message ||
            'The email service is temporarily unavailable. Please try again shortly.',
        };
      }
      return { ok: true };
    },
    []
  );

  const verifyStaffSignIn = useCallback(
    async (otp: string, expectedRole: 'ADMIN' | 'CASE_OFFICER'): Promise<AuthResult> => {
      const verification = await authClient.twoFactor.verifyOtp({
        code: otp.trim(),
        trustDevice: false,
      });
      if (verification.error) {
        return {
          ok: false,
          error: verification.error.message || 'The sign-in code was not accepted.',
        };
      }

      try {
        let staff;
        try {
          staff = await backendApi.staffMe();
        } catch (error) {
          if (expectedRole !== 'ADMIN') throw error;
          await backendApi.bootstrapAdministrator();
          staff = await backendApi.staffMe();
        }

        if (staff.role !== expectedRole) {
          await authClient.signOut({});
          return {
            ok: false,
            error:
              expectedRole === 'ADMIN'
                ? 'This verified account is not an administrator.'
                : 'This verified account is not an authorised case officer.',
          };
        }

        await applyStaffSession(staff);
        return { ok: true };
      } catch (error) {
        await authClient.signOut({});
        return { ok: false, error: errorMessage(error, 'Unable to verify staff access.') };
      }
    },
    [applyStaffSession]
  );

  const logout = useCallback(async () => {
    await authClient.signOut({});
    setAdminSession(null);
    setOfficerSession(null);
    setUserSession(null);
    setAdminCases([]);
    setAdminAuditLogs([]);
    setOfficerCases([]);
    setOfficerAccounts([]);
    setOfficerNotifications([]);
    setUserCases([]);
    setDashboardError('');
  }, []);

  const verifyUserSignIn = useCallback(
    async (otp: string): Promise<AuthResult> => {
      const verification = await authClient.twoFactor.verifyOtp({
        code: otp.trim(),
        trustDevice: false,
      });
      if (verification.error) {
        return {
          ok: false,
          error: verification.error.message || 'The sign-in code was not accepted.',
        };
      }

      try {
        const session = await authClient.getSession({ query: {} });
        if (session.error || !session.data?.session) {
          return { ok: false, error: 'Unable to confirm your sign-in. Please try again.' };
        }
        const sessionUser = session.data.user;
        setUserSession({
          isAuthenticated: true,
          email: sessionUser.email,
          name:
            typeof sessionUser.name === 'string' && sessionUser.name
              ? sessionUser.name
              : sessionUser.email,
          authenticatedAt: new Date().toISOString(),
        });
        setUserProfile((prev) => ({
          ...prev,
          displayName:
            typeof sessionUser.name === 'string' && sessionUser.name
              ? sessionUser.name
              : sessionUser.email,
          sessionType: 'Standard Reporter Session',
        }));
        return { ok: true };
      } catch (error) {
        await authClient.signOut({});
        return { ok: false, error: errorMessage(error, 'Unable to verify sign-in.') };
      }
    },
    []
  );

  const submitReport = useCallback(async (formData: ReportFormData, files: File[] = []) => {
    const result = await backendApi.submitReport(formData, files);
    setUserCases((current) => [
      result.report,
      ...current.filter((item) => item.id !== result.report.id),
    ]);
    return { ...result.report, evidenceUploadWarnings: result.evidenceUploadWarnings };
  }, []);

  const findPublicTrackedReport = useCallback(
    async (
      reference: string,
      verificationCode: string
    ): Promise<{ match: PublicTrackedReport | null; error?: string }> => {
      if (!reference.trim() || !verificationCode.trim()) {
        return {
          match: null,
          error: 'Please enter both your report reference number and your verification code.',
        };
      }
      try {
        const result = await backendApi.trackReport(reference, verificationCode);
        setUserCases((current) => [
          result.fullReport,
          ...current.filter((item) => item.id !== result.fullReport.id),
        ]);
        return { match: result.publicReport };
      } catch (error) {
        return {
          match: null,
          error: errorMessage(error, 'Unable to verify report details.'),
        };
      }
    },
    []
  );

  const addReporterFollowUp = useCallback(
    async (caseId: string, content: string): Promise<boolean> => {
      const report = userCases.find((item) => item.id === caseId);
      if (!report?.verificationCode) return false;
      try {
        await backendApi.addReporterFollowUp(report.reference, report.verificationCode, content);
        const refreshed = await backendApi.trackReport(report.reference, report.verificationCode);
        setUserCases((current) => [
          refreshed.fullReport,
          ...current.filter((item) => item.id !== refreshed.fullReport.id),
        ]);
        return true;
      } catch (error) {
        setDashboardError(errorMessage(error, 'Unable to add the follow-up information.'));
        return false;
      }
    },
    [userCases]
  );

  const clearUserSessionCases = useCallback(() => setUserCases([]), []);

  const officerCasesForSession = useMemo(
    () =>
      officerSession
        ? officerCases.filter((item) => item.assignedOfficerId === officerSession.officerId)
        : [],
    [officerCases, officerSession]
  );

  const findOfficerCaseById = useCallback(
    (caseId: string) => officerCasesForSession.find((item) => item.id === caseId) ?? null,
    [officerCasesForSession]
  );

  const updateOfficerCaseStatus = useCallback(
    async (caseId: string, nextStatus: CaseStatus): Promise<AuthResult> => {
      const target = officerCasesForSession.find((item) => item.id === caseId);
      if (!target) return { ok: false, error: 'Case not found or not assigned to your account.' };
      try {
        await backendApi.updateCase(target.reference, { status: nextStatus });
        await refreshStaffData('CASE_OFFICER');
        return { ok: true };
      } catch (error) {
        return { ok: false, error: errorMessage(error, 'Unable to update case status.') };
      }
    },
    [officerCasesForSession, refreshStaffData]
  );

  const addOfficerCaseNote = useCallback(
    async (caseId: string, content: string): Promise<AuthResult> => {
      const target = officerCasesForSession.find((item) => item.id === caseId);
      if (!target) return { ok: false, error: 'Case not found or not assigned to your account.' };
      try {
        await backendApi.addStaffNote(target.reference, content, true);
        await refreshStaffData('CASE_OFFICER');
        return { ok: true };
      } catch (error) {
        return { ok: false, error: errorMessage(error, 'Unable to record the internal note.') };
      }
    },
    [officerCasesForSession, refreshStaffData]
  );

  const updateCaseStatus = useCallback(
    async (caseId: string, status: CaseStatus, assignedOfficerId?: string) => {
      const target = adminCases.find((item) => item.id === caseId);
      if (!target) throw new Error('Case not found.');
      await backendApi.updateCase(target.reference, {
        status,
        ...(assignedOfficerId !== undefined
          ? { assignedOfficerId: assignedOfficerId === 'Unassigned' ? null : assignedOfficerId }
          : {}),
      });
      await refreshStaffData('ADMIN');
    },
    [adminCases, refreshStaffData]
  );

  const addAdminCaseNote = useCallback(
    async (caseId: string, content: string, isInternal = true) => {
      const target = adminCases.find((item) => item.id === caseId);
      if (!target) throw new Error('Case not found.');
      await backendApi.addStaffNote(target.reference, content, isInternal);
      await refreshStaffData('ADMIN');
    },
    [adminCases, refreshStaffData]
  );

  const createOfficer = useCallback(
    async (input: { email: string; fullName: string; department?: string }) => {
      await backendApi.createOfficer(input);
      await refreshStaffData('ADMIN');
    },
    [refreshStaffData]
  );

  const markOfficerNotificationRead = useCallback(
    async (notificationId: string) => {
      await backendApi.markNotificationRead(notificationId);
      await refreshStaffData('CASE_OFFICER');
    },
    [refreshStaffData]
  );

  const markAllOfficerNotificationsRead = useCallback(async () => {
    const unread = officerNotifications.filter((item) => !item.read);
    await Promise.all(unread.map((item) => backendApi.markNotificationRead(item.id)));
    await refreshStaffData('CASE_OFFICER');
  }, [officerNotifications, refreshStaffData]);

  return {
    userCases,
    unlockedCaseIds,
    userProfile,
    setUserProfile,
    clearUserSessionCases,
    submitReport,
    findPublicTrackedReport,
    addReporterFollowUp,
    userSession,
    authenticateUser: beginSignIn,
    registerUser: registerStaff,
    verifyUserEmail: verifyStaffEmail,
    resendVerificationEmail,
    verifyUserSignIn,
    logoutUser: logout,
    officerSession,
    authenticateOfficer,
    registerStaff,
    verifyStaffEmail,
    verifyStaffSignIn,
    logoutOfficer: logout,
    officerCases: officerCasesForSession,
    findOfficerCaseById,
    updateOfficerCaseStatus,
    addOfficerCaseNote,
    officerNotifications,
    markOfficerNotificationRead,
    markAllOfficerNotificationsRead,
    adminSession,
    authenticateAdmin,
    logoutAdmin: logout,
    adminCases,
    adminAuditLogs,
    officerAccounts,
    updateCaseStatus,
    addAdminCaseNote,
    createOfficer,
    authLoading,
    dashboardError,
  };
}
