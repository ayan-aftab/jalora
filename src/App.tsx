import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { auth, authPersistenceReady, isAdminUser, testConnection } from './lib/firebase';
import {
  adminUpdateTankerStatus,
  cancelTankerOrder,
  confirmTankerDelivered,
  createProblemReport,
  createTankerOrder,
  deleteProblemReport,
  deleteTankerOrder,
  ensureUserProfile,
  fetchProblemReports,
  fetchPublicProblemPins,
  fetchTankerOrders,
  ProblemReportInput,
  seedPakistanCivicOverview,
  TankerOrderInput,
  updateProblemReportDetails,
  updateProblemStatus,
  updateTankerOrderDetails,
  updateUserPreferences,
} from './lib/firestoreService';
import { useAppNavigation } from './lib/navigation';
import { useTheme } from './hooks/useTheme';
import {
  CombinedRecord,
  PAKISTAN_CITIES,
  ProblemReport,
  ProblemStatus,
  PublicProblemPin,
  TankerOrder,
  TankerStatus,
  UserContact,
  UserProfile,
} from './types/app';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
import { AppShell } from './components/AppShell';
import { JaloraLogo } from './components/JaloraLogo';
import { TankerFormSheet } from './components/TankerFormSheet';
import { ProblemFormSheet } from './components/ProblemFormSheet';
import { RecordDetailSheet } from './components/RecordDetailSheet';
import { HomePage } from './pages/HomePage';
import { TankersPage } from './pages/TankersPage';
import { LiveMapPage } from './pages/LiveMapPage';
import { ProblemsPage } from './pages/ProblemsPage';
import { TotalReportsPage } from './pages/TotalReportsPage';
import { ProfilePage } from './pages/ProfilePage';

