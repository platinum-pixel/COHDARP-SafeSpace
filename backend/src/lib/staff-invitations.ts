import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export const STAFF_INVITATION_HEADER = 'x-safespace-staff-invitation';
export const STAFF_INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function createStaffInvitationToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashStaffInvitationToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function staffInvitationIdentifier(email: string): string {
  return `staff-invitation:${email.toLowerCase()}`;
}

export function isStaffInvitationToken(token: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(token);
}

export function secureTokenEquals(candidate: string, expected: string): boolean {
  const candidateBytes = Buffer.from(candidate);
  const expectedBytes = Buffer.from(expected);
  return (
    candidateBytes.length === expectedBytes.length &&
    timingSafeEqual(candidateBytes, expectedBytes)
  );
}
