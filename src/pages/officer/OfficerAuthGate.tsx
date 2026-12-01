import { AlertCircle, ArrowLeft, Lock, Shield } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import { SAMPLE_OFFICER_ACCOUNTS } from '../../lib/mockData';

interface OfficerAuthGateProps {
  onAuthenticate: (email: string, passcode: string) => { ok: boolean; error?: string };
  onNavigatePublic: () => void;
}

export function OfficerAuthGate({ onAuthenticate, onNavigatePublic }: OfficerAuthGateProps) {
  const [selectedOfficerId, setSelectedOfficerId] = useState(SAMPLE_OFFICER_ACCOUNTS[0].id);
  const [email, setEmail] = useState('');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onAuthenticate(email, passcode);
    if (!res.ok) {
      setError(res.error || 'Unable to verify Case Officer credentials.');
    } else {
      setError('');
    }
  };

  const fillDemoOfficer = () => {
    const chosen =
      SAMPLE_OFFICER_ACCOUNTS.find((o) => o.id === selectedOfficerId) ??
      SAMPLE_OFFICER_ACCOUNTS[0];
    setEmail(chosen.email);
    setPasscode('DEMO-OFFICER-ACCESS');
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex flex-col justify-center items-center px-4 py-12 text-[#172033]">
      <div className="w-full max-w-md space-y-5">
        <button
          type="button"
          onClick={onNavigatePublic}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#667085] hover:text-[#174EA6] cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Return to Public Website</span>
        </button>

        <div className="animate-section-enter bg-white rounded-2xl border border-[#E5E9F0] p-7 sm:p-8 shadow-[0_4px_20px_rgba(11,31,69,0.05)] space-y-6">
          <div className="flex items-start gap-3.5">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#0B1F45] shrink-0">
              <Shield className="w-5 h-5 text-[#F5B800]" strokeWidth={2.2} aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold text-[#174EA6]">Case Officer Workspace</p>
              <h1 className="font-display text-xl font-semibold text-[#0B1F45] mt-0.5">
                Case Officer Sign-In
              </h1>
              <p className="text-xs text-[#667085] mt-1 leading-relaxed">
                Access is restricted to authenticated{' '}
                <span className="font-mono font-semibold text-[#172033]">CASE_OFFICER</span>{' '}
                accounts. Officers can view and manage only cases assigned to them.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField id="officer-login-email" label="Case Officer email" required>
              <input
                id="officer-login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="officer@cohdarp-safespace.example"
                autoComplete="username"
                className="form-control w-full h-10 px-3.5 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
              />
            </FormField>

            <FormField id="officer-login-passcode" label="Access passcode" required>
              <input
                id="officer-login-passcode"
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter Case Officer passcode"
                autoComplete="current-password"
                className="form-control w-full h-10 px-3.5 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
              />
            </FormField>

            {error && (
              <div
                role="alert"
                className="animate-feedback-in flex items-start gap-2 p-3 rounded-lg bg-[#FDF0F0] border border-[#D64545]/35 text-xs text-[#172033]"
              >
                <AlertCircle className="w-4 h-4 text-[#D64545] mt-0.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <Button type="submit" variant="navy" className="w-full">
              <Lock className="w-4 h-4 text-[#F5B800]" aria-hidden="true" />
              <span>Sign In to Officer Dashboard</span>
            </Button>
          </form>

          <div className="pt-4 border-t border-[#E5E9F0] space-y-3">
            <p className="text-[11px] text-[#667085] leading-relaxed">
              Prototype demonstration gate: select an officer account below to test strict
              assignment scoping. In production deployments,{' '}
              <code className="font-mono text-[#174EA6]">CASE_OFFICER</code> identity and
              assignment ownership are verified server-side.
            </p>

            <div className="space-y-2">
              <label
                htmlFor="demo-officer-select"
                className="block text-xs font-medium text-[#172033]"
              >
                Sample Officer Account
              </label>
              <select
                id="demo-officer-select"
                value={selectedOfficerId}
                onChange={(e) => setSelectedOfficerId(e.target.value)}
                className="form-control w-full h-9 px-3 rounded-lg border border-[#E5E9F0] bg-[#F5F7FA] focus:bg-white text-xs text-[#172033]"
              >
                {SAMPLE_OFFICER_ACCOUNTS.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.fullName} — {acc.department}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={fillDemoOfficer}
              >
                Fill Demo Officer Credentials
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
