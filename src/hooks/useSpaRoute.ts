import { useCallback, useEffect, useState } from 'react';

export type AppRoute = 'landing' | 'login' | 'app';

function parsePathToRoute(pathname: string): AppRoute {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  if (normalized === '/login') return 'login';
  if (normalized === '/app' || normalized.startsWith('/app/')) return 'app';
  return 'landing';
}

export function useSpaRoute() {
  const [route, setRoute] = useState<AppRoute>(() => parsePathToRoute(window.location.pathname));

  useEffect(() => {
    const handlePopState = () => {
      setRoute(parsePathToRoute(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((nextPath: '/' | '/login' | '/app', replace = false) => {
    if (window.location.pathname !== nextPath) {
      if (replace) {
        window.history.replaceState({}, document.title, nextPath);
      } else {
        window.history.pushState({}, document.title, nextPath);
      }
    }
    setRoute(parsePathToRoute(nextPath));
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  return { route, navigate };
}
