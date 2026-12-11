import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { useAuthSession } from './hooks/useAuthSession';
import { useSpaRoute } from './hooks/useSpaRoute';
import { LandingPage } from './modules/landing/LandingPage';

const AuthenticatedApp = lazy(() =>
  import('./components/AuthenticatedApp').then((mod) => ({ default: mod.AuthenticatedApp })),
);

const ClientProjectPortal = lazy(() =>
  import('./modules/portal/ClientProjectPortal').then((mod) => ({
    default: mod.ClientProjectPortal,
  })),
);

function FullscreenLoader({ label }: { label: string }) {
  return (
    <div className="min-h-screen bg-[#101010] text-white flex items-center justify-center">
      <div className="flex items-center gap-3 text-sm font-display font-bold">
        <RefreshCw className="w-5 h-5 text-[#FF7A00] animate-spin" />
        {label}
      </div>
    </div>
  );
}

export function App() {
  const { route, portalToken, navigate } = useSpaRoute();
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 3600);
  }, []);

  const handleInviteAuthenticated = useCallback(() => {
    navigate('/app', true);
  }, [navigate]);

  const { session, authReady, needsPasswordSetup, savingPassword, updatePassword } =
    useAuthSession({
      onNotify: notify,
      onInviteAuthenticated: handleInviteAuthenticated,
    });

  useEffect(() => {
    if (!authReady) return;
    if (route === 'login' && session) {
      navigate('/app', true);
    } else if (route === 'app' && !session) {
      navigate('/login', true);
    }
  }, [authReady, navigate, route, session]);

  const isAuthTransitioning =
    route !== 'portal' &&
    !authReady &&
    (route === 'app' || route === 'login' || window.location.search.includes('token_hash'));

  return (
    <>
      {route === 'portal' ? (
        <Suspense fallback={<FullscreenLoader label="Carregando portal do projeto..." />}>
          <ClientProjectPortal token={portalToken} onGoToSite={() => navigate('/')} />
        </Suspense>
      ) : isAuthTransitioning ? (
        <FullscreenLoader label="Validando sessão na Grity Studio..." />
      ) : route === 'landing' ? (
        <LandingPage
          isAuthenticated={Boolean(session)}
          onGoToPortal={() => navigate(session ? '/app' : '/login')}
        />
      ) : route === 'login' || !session ? (
        <AuthScreen onBackToSite={() => navigate('/')} />
      ) : (
        <Suspense fallback={<FullscreenLoader label="Carregando plataforma Grity Studio..." />}>
          <AuthenticatedApp
            session={session}
            needsPasswordSetup={needsPasswordSetup}
            savingPassword={savingPassword}
            onUpdatePassword={updatePassword}
            onGoToSite={() => navigate('/')}
            onNotify={notify}
          />
        </Suspense>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 bg-[#101010] text-white border-l-4 border-[#FF7A00] px-4 py-3 rounded-xl shadow-2xl text-xs font-semibold max-w-md"
        >
          {toast}
        </div>
      )}
    </>
  );
}
