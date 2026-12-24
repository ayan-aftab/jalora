import React from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  Droplets,
  Home,
  MapPin,
  Moon,
  Sun,
  User,
} from 'lucide-react';
import { ThemeMode } from '../hooks/useTheme';
import { AppRoute } from '../lib/navigation';
import { JaloraLogo } from './JaloraLogo';
import { OfflineIndicator, PWAInstallButton } from './PWAComponents';

interface AppShellProps {
  route: AppRoute;
  canGoBack: boolean;
  onNavigate: (route: AppRoute) => void;
  onBack: () => void;
  userName: string;
  isAdmin: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { route: AppRoute; label: string; desktopLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { route: 'home', label: 'Home', desktopLabel: 'Home', icon: Home },
  { route: 'tankers', label: 'Tankers', desktopLabel: 'Tankers', icon: Droplets },
  { route: 'map', label: 'Map', desktopLabel: 'Live Map', icon: MapPin },
  { route: 'problems', label: 'Problems', desktopLabel: 'Problems', icon: AlertCircle },
  { route: 'total-reports', label: 'Reports', desktopLabel: 'Total Reports', icon: BarChart3 },
];

const ROUTE_TITLES: Record<AppRoute, string> = {
  home: 'JALORA',
  tankers: 'Water Tankers',
  map: 'Live Map',
  problems: 'Problem Reports',
  'total-reports': 'Total Reports',
  profile: 'Account',
};

export const AppShell: React.FC<AppShellProps> = ({
  route,
  canGoBack,
  onNavigate,
  onBack,
  userName,
  isAdmin,
  theme,
  onToggleTheme,
  children,
}) => {
  return (
    <div className="min-h-screen bg-[#F4F7FB] dark:bg-[#020C1B] text-[#0B172A] dark:text-[#F1F5F9] flex flex-col lg:flex-row transition-colors duration-200">
      <OfflineIndicator />

      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-white dark:bg-[#010D1E] border-r border-slate-200 dark:border-[#1E3A5F]">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-[#1E3A5F]">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="w-full text-left cursor-pointer"
            aria-label="Go to JALORA home"
          >
            <JaloraLogo variant="full" className="h-11 w-auto" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => onNavigate(item.route)}
                className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 rounded-xl text-sm font-medium transition cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-cyan-600/12 dark:bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#0A192F] hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.desktopLabel}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 rounded-xl text-sm font-medium transition cursor-pointer whitespace-nowrap ${
              route === 'profile'
                ? 'bg-cyan-600/12 dark:bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#0A192F] hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <User className="w-5 h-5 shrink-0" />
            <span>Account</span>
          </button>
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-[#1E3A5F] space-y-3">
          <button
            type="button"
            onClick={onToggleTheme}
            className="w-full min-h-[42px] flex items-center justify-between px-3.5 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-slate-50 dark:bg-[#081426] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#0E2038] transition cursor-pointer"
          >
            <span>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
            {theme === 'dark' ? (
              <Moon className="w-4 h-4 text-cyan-400" />
            ) : (
              <Sun className="w-4 h-4 text-amber-500" />
            )}
          </button>

          <PWAInstallButton variant="card" />

          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-[#081426] transition text-left cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950 text-sm font-bold flex items-center justify-center shrink-0">
              {(userName || 'U').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                {userName || 'Resident'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {isAdmin ? 'Administrator' : 'Resident account'}
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Sticky Top Bar (52px high) */}
        <header className="lg:hidden sticky top-0 z-30 h-[52px] pt-safe bg-white/90 dark:bg-[#010D1E]/90 backdrop-blur-md border-b border-slate-200 dark:border-[#1E3A5F] px-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            {canGoBack ? (
              <button
                type="button"
                onClick={onBack}
                aria-label="Go back"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#0E2038] transition cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            ) : (
              <JaloraLogo variant="icon" className="w-8 h-8 ml-1 shrink-0" />
            )}
            <span className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
              {ROUTE_TITLES[route]}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0E2038] transition cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4.5 h-4.5 text-amber-400" />
              ) : (
                <Moon className="w-4.5 h-4.5 text-slate-700" />
              )}
            </button>
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              aria-label="Open account"
              className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl transition cursor-pointer ${
                route === 'profile'
                  ? 'bg-cyan-600/15 text-cyan-700 dark:text-cyan-300'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0E2038]'
              }`}
            >
              <User className="w-4.5 h-4.5" />
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar (60px high; 52+60 = 112px <= 15% of mobile viewport) */}
      <nav
        aria-label="Bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] pb-safe bg-white/95 dark:bg-[#010D1E]/95 backdrop-blur-md border-t border-slate-200 dark:border-[#1E3A5F] grid grid-cols-5 items-center"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = route === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => onNavigate(item.route)}
              className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition cursor-pointer whitespace-nowrap ${
                active
                  ? 'text-cyan-700 dark:text-cyan-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className={`text-[10px] leading-tight ${active ? 'font-bold' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
