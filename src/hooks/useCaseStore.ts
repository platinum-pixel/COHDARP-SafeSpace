import { useCallback, useMemo, useState } from 'react';
import { apiClient } from '../lib/api';
import {
  ALLOWED_OFFICER_STATUS_TRANSITIONS,
  INITIAL_AUDIT_LOGS,
  INITIAL_SAMPLE_CASES,
  SAMPLE_OFFICER_ACCOUNTS,
} from '../lib/mockData';
import type {
  AdminSession,
  AuditLogEntry,
  CaseNote,
  CaseReport,
  CaseStatus,
  OfficerNotification,
  OfficerSession,
  PublicTrackedReport,
  ReportFormData,
  UserSessionProfile,
} from '../types';

const STORAGE_KEY_CASES = 'cohdarp_safespace_proto_cases_v2';
const STORAGE_KEY_AUDIT = 'cohdarp_safespace_proto_audit_v2';
const STORAGE_KEY_UNLOCKED = 'cohdarp_safespace_proto_unlocked_v2';

function loadInitialCases(): CaseReport[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY_CASES);
    if (raw) {
      const parsed = JSON.parse(raw) as CaseReport[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Ignore storage read issues
  }
  return INITIAL_SAMPLE_CASES;
}

function loadInitialAuditLogs(): AuditLogEntry[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY_AUDIT);
    if (raw) {
      const parsed = JSON.parse(raw) as AuditLogEntry[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Ignore storage read issues
  }
  return INITIAL_AUDIT_LOGS;
}

function loadUnlockedIds(): string[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY_UNLOCKED);
    if (raw) {
      const parsed = JSON.parse(raw) as string[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore
  }
  return [];
}

function resolveOfficerIdFromReviewerLabel(label: string): string | undefined {
  const matched = SAMPLE_OFFICER_ACCOUNTS.find((acc) => acc.displayLabel === label);
  return matched?.id;
}

