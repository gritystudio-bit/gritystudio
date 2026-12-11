import { CheckCircle2, Code2, Landmark } from 'lucide-react';
import { landingConfig } from '../../config/extendedLoader';

export function LandingSolutions() {
  return (
    <section id="solucoes" className="py-16 sm:py-24 bg-[#F7F7F5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-12">
          <span className="text-[11px] font-display font-extrabold tracking-[2px] uppercase text-[#FF7A00]">
            {landingConfig.solutionsSection.eyebrow}
          </span>
          <h2 className="mt-2 text-2xl sm:text-4xl font-display font-extrabold text-[#171717] tracking-tight">
            {landingConfig.solutionsSection.title}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#6E6E6E] leading-relaxed">
            {landingConfig.solutionsSection.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {landingConfig.solutionsSection.pillars.map((pillar) => {
            const Icon = pillar.id === 'dev_saas' ? Code2 : Landmark;
            const isPrimaryDark = pillar.id === 'dev_saas';

            return (
              <article
                key={pillar.id}
                className={`rounded-2xl p-7 sm:p-8 border transition ${
                  isPrimaryDark
                    ? 'bg-[#101010] text-white border-[#101010] shadow-xl'
                    : 'bg-white text-[#171717] border-[#DEDEDB] shadow-sm'
                }`}
              >
                <div className="flex items-center justify-between gap-3 mb-5">
                  <span className="text-[11px] font-display font-extrabold uppercase tracking-[1.6px] text-[#FF7A00]">
                    {pillar.badge}
                  </span>
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      isPrimaryDark ? 'bg-[#FF7A00]/15 text-[#FF7A00]' : 'bg-[#FFF3E8] text-[#FF7A00]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                </div>

                <h3 className="text-xl sm:text-2xl font-display font-extrabold tracking-tight">
                  {pillar.title}
                </h3>
                <p
                  className={`mt-3 text-sm leading-relaxed ${
                    isPrimaryDark ? 'text-neutral-300' : 'text-[#6E6E6E]'
                  }`}
                >
                  {pillar.summary}
                </p>

                <ul className="mt-6 space-y-3">
                  {pillar.deliverables.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm">
                      <CheckCircle2 className="w-4 h-4 text-[#FF7A00] shrink-0 mt-0.5" />
                      <span className={isPrimaryDark ? 'text-neutral-200' : 'text-[#171717]'}>
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5">
          {landingConfig.differentialsSection.items.map((diff, idx) => (
            <div
              key={diff.title}
              className="rounded-2xl bg-white border border-[#DEDEDB] p-6"
            >
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#FFF3E8] text-[#FF7A00] font-display font-extrabold text-xs mb-3">
                0{idx + 1}
              </span>
              <h3 className="font-display font-bold text-base text-[#171717]">{diff.title}</h3>
              <p className="mt-2 text-xs text-[#6E6E6E] leading-relaxed">{diff.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
