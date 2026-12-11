import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

interface UseAuthSessionOptions {
  onNotify: (message: string) => void;
  onInviteAuthenticated: () => void;
}

export function useAuthSession({ onNotify, onInviteAuthenticated }: UseAuthSessionOptions) {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [needsPasswordSetup, setNeedsPasswordSetup] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const authError =
      searchParams.get('error_description') || hashParams.get('error_description');

    if (authError) {
      onNotify(`Link de acesso inválido ou expirado: ${authError}`);
      window.history.replaceState({}, document.title, '/login');
    }

    const isInviteOrRecovery =
      searchParams.get('invite') === '1' ||
      searchParams.get('type') === 'invite' ||
      searchParams.get('type') === 'recovery' ||
      hashParams.get('type') === 'invite' ||
      hashParams.get('type') === 'recovery';

    if (isInviteOrRecovery) {
      setNeedsPasswordSetup(true);
    }

    const tokenHash = searchParams.get('token_hash');
    const otpType = searchParams.get('type');
    const hasHashAccessToken = Boolean(hashParams.get('access_token'));

    let mounted = true;
    async function initAuth() {
      if (tokenHash && (otpType === 'invite' || otpType === 'recovery' || otpType === 'magiclink')) {
        const { data, error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: otpType,
        });
        if (!mounted) return;
        if (error) {
          onNotify(`Link de convite inválido ou expirado: ${error.message}`);
          window.history.replaceState({}, document.title, '/login');
        } else {
          setSession(data.session);
          setNeedsPasswordSetup(true);
          window.history.replaceState({}, document.title, '/app?invite=1');
          onInviteAuthenticated();
        }
        setAuthReady(true);
        return;
      }

      const { data } = await supabase.auth.getSession();
      if (!mounted) return;
      setSession(data.session);
      if (data.session && (isInviteOrRecovery || hasHashAccessToken)) {
        onInviteAuthenticated();
      }
      setAuthReady(true);
    }

    void initAuth();

    const { data: subscription } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      setAuthReady(true);
      if (event === 'PASSWORD_RECOVERY') {
        setNeedsPasswordSetup(true);
        onInviteAuthenticated();
      }
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, [onInviteAuthenticated, onNotify]);

  async function updatePassword(newPassword: string): Promise<boolean> {
    if (newPassword.length < 6) {
      onNotify('A nova senha deve ter pelo menos 6 caracteres.');
      return false;
    }
    setSavingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setNeedsPasswordSetup(false);
      window.history.replaceState({}, document.title, '/app');
      onNotify('Senha definitiva salva com sucesso!');
      return true;
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao definir senha.');
      return false;
    } finally {
      setSavingPassword(false);
    }
  }

  return {
    session,
    authReady,
    needsPasswordSetup,
    savingPassword,
    updatePassword,
  };
}
