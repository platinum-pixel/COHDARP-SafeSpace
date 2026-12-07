import { randomUUID } from 'node:crypto';
import { Prisma } from '../generated/prisma/client.js';
import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { readEvidence } from '../lib/evidence-storage.js';
import { getPrismaClient } from '../lib/prisma.js';
import { databaseRateLimit } from '../lib/rate-limit.js';
import {
  createStaffInvitationToken,
  hashStaffInvitationToken,
  isStaffInvitationToken,
  secureTokenEquals,
  staffInvitationIdentifier,
  STAFF_INVITATION_TTL_MS,
} from '../lib/staff-invitations.js';
import {
  requireAdmin,
  requireIdentity,
  requireStaff,
} from '../middleware/staff-auth.js';

export const staffRouter = Router();

const reportStatuses = [
  'NEW_SUBMISSION',
  'UNDER_REVIEW',
  'ADDITIONAL_INFORMATION_REQUIRED',
  'RESOLVED',
] as const;

const allowedOfficerTransitions: Record<string, readonly string[]> = {
  NEW_SUBMISSION: ['UNDER_REVIEW'],
  UNDER_REVIEW: ['ADDITIONAL_INFORMATION_REQUIRED', 'RESOLVED'],
  ADDITIONAL_INFORMATION_REQUIRED: ['UNDER_REVIEW', 'RESOLVED'],
  RESOLVED: [],
};

const staffAccountSchema = z.object({
  email: z.string().email().transform((email) => email.toLowerCase()),
  fullName: z.string().trim().min(1).max(100),
  department: z.string().trim().max(100).optional(),
});
const invitationSchema = z.object({ token: z.string().min(32).max(256) });

const caseUpdateSchema = z
  .object({
    status: z.enum(reportStatuses).optional(),
    assignedOfficerId: z.string().nullable().optional(),
  })
  .refine((value) => value.status !== undefined || value.assignedOfficerId !== undefined);

const caseNoteSchema = z.object({
  content: z.string().trim().min(1).max(10_000),
  isInternal: z.boolean().default(true),
});

function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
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

function staffCaseScope(staff: Express.Locals['staff']) {
  return staff?.role === 'ADMIN' ? {} : { assignedOfficerId: staff?.id };
}

