import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Droplets,
  Edit3,
  MapPin,
  Trash2,
  X,
} from 'lucide-react';
import {
  CombinedRecord,
  DELIVERY_SLOT_LABELS,
  formatCurrency,
  formatDateTime,
  getPriorityClasses,
  getProblemStatusClasses,
  getTankerStatusClasses,
  PROBLEM_CATEGORY_LABELS,
  PROBLEM_PRIORITY_LABELS,
  PROBLEM_STATUS_LABELS,
  ProblemStatus,
  TANKER_STATUS_LABELS,
  TankerStatus,
  WATER_TYPE_LABELS,
} from '../types/app';

interface RecordDetailSheetProps {
  record: CombinedRecord | null;
  isAdmin: boolean;
  onClose: () => void;
  onEditTanker: () => void;
  onCancelTanker: (orderId: string, notes: string) => Promise<void>;
  onConfirmDelivered: (orderId: string) => Promise<void>;
  onAdminTankerStatus: (orderId: string, status: TankerStatus, notes: string) => Promise<void>;
  onDeleteTanker: (orderId: string) => Promise<void>;
  onReorderTanker: () => void;
  onEditProblem: () => void;
  onUpdateProblemStatus: (reportId: string, status: ProblemStatus, note: string) => Promise<void>;
  onDeleteProblem: (reportId: string) => Promise<void>;
  onViewOnMap?: (lat: number, lng: number, city: string, id: string) => void;
}

const TANKER_STEPS: TankerStatus[] = ['requested', 'confirmed', 'dispatched', 'delivered'];
const PROBLEM_STEPS: ProblemStatus[] = ['open', 'in_progress', 'resolved', 'closed'];

