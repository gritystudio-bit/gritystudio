import { Building2, Layers } from 'lucide-react';
import { brandConfig } from '../../config/loader';
import { landingConfig } from '../../config/extendedLoader';

export function LandingMethodSegments() {
  return (
    <>
      <section id="metodo" className="py-16 sm:py-24 bg-white border-y border-[#DEDEDB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-12">
            <span className="text-[11px] font-display font-extrabold tracking-[2px] uppercase text-[#FF7A00]">
              {landingConfig.methodSection.eyebrow}
            </span>
            <h2 className="mt-2 text-2xl sm:text-4xl font-display font-extrabold text-[#171717] tracking-tight">
              {landingConfig.methodSection.title}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#6E6E6E] leading-relaxed">
              {landingConfig.methodSection.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {brandConfig.method.map((item, idx) => (
              <div
                key={item.step}
                className="rounded-2xl bg-[#F7F7F5] border border-[#DEDEDB] p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-display font-extrabold text-[#FF7A00]">
                      ETAPA 0{idx + 1}
                    </span>
                    <Layers className="w-4 h-4 text-[#6E6E6E]" />
                  </div>
                  <h3 className="text-lg font-display font-extrabold text-[#171717]">
                    {item.step}
                  </h3>
                  <p className="mt-2 text-xs text-[#6E6E6E] leading-relaxed">{item.description}</p>
                </div>
                <div className="mt-5 h-1 w-10 rounded-full bg-[#FF7A00]" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="segmentos" className="py-16 sm:py-24 bg-[#F7F7F5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <span className="text-[11px] font-display font-extrabold tracking-[2px] uppercase text-[#FF7A00]">
              {landingConfig.segmentsSection.eyebrow}
            </span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-display font-extrabold text-[#171717] tracking-tight">
              {landingConfig.segmentsSection.title}
            </h2>
            <p className="mt-2 text-sm text-[#6E6E6E] leading-relaxed">
              {landingConfig.segmentsSection.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
            {brandConfig.segments.map((segment) => (
              <div
                key={segment}
                className="rounded-xl bg-white border border-[#DEDEDB] px-4 py-3.5 flex items-center gap-2.5"
              >
                <Building2 className="w-4 h-4 text-[#FF7A00] shrink-0" />
                <span className="text-xs font-display font-bold text-[#171717]">{segment}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
