import type {
  CaseNote,
  CaseReport,
  CaseStatus,
  IncidentCategory,
  ReportFormData,
} from '../types';

const isProductionBuild = process.env.NODE_ENV === 'production';
const configuredApiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

if (isProductionBuild && !configuredApiBaseUrl) {
  throw new Error('NEXT_PUBLIC_API_BASE_URL must be configured for production builds.');
}

/**
 * Backend Integration Boundary
 *
 * Mock mode remains the default. Set NEXT_PUBLIC_USE_MOCK_BACKEND=false and configure
 * NEXT_PUBLIC_API_BASE_URL to use the Express API.
 */
export const API_CONFIG = {
  IS_PRODUCTION: isProductionBuild,
  USE_MOCK_BACKEND: !isProductionBuild && process.env.NEXT_PUBLIC_USE_MOCK_BACKEND !== 'false',
  BASE_URL: (configuredApiBaseUrl || 'http://localhost:4000/api').replace(/\/+$/, ''),
  ENDPOINTS: {
    SUBMIT_REPORT: '/reports',
    TRACK_REPORT: '/reports/track',
    UPLOAD_EVIDENCE: '/reports/track/evidence',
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

type ApiReportStatus =
  | 'NEW_SUBMISSION'
  | 'UNDER_REVIEW'
  | 'ADDITIONAL_INFORMATION_REQUIRED'
  | 'RESOLVED';

interface ApiCreatedReport {
  reference: string;
  verificationCode: string;
  submittedAt: string;
}

interface ApiTrackedReport {
  reference: string;
  submittedAt: string;
  updatedAt: string;
  status: ApiReportStatus;
  category: IncidentCategory;
  platform: string;
  incidentDate: string;
  incidentTime: string;
  description: string;
  isOngoing: CaseReport['isOngoing'];
  assignedReviewer: string;
  reporterPreferredContact: string | null;
  involvedHandle: string | null;
  safetyGuidanceRequested: boolean;
  notes: Array<{
    id: string;
    content: string;
    createdAt: string;
  }>;
  evidence: Array<{
    id: string;
    name: string;
    sizeBytes: number;
    mimeType: string;
    sha256: string;
    uploadedAt: string;
  }>;
}

interface ApiEvidence {
  id: string;
  name: string;
  sizeBytes: number;
  mimeType: string;
  sha256: string;
  uploadedAt: string;
}

interface ApiFollowUp {
  reference: string;
  accepted: true;
  note: {
    id: string;
    content: string;
    createdAt: string;
  };
  updatedAt: string;
}

const API_STATUS_LABELS: Record<ApiReportStatus, CaseStatus> = {
  NEW_SUBMISSION: 'New Submission',
  UNDER_REVIEW: 'Under Review',
  ADDITIONAL_INFORMATION_REQUIRED: 'Additional Information Required',
  RESOLVED: 'Resolved',
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isApiEvidence(value: unknown): value is ApiEvidence {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.sizeBytes === 'number' &&
    typeof value.mimeType === 'string' &&
    typeof value.sha256 === 'string' &&
    typeof value.uploadedAt === 'string'
  );
}

async function postJson<T>(path: string, payload: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_CONFIG.BASE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'Network request failed.';
    throw new Error(`Could not reach the reporting service. ${reason}`);
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error('The reporting service returned an invalid response.');
  }

  if (!isRecord(body)) {
    throw new Error('The reporting service returned an unexpected response.');
  }
  if (!response.ok) {
    throw new Error(
      typeof body.error === 'string'
        ? body.error
        : `The reporting service returned HTTP ${response.status}.`
    );
  }
  if (!isRecord(body.data)) {
    throw new Error('The reporting service response is missing its data.');
  }

  return body.data as T;
}

function mapApiReport(report: ApiTrackedReport, verificationCode: string): CaseReport {
  const notes: CaseNote[] = report.notes.map((note) => ({
    id: note.id,
    author: 'Reporter',
    role: 'Reporter',
    createdAt: note.createdAt,
    content: note.content,
    isInternal: false,
  }));
  const activityHistory = [
    {
      id: `submitted-${report.reference}`,
      timestamp: report.submittedAt,
      actor: 'Intake',
      action: 'Report Submitted',
      detail: 'Your report was received.',
    },
    ...notes.map((note) => ({
      id: note.id,
      timestamp: note.createdAt,
      actor: 'Reporter',
      action: 'Follow-up Added',
      detail: note.content,
    })),
  ].sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  return {
    id: report.reference,
    reference: report.reference,
    verificationCode,
    category: report.category,
    platform: report.platform,
    incidentDate: report.incidentDate,
    incidentTime: report.incidentTime,
    description: report.description,
    isOngoing: report.isOngoing,
    submittedAt: report.submittedAt,
    updatedAt: report.updatedAt,
    status: API_STATUS_LABELS[report.status],
    assignedReviewer: report.assignedReviewer,
    reporterPreferredContact: report.reporterPreferredContact ?? undefined,
    involvedHandle: report.involvedHandle ?? undefined,
    safetyGuidanceRequested: report.safetyGuidanceRequested,
    notes,
    evidence: report.evidence.map((file) => ({
      id: file.id,
      name: file.name,
      sizeBytes: file.sizeBytes,
      mimeType: file.mimeType,
      uploadedAt: file.uploadedAt,
      sha256Preview: `${file.sha256.slice(0, 12)}...${file.sha256.slice(-8)}`,
    })),
    activityHistory,
    isSampleRecord: false,
  };
}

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

  async submitReport(payload: ReportFormData, evidenceFiles: File[] = []): Promise<CaseReport> {
    if (API_CONFIG.USE_MOCK_BACKEND) {
      return apiClient.submitReportPreview(payload);
    }
    if (!payload.category) {
      throw new Error('Choose an incident category before submitting.');
    }
    if (evidenceFiles.length !== payload.evidence.filter((file) => !file.isMockPlaceholder).length) {
      throw new Error('Some selected evidence files are unavailable. Remove them and select them again.');
    }

    const created = await postJson<ApiCreatedReport>(
      API_CONFIG.ENDPOINTS.SUBMIT_REPORT,
      {
        category: payload.category,
        platform: payload.platform,
        incidentDate: payload.incidentDate,
        incidentTime: payload.incidentTime,
        description: payload.description,
        isOngoing: payload.isOngoing,
        reporterNameOrAlias: payload.reporterNameOrAlias,
        preferredContactMethod: payload.preferredContactMethod,
        contactEmail: payload.contactEmail,
        involvedHandle: payload.involvedHandle,
        immediateSafetyNeeds: payload.immediateSafetyNeeds,
      }
    );
    const note: CaseNote[] = payload.immediateSafetyNeeds.trim()
      ? [
          {
            id: `intake-note-${created.reference}`,
            author: payload.reporterNameOrAlias || 'Reporter',
            role: 'Reporter',
            createdAt: created.submittedAt,
            content: payload.immediateSafetyNeeds.trim(),
            isInternal: false,
          },
        ]
      : [];
    const uploadedEvidence: CaseReport['evidence'] = [];
    const evidenceUploadWarnings: string[] = [];

    for (const file of evidenceFiles) {
      try {
        const uploaded = await apiClient.uploadEvidence(
          created.reference,
          created.verificationCode,
          file
        );
        uploadedEvidence.push({
          id: uploaded.id,
          name: uploaded.name,
          sizeBytes: uploaded.sizeBytes,
          mimeType: uploaded.mimeType,
          uploadedAt: uploaded.uploadedAt,
          sha256Preview: `${uploaded.sha256.slice(0, 12)}...${uploaded.sha256.slice(-8)}`,
        });
      } catch (error) {
        const reason = error instanceof Error ? error.message : 'Upload failed.';
        evidenceUploadWarnings.push(`${file.name}: ${reason}`);
      }
    }

    return {
      id: created.reference,
      reference: created.reference,
      verificationCode: created.verificationCode,
      category: payload.category,
      platform: payload.platform.trim(),
      incidentDate: payload.incidentDate,
      incidentTime: payload.incidentTime || 'Approximate / Unknown',
      description: payload.description.trim(),
      isOngoing: payload.isOngoing,
      submittedAt: created.submittedAt,
      updatedAt: created.submittedAt,
      status: 'New Submission',
      assignedReviewer: 'Unassigned',
      evidence: uploadedEvidence,
      ...(evidenceUploadWarnings.length > 0 ? { evidenceUploadWarnings } : {}),
      reporterPreferredContact: payload.preferredContactMethod,
      reporterContactDetail: payload.contactEmail || undefined,
      involvedHandle: payload.involvedHandle || undefined,
      safetyGuidanceRequested: Boolean(payload.immediateSafetyNeeds.trim()),
      notes: note,
      activityHistory: [
        {
          id: `submission-${created.reference}`,
          timestamp: created.submittedAt,
          actor: 'Intake',
          action: 'Report Submitted',
          detail: 'Your report was received.',
        },
      ],
      isSampleRecord: false,
    };
  },

  async trackReport(reference: string, verificationCode: string): Promise<CaseReport> {
    const report = await postJson<ApiTrackedReport>(API_CONFIG.ENDPOINTS.TRACK_REPORT, {
      reference,
      verificationCode,
    });
    return mapApiReport(report, verificationCode);
  },

  async uploadEvidence(reference: string, verificationCode: string, file: File): Promise<ApiEvidence> {
    let response: Response;
    try {
      const body = new FormData();
      body.append('reference', reference);
      body.append('verificationCode', verificationCode);
      body.append('file', file, file.name);
      response = await fetch(`${API_CONFIG.BASE_URL}/reports/track/evidence`, {
        method: 'POST',
        body,
      });
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'Network request failed.';
      throw new Error(`Could not upload evidence. ${reason}`);
    }

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw new Error('The reporting service returned an invalid upload response.');
    }
    if (!isRecord(body)) {
      throw new Error('The reporting service returned an unexpected upload response.');
    }
    if (!response.ok) {
      throw new Error(
        typeof body.error === 'string'
          ? body.error
          : `The reporting service returned HTTP ${response.status}.`
      );
    }
    if (!isApiEvidence(body.data)) {
      throw new Error('The reporting service response is missing uploaded evidence details.');
    }
    return body.data;
  },

  async addReporterFollowUp(
    reference: string,
    verificationCode: string,
    message: string
  ): Promise<{ note: CaseNote; updatedAt: string }> {
    const result = await postJson<ApiFollowUp>(
      `${API_CONFIG.ENDPOINTS.TRACK_REPORT}/follow-up`,
      { reference, verificationCode, message }
    );
    return {
      note: {
        id: result.note.id,
        author: 'Reporter',
        role: 'Reporter',
        createdAt: result.note.createdAt,
        content: result.note.content,
        isInternal: false,
      },
      updatedAt: result.updatedAt,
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
