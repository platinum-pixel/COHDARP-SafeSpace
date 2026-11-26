import { randomBytes, randomInt } from 'node:crypto';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function createReportReference(now = new Date()): string {
  return `CS-${now.getUTCFullYear()}-${randomInt(1000, 10_000)}`;
}

export function createVerificationCode(): string {
  const bytes = randomBytes(6);
  const characters = Array.from(bytes, (byte) => CODE_ALPHABET[byte & 31]);
  return `${characters.slice(0, 4).join('')}-${characters.slice(4).join('')}`;
}
