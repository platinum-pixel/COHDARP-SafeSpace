import { StaffAuthGate } from '../../components/auth/StaffAuthGate';
import type { AppPath } from '../../types';

type AuthResult = { ok: boolean; error?: string; accountCreated?: boolean };

interface AdminAuthGateProps {
  onAuthenticate: (email: string, password: string, token?: string) => Promise<AuthResult>;
  onRegister: (email: string, name: string, password: string, token?: string) => Promise<AuthResult>;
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
