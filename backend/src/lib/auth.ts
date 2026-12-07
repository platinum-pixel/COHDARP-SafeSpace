import { betterAuth } from 'better-auth';
import { jwt } from 'better-auth/plugins';
import { Pool } from 'pg';
import { config } from '../config.js';
import { getPrismaClient } from './prisma.js';
import {
  hashStaffInvitationToken,
  isStaffInvitationToken,
  STAFF_INVITATION_HEADER,
  staffInvitationIdentifier,
  secureTokenEquals,
} from './staff-invitations.js';

/**
 * Ensures the database connection string requires TLS for remote hosts.
 * Neon and most managed Postgres providers reject unencrypted connections,
 * so better-auth's raw `pg` Pool (which does not use Prisma's Neon adapter)
 * must explicitly request SSL when the connection string omits it.
 */
function withRequiredSsl(connectionString: string | undefined): string | undefined {
  if (!connectionString) return connectionString;
  try {
    const url = new URL(connectionString);
    const isLocalHost =
      url.hostname === 'localhost' ||
      url.hostname === '127.0.0.1' ||
      url.hostname === '::1';
    if (isLocalHost) return connectionString;

    const hasSslMode = url.searchParams.has('sslmode');
    if (!hasSslMode) {
      url.searchParams.set('sslmode', 'verify-full');
    } else if (url.searchParams.get('sslmode') !== 'verify-full') {
      url.searchParams.set('sslmode', 'verify-full');
    }
    return url.toString();
  } catch {
    return connectionString;
  }
}

function createAuthInstance() {
  return betterAuth({
    appName: 'COHDARP SafeSpace',
    baseURL: config.betterAuthBaseUrl,
    basePath: '/api/auth',
    secret: config.betterAuthSecret,
    database: new Pool({
      connectionString: withRequiredSsl(config.databaseUrl),
      max: 5,
    }),
    trustedOrigins: config.webOrigins,
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
    },
    user: {
      validateUserInfo: async ({ user, source }, context) => {
        if (source.action !== 'create-user') return;

        const email = user.email?.toLowerCase();
        if (!email) return { error: 'invalid_email', message: 'A valid email is required.' };

        const invitation = context.request?.headers.get(STAFF_INVITATION_HEADER) ?? '';
        if (email === config.initialAdminEmail) {
          if (
            !config.initialAdminBootstrapSecret ||
            !secureTokenEquals(invitation, config.initialAdminBootstrapSecret)
          ) {
            return {
              error: 'admin_setup_token_required',
              message: 'A valid initial administrator setup token is required.',
            };
          }
          return;
        }

        const staffAccount = await getPrismaClient().staffAccount.findUnique({
          where: { email },
          select: { role: true, isActive: true, authUserId: true },
        });
        if (
          staffAccount?.role === 'CASE_OFFICER' &&
          staffAccount.isActive &&
          !staffAccount.authUserId
        ) {
          if (!isStaffInvitationToken(invitation)) {
            return {
              error: 'staff_invitation_required',
              message: 'A valid one-time staff invitation is required.',
            };
          }
          const invite = await getPrismaClient().verification.findFirst({
            where: {
              identifier: staffInvitationIdentifier(email),
              value: hashStaffInvitationToken(invitation),
              expiresAt: { gt: new Date() },
            },
            select: { id: true },
          });
          if (!invite) {
            return {
              error: 'staff_invitation_required',
              message: 'A valid one-time staff invitation is required.',
            };
          }
        }
      },
    },
    plugins: [
      jwt({
        jwks: { keyPairConfig: { alg: 'EdDSA', crv: 'Ed25519' } },
        jwt: {
          issuer: config.betterAuthBaseUrl,
          audience: config.betterAuthBaseUrl,
        },
      }),
    ],
    advanced: {
      useSecureCookies: config.nodeEnv === 'production',
      ipAddress: {
        ipAddressHeaders: ['x-safespace-client-ip'],
      },
    },
    session: {
      expiresIn: 60 * 60 * 8,
      updateAge: 60 * 60,
    },
  });
}

type AuthInstance = ReturnType<typeof createAuthInstance>;
let authInstance: AuthInstance | undefined;

export function getAuth(): AuthInstance {
  if (authInstance) return authInstance;

  if (
    !config.databaseUrl ||
    !config.betterAuthBaseUrl ||
    !config.betterAuthSecret ||
    !config.betterAuthJwksUrl
  ) {
    throw new Error(
      'Better Auth requires DATABASE_URL, BETTER_AUTH_BASE_URL, BETTER_AUTH_JWKS_URL, and BETTER_AUTH_SECRET.'
    );
  }

  authInstance = createAuthInstance();
  return authInstance;
}

export const auth = getAuth();