export const RecordDetailSheet: React.FC<RecordDetailSheetProps> = ({
  record,
  isAdmin,
  onClose,
  onEditTanker,
  onCancelTanker,
  onConfirmDelivered,
  onAdminTankerStatus,
  onDeleteTanker,
  onReorderTanker,
  onEditProblem,
  onUpdateProblemStatus,
  onDeleteProblem,
  onViewOnMap,
}) => {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setError('');
    setConfirmDelete(false);
    if (!record) return;
    setNote(record.kind === 'tanker' ? record.data.notes : record.data.resolutionNote);
  }, [record]);

  if (!record) return null;

  const runAction = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await fn();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Record details"
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.2 }}
        className="w-full sm:max-w-lg bg-white dark:bg-[#081426] rounded-t-3xl sm:rounded-2xl max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 dark:border-[#1E3A5F] overflow-hidden"
      >
        <div className="px-4 sm:px-6 py-3.5 border-b border-slate-200 dark:border-[#1E3A5F] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4.5 h-4.5" />
            <span>Back</span>
          </button>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {record.data.referenceCode}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="hidden sm:flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#132847] cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 sm:px-6 py-5 space-y-5 flex-1">
          {error && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-sm text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {record.kind === 'tanker' ? (
            <>
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
                  <Droplets className="w-5.5 h-5.5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                    {record.data.capacityGallons.toLocaleString('en-US')} gal Tanker
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-x-2">
                    <span className={`font-semibold ${getTankerStatusClasses(record.data.status)}`}>
                      {TANKER_STATUS_LABELS[record.data.status]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{WATER_TYPE_LABELS[record.data.waterType]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatCurrency(record.data.estimatedCost)}</span>
                  </p>
                </div>
              </div>

              {record.data.status !== 'cancelled' && (
                <div className="grid grid-cols-4 gap-2 pt-1">
                  {TANKER_STEPS.map((step, idx) => {
                    const currentIdx = TANKER_STEPS.indexOf(record.data.status);
                    const done = idx <= currentIdx;
                    return (
                      <div key={step} className="space-y-1.5">
                        <div className={`h-1.5 rounded-full ${done ? 'bg-cyan-500' : 'bg-slate-200 dark:bg-[#1E3A5F]'}`} />
                        <p className={`text-[11px] leading-tight ${done ? 'font-semibold text-slate-900 dark:text-white' : 'text-slate-400'}`}>
                          {TANKER_STATUS_LABELS[step]}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              <dl className="divide-y divide-slate-100 dark:divide-[#1E3A5F] text-sm">
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">Area</dt>
                  <dd className="text-slate-900 dark:text-white font-medium text-right">{record.data.area}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">Address</dt>
                  <dd className="text-slate-900 dark:text-white text-right">{record.data.address}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">Delivery Slot</dt>
                  <dd className="text-slate-900 dark:text-white text-right">{DELIVERY_SLOT_LABELS[record.data.deliverySlot]}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">Phone</dt>
                  <dd className="text-slate-900 dark:text-white font-mono text-xs self-center tabular-nums">{record.data.phone}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">Ordered</dt>
                  <dd className="text-slate-900 dark:text-white text-right tabular-nums">{formatDateTime(record.data.createdAt)}</dd>
                </div>
              </dl>

              {(isAdmin || record.data.status === 'requested' || record.data.status === 'confirmed') && (
                <div>
                  <label htmlFor="detail-note" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Notes / Cancellation Reason
                  </label>
                  <textarea
                    id="detail-note"
                    rows={2}
                    maxLength={400}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-[#1E3A5F] bg-white dark:bg-[#0E2038] px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              )}

              <div className="space-y-2.5 pt-2">
                {isAdmin && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {(['confirmed', 'dispatched', 'delivered', 'cancelled'] as TankerStatus[])
                      .filter((st) => st !== record.data.status)
                      .map((st) => (
                        <button
                          key={st}
                          type="button"
                          disabled={busy}
                          onClick={() => runAction(() => onAdminTankerStatus(record.id, st, note))}
                          className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0E2038] text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                        >
                          Mark {TANKER_STATUS_LABELS[st]}
                        </button>
                      ))}
                  </div>
                )}

                {record.data.status === 'dispatched' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runAction(() => onConfirmDelivered(record.id))}
                    className="w-full min-h-[46px] flex items-center justify-center gap-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-500 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4.5 h-4.5" />
                    Confirm Tanker Delivered
                  </button>
                )}

                <div className="flex flex-wrap gap-2">
                  {record.data.status === 'requested' && (
                    <button
                      type="button"
                      onClick={onEditTanker}
                      className="flex-1 min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 dark:bg-[#132847] text-slate-800 dark:text-white text-sm font-semibold cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                      Edit
                    </button>
                  )}
                  {(record.data.status === 'requested' || record.data.status === 'confirmed') && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => runAction(() => onCancelTanker(record.id, note))}
                      className="flex-1 min-h-[44px] rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-sm font-semibold cursor-pointer"
                    >
                      Cancel Order
                    </button>
                  )}
                  {(record.data.status === 'delivered' || record.data.status === 'cancelled') && (
                    <button
                      type="button"
                      onClick={onReorderTanker}
                      className="flex-1 min-h-[44px] rounded-xl bg-cyan-600 text-white text-sm font-semibold hover:bg-cyan-500 cursor-pointer"
                    >
                      Order Again
                    </button>
                  )}
                </div>

                {(isAdmin || record.data.status === 'requested') && (
                  confirmDelete ? (
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => runAction(() => onDeleteTanker(record.id))}
                        className="flex-1 min-h-[42px] rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="min-h-[42px] px-4 rounded-xl bg-slate-100 dark:bg-[#132847] text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                      >
                        Keep
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="w-full min-h-[40px] flex items-center justify-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete Order
                    </button>
                  )
                )}
              </div>
            </>
          ) : (
            <>
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5.5 h-5.5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                    {record.data.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-x-2">
                    <span className={`font-semibold ${getProblemStatusClasses(record.data.status)}`}>
                      {PROBLEM_STATUS_LABELS[record.data.status]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{PROBLEM_CATEGORY_LABELS[record.data.category]}</span>
                    <span aria-hidden="true">·</span>
                    <span className={getPriorityClasses(record.data.priority)}>
                      {PROBLEM_PRIORITY_LABELS[record.data.priority]} priority
                    </span>
                  </p>
                </div>
              </div>

              {(record.data.aiSeverityScore > 0 || record.data.aiCritique) && (
                <div className="rounded-xl bg-cyan-50/70 dark:bg-[#0E2038] border border-cyan-500/40 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-500" />
                      Gemini Criticality Assessment
                    </span>
                    <span className="font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                      {record.data.aiSeverityScore}/10
                    </span>
                  </div>
                  {record.data.aiCritique && (
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      {record.data.aiCritique}
                    </p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-4 gap-2 pt-1">
                {PROBLEM_STEPS.map((step, idx) => {
                  const currentIdx = PROBLEM_STEPS.indexOf(record.data.status);
                  const done = idx <= currentIdx;
                  return (
                    <div key={step} className="space-y-1.5">
                      <div className={`h-1.5 rounded-full ${done ? 'bg-cyan-500' : 'bg-slate-200 dark:bg-[#1E3A5F]'}`} />
                      <p className={`text-[11px] leading-tight ${done ? 'font-semibold text-slate-900 dark:text-white' : 'text-slate-400'}`}>
                        {PROBLEM_STATUS_LABELS[step]}
                      </p>
                    </div>
                  );
                })}
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                {record.data.description}
              </p>

              <dl className="divide-y divide-slate-100 dark:divide-[#1E3A5F] text-sm">
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">City &amp; Area</dt>
                  <dd className="text-slate-900 dark:text-white font-medium text-right">
                    {record.data.area}, {record.data.city || 'Karachi'}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">Address</dt>
                  <dd className="text-slate-900 dark:text-white text-right">{record.data.address}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">Phone</dt>
                  <dd className="text-slate-900 dark:text-white font-mono text-xs self-center tabular-nums">{record.data.phone}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">Reported</dt>
                  <dd className="text-slate-900 dark:text-white text-right tabular-nums">{formatDateTime(record.data.createdAt)}</dd>
                </div>
              </dl>

              {onViewOnMap && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewOnMap(record.data.lat, record.data.lng, record.data.city || 'Karachi', record.id);
                  }}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 text-sm font-semibold hover:bg-cyan-500/15 transition cursor-pointer"
                >
                  <MapPin className="w-4 h-4" />
                  View Live Pin on Pakistan Map
                </button>
              )}

              {(isAdmin || record.data.status !== 'closed') && (
                <div>
                  <label htmlFor="res-note" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Resolution Note
                  </label>
                  <textarea
                    id="res-note"
                    rows={2}
                    maxLength={400}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-[#1E3A5F] bg-white dark:bg-[#0E2038] px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              )}

              <div className="space-y-2.5 pt-2">
                {isAdmin && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {PROBLEM_STEPS.filter((st) => st !== record.data.status).map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={busy}
                        onClick={() => runAction(() => onUpdateProblemStatus(record.id, st, note))}
                        className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0E2038] text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
                      >
                        Mark {PROBLEM_STATUS_LABELS[st]}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {record.data.status === 'open' && (
                    <button
                      type="button"
                      onClick={onEditProblem}
                      className="flex-1 min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 dark:bg-[#132847] text-slate-800 dark:text-white text-sm font-semibold cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                      Edit
                    </button>
                  )}
                  {(record.data.status === 'open' || record.data.status === 'in_progress') && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => runAction(() => onUpdateProblemStatus(record.id, 'resolved', note))}
                      className="flex-1 min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-500 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Mark Resolved
                    </button>
                  )}
                  {record.data.status === 'resolved' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => runAction(() => onUpdateProblemStatus(record.id, 'closed', note))}
                      className="flex-1 min-h-[44px] rounded-xl bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950 text-sm font-semibold cursor-pointer"
                    >
                      Close Report
                    </button>
                  )}
                </div>

                {(isAdmin || record.data.status === 'open') && (
                  confirmDelete ? (
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => runAction(() => onDeleteProblem(record.id))}
                        className="flex-1 min-h-[42px] rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="min-h-[42px] px-4 rounded-xl bg-slate-100 dark:bg-[#132847] text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                      >
                        Keep
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="w-full min-h-[40px] flex items-center justify-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete Report
                    </button>
                  )
                )}
              </div>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
};
