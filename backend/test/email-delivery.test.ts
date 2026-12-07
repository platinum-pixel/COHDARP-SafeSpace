import assert from 'node:assert/strict';
import { it } from 'node:test';

it('sends Resend verification codes through HTTPS using the configured API key', async () => {
  const envKeys = [
    'NODE_ENV',
    'SMTP_HOST',
    'SMTP_PORT',
    'SMTP_SECURE',
    'SMTP_USER',
    'SMTP_PASSWORD',
    'SMTP_FROM',
  ] as const;
  const previousEnv = new Map(envKeys.map((key) => [key, process.env[key]]));
  const originalFetch = globalThis.fetch;
  let requestUrl = '';
  let requestInit: RequestInit | undefined;

  process.env.NODE_ENV = 'test';
  process.env.SMTP_HOST = 'smtp.resend.com';
  process.env.SMTP_PORT = '587';
  process.env.SMTP_SECURE = 'false';
  process.env.SMTP_USER = 'resend';
  process.env.SMTP_PASSWORD = 're_test_api_key';
  process.env.SMTP_FROM = 'SafeSpace <noreply@example.test>';

  globalThis.fetch = async (input, init) => {
    requestUrl = String(input);
    requestInit = init;
    return new Response(JSON.stringify({ id: 'email_test_id' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  try {
    const { sendAuthenticationCode } = await import('../src/lib/email.js');
    await sendAuthenticationCode('recipient@example.test', '123456', 'email-verification');

    assert.equal(requestUrl, 'https://api.resend.com/emails');
    assert.equal(requestInit?.method, 'POST');
    assert.equal(new Headers(requestInit?.headers).get('authorization'), 'Bearer re_test_api_key');
    assert.deepEqual(JSON.parse(String(requestInit?.body)), {
      from: 'SafeSpace <noreply@example.test>',
      to: ['recipient@example.test'],
      subject: 'Verify your SafeSpace email',
      text: 'Your SafeSpace email verification code is 123456. It expires in 5 minutes.',
    });
  } finally {
    globalThis.fetch = originalFetch;
    for (const [key, value] of previousEnv) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
