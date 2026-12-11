import { ArrowRight, Mail, ShieldCheck } from 'lucide-react';
import { landingConfig } from '../../config/extendedLoader';

interface LandingHeroProps {
  isAuthenticated: boolean;
  onGoToPortal: () => void;
}

export function LandingHero({ isAuthenticated, onGoToPortal }: LandingHeroProps) {
  const mailtoHref = `mailto:${landingConfig.contact.email}?subject=${encodeURIComponent(
    landingConfig.contact.defaultSubject,
  )}&body=${encodeURIComponent(landingConfig.contact.defaultBody)}`;

  return (
    <section
      id="topo"
      className="relative overflow-hidden bg-[#101010] text-white pt-16 pb-20 sm:pt-24 sm:pb-28"
    >
      <div className="pointer-events-none absolute -top-44 -right-32 w-[560px] h-[560px] rounded-full border border-[#FF7A00]/20" />
      <div className="pointer-events-none absolute -top-24 -right-10 w-[380px] h-[380px] rounded-full border border-[#FF7A00]/15" />
      <div className="pointer-events-none absolute -bottom-56 -left-32 w-[480px] h-[480px] rounded-full border border-white/5" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-[#FF7A00]/30 text-[11px] font-display font-extrabold tracking-[1.8px] uppercase text-[#FF7A00] mb-6">
            <ShieldCheck className="w-3.5 h-3.5" />
            {landingConfig.hero.eyebrow}
          </div>

          <h1 className="text-3xl sm:text-5xl font-display font-extrabold tracking-tight leading-[1.12] text-white">
            {landingConfig.hero.headline}
          </h1>

          <p className="mt-5 text-base sm:text-lg text-neutral-300 leading-relaxed max-w-2xl">
            {landingConfig.hero.subheadline}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href={mailtoHref}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#FF7A00] hover:bg-[#E56900] text-white font-display font-bold text-sm transition shadow-lg shadow-[#FF7A00]/20"
            >
              <Mail className="w-4 h-4" />
              {landingConfig.hero.primaryCta}
            </a>

            <a
              href="#solucoes"
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-display font-bold text-sm transition"
            >
              {landingConfig.hero.secondaryCta}
              <ArrowRight className="w-4 h-4 text-[#FF7A00]" />
            </a>

            <button
              type="button"
              onClick={onGoToPortal}
              className="inline-flex items-center gap-2 px-4 py-3.5 rounded-xl border border-white/15 hover:border-[#FF7A00]/60 text-neutral-200 hover:text-white font-display font-semibold text-xs transition cursor-pointer"
            >
              {isAuthenticated ? 'Acessar Plataforma Interna' : landingConfig.hero.loginCta}
            </button>
          </div>
        </div>

        <div className="mt-14 pt-8 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-5">
          {landingConfig.hero.highlights.map((item) => (
            <div
              key={item.value}
              className="rounded-2xl bg-white/[0.04] border border-white/10 px-5 py-4"
            >
              <div className="font-display font-extrabold text-xl text-[#FF7A00]">{item.value}</div>
              <div className="text-xs text-neutral-300 mt-1">{item.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
