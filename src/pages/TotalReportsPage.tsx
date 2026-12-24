import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ChevronRight,
  Download,
  Droplets,
  Search,
} from 'lucide-react';
import { ProblemsChartPanel } from '../components/ProblemsChartPanel';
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

interface TotalReportsPageProps {
  tankers: TankerOrder[];
  problems: ProblemReport[];
  publicPins: PublicProblemPin[];
  isDark: boolean;
  loading: boolean;
  onBack: () => void;
  onSelect: (record: CombinedRecord) => void;
}

type KindFilter = 'all' | 'tanker' | 'problem';
type BucketFilter = 'all' | 'active' | 'completed';

export const TotalReportsPage: React.FC<TotalReportsPageProps> = ({
  tankers,
  problems,
  publicPins,
  isDark,
  loading,
  onBack,
  onSelect,
}) => {
  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [bucketFilter, setBucketFilter] = useState<BucketFilter>('all');
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  const combined: CombinedRecord[] = useMemo(() => {
    const items: CombinedRecord[] = [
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
    ];
    return items.sort((a, b) =>
      sortOrder === 'newest' ? b.createdAtMs - a.createdAtMs : a.createdAtMs - b.createdAtMs,
    );
  }, [tankers, problems, sortOrder]);

  const stats = useMemo(() => {
    const activeTankers = tankers.filter((t) =>
      ['requested', 'confirmed', 'dispatched'].includes(t.status),
    ).length;
    const completedTankers = tankers.filter((t) => t.status === 'delivered').length;

    const activeProblems = problems.filter((p) =>
      ['open', 'in_progress'].includes(p.status),
    ).length;
    const completedProblems = problems.filter((p) =>
      ['resolved', 'closed'].includes(p.status),
    ).length;

    const totalGallons = tankers
      .filter((t) => t.status !== 'cancelled')
      .reduce((sum, t) => sum + t.capacityGallons, 0);

    const totalSpend = tankers
      .filter((t) => t.status !== 'cancelled')
      .reduce((sum, t) => sum + t.estimatedCost, 0);

    return {
      total: tankers.length + problems.length,
      active: activeTankers + activeProblems,
      completed: completedTankers + completedProblems,
      totalGallons,
      totalSpend,
    };
  }, [tankers, problems]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return combined.filter((item) => {
      if (kindFilter !== 'all' && item.kind !== kindFilter) return false;

      if (bucketFilter === 'active') {
        const isActive =
          item.kind === 'tanker'
            ? ['requested', 'confirmed', 'dispatched'].includes(item.data.status)
            : ['open', 'in_progress'].includes(item.data.status);
        if (!isActive) return false;
      } else if (bucketFilter === 'completed') {
        const isDone =
          item.kind === 'tanker'
            ? item.data.status === 'delivered'
            : ['resolved', 'closed'].includes(item.data.status);
        if (!isDone) return false;
      }

      if (!q) return true;
      if (item.kind === 'tanker') {
        return (
          item.data.referenceCode.toLowerCase().includes(q) ||
          item.data.area.toLowerCase().includes(q) ||
          item.data.address.toLowerCase().includes(q) ||
          TANKER_STATUS_LABELS[item.data.status].toLowerCase().includes(q)
        );
      }
      return (
        item.data.referenceCode.toLowerCase().includes(q) ||
        item.data.title.toLowerCase().includes(q) ||
        item.data.area.toLowerCase().includes(q) ||
        (item.data.city || '').toLowerCase().includes(q) ||
        PROBLEM_CATEGORY_LABELS[item.data.category].toLowerCase().includes(q)
      );
    });
  }, [combined, kindFilter, bucketFilter, search]);

  const handleExportCSV = () => {
    const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    const headers = ['Type', 'Reference', 'Title / Capacity', 'Category / Water', 'Status', 'City', 'Area', 'Address', 'Phone', 'AI Severity', 'Cost (Rs)', 'Date'];
    const rows = filtered.map((item) => {
      if (item.kind === 'tanker') {
        return [
          'Tanker Order',
          item.data.referenceCode,
          `${item.data.capacityGallons} gal`,
          WATER_TYPE_LABELS[item.data.waterType],
          TANKER_STATUS_LABELS[item.data.status],
          '-',
          item.data.area,
          item.data.address,
          item.data.phone,
          '-',
          item.data.estimatedCost,
          formatDate(item.data.createdAt),
        ]
          .map(escape)
          .join(',');
      }
      return [
        'Problem Report',
        item.data.referenceCode,
        item.data.title,
        PROBLEM_CATEGORY_LABELS[item.data.category],
        PROBLEM_STATUS_LABELS[item.data.status],
        item.data.city || 'Karachi',
        item.data.area,
        item.data.address,
        item.data.phone,
        item.data.aiSeverityScore > 0 ? `${item.data.aiSeverityScore}/10` : '-',
        0,
        formatDate(item.data.createdAt),
      ]
        .map(escape)
        .join(',');
    });

    const csv = [headers.map(escape).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jalora-total-reports-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="hidden lg:inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#081426] text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition cursor-pointer shrink-0"
            aria-label="Go back to previous page"
          >
            <ArrowLeft className="w-4.5 h-4.5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Total Reports</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Unified history, remaining problem charts, and CSV export.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportCSV}
          disabled={filtered.length === 0}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-white dark:bg-[#081426] border border-slate-200 dark:border-[#1E3A5F] text-sm font-semibold text-slate-800 dark:text-white hover:bg-slate-50 transition disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Download className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          Export CSV
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-[#081426] rounded-2xl border border-slate-200 dark:border-[#1E3A5F] p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Records</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{stats.total}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {tankers.length} tankers · {problems.length} problems
          </p>
        </div>

        <div className="bg-white dark:bg-[#081426] rounded-2xl border border-slate-200 dark:border-[#1E3A5F] p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Remaining / Active</p>
          <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">{stats.active}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Open or in progress</p>
        </div>

        <div className="bg-white dark:bg-[#081426] rounded-2xl border border-slate-200 dark:border-[#1E3A5F] p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Completed</p>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">{stats.completed}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Delivered or resolved</p>
        </div>

        <div className="bg-white dark:bg-[#081426] rounded-2xl border border-slate-200 dark:border-[#1E3A5F] p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Tanker Volume</p>
          <p className="text-2xl font-bold text-cyan-700 dark:text-cyan-400 mt-1 tabular-nums">
            {stats.totalGallons.toLocaleString('en-US')}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            Est. {formatCurrency(stats.totalSpend)}
          </p>
        </div>
      </div>

      {/* Full Interactive Problems Analytics Chart */}
      <ProblemsChartPanel pins={publicPins} isDark={isDark} />

      {/* Filter Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="flex items-center gap-1 bg-slate-200/70 dark:bg-[#081426] border border-transparent dark:border-[#1E3A5F] p-1 rounded-xl shrink-0">
            {([
              { id: 'all', label: 'All' },
              { id: 'tanker', label: 'Tankers' },
              { id: 'problem', label: 'Problems' },
            ] as { id: KindFilter; label: string }[]).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setKindFilter(tab.id)}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  kindFilter === tab.id
                    ? 'bg-white dark:bg-[#132847] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reference, city, title, or area..."
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#081426] pl-10 pr-4 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <select
            aria-label="Sort order"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
            className="min-h-[44px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#081426] px-3 text-sm text-slate-900 dark:text-white shrink-0"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          {([
            { id: 'all', label: 'All statuses' },
            { id: 'active', label: 'Remaining' },
            { id: 'completed', label: 'Completed' },
          ] as { id: BucketFilter; label: string }[]).map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setBucketFilter(b.id)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                bucketFilter === b.id
                  ? 'bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950'
                  : 'bg-white dark:bg-[#081426] border border-slate-200 dark:border-[#1E3A5F] text-slate-600 dark:text-slate-300'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      {/* Unified List */}
      {loading ? (
        <div className="bg-white dark:bg-[#081426] rounded-2xl border border-slate-200 dark:border-[#1E3A5F] p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          Loading Total Reports...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#081426] rounded-2xl border border-slate-200 dark:border-[#1E3A5F] p-8 text-center">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            No reports match your filters
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Use the filters above or tap Back to create a new tanker order or problem report.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="mt-4 min-h-[42px] inline-flex items-center gap-2 px-4 rounded-xl bg-slate-100 dark:bg-[#132847] text-slate-800 dark:text-white text-sm font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Return Back
          </button>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#081426] rounded-2xl border border-slate-200 dark:border-[#1E3A5F] divide-y divide-slate-100 dark:divide-[#1E3A5F] overflow-hidden">
          {filtered.map((item) => (
            <button
              key={`${item.kind}-${item.id}`}
              type="button"
              onClick={() => onSelect(item)}
              className="w-full px-4 sm:px-5 py-3.5 flex items-center gap-3.5 text-left hover:bg-slate-50 dark:hover:bg-[#0E2038] transition cursor-pointer"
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
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {item.data.referenceCode}
                  <span aria-hidden="true"> · </span>
                  <span className="font-sans">
                    {item.kind === 'tanker' ? 'Tanker Order' : 'Problem Report'}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span
                    className={`font-sans font-semibold ${
                      item.kind === 'tanker'
                        ? getTankerStatusClasses(item.data.status)
                        : getProblemStatusClasses(item.data.status)
                    }`}
                  >
                    {item.kind === 'tanker'
                      ? TANKER_STATUS_LABELS[item.data.status]
                      : PROBLEM_STATUS_LABELS[item.data.status]}
                  </span>
                </p>

                <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 truncate">
                  {item.kind === 'tanker'
                    ? `${item.data.capacityGallons.toLocaleString('en-US')} gal · ${WATER_TYPE_LABELS[item.data.waterType]}`
                    : item.data.title}
                </p>

                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  {item.kind === 'problem' ? `${item.data.city || 'Karachi'} · ` : ''}
                  {item.data.area}
                  <span aria-hidden="true"> · </span>
                  <span className="tabular-nums">{formatDate(item.data.createdAt)}</span>
                  {item.kind === 'tanker' && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums">{formatCurrency(item.data.estimatedCost)}</span>
                    </>
                  )}
                </p>
              </div>

              <ChevronRight className="w-4.5 h-4.5 text-slate-400 shrink-0" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