function JaloraApp() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [contact, setContact] = useState<UserContact | null>(null);
  const [tankers, setTankers] = useState<TankerOrder[]>([]);
  const [problems, setProblems] = useState<ProblemReport[]>([]);
  const [publicPins, setPublicPins] = useState<PublicProblemPin[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [toast, setToast] = useState('');
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  // Sheets & Map focus state
  const [tankerSheetOpen, setTankerSheetOpen] = useState(false);
  const [editingTanker, setEditingTanker] = useState<TankerOrder | null>(null);
  const [prefillTanker, setPrefillTanker] = useState<TankerOrder | null>(null);

  const [problemSheetOpen, setProblemSheetOpen] = useState(false);
  const [editingProblem, setEditingProblem] = useState<ProblemReport | null>(null);
  const [initialLocation, setInitialLocation] = useState<{
    city: string;
    lat: number;
    lng: number;
  } | null>(null);

  const [selectedRecord, setSelectedRecord] = useState<CombinedRecord | null>(null);
  const [mapFocusCity, setMapFocusCity] = useState<string | null>(null);

  const { route, navigate, goBack, canGoBack } = useAppNavigation();
  const isAdmin = isAdminUser(user);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? '' : curr));
    }, 3400);
  }, []);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    testConnection();
    let unsubscribe: (() => void) | undefined;

    authPersistenceReady.finally(() => {
      unsubscribe = onAuthStateChanged(auth, (nextUser) => {
        setUser(nextUser);
        setAuthReady(true);
      });
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const reloadAll = useCallback(async (activeUser: User) => {
    setDataLoading(true);
    const adminFlag = isAdminUser(activeUser);
    try {
      const [
        { profile: nextProfile, contact: nextContact },
        nextTankers,
        nextProblems,
        nextPins,
      ] = await Promise.all([
        ensureUserProfile(
          activeUser.uid,
          activeUser.displayName || 'Resident',
          activeUser.email || '',
        ),
        fetchTankerOrders(activeUser.uid, adminFlag),
        fetchProblemReports(activeUser.uid, adminFlag),
        fetchPublicProblemPins(),
      ]);
      setProfile(nextProfile);
      setContact(nextContact);
      setTankers(nextTankers);
      setProblems(nextProblems);
      setPublicPins(nextPins);
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    reloadAll(user);
  }, [authReady, user, reloadAll]);

  const handleSignOut = async () => {
    await signOut(auth);
    setProfile(null);
    setContact(null);
    setTankers([]);
    setProblems([]);
    setPublicPins([]);
    setSelectedRecord(null);
    navigate('home');
  };

  const defaults = {
    area: profile?.defaultArea || '',
    address: contact?.defaultAddress || '',
    phone: contact?.phone || '',
  };

  const ownerName = profile?.displayName || user?.displayName || 'Resident';

  const openNewProblemForCity = (cityName?: string) => {
    setEditingProblem(null);
    if (cityName) {
      const found = PAKISTAN_CITIES.find((c) => c.name === cityName);
      setInitialLocation(found ? { city: found.name, lat: found.lat, lng: found.lng } : null);
    } else {
      setInitialLocation(null);
    }
    setProblemSheetOpen(true);
  };

  const handleTankerSubmit = async (input: TankerOrderInput) => {
    if (!user) return;
    if (editingTanker) {
      await updateTankerOrderDetails(editingTanker.id, input);
      showToast('Tanker order updated.');
    } else {
      await createTankerOrder(user.uid, ownerName, input);
      showToast('Water tanker order confirmed.');
    }
    setEditingTanker(null);
    setPrefillTanker(null);
    await reloadAll(user);
  };

  const handleProblemSubmit = async (input: ProblemReportInput) => {
    if (!user) return;
    if (editingProblem) {
      await updateProblemReportDetails(editingProblem.id, input);
      showToast('Problem report updated.');
      await reloadAll(user);
    } else {
      await createProblemReport(user.uid, ownerName, input);
      showToast('Problem pinned live on the Pakistan map!');
      setMapFocusCity(input.city);
      await reloadAll(user);
      navigate('map');
    }
    setEditingProblem(null);
    setInitialLocation(null);
  };

  const handleSeedPakistan = async () => {
    if (!user) return;
    const count = await seedPakistanCivicOverview(user.uid, ownerName);
    showToast(`Added ${count} sample Pakistan civic reports.`);
    await reloadAll(user);
  };

  const handleCancelTanker = async (orderId: string, notes: string) => {
    if (!user) return;
    await cancelTankerOrder(orderId, notes);
    showToast('Tanker order cancelled.');
    await reloadAll(user);
  };

  const handleConfirmDelivered = async (orderId: string) => {
    if (!user) return;
    await confirmTankerDelivered(orderId);
    showToast('Tanker delivery confirmed.');
    await reloadAll(user);
  };

  const handleAdminTankerStatus = async (orderId: string, status: TankerStatus, notes: string) => {
    if (!user) return;
    await adminUpdateTankerStatus(orderId, status, notes);
    showToast(`Order marked ${status}.`);
    await reloadAll(user);
  };

  const handleDeleteTanker = async (orderId: string) => {
    if (!user) return;
    await deleteTankerOrder(orderId);
    showToast('Tanker order deleted.');
    await reloadAll(user);
  };

  const handleUpdateProblemStatus = async (reportId: string, status: ProblemStatus, note: string) => {
    if (!user) return;
    await updateProblemStatus(reportId, status, note);
    showToast(`Report marked ${status.replace('_', ' ')}.`);
    await reloadAll(user);
  };

  const handleDeleteProblem = async (reportId: string) => {
    if (!user) return;
    await deleteProblemReport(reportId);
    showToast('Problem report deleted.');
    await reloadAll(user);
  };

  const handleSavePreferences = async (payload: {
    displayName: string;
    defaultArea: string;
    email: string;
    phone: string;
    defaultAddress: string;
  }) => {
    if (!user) return;
    await updateUserPreferences(user.uid, payload);
    await reloadAll(user);
  };

  const quotaBanner = mapsQuotaExceeded ? (
    <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
      <span>
        Google Maps Platform quota reached. If you are the app owner, visit{' '}
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noopener noreferrer"
          className="underline font-semibold text-amber-950 hover:text-amber-800"
        >
          maps developer site
        </a>{' '}
        for instructions to update your account.
      </span>
    </div>
  ) : null;

  if (!authReady) {
    return (
      <>
        {quotaBanner}
        <div className="min-h-screen bg-[#F4F7FB] dark:bg-[#010D1E] flex flex-col items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35 }}
            className="flex flex-col items-center"
          >
            <JaloraLogo variant="full" className="h-14 w-auto" />
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              Restoring your session...
            </p>
          </motion.div>
        </div>
      </>
    );
  }

  if (!user) {
    return (
      <>
        {quotaBanner}
        <AuthGate theme={theme} onToggleTheme={toggleTheme} />
      </>
    );
  }

  return (
    <>
      {quotaBanner}
      <AppShell
        route={route}
        canGoBack={canGoBack}
        onNavigate={navigate}
        onBack={goBack}
        userName={ownerName}
        isAdmin={isAdmin}
        theme={theme}
        onToggleTheme={toggleTheme}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={route}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {route === 'home' && (
              <HomePage
                userName={ownerName}
                tankers={tankers}
                problems={problems}
                publicPins={publicPins}
                isDark={isDark}
                loading={dataLoading}
                onNavigate={navigate}
                onOpenNewTanker={() => {
                  setEditingTanker(null);
                  setPrefillTanker(null);
                  setTankerSheetOpen(true);
                }}
                onReorderTanker={(order) => {
                  setEditingTanker(null);
                  setPrefillTanker(order);
                  setTankerSheetOpen(true);
                }}
                onOpenNewProblem={() => openNewProblemForCity()}
                onSelectRecord={setSelectedRecord}
              />
            )}

            {route === 'tankers' && (
              <TankersPage
                tankers={tankers}
                loading={dataLoading}
                onOpenNew={() => {
                  setEditingTanker(null);
                  setPrefillTanker(null);
                  setTankerSheetOpen(true);
                }}
                onReorder={(order) => {
                  setEditingTanker(null);
                  setPrefillTanker(order);
                  setTankerSheetOpen(true);
                }}
                onSelect={setSelectedRecord}
              />
            )}

            {route === 'map' && (
              <LiveMapPage
                problems={problems}
                publicPins={publicPins}
                currentUid={user.uid}
                isAdmin={isAdmin}
                isDark={isDark}
                initialFocusCity={mapFocusCity}
                onReportAtLocation={(city, lat, lng) => {
                  setEditingProblem(null);
                  setInitialLocation({ city, lat, lng });
                  setProblemSheetOpen(true);
                }}
                onOpenNewProblem={openNewProblemForCity}
                onSelectUserReport={setSelectedRecord}
                onSeedPakistan={handleSeedPakistan}
              />
            )}

            {route === 'problems' && (
              <ProblemsPage
                problems={problems}
                loading={dataLoading}
                onOpenNew={() => openNewProblemForCity()}
                onOpenMap={() => navigate('map')}
                onSelect={setSelectedRecord}
              />
            )}

            {route === 'total-reports' && (
              <TotalReportsPage
                tankers={tankers}
                problems={problems}
                publicPins={publicPins}
                isDark={isDark}
                loading={dataLoading}
                onBack={goBack}
                onSelect={setSelectedRecord}
              />
            )}

            {route === 'profile' && (
              <ProfilePage
                profile={profile}
                contact={contact}
                email={user.email || ''}
                isAdmin={isAdmin}
                theme={theme}
                onToggleTheme={toggleTheme}
                onSavePreferences={handleSavePreferences}
                onSignOut={handleSignOut}
              />
            )}
          </motion.div>
        </AnimatePresence>

        <TankerFormSheet
          open={tankerSheetOpen}
          onClose={() => {
            setTankerSheetOpen(false);
            setEditingTanker(null);
            setPrefillTanker(null);
          }}
          onSubmit={handleTankerSubmit}
          editingOrder={editingTanker}
          prefillOrder={prefillTanker}
          defaults={defaults}
        />

        <ProblemFormSheet
          open={problemSheetOpen}
          onClose={() => {
            setProblemSheetOpen(false);
            setEditingProblem(null);
            setInitialLocation(null);
          }}
          onSubmit={handleProblemSubmit}
          editingReport={editingProblem}
          defaults={defaults}
          initialLocation={initialLocation}
        />

        <RecordDetailSheet
          record={selectedRecord}
          isAdmin={isAdmin}
          onClose={() => setSelectedRecord(null)}
          onEditTanker={() => {
            if (selectedRecord?.kind !== 'tanker') return;
            setEditingTanker(selectedRecord.data);
            setSelectedRecord(null);
            setTankerSheetOpen(true);
          }}
          onCancelTanker={handleCancelTanker}
          onConfirmDelivered={handleConfirmDelivered}
          onAdminTankerStatus={handleAdminTankerStatus}
          onDeleteTanker={handleDeleteTanker}
          onReorderTanker={() => {
            if (selectedRecord?.kind !== 'tanker') return;
            setPrefillTanker(selectedRecord.data);
            setEditingTanker(null);
            setSelectedRecord(null);
            setTankerSheetOpen(true);
          }}
          onEditProblem={() => {
            if (selectedRecord?.kind !== 'problem') return;
            setEditingProblem(selectedRecord.data);
            setInitialLocation({
              city: selectedRecord.data.city,
              lat: selectedRecord.data.lat,
              lng: selectedRecord.data.lng,
            });
            setSelectedRecord(null);
            setProblemSheetOpen(true);
          }}
          onUpdateProblemStatus={handleUpdateProblemStatus}
          onDeleteProblem={handleDeleteProblem}
          onViewOnMap={(_lat, _lng, city) => {
            setMapFocusCity(city);
            navigate('map');
          }}
        />

        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              role="status"
              className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950 px-4 py-2.5 text-sm font-semibold shadow-lg whitespace-nowrap"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </AppShell>
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <JaloraApp />
      </ErrorBoundary>
    </MotionConfig>
  );
}
