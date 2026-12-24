import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Droplets, X } from 'lucide-react';
import {
  calculateTankerCost,
  DELIVERY_SLOT_LABELS,
  DeliverySlot,
  FIELD_LIMITS,
  formatCurrency,
  PHONE_REGEX,
  TANKER_CAPACITIES,
  TankerCapacity,
  TankerOrder,
  UrgencyLevel,
  WATER_TYPE_LABELS,
  WaterType,
} from '../types/app';
import { TankerOrderInput } from '../lib/firestoreService';

interface TankerFormSheetProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: TankerOrderInput) => Promise<void>;
  editingOrder?: TankerOrder | null;
  defaults: { area: string; address: string; phone: string };
  prefillOrder?: TankerOrder | null;
}

export const TankerFormSheet: React.FC<TankerFormSheetProps> = ({
  open,
  onClose,
  onSubmit,
  editingOrder,
  defaults,
  prefillOrder,
}) => {
  const [capacity, setCapacity] = useState<TankerCapacity>(2000);
  const [waterType, setWaterType] = useState<WaterType>('drinking');
  const [urgency, setUrgency] = useState<UrgencyLevel>('standard');
  const [deliverySlot, setDeliverySlot] = useState<DeliverySlot>('morning');
  const [area, setArea] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [landmark, setLandmark] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    const source = editingOrder || prefillOrder;
    if (source) {
      setCapacity(source.capacityGallons);
      setWaterType(source.waterType);
      setUrgency(source.urgency);
      setDeliverySlot(source.deliverySlot);
      setArea(source.area);
      setAddress(source.address);
      setPhone(source.phone);
      setLandmark(source.landmark);
      setNotes(editingOrder ? source.notes : '');
    } else {
      setCapacity(2000);
      setWaterType('drinking');
      setUrgency('standard');
      setDeliverySlot('morning');
      setArea(defaults.area);
      setAddress(defaults.address);
      setPhone(defaults.phone);
      setLandmark('');
      setNotes('');
    }
  }, [open, editingOrder, prefillOrder, defaults.area, defaults.address, defaults.phone]);

  if (!open) return null;

  const estimatedCost = calculateTankerCost(capacity, waterType, urgency);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanArea = area.trim();
    const cleanAddress = address.trim();
    const cleanPhone = phone.trim();

    if (cleanArea.length < FIELD_LIMITS.areaMin || cleanArea.length > FIELD_LIMITS.areaMax) {
      setError(`Area / Sector must be ${FIELD_LIMITS.areaMin}–${FIELD_LIMITS.areaMax} characters.`);
      return;
    }
    if (cleanAddress.length < FIELD_LIMITS.addressMin || cleanAddress.length > FIELD_LIMITS.addressMax) {
      setError(`Delivery address must be ${FIELD_LIMITS.addressMin}–${FIELD_LIMITS.addressMax} characters.`);
      return;
    }
    if (cleanPhone.length < FIELD_LIMITS.phoneMin || !PHONE_REGEX.test(cleanPhone)) {
      setError('Please enter a valid contact phone number.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        capacityGallons: capacity,
        waterType,
        urgency,
        deliverySlot,
        area: cleanArea,
        address: cleanAddress,
        phone: cleanPhone,
        landmark: landmark.trim(),
        notes: notes.trim(),
        estimatedCost,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save tanker order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editingOrder ? 'Edit Tanker Order' : 'Order Water Tanker'}
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.22 }}
        className="w-full sm:max-w-xl bg-white dark:bg-[#081426] rounded-t-3xl sm:rounded-2xl max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 dark:border-[#1E3A5F] overflow-hidden"
      >
        <div className="px-4 sm:px-6 py-3.5 border-b border-slate-200 dark:border-[#1E3A5F] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back"
              className="min-h-[40px] min-w-[40px] -ml-1 flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#132847] sm:hidden cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <Droplets className="w-5 h-5 text-cyan-600 dark:text-cyan-400 shrink-0" />
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              {editingOrder ? 'Edit Tanker Order' : 'Order Water Tanker'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="hidden sm:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#132847] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-4 sm:px-6 py-5 space-y-5 flex-1">
          {error && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-sm text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {!editingOrder && (
            <div>
              <label className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
                Tanker Capacity
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {TANKER_CAPACITIES.map((tier) => {
                  const selected = capacity === tier.value;
                  return (
                    <button
                      key={tier.value}
                      type="button"
                      onClick={() => setCapacity(tier.value)}
                      className={`min-h-[58px] p-3 rounded-xl border text-left transition cursor-pointer ${
                        selected
                          ? 'border-cyan-500 bg-cyan-500/12 text-slate-900 dark:text-white'
                          : 'border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0E2038] text-slate-700 dark:text-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <p className="text-sm font-bold tabular-nums">{tier.label}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        {tier.hint} · Rs {tier.basePrice.toLocaleString('en-US')}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {!editingOrder && (
            <div>
              <label className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
                Water Type
              </label>
              <div className="grid grid-cols-2 gap-2 bg-slate-100 dark:bg-[#0E2038] p-1 rounded-xl">
                {(['drinking', 'domestic'] as WaterType[]).map((wt) => (
                  <button
                    key={wt}
                    type="button"
                    onClick={() => setWaterType(wt)}
                    className={`min-h-[42px] rounded-lg text-sm font-semibold transition cursor-pointer ${
                      waterType === wt
                        ? 'bg-white dark:bg-cyan-500 text-cyan-700 dark:text-slate-950 shadow-sm'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {WATER_TYPE_LABELS[wt]}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">Urgency</label>
              <div className="grid grid-cols-2 gap-1 bg-slate-100 dark:bg-[#0E2038] p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setUrgency('standard')}
                  className={`min-h-[40px] rounded-lg text-xs font-semibold transition cursor-pointer ${
                    urgency === 'standard'
                      ? 'bg-white dark:bg-[#132847] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Standard
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUrgency('urgent');
                    setDeliverySlot('asap');
                  }}
                  className={`min-h-[40px] rounded-lg text-xs font-semibold transition cursor-pointer ${
                    urgency === 'urgent'
                      ? 'bg-white dark:bg-amber-500/25 text-amber-700 dark:text-amber-300 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Urgent (+Rs 600)
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="tanker-slot" className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
                Delivery Slot
              </label>
              <select
                id="tanker-slot"
                value={deliverySlot}
                onChange={(e) => setDeliverySlot(e.target.value as DeliverySlot)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-[#1E3A5F] bg-white dark:bg-[#0E2038] px-3 text-sm text-slate-900 dark:text-white"
              >
                {(Object.keys(DELIVERY_SLOT_LABELS) as DeliverySlot[]).map((slot) => (
                  <option key={slot} value={slot}>
                    {DELIVERY_SLOT_LABELS[slot]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tanker-area" className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
                Area / Sector
              </label>
              <input
                id="tanker-area"
                type="text"
                required
                maxLength={FIELD_LIMITS.areaMax}
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g. Sector G-10, Block B"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-[#1E3A5F] bg-white dark:bg-[#0E2038] px-3.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="tanker-phone" className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
                Phone Number
              </label>
              <input
                id="tanker-phone"
                type="tel"
                required
                maxLength={FIELD_LIMITS.phoneMax}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0300-1234567"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-[#1E3A5F] bg-white dark:bg-[#0E2038] px-3.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="tanker-address" className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
              Full Delivery Address
            </label>
            <input
              id="tanker-address"
              type="text"
              required
              maxLength={FIELD_LIMITS.addressMax}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="House / Street number and block"
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-[#1E3A5F] bg-white dark:bg-[#0E2038] px-3.5 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label htmlFor="tanker-landmark" className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
              Nearby Landmark (optional)
            </label>
            <input
              id="tanker-landmark"
              type="text"
              maxLength={FIELD_LIMITS.landmarkMax}
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder="Near mosque, park, or main gate"
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-[#1E3A5F] bg-white dark:bg-[#0E2038] px-3.5 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label htmlFor="tanker-notes" className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
              Delivery Notes (optional)
            </label>
            <textarea
              id="tanker-notes"
              rows={2}
              maxLength={FIELD_LIMITS.notesMax}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Gate code, pipe length needed, or preferred call timing"
              className="w-full rounded-xl border border-slate-300 dark:border-[#1E3A5F] bg-white dark:bg-[#0E2038] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-[#0E2038] border border-slate-200 dark:border-[#1E3A5F] px-4 py-3 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Estimated total</p>
              <p className="text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                {formatCurrency(estimatedCost)}
              </p>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 text-right tabular-nums">
              {capacity.toLocaleString('en-US')} gal · {waterType === 'drinking' ? 'Sweet' : 'Domestic'}
            </p>
          </div>

          <div className="flex items-center gap-3 pt-1 pb-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] px-5 rounded-xl bg-slate-100 dark:bg-[#132847] text-slate-700 dark:text-slate-200 text-sm font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 min-h-[48px] rounded-xl bg-cyan-600 text-white text-sm font-semibold hover:bg-cyan-500 transition disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Saving...' : editingOrder ? 'Save Changes' : 'Confirm Tanker Order'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
