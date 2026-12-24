import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Database,
  Loader2,
  MapPin,
  Plus,
  X,
} from 'lucide-react';
import { PakistanLiveMap } from '../components/PakistanLiveMap';
import { ProblemsChartPanel } from '../components/ProblemsChartPanel';
import {
  CombinedRecord,
  PAKISTAN_CITIES,
  PROBLEM_CATEGORY_LABELS,
  PROBLEM_PRIORITY_LABELS,
  PROBLEM_STATUS_LABELS,
  ProblemReport,
  PublicProblemPin,
} from '../types/app';

interface LiveMapPageProps {
  problems: ProblemReport[];
  publicPins: PublicProblemPin[];
  currentUid: string;
  isAdmin: boolean;
  isDark: boolean;
  initialFocusCity?: string | null;
  onReportAtLocation: (city: string, lat: number, lng: number) => void;
  onOpenNewProblem: (prefillCity?: string) => void;
  onSelectUserReport: (record: CombinedRecord) => void;
  onSeedPakistan: () => Promise<void>;
}

export const LiveMapPage: React.FC<LiveMapPageProps> = ({
  problems,
  publicPins,
  currentUid,
  isAdmin,
  isDark,
  initialFocusCity,
  onReportAtLocation,
  onOpenNewProblem,
  onSelectUserReport,
  onSeedPakistan,
}) => {
  const [cityFilter, setCityFilter] = useState<string>(initialFocusCity || 'all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'remaining' | 'resolved'>('all');
  const [selectedPin, setSelectedPin] = useState<PublicProblemPin | null>(null);
  const [seeding, setSeeding] = useState(false);

  const filteredPins = useMemo(() => {
    return publicPins.filter((pin) => {
      if (cityFilter !== 'all' && pin.city.toLowerCase() !== cityFilter.toLowerCase()) return false;
      if (statusFilter === 'remaining' && (pin.status === 'resolved' || pin.status === 'closed')) {
        return false;
      }
      if (statusFilter === 'resolved' && (pin.status === 'open' || pin.status === 'in_progress')) {
        return false;
      }
      return true;
    });
  }, [publicPins, cityFilter, statusFilter]);

  const remainingCount = filteredPins.filter(
    (p) => p.status === 'open' || p.status === 'in_progress',
  ).length;
  const userOwnedCount = filteredPins.filter((p) => p.ownerId === currentUid).length;

  const handleSeedClick = async () => {
    setSeeding(true);
    try {
      await onSeedPakistan();
    } finally {
      setSeeding(false);
    }
  };

  const canInspectFullRecord = (pin: PublicProblemPin) =>
    (pin.ownerId === currentUid || isAdmin) && problems.some((p) => p.id === pin.id);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Live Pakistan Map
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5 tabular-nums">
            {filteredPins.length} live pins · {remainingCount} remaining · {userOwnedCount} yours
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeedClick}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#081426] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#0E2038] transition disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {seeding ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-600" />
            ) : (
              <Database className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            )}
            Load Sample Pakistan Cities
          </button>

          <button
            type="button"
            onClick={() => onOpenNewProblem(cityFilter === 'all' ? undefined : cityFilter)}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-cyan-600 text-white text-xs sm:text-sm font-semibold hover:bg-cyan-500 transition cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Report Problem
          </button>
        </div>
      </div>

      {/* City Selector Strip & Status Filter */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {['all', ...PAKISTAN_CITIES.map((c) => c.name)].map((city) => {
            const active = cityFilter === city;
            return (
              <button
                key={city}
                type="button"
                onClick={() => {
                  setCityFilter(city);
                  setSelectedPin(null);
                }}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950'
                    : 'bg-white dark:bg-[#081426] border border-slate-200 dark:border-[#1E3A5F] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#0E2038]'
                }`}
              >
                {city === 'all' ? 'All Pakistan' : city}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1 bg-slate-200/70 dark:bg-[#081426] p-1 rounded-xl border border-transparent dark:border-[#1E3A5F]">
            {([
              { id: 'all', label: 'All' },
              { id: 'remaining', label: 'Remaining' },
              { id: 'resolved', label: 'Resolved' },
            ] as const).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`min-h-[32px] px-3 rounded-lg font-semibold transition cursor-pointer ${
                  statusFilter === st.id
                    ? 'bg-white dark:bg-[#132847] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
          <p className="text-slate-500 dark:text-slate-400">
            Tap anywhere on the map to drop a pin and report an issue.
          </p>
        </div>
      </div>

      {/* Live Google Map */}
      <div className="relative">
        <PakistanLiveMap
          pins={filteredPins}
          selectedCity={cityFilter}
          onSelectPin={(pin) => {
            if (canInspectFullRecord(pin)) {
              const match = problems.find((p) => p.id === pin.id);
              if (match) {
                onSelectUserReport({
                  kind: 'problem',
                  id: match.id,
                  createdAtMs: match.createdAt?.toMillis?.() ?? 0,
                  data: match,
                });
                return;
              }
            }
            setSelectedPin(pin);
          }}
          onReportAtLocation={onReportAtLocation}
        />

        {/* Read-only Community Pin Details Overlay (no PII) */}
        <AnimatePresence>
          {selectedPin && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 14 }}
              transition={{ duration: 0.18 }}
              className="mt-3 sm:mt-0 sm:absolute sm:top-3 sm:left-3 sm:w-96 z-20 bg-white dark:bg-[#081426] border border-slate-200 dark:border-[#1E3A5F] rounded-2xl p-4 shadow-xl"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    {selectedPin.referenceCode}
                    <span aria-hidden="true"> · </span>
                    <span className="font-sans font-semibold text-cyan-700 dark:text-cyan-300">
                      {PROBLEM_STATUS_LABELS[selectedPin.status]}
                    </span>
                  </p>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5 leading-snug">
                    {selectedPin.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {selectedPin.area}, {selectedPin.city}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPin(null)}
                  aria-label="Close pin details"
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-[#132847] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 mt-2.5">
                {PROBLEM_CATEGORY_LABELS[selectedPin.category]}
                <span aria-hidden="true"> · </span>
                {PROBLEM_PRIORITY_LABELS[selectedPin.priority]} priority
              </p>

              {(selectedPin.aiSeverityScore > 0 || selectedPin.aiCritique) && (
                <div className="mt-3 rounded-xl bg-slate-50 dark:bg-[#0E2038] border border-slate-200 dark:border-[#1E3A5F] p-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                      Gemini Criticality Score
                    </span>
                    <span className="font-mono font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                      {selectedPin.aiSeverityScore}/10
                    </span>
                  </div>
                  {selectedPin.aiCritique && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                      {selectedPin.aiCritique}
                    </p>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Live Analytics Charts below the map */}
      <section className="space-y-3 pt-1">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Remaining &amp; City-Wise Problem Analytics
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Live breakdown synchronized with pinned reports across Pakistan.
          </p>
        </div>
        <ProblemsChartPanel pins={publicPins} isDark={isDark} />
      </section>
    </div>
  );
};
