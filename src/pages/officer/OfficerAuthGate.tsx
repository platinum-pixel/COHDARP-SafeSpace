import { StaffAuthGate } from '../../components/auth/StaffAuthGate';
import type { AppPath } from '../../types';

type AuthResult = { ok: boolean; error?: string; requiresOtp?: boolean };

interface OfficerAuthGateProps {
  onAuthenticate: (email: string, password: string) => Promise<AuthResult>;
  onRegister: (email: string, name: string, password: string) => Promise<AuthResult>;
  onVerifyEmail: (email: string, otp: string) => Promise<AuthResult>;
  onResendVerificationEmail: (email: string) => Promise<AuthResult>;
  onVerifySignIn: (otp: string) => Promise<AuthResult>;
  onNavigatePublic: (path?: AppPath) => void;
}

export function OfficerAuthGate(props: OfficerAuthGateProps) {
  return (
    <StaffAuthGate
      {...props}
      role="CASE_OFFICER"
      title="Case Officer Sign-In"
    />
  );
}