staffRouter.post(
  '/bootstrap',
  databaseRateLimit('initial-admin-bootstrap', 5),
  requireIdentity,
  async (request, response, next) => {
    const identity = response.locals.identity;
    const parsed = invitationSchema.safeParse(request.body);
    if (!identity || !config.initialAdminEmail || !config.initialAdminBootstrapSecret) {
      response.status(503).json({ error: 'Initial administrator setup is not configured.' });
      return;
    }
    if (!parsed.success || !secureTokenEquals(parsed.data.token, config.initialAdminBootstrapSecret)) {
      response.status(403).json({ error: 'A valid initial administrator setup token is required.' });
      return;
    }
    if (identity.email !== config.initialAdminEmail) {
      response.status(403).json({ error: 'This account is not eligible for administrator setup.' });
      return;
    }

    try {
      const prisma = getPrismaClient();
      const existing = await prisma.staffAccount.findUnique({
        where: { email: identity.email },
      });
      if (existing) {
        if (existing.authUserId === identity.authUserId && existing.role === 'ADMIN') {
          response.status(200).json({ data: { id: existing.id, role: existing.role } });
          return;
        }
        if (existing.role !== 'ADMIN' || existing.authUserId) {
          response.status(409).json({ error: 'An account already exists for the configured email.' });
          return;
        }

        const linked = await prisma.staffAccount.updateMany({
          where: { id: existing.id, authUserId: null },
          data: { authUserId: identity.authUserId },
        });
        if (linked.count !== 1) {
          response.status(409).json({ error: 'Administrator setup has already been completed.' });
          return;
        }
        response.status(200).json({ data: { id: existing.id, role: 'ADMIN' } });
        return;
      }

      const account = await prisma.$transaction(
        async (transaction) => {
          const administratorCount = await transaction.staffAccount.count({
            where: { role: 'ADMIN' },
          });
          if (administratorCount > 0) {
            return null;
          }
          return transaction.staffAccount.create({
            data: {
              authUserId: identity.authUserId,
              email: identity.email,
              fullName: identity.name,
              role: 'ADMIN',
            },
            select: { id: true, role: true },
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
      );

      if (!account) {
        response.status(409).json({ error: 'Administrator setup has already been completed.' });
        return;
      }
      response.status(201).json({ data: account });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        response.status(409).json({ error: 'Administrator setup has already been completed.' });
        return;
      }
      next(error);
    }
  }
);

staffRouter.post(
  '/officers/claim-invitation',
  databaseRateLimit('claim-officer-invitation', 5),
  requireIdentity,
  async (request, response, next) => {
    const identity = response.locals.identity;
    const parsed = invitationSchema.safeParse(request.body);
    if (!identity) {
      response.status(401).json({ error: 'Sign in to claim this staff invitation.' });
      return;
    }
    if (!parsed.success || !isStaffInvitationToken(parsed.data.token)) {
      response.status(400).json({ error: 'A valid one-time staff invitation is required.' });
      return;
    }

    try {
      const prisma = getPrismaClient();
      const existing = await prisma.staffAccount.findUnique({
        where: { authUserId: identity.authUserId },
        select: { role: true },
      });
      if (existing?.role === 'CASE_OFFICER') {
        response.status(200).json({ data: { role: existing.role } });
        return;
      }

      const identifier = staffInvitationIdentifier(identity.email);
      const value = hashStaffInvitationToken(parsed.data.token);
      const now = new Date();
      await prisma.$transaction(async (transaction) => {
        const invitation = await transaction.verification.findFirst({
          where: { identifier, value, expiresAt: { gt: now } },
          select: { id: true },
        });
        if (!invitation) throw new Error('INVITATION_NOT_FOUND');

        const deleted = await transaction.verification.deleteMany({
          where: { id: invitation.id, expiresAt: { gt: now } },
        });
        if (deleted.count !== 1) throw new Error('INVITATION_NOT_FOUND');

        const linked = await transaction.staffAccount.updateMany({
          where: {
            email: identity.email,
            role: 'CASE_OFFICER',
            isActive: true,
            authUserId: null,
          },
          data: { authUserId: identity.authUserId },
        });
        if (linked.count !== 1) throw new Error('STAFF_ACCOUNT_NOT_AVAILABLE');
      });
      response.status(200).json({ data: { role: 'CASE_OFFICER' } });
    } catch (error) {
      if (
        error instanceof Error &&
        (error.message === 'INVITATION_NOT_FOUND' ||
          error.message === 'STAFF_ACCOUNT_NOT_AVAILABLE')
      ) {
        response.status(403).json({ error: 'This staff invitation is invalid or has expired.' });
        return;
      }
      next(error);
    }
  }
);

staffRouter.use(requireIdentity, requireStaff);

staffRouter.get('/me', (_request, response) => {
  const staff = response.locals.staff;
  if (!staff) {
    response.status(401).json({ error: 'A verified staff identity is required.' });
    return;
  }
  response.status(200).json({
    data: {
      id: staff.id,
      email: staff.email,
      fullName: staff.name,
      role: staff.role,
      department: staff.department,
    },
  });
});

staffRouter.get('/officers', requireAdmin, async (_request, response, next) => {
  try {
    const officers = await getPrismaClient().staffAccount.findMany({
      where: { role: 'CASE_OFFICER', isActive: true },
      orderBy: { fullName: 'asc' },
      select: { id: true, email: true, fullName: true, department: true, authUserId: true },
    });
    response.status(200).json({
      data: officers.map(({ authUserId, ...officer }) => ({
        ...officer,
        hasAccount: Boolean(authUserId),
      })),
    });
  } catch (error) {
    next(error);
  }
});

staffRouter.get('/audit-log', requireAdmin, async (_request, response, next) => {
  try {
    const activity = await getPrismaClient().caseActivity.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: {
        id: true,
        actor: true,
        action: true,
        detail: true,
        createdAt: true,
        report: { select: { reference: true } },
      },
    });
    response.status(200).json({
      data: activity.map((item) => ({
        id: item.id,
        timestamp: item.createdAt,
        caseReference: item.report.reference,
        actor: item.actor,
        eventType: item.action,
        summary: item.detail,
      })),
    });
  } catch (error) {
    next(error);
  }
});

