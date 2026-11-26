import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  reportFollowUpSchema,
  reportSubmissionSchema,
  reportTrackingSchema,
} from '../src/lib/report-validation.js';
import { createReportReference, createVerificationCode } from '../src/lib/report-codes.js';

const validSubmission = {
  category: 'Cyberbullying',
  platform: 'Example platform',
  incidentDate: '2026-11-26',
  incidentTime: '',
  description: 'A clear description of the incident.',
  isOngoing: 'unsure',
  reporterNameOrAlias: '',
  preferredContactMethod: 'secure-reference',
  contactEmail: '',
  involvedHandle: '',
  immediateSafetyNeeds: '',
};

describe('report request validation', () => {
  it('accepts a valid report and rejects unsupported extra fields', () => {
    assert.equal(reportSubmissionSchema.safeParse(validSubmission).success, true);
    assert.equal(
      reportSubmissionSchema.safeParse({ ...validSubmission, evidence: [] }).success,
      false
    );
  });

  it('requires an email address only when email contact is selected', () => {
    assert.equal(
      reportSubmissionSchema.safeParse({
        ...validSubmission,
        preferredContactMethod: 'email',
      }).success,
      false
    );
    assert.equal(
      reportSubmissionSchema.safeParse({
        ...validSubmission,
        preferredContactMethod: 'email',
        contactEmail: 'reporter@example.test',
      }).success,
      true
    );
    assert.equal(
      reportSubmissionSchema.safeParse({
        ...validSubmission,
        contactEmail: 'reporter@example.test',
      }).success,
      false
    );
  });

  it('validates reference, verification-code, and follow-up formats', () => {
    const credentials = { reference: 'CS-2026-1234', verificationCode: 'ABCD-EF' };
    assert.equal(reportTrackingSchema.safeParse(credentials).success, true);
    assert.equal(
      reportTrackingSchema.safeParse({ ...credentials, verificationCode: 'ABCD-01' }).success,
      false
    );
    assert.equal(
      reportFollowUpSchema.safeParse({ ...credentials, message: 'A follow-up.' }).success,
      true
    );
    assert.equal(reportFollowUpSchema.safeParse({ ...credentials, message: '   ' }).success, false);
  });
});

describe('report credentials', () => {
  it('generates codes and references in the expected format', () => {
    assert.match(createReportReference(new Date('2026-01-01T00:00:00Z')), /^CS-2026-\d{4}$/);
    assert.match(createVerificationCode(), /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{2}$/);
  });
});