export function useCaseStore() {
  const [allCases, setAllCases] = useState<CaseReport[]>(loadInitialCases);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(loadInitialAuditLogs);
  const [unlockedCaseIds, setUnlockedCaseIds] = useState<string[]>(loadUnlockedIds);

  // Authenticated sessions held strictly in React memory (not localStorage/sessionStorage)
  const [adminSession, setAdminSession] = useState<AdminSession | null>(null);
  const [officerSession, setOfficerSession] = useState<OfficerSession | null>(null);

  // Notification queue reserved for real backend event stream / in-session admin assignments
  const [officerNotifications, setOfficerNotifications] = useState<OfficerNotification[]>([]);

  const [userProfile, setUserProfile] = useState<UserSessionProfile>({
    displayName: 'Reporter Session',
    sessionType: 'Anonymous / Reference Session',
    preferredLanguage: 'English',
  });

  const persistCases = useCallback((next: CaseReport[]) => {
    setAllCases(next);
    try {
      sessionStorage.setItem(STORAGE_KEY_CASES, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }, []);

  const persistLogs = useCallback((next: AuditLogEntry[]) => {
    setAuditLogs(next);
    try {
      sessionStorage.setItem(STORAGE_KEY_AUDIT, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }, []);

  const unlockCaseId = useCallback((caseId: string) => {
    setUnlockedCaseIds((prev) => {
      if (prev.includes(caseId)) return prev;
      const next = [...prev, caseId];
      try {
        sessionStorage.setItem(STORAGE_KEY_UNLOCKED, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  // Strictly scoped cases for the User Dashboard (only user-submitted or verified records)
  const userCases = useMemo(() => {
    return allCases
      .filter((c) => unlockedCaseIds.includes(c.id))
      .map((c) => ({
        ...c,
        // Never leak internal administrative notes or reviewer identities to ordinary user dashboard
        notes: c.notes.filter((n) => !n.isInternal),
        assignedReviewer: 'Case Review Team',
      }));
  }, [allCases, unlockedCaseIds]);

  const submitPrototypeReport = useCallback(
    async (formData: ReportFormData): Promise<CaseReport> => {
      const created = await apiClient.submitReportPreview(formData);
      const nextCases = [created, ...allCases];
      persistCases(nextCases);
      unlockCaseId(created.id);

      const newLog: AuditLogEntry = {
        id: `aud-${Date.now()}`,
        timestamp: created.submittedAt,
        caseReference: created.reference,
        actor: 'System Intake',
        eventType: 'Submission Created',
        summary: `Prototype report (${created.category}) created with ${created.evidence.length} attachment(s).`,
      };
      persistLogs([newLog, ...auditLogs]);

      return created;
    },
    [allCases, auditLogs, persistCases, persistLogs, unlockCaseId]
  );

  // Public tracking lookup: requires BOTH Reference and Verification Code, returns sanitised projection
  const findPublicTrackedReport = useCallback(
    (
      referenceInput: string,
      codeInput: string
    ): { match: PublicTrackedReport | null; error?: string } => {
      const ref = referenceInput.trim().toUpperCase();
      const code = codeInput.trim().toUpperCase();

      if (!ref || !code) {
        return {
          match: null,
          error: 'Please enter both your report reference number and your verification code.',
        };
      }

      const found = allCases.find((c) => c.reference.toUpperCase() === ref);
      if (!found || found.verificationCode.toUpperCase() !== code) {
        return {
          match: null,
          error:
            'No matching report was found for that reference number and verification code combination.',
        };
      }

      unlockCaseId(found.id);

      const sanitised: PublicTrackedReport = {
        id: found.id,
        reference: found.reference,
        category: found.category,
        platform: found.platform,
        submittedAt: found.submittedAt,
        updatedAt: found.updatedAt,
        status: found.status,
        evidenceCount: found.evidence.length,
        isSampleRecord: found.isSampleRecord,
        publicTimeline: found.activityHistory.map((act) => ({
          id: act.id,
          timestamp: act.timestamp,
          action: act.action,
        })),
      };

      return { match: sanitised };
    },
    [allCases, unlockCaseId]
  );

  // Reporter follow-up note (only permitted for unlocked cases needing info)
  const addReporterFollowUp = useCallback(
    (caseId: string, content: string): boolean => {
      if (!unlockedCaseIds.includes(caseId)) return false;
      const trimmed = content.trim();
      if (!trimmed) return false;

      const now = new Date().toISOString();
      let updatedRef = '';

      const newNote: CaseNote = {
        id: `note-${Date.now()}`,
        author: 'Reporter',
        role: 'Follow-Up Clarification',
        createdAt: now,
        content: trimmed,
        isInternal: false,
      };

      const nextCases = allCases.map((item) => {
        if (item.id !== caseId) return item;
        updatedRef = item.reference;
        return {
          ...item,
          updatedAt: now,
          notes: [newNote, ...item.notes],
          activityHistory: [
            {
              id: `act-${Date.now()}`,
              timestamp: now,
              actor: 'Reporter',
              action: 'Follow-Up Information Provided',
              detail: trimmed.length > 90 ? `${trimmed.slice(0, 90)}…` : trimmed,
            },
            ...item.activityHistory,
          ],
        };
      });

      persistCases(nextCases);

      if (updatedRef) {
        persistLogs([
          {
            id: `aud-${Date.now()}`,
            timestamp: now,
            caseReference: updatedRef,
            actor: 'Reporter',
            eventType: 'Note Recorded',
            summary: 'Reporter submitted requested follow-up clarification.',
          },
          ...auditLogs,
        ]);
      }
      return true;
    },
    [allCases, auditLogs, unlockedCaseIds, persistCases, persistLogs]
  );

  // =========================================================================
  // CASE OFFICER AUTHENTICATION & STRICT ASSIGNMENT-SCOPED ACCESSORS
  // =========================================================================

  const authenticateOfficer = useCallback(
    (email: string, passcode: string): { ok: boolean; error?: string } => {
      const cleanEmail = email.trim().toLowerCase();
      const matchedAccount = SAMPLE_OFFICER_ACCOUNTS.find(
        (acc) => acc.email.toLowerCase() === cleanEmail
      );

      if (!matchedAccount) {
        return {
          ok: false,
          error:
            'No authorised CASE_OFFICER account matches that email address. Select or enter a registered officer email.',
        };
      }
      if (passcode.trim().length < 4) {
        return { ok: false, error: 'Please enter a valid access passcode (minimum 4 characters).' };
      }

      // Enforce exclusive role separation: signing in as CASE_OFFICER clears any active adminSession
      setAdminSession(null);
      setOfficerSession({
        isAuthenticated: true,
        officerId: matchedAccount.id,
        fullName: matchedAccount.fullName,
        displayLabel: matchedAccount.displayLabel,
        email: matchedAccount.email,
        department: matchedAccount.department,
        role: 'CASE_OFFICER',
        authenticatedAt: new Date().toISOString(),
      });
      return { ok: true };
    },
    []
  );

  const logoutOfficer = useCallback(() => {
    setOfficerSession(null);
  }, []);

  // Strictly scoped to cases explicitly assigned to the authenticated Case Officer
  const officerCases = useMemo(() => {
    if (!officerSession?.isAuthenticated || officerSession.role !== 'CASE_OFFICER') {
      return [];
    }
    return allCases.filter((c) => {
      const resolvedId = c.assignedOfficerId ?? resolveOfficerIdFromReviewerLabel(c.assignedReviewer);
      return resolvedId === officerSession.officerId;
    });
  }, [officerSession, allCases]);

  const findOfficerCaseById = useCallback(
    (caseId: string): CaseReport | null => {
      if (!officerSession?.isAuthenticated || officerSession.role !== 'CASE_OFFICER') {
        return null;
      }
      return officerCases.find((c) => c.id === caseId) ?? null;
    },
    [officerSession, officerCases]
  );

  const updateOfficerCaseStatus = useCallback(
    (caseId: string, nextStatus: CaseStatus): { ok: boolean; error?: string } => {
      if (!officerSession?.isAuthenticated || officerSession.role !== 'CASE_OFFICER') {
        return { ok: false, error: 'Authorised CASE_OFFICER authentication is required.' };
      }

      const target = officerCases.find((c) => c.id === caseId);
      if (!target) {
        return { ok: false, error: 'Case not found or not assigned to your officer account.' };
      }

      const allowedNext = ALLOWED_OFFICER_STATUS_TRANSITIONS[target.status];
      if (!allowedNext.includes(nextStatus)) {
        return {
          ok: false,
          error: `Status transition from "${target.status}" to "${nextStatus}" is not permitted.`,
        };
      }

      const now = new Date().toISOString();
      const actionLabel =
        nextStatus === 'Under Review'
          ? 'Case Review Started'
          : nextStatus === 'Additional Information Required'
          ? 'Additional Information Requested'
          : nextStatus === 'Resolved'
          ? 'Case Resolved'
          : 'Status Updated';

      const nextCases = allCases.map((item) => {
        if (item.id !== caseId) return item;
        return {
          ...item,
          status: nextStatus,
          updatedAt: now,
          activityHistory: [
            {
              id: `act-${Date.now()}`,
              timestamp: now,
              actor: officerSession.fullName,
              action: actionLabel,
              detail: `Case officer updated status from "${target.status}" to "${nextStatus}".`,
            },
            ...item.activityHistory,
          ],
        };
      });

      persistCases(nextCases);
      persistLogs([
        {
          id: `aud-${Date.now()}`,
          timestamp: now,
          caseReference: target.reference,
          actor: officerSession.fullName,
          eventType: 'Status Change',
          summary: `Case officer updated status from "${target.status}" to "${nextStatus}".`,
        },
        ...auditLogs,
      ]);

      return { ok: true };
    },
    [officerSession, officerCases, allCases, auditLogs, persistCases, persistLogs]
  );

  const addOfficerCaseNote = useCallback(
    (caseId: string, content: string): { ok: boolean; error?: string } => {
      if (!officerSession?.isAuthenticated || officerSession.role !== 'CASE_OFFICER') {
        return { ok: false, error: 'Authorised CASE_OFFICER authentication is required.' };
      }

      const target = officerCases.find((c) => c.id === caseId);
      if (!target) {
        return { ok: false, error: 'Case not found or not assigned to your officer account.' };
      }

      const trimmed = content.trim();
      if (!trimmed) {
        return { ok: false, error: 'Note content cannot be empty.' };
      }

      const now = new Date().toISOString();
      const newNote: CaseNote = {
        id: `note-${Date.now()}`,
        author: officerSession.fullName,
        role: 'Case Officer',
        createdAt: now,
        content: trimmed,
        isInternal: true,
      };

      const nextCases = allCases.map((item) => {
        if (item.id !== caseId) return item;
        return {
          ...item,
          updatedAt: now,
          notes: [newNote, ...item.notes],
          activityHistory: [
            {
              id: `act-${Date.now()}`,
              timestamp: now,
              actor: officerSession.fullName,
              action: 'Internal Note Added',
              detail: trimmed.length > 90 ? `${trimmed.slice(0, 90)}…` : trimmed,
            },
            ...item.activityHistory,
          ],
        };
      });

      persistCases(nextCases);
      persistLogs([
        {
          id: `aud-${Date.now()}`,
          timestamp: now,
          caseReference: target.reference,
          actor: officerSession.fullName,
          eventType: 'Note Recorded',
          summary: 'Case officer recorded an internal review note.',
        },
        ...auditLogs,
      ]);

      return { ok: true };
    },
    [officerSession, officerCases, allCases, auditLogs, persistCases, persistLogs]
  );

  const markOfficerNotificationRead = useCallback((notificationId: string) => {
    setOfficerNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
    );
  }, []);

  const markAllOfficerNotificationsRead = useCallback(() => {
    setOfficerNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  // =========================================================================
  // ADMIN AUTHENTICATION & ADMIN-ONLY MUTATIONS
  // =========================================================================

  const authenticateAdmin = useCallback((email: string, passcode: string): { ok: boolean; error?: string } => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { ok: false, error: 'Please enter an authorised administrator email address.' };
    }
    if (passcode.trim().length < 4) {
      return { ok: false, error: 'Please enter the demonstration administrator access code.' };
    }

    // Enforce exclusive role separation
    setOfficerSession(null);
    setAdminSession({
      isAuthenticated: true,
      officerName: 'N. Okafor',
      officerEmail: cleanEmail,
      role: 'ADMIN',
      authenticatedAt: new Date().toISOString(),
    });
    return { ok: true };
  }, []);

  const logoutAdmin = useCallback(() => {
    setAdminSession(null);
  }, []);

  // Admin-only mutations (enforced against adminSession)
  const updateCaseStatus = useCallback(
    (caseId: string, newStatus: CaseStatus, reviewer?: string) => {
      if (!adminSession?.isAuthenticated || adminSession.role !== 'ADMIN') return;

      const now = new Date().toISOString();
      let updatedRef = '';
      let newlyAssignedOfficerId: string | undefined;

      const nextCases = allCases.map((item) => {
        if (item.id !== caseId) return item;
        updatedRef = item.reference;
        const nextReviewer = reviewer ?? item.assignedReviewer;
        const nextOfficerId =
          reviewer !== undefined
            ? resolveOfficerIdFromReviewerLabel(reviewer)
            : item.assignedOfficerId ?? resolveOfficerIdFromReviewerLabel(item.assignedReviewer);

        if (reviewer && nextOfficerId && nextOfficerId !== item.assignedOfficerId) {
          newlyAssignedOfficerId = nextOfficerId;
        }

        return {
          ...item,
          status: newStatus,
          assignedReviewer: nextReviewer,
          assignedOfficerId: nextOfficerId,
          assignedAt:
            reviewer && nextOfficerId && nextOfficerId !== item.assignedOfficerId
              ? now
              : item.assignedAt,
          updatedAt: now,
          activityHistory: [
            {
              id: `act-${Date.now()}`,
              timestamp: now,
              actor: adminSession.officerName,
              action: newlyAssignedOfficerId ? 'Case Assigned' : 'Status Updated',
              detail: `Case status changed to ${newStatus}${
                reviewer ? ` · Reviewer: ${reviewer}` : ''
              }.`,
            },
            ...item.activityHistory,
          ],
        };
      });

      persistCases(nextCases);

      if (newlyAssignedOfficerId && updatedRef) {
        setOfficerNotifications((prev) => [
          {
            id: `notif-${Date.now()}`,
            caseId,
            caseReference: updatedRef,
            type: 'NEW_ASSIGNMENT',
            title: `Case ${updatedRef} assigned to you`,
            message: `Administrator ${adminSession.officerName} assigned case ${updatedRef} for review.`,
            createdAt: now,
            read: false,
          },
          ...prev,
        ]);
      }

      if (updatedRef) {
        persistLogs([
          {
            id: `aud-${Date.now()}`,
            timestamp: now,
            caseReference: updatedRef,
            actor: adminSession.officerName,
            eventType: newlyAssignedOfficerId ? 'Case Assigned' : 'Status Change',
            summary: `Updated status to "${newStatus}"${
              reviewer ? ` and reviewer to ${reviewer}` : ''
            }.`,
          },
          ...auditLogs,
        ]);
      }
    },
    [adminSession, allCases, auditLogs, persistCases, persistLogs]
  );

  const addAdminCaseNote = useCallback(
    (caseId: string, content: string, isInternal = true) => {
      if (!adminSession?.isAuthenticated || adminSession.role !== 'ADMIN') return;

      const trimmed = content.trim();
      if (!trimmed) return;
      const now = new Date().toISOString();
      let updatedRef = '';

      const newNote: CaseNote = {
        id: `note-${Date.now()}`,
        author: adminSession.officerName,
        role: 'Admin Reviewer',
        createdAt: now,
        content: trimmed,
        isInternal,
      };

      const nextCases = allCases.map((item) => {
        if (item.id !== caseId) return item;
        updatedRef = item.reference;
        return {
          ...item,
          updatedAt: now,
          notes: [newNote, ...item.notes],
          activityHistory: [
            {
              id: `act-${Date.now()}`,
              timestamp: now,
              actor: adminSession.officerName,
              action: isInternal ? 'Internal Note Added' : 'Public Guidance Note Added',
              detail: trimmed.length > 90 ? `${trimmed.slice(0, 90)}…` : trimmed,
            },
            ...item.activityHistory,
          ],
        };
      });

      persistCases(nextCases);

      if (updatedRef) {
        persistLogs([
          {
            id: `aud-${Date.now()}`,
            timestamp: now,
            caseReference: updatedRef,
            actor: adminSession.officerName,
            eventType: 'Note Recorded',
            summary: isInternal
              ? 'Recorded internal administrative review note.'
              : 'Recorded public case update note.',
          },
          ...auditLogs,
        ]);
      }
    },
    [adminSession, allCases, auditLogs, persistCases, persistLogs]
  );

  const clearUserSessionCases = useCallback(() => {
    setUnlockedCaseIds([]);
    try {
      sessionStorage.removeItem(STORAGE_KEY_UNLOCKED);
    } catch {
      // Ignore
    }
  }, []);

  const resetDemoData = useCallback(() => {
    if (!adminSession?.isAuthenticated || adminSession.role !== 'ADMIN') return;
    persistCases(INITIAL_SAMPLE_CASES);
    persistLogs(INITIAL_AUDIT_LOGS);
    setOfficerNotifications([]);
  }, [adminSession, persistCases, persistLogs]);

  // Admin-only data accessors: return empty arrays unless authenticated as ADMIN
  const adminCases = useMemo(() => {
    if (!adminSession?.isAuthenticated || adminSession.role !== 'ADMIN') return [];
    return allCases;
  }, [adminSession, allCases]);

  const adminAuditLogs = useMemo(() => {
    if (!adminSession?.isAuthenticated || adminSession.role !== 'ADMIN') return [];
    return auditLogs;
  }, [adminSession, auditLogs]);

  return {
    // Public / User scoped
    userCases,
    unlockedCaseIds,
    userProfile,
    setUserProfile,
    clearUserSessionCases,
    submitPrototypeReport,
    findPublicTrackedReport,
    addReporterFollowUp,
    sampleTrackHints: INITIAL_SAMPLE_CASES.slice(0, 3).map((s) => ({
      reference: s.reference,
      verificationCode: s.verificationCode,
      status: s.status,
    })),

    // Case Officer scoped (strictly guarded by officerSession + assignedOfficerId)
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

    // Admin scoped (strictly guarded by adminSession)
    adminSession,
    authenticateAdmin,
    logoutAdmin,
    adminCases,
    adminAuditLogs,
    updateCaseStatus,
    addAdminCaseNote,
    resetDemoData,
  };
}
