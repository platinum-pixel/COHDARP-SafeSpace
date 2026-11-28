export type AppRoute =
  | 'home'
  | 'about'
  | 'how-it-works'
  | 'safety-resources'
  | 'contact'
  | 'report'
  | 'track'
  | 'admin'
  | 'privacy'
  | 'terms';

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
  eventType: 'Status Change' | 'Note Recorded' | 'Evidence Verified' | 'Case Assigned' | 'Submission Created';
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

export type AdminNavSection =
  | 'overview'
  | 'all-reports'
  | 'new-submissions'
  | 'under-review'
  | 'info-required'
  | 'resolved'
  | 'evidence'
  | 'audit-logs'
  | 'settings';