staffRouter.post('/officers', requireAdmin, async (request, response, next) => {
  const parsed = staffAccountSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json(validationError(parsed.error.issues));
    return;
  }

  try {
    const prisma = getPrismaClient();
    const invitationToken = createStaffInvitationToken();
    const officer = await prisma.$transaction(async (transaction) => {
      const createdOfficer = await transaction.staffAccount.create({
        data: { ...parsed.data, role: 'CASE_OFFICER' },
        select: { id: true, email: true, fullName: true, department: true },
      });
      await transaction.verification.create({
        data: {
          id: randomUUID(),
          identifier: staffInvitationIdentifier(createdOfficer.email),
          value: hashStaffInvitationToken(invitationToken),
          expiresAt: new Date(Date.now() + STAFF_INVITATION_TTL_MS),
        },
      });
      return createdOfficer;
    });
    response.status(201).json({ data: { ...officer, invitationToken } });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      response.status(409).json({ error: 'A staff account already exists for this email.' });
      return;
    }
    next(error);
  }
});

staffRouter.post(
  '/officers/:officerId/invitation',
  requireAdmin,
  databaseRateLimit('rotate-officer-invitation', 10),
  async (request, response, next) => {
    try {
      const prisma = getPrismaClient();
      const invitationToken = createStaffInvitationToken();
      const officer = await prisma.staffAccount.findFirst({
        where: {
          id: request.params.officerId,
          role: 'CASE_OFFICER',
          isActive: true,
          authUserId: null,
        },
        select: { id: true, email: true },
      });
      if (!officer) {
        response.status(404).json({ error: 'An unclaimed active case officer was not found.' });
        return;
      }

      await prisma.$transaction(async (transaction) => {
        await transaction.verification.deleteMany({
          where: { identifier: staffInvitationIdentifier(officer.email) },
        });
        await transaction.verification.create({
          data: {
            id: randomUUID(),
            identifier: staffInvitationIdentifier(officer.email),
            value: hashStaffInvitationToken(invitationToken),
            expiresAt: new Date(Date.now() + STAFF_INVITATION_TTL_MS),
          },
        });
      });
      response.status(200).json({ data: { invitationToken } });
    } catch (error) {
      next(error);
    }
  }
);

staffRouter.get('/cases', async (_request, response, next) => {
  const staff = response.locals.staff;
  if (!staff) {
    response.status(401).json({ error: 'A verified staff identity is required.' });
    return;
  }

  try {
    const reports = await getPrismaClient().report.findMany({
      where: staffCaseScope(staff),
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        reference: true,
        category: true,
        platform: true,
        incidentDate: true,
        incidentTime: true,
        description: true,
        isOngoing: true,
        status: true,
        assignedReviewer: true,
        assignedOfficerId: true,
        assignedAt: true,
        reporterAlias: true,
        reporterPreferredContact: true,
        reporterContactDetail: true,
        involvedHandle: true,
        safetyGuidanceRequested: true,
        createdAt: true,
        updatedAt: true,
        notes: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            author: true,
            role: true,
            content: true,
            isInternal: true,
            createdAt: true,
          },
        },
        evidence: {
          orderBy: { uploadedAt: 'asc' },
          select: {
            id: true,
            originalName: true,
            sizeBytes: true,
            mimeType: true,
            sha256: true,
            uploadedAt: true,
          },
        },
        activity: {
          orderBy: { createdAt: 'asc' },
          select: { id: true, actor: true, action: true, detail: true, createdAt: true },
        },
        assignedOfficer: {
          select: { id: true, fullName: true, email: true, department: true },
        },
      },
    });
    response.status(200).json({ data: reports });
  } catch (error) {
    next(error);
  }
});

