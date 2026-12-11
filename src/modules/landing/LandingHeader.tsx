import { LogIn, ArrowUpRight } from 'lucide-react';
import { landingConfig } from '../../config/extendedLoader';
import { BrandLogo } from '../../components/BrandLogo';

interface LandingHeaderProps {
  isAuthenticated: boolean;
  onGoToPortal: () => void;
}

export function LandingHeader({ isAuthenticated, onGoToPortal }: LandingHeaderProps) {
  return (
    <header className="sticky top-0 z-40 bg-[#101010]/95 backdrop-blur border-b border-white/10 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <a href="#topo" className="flex items-center" aria-label="Grity Studio - Início">
          <BrandLogo variant="dark" className="h-9 w-auto" />
        </a>

        <nav className="hidden md:flex items-center gap-6" aria-label="Navegação principal">
          {landingConfig.navigation.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-xs font-display font-semibold text-neutral-300 hover:text-[#FF7A00] transition"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <a
            href="#contato"
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/15 hover:border-[#FF7A00] text-xs font-display font-bold text-white transition"
          >
            {landingConfig.hero.primaryCta}
            <ArrowUpRight className="w-3.5 h-3.5 text-[#FF7A00]" />
          </a>
          <button
            type="button"
            onClick={onGoToPortal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF7A00] hover:bg-[#E56900] text-white text-xs font-display font-bold transition cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            {isAuthenticated ? 'Abrir Plataforma' : 'Entrar'}
          </button>
        </div>
      </div>
    </header>
  );
}
