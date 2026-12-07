import { createAuthClient } from 'better-auth/react';
import { emailOTPClient, jwtClient, twoFactorClient } from 'better-auth/client/plugins';
import { API_CONFIG } from './api';

export const authClient = createAuthClient({
  baseURL: API_CONFIG.IS_PRODUCTION ? undefined : `${API_CONFIG.BASE_URL}/auth`,
  plugins: [emailOTPClient(), twoFactorClient(), jwtClient()],
});
