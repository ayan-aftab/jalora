import { Timestamp } from 'firebase/firestore';

export type TankerCapacity = 1000 | 2000 | 5000 | 10000;
export type WaterType = 'drinking' | 'domestic';
export type UrgencyLevel = 'standard' | 'urgent';
export type DeliverySlot = 'asap' | 'morning' | 'afternoon' | 'evening';
export type TankerStatus = 'requested' | 'confirmed' | 'dispatched' | 'delivered' | 'cancelled';

export type ProblemCategory =
  | 'water_leakage'
  | 'broken_pipeline'
  | 'no_water'
  | 'drainage'
  | 'road_damage'
  | 'street_light'
  | 'garbage'
  | 'electricity';

export type ProblemPriority = 'low' | 'medium' | 'high' | 'emergency';
export type ProblemStatus = 'open' | 'in_progress' | 'resolved' | 'closed';

export interface UserProfile {
  uid: string;
  displayName: string;
  defaultArea: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface UserContact {
  ownerId: string;
  email: string;
  phone: string;
  defaultAddress: string;
  updatedAt: Timestamp;
}

export interface TankerOrder {
  id: string;
  ownerId: string;
  ownerName: string;
  referenceCode: string;
  capacityGallons: TankerCapacity;
  waterType: WaterType;
  urgency: UrgencyLevel;
  deliverySlot: DeliverySlot;
  area: string;
  address: string;
  phone: string;
  landmark: string;
  notes: string;
  estimatedCost: number;
  status: TankerStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface ProblemReport {
  id: string;
  ownerId: string;
  ownerName: string;
  referenceCode: string;
  category: ProblemCategory;
  priority: ProblemPriority;
  title: string;
  description: string;
  city: string;
  area: string;
  address: string;
  phone: string;
  lat: number;
  lng: number;
  aiSeverityScore: number;
  aiCritique: string;
  status: ProblemStatus;
  resolutionNote: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface PublicProblemPin {
  id: string;
  ownerId: string;
  referenceCode: string;
  category: ProblemCategory;
  priority: ProblemPriority;
  title: string;
  city: string;
  area: string;
  lat: number;
  lng: number;
  aiSeverityScore: number;
  aiCritique: string;
  status: ProblemStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface GeminiAnalysisResult {
  title: string;
  category: ProblemCategory;
  priority: ProblemPriority;
  severityScore: number;
  critique: string;
  recommendedAction: string;
  isRelevantIssue: boolean;
}

export type CombinedRecord =
  | { kind: 'tanker'; id: string; createdAtMs: number; data: TankerOrder }
  | { kind: 'problem'; id: string; createdAtMs: number; data: ProblemReport };

export interface PakistanCity {
  name: string;
  province: string;
  lat: number;
  lng: number;
}

export const PAKISTAN_CITIES: PakistanCity[] = [
  { name: 'Karachi', province: 'Sindh', lat: 24.8607, lng: 67.0011 },
  { name: 'Lahore', province: 'Punjab', lat: 31.5204, lng: 74.3587 },
  { name: 'Islamabad', province: 'ICT', lat: 33.6844, lng: 73.0479 },
  { name: 'Rawalpindi', province: 'Punjab', lat: 33.5651, lng: 73.0169 },
  { name: 'Faisalabad', province: 'Punjab', lat: 31.4504, lng: 73.1350 },
  { name: 'Multan', province: 'Punjab', lat: 30.1575, lng: 71.5249 },
  { name: 'Peshawar', province: 'KPK', lat: 34.0151, lng: 71.5249 },
  { name: 'Quetta', province: 'Balochistan', lat: 30.1798, lng: 66.9750 },
  { name: 'Hyderabad', province: 'Sindh', lat: 25.3960, lng: 68.3578 },
  { name: 'Gujranwala', province: 'Punjab', lat: 32.1877, lng: 74.1945 },
  { name: 'Sialkot', province: 'Punjab', lat: 32.4945, lng: 74.5229 },
  { name: 'Bahawalpur', province: 'Punjab', lat: 29.3956, lng: 71.6836 },
  { name: 'Sukkur', province: 'Sindh', lat: 27.7052, lng: 68.8574 },
  { name: 'Abbottabad', province: 'KPK', lat: 34.1688, lng: 73.2215 },
  { name: 'Gwadar', province: 'Balochistan', lat: 25.1264, lng: 62.3225 },
];

export const PAKISTAN_CENTER = { lat: 30.3753, lng: 69.3451 };

export function findNearestPakistanCity(lat: number, lng: number): PakistanCity {
  let best = PAKISTAN_CITIES[0];
  let minDist = Number.POSITIVE_INFINITY;
  for (const city of PAKISTAN_CITIES) {
    const d = Math.hypot(city.lat - lat, city.lng - lng);
    if (d < minDist) {
      minDist = d;
      best = city;
    }
  }
  return best;
}

export const FIELD_LIMITS = {
  displayNameMax: 80,
  cityMin: 2,
  cityMax: 60,
  areaMin: 2,
  areaMax: 80,
  addressMin: 5,
  addressMax: 200,
  phoneMin: 7,
  phoneMax: 20,
  landmarkMax: 160,
  notesMax: 400,
  titleMin: 3,
  titleMax: 120,
  descriptionMin: 5,
  descriptionMax: 800,
  resolutionNoteMax: 400,
  aiCritiqueMax: 500,
  emailMax: 160,
} as const;

export const PHONE_REGEX = /^[0-9+\-\s()]+$/;
export const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

export const TANKER_CAPACITIES: { value: TankerCapacity; label: string; basePrice: number; hint: string }[] = [
  { value: 1000, label: '1,000 gal', basePrice: 1800, hint: 'Small household' },
  { value: 2000, label: '2,000 gal', basePrice: 3200, hint: 'Standard home' },
  { value: 5000, label: '5,000 gal', basePrice: 6800, hint: 'Large house / plaza' },
  { value: 10000, label: '10,000 gal', basePrice: 12500, hint: 'Apartment / society' },
];

export const WATER_TYPE_LABELS: Record<WaterType, string> = {
  drinking: 'Sweet / Drinking',
  domestic: 'Domestic / Usage',
};

export const DELIVERY_SLOT_LABELS: Record<DeliverySlot, string> = {
  asap: 'Urgent (2–4 hrs)',
  morning: 'Morning (7–11 AM)',
  afternoon: 'Afternoon (12–4 PM)',
  evening: 'Evening (5–9 PM)',
};

export const TANKER_STATUS_LABELS: Record<TankerStatus, string> = {
  requested: 'Requested',
  confirmed: 'Confirmed',
  dispatched: 'Dispatched',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const PROBLEM_CATEGORY_LABELS: Record<ProblemCategory, string> = {
  water_leakage: 'Water Leakage',
  broken_pipeline: 'Broken Pipeline',
  no_water: 'No Water Supply',
  drainage: 'Drainage & Sewer',
  road_damage: 'Road Damage',
  street_light: 'Street Light',
  garbage: 'Garbage / Waste',
  electricity: 'Electricity',
};

export const PROBLEM_PRIORITY_LABELS: Record<ProblemPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  emergency: 'Emergency',
};

export const PROBLEM_STATUS_LABELS: Record<ProblemStatus, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  closed: 'Closed',
};

export function calculateTankerCost(
  capacity: TankerCapacity,
  waterType: WaterType,
  urgency: UrgencyLevel,
): number {
  const tier = TANKER_CAPACITIES.find((c) => c.value === capacity);
  const base = tier ? tier.basePrice : 1800;
  const sweetPremium = waterType === 'drinking' ? Math.round(base * 0.25) : 0;
  const urgentFee = urgency === 'urgent' ? 600 : 0;
  return Math.round(base + sweetPremium + urgentFee);
}

export function generateReferenceCode(prefix: 'TKR' | 'RPT'): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${prefix}-${suffix}`;
}

export function formatCurrency(amount: number): string {
  return `Rs ${amount.toLocaleString('en-US')}`;
}

export function formatDate(ts: Timestamp | null | undefined): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Just now';
  return ts.toDate().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(ts: Timestamp | null | undefined): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Just now';
  return ts.toDate().toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function getTankerStatusClasses(status: TankerStatus): string {
  switch (status) {
    case 'delivered':
      return 'text-emerald-700 dark:text-emerald-400';
    case 'dispatched':
      return 'text-cyan-700 dark:text-cyan-400';
    case 'confirmed':
      return 'text-indigo-700 dark:text-indigo-400';
    case 'cancelled':
      return 'text-rose-700 dark:text-rose-400';
    case 'requested':
    default:
      return 'text-amber-700 dark:text-amber-400';
  }
}

export function getProblemStatusClasses(status: ProblemStatus): string {
  switch (status) {
    case 'resolved':
      return 'text-emerald-700 dark:text-emerald-400';
    case 'closed':
      return 'text-slate-600 dark:text-slate-400';
    case 'in_progress':
      return 'text-cyan-700 dark:text-cyan-400';
    case 'open':
    default:
      return 'text-amber-700 dark:text-amber-400';
  }
}

export function getPriorityClasses(priority: ProblemPriority): string {
  switch (priority) {
    case 'emergency':
      return 'text-rose-700 dark:text-rose-400 font-semibold';
    case 'high':
      return 'text-amber-700 dark:text-amber-400 font-semibold';
    case 'medium':
      return 'text-cyan-700 dark:text-cyan-400 font-medium';
    case 'low':
    default:
      return 'text-slate-600 dark:text-slate-400 font-medium';
  }
}

export function getPinColor(priority: ProblemPriority, status: ProblemStatus): string {
  if (status === 'resolved' || status === 'closed') return '#059669';
  switch (priority) {
    case 'emergency':
      return '#E11D48';
    case 'high':
      return '#D97706';
    case 'medium':
      return '#0891B2';
    case 'low':
    default:
      return '#475569';
  }
}

export const ADMIN_EMAIL = 'ayanayanaftab777@gmail.com';
