import { useCallback, useState } from 'react';
import { API_CONFIG, apiClient } from '../lib/api';
import { INITIAL_AUDIT_LOGS, INITIAL_SAMPLE_CASES } from '../lib/mockData';
import type {
  AuditLogEntry,
  CaseNote,
  CaseReport,
  CaseStatus,
  ReportFormData,
} from '../types';

const STORAGE_KEY_CASES = 'cohdarp_safespace_proto_cases_v1';
const STORAGE_KEY_AUDIT = 'cohdarp_safespace_proto_audit_v1';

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

export function useCaseStore() {
  const [cases, setCases] = useState<CaseReport[]>(loadInitialCases);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(loadInitialAuditLogs);

  const persistCases = useCallback((next: CaseReport[]) => {
    setCases(next);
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

  const submitReport = useCallback(
    async (formData: ReportFormData, evidenceFiles?: File[]): Promise<CaseReport> => {
      const created = await apiClient.submitReport(formData, evidenceFiles);
      if (!API_CONFIG.USE_MOCK_BACKEND) return created;

      const nextCases = [created, ...cases];
      persistCases(nextCases);

      const newLog: AuditLogEntry = {
        id: `aud-${Date.now()}`,
        timestamp: created.submittedAt,
        caseReference: created.reference,
        actor: 'Frontend Prototype',
        eventType: 'Submission Created',
        summary: `Prototype report (${created.category}) created with ${created.evidence.length} attachment(s).`,
      };
      persistLogs([newLog, ...auditLogs]);
      return created;
    },
    [cases, auditLogs, persistCases, persistLogs]
  );

  const findCaseByReferenceAndCode = useCallback(
    async (
      referenceInput: string,
      codeInput: string
    ): Promise<{ match: CaseReport | null; error?: string }> => {
      const ref = referenceInput.trim().toUpperCase();
      const code = codeInput.trim().toUpperCase();

      if (!ref || !code) {
        return {
          match: null,
          error: 'Please enter both your report reference number and your verification code.',
        };
      }

      if (!API_CONFIG.USE_MOCK_BACKEND) {
        try {
          return { match: await apiClient.trackReport(ref, code) };
        } catch (error) {
          return {
            match: null,
            error: error instanceof Error ? error.message : 'Unable to verify report details.',
          };
        }
      }

      const found = cases.find((c) => c.reference.toUpperCase() === ref);
      if (!found) {
        return {
          match: null,
          error:
            'No matching report record was found for that reference and verification code combination.',
        };
      }

      if (found.verificationCode.toUpperCase() !== code) {
        return {
          match: null,
          error:
            'Verification code does not match this reference number. Both values are required to protect case privacy.',
        };
      }

      return { match: found };
    },
    [cases]
  );

  const updateCaseStatus = useCallback(
    (caseId: string, newStatus: CaseStatus, reviewer?: string) => {
      const now = new Date().toISOString();
      let updatedRef = '';

      const nextCases = cases.map((item) => {
        if (item.id !== caseId) return item;
        updatedRef = item.reference;
        const nextReviewer = reviewer ?? item.assignedReviewer;
        return {
          ...item,
          status: newStatus,
          assignedReviewer: nextReviewer,
          updatedAt: now,
          activityHistory: [
            {
              id: `act-${Date.now()}`,
              timestamp: now,
              actor: nextReviewer !== 'Unassigned' ? nextReviewer.split(' (')[0] : 'Admin Reviewer',
              action: 'Status Updated',
              detail: `Case status changed to ${newStatus}${
                reviewer ? ` · Reviewer: ${reviewer}` : ''
              }.`,
            },
            ...item.activityHistory,
          ],
        };
      });

      persistCases(nextCases);

      if (updatedRef) {
        const log: AuditLogEntry = {
          id: `aud-${Date.now()}`,
          timestamp: now,
          caseReference: updatedRef,
          actor: reviewer && reviewer !== 'Unassigned' ? reviewer.split(' (')[0] : 'Admin Reviewer',
          eventType: 'Status Change',
          summary: `Updated status to "${newStatus}"${reviewer ? ` and reviewer to ${reviewer}` : ''}.`,
        };
        persistLogs([log, ...auditLogs]);
      }
    },
    [cases, auditLogs, persistCases, persistLogs]
  );

  const addCaseNote = useCallback(
    (caseId: string, content: string, author = 'N. Okafor', role = 'Case Officer', isInternal = true) => {
      const trimmed = content.trim();
      if (!trimmed) return null;
      const now = new Date().toISOString();
      let updatedRef = '';

      const newNote: CaseNote = {
        id: `note-${Date.now()}`,
        author,
        role,
        createdAt: now,
        content: trimmed,
        isInternal,
      };

      const nextCases = cases.map((item) => {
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
              actor: author,
              action: isInternal ? 'Internal Note Added' : 'Reporter Update Added',
              detail: trimmed.length > 90 ? `${trimmed.slice(0, 90)}…` : trimmed,
            },
            ...item.activityHistory,
          ],
        };
      });

      persistCases(nextCases);

      if (updatedRef) {
        const log: AuditLogEntry = {
          id: `aud-${Date.now()}`,
          timestamp: now,
          caseReference: updatedRef,
          actor: author,
          eventType: 'Note Recorded',
          summary: isInternal
            ? 'Recorded administrative review note.'
            : 'Added follow-up information to case record.',
        };
        persistLogs([log, ...auditLogs]);
      }
      return newNote;
    },
    [cases, auditLogs, persistCases, persistLogs]
  );

  const addReporterFollowUp = useCallback(
    async (reference: string, code: string, content: string) => {
      const trimmed = content.trim();
      if (!trimmed) {
        throw new Error('Enter follow-up information before submitting.');
      }

      if (!API_CONFIG.USE_MOCK_BACKEND) {
        return apiClient.addReporterFollowUp(reference, code, trimmed);
      }

      const found = cases.find(
        (item) =>
          item.reference.toUpperCase() === reference.trim().toUpperCase() &&
          item.verificationCode.toUpperCase() === code.trim().toUpperCase()
      );
      if (!found) {
        throw new Error('The report could not be verified. Look it up again before adding a note.');
      }

      const note = addCaseNote(found.id, trimmed, 'Reporter', 'Follow-Up Submission', false);
      if (!note) {
        throw new Error('Unable to add the follow-up note.');
      }
      return { note, updatedAt: note.createdAt };
    },
    [cases, addCaseNote]
  );

  const resetDemoData = useCallback(() => {
    persistCases(INITIAL_SAMPLE_CASES);
    persistLogs(INITIAL_AUDIT_LOGS);
  }, [persistCases, persistLogs]);

  return {
    cases,
    auditLogs,
    submitReport,
    findCaseByReferenceAndCode,
    addReporterFollowUp,
    updateCaseStatus,
    addCaseNote,
    resetDemoData,
  };
}
