import { betterAuth } from 'better-auth';
import { emailOTP, jwt, twoFactor } from 'better-auth/plugins';
import { Pool } from 'pg';
import { sendAuthenticationCode } from './email.js';
import { config } from '../config.js';

function createAuthInstance() {
  return betterAuth({
    appName: 'COHDARP SafeSpace',
    baseURL: config.betterAuthBaseUrl,
    basePath: '/api/auth',
    secret: config.betterAuthSecret,
    database: new Pool({ connectionString: config.databaseUrl, max: 5 }),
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
