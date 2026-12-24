import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DeliverySlot,
  FIELD_LIMITS,
  generateReferenceCode,
  PAKISTAN_CITIES,
  PHONE_REGEX,
  ProblemCategory,
  ProblemPriority,
  ProblemReport,
  ProblemStatus,
  PublicProblemPin,
  TankerCapacity,
  TankerOrder,
  TankerStatus,
  UrgencyLevel,
  UserContact,
  UserProfile,
  WaterType,
} from '../types/app';
import { db, handleFirestoreError, OperationType } from './firebase';

function clampString(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function clampCoord(lat: number, lng: number): { lat: number; lng: number } {
  const safeLat = Number.isFinite(lat) ? Math.max(22.0, Math.min(38.0, lat)) : 30.3753;
  const safeLng = Number.isFinite(lng) ? Math.max(60.0, Math.min(78.5, lng)) : 69.3451;
  return {
    lat: Number(safeLat.toFixed(6)),
    lng: Number(safeLng.toFixed(6)),
  };
}

export async function ensureUserProfile(
  uid: string,
  displayName: string,
  email: string,
): Promise<{ profile: UserProfile | null; contact: UserContact | null }> {
  const safeName = clampString(displayName || 'Resident', FIELD_LIMITS.displayNameMax) || 'Resident';
  const safeEmail = clampString(email || '', FIELD_LIMITS.emailMax);
  const profileRef = doc(db, 'users', uid);
  const contactRef = doc(db, 'users', uid, 'private', 'contact');

  let profile: UserProfile | null = null;
  let contact: UserContact | null = null;

  try {
    const profileSnap = await getDoc(profileRef);
    if (!profileSnap.exists()) {
      await setDoc(profileRef, {
        uid,
        displayName: safeName,
        defaultArea: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const fresh = await getDoc(profileRef);
      profile = fresh.exists() ? (fresh.data() as UserProfile) : null;
    } else {
      profile = profileSnap.data() as UserProfile;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }

  try {
    const contactSnap = await getDoc(contactRef);
    if (!contactSnap.exists()) {
      await setDoc(contactRef, {
        ownerId: uid,
        email: safeEmail,
        phone: '',
        defaultAddress: '',
        updatedAt: serverTimestamp(),
      });
      const freshContact = await getDoc(contactRef);
      contact = freshContact.exists() ? (freshContact.data() as UserContact) : null;
    } else {
      contact = contactSnap.data() as UserContact;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/private/contact`);
  }

  return { profile, contact };
}

export async function updateUserPreferences(
  uid: string,
  payload: { displayName: string; defaultArea: string; email: string; phone: string; defaultAddress: string },
): Promise<void> {
  const displayName = clampString(payload.displayName, FIELD_LIMITS.displayNameMax);
  const defaultArea = clampString(payload.defaultArea, FIELD_LIMITS.areaMax);
  const email = clampString(payload.email, FIELD_LIMITS.emailMax);
  const phone = clampString(payload.phone, FIELD_LIMITS.phoneMax);
  const defaultAddress = clampString(payload.defaultAddress, FIELD_LIMITS.addressMax);

  if (!displayName) throw new Error('Display name is required.');
  if (phone && !PHONE_REGEX.test(phone)) throw new Error('Enter a valid phone number.');

  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName,
      defaultArea,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }

  try {
    await updateDoc(doc(db, 'users', uid, 'private', 'contact'), {
      email,
      phone,
      defaultAddress,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/private/contact`);
  }
}

export async function fetchTankerOrders(uid: string, isAdmin: boolean): Promise<TankerOrder[]> {
  const path = 'tankerOrders';
  try {
    const q = isAdmin
      ? query(collection(db, path), orderBy('createdAt', 'desc'), limit(100))
      : query(
          collection(db, path),
          where('ownerId', '==', uid),
          limit(100),
        );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TankerOrder, 'id'>) }));
    return items.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface TankerOrderInput {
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
}

export async function createTankerOrder(
  uid: string,
  ownerName: string,
  input: TankerOrderInput,
): Promise<string> {
  const path = 'tankerOrders';
  const orderRef = doc(collection(db, path));
  const payload = {
    ownerId: uid,
    ownerName: clampString(ownerName || 'Resident', FIELD_LIMITS.displayNameMax) || 'Resident',
    referenceCode: generateReferenceCode('TKR'),
    capacityGallons: input.capacityGallons,
    waterType: input.waterType,
    urgency: input.urgency,
    deliverySlot: input.deliverySlot,
    area: clampString(input.area, FIELD_LIMITS.areaMax),
    address: clampString(input.address, FIELD_LIMITS.addressMax),
    phone: clampString(input.phone, FIELD_LIMITS.phoneMax),
    landmark: clampString(input.landmark, FIELD_LIMITS.landmarkMax),
    notes: clampString(input.notes, FIELD_LIMITS.notesMax),
    estimatedCost: Math.max(0, Math.min(1000000, Math.round(input.estimatedCost))),
    status: 'requested' as TankerStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(orderRef, payload);
    return orderRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${path}/${orderRef.id}`);
  }
}

export async function updateTankerOrderDetails(
  orderId: string,
  input: Pick<TankerOrderInput, 'deliverySlot' | 'area' | 'address' | 'phone' | 'landmark' | 'notes' | 'urgency' | 'estimatedCost'>,
): Promise<void> {
  const path = `tankerOrders/${orderId}`;
  try {
    await updateDoc(doc(db, 'tankerOrders', orderId), {
      deliverySlot: input.deliverySlot,
      area: clampString(input.area, FIELD_LIMITS.areaMax),
      address: clampString(input.address, FIELD_LIMITS.addressMax),
      phone: clampString(input.phone, FIELD_LIMITS.phoneMax),
      landmark: clampString(input.landmark, FIELD_LIMITS.landmarkMax),
      notes: clampString(input.notes, FIELD_LIMITS.notesMax),
      urgency: input.urgency,
      estimatedCost: Math.max(0, Math.min(1000000, Math.round(input.estimatedCost))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelTankerOrder(orderId: string, notes: string): Promise<void> {
  const path = `tankerOrders/${orderId}`;
  try {
    await updateDoc(doc(db, 'tankerOrders', orderId), {
      status: 'cancelled',
      notes: clampString(notes, FIELD_LIMITS.notesMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function confirmTankerDelivered(orderId: string): Promise<void> {
  const path = `tankerOrders/${orderId}`;
  try {
    await updateDoc(doc(db, 'tankerOrders', orderId), {
      status: 'delivered',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateTankerStatus(
  orderId: string,
  status: TankerStatus,
  notes: string,
): Promise<void> {
  const path = `tankerOrders/${orderId}`;
  try {
    await updateDoc(doc(db, 'tankerOrders', orderId), {
      status,
      notes: clampString(notes, FIELD_LIMITS.notesMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTankerOrder(orderId: string): Promise<void> {
  const path = `tankerOrders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'tankerOrders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchProblemReports(uid: string, isAdmin: boolean): Promise<ProblemReport[]> {
  const path = 'problemReports';
  try {
    const q = isAdmin
      ? query(collection(db, path), orderBy('createdAt', 'desc'), limit(100))
      : query(
          collection(db, path),
          where('ownerId', '==', uid),
          limit(100),
        );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => {
      const data = d.data() as Partial<ProblemReport>;
      const fallbackCity = PAKISTAN_CITIES[0];
      return {
        id: d.id,
        ownerId: data.ownerId || '',
        ownerName: data.ownerName || 'Resident',
        referenceCode: data.referenceCode || 'RPT-LEGACY',
        category: data.category || 'water_leakage',
        priority: data.priority || 'medium',
        title: data.title || 'Reported Issue',
        description: data.description || '',
        city: data.city || fallbackCity.name,
        area: data.area || '',
        address: data.address || '',
        phone: data.phone || '',
        lat: typeof data.lat === 'number' ? data.lat : fallbackCity.lat,
        lng: typeof data.lng === 'number' ? data.lng : fallbackCity.lng,
        aiSeverityScore: typeof data.aiSeverityScore === 'number' ? data.aiSeverityScore : 0,
        aiCritique: data.aiCritique || '',
        status: data.status || 'open',
        resolutionNote: data.resolutionNote || '',
        createdAt: data.createdAt || null,
        updatedAt: data.updatedAt || null,
      } satisfies ProblemReport;
    });
    return items.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicProblemPins(): Promise<PublicProblemPin[]> {
  const path = 'publicProblemPins';
  try {
    const q = query(
      collection(db, path),
      where('status', 'in', ['open', 'in_progress', 'resolved', 'closed']),
      limit(150),
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<PublicProblemPin, 'id'>),
    }));
    return items.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface ProblemReportInput {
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
}

export async function createProblemReport(
  uid: string,
  ownerName: string,
  input: ProblemReportInput,
): Promise<string> {
  const reportRef = doc(collection(db, 'problemReports'));
  const pinRef = doc(db, 'publicProblemPins', reportRef.id);
  const referenceCode = generateReferenceCode('RPT');
  const coords = clampCoord(input.lat, input.lng);
  const safeScore = Math.max(0, Math.min(10, Math.round(input.aiSeverityScore || 0)));
  const safeCritique = clampString(input.aiCritique || '', FIELD_LIMITS.aiCritiqueMax);
  const safeCity = clampString(input.city || 'Karachi', FIELD_LIMITS.cityMax);
  const safeArea = clampString(input.area, FIELD_LIMITS.areaMax);
  const safeTitle = clampString(input.title, FIELD_LIMITS.titleMax);

  const batch = writeBatch(db);
  batch.set(reportRef, {
    ownerId: uid,
    ownerName: clampString(ownerName || 'Resident', FIELD_LIMITS.displayNameMax) || 'Resident',
    referenceCode,
    category: input.category,
    priority: input.priority,
    title: safeTitle,
    description: clampString(input.description, FIELD_LIMITS.descriptionMax),
    city: safeCity,
    area: safeArea,
    address: clampString(input.address, FIELD_LIMITS.addressMax),
    phone: clampString(input.phone, FIELD_LIMITS.phoneMax),
    lat: coords.lat,
    lng: coords.lng,
    aiSeverityScore: safeScore,
    aiCritique: safeCritique,
    status: 'open' as ProblemStatus,
    resolutionNote: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(pinRef, {
    ownerId: uid,
    referenceCode,
    category: input.category,
    priority: input.priority,
    title: safeTitle,
    city: safeCity,
    area: safeArea,
    lat: coords.lat,
    lng: coords.lng,
    aiSeverityScore: safeScore,
    aiCritique: safeCritique,
    status: 'open' as ProblemStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return reportRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `problemReports/${reportRef.id}`);
  }
}

export async function updateProblemReportDetails(
  reportId: string,
  input: ProblemReportInput,
): Promise<void> {
  const coords = clampCoord(input.lat, input.lng);
  const safeScore = Math.max(0, Math.min(10, Math.round(input.aiSeverityScore || 0)));
  const safeCritique = clampString(input.aiCritique || '', FIELD_LIMITS.aiCritiqueMax);
  const safeCity = clampString(input.city || 'Karachi', FIELD_LIMITS.cityMax);
  const safeArea = clampString(input.area, FIELD_LIMITS.areaMax);
  const safeTitle = clampString(input.title, FIELD_LIMITS.titleMax);

  const batch = writeBatch(db);
  batch.update(doc(db, 'problemReports', reportId), {
    category: input.category,
    priority: input.priority,
    title: safeTitle,
    description: clampString(input.description, FIELD_LIMITS.descriptionMax),
    city: safeCity,
    area: safeArea,
    address: clampString(input.address, FIELD_LIMITS.addressMax),
    phone: clampString(input.phone, FIELD_LIMITS.phoneMax),
    lat: coords.lat,
    lng: coords.lng,
    aiSeverityScore: safeScore,
    aiCritique: safeCritique,
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(db, 'publicProblemPins', reportId), {
    category: input.category,
    priority: input.priority,
    title: safeTitle,
    city: safeCity,
    area: safeArea,
    lat: coords.lat,
    lng: coords.lng,
    aiSeverityScore: safeScore,
    aiCritique: safeCritique,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `problemReports/${reportId}`);
  }
}

export async function updateProblemStatus(
  reportId: string,
  status: ProblemStatus,
  resolutionNote: string,
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'problemReports', reportId), {
    status,
    resolutionNote: clampString(resolutionNote, FIELD_LIMITS.resolutionNoteMax),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'publicProblemPins', reportId), {
    status,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `problemReports/${reportId}`);
  }
}

export async function deleteProblemReport(reportId: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'problemReports', reportId));
  batch.delete(doc(db, 'publicProblemPins', reportId));

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `problemReports/${reportId}`);
  }
}

