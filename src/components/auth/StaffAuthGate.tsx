import { AlertCircle, ArrowLeft, Lock } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../ui/Button';
import { FormField } from '../ui/FormField';
import type { AppPath } from '../../types';

type AuthResult = { ok: boolean; error?: string; requiresOtp?: boolean };

interface StaffAuthGateProps {
  role: 'ADMIN' | 'CASE_OFFICER' | 'USER';
  title: string;
  onAuthenticate: (email: string, password: string) => Promise<AuthResult>;
  onRegister: (email: string, name: string, password: string) => Promise<AuthResult>;
  onVerifyEmail: (email: string, otp: string) => Promise<AuthResult>;
  onResendVerificationEmail: (email: string) => Promise<AuthResult>;
  onVerifySignIn: (otp: string) => Promise<AuthResult>;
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
  onVerifyEmail,
  onResendVerificationEmail,
  onVerifySignIn,
  onNavigatePublic,
  initialMode = 'sign-in',
  workspaceLabel,
  description,
  createAccountLabel = 'Create a staff account',
}: StaffAuthGateProps) {
  const [mode, setMode] = useState<
    'sign-in' | 'sign-up' | 'verify-email' | 'verify-sign-in'
  >(initialMode);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      const result =
        mode === 'sign-in'
          ? await onAuthenticate(email, password)
          : mode === 'sign-up'
            ? await onRegister(email, name, password)
            : mode === 'verify-email'
              ? await onVerifyEmail(email, otp)
              : await onVerifySignIn(otp);
      if (!result.ok) {
        setError(result.error || 'Unable to verify this account.');
        return;
      }
      if (mode === 'sign-up') {
        setMode('verify-email');
        setMessage('We requested a verification code. Check your inbox and spam/junk folder.');
      } else if (mode === 'sign-in' && result.requiresOtp) {
        setMode('verify-sign-in');
        setMessage('A sign-in code has been sent to your email.');
      } else if (mode === 'verify-email') {
        setOtp('');
        setPassword('');
        setMode('sign-in');
        setMessage('Email verified. Sign in with your password to receive a sign-in code.');
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to complete sign-in.');
    } finally {
      setBusy(false);
    }
  };

  const handleResendVerificationEmail = async () => {
    setError('');
    setMessage('');
    setBusy(true);
    try {
      const result = await onResendVerificationEmail(email);
      if (!result.ok) {
        setError(
          result.error || 'The email service is temporarily unavailable. Please try again shortly.'
        );
        return;
      }
      setMessage('A new code was requested. Check your inbox and spam/junk folder.');
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : 'The email service is temporarily unavailable. Please try again shortly.'
      );
    } finally {
      setBusy(false);
    }
  };

  const heading =
    mode === 'verify-email'
      ? 'Verify your email'
      : mode === 'verify-sign-in'
        ? 'Verify your sign-in'
        : mode === 'sign-up'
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
    'Sign-in uses verified email accounts. Creating an account does not grant staff access; an administrator must provision case officers.';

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
                readOnly={mode === 'verify-email' || mode === 'verify-sign-in'}
                className="form-control w-full h-10 px-3.5 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
              />
            </FormField>

            {mode === 'verify-email' || mode === 'verify-sign-in' ? (
              <FormField
                id={`${role}-otp`}
                label={mode === 'verify-email' ? 'Email verification code' : 'Sign-in code'}
                required
              >
                <input
                  id={`${role}-otp`}
                  value={otp}
                  onChange={(event) => setOtp(event.target.value)}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  className="form-control w-full h-10 px-3.5 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
                />
              </FormField>
            ) : (
              <FormField id={`${role}-password`} label="Password" required>
                <input
                  id={`${role}-password`}
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
                  minLength={8}
                  required
                  className="form-control w-full h-10 px-3.5 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
                />
              </FormField>
            )}

            {mode === 'sign-in' && (
              <button
                type="button"
                onClick={handleResendVerificationEmail}
                disabled={busy || !email.trim()}
                className="text-xs font-medium text-[#174EA6] hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {busy ? 'Please wait…' : 'Resend verification code'}
              </button>
            )}

            {mode === 'verify-email' && (
              <div className="space-y-2">
                <p className="text-xs text-[#667085]">
                  Enter the code sent to your email to verify the account. You will sign in
                  afterward with your password and a separate one-time code.
                </p>
                <button
                  type="button"
                  onClick={handleResendVerificationEmail}
                  disabled={busy}
                  className="text-xs font-medium text-[#174EA6] hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {busy ? 'Please wait…' : 'Resend verification code'}
                </button>
              </div>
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
                  : mode === 'verify-email' || mode === 'verify-sign-in'
                    ? 'Verify and Continue'
                    : mode === 'sign-up'
                      ? 'Create Account'
                      : 'Sign In'}
              </span>
            </Button>
          </form>

          {mode !== 'verify-email' && mode !== 'verify-sign-in' && (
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
          )}
          {(mode === 'verify-email' || mode === 'verify-sign-in') && (
            <button
              type="button"
              onClick={() => {
                setError('');
                setMessage('');
                setOtp('');
                setMode('sign-in');
              }}
              className="w-full text-xs font-medium text-[#174EA6] hover:underline"
            >
              Back to sign in
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
