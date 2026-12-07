import { AlertCircle, ArrowLeft, Lock } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../ui/Button';
import { FormField } from '../ui/FormField';
import type { AppPath } from '../../types';

type AuthResult = { ok: boolean; error?: string; accountCreated?: boolean };

interface StaffAuthGateProps {
  role: 'ADMIN' | 'CASE_OFFICER' | 'USER';
  title: string;
  onAuthenticate: (email: string, password: string, invitationToken?: string) => Promise<AuthResult>;
  onRegister: (
    email: string,
    name: string,
    password: string,
    invitationToken?: string
  ) => Promise<AuthResult>;
  onNavigatePublic: (path?: AppPath) => void;
  initialMode?: 'sign-in' | 'sign-up';
  workspaceLabel?: string;
  description?: string;
  createAccountLabel?: string;
}

export function StaffAuthGate({
  role,
  title,
  onAuthenticate,
  onRegister,
  onNavigatePublic,
  initialMode = 'sign-in',
  workspaceLabel,
  description,
  createAccountLabel = 'Create a staff account',
}: StaffAuthGateProps) {
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>(initialMode);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [invitationToken, setInvitationToken] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (mode === 'sign-up' && password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (mode === 'sign-up' && role === 'ADMIN' && invitationToken.trim().length < 32) {
      setError('Enter the complete initial administrator setup token.');
      return;
    }
    setBusy(true);
    try {
      const result =
        mode === 'sign-in'
          ? await onAuthenticate(email, password, invitationToken)
          : await onRegister(email, name, password, invitationToken);
      if (!result.ok) {
        setError(result.error || 'Unable to verify this account.');
        if (result.accountCreated) {
          setMode('sign-in');
          setPassword('');
          setMessage('Your account was created. Sign in with the same setup token to finish activation.');
        }
        return;
      }
      if (mode === 'sign-up') {
        setMode('sign-in');
        setPassword('');
        setInvitationToken('');
        setMessage('Account created. Sign in with your email and password.');
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to complete sign-in.');
    } finally {
      setBusy(false);
    }
  };

  const heading =
    mode === 'sign-up'
      ? role === 'USER'
        ? 'Create your account'
        : 'Create a staff account'
      : title;

  const resolvedWorkspaceLabel =
    workspaceLabel ??
    (role === 'ADMIN'
      ? 'Administrator Workspace'
      : role === 'CASE_OFFICER'
        ? 'Case Officer Workspace'
        : 'Reporter Dashboard');

  const resolvedDescription =
    description ??
    'Sign in with your email and password. Staff access requires administrator authorization.';

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex flex-col justify-center items-center px-4 py-12 text-[#172033]">
      <div className="w-full max-w-md space-y-5">
        <button
          type="button"
          onClick={() => onNavigatePublic('/')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#667085] hover:text-[#174EA6] cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Return to Public Website</span>
        </button>

        <div className="animate-section-enter bg-white rounded-2xl border border-[#E5E9F0] p-7 sm:p-8 shadow-[0_12px_36px_rgba(11,31,69,0.06)] space-y-6">
          <div className="flex items-start gap-3.5">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#0B1F45] shrink-0">
              <img
                src="/assets/cohdarp-logo.png"
                alt=""
                className="w-8 h-8 rounded-lg object-cover"
                aria-hidden="true"
              />
            </span>
            <div>
              <p className="text-xs font-semibold text-[#174EA6]">
                {resolvedWorkspaceLabel}
              </p>
              <h1 className="font-display text-xl font-semibold tracking-[-0.02em] text-[#0B1F45] mt-0.5">
                {heading}
              </h1>
              <p className="text-xs text-[#667085] mt-1 leading-relaxed">
                {resolvedDescription}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'sign-up' && (
              <FormField id={`${role}-name`} label="Full name" required>
                <input
                  id={`${role}-name`}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  required
                  className="form-control w-full h-10 px-3.5 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
                />
              </FormField>
            )}

            <FormField id={`${role}-email`} label="Email address" required>
              <input
                id={`${role}-email`}
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="username"
                required
                className="form-control w-full h-10 px-3.5 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
              />
            </FormField>

            <FormField
              id={`${role}-password`}
              label="Password"
              required
              helperText={mode === 'sign-up' ? 'Use at least 8 characters.' : undefined}
            >
              <input
                id={`${role}-password`}
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
                minLength={mode === 'sign-up' ? 8 : undefined}
                required
                className="form-control w-full h-10 px-3.5 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
              />
            </FormField>

            {role !== 'USER' && (
              <FormField
                id={`${role}-invitation-token`}
                label={role === 'ADMIN' ? 'Initial admin setup token' : 'One-time staff invitation'}
                required={mode === 'sign-up'}
                helperText={
                  role === 'ADMIN'
                    ? 'Ask the deployment operator for the token configured as INITIAL_ADMIN_BOOTSTRAP_SECRET on the API service.'
                    : 'Ask a SafeSpace administrator to issue or rotate your one-time invitation.'
                }
              >
                <input
                  id={`${role}-invitation-token`}
                  value={invitationToken}
                  onChange={(event) => setInvitationToken(event.target.value)}
                  autoComplete="one-time-code"
                  minLength={role === 'ADMIN' ? 32 : undefined}
                  maxLength={256}
                  required={mode === 'sign-up'}
                  className="form-control w-full h-10 px-3.5 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
                />
              </FormField>
            )}

            {error && (
              <div
                role="alert"
                className="animate-feedback-in flex items-start gap-2 p-3 rounded-lg bg-[#FDF0F0] border border-[#D64545]/35 text-xs text-[#172033]"
              >
                <AlertCircle className="w-4 h-4 text-[#D64545] mt-0.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
            {message && (
              <p role="status" className="text-xs font-medium text-[#16865B]">
                {message}
              </p>
            )}

            <Button type="submit" variant="navy" className="w-full" disabled={busy}>
              <Lock className="w-4 h-4 text-[#F5B800]" aria-hidden="true" />
              <span>
                {busy
                  ? 'Please wait…'
                  : mode === 'sign-up'
                      ? 'Create Account'
                      : 'Sign In'}
              </span>
            </Button>
          </form>

          <button
              type="button"
              onClick={() => {
                setError('');
                setMessage('');
                setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in');
              }}
              className="w-full text-xs font-medium text-[#174EA6] hover:underline"
            >
              {mode === 'sign-in' ? createAccountLabel : 'Back to sign in'}
          </button>
        </div>
      </div>
    </div>
  );
}
