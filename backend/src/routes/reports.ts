import argon2 from 'argon2';
import { createHash, randomUUID } from 'node:crypto';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { Prisma } from '../generated/prisma/client.js';
import { deleteEvidence, storeEvidence } from '../lib/evidence-storage.js';
import { getPrismaClient } from '../lib/prisma.js';
import { databaseRateLimit } from '../lib/rate-limit.js';
import {
  reportFollowUpSchema,
  reportSubmissionSchema,
  reportTrackingSchema,
  type ReportTracking,
} from '../lib/report-validation.js';
import { createReportReference, createVerificationCode } from '../lib/report-codes.js';

export const reportsRouter = Router();

const submitRateLimit = databaseRateLimit('report-submission', 5);
const trackingRateLimit = databaseRateLimit('report-tracking', 10);
const MAX_EVIDENCE_FILE_SIZE = 10 * 1024 * 1024;
const MAX_EVIDENCE_FILES = 5;
const EVIDENCE_BUCKET_PREFIX = 'reports/';
const evidenceUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_EVIDENCE_FILE_SIZE, files: 1, fields: 2, fieldSize: 200 },
  fileFilter: (_request, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const allowed =
      (extension === '.png' && file.mimetype === 'image/png') ||
      ((extension === '.jpg' || extension === '.jpeg') && file.mimetype === 'image/jpeg') ||
      (extension === '.pdf' && file.mimetype === 'application/pdf');
    if (allowed) {
      callback(null, true);
    } else {
      callback(new Error('Only PNG, JPEG, and PDF evidence files are accepted.'));
    }
  },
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

function validFileSignature(file: Express.Multer.File): boolean {
  if (file.mimetype === 'image/png') {
    return file.buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  }
  if (file.mimetype === 'image/jpeg') {
    return file.buffer.length >= 3 && file.buffer[0] === 0xff && file.buffer[1] === 0xd8 && file.buffer[2] === 0xff;
  }
  return file.mimetype === 'application/pdf' && file.buffer.subarray(0, 5).toString('ascii') === '%PDF-';
}

function safeOriginalName(originalName: string): string {
  const basename = path.basename(originalName.replace(/\\/g, '/'));
  const safeName = basename.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 200);
  return safeName || 'evidence';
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
    const evidence = await getPrismaClient().evidence.findMany({
      where: { reportId: report.id },
      orderBy: { uploadedAt: 'asc' },
      select: {
        id: true,
        originalName: true,
        sizeBytes: true,
        mimeType: true,
        sha256: true,
        uploadedAt: true,
      },
    });
    const activity = await getPrismaClient().caseActivity.findMany({
      where: {
        reportId: report.id,
        action: { in: ['REPORT_SUBMITTED', 'STATUS_UPDATED', 'FOLLOW_UP_ADDED'] },
      },
      orderBy: { createdAt: 'asc' },
      select: { id: true, action: true, createdAt: true },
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
        assignedReviewer: 'Case Review Team',
        reporterPreferredContact: report.reporterPreferredContact,
        involvedHandle: report.involvedHandle,
        safetyGuidanceRequested: report.safetyGuidanceRequested,
        submittedAt: report.createdAt,
        updatedAt: report.updatedAt,
        notes,
        activity: activity.map((item) => ({
          id: item.id,
          action: item.action,
          timestamp: item.createdAt,
        })),
        evidence: evidence.map((item) => ({
          id: item.id,
          name: item.originalName,
          sizeBytes: Number(item.sizeBytes),
          mimeType: item.mimeType,
          sha256: item.sha256,
          uploadedAt: item.uploadedAt,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
});

reportsRouter.post(
  '/track/evidence',
  trackingRateLimit,
  (request, response, next) => {
    evidenceUpload.single('file')(request, response, (error) => {
      if (error instanceof multer.MulterError) {
        response.status(400).json({
          error:
            error.code === 'LIMIT_FILE_SIZE'
              ? 'Evidence files must be 10 MB or smaller.'
              : 'Evidence upload exceeded the allowed file or form limits.',
        });
        return;
      }
      if (error) {
        response.status(400).json({ error: error.message });
        return;
      }
      next();
    });
  },
  async (request, response, next) => {
    const parsed = reportTrackingSchema.safeParse({
      reference: request.body.reference,
      verificationCode: request.body.verificationCode,
    });
    if (!parsed.success) {
      response.status(400).json(validationError(parsed.error.issues));
      return;
    }

    const file = request.file;
    if (!file) {
      response.status(400).json({ error: 'Select an evidence file to upload.' });
      return;
    }
    if (!validFileSignature(file)) {
      response.status(400).json({ error: 'The file contents do not match its supported file type.' });
      return;
    }

    try {
      const report = await findVerifiedReport(parsed.data);
      if (!report) {
        response.status(404).json({ error: 'Report not found or verification details are invalid.' });
        return;
      }

      const prisma = getPrismaClient();
      const id = randomUUID();
      const storageKey = `${EVIDENCE_BUCKET_PREFIX}${report.id}/${id}`;
      const sha256 = createHash('sha256').update(file.buffer).digest('hex');
      const originalName = safeOriginalName(file.originalname);
      let objectStored = false;

      try {
        const evidence = await prisma.$transaction(async (transaction) => {
          await transaction.$queryRaw`
            SELECT "id" FROM "Report" WHERE "id" = ${report.id} FOR UPDATE
          `;
          const count = await transaction.evidence.count({ where: { reportId: report.id } });
          if (count >= MAX_EVIDENCE_FILES) {
            throw new Error(`A report can have no more than ${MAX_EVIDENCE_FILES} evidence files.`);
          }

          await storeEvidence(storageKey, file.buffer, file.mimetype);
          objectStored = true;
          const createdEvidence = await transaction.evidence.create({
            data: {
              id,
              reportId: report.id,
              originalName,
              storageKey,
              sizeBytes: BigInt(file.size),
              mimeType: file.mimetype,
              sha256,
            },
            select: {
              id: true,
              originalName: true,
              sizeBytes: true,
              mimeType: true,
              sha256: true,
              uploadedAt: true,
            },
          });
          await transaction.caseActivity.create({
            data: {
              reportId: report.id,
              actor: 'Reporter',
              action: 'EVIDENCE_UPLOADED',
              detail: 'The reporter uploaded an evidence file.',
            },
          });
          return createdEvidence;
        });

        response.status(201).json({
          data: {
            id: evidence.id,
            name: evidence.originalName,
            sizeBytes: Number(evidence.sizeBytes),
            mimeType: evidence.mimeType,
            sha256: evidence.sha256,
            uploadedAt: evidence.uploadedAt,
          },
        });
      } catch (error) {
        if (objectStored) {
          try {
            await deleteEvidence(storageKey);
          } catch (cleanupError) {
            next(
              new AggregateError(
                [error, cleanupError],
                'Evidence upload failed and the uploaded object could not be removed.'
              )
            );
            return;
          }
        }
        next(error);
      }
    } catch (error) {
      next(error);
    }
  }
);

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
