import { StaffAuthGate } from '../../components/auth/StaffAuthGate';
import type { AppPath } from '../../types';

type AuthResult = { ok: boolean; error?: string; requiresOtp?: boolean };

interface AdminAuthGateProps {
  onAuthenticate: (email: string, password: string) => Promise<AuthResult>;
  onRegister: (email: string, name: string, password: string) => Promise<AuthResult>;
  onVerifyEmail: (email: string, otp: string) => Promise<AuthResult>;
  onResendVerificationEmail: (email: string) => Promise<AuthResult>;
  onVerifySignIn: (otp: string) => Promise<AuthResult>;
  onNavigatePublic: (path?: AppPath) => void;
}

export function AdminAuthGate(props: AdminAuthGateProps) {
  return (
    <StaffAuthGate
      {...props}
      role="ADMIN"
      title="Administrator Sign-In"
    />
  );
}
