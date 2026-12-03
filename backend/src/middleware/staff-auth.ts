import { createRemoteJWKSet, errors, jwtVerify } from 'jose';
import type { NextFunction, Request, Response } from 'express';
import { config } from '../config.js';
import { getPrismaClient } from '../lib/prisma.js';

export interface AuthenticatedIdentity {
  authUserId: string;
  email: string;
  name: string;
}

export interface AuthenticatedStaff extends AuthenticatedIdentity {
  id: string;
  role: 'ADMIN' | 'CASE_OFFICER';
  department: string | null;
}

declare global {
  namespace Express {
    interface Locals {
      identity?: AuthenticatedIdentity;
      staff?: AuthenticatedStaff;
    }
  }
}

let remoteJwks: ReturnType<typeof createRemoteJWKSet> | undefined;
let configuredJwksUrl: string | undefined;

function getRemoteJwks() {
  if (!config.betterAuthBaseUrl || !config.betterAuthJwksUrl) {
    return null;
  }

  if (configuredJwksUrl !== config.betterAuthJwksUrl) {
    remoteJwks = createRemoteJWKSet(new URL(config.betterAuthJwksUrl));
    configuredJwksUrl = config.betterAuthJwksUrl;
  }

  return remoteJwks;
}

export async function requireIdentity(
  request: Request,
  response: Response,
  next: NextFunction
) {
  const jwks = getRemoteJwks();
  if (!jwks || !config.betterAuthBaseUrl) {
    response.status(503).json({ error: 'Staff authentication is not configured.' });
    return;
  }

  const authorization = request.header('authorization');
  const token = authorization?.match(/^Bearer ([A-Za-z0-9._-]+)$/)?.[1];
  if (!token) {
    response.status(401).json({ error: 'A valid staff access token is required.' });
    return;
  }

  try {
    const authOrigin = new URL(config.betterAuthBaseUrl).origin;
    const { payload } = await jwtVerify(token, jwks, {
      algorithms: ['EdDSA'],
      issuer: authOrigin,
      audience: authOrigin,
    });
    if (
      typeof payload.sub !== 'string' ||
      typeof payload.email !== 'string' ||
      payload.emailVerified !== true
    ) {
      response.status(401).json({ error: 'A verified email account is required.' });
      return;
    }

    response.locals.identity = {
      authUserId: payload.sub,
      email: payload.email.toLowerCase(),
      name: typeof payload.name === 'string' ? payload.name : payload.email,
    };
    next();
  } catch (error) {
    if (error instanceof errors.JOSEError) {
      response.status(401).json({ error: 'The staff access token is invalid or expired.' });
      return;
    }
    next(error);
  }
}

export async function requireStaff(
  _request: Request,
  response: Response,
  next: NextFunction
) {
  const identity = response.locals.identity;
  if (!identity) {
    response.status(401).json({ error: 'A verified staff identity is required.' });
    return;
  }

  try {
    const prisma = getPrismaClient();
    let account = await prisma.staffAccount.findUnique({
      where: { authUserId: identity.authUserId },
    });

    if (!account) {
      await prisma.staffAccount.updateMany({
        where: {
          email: identity.email,
          authUserId: null,
          isActive: true,
        },
        data: { authUserId: identity.authUserId },
      });
      account = await prisma.staffAccount.findUnique({
        where: { authUserId: identity.authUserId },
      });
    }

    if (!account || !account.isActive || account.email.toLowerCase() !== identity.email) {
      response.status(403).json({ error: 'This account is not authorized as staff.' });
      return;
    }

    response.locals.staff = {
      ...identity,
      id: account.id,
      name: account.fullName,
      role: account.role,
      department: account.department,
    };
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAdmin(
  _request: Request,
  response: Response,
  next: NextFunction
) {
  if (response.locals.staff?.role !== 'ADMIN') {
    response.status(403).json({ error: 'Administrator access is required.' });
    return;
  }
  next();
}
