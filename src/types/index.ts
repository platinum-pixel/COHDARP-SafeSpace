export type AppPath =
  | '/'
  | '/report'
  | '/track'
  | '/about'
  | '/resources'
  | '/contact'
  | '/privacy'
  | '/terms'
  | '/dashboard'
  | '/dashboard/cases'
  | `/dashboard/cases/${string}`
  | '/dashboard/evidence'
  | '/dashboard/profile'
  | '/officer'
  | '/officer/dashboard'
  | '/officer/cases'
  | `/officer/cases/${string}`
  | '/officer/new-assignments'
  | '/officer/under-review'
  | '/officer/awaiting-info'
  | '/officer/resolved'
  | '/officer/notifications'
  | '/officer/profile'
  | '/officer/help'
  | '/admin'
  | '/admin/reports'
  | `/admin/reports/${string}`
  | '/admin/evidence'
  | '/admin/assignments'
  | '/admin/activity'
  | '/admin/analytics'
  | '/admin/audit-logs'
  | '/admin/settings';

export type IncidentCategory =
  | 'Cyberbullying'
  | 'Online harassment'
  | 'Threats and intimidation'
  | 'Blackmail and online extortion'
  | 'Impersonation'
  | 'Cyberstalking'
  | 'Unauthorised sharing of private content'
  | 'Hate-based online abuse'
  | 'Other';

export type CaseStatus =
  | 'New Submission'
  | 'Under Review'
  | 'Additional Information Required'
  | 'Resolved';

export type ReportStatusCode =
  | 'NEW_SUBMISSION'
  | 'UNDER_REVIEW'
  | 'ADDITIONAL_INFORMATION_REQUIRED'
  | 'RESOLVED';

export type OngoingStatus = 'yes' | 'no' | 'unsure';

export interface EvidenceFile {
  id: string;
  name: string;
  sizeBytes: number;
  mimeType: string;
  uploadedAt: string;
  sha256Preview: string;
  previewUrl?: string;
  isMockPlaceholder?: boolean;
}

export interface CaseNote {
  id: string;
  author: string;
  role: string;
  createdAt: string;
  content: string;
  isInternal: boolean;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  detail: string;
}

export interface CaseReport {
  id: string;
  reference: string;
  verificationCode: string;
  category: IncidentCategory;
  platform: string;
  incidentDate: string;
  incidentTime: string;
  description: string;
  isOngoing: OngoingStatus;
  submittedAt: string;
  updatedAt: string;
  status: CaseStatus;
  assignedReviewer: string;
  assignedOfficerId?: string;
  assignedAt?: string;
  evidence: EvidenceFile[];
  evidenceUploadWarnings?: string[];
  reporterPreferredContact?: string;
  reporterContactDetail?: string;
  involvedHandle?: string;
  safetyGuidanceRequested?: boolean;
  notes: CaseNote[];
  activityHistory: ActivityLogEntry[];
  isSampleRecord: boolean;
}

/**
 * Sanitised public tracking view returned to /track.
 * Never exposes internal administrative notes, reviewer names, or sensitive evidence payloads.
 */
export interface PublicTrackedReport {
  id: string;
  reference: string;
  category: IncidentCategory;
  platform: string;
  submittedAt: string;
  updatedAt: string;
  status: CaseStatus;
  evidenceCount: number;
  isSampleRecord: boolean;
  publicTimeline: {
    id: string;
    timestamp: string;
    action: string;
  }[];
}

export interface ReportFormData {
  category: IncidentCategory | '';
  platform: string;
  incidentDate: string;
  incidentTime: string;
  description: string;
  isOngoing: OngoingStatus;
  evidence: EvidenceFile[];
  reporterNameOrAlias: string;
  preferredContactMethod: 'none' | 'email' | 'secure-reference';
  contactEmail: string;
  involvedHandle: string;
  immediateSafetyNeeds: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  caseReference: string;
  actor: string;
  eventType:
    | 'Status Change'
    | 'Note Recorded'
    | 'Evidence Verified'
    | 'Case Assigned'
    | 'Submission Created';
  summary: string;
}

export interface SafetyResourceItem {
  id: string;
  topic:
    | 'Cyberbullying awareness'
    | 'Online harassment guidance'
    | 'Evidence preservation tips'
    | 'Social media reporting guidance'
    | 'Online privacy recommendations'
    | 'Emergency and support resources';
  title: string;
  summary: string;
  readTime: string;
  keyActions: string[];
  checklist?: string[];
  externalNote?: string;
}

export interface AdminSession {
  isAuthenticated: boolean;
  officerName: string;
  officerEmail: string;
  role: 'ADMIN';
  authenticatedAt: string;
}

export interface OfficerAccount {
  id: string;
  fullName: string;
  displayLabel: string;
  email: string;
  role: 'CASE_OFFICER';
  department: string;
  hasAccount?: boolean;
}

export interface OfficerSession {
  isAuthenticated: boolean;
  officerId: string;
  fullName: string;
  displayLabel: string;
  email: string;
  department: string;
  role: 'CASE_OFFICER';
  authenticatedAt: string;
}

export interface OfficerNotification {
  id: string;
  caseId: string;
  caseReference: string;
  type: 'NEW_ASSIGNMENT' | 'CASE_REASSIGNED' | 'ATTENTION_REQUIRED' | 'ADMIN_UPDATE';
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface UserSessionProfile {
  displayName: string;
  sessionType: 'Anonymous / Reference Session' | 'Standard Reporter Session';
  preferredLanguage: string;
}

export interface UserSession {
  isAuthenticated: boolean;
  email: string;
  name: string;
  authenticatedAt: string;
}
