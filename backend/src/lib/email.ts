import nodemailer from 'nodemailer';
import { config } from '../config.js';

let transporter: ReturnType<typeof nodemailer.createTransport> | undefined;

export async function sendAuthenticationCode(
  email: string,
  code: string,
  purpose: 'email-verification' | 'two-factor'
) {
  const isSignup = purpose === 'email-verification';
  const subject = isSignup ? 'Verify your SafeSpace email' : 'Your SafeSpace sign-in code';
  const text = isSignup
    ? `Your SafeSpace email verification code is ${code}. It expires in 5 minutes.`
    : `Your SafeSpace sign-in code is ${code}. It expires in 10 minutes.`;

  try {
    if (!config.smtpFrom) {
      throw new Error('Email delivery is not configured. Set SMTP_FROM on the API.');
    }

    const usesResendApi =
      Boolean(config.resendApiKey) ||
      config.smtpHost?.trim().toLowerCase() === 'smtp.resend.com';

    if (usesResendApi) {
      const resendApiKey = config.resendApiKey ?? config.smtpPassword;
      if (!resendApiKey) {
        throw new Error('Set RESEND_API_KEY to deliver email through Resend HTTPS.');
      }

      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: config.smtpFrom,
          to: [email],
          subject,
          text,
        }),
        signal: AbortSignal.timeout(10_000),
      });

      if (!response.ok) {
        throw new Error(`Resend API returned HTTP ${response.status}.`);
      }

      let result: unknown;
      try {
        result = await response.json();
      } catch {
        throw new Error('Resend API returned an invalid response.');
      }
      if (
        typeof result !== 'object' ||
        result === null ||
        !('id' in result) ||
        typeof result.id !== 'string'
      ) {
        throw new Error('Resend API returned an unexpected response.');
      }
      console.info(`Authentication email accepted by Resend (${purpose}, id ${result.id}).`);
      return;
    }

    if (!config.smtpHost || !config.smtpPort) {
      throw new Error('Email delivery is not configured. Set SMTP_HOST and SMTP_PORT on the API.');
    }

    transporter ??= nodemailer.createTransport({
      host: config.smtpHost,
      port: config.smtpPort,
      secure: config.smtpSecure,
      ...(config.smtpUser && config.smtpPassword
        ? { auth: { user: config.smtpUser, pass: config.smtpPassword } }
        : {}),
    });

    await transporter.sendMail({ from: config.smtpFrom, to: email, subject, text });
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Unknown email delivery error.';
    console.error(`Authentication email delivery failed (${purpose}): ${detail}`);
    throw new Error('Unable to deliver the authentication email. Check the API SMTP settings.');
  }
}
