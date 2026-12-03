import { createAuthClient } from 'better-auth/react';
import { emailOTPClient, jwtClient, twoFactorClient } from 'better-auth/client/plugins';

export const authClient = createAuthClient({
  plugins: [emailOTPClient(), twoFactorClient(), jwtClient()],
});
