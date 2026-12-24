import { useCallback, useEffect, useState } from 'react';

export type AppRoute =
  | 'home'
  | 'tankers'
  | 'map'
  | 'problems'
  | 'total-reports'
  | 'profile';

const VALID_ROUTES: AppRoute[] = ['home', 'tankers', 'map', 'problems', 'total-reports', 'profile'];

function parseHashRoute(): AppRoute {
  if (typeof window === 'undefined') return 'home';
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0].trim();
  if (VALID_ROUTES.includes(raw as AppRoute)) {
    return raw as AppRoute;
  }
  return 'home';
}

export function useAppNavigation() {
  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute());
  const [historyStack, setHistoryStack] = useState<AppRoute[]>(() => [parseHashRoute()]);

  useEffect(() => {
    const syncFromHash = () => {
      const next = parseHashRoute();
      setRoute(next);
      setHistoryStack((prev) => {
        if (prev[prev.length - 1] === next) return prev;
        return [...prev.slice(-20), next];
      });
    };

    window.addEventListener('hashchange', syncFromHash);
    window.addEventListener('popstate', syncFromHash);

    if (!window.location.hash) {
      window.history.replaceState({ route: 'home' }, '', '#/home');
    }

    return () => {
      window.removeEventListener('hashchange', syncFromHash);
      window.removeEventListener('popstate', syncFromHash);
    };
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    if (next === route) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const targetHash = `#/${next}`;
    window.history.pushState({ route: next }, '', targetHash);
    setRoute(next);
    setHistoryStack((prev) => [...prev.slice(-20), next]);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [route]);

  const goBack = useCallback(() => {
    if (historyStack.length > 1) {
      const nextStack = historyStack.slice(0, -1);
      const previous = nextStack[nextStack.length - 1] || 'home';
      setHistoryStack(nextStack);
      setRoute(previous);
      window.history.replaceState({ route: previous }, '', `#/${previous}`);
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    if (route !== 'home') {
      navigate('home');
    }
  }, [historyStack, route, navigate]);

  const canGoBack = route !== 'home';

  return {
    route,
    navigate,
    goBack,
    canGoBack,
  };
}
