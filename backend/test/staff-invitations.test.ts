import assert from 'node:assert/strict';
import { it } from 'node:test';
import {
  createStaffInvitationToken,
  hashStaffInvitationToken,
  isStaffInvitationToken,
  secureTokenEquals,
  staffInvitationIdentifier,
} from '../src/lib/staff-invitations.js';

it('creates high-entropy one-time staff invitation tokens and stable hashes', () => {
  const first = createStaffInvitationToken();
  const second = createStaffInvitationToken();

  assert.notEqual(first, second);
  assert.equal(isStaffInvitationToken(first), true);
  assert.equal(isStaffInvitationToken('not-a-token'), false);
  assert.equal(hashStaffInvitationToken(first), hashStaffInvitationToken(first));
  assert.notEqual(hashStaffInvitationToken(first), first);
  assert.equal(staffInvitationIdentifier('OFFICER@example.org'), 'staff-invitation:officer@example.org');
});

it('compares bootstrap tokens safely and rejects mismatched values', () => {
  assert.equal(secureTokenEquals('same-secret', 'same-secret'), true);
  assert.equal(secureTokenEquals('different-secret', 'same-secret'), false);
  assert.equal(secureTokenEquals('short', 'longer'), false);
});
