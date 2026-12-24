import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  Crosshair,
  Loader2,
  ScanSearch,
  X,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import {
  FIELD_LIMITS,
  findNearestPakistanCity,
  GeminiAnalysisResult,
  PAKISTAN_CITIES,
  PHONE_REGEX,
  PROBLEM_CATEGORY_LABELS,
  PROBLEM_PRIORITY_LABELS,
  ProblemCategory,
  ProblemPriority,
  ProblemReport,
} from '../types/app';
import { ProblemReportInput } from '../lib/firestoreService';

interface ProblemFormSheetProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: ProblemReportInput) => Promise<void>;
  editingReport?: ProblemReport | null;
  defaults: { area: string; address: string; phone: string };
  initialLocation?: { city: string; lat: number; lng: number } | null;
}

export const ProblemFormSheet: React.FC<ProblemFormSheetProps> = ({
  open,
  onClose,
  onSubmit,
  editingReport,
  defaults,
  initialLocation,
}) => {
  const [category, setCategory] = useState<ProblemCategory>('water_leakage');
  const [priority, setPriority] = useState<ProblemPriority>('medium');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState('Karachi');
  const [area, setArea] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [lat, setLat] = useState(PAKISTAN_CITIES[0].lat);
  const [lng, setLng] = useState(PAKISTAN_CITIES[0].lng);

  // Photo & Gemini analysis state
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [photoBase64, setPhotoBase64] = useState<string>('');
  const [photoMime, setPhotoMime] = useState<string>('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<GeminiAnalysisResult | null>(null);
  const [aiSeverityScore, setAiSeverityScore] = useState(0);
  const [aiCritique, setAiCritique] = useState('');

  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setError('');
    setAnalysis(null);
    setPhotoPreview('');
    setPhotoBase64('');
    setPhotoMime('');

    if (editingReport) {
      setCategory(editingReport.category);
      setPriority(editingReport.priority);
      setTitle(editingReport.title);
      setDescription(editingReport.description);
      setCity(editingReport.city || 'Karachi');
      setArea(editingReport.area);
      setAddress(editingReport.address);
      setPhone(editingReport.phone);
      setLat(editingReport.lat || PAKISTAN_CITIES[0].lat);
      setLng(editingReport.lng || PAKISTAN_CITIES[0].lng);
      setAiSeverityScore(editingReport.aiSeverityScore || 0);
      setAiCritique(editingReport.aiCritique || '');
    } else {
      const locCity = initialLocation?.city || 'Karachi';
      const cityObj = PAKISTAN_CITIES.find((c) => c.name === locCity) || PAKISTAN_CITIES[0];
      setCategory('water_leakage');
      setPriority('medium');
      setTitle('');
      setDescription('');
      setCity(cityObj.name);
      setArea(defaults.area);
      setAddress(defaults.address);
      setPhone(defaults.phone);
      setLat(initialLocation?.lat ?? cityObj.lat);
      setLng(initialLocation?.lng ?? cityObj.lng);
      setAiSeverityScore(0);
      setAiCritique('');
    }
  }, [open, editingReport, defaults.area, defaults.address, defaults.phone, initialLocation]);

  if (!open) return null;

  const handleCityChange = (nextCity: string) => {
    setCity(nextCity);
    const found = PAKISTAN_CITIES.find((c) => c.name === nextCity);
    if (found) {
      setLat(found.lat);
      setLng(found.lng);
    }
  };

  const handleUseGPS = () => {
    if (!navigator.geolocation) {
      setError('GPS location is not supported on this device.');
      return;
    }
    setLocating(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(6));
        const nextLng = Number(pos.coords.longitude.toFixed(6));
        const nearest = findNearestPakistanCity(nextLat, nextLng);
        setLat(nextLat);
        setLng(nextLng);
        setCity(nearest.name);
        setLocating(false);
      },
      () => {
        setError('Could not read GPS location. Select your city manually instead.');
        setLocating(false);
      },
      { timeout: 8000 },
    );
  };

  const handlePhotoSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please upload a JPEG, PNG, or WebP photo.');
      return;
    }
    if (file.size > 4.5 * 1024 * 1024) {
      setError('Please choose a photo smaller than 4.5 MB.');
      return;
    }
    setError('');
    setAnalysis(null);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setPhotoPreview(dataUrl);
      setPhotoBase64(dataUrl);
      setPhotoMime(file.type);
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyzePhoto = async () => {
    if (!photoBase64 || !photoMime) return;
    setAnalyzing(true);
    setError('');
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) {
        setError('Please sign in to analyze problem photos.');
        return;
      }
      const res = await fetch('/api/analyze-problem', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          imageBase64: photoBase64,
          mimeType: photoMime,
          city,
          userNote: description.trim().slice(0, 280),
        }),
      });
      const data = (await res.json()) as GeminiAnalysisResult & { error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not analyze the uploaded photo.');
        return;
      }
      setAnalysis(data);
      setAiSeverityScore(data.severityScore);
      setAiCritique(data.critique);
      if (data.isRelevantIssue) {
        setCategory(data.category);
        setPriority(data.priority);
        if (!title.trim()) setTitle(data.title);
        if (!description.trim()) {
          setDescription(`${data.critique} Recommended: ${data.recommendedAction}`);
        }
      }
    } catch {
      setError('Network error while analyzing photo. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanTitle = title.trim();
    const cleanDesc = description.trim();
    const cleanArea = area.trim();
    const cleanAddress = address.trim();
    const cleanPhone = phone.trim();

    if (cleanTitle.length < FIELD_LIMITS.titleMin) {
      setError('Please enter a short problem title (at least 3 characters).');
      return;
    }
    if (cleanDesc.length < FIELD_LIMITS.descriptionMin) {
      setError('Please describe the problem briefly (at least 5 characters).');
      return;
    }
    if (cleanArea.length < FIELD_LIMITS.areaMin) {
      setError('Please specify the area or sector.');
      return;
    }
    if (cleanAddress.length < FIELD_LIMITS.addressMin) {
      setError('Please enter the street or location address.');
      return;
    }
    if (cleanPhone.length < FIELD_LIMITS.phoneMin || !PHONE_REGEX.test(cleanPhone)) {
      setError('Please enter a valid phone number.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        category,
        priority,
        title: cleanTitle,
        description: cleanDesc,
        city,
        area: cleanArea,
        address: cleanAddress,
        phone: cleanPhone,
        lat,
        lng,
        aiSeverityScore,
        aiCritique,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editingReport ? 'Edit Problem Report' : 'Report a Problem'}
    >
      <div className="w-full sm:max-w-xl bg-white dark:bg-[#0A1628] rounded-t-3xl sm:rounded-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
        <div className="px-4 sm:px-6 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back"
              className="min-h-[40px] min-w-[40px] -ml-1 flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 sm:hidden cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              {editingReport ? 'Edit Problem Report' : 'Report a Problem'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="hidden sm:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-4 sm:px-6 py-5 space-y-4 flex-1">
          {error && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-sm text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* Photo upload + Gemini criticality analysis */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#061021] p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Photo Severity Check
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Upload a photo to assess criticality before pinning live on the map.
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                onChange={handlePhotoSelected}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer shrink-0"
              >
                <Camera className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                {photoPreview ? 'Change Photo' : 'Add Photo'}
              </button>
            </div>

            {photoPreview && (
              <div className="space-y-3">
                <img
                  src={photoPreview}
                  alt="Uploaded civic issue preview"
                  className="w-full h-40 object-cover rounded-xl border border-slate-200 dark:border-slate-700"
                />
                <button
                  type="button"
                  disabled={analyzing}
                  onClick={handleAnalyzePhoto}
                  className="w-full min-h-[44px] rounded-xl bg-[#0891B2] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#0E7490] disabled:opacity-60 cursor-pointer"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Analyzing photo severity...
                    </>
                  ) : (
                    <>
                      <ScanSearch className="w-4 h-4" />
                      Analyze Criticality with Gemini
                    </>
                  )}
                </button>
              </div>
            )}

            {(analysis || aiSeverityScore > 0) && (
              <div className="rounded-xl bg-white dark:bg-[#0A1628] border border-cyan-200 dark:border-cyan-900/70 p-3 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-cyan-800 dark:text-cyan-300">
                    Criticality Score: {aiSeverityScore}/10
                  </span>
                  <span className="font-semibold text-slate-600 dark:text-slate-400">
                    {PROBLEM_PRIORITY_LABELS[priority]} priority
                  </span>
                </div>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  {aiCritique}
                </p>
                {analysis?.recommendedAction && (
                  <p className="text-slate-500 dark:text-slate-400">
                    Action: {analysis.recommendedAction}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prob-category" className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
                Category
              </label>
              <select
                id="prob-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ProblemCategory)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#061021] px-3 text-sm text-slate-900 dark:text-slate-100"
              >
                {(Object.keys(PROBLEM_CATEGORY_LABELS) as ProblemCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {PROBLEM_CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="prob-priority" className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
                Priority
              </label>
              <select
                id="prob-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as ProblemPriority)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#061021] px-3 text-sm text-slate-900 dark:text-slate-100"
              >
                {(Object.keys(PROBLEM_PRIORITY_LABELS) as ProblemPriority[]).map((p) => (
                  <option key={p} value={p}>
                    {PROBLEM_PRIORITY_LABELS[p]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="prob-title" className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
              Problem Title
            </label>
            <input
              id="prob-title"
              type="text"
              required
              maxLength={FIELD_LIMITS.titleMax}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Main pipeline leaking near Street 4"
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#061021] px-3.5 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="prob-desc" className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
              Description
            </label>
            <textarea
              id="prob-desc"
              rows={3}
              required
              maxLength={FIELD_LIMITS.descriptionMax}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what happened, duration, and any safety risk"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#061021] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          {/* Pakistan City & Live GPS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <div>
              <label htmlFor="prob-city" className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
                City (Pakistan)
              </label>
              <select
                id="prob-city"
                value={city}
                onChange={(e) => handleCityChange(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#061021] px-3 text-sm text-slate-900 dark:text-slate-100"
              >
                {PAKISTAN_CITIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.province})
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={handleUseGPS}
              disabled={locating}
              className="min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#061021] text-sm font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Crosshair className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              {locating ? 'Locating...' : 'Use Live GPS'}
            </button>
          </div>
          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 -mt-2 tabular-nums">
            Map pin coordinates: {lat.toFixed(4)}, {lng.toFixed(4)}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prob-area" className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
                Area / Sector
              </label>
              <input
                id="prob-area"
                type="text"
                required
                maxLength={FIELD_LIMITS.areaMax}
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g. Block C, Gulshan"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#061021] px-3.5 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="prob-phone" className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
                Contact Phone
              </label>
              <input
                id="prob-phone"
                type="tel"
                required
                maxLength={FIELD_LIMITS.phoneMax}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0300-1234567"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#061021] px-3.5 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prob-address" className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
              Exact Location / Address
            </label>
            <input
              id="prob-address"
              type="text"
              required
              maxLength={FIELD_LIMITS.addressMax}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street number, pole number, or nearby shop"
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#061021] px-3.5 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center gap-3 pt-2 pb-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] px-5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 min-h-[48px] rounded-xl bg-[#0891B2] text-white text-sm font-semibold hover:bg-[#0E7490] transition disabled:opacity-60 cursor-pointer"
            >
              {submitting
                ? 'Publishing...'
                : editingReport
                  ? 'Save Changes'
                  : 'Publish & Pin on Map'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
