import { pricingConfig } from '../../config/loader';
import { formatMilestonesSummary, type PricingBreakdown } from '../../domain/pricing';
import type { IpModelId } from '../../types/domain';
import type { ProposalDraft } from '../PricingWorkspace';

interface PricingFinancialControlsProps {
  draft: ProposalDraft;
  breakdown: PricingBreakdown;
  isConsultoria: boolean;
  onDraftChange: (patch: Partial<ProposalDraft>) => void;
}

export function PricingFinancialControls({
  draft,
  breakdown,
  isConsultoria,
  onDraftChange,
}: PricingFinancialControlsProps) {
  function applyMilestonePreset(presetId: string) {
    const preset = pricingConfig.milestonePresets.find((p) => p.id === presetId);
    if (!preset) return;
    onDraftChange({
      payment_milestones: preset.milestones.map((m) => ({ ...m })),
      installments: preset.milestones.length,
    });
  }

  return (
    <>
      <section className="bg-white border border-[#DEDEDB] rounded-2xl p-6 shadow-sm">
        <div className="flex items-start justify-between gap-3 pb-3.5 mb-5 border-b border-[#DEDEDB]">
          <div>
            <div className="text-[10px] font-display font-extrabold uppercase tracking-[1.8px] text-[#FF7A00]">
              02 · Condições Comerciais
            </div>
            <h2 className="text-base font-display font-extrabold text-[#171717] mt-0.5">
              {isConsultoria
                ? 'Complexidade, Desconto & Marcos de Pagamento'
                : 'Complexidade, Propriedade Intelectual & Pagamento'}
            </h2>
          </div>
        </div>

        <div className={`grid grid-cols-1 ${isConsultoria ? '' : 'md:grid-cols-2'} gap-4 mb-4`}>
          <div>
            <label htmlFor="complexity" className="block text-xs font-semibold mb-1.5">
              Fator de Complexidade / Risco
            </label>
            <select
              id="complexity"
              value={draft.complexity_factor}
              onChange={(e) => onDraftChange({ complexity_factor: Number(e.target.value) })}
              className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] bg-white focus:outline-none focus:border-[#FF7A00]"
            >
              {pricingConfig.complexityOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {!isConsultoria && (
            <div>
              <label htmlFor="ip-model" className="block text-xs font-semibold mb-1.5">
                Modelo de Propriedade Intelectual (Cláusula 7ª)
              </label>
              <select
                id="ip-model"
                value={draft.ip_model}
                onChange={(e) => onDraftChange({ ip_model: e.target.value as IpModelId })}
                className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] bg-white focus:outline-none focus:border-[#FF7A00]"
              >
                {pricingConfig.ipModels.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="setup-discount" className="block text-xs font-semibold mb-1.5">
              Subsídio / Desconto Comercial no Projeto (%)
            </label>
            <input
              id="setup-discount"
              type="number"
              min={0}
              max={pricingConfig.limits.maxSetupDiscountPct}
              step={5}
              value={draft.setup_discount_pct}
              onChange={(e) => onDraftChange({ setup_discount_pct: Number(e.target.value) || 0 })}
              className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
            />
            <p className="text-[11px] text-[#6E6E6E] mt-1">
              Se &gt; 0%, ativa fidelidade proporcional automática na Cláusula 9ª.
            </p>
          </div>

          <div>
            <label htmlFor="milestone-preset" className="block text-xs font-semibold mb-1.5">
              Estrutura de Marcos de Pagamento
            </label>
            <select
              id="milestone-preset"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) applyMilestonePreset(e.target.value);
              }}
              className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] bg-white focus:outline-none focus:border-[#FF7A00]"
            >
              <option value="">Selecionar preset de marcos...</option>
              {pricingConfig.milestonePresets.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-[#6E6E6E] mt-1">
              Atual:{' '}
              {formatMilestonesSummary(
                draft.payment_milestones,
                breakdown.finalSetupPrice,
                draft.installments,
              )}
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white border border-[#DEDEDB] rounded-2xl p-6 shadow-sm">
        <div className="flex items-start justify-between gap-3 pb-3.5 mb-5 border-b border-[#DEDEDB]">
          <div>
            <div className="text-[10px] font-display font-extrabold uppercase tracking-[1.8px] text-[#FF7A00]">
              03 · Recorrência &amp; Governança Financeira
            </div>
            <h2 className="text-base font-display font-extrabold text-[#171717] mt-0.5">
              {isConsultoria
                ? 'Acompanhamento Mensal (Retainer), Impostos & Margem'
                : 'Infraestrutura, Suporte, Impostos & Margem Alvo'}
            </h2>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#F7F7F5] text-[#6E6E6E] border border-[#DEDEDB]">
            Uso Interno
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label htmlFor="infra-cost" className="block text-xs font-semibold mb-1.5">
              {isConsultoria
                ? 'Custo Mensal de Ferramentas / BI (R$)'
                : 'Custo Mensal de Infraestrutura & APIs (R$)'}
            </label>
            <input
              id="infra-cost"
              type="number"
              min={0}
              step={10}
              value={draft.infra_cost}
              onChange={(e) => onDraftChange({ infra_cost: Number(e.target.value) || 0 })}
              className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
            />
          </div>
          <div>
            <label htmlFor="support-hours" className="block text-xs font-semibold mb-1.5">
              {isConsultoria
                ? 'Horas Mensais de Acompanhamento Consultivo (h)'
                : 'Horas Mensais de Suporte / Evolução (h)'}
            </label>
            <input
              id="support-hours"
              type="number"
              min={0}
              step={0.5}
              value={draft.support_hours}
              onChange={(e) => onDraftChange({ support_hours: Number(e.target.value) || 0 })}
              className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label htmlFor="users-count" className="block text-xs font-semibold mb-1.5">
              {isConsultoria ? 'Unidades / CNPJs Atendidos' : 'Usuários / Unidades Ativas'}
            </label>
            <input
              id="users-count"
              type="number"
              min={1}
              step={1}
              value={draft.users_count}
              onChange={(e) => onDraftChange({ users_count: Number(e.target.value) || 1 })}
              className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
            />
          </div>
          <div>
            <label htmlFor="fidelity-months" className="block text-xs font-semibold mb-1.5">
              Prazo de Vigência / Fidelidade (meses)
            </label>
            <input
              id="fidelity-months"
              type="number"
              min={1}
              max={60}
              step={1}
              value={draft.fidelity_months}
              onChange={(e) => onDraftChange({ fidelity_months: Number(e.target.value) || 12 })}
              className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="tax-rate" className="block text-xs font-semibold mb-1.5">
              Alíquota de Impostos sobre NF (%)
            </label>
            <input
              id="tax-rate"
              type="number"
              min={0}
              max={pricingConfig.limits.maxTaxRate}
              step={0.5}
              value={draft.tax_rate}
              onChange={(e) => onDraftChange({ tax_rate: Number(e.target.value) || 0 })}
              className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {pricingConfig.taxPresets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onDraftChange({ tax_rate: preset.rate })}
                  className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F7F7F5] hover:bg-[#FFF3E8] border border-[#DEDEDB] hover:border-[#FF7A00] text-[#171717] cursor-pointer"
                >
                  {preset.rate}%
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="profit-margin" className="block text-xs font-semibold mb-1.5">
              Margem Líquida Alvo (%)
            </label>
            <input
              id="profit-margin"
              type="number"
              min={0}
              max={pricingConfig.limits.maxProfitMargin}
              step={1}
              value={draft.profit_margin}
              onChange={(e) => onDraftChange({ profit_margin: Number(e.target.value) || 0 })}
              className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
            />
            <p className="text-[11px] text-[#6E6E6E] mt-1">
              Mark-up divisor: <strong>{breakdown.divisor.toFixed(3)}</strong> (1 - Imp - Margem)
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
