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

type AuthResult = { ok: boolean; error?: string; accountCreated?: boolean };
type StaffRole = 'ADMIN' | 'CASE_OFFICER' | 'USER';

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

  const signInWithPassword = useCallback(async (email: string, password: string) => {
    const result = await authClient.signIn.email({ email: email.trim().toLowerCase(), password });
    if (result.error) {
      return { ok: false, error: result.error.message || 'Unable to sign in.' };
    }
    return { ok: true };
  }, []);

  const establishUserSession = useCallback(async () => {
    const result = await authClient.getSession({ query: {} });
    if (result.error || !result.data?.session) {
      throw new Error(result.error?.message || 'Unable to confirm your sign-in. Please try again.');
    }

    const sessionUser = result.data.user;
    const displayName =
      typeof sessionUser.name === 'string' && sessionUser.name
        ? sessionUser.name
        : sessionUser.email;
    setUserSession({
      isAuthenticated: true,
      email: sessionUser.email,
      name: displayName,
      authenticatedAt: new Date().toISOString(),
    });
    setUserProfile((prev) => ({
      ...prev,
      displayName,
      sessionType: 'Standard Reporter Session',
    }));
  }, []);

  const authenticateUser = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      const result = await signInWithPassword(email, password);
      if (!result.ok) return result;
      try {
        await establishUserSession();
        return { ok: true };
      } catch (error) {
        await authClient.signOut({});
        return { ok: false, error: errorMessage(error, 'Unable to complete sign-in.') };
      }
    },
    [establishUserSession, signInWithPassword]
  );

  const authenticateStaff = useCallback(
    async (
      email: string,
      password: string,
      role: Exclude<StaffRole, 'USER'>,
      invitationToken = ''
    ): Promise<AuthResult> => {
      const signIn = await signInWithPassword(email, password);
      if (!signIn.ok) return signIn;

      try {
        let staff;
        try {
          staff = await backendApi.staffMe();
        } catch (error) {
          if (!invitationToken.trim()) throw error;
          if (role === 'ADMIN') {
            await backendApi.bootstrapAdministrator(invitationToken.trim());
          } else {
            await backendApi.claimOfficerInvitation(invitationToken.trim());
          }
          staff = await backendApi.staffMe();
        }

        if (staff.role !== role) {
          await authClient.signOut({});
          return {
            ok: false,
            error:
              role === 'ADMIN'
                ? 'This account is not an administrator.'
                : 'This account is not an authorised case officer.',
          };
        }

        await applyStaffSession(staff);
        return { ok: true };
      } catch (error) {
        await authClient.signOut({});
        return { ok: false, error: errorMessage(error, 'Unable to verify staff access.') };
      }
    },
    [applyStaffSession, signInWithPassword]
  );

  const authenticateAdmin = useCallback(
    (email: string, password: string, token?: string) =>
      authenticateStaff(email, password, 'ADMIN', token),
    [authenticateStaff]
  );

  const authenticateOfficer = useCallback(
    (email: string, password: string, token?: string) =>
      authenticateStaff(email, password, 'CASE_OFFICER', token),
    [authenticateStaff]
  );

  const registerAccount = useCallback(
    async (
      email: string,
      name: string,
      password: string,
      role: StaffRole,
      invitationToken = ''
    ): Promise<AuthResult> => {
      if (role !== 'USER' && !invitationToken.trim()) {
        return { ok: false, error: 'Enter the one-time staff setup token.' };
      }

      const requestOptions =
        role === 'USER'
          ? undefined
          : { headers: { 'x-safespace-staff-invitation': invitationToken.trim() } };
      const result = await authClient.signUp.email(
        { email: email.trim().toLowerCase(), name: name.trim(), password },
        requestOptions
      );
      if (result.error) {
        return { ok: false, error: result.error.message || 'Unable to create the account.' };
      }

      try {
        if (role === 'ADMIN') {
          await backendApi.bootstrapAdministrator(invitationToken.trim());
        } else if (role === 'CASE_OFFICER') {
          await backendApi.claimOfficerInvitation(invitationToken.trim());
        }
      } catch (error) {
        await authClient.signOut({});
        return {
          ok: false,
          accountCreated: true,
          error: `Account created, but staff access was not activated. Sign in with the same token to retry. ${errorMessage(error, 'Staff activation failed.')}`,
        };
      }

      const signOut = await authClient.signOut({});
      if (signOut.error) {
        return {
          ok: false,
          accountCreated: true,
          error: 'Account created. Sign in after reloading to finish setup.',
        };
      }
      return { ok: true };
    },
    []
  );

  const registerStaff = useCallback(
    (
      email: string,
      name: string,
      password: string,
      invitationToken: string,
      role: Exclude<StaffRole, 'USER'>
    ) => registerAccount(email, name, password, role, invitationToken),
    [registerAccount]
  );

  const registerUser = useCallback(
    (email: string, name: string, password: string) =>
      registerAccount(email, name, password, 'USER'),
    [registerAccount]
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
      const result = await backendApi.createOfficer(input);
      setOfficerAccounts((current) => [
        ...current,
        {
          id: result.id,
          email: result.email,
          fullName: result.fullName,
          displayLabel: result.fullName,
          role: 'CASE_OFFICER',
          department: result.department ?? 'Case Operations',
          hasAccount: false,
        },
      ]);
      return { invitationToken: result.invitationToken };
    },
    []
  );

  const rotateOfficerInvitation = useCallback(
    (officerId: string) => backendApi.rotateOfficerInvitation(officerId),
    []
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
    authenticateUser,
    registerUser,
    logoutUser: logout,
    officerSession,
    authenticateOfficer,
    registerStaff,
    logoutOfficer: logout,
    officerCases: officerCasesForSession,
    findOfficerCaseById,
    updateOfficerCaseStatus,
    addOfficerCaseNote,
    officerNotifications,
    rotateOfficerInvitation,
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
