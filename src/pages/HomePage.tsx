import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  ChevronRight,
  Droplets,
  MapPin,
  Plus,
  RotateCw,
} from 'lucide-react';
import { ProblemsChartPanel } from '../components/ProblemsChartPanel';
import { AppRoute } from '../lib/navigation';
import {
  CombinedRecord,
  formatCurrency,
  formatDate,
  getProblemStatusClasses,
  getTankerStatusClasses,
  PROBLEM_CATEGORY_LABELS,
  PROBLEM_STATUS_LABELS,
  ProblemReport,
  PublicProblemPin,
  TANKER_STATUS_LABELS,
  TankerOrder,
  WATER_TYPE_LABELS,
} from '../types/app';

const HERO_IMG = '/src/assets/images/hero_water_tanker_1798153374154.jpg';
const CIVIC_IMG = '/src/assets/images/civic_street_banner_1798153373578.jpg';

interface HomePageProps {
  userName: string;
  tankers: TankerOrder[];
  problems: ProblemReport[];
  publicPins: PublicProblemPin[];
  isDark: boolean;
  onNavigate: (route: AppRoute) => void;
  onOpenNewTanker: () => void;
  onReorderTanker: (order: TankerOrder) => void;
  onOpenNewProblem: () => void;
  onSelectRecord: (record: CombinedRecord) => void;
  loading: boolean;
}

