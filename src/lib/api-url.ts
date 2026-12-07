export const DEFAULT_PRODUCTION_API_BASE_URL =
  'https://cohdarp-safespace-1.onrender.com/api';

const LOCAL_API_BASE_URL = 'http://localhost:4000/api';
const LOOPBACK_HOSTNAMES = new Set(['localhost', '127.0.0.1', '0.0.0.0', '[::1]']);

export function resolveApiBaseUrl(
  configuredUrl: string | undefined,
  isProduction: boolean
): string {
  const configured = configuredUrl?.trim();
  if (!isProduction) return (configured || LOCAL_API_BASE_URL).replace(/\/+$/, '');
  if (!configured) return DEFAULT_PRODUCTION_API_BASE_URL;

  let url: URL;
  try {
    url = new URL(configured);
  } catch {
    throw new Error('The configured API base URL must be an absolute URL.');
  }

  if (LOOPBACK_HOSTNAMES.has(url.hostname)) return DEFAULT_PRODUCTION_API_BASE_URL;
  return configured.replace(/\/+$/, '');
}