// Explicit user-triggered helper to populate sample city-wide Pakistan civic pins for map/chart exploration
export async function seedPakistanCivicOverview(
  uid: string,
  ownerName: string,
): Promise<number> {
  const samples: {
    city: string;
    area: string;
    address: string;
    category: ProblemCategory;
    priority: ProblemPriority;
    title: string;
    description: string;
    lat: number;
    lng: number;
    aiSeverityScore: number;
    aiCritique: string;
  }[] = [
    {
      city: 'Karachi',
      area: 'Gulshan-e-Iqbal Block 7',
      address: 'Main University Road service lane',
      category: 'broken_pipeline',
      priority: 'emergency',
      title: 'Burst main water supply line flooding lane',
      description: 'Major 12-inch water line ruptured near service lane causing heavy wastage and traffic backup.',
      lat: 24.9180,
      lng: 67.0971,
      aiSeverityScore: 9,
      aiCritique: 'Critical supply disruption with continuous potable water loss and road undermining risk.',
    },
    {
      city: 'Lahore',
      area: 'Johar Town Block G',
      address: 'Near Canal Bank service road',
      category: 'drainage',
      priority: 'high',
      title: 'Overflowing sewer drain after rainfall',
      description: 'Blocked manhole causing stagnant water across two residential streets.',
      lat: 31.4697,
      lng: 74.2728,
      aiSeverityScore: 7,
      aiCritique: 'High sanitation hazard affecting pedestrians and local water quality near street drains.',
    },
    {
      city: 'Islamabad',
      area: 'Sector G-10/4',
      address: 'Street 32 near corner park',
      category: 'no_water',
      priority: 'high',
      title: 'Low pressure and 36-hour water outage',
      description: 'Entire street facing dry overhead tanks; emergency tanker support requested.',
      lat: 33.6793,
      lng: 73.0156,
      aiSeverityScore: 8,
      aiCritique: 'Extended drinking water shortage impacting households; immediate tanker dispatch advised.',
    },
    {
      city: 'Rawalpindi',
      area: 'Satellite Town Block B',
      address: 'Murree Road link street 6',
      category: 'water_leakage',
      priority: 'medium',
      title: 'Steady valve leakage wasting clean water',
      description: 'Distribution valve dripping continuously onto pavement.',
      lat: 33.6362,
      lng: 73.0714,
      aiSeverityScore: 5,
      aiCritique: 'Moderate water loss; scheduled valve gasket replacement prevents escalation.',
    },
    {
      city: 'Faisalabad',
      area: 'Peoples Colony 1',
      address: 'D-Ground commercial loop',
      category: 'road_damage',
      priority: 'medium',
      title: 'Deep pothole near water hydrant',
      description: 'Road edge collapsed around hydrant valve causing vehicle hazard.',
      lat: 31.4106,
      lng: 73.1112,
      aiSeverityScore: 6,
      aiCritique: 'Moderate road safety risk, worse during night visibility or rain.',
    },
    {
      city: 'Multan',
      area: 'Gulgasht Colony',
      address: 'Bosan Road sector C',
      category: 'street_light',
      priority: 'low',
      title: 'Three street lights offline on lane',
      description: 'Dark stretch near water filtration point after sunset.',
      lat: 30.2202,
      lng: 71.4718,
      aiSeverityScore: 3,
      aiCritique: 'Low-severity electrical maintenance item impacting nighttime pedestrian safety.',
    },
    {
      city: 'Peshawar',
      area: 'Hayatabad Phase 3',
      address: 'Sector K-2 main boulevard',
      category: 'garbage',
      priority: 'medium',
      title: 'Uncollected waste blocking stormwater grate',
      description: 'Solid waste pile covering street drain inlet before weather shift.',
      lat: 33.9937,
      lng: 71.4418,
      aiSeverityScore: 5,
      aiCritique: 'Moderate drainage obstruction risk if waste is not cleared promptly.',
    },
    {
      city: 'Quetta',
      area: 'Jinnah Town',
      address: 'Samungli Road cross street 4',
      category: 'no_water',
      priority: 'emergency',
      title: 'Tube-well pump outage in sector',
      description: 'Community supply halted since morning due to pump motor fault.',
      lat: 30.2036,
      lng: 66.9964,
      aiSeverityScore: 9,
      aiCritique: 'Emergency community supply failure requiring rapid motor repair and tanker relief.',
    },
  ];

  const batch = writeBatch(db);
  for (const s of samples) {
    const ref = doc(collection(db, 'problemReports'));
    const pinRef = doc(db, 'publicProblemPins', ref.id);
    const code = generateReferenceCode('RPT');
    batch.set(ref, {
      ownerId: uid,
      ownerName: clampString(ownerName || 'Resident', FIELD_LIMITS.displayNameMax) || 'Resident',
      referenceCode: code,
      category: s.category,
      priority: s.priority,
      title: s.title,
      description: s.description,
      city: s.city,
      area: s.area,
      address: s.address,
      phone: '0300-0000000',
      lat: s.lat,
      lng: s.lng,
      aiSeverityScore: s.aiSeverityScore,
      aiCritique: s.aiCritique,
      status: 'open',
      resolutionNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(pinRef, {
      ownerId: uid,
      referenceCode: code,
      category: s.category,
      priority: s.priority,
      title: s.title,
      city: s.city,
      area: s.area,
      lat: s.lat,
      lng: s.lng,
      aiSeverityScore: s.aiSeverityScore,
      aiCritique: s.aiCritique,
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return samples.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'problemReports');
  }
}
