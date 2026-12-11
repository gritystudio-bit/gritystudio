import { useCallback, useEffect, useState } from 'react';

export type AppRoute = 'landing' | 'login' | 'app' | 'portal';

interface ParsedRoute {
  route: AppRoute;
  portalToken: string | null;
}

function parsePath(pathname: string): ParsedRoute {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  if (normalized === '/login') {
    return { route: 'login', portalToken: null };
  }
  if (normalized === '/app' || normalized.startsWith('/app/')) {
    return { route: 'app', portalToken: null };
  }
  if (normalized.startsWith('/portal/')) {
    const token = decodeURIComponent(normalized.slice('/portal/'.length)).split('/')[0] ?? '';
    return { route: 'portal', portalToken: token || null };
  }
  return { route: 'landing', portalToken: null };
}

export function useSpaRoute() {
  const [parsed, setParsed] = useState<ParsedRoute>(() => parsePath(window.location.pathname));

  useEffect(() => {
    const handlePopState = () => {
      setParsed(parsePath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((nextPath: string, replace = false) => {
    if (window.location.pathname !== nextPath) {
      if (replace) {
        window.history.replaceState({}, document.title, nextPath);
      } else {
        window.history.pushState({}, document.title, nextPath);
      }
    }
    setParsed(parsePath(nextPath));
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  return {
    route: parsed.route,
    portalToken: parsed.portalToken,
    navigate,
  };
}
