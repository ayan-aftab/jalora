import React, { useMemo, useState } from 'react';
import { ChevronRight, Droplets, Plus, RotateCw, Search } from 'lucide-react';
import {
  CombinedRecord,
  DELIVERY_SLOT_LABELS,
  formatCurrency,
  formatDate,
  getTankerStatusClasses,
  TANKER_STATUS_LABELS,
  TankerOrder,
  TankerStatus,
  WATER_TYPE_LABELS,
} from '../types/app';

interface TankersPageProps {
  tankers: TankerOrder[];
  loading: boolean;
  onOpenNew: () => void;
  onReorder: (order: TankerOrder) => void;
  onSelect: (record: CombinedRecord) => void;
}

const STATUS_FILTERS: { value: 'all' | TankerStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'requested', label: 'Requested' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'dispatched', label: 'Dispatched' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

export const TankersPage: React.FC<TankersPageProps> = ({
  tankers,
  loading,
  onOpenNew,
  onReorder,
  onSelect,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | TankerStatus>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tankers.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.area.toLowerCase().includes(q) ||
        t.address.toLowerCase().includes(q) ||
        t.referenceCode.toLowerCase().includes(q) ||
        t.ownerName.toLowerCase().includes(q)
      );
    });
  }, [tankers, statusFilter, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Water Tankers</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5 tabular-nums">
            {tankers.length} total booking{tankers.length === 1 ? '' : 's'}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenNew}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 rounded-xl bg-cyan-600 text-white text-sm font-semibold hover:bg-cyan-500 active:scale-[0.98] transition cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Order Tanker
        </button>
      </div>

      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by reference code, area, or address..."
            className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#081426] pl-10 pr-4 text-sm text-slate-900 dark:text-white"
          />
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
          Loading tanker orders...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#081426] rounded-2xl border border-slate-200 dark:border-[#1E3A5F] p-8 text-center">
          <Droplets className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            {tankers.length === 0 ? 'No water tanker orders yet' : 'No matching orders found'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {tankers.length === 0
              ? 'Tap Order Tanker to schedule your first water delivery.'
              : 'Try clearing your search or choosing another status filter.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filtered.map((order) => (
            <div
              key={order.id}
              className="bg-white dark:bg-[#081426] rounded-2xl border border-slate-200 dark:border-[#1E3A5F] p-4 flex flex-col justify-between gap-3 hover:border-cyan-500/50 transition"
            >
              <button
                type="button"
                onClick={() =>
                  onSelect({
                    kind: 'tanker',
                    id: order.id,
                    createdAtMs: order.createdAt?.toMillis?.() ?? 0,
                    data: order,
                  })
                }
                className="text-left w-full cursor-pointer"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {order.referenceCode}
                      <span aria-hidden="true"> · </span>
                      <span className={`font-sans font-semibold ${getTankerStatusClasses(order.status)}`}>
                        {TANKER_STATUS_LABELS[order.status]}
                      </span>
                    </p>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                      {order.capacityGallons.toLocaleString('en-US')} gal · {WATER_TYPE_LABELS[order.waterType]}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 truncate">
                      {order.area} — {order.address}
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-400 shrink-0 mt-1" />
                </div>

                <div className="mt-3 pt-3 border-t border-slate-100 dark:border-[#1E3A5F] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>{DELIVERY_SLOT_LABELS[order.deliverySlot]}</span>
                  <span className="tabular-nums font-semibold text-slate-900 dark:text-white">
                    {formatCurrency(order.estimatedCost)}
                  </span>
                </div>
              </button>

              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span className="tabular-nums">{formatDate(order.createdAt)}</span>
                <button
                  type="button"
                  onClick={() => onReorder(order)}
                  className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 rounded-lg text-cyan-700 dark:text-cyan-400 font-semibold hover:bg-cyan-500/10 transition cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  Reorder
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
