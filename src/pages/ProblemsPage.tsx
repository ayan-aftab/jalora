import React, { useMemo, useState } from 'react';
import { AlertCircle, ChevronRight, MapPin, Plus, Search } from 'lucide-react';
import {
  CombinedRecord,
  formatDate,
  getPriorityClasses,
  getProblemStatusClasses,
  PROBLEM_CATEGORY_LABELS,
  PROBLEM_PRIORITY_LABELS,
  PROBLEM_STATUS_LABELS,
  ProblemCategory,
  ProblemReport,
  ProblemStatus,
} from '../types/app';

interface ProblemsPageProps {
  problems: ProblemReport[];
  loading: boolean;
  onOpenNew: () => void;
  onOpenMap: () => void;
  onSelect: (record: CombinedRecord) => void;
}

const STATUS_FILTERS: { value: 'all' | ProblemStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

export const ProblemsPage: React.FC<ProblemsPageProps> = ({
  problems,
  loading,
  onOpenNew,
  onOpenMap,
  onSelect,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | ProblemStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProblemCategory>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return problems.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.area.toLowerCase().includes(q) ||
        (p.city || '').toLowerCase().includes(q) ||
        p.referenceCode.toLowerCase().includes(q)
      );
    });
  }, [problems, statusFilter, categoryFilter, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Problem Reports</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5 tabular-nums">
            {problems.length} civic issue{problems.length === 1 ? '' : 's'} submitted
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={onOpenMap}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 rounded-xl bg-white dark:bg-[#081426] border border-slate-200 dark:border-[#1E3A5F] text-sm font-semibold text-slate-800 dark:text-white hover:bg-slate-50 dark:hover:bg-[#0E2038] transition cursor-pointer whitespace-nowrap"
          >
            <MapPin className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            Live Map
          </button>
          <button
            type="button"
            onClick={onOpenNew}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 rounded-xl bg-cyan-600 text-white text-sm font-semibold hover:bg-cyan-500 active:scale-[0.98] transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Report Problem
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, city, reference ID, or area..."
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#081426] pl-10 pr-4 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | ProblemCategory)}
            className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#081426] px-3 text-sm text-slate-900 dark:text-white"
          >
            <option value="all">All categories</option>
            {(Object.keys(PROBLEM_CATEGORY_LABELS) as ProblemCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {PROBLEM_CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {STATUS_FILTERS.map((f) => {
            const active = statusFilter === f.value;
            return (
              <button
                key={f.value}
                type="button"
                onClick={() => setStatusFilter(f.value)}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950'
                    : 'bg-white dark:bg-[#081426] border border-slate-200 dark:border-[#1E3A5F] text-slate-600 dark:text-slate-300'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="bg-white dark:bg-[#081426] rounded-2xl border border-slate-200 dark:border-[#1E3A5F] p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          Loading problem reports...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#081426] rounded-2xl border border-slate-200 dark:border-[#1E3A5F] p-8 text-center">
          <AlertCircle className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            {problems.length === 0 ? 'No civic problems reported yet' : 'No matching problem reports'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {problems.length === 0
              ? 'Tap Report Problem to upload a photo for Gemini critique and live map pinning.'
              : 'Adjust your category, status, or search filter.'}
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#081426] rounded-2xl border border-slate-200 dark:border-[#1E3A5F] divide-y divide-slate-100 dark:divide-[#1E3A5F] overflow-hidden">
          {filtered.map((report) => (
            <button
              key={report.id}
              type="button"
              onClick={() =>
                onSelect({
                  kind: 'problem',
                  id: report.id,
                  createdAtMs: report.createdAt?.toMillis?.() ?? 0,
                  data: report,
                })
              }
              className="w-full px-4 sm:px-5 py-4 flex items-center gap-3.5 text-left hover:bg-slate-50 dark:hover:bg-[#0E2038] transition cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {report.referenceCode}
                  <span aria-hidden="true"> · </span>
                  <span className={`font-sans font-semibold ${getProblemStatusClasses(report.status)}`}>
                    {PROBLEM_STATUS_LABELS[report.status]}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span className={`font-sans ${getPriorityClasses(report.priority)}`}>
                    {PROBLEM_PRIORITY_LABELS[report.priority]}
                  </span>
                  {report.aiSeverityScore > 0 && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <span className="font-semibold text-rose-600 dark:text-rose-400">
                        AI {report.aiSeverityScore}/10
                      </span>
                    </>
                  )}
                </p>
                <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mt-0.5 truncate">
                  {report.title}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  {PROBLEM_CATEGORY_LABELS[report.category]}
                  <span aria-hidden="true"> · </span>
                  {report.area}, {report.city || 'Karachi'}
                  <span aria-hidden="true"> · </span>
                  <span className="tabular-nums">{formatDate(report.createdAt)}</span>
                </p>
              </div>

              <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