staffRouter.get('/cases/:reference', async (request, response, next) => {
  const staff = response.locals.staff;
  if (!staff) {
    response.status(401).json({ error: 'A verified staff identity is required.' });
    return;
  }

  try {
    const report = await getPrismaClient().report.findFirst({
      where: { reference: request.params.reference, ...staffCaseScope(staff) },
      include: {
        assignedOfficer: {
          select: { id: true, fullName: true, email: true, department: true },
        },
        notes: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            author: true,
            role: true,
            content: true,
            isInternal: true,
            createdAt: true,
          },
        },
        evidence: {
          orderBy: { uploadedAt: 'asc' },
          select: {
            id: true,
            originalName: true,
            sizeBytes: true,
            mimeType: true,
            sha256: true,
            uploadedAt: true,
          },
        },
        activity: {
          orderBy: { createdAt: 'asc' },
          select: { id: true, actor: true, action: true, detail: true, createdAt: true },
        },
      },
    });
    if (!report) {
      response.status(404).json({ error: 'Case not found or not assigned to this account.' });
      return;
    }
    response.status(200).json({
      data: {
        ...report,
        evidence: report.evidence.map((item) => ({
          ...item,
          sizeBytes: Number(item.sizeBytes),
        })),
      },
    });
  } catch (error) {
    next(error);
  }
});

staffRouter.get('/cases/:reference/evidence/:evidenceId', async (request, response, next) => {
  const staff = response.locals.staff;
  if (!staff) {
    response.status(401).json({ error: 'A verified staff identity is required.' });
    return;
  }

  try {
    const report = await getPrismaClient().report.findFirst({
      where: { reference: request.params.reference, ...staffCaseScope(staff) },
      select: { id: true },
    });
    if (!report) {
      response.status(404).json({ error: 'Case not found or not assigned to this account.' });
      return;
    }

    const evidence = await getPrismaClient().evidence.findFirst({
      where: { id: request.params.evidenceId, reportId: report.id },
      select: { storageKey: true, mimeType: true },
    });
    if (!evidence) {
      response.status(404).json({ error: 'Evidence file not found.' });
      return;
    }
    if (!['image/png', 'image/jpeg', 'application/pdf'].includes(evidence.mimeType)) {
      response.status(415).json({ error: 'This evidence file type cannot be previewed.' });
      return;
    }

    const file = await readEvidence(evidence.storageKey);
    response
      .status(200)
      .set({
        'Content-Type': evidence.mimeType,
        'Content-Length': file.body.byteLength,
        'Content-Disposition': 'inline',
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      })
      .send(file.body);
  } catch (error) {
    next(error);
  }
});

staffRouter.patch('/cases/:reference', async (request, response, next) => {
  const staff = response.locals.staff;
  if (!staff) {
    response.status(401).json({ error: 'A verified staff identity is required.' });
    return;
  }

  const parsed = caseUpdateSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json(validationError(parsed.error.issues));
    return;
  }
  if (staff.role !== 'ADMIN' && parsed.data.assignedOfficerId !== undefined) {
    response.status(403).json({ error: 'Only administrators can change case assignments.' });
    return;
  }

  try {
    const prisma = getPrismaClient();
    const report = await prisma.report.findFirst({
      where: { reference: request.params.reference, ...staffCaseScope(staff) },
      select: {
        id: true,
        reference: true,
        status: true,
        assignedOfficerId: true,
        assignedReviewer: true,
      },
    });
    if (!report) {
      response.status(404).json({ error: 'Case not found or not assigned to this account.' });
      return;
    }
    if (
      staff.role === 'CASE_OFFICER' &&
      parsed.data.status !== undefined &&
      parsed.data.status !== report.status &&
      !allowedOfficerTransitions[report.status].includes(parsed.data.status)
    ) {
      response.status(400).json({ error: 'That case status transition is not permitted.' });
      return;
    }

    let assignedOfficer: { id: string; fullName: string } | null | undefined;
    if (parsed.data.assignedOfficerId) {
      assignedOfficer = await prisma.staffAccount.findFirst({
        where: {
          id: parsed.data.assignedOfficerId,
          role: 'CASE_OFFICER',
          isActive: true,
        },
        select: { id: true, fullName: true },
      });
      if (!assignedOfficer) {
        response.status(400).json({ error: 'The selected case officer is not active.' });
        return;
      }
    }

    const statusChanged = parsed.data.status !== undefined && parsed.data.status !== report.status;
    const assignmentChanged =
      parsed.data.assignedOfficerId !== undefined &&
      parsed.data.assignedOfficerId !== report.assignedOfficerId;
    const newReviewer =
      parsed.data.assignedOfficerId === null
        ? 'Unassigned'
        : assignedOfficer?.fullName ?? report.assignedReviewer;
    const updated = await prisma.$transaction(async (transaction) => {
      const result = await transaction.report.update({
        where: { id: report.id },
        data: {
          ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
          ...(parsed.data.assignedOfficerId !== undefined
            ? {
                assignedOfficerId: parsed.data.assignedOfficerId,
                assignedReviewer: newReviewer,
                assignedAt: parsed.data.assignedOfficerId ? new Date() : null,
              }
            : {}),
        },
        select: {
          id: true,
          reference: true,
          status: true,
          assignedReviewer: true,
          assignedOfficerId: true,
          assignedAt: true,
          updatedAt: true,
        },
      });

      if (statusChanged) {
        await transaction.caseActivity.create({
          data: {
            reportId: report.id,
            actor: staff.name,
            action: 'STATUS_UPDATED',
            detail: `Status changed from ${report.status} to ${parsed.data.status}.`,
          },
        });
      }
      if (assignmentChanged) {
        await transaction.caseActivity.create({
          data: {
            reportId: report.id,
            actor: staff.name,
            action: 'ASSIGNMENT_UPDATED',
            detail: `Case assigned to ${newReviewer}.`,
          },
        });
        if (assignedOfficer) {
          await transaction.staffNotification.create({
            data: {
              staffAccountId: assignedOfficer.id,
              reportId: report.id,
              type: 'NEW_ASSIGNMENT',
              title: 'New case assignment',
              message: `Case ${report.reference} was assigned to you.`,
            },
          });
        }
      }
      return result;
    });

    response.status(200).json({ data: updated });
  } catch (error) {
    next(error);
  }
});

