import { betterAuth } from 'better-auth';
import { emailOTP, jwt, twoFactor } from 'better-auth/plugins';
import { Pool } from 'pg';
import { sendAuthenticationCode } from './email.js';
import { config } from '../config.js';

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
      requireEmailVerification: true,
    },
    disabledPaths: ['/sign-in/email-otp'],
    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({
            data: { ...user, twoFactorEnabled: true },
          }),
        },
      },
    },
    plugins: [
      emailOTP({
        overrideDefaultEmailVerification: true,
        sendVerificationOnSignUp: true,
        expiresIn: 300,
        allowedAttempts: 5,
        storeOTP: 'hashed',
        async sendVerificationOTP({ email, otp, type }) {
          if (type !== 'email-verification') {
            throw new Error('Only email verification OTP delivery is enabled.');
          }
          await sendAuthenticationCode(email, otp, 'email-verification');
        },
      }),
      twoFactor({
        otpOptions: {
          allowedAttempts: 5,
          period: 10,
          storeOTP: 'hashed',
          async sendOTP({ user, otp }) {
            await sendAuthenticationCode(user.email, otp, 'two-factor');
          },
        },
      }),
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
