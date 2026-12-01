import { Lock, RotateCcw, Shield, User } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import type { AppPath, UserSessionProfile } from '../../types';

interface UserProfilePageProps {
  profile: UserSessionProfile;
  onUpdateProfile: (next: UserSessionProfile) => void;
  unlockedCount: number;
  onClearSessionCases: () => void;
  onNavigate: (path: AppPath) => void;
}

export function UserProfilePage({
  profile,
  onUpdateProfile,
  unlockedCount,
  onClearSessionCases,
  onNavigate,
}: UserProfilePageProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      ...profile,
      displayName: displayName.trim() || 'Reporter Session',
    });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="pb-5 border-b border-[#E5E9F0]">
        <p className="text-xs font-semibold text-[#174EA6]">Reporter Session Controls</p>
        <h1 className="font-display text-2xl font-semibold text-[#0B1F45] mt-1">
          Profile &amp; Account Preferences
        </h1>
        <p className="text-sm text-[#667085] mt-1">
          Manage your display label and active session records. Anonymous reporting remains
          supported without creating a permanent account.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl border border-[#E5E9F0] p-6 space-y-5"
      >
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-full bg-[#EEF4FD] text-[#174EA6] flex items-center justify-center">
            <User className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-[#172033]">{profile.displayName}</p>
            <p className="text-xs text-[#667085]">{profile.sessionType}</p>
          </div>
        </div>

        <FormField
          id="user-display-name"
          label="Session display name or alias"
          helperText="Used only locally in your browser greeting."
        >
          <input
            id="user-display-name"
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="form-control w-full h-10 px-3.5 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
          />
        </FormField>

        <div className="flex items-center gap-3">
          <Button type="submit" variant="blue" size="sm">
            Save Preferences
          </Button>
          {saved && (
            <span className="animate-feedback-in text-xs font-semibold text-[#16865B]">Saved.</span>
          )}
        </div>
      </form>

      <div className="bg-white rounded-2xl border border-[#E5E9F0] p-6 space-y-4">
        <div className="flex items-start gap-3">
          <Lock className="w-4 h-4 text-[#174EA6] mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="font-display text-sm font-semibold text-[#172033]">
              Active Session Privacy ({unlockedCount} unlocked case
              {unlockedCount === 1 ? '' : 's'})
            </h2>
            <p className="text-xs text-[#667085] mt-1 leading-relaxed">
              Clear your unlocked report references from this browser session if you are using a
              shared or public computer.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" size="sm" onClick={onClearSessionCases}>
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear Session Cases</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onNavigate('/admin')}>
            <Shield className="w-3.5 h-3.5 text-[#174EA6]" aria-hidden="true" />
            <span>Authorised Admin Portal</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