export const HomePage: React.FC<HomePageProps> = ({
  userName,
  tankers,
  problems,
  publicPins,
  isDark,
  onNavigate,
  onOpenNewTanker,
  onReorderTanker,
  onOpenNewProblem,
  onSelectRecord,
  loading,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [civicImgFailed, setCivicImgFailed] = useState(false);

  const firstName = (userName || 'Resident').split(' ')[0];
  const activeTankers = tankers.filter((t) =>
    ['requested', 'confirmed', 'dispatched'].includes(t.status),
  ).length;
  const openProblems = problems.filter((p) =>
    ['open', 'in_progress'].includes(p.status),
  ).length;
  const totalGallons = tankers
    .filter((t) => t.status !== 'cancelled')
    .reduce((sum, t) => sum + t.capacityGallons, 0);
  const totalReportsCount = tankers.length + problems.length;

  const recent: CombinedRecord[] = [
    ...tankers.map((t) => ({
      kind: 'tanker' as const,
      id: t.id,
      createdAtMs: t.createdAt?.toMillis?.() ?? 0,
      data: t,
    })),
    ...problems.map((p) => ({
      kind: 'problem' as const,
      id: p.id,
      createdAtMs: p.createdAt?.toMillis?.() ?? 0,
      data: p,
    })),
  ]
    .sort((a, b) => b.createdAtMs - a.createdAtMs)
    .slice(0, 5);

  const lastTanker = tankers[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Assalam-o-Alaikum, {firstName}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            JALORA — Every Drop, Smarter Delivery across Pakistan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('map')}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-white dark:bg-[#081426] border border-slate-200 dark:border-[#1E3A5F] text-sm font-semibold text-slate-800 dark:text-white hover:bg-slate-50 dark:hover:bg-[#0E2038] transition cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <MapPin className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          <span>Open Live Map</span>
        </button>
      </div>

      {/* Primary Feature Split */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 items-stretch">
        <motion.div
          whileHover={{ y: -2 }}
          transition={{ duration: 0.2 }}
          className="lg:col-span-3 relative rounded-2xl overflow-hidden min-h-[225px] bg-[#010D1E] flex flex-col justify-end"
        >
          {!heroImgFailed ? (
            <img
              src={HERO_IMG}
              alt="Clean municipal water tanker truck"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#010D1E] to-[#0369A1]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#010D1E]/95 via-[#010D1E]/45 to-[#010D1E]/15" />
          <div className="relative z-10 p-5 sm:p-6 text-white">
            <p className="text-xs font-medium text-cyan-300">Water Tanker Service</p>
            <h2 className="text-xl sm:text-2xl font-bold mt-1 leading-snug">
              Need a water tanker today?
            </h2>
            <p className="text-sm text-slate-200 mt-1 max-w-md">
              Sweet drinking or domestic supply from 1,000 to 10,000 gallons with live status tracking.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onOpenNewTanker}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 rounded-xl bg-cyan-500 text-slate-950 text-sm font-bold hover:bg-cyan-400 active:scale-[0.98] transition cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Order Tanker
              </button>
              {lastTanker && (
                <button
                  type="button"
                  onClick={() => onReorderTanker(lastTanker)}
                  className="min-h-[44px] inline-flex items-center gap-2 px-4 rounded-xl bg-white/15 backdrop-blur-sm border border-white/25 text-white text-sm font-semibold hover:bg-white/25 transition cursor-pointer whitespace-nowrap"
                >
                  <RotateCw className="w-4 h-4" />
                  Reorder {lastTanker.capacityGallons.toLocaleString('en-US')} gal
                </button>
              )}
            </div>
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          transition={{ duration: 0.2 }}
          className="lg:col-span-2 relative rounded-2xl overflow-hidden min-h-[205px] bg-slate-900 flex flex-col justify-end"
        >
          {!civicImgFailed ? (
            <img
              src={CIVIC_IMG}
              alt="Clean sunlit neighborhood street"
              referrerPolicy="no-referrer"
              onError={() => setCivicImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-slate-700 to-slate-900" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/50 to-slate-950/15" />
          <div className="relative z-10 p-5 sm:p-6 text-white">
            <p className="text-xs font-medium text-amber-300">Gemini Photo Critique</p>
            <h2 className="text-xl font-bold mt-1 leading-snug">
              Report &amp; pin a city problem
            </h2>
            <p className="text-sm text-slate-200 mt-1">
              Upload a photo — Gemini checks severity &amp; pins it live on the Pakistan map.
            </p>
            <div className="mt-4">
              <button
                type="button"
                onClick={onOpenNewProblem}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 rounded-xl bg-amber-500 text-slate-950 text-sm font-bold hover:bg-amber-400 active:scale-[0.98] transition cursor-pointer whitespace-nowrap"
              >
                <AlertCircle className="w-4 h-4" />
                Report Problem
              </button>
            </div>
          </div>
        </motion.div>
      </div>

      {/* 4-Column Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onNavigate('tankers')}
          className="bg-white dark:bg-[#081426] rounded-2xl border border-slate-200 dark:border-[#1E3A5F] p-4 text-left hover:border-cyan-500/50 transition cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Tankers</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{activeTankers}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">{tankers.length} total orders</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('problems')}
          className="bg-white dark:bg-[#081426] rounded-2xl border border-slate-200 dark:border-[#1E3A5F] p-4 text-left hover:border-cyan-500/50 transition cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">My Open Problems</p>
          <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">{openProblems}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">{problems.length} reported</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('total-reports')}
          className="bg-white dark:bg-[#081426] rounded-2xl border border-slate-200 dark:border-[#1E3A5F] p-4 text-left hover:border-cyan-500/50 transition cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Reports</p>
          <p className="text-2xl font-bold text-cyan-700 dark:text-cyan-400 mt-1 tabular-nums">{totalReportsCount}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">View combined log</p>
        </button>

        <div className="bg-white dark:bg-[#081426] rounded-2xl border border-slate-200 dark:border-[#1E3A5F] p-4 text-left">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Water Volume</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            {totalGallons.toLocaleString('en-US')}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Gallons ordered</p>
        </div>
      </div>

      {/* Live Problems Remaining vs Resolved Chart */}
      <ProblemsChartPanel pins={publicPins} isDark={isDark} />

      {/* Recent Activity */}
      <section className="bg-white dark:bg-[#081426] rounded-2xl border border-slate-200 dark:border-[#1E3A5F] overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-[#1E3A5F] flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Recent Activity</h2>
          <button
            type="button"
            onClick={() => onNavigate('total-reports')}
            className="min-h-[36px] inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 dark:text-cyan-400 hover:underline cursor-pointer whitespace-nowrap"
          >
            Total Reports
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-slate-500 dark:text-slate-400 text-center">
            Loading your records...
          </div>
        ) : recent.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-slate-900 dark:text-white">
              No orders or reports yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Place your first water tanker order or upload a problem photo above.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-[#1E3A5F]">
            {recent.map((item) => (
              <button
                key={`${item.kind}-${item.id}`}
                type="button"
                onClick={() => onSelectRecord(item)}
                className="w-full min-h-[64px] px-4 sm:px-5 py-3 flex items-center gap-3.5 text-left hover:bg-slate-50 dark:hover:bg-[#0E2038] transition cursor-pointer"
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    item.kind === 'tanker'
                      ? 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400'
                      : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {item.kind === 'tanker' ? (
                    <Droplets className="w-5 h-5" />
                  ) : (
                    <AlertCircle className="w-5 h-5" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {item.kind === 'tanker'
                      ? `${item.data.capacityGallons.toLocaleString('en-US')} gal Tanker · ${WATER_TYPE_LABELS[item.data.waterType]}`
                      : item.data.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {item.kind === 'tanker' ? (
                      <>
                        <span className={`font-semibold ${getTankerStatusClasses(item.data.status)}`}>
                          {TANKER_STATUS_LABELS[item.data.status]}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{item.data.area}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">{formatCurrency(item.data.estimatedCost)}</span>
                      </>
                    ) : (
                      <>
                        <span className={`font-semibold ${getProblemStatusClasses(item.data.status)}`}>
                          {PROBLEM_STATUS_LABELS[item.data.status]}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{PROBLEM_CATEGORY_LABELS[item.data.category]}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{item.data.city || 'Karachi'}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">{formatDate(item.data.createdAt)}</span>
                      </>
                    )}
                  </p>
                </div>

                <ChevronRight className="w-4.5 h-4.5 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
