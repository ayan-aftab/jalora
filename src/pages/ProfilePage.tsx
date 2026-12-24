import React, { useEffect, useState } from 'react';
import { Check, LogOut, Moon, ShieldCheck, Sun } from 'lucide-react';
import { JaloraLogo } from '../components/JaloraLogo';
import { PWAInstallButton } from '../components/PWAComponents';
import { ThemeMode } from '../hooks/useTheme';
import { FIELD_LIMITS, UserContact, UserProfile } from '../types/app';

interface ProfilePageProps {
  profile: UserProfile | null;
  contact: UserContact | null;
  email: string;
  isAdmin: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSavePreferences: (payload: {
    displayName: string;
    defaultArea: string;
    email: string;
    phone: string;
    defaultAddress: string;
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  profile,
  contact,
  email,
  isAdmin,
  theme,
  onToggleTheme,
  onSavePreferences,
  onSignOut,
}) => {
  const [displayName, setDisplayName] = useState('');
  const [defaultArea, setDefaultArea] = useState('');
  const [phone, setPhone] = useState('');
  const [defaultAddress, setDefaultAddress] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setDisplayName(profile?.displayName || '');
    setDefaultArea(profile?.defaultArea || '');
    setPhone(contact?.phone || '');
    setDefaultAddress(contact?.defaultAddress || '');
  }, [profile, contact]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSavedMsg('');
    setSaving(true);
    try {
      await onSavePreferences({
        displayName,
        defaultArea,
        email: contact?.email || email,
        phone,
        defaultAddress,
      });
      setSavedMsg('Saved! Your details will auto-fill future tanker orders and reports.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save account details.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Account Settings</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Manage JALORA appearance, saved delivery defaults, and app installation.
          </p>
        </div>
        <JaloraLogo variant="icon" className="w-10 h-10 hidden sm:block" />
      </div>

      {/* Account Header Card */}
      <div className="bg-white dark:bg-[#081426] rounded-2xl border border-slate-200 dark:border-[#1E3A5F] p-5 flex items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950 text-lg font-bold flex items-center justify-center shrink-0">
          {(displayName || email || 'U').charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-base font-bold text-slate-900 dark:text-white truncate">
            {displayName || 'Resident'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{email}</p>
          {isAdmin && (
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 dark:text-cyan-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              Administrator Access
            </p>
          )}
        </div>
      </div>

      {/* Appearance Switch */}
      <div className="bg-white dark:bg-[#081426] rounded-2xl border border-slate-200 dark:border-[#1E3A5F] p-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Theme &amp; Logo Mode</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Automatically switches between JALORA Light and Dark brand logos.
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleTheme}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-slate-50 dark:bg-[#0E2038] text-sm font-semibold text-slate-800 dark:text-white cursor-pointer whitespace-nowrap"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-4 h-4 text-amber-400" />
              Light Mode
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-slate-700" />
              Dark Mode
            </>
          )}
        </button>
      </div>

      {/* Default Delivery Info Form */}
      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-[#081426] rounded-2xl border border-slate-200 dark:border-[#1E3A5F] p-5 space-y-4"
      >
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Saved Delivery Defaults</h2>

        {error && (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {savedMsg && (
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2.5 text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{savedMsg}</span>
          </div>
        )}

        <div>
          <label htmlFor="prof-name" className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
            Full Name
          </label>
          <input
            id="prof-name"
            type="text"
            required
            maxLength={FIELD_LIMITS.displayNameMax}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-[#1E3A5F] bg-white dark:bg-[#0E2038] px-3.5 text-sm text-slate-900 dark:text-white"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-area" className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
              Default Area / Sector
            </label>
            <input
              id="prof-area"
              type="text"
              maxLength={FIELD_LIMITS.areaMax}
              value={defaultArea}
              onChange={(e) => setDefaultArea(e.target.value)}
              placeholder="e.g. Block B, Model Town"
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-[#1E3A5F] bg-white dark:bg-[#0E2038] px-3.5 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="prof-phone" className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
              Default Phone
            </label>
            <input
              id="prof-phone"
              type="tel"
              maxLength={FIELD_LIMITS.phoneMax}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0300-1234567"
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-[#1E3A5F] bg-white dark:bg-[#0E2038] px-3.5 text-sm text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div>
          <label htmlFor="prof-addr" className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
            Default Address
          </label>
          <input
            id="prof-addr"
            type="text"
            maxLength={FIELD_LIMITS.addressMax}
            value={defaultAddress}
            onChange={(e) => setDefaultAddress(e.target.value)}
            placeholder="House and street number"
            className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-[#1E3A5F] bg-white dark:bg-[#0E2038] px-3.5 text-sm text-slate-900 dark:text-white"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="min-h-[46px] px-6 rounded-xl bg-cyan-600 text-white text-sm font-semibold hover:bg-cyan-500 transition disabled:opacity-60 cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save Defaults'}
        </button>
      </form>

      {/* Install Mobile App */}
      <div className="bg-white dark:bg-[#081426] rounded-2xl border border-slate-200 dark:border-[#1E3A5F] p-5 space-y-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Mobile App Installation</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Add JALORA to your home screen for one-tap access and offline support.
        </p>
        <PWAInstallButton variant="card" />
      </div>

      {/* Sign Out */}
      <div className="pt-2">
        <button
          type="button"
          onClick={onSignOut}
          className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-6 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-sm font-semibold cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );
};
