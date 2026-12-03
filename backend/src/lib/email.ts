import nodemailer from 'nodemailer';
import { config } from '../config.js';

let transporter: ReturnType<typeof nodemailer.createTransport> | undefined;

export async function sendAuthenticationCode(
  email: string,
  code: string,
  purpose: 'email-verification' | 'two-factor'
) {
  if (!config.smtpHost || !config.smtpPort || !config.smtpFrom) {
    throw new Error(
      'Email delivery is not configured. Set SMTP_HOST, SMTP_PORT, and SMTP_FROM on the API.'
    );
  }

  transporter ??= nodemailer.createTransport({
    host: config.smtpHost,
    port: config.smtpPort,
    secure: config.smtpSecure,
    ...(config.smtpUser && config.smtpPassword
      ? { auth: { user: config.smtpUser, pass: config.smtpPassword } }
      : {}),
  });

  const isSignup = purpose === 'email-verification';
  await transporter.sendMail({
    from: config.smtpFrom,
    to: email,
    subject: isSignup ? 'Verify your SafeSpace email' : 'Your SafeSpace sign-in code',
    text: isSignup
      ? `Your SafeSpace email verification code is ${code}. It expires in 5 minutes.`
      : `Your SafeSpace sign-in code is ${code}. It expires in 10 minutes.`,
  });
}
