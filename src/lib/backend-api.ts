import { authClient } from './auth';
import { API_CONFIG } from './api';
import type {
  AuditLogEntry,
  CaseNote,
  CaseReport,
  CaseStatus,
  IncidentCategory,
  OfficerAccount,
  OfficerNotification,
  PublicTrackedReport,
  ReportFormData,
} from '../types';

const API_BASE_URL = API_CONFIG.BASE_URL;

type ApiStatus =
  | 'NEW_SUBMISSION'
  | 'UNDER_REVIEW'
  | 'ADDITIONAL_INFORMATION_REQUIRED'
  | 'RESOLVED';

interface ApiEvidence {
  id: string;
  originalName?: string;
  name?: string;
  sizeBytes: number;
  mimeType: string;
  sha256: string;
  uploadedAt: string;
}

interface ApiNote {
  id: string;
  author: string;
  role: string;
  content: string;
  isInternal: boolean;
  createdAt: string;
}

interface ApiActivity {
  id: string;
  actor: string;
  action: string;
  detail: string;
  createdAt: string;
}

interface ApiReport {
  id: string;
  reference: string;
  category: string;
  platform: string;
  incidentDate: string;
  incidentTime: string;
  description: string;
  isOngoing: string;
  status: ApiStatus;
  assignedReviewer: string;
  assignedOfficerId: string | null;
  assignedAt: string | null;
  reporterAlias?: string | null;
  reporterPreferredContact?: string | null;
  reporterContactDetail?: string | null;
  involvedHandle?: string | null;
  safetyGuidanceRequested: boolean;
  createdAt: string;
  updatedAt: string;
  notes?: ApiNote[];
  evidence?: ApiEvidence[];
  activity?: ApiActivity[];
}

interface ApiTrackReport
  extends Omit<
    ApiReport,
    'id' | 'assignedOfficerId' | 'assignedAt' | 'activity' | 'notes' | 'evidence'
  > {
  activity: Array<{ id: string; action: string; timestamp: string }>;
  notes: Array<{ id: string; content: string; createdAt: string }>;
  evidence: ApiEvidence[];
}

interface ApiEnvelope<T> {
  data: T;
}

const STATUS_LABELS: Record<ApiStatus, CaseStatus> = {
  NEW_SUBMISSION: 'New Submission',
  UNDER_REVIEW: 'Under Review',
  ADDITIONAL_INFORMATION_REQUIRED: 'Additional Information Required',
  RESOLVED: 'Resolved',
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isApiEvidence(value: unknown): value is ApiEvidence {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.sizeBytes === 'number' &&
    typeof value.mimeType === 'string' &&
    typeof value.sha256 === 'string' &&
    typeof value.uploadedAt === 'string'
  );
}

async function getAccessToken(): Promise<string> {
  const result = await authClient.token({ query: {} });
  if (result.error || !result.data?.token) {
    throw new Error(result.error?.message || 'Sign in again to continue.');
  }
  return result.data.token;
}

