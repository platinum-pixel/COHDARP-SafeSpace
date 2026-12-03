const apiBaseUrl = (
  process.env.API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  'http://localhost:4000/api'
).replace(/\/+$/, '');

async function proxyAuthenticationRequest(request: Request) {
  const incomingUrl = new URL(request.url);
  const authPath = incomingUrl.pathname.replace(/^\/api\/auth/, '');
  const targetUrl = `${apiBaseUrl}/auth${authPath}${incomingUrl.search}`;
  const headers = new Headers(request.headers);
  headers.delete('host');
  headers.delete('content-length');

  const response = await fetch(targetUrl, {
    method: request.method,
    headers,
    ...(request.method === 'GET' || request.method === 'HEAD'
      ? {}
      : { body: await request.arrayBuffer() }),
    redirect: 'manual',
  });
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
