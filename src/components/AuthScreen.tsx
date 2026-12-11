import { useState, type FormEvent } from 'react';
import { ArrowLeft, Lock, Mail, ShieldCheck, LogIn } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { BrandLogo } from './BrandLogo';

interface AuthScreenProps {
  onBackToSite?: () => void;
}

export function AuthScreen({ onBackToSite }: AuthScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (!email.trim() || password.length < 6) {
      setErrorMessage('Informe um e-mail válido e sua senha de acesso.');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'E-mail ou senha inválidos.';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#101010] text-white flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-44 -right-32 w-[520px] h-[520px] rounded-full border border-[#FF7A00]/20" />
      <div className="pointer-events-none absolute -top-24 -right-12 w-[360px] h-[360px] rounded-full border border-[#FF7A00]/15" />

      <div className="w-full max-w-md relative z-10">
        <div className="flex flex-col items-center text-center mb-8">
          <BrandLogo variant="dark" className="h-14 w-auto mb-5" />
          <span className="text-[11px] font-display font-extrabold tracking-[2.4px] uppercase text-[#FF7A00]">
            Plataforma Grity Studio
          </span>
          <h1 className="text-2xl font-display font-extrabold tracking-tight mt-2">
            Comercial, Contratos &amp; Projetos
          </h1>
          <p className="text-sm text-neutral-400 mt-2">
            Acesso exclusivo para a equipe interna da Grity Studio. Clientes acompanham seus
            projetos pelo link exclusivo enviado pelo gestor.
          </p>
        </div>

        <div className="bg-white text-[#171717] rounded-2xl p-7 shadow-2xl border border-white/10">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold text-[#171717] mb-1.5"
              >
                E-mail corporativo
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#6E6E6E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@gritystudio.com.br"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold text-[#171717] mb-1.5"
              >
                Senha
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#6E6E6E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Digite sua senha"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20"
                />
              </div>
            </div>

            {errorMessage && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-800 font-medium">
                {errorMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#FF7A00] hover:bg-[#E56900] disabled:opacity-60 text-white font-display font-bold text-sm py-3 rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              {loading ? 'Entrando...' : 'Acessar Plataforma'}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-[#DEDEDB] flex items-center gap-2 text-[11px] text-[#6E6E6E]">
            <ShieldCheck className="w-4 h-4 text-[#FF7A00] shrink-0" />
            <span>
              Ambiente restrito. Novos acessos são liberados exclusivamente mediante convite do
              administrador.
            </span>
          </div>
        </div>

        {onBackToSite && (
          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-400 hover:text-[#FF7A00] transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Voltar para a página institucional
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
