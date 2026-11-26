import argon2 from 'argon2';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { Prisma } from '../generated/prisma/client.js';
import { getPrismaClient } from '../lib/prisma.js';
import {
  reportFollowUpSchema,
  reportSubmissionSchema,
  reportTrackingSchema,
  type ReportTracking,
} from '../lib/report-validation.js';
import { createReportReference, createVerificationCode } from '../lib/report-codes.js';

export const reportsRouter = Router();

const submitRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many report submissions. Please try again later.' },
});

const trackingRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many tracking attempts. Please try again later.' },
});

const dummyVerificationHash = argon2.hash(createVerificationCode());

function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

async function findVerifiedReport(credentials: ReportTracking) {
  const prisma = getPrismaClient();
  const report = await prisma.report.findUnique({
    where: { reference: credentials.reference },
    select: {
      id: true,
      reference: true,
      verificationCodeHash: true,
      status: true,
      category: true,
      platform: true,
      incidentDate: true,
      incidentTime: true,
      description: true,
      isOngoing: true,
      assignedReviewer: true,
      reporterPreferredContact: true,
      involvedHandle: true,
      safetyGuidanceRequested: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  const hash = report?.verificationCodeHash ?? (await dummyVerificationHash);
  const isValid = await argon2.verify(hash, credentials.verificationCode);
  return report && isValid ? report : null;
}

function validationError(issues: Array<{ path: PropertyKey[]; message: string }>) {
  return {
    error: 'Invalid request.',
    details: issues.map((issue) => ({
      field: issue.path.map(String).join('.'),
      message: issue.message,
    })),
  };
}

reportsRouter.post('/', submitRateLimit, async (request, response, next) => {
  const parsed = reportSubmissionSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json(validationError(parsed.error.issues));
    return;
  }

  try {
    const report = parsed.data;
    const verificationCode = createVerificationCode();
    const verificationCodeHash = await argon2.hash(verificationCode);
    const prisma = getPrismaClient();

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const reference = createReportReference();
      try {
        const created = await prisma.report.create({
          data: {
            reference,
            verificationCodeHash,
            category: report.category,
            platform: report.platform,
            incidentDate: new Date(`${report.incidentDate}T00:00:00.000Z`),
            incidentTime: report.incidentTime || 'Approximate / Unknown',
            description: report.description,
            isOngoing: report.isOngoing,
            reporterAlias: report.reporterNameOrAlias || null,
            reporterPreferredContact: report.preferredContactMethod,
            reporterContactDetail: report.contactEmail || null,
            involvedHandle: report.involvedHandle || null,
            safetyGuidanceRequested: Boolean(report.immediateSafetyNeeds),
            activity: {
              create: {
                actor: 'Reporter',
                action: 'REPORT_SUBMITTED',
                detail: 'A report was submitted through public intake.',
              },
            },
            ...(report.immediateSafetyNeeds
              ? {
                  notes: {
                    create: {
                      author: report.reporterNameOrAlias || 'Reporter',
                      role: 'Reporter',
                      content: report.immediateSafetyNeeds,
                      isInternal: false,
                    },
                  },
                }
              : {}),
          },
          select: { reference: true, createdAt: true },
        });

        response.status(201).json({
          data: {
            reference: created.reference,
            verificationCode,
            submittedAt: created.createdAt,
          },
        });
        return;
      } catch (error) {
        if (!isUniqueConstraintError(error) || attempt === 4) {
          throw error;
        }
      }
    }

    throw new Error('Unable to allocate a unique report reference.');
  } catch (error) {
    next(error);
  }
});

reportsRouter.post('/track', trackingRateLimit, async (request, response, next) => {
  const parsed = reportTrackingSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json(validationError(parsed.error.issues));
    return;
  }

  try {
    const report = await findVerifiedReport(parsed.data);
    if (!report) {
      response.status(404).json({ error: 'Report not found or verification details are invalid.' });
      return;
    }

    const notes = await getPrismaClient().caseNote.findMany({
      where: { reportId: report.id, isInternal: false },
      orderBy: { createdAt: 'asc' },
      select: { id: true, content: true, createdAt: true },
    });

    response.status(200).json({
      data: {
        reference: report.reference,
        status: report.status,
        category: report.category,
        platform: report.platform,
        incidentDate: report.incidentDate,
        incidentTime: report.incidentTime,
        description: report.description,
        isOngoing: report.isOngoing,
        assignedReviewer: report.assignedReviewer,
        reporterPreferredContact: report.reporterPreferredContact,
        involvedHandle: report.involvedHandle,
        safetyGuidanceRequested: report.safetyGuidanceRequested,
        submittedAt: report.createdAt,
        updatedAt: report.updatedAt,
        notes,
      },
    });
  } catch (error) {
    next(error);
  }
});

reportsRouter.post('/track/follow-up', trackingRateLimit, async (request, response, next) => {
  const parsed = reportFollowUpSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json(validationError(parsed.error.issues));
    return;
  }

  try {
    const report = await findVerifiedReport(parsed.data);
    if (!report) {
      response.status(404).json({ error: 'Report not found or verification details are invalid.' });
      return;
    }

    const prisma = getPrismaClient();
    const [note, , updatedReport] = await prisma.$transaction([
      prisma.caseNote.create({
        data: {
          reportId: report.id,
          author: 'Reporter',
          role: 'Reporter',
          content: parsed.data.message,
          isInternal: false,
        },
      }),
      prisma.caseActivity.create({
        data: {
          reportId: report.id,
          actor: 'Reporter',
          action: 'FOLLOW_UP_ADDED',
          detail: 'The reporter added follow-up information.',
        },
      }),
      prisma.report.update({
        where: { id: report.id },
        data: { updatedAt: new Date() },
      }),
    ]);

    response.status(201).json({
      data: {
        reference: report.reference,
        accepted: true,
        note: {
          id: note.id,
          content: note.content,
          createdAt: note.createdAt,
        },
        updatedAt: updatedReport.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
});
