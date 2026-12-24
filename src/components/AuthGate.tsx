import React, { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Droplets,
  MapPin,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react';
import { ThemeMode } from '../hooks/useTheme';
import { auth, googleProvider } from '../lib/firebase';
import { JaloraLogo } from './JaloraLogo';
import { PWAInstallButton } from './PWAComponents';

const HERO_TANKER_IMG = '/src/assets/images/hero_water_tanker_1798153374154.jpg';

interface AuthGateProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({ theme, onToggleTheme }) => {
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const handleGoogleSignIn = async () => {
    setError('');
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in right now.';
      if (msg.includes('popup-closed-by-user')) {
        setError('Sign-in was cancelled. Tap below to try again.');
      } else {
        setError('Sign-in failed. Please check pop-up permissions and try again.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] dark:bg-[#020C1B] flex flex-col lg:grid lg:grid-cols-2 transition-colors">
      {/* Visual Panel */}
      <div className="relative h-64 sm:h-80 lg:h-auto lg:min-h-screen bg-[#010D1E] overflow-hidden">
        {!imgFailed ? (
          <img
            src={HERO_TANKER_IMG}
            alt="Municipal water tanker driving on a sunlit residential street"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#010D1E] to-[#0369A1]">
            <Droplets className="w-20 h-20 text-cyan-400/30" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#010D1E]/95 via-[#010D1E]/45 to-[#010D1E]/20" />
        <div className="absolute bottom-6 left-6 right-6 lg:bottom-12 lg:left-12 lg:right-12 text-white">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
          >
            <img
              src="/jalora-logo-dark.png"
              alt="JALORA — Every Drop, Smarter Delivery."
              className="h-12 sm:h-14 w-auto mb-3 mix-blend-lighten"
            />
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight max-w-lg">
              Every drop tracked, every city issue mapped live.
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-slate-300 max-w-md hidden sm:block">
              Order water tankers across Pakistan, analyze civic problem photos with Gemini, and inspect Total Reports without getting logged out.
            </p>
          </motion.div>
        </div>
      </div>

      {/* Sign-in Panel */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-10 lg:p-16 bg-white dark:bg-[#020C1B]">
        <div className="flex items-center justify-between gap-2">
          <JaloraLogo variant="icon" className="w-9 h-9" />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-[#1E3A5F] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#0E2038] cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
            <PWAInstallButton />
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="w-full max-w-md mx-auto my-8 lg:my-auto bg-white dark:bg-[#081426] lg:rounded-2xl lg:border lg:border-slate-200 dark:lg:border-[#1E3A5F] lg:p-8"
        >
          <JaloraLogo variant="full" className="h-10 w-auto mb-5" />
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Sign in to JALORA
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Your login stays saved locally so navigating between Tankers, Live Map, Problems, and Total Reports never signs you out.
          </p>

          <ul className="mt-6 space-y-3 text-sm text-slate-700 dark:text-slate-300">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4.5 h-4.5 text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" />
              <span>Instant water tanker booking with live status tracking</span>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4.5 h-4.5 text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" />
              <span>Live Pakistan civic problem map with remaining issue charts</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Sparkles className="w-4.5 h-4.5 text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" />
              <span>Gemini photo inspection that scores severity &amp; pins reports live</span>
            </li>
          </ul>

          {error && (
            <div className="mt-5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-sm text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
            className="mt-7 w-full min-h-[48px] flex items-center justify-center gap-2.5 rounded-xl bg-cyan-600 text-white text-sm font-semibold hover:bg-cyan-500 active:scale-[0.98] transition disabled:opacity-60 cursor-pointer"
          >
            <span>{signingIn ? 'Signing in...' : 'Continue with Google'}</span>
            {!signingIn && <ArrowRight className="w-4 h-4" />}
          </button>

          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400 text-center">
            Private orders and reports are synced securely to your Google account.
          </p>
        </motion.div>

        <p className="text-xs text-slate-400 text-center">
          JALORA — Every Drop, Smarter Delivery.
        </p>
      </div>
    </div>
  );
};
