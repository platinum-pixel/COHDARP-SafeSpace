import { resolveApiBaseUrl } from '../../../../../src/lib/api-url';

const apiBaseUrl = resolveApiBaseUrl(
  process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL,
  process.env.NODE_ENV === 'production'
);

async function proxyAuthenticationRequest(request: Request) {
  const incomingUrl = new URL(request.url);
  const authPath = incomingUrl.pathname.replace(/^\/api\/auth/, '');
  const targetUrl = `${apiBaseUrl}/auth${authPath}${incomingUrl.search}`;
  const headers = new Headers(request.headers);
  headers.delete('host');
  headers.delete('content-length');

  let response: Response;
  try {
    response = await fetch(targetUrl, {
      method: request.method,
      headers,
      ...(request.method === 'GET' || request.method === 'HEAD'
        ? {}
        : { body: await request.arrayBuffer() }),
      redirect: 'manual',
      signal: AbortSignal.timeout(15_000),
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === 'TimeoutError';
    return Response.json(
      {
        message: timedOut
          ? 'The authentication service timed out. Please try again shortly.'
          : 'The authentication service is unavailable. Please try again shortly.',
        code: timedOut ? 'AUTH_API_TIMEOUT' : 'AUTH_API_UNAVAILABLE',
      },
      { status: timedOut ? 504 : 502 }
    );
  }
  const responseHeaders = new Headers(response.headers);
  const setCookies = response.headers.getSetCookie();
  responseHeaders.delete('content-encoding');
  responseHeaders.delete('content-length');
  responseHeaders.delete('set-cookie');
  for (const cookie of setCookies) {
    responseHeaders.append('set-cookie', cookie);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: responseHeaders,
  });
}

export const GET = proxyAuthenticationRequest;
export const POST = proxyAuthenticationRequest;
export const PUT = proxyAuthenticationRequest;
export const DELETE = proxyAuthenticationRequest;
export const PATCH = proxyAuthenticationRequest;
