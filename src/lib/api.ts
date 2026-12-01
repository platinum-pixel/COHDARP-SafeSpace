import type { CaseReport, CaseStatus, ReportFormData } from '../types';

/**
 * Backend Integration Boundary
 *
 * This frontend prototype operates in client-side simulation mode (`USE_MOCK_BACKEND = true`).
 * When connecting to a Node.js + Express.js backend backed by PostgreSQL (Neon + Prisma) and a
 * private object storage service for evidence files, set `USE_MOCK_BACKEND = false` and configure
 * `VITE_API_BASE_URL`.
 *
 * Recommended Prisma Schema Assignment Extension (Non-Destructive):
 *   model Report {
 *     // Preserve existing `assignedReviewer String?` for backward compatibility
 *     assignedOfficerId String?
 *     assignedAt        DateTime?
 *     assignedOfficer   User?   @relation("OfficerAssignedReports", fields: [assignedOfficerId], references: [id])
 *   }
 * Backend routes under `/api/officer/*` must verify `req.user.role === 'CASE_OFFICER'` and scope
 * all queries/mutations strictly with `where: { assignedOfficerId: req.user.id }`.
 */
export const API_CONFIG = {
  USE_MOCK_BACKEND: true,
  BASE_URL: import.meta.env.VITE_API_BASE_URL || '/api',
  ENDPOINTS: {
    SUBMIT_REPORT: '/reports',
    TRACK_REPORT: '/reports/track',
    UPLOAD_EVIDENCE: '/evidence/presign',
    OFFICER_STATS: '/officer/dashboard/stats',
    OFFICER_CASES: '/officer/cases',
    OFFICER_NOTIFICATIONS: '/officer/notifications',
    ADMIN_CASES: '/admin/cases',
    ADMIN_AUDIT_LOGS: '/admin/audit-logs',
  },
} as const;

export function generateSampleReference(): { reference: string; verificationCode: string } {
  const num = Math.floor(2000 + Math.random() * 7999);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const pick = (len: number) =>
    Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');

  return {
    reference: `CS-2026-${num}`,
    verificationCode: `${pick(4)}-${pick(2)}`,
  };
}

export async function computeFileSha256Preview(file: File): Promise<string> {
  try {
    const buffer = await file.slice(0, 65536).arrayBuffer();
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
      const hex = Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      return `${hex.slice(0, 12)}...${hex.slice(-8)}`;
    }
  } catch {
    // Fallback digest preview when Web Crypto is unavailable
  }
  const fallback = `${file.size.toString(16)}${file.name.length.toString(16)}a8f20c91`;
  return `${fallback.slice(0, 12)}...demo`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateOnly(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Planned REST integration contract stubs for future Node/Express + PostgreSQL connection.
 */
export const apiClient = {
  async submitReportPreview(payload: ReportFormData): Promise<CaseReport> {
    const { reference, verificationCode } = generateSampleReference();
    const now = new Date().toISOString();

    return {
      id: `case-proto-${Date.now()}`,
      reference,
      verificationCode,
      category: payload.category || 'Other',
      platform: payload.platform.trim(),
      incidentDate: payload.incidentDate,
      incidentTime: payload.incidentTime || 'Approximate / Unknown',
      description: payload.description.trim(),
      isOngoing: payload.isOngoing,
      submittedAt: now,
      updatedAt: now,
      status: 'New Submission',
      assignedReviewer: 'Unassigned',
      evidence: payload.evidence,
      reporterPreferredContact: payload.preferredContactMethod,
      reporterContactDetail: payload.contactEmail || undefined,
      involvedHandle: payload.involvedHandle || undefined,
      safetyGuidanceRequested: Boolean(payload.immediateSafetyNeeds.trim()),
      notes: payload.immediateSafetyNeeds.trim()
        ? [
            {
              id: `note-init-${Date.now()}`,
              author: 'Reporter Intake Note',
              role: 'Reporter',
              createdAt: now,
              content: payload.immediateSafetyNeeds.trim(),
              isInternal: false,
            },
          ]
        : [],
      activityHistory: [
        {
          id: `act-init-${Date.now()}`,
          timestamp: now,
          actor: 'Frontend Prototype',
          action: 'Prototype Report Created',
          detail: `Sample reference ${reference} generated locally for demonstration.`,
        },
      ],
      isSampleRecord: false,
    };
  },

  async updateCaseStatusPreview(
    caseId: string,
    status: CaseStatus,
    reviewer: string
  ): Promise<{ caseId: string; status: CaseStatus; reviewer: string }> {
    // Future integration: PATCH `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.ADMIN_CASES}/${caseId}`
    return { caseId, status, reviewer };
  },
};