async function request<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH';
    body?: unknown;
    authenticated?: boolean;
  } = {}
): Promise<T> {
  const headers = new Headers();
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');
  if (options.authenticated) {
    headers.set('Authorization', `Bearer ${await getAccessToken()}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'Network request failed.';
    throw new Error(`Could not reach the SafeSpace API. ${reason}`);
  }

  if (response.status === 204) return undefined as T;

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error('The SafeSpace API returned an invalid response.');
  }
  if (!isRecord(body)) {
    throw new Error('The SafeSpace API returned an unexpected response.');
  }
  if (!response.ok) {
    throw new Error(
      typeof body.error === 'string' ? body.error : `The API returned HTTP ${response.status}.`
    );
  }
  if (!isRecord(body.data)) {
    throw new Error('The SafeSpace API response is missing its data.');
  }
  return body.data as T;
}

function mapReport(report: ApiReport, verificationCode = ''): CaseReport {
  return {
    id: report.id,
    reference: report.reference,
    verificationCode,
    category: report.category as IncidentCategory,
    platform: report.platform,
    incidentDate: report.incidentDate.slice(0, 10),
    incidentTime: report.incidentTime,
    description: report.description,
    isOngoing: report.isOngoing as CaseReport['isOngoing'],
    submittedAt: report.createdAt,
    updatedAt: report.updatedAt,
    status: STATUS_LABELS[report.status],
    assignedReviewer: report.assignedReviewer,
    assignedOfficerId: report.assignedOfficerId ?? undefined,
    assignedAt: report.assignedAt ?? undefined,
    reporterPreferredContact: report.reporterPreferredContact ?? undefined,
    reporterContactDetail: report.reporterContactDetail ?? undefined,
    involvedHandle: report.involvedHandle ?? undefined,
    safetyGuidanceRequested: report.safetyGuidanceRequested,
    evidence: (report.evidence ?? []).map((file) => ({
      id: file.id,
      name: file.originalName ?? file.name ?? 'Evidence',
      sizeBytes: file.sizeBytes,
      mimeType: file.mimeType,
      uploadedAt: file.uploadedAt,
      sha256Preview: `${file.sha256.slice(0, 12)}...${file.sha256.slice(-8)}`,
    })),
    notes: (report.notes ?? []).map((note) => ({
      id: note.id,
      author: note.author,
      role: note.role,
      content: note.content,
      isInternal: note.isInternal,
      createdAt: note.createdAt,
    })),
    activityHistory: (report.activity ?? []).map((item) => ({
      id: item.id,
      actor: item.actor,
      action: item.action,
      detail: item.detail,
      timestamp: item.createdAt,
    })),
    isSampleRecord: false,
  };
}

function mapTrackReport(report: ApiTrackReport, verificationCode: string) {
  const fullReport = mapReport(
    {
      ...report,
      id: report.reference,
      assignedOfficerId: null,
      assignedAt: null,
      notes: report.notes.map((note) => ({
        ...note,
        author: 'Reporter',
        role: 'Reporter',
        isInternal: false,
      })),
      activity: report.activity.map((item) => ({
        id: item.id,
        actor: 'System',
        action: item.action,
        detail: '',
        createdAt: item.timestamp,
      })),
    },
    verificationCode
  );
  const publicReport: PublicTrackedReport = {
    id: fullReport.id,
    reference: fullReport.reference,
    category: fullReport.category,
    platform: fullReport.platform,
    submittedAt: fullReport.submittedAt,
    updatedAt: fullReport.updatedAt,
    status: fullReport.status,
    evidenceCount: fullReport.evidence.length,
    isSampleRecord: false,
    publicTimeline: report.activity.map((item) => ({
      id: item.id,
      timestamp: item.timestamp,
      action: item.action,
    })),
  };
  return { fullReport, publicReport };
}

export const backendApi = {
  async submitReport(payload: ReportFormData, evidenceFiles: File[]) {
    if (!payload.category) throw new Error('Choose an incident category before submitting.');
    if (evidenceFiles.length !== payload.evidence.filter((file) => !file.isMockPlaceholder).length) {
      throw new Error('Some selected evidence files are unavailable. Remove them and select them again.');
    }

    const created = await request<{
      reference: string;
      verificationCode: string;
      submittedAt: string;
    }>('/reports', {
      method: 'POST',
      body: {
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
      },
    });

    const evidence: CaseReport['evidence'] = [];
    const evidenceUploadWarnings: string[] = [];
    for (const file of evidenceFiles) {
      try {
        const formData = new FormData();
        formData.append('reference', created.reference);
        formData.append('verificationCode', created.verificationCode);
        formData.append('file', file, file.name);
        const response = await fetch(`${API_BASE_URL}/reports/track/evidence`, {
          method: 'POST',
          body: formData,
        });
        const result: unknown = await response.json();
        if (!response.ok || !isRecord(result) || !isRecord(result.data)) {
          const errorMessage =
            isRecord(result) && typeof result.error === 'string'
              ? result.error
              : `The API returned HTTP ${response.status}.`;
          evidenceUploadWarnings.push(`${file.name}: ${errorMessage}`);
          continue;
        }
        if (!isApiEvidence(result.data)) {
          evidenceUploadWarnings.push(`${file.name}: The API returned invalid evidence metadata.`);
          continue;
        }
        const uploaded = result.data;
        evidence.push({
          id: uploaded.id,
          name: uploaded.name ?? uploaded.originalName ?? file.name,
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

    const now = created.submittedAt;
    return {
      report: {
        id: created.reference,
        reference: created.reference,
        verificationCode: created.verificationCode,
        category: payload.category,
        platform: payload.platform.trim(),
        incidentDate: payload.incidentDate,
        incidentTime: payload.incidentTime || 'Approximate / Unknown',
        description: payload.description.trim(),
        isOngoing: payload.isOngoing,
        submittedAt: now,
        updatedAt: now,
        status: 'New Submission' as const,
        assignedReviewer: 'Case Review Team',
        evidence,
        reporterPreferredContact: payload.preferredContactMethod,
        reporterContactDetail: payload.contactEmail || undefined,
        involvedHandle: payload.involvedHandle || undefined,
        safetyGuidanceRequested: Boolean(payload.immediateSafetyNeeds.trim()),
        notes: payload.immediateSafetyNeeds.trim()
          ? [
              {
                id: `intake-note-${created.reference}`,
                author: payload.reporterNameOrAlias || 'Reporter',
                role: 'Reporter',
                createdAt: now,
                content: payload.immediateSafetyNeeds.trim(),
                isInternal: false,
              },
            ]
          : [],
        activityHistory: [
          {
            id: `submission-${created.reference}`,
            timestamp: now,
            actor: 'Intake',
            action: 'REPORT_SUBMITTED',
            detail: 'Your report was received.',
          },
        ],
        isSampleRecord: false,
      } satisfies CaseReport,
      evidenceUploadWarnings,
    };
  },

  async trackReport(reference: string, verificationCode: string) {
    const report = await request<ApiTrackReport>('/reports/track', {
      method: 'POST',
      body: { reference, verificationCode },
    });
    return mapTrackReport(report, verificationCode);
  },

  async addReporterFollowUp(reference: string, verificationCode: string, message: string) {
    return request<{
      reference: string;
      accepted: true;
      note: { id: string; content: string; createdAt: string };
      updatedAt: string;
    }>('/reports/track/follow-up', {
      method: 'POST',
      body: { reference, verificationCode, message },
    });
  },

  async staffMe() {
    return request<{
      id: string;
      email: string;
      fullName: string;
      role: 'ADMIN' | 'CASE_OFFICER';
      department: string | null;
    }>('/staff/me', { authenticated: true });
  },

  async bootstrapAdministrator(token: string) {
    return request<{ id: string; role: 'ADMIN' }>('/staff/bootstrap', {
      method: 'POST',
      body: { token },
      authenticated: true,
    });
  },

  async claimOfficerInvitation(token: string) {
    return request<{ role: 'CASE_OFFICER' }>('/staff/officers/claim-invitation', {
      method: 'POST',
      body: { token },
      authenticated: true,
    });
  },

  async staffCases() {
    const reports = await request<ApiReport[]>('/staff/cases', { authenticated: true });
    return reports.map((report) => mapReport(report));
  },

  async staffEvidence(reference: string, evidenceId: string): Promise<Blob> {
    const response = await fetch(
      `${API_BASE_URL}/staff/cases/${encodeURIComponent(reference)}/evidence/${encodeURIComponent(evidenceId)}`,
      { headers: { Authorization: `Bearer ${await getAccessToken()}` } }
    );
    if (!response.ok) {
      const body: unknown = await response.json();
      const message =
        isRecord(body) && typeof body.error === 'string'
          ? body.error
          : `The API returned HTTP ${response.status}.`;
      throw new Error(message);
    }

    return response.blob();
  },

  async officers(): Promise<OfficerAccount[]> {
    const officers = await request<
      Array<{
        id: string;
        email: string;
        fullName: string;
        department: string | null;
        hasAccount: boolean;
      }>
    >('/staff/officers', { authenticated: true });
    return officers.map((officer) => ({
      ...officer,
      displayLabel: officer.fullName,
      role: 'CASE_OFFICER',
      department: officer.department ?? 'Case Operations',
    }));
  },

  async createOfficer(input: { email: string; fullName: string; department?: string }) {
    return request<{
      id: string;
      email: string;
      fullName: string;
      department: string | null;
      invitationToken: string;
    }>(
      '/staff/officers',
      {
        method: 'POST',
        body: input,
        authenticated: true,
      }
    );
  },

  async rotateOfficerInvitation(officerId: string) {
    return request<{ invitationToken: string }>(
      `/staff/officers/${encodeURIComponent(officerId)}/invitation`,
      { method: 'POST', authenticated: true }
    );
  },

  async auditLog(): Promise<AuditLogEntry[]> {
    return request<AuditLogEntry[]>('/staff/audit-log', { authenticated: true });
  },

  async notifications(): Promise<OfficerNotification[]> {
    const notifications = await request<
      Array<{
        id: string;
        type: OfficerNotification['type'];
        title: string;
        message: string;
        createdAt: string;
        readAt: string | null;
        report: { reference: string };
      }>
    >('/staff/notifications', { authenticated: true });
    return notifications.map((item) => ({
      id: item.id,
      caseId: item.report.reference,
      caseReference: item.report.reference,
      type: item.type,
      title: item.title,
      message: item.message,
      createdAt: item.createdAt,
      read: item.readAt !== null,
    }));
  },

  async updateCase(
    reference: string,
    update: { status?: CaseStatus; assignedOfficerId?: string | null }
  ) {
    const statusCode: Record<CaseStatus, ApiStatus> = {
      'New Submission': 'NEW_SUBMISSION',
      'Under Review': 'UNDER_REVIEW',
      'Additional Information Required': 'ADDITIONAL_INFORMATION_REQUIRED',
      Resolved: 'RESOLVED',
    };
    return request(`/staff/cases/${encodeURIComponent(reference)}`, {
      method: 'PATCH',
      body: {
        ...(update.status ? { status: statusCode[update.status] } : {}),
        ...(update.assignedOfficerId !== undefined
          ? { assignedOfficerId: update.assignedOfficerId }
          : {}),
      },
      authenticated: true,
    });
  },

  async addStaffNote(reference: string, content: string, isInternal = true) {
    return request<{ id: string; content: string; createdAt: string }>(
      `/staff/cases/${encodeURIComponent(reference)}/notes`,
      {
        method: 'POST',
        body: { content, isInternal },
        authenticated: true,
      }
    );
  },

  async markNotificationRead(notificationId: string) {
    return request<void>(`/staff/notifications/${encodeURIComponent(notificationId)}/read`, {
      method: 'PATCH',
      authenticated: true,
    });
  },
};

export function mapCaseStatus(status: ApiStatus): CaseStatus {
  return STATUS_LABELS[status];
}
