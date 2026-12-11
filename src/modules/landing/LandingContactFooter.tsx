import { useState } from 'react';
import { Check, Copy, LogIn, Mail } from 'lucide-react';
import { brandConfig } from '../../config/loader';
import { landingConfig } from '../../config/extendedLoader';
import { BrandLogo } from '../../components/BrandLogo';

interface LandingContactFooterProps {
  isAuthenticated: boolean;
  onGoToPortal: () => void;
}

export function LandingContactFooter({
  isAuthenticated,
  onGoToPortal,
}: LandingContactFooterProps) {
  const [copied, setCopied] = useState(false);

  const mailtoHref = `mailto:${landingConfig.contact.email}?subject=${encodeURIComponent(
    landingConfig.contact.defaultSubject,
  )}&body=${encodeURIComponent(landingConfig.contact.defaultBody)}`;

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText(landingConfig.contact.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      <section id="contato" className="py-16 sm:py-24 bg-white border-t border-[#DEDEDB]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="rounded-3xl bg-[#101010] text-white p-8 sm:p-12 relative overflow-hidden border border-white/10">
            <div className="pointer-events-none absolute -bottom-32 -right-24 w-[360px] h-[360px] rounded-full border border-[#FF7A00]/20" />

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7">
                <span className="text-[11px] font-display font-extrabold tracking-[2px] uppercase text-[#FF7A00]">
                  {landingConfig.contact.eyebrow}
                </span>
                <h2 className="mt-2 text-2xl sm:text-3xl font-display font-extrabold tracking-tight">
                  {landingConfig.contact.title}
                </h2>
                <p className="mt-3 text-sm text-neutral-300 leading-relaxed">
                  {landingConfig.contact.subtitle}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <a
                    href={mailtoHref}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#FF7A00] hover:bg-[#E56900] text-white font-display font-bold text-sm transition"
                  >
                    <Mail className="w-4 h-4" />
                    {landingConfig.contact.ctaLabel}
                  </a>

                  <button
                    type="button"
                    onClick={() => void handleCopyEmail()}
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-display font-semibold text-xs transition cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400" />
                        E-mail copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 text-[#FF7A00]" />
                        {landingConfig.contact.copyEmailLabel}: {landingConfig.contact.email}
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-2xl bg-white/[0.05] border border-white/10 p-6 space-y-4">
                <div className="text-[11px] font-display font-extrabold uppercase tracking-[1.6px] text-[#FF7A00]">
                  Acesso Interno - Equipe Grity
                </div>
                <p className="text-xs text-neutral-300 leading-relaxed">
                  {landingConfig.contact.portalHint}
                </p>
                <button
                  type="button"
                  onClick={onGoToPortal}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white text-[#101010] hover:bg-[#FFF3E8] font-display font-bold text-xs transition cursor-pointer"
                >
                  <LogIn className="w-4 h-4 text-[#FF7A00]" />
                  {isAuthenticated ? 'Ir para a Plataforma' : landingConfig.contact.portalCta}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-[#101010] text-white border-t border-white/10 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <BrandLogo variant="dark" className="h-8 w-auto" />
            <div className="hidden sm:block h-5 w-px bg-white/15" />
            <p className="text-xs text-neutral-400">{brandConfig.tagline}</p>
          </div>
          <div className="text-xs text-neutral-400">
            Contato comercial:{' '}
            <a
              href={mailtoHref}
              className="text-[#FF7A00] hover:underline font-semibold"
            >
              {landingConfig.contact.email}
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
