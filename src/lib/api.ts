const isProductionBuild = process.env.NODE_ENV === 'production';
const configuredApiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

if (isProductionBuild && !configuredApiBaseUrl) {
  throw new Error('NEXT_PUBLIC_API_BASE_URL must be configured for production builds.');
}

export const API_CONFIG = {
  IS_PRODUCTION: isProductionBuild,
  USE_MOCK_BACKEND: false,
  BASE_URL: (configuredApiBaseUrl || 'http://localhost:4000/api').replace(/\/+$/, ''),
  ENDPOINTS: {
    SUBMIT_REPORT: '/reports',
    TRACK_REPORT: '/reports/track',
    UPLOAD_EVIDENCE: '/reports/track/evidence',
    OFFICER_NOTIFICATIONS: '/staff/notifications',
    ADMIN_CASES: '/staff/cases',
    ADMIN_AUDIT_LOGS: '/staff/audit-log',
  },
} as const;

export async function computeFileSha256Preview(file: File): Promise<string> {
  const buffer = await file.slice(0, 65536).arrayBuffer();
  if (!crypto.subtle) {
    throw new Error('Secure file hashing is unavailable in this browser.');
  }
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hex = Array.from(new Uint8Array(hashBuffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
  return `${hex.slice(0, 12)}...${hex.slice(-8)}`;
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
