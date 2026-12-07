import { StaffAuthGate } from '../../components/auth/StaffAuthGate';
import type { AppPath } from '../../types';

type AuthResult = { ok: boolean; error?: string; requiresOtp?: boolean };

interface UserAuthGateProps {
  onAuthenticate: (email: string, password: string) => Promise<AuthResult>;
  onRegister: (email: string, name: string, password: string) => Promise<AuthResult>;
  onVerifyEmail: (email: string, otp: string) => Promise<AuthResult>;
  onResendVerificationEmail: (email: string) => Promise<AuthResult>;
  onVerifySignIn: (otp: string) => Promise<AuthResult>;
  onNavigatePublic: (path?: AppPath) => void;
}

export function UserAuthGate(props: UserAuthGateProps) {
  return (
    <StaffAuthGate
      {...props}
      role="USER"
      title="Reporter Sign In"
      initialMode="sign-up"
      createAccountLabel="Create an account"
      description="Sign in to access your saved reports and evidence. New here? Create an account to track submissions over time."
    />
  );
}