staffRouter.post('/cases/:reference/notes', async (request, response, next) => {
  const staff = response.locals.staff;
  if (!staff) {
    response.status(401).json({ error: 'A verified staff identity is required.' });
    return;
  }

  const parsed = caseNoteSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json(validationError(parsed.error.issues));
    return;
  }
  if (!parsed.data.isInternal && staff.role !== 'ADMIN') {
    response.status(403).json({ error: 'Only administrators can add reporter-visible updates.' });
    return;
  }

  try {
    const prisma = getPrismaClient();
    const report = await prisma.report.findFirst({
      where: { reference: request.params.reference, ...staffCaseScope(staff) },
      select: { id: true, reference: true },
    });
    if (!report) {
      response.status(404).json({ error: 'Case not found or not assigned to this account.' });
      return;
    }

    const note = await prisma.$transaction(async (transaction) => {
      const created = await transaction.caseNote.create({
        data: {
          reportId: report.id,
          author: staff.name,
          role: staff.role === 'ADMIN' ? 'Administrator' : 'Case Officer',
          content: parsed.data.content,
          isInternal: parsed.data.isInternal,
        },
        select: {
          id: true,
          author: true,
          role: true,
          content: true,
          isInternal: true,
          createdAt: true,
        },
      });
      await transaction.caseActivity.create({
        data: {
          reportId: report.id,
          actor: staff.name,
          action: parsed.data.isInternal ? 'INTERNAL_NOTE_ADDED' : 'REPORTER_UPDATE_ADDED',
          detail: parsed.data.isInternal ? 'An internal case note was added.' : 'A reporter update was added.',
        },
      });
      return created;
    });
    response.status(201).json({ data: note });
  } catch (error) {
    next(error);
  }
});

staffRouter.get('/notifications', async (_request, response, next) => {
  const staff = response.locals.staff;
  if (!staff) {
    response.status(401).json({ error: 'A verified staff identity is required.' });
    return;
  }

  try {
    const notifications = await getPrismaClient().staffNotification.findMany({
      where: { staffAccountId: staff.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        type: true,
        title: true,
        message: true,
        createdAt: true,
        readAt: true,
        report: { select: { reference: true } },
      },
    });
    response.status(200).json({ data: notifications });
  } catch (error) {
    next(error);
  }
});

staffRouter.patch('/notifications/:id/read', async (request, response, next) => {
  const staff = response.locals.staff;
  if (!staff) {
    response.status(401).json({ error: 'A verified staff identity is required.' });
    return;
  }

  try {
    const updated = await getPrismaClient().staffNotification.updateMany({
      where: { id: request.params.id, staffAccountId: staff.id, readAt: null },
      data: { readAt: new Date() },
    });
    if (updated.count === 0) {
      response.status(404).json({ error: 'Notification not found or already read.' });
      return;
    }
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});
