import { z } from 'zod';

const incidentCategories = [
  'Cyberbullying',
  'Online harassment',
  'Threats and intimidation',
  'Blackmail and online extortion',
  'Impersonation',
  'Cyberstalking',
  'Unauthorised sharing of private content',
  'Hate-based online abuse',
  'Other',
] as const;

export const reportSubmissionSchema = z
  .object({
    category: z.enum(incidentCategories),
    platform: z.string().trim().min(1).max(120),
    incidentDate: z.iso.date(),
    incidentTime: z.string().trim().max(20).default(''),
    description: z.string().trim().min(1).max(10_000),
    isOngoing: z.enum(['yes', 'no', 'unsure']),
    reporterNameOrAlias: z.string().trim().max(100).default(''),
    preferredContactMethod: z.enum(['none', 'email', 'secure-reference']),
    contactEmail: z.union([z.string().trim().email(), z.literal('')]).default(''),
    involvedHandle: z.string().trim().max(200).default(''),
    immediateSafetyNeeds: z.string().trim().max(5_000).default(''),
  })
  .strict()
  .superRefine((report, context) => {
    if (report.preferredContactMethod === 'email' && !report.contactEmail) {
      context.addIssue({
        code: 'custom',
        path: ['contactEmail'],
        message: 'An email address is required when email contact is selected.',
      });
    }

    if (report.preferredContactMethod !== 'email' && report.contactEmail) {
      context.addIssue({
        code: 'custom',
        path: ['contactEmail'],
        message: 'Email is only accepted when email contact is selected.',
      });
    }
  });

export const reportTrackingSchema = z
  .object({
    reference: z.string().trim().regex(/^CS-\d{4}-\d{4}$/),
    verificationCode: z.string().trim().regex(/^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{2}$/),
  })
  .strict();

export const reportFollowUpSchema = reportTrackingSchema.extend({
  message: z.string().trim().min(1).max(5_000),
});

export type ReportSubmission = z.infer<typeof reportSubmissionSchema>;
export type ReportTracking = z.infer<typeof reportTrackingSchema>;
