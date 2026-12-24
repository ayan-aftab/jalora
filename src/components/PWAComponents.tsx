import React, { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'card' }> = ({
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      {variant === 'card' ? (
        <button
          type="button"
          onClick={handleClick}
          className="w-full min-h-[46px] flex items-center justify-center gap-2 rounded-xl bg-[#0891B2] text-white text-sm font-semibold hover:bg-[#0E7490] active:scale-[0.99] transition cursor-pointer whitespace-nowrap px-4"
        >
          <Download className="w-4 h-4 shrink-0" />
          Install Jalora App
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          aria-label="Install Jalora app"
          className="inline-flex items-center gap-1.5 min-h-[38px] px-2.5 rounded-lg bg-cyan-600/12 dark:bg-cyan-400/15 text-cyan-800 dark:text-cyan-300 text-xs font-semibold hover:bg-cyan-600/20 transition cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">Install</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Install JALORA on your device"
        >
          <div className="w-full sm:max-w-sm bg-white dark:bg-[#0A1628] border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl p-6 shadow-xl pb-8 sm:pb-6">
            <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-4 sm:hidden" />
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Install JALORA</h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[40px] min-w-[40px] -mt-2 -mr-2 flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close install instructions"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {isIOS ? (
              <div className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                <p className="flex items-start gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">1.</span>
                  <span>
                    Tap the <Share className="inline w-4 h-4 mx-0.5 text-cyan-600 dark:text-cyan-400" /> <strong>Share</strong> button in Safari.
                  </span>
                </p>
                <p className="flex items-start gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">2.</span>
                  <span>Scroll down and select <strong>Add to Home Screen</strong>.</span>
                </p>
                <p className="flex items-start gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">3.</span>
                  <span>Tap <strong>Add</strong> to launch JALORA full screen.</span>
                </p>
              </div>
            ) : (
              <div className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                <p className="flex items-start gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">1.</span>
                  <span>Open your browser menu (three dots in Chrome or Edge).</span>
                </p>
                <p className="flex items-start gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">2.</span>
                  <span>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</span>
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-xl bg-amber-600 text-white px-4 py-2 text-xs font-semibold shadow-lg whitespace-nowrap">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline mode — showing saved app data</span>
    </div>
  );
};
