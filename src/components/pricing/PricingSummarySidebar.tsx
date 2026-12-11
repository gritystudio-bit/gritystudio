import { AlertTriangle, CheckCircle2, FileText, Sparkles } from 'lucide-react';
import type { ServiceLineMeta } from '../../config/loader';
import { formatBRL, formatPercent } from '../../domain/formatters';
import { formatMilestonesSummary, type PricingBreakdown } from '../../domain/pricing';
import type { ClientRecord } from '../../types/domain';
import type { ProposalDraft } from '../PricingWorkspace';

interface PricingSummarySidebarProps {
  draft: ProposalDraft;
  breakdown: PricingBreakdown;
  serviceMeta: ServiceLineMeta;
  activeClient: ClientRecord | undefined;
  isConsultoria: boolean;
  onOpenProposalView: () => void;
  onOpenContractView: () => void;
}

export function PricingSummarySidebar({
  draft,
  breakdown,
  serviceMeta,
  activeClient,
  isConsultoria,
  onOpenProposalView,
  onOpenContractView,
}: PricingSummarySidebarProps) {
  const isEmptyQuote = breakdown.ltvTotal <= 0;

  const healthStyles = isEmptyQuote
    ? 'bg-white/10 text-neutral-300 border-white/15'
    : breakdown.health === 'healthy'
      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
      : breakdown.health === 'warning'
        ? 'bg-[#FF7A00]/20 text-orange-200 border-[#FF7A00]/45'
        : 'bg-red-500/20 text-red-200 border-red-500/45';

  const healthLabel = isEmptyQuote
    ? 'Adicione etapas para calcular'
    : breakdown.health === 'healthy'
      ? `Margem Saudável · ${formatPercent(breakdown.realNetMargin)}`
      : breakdown.health === 'warning'
        ? `Margem Comprimida · ${formatPercent(breakdown.realNetMargin)}`
        : `Margem Crítica · ${formatPercent(breakdown.realNetMargin)}`;

  return (
    <aside className="lg:col-span-5 lg:sticky lg:top-20 space-y-5">
      <section className="relative overflow-hidden rounded-[22px] bg-[#101010] text-white p-6 shadow-xl">
        <div className="pointer-events-none absolute -right-24 -top-24 w-56 h-56 rounded-full border border-[#FF7A00]/20" />

        <div className="relative z-10 flex items-center justify-between gap-2 mb-5">
          <span className="text-xs text-neutral-300">
            {serviceMeta.shortLabel} ·{' '}
            <strong className="text-white">{activeClient?.name ?? '-'}</strong>
          </span>
          <span className={`text-[11px] font-bold px-3 py-1 rounded-full border ${healthStyles}`}>
            {healthLabel}
          </span>
        </div>

        <div className="relative z-10">
          <div className="text-[11px] font-display font-bold uppercase tracking-[1.6px] text-neutral-400">
            {serviceMeta.setupLabel}
          </div>
          <div className="text-3xl font-display font-extrabold text-[#FF7A00] tracking-tight tabular-nums mt-1">
            {formatBRL(breakdown.finalSetupPrice)}
          </div>
          <div className="text-xs text-neutral-300 mt-1">
            {formatMilestonesSummary(
              draft.payment_milestones,
              breakdown.finalSetupPrice,
              draft.installments,
            )}
          </div>
        </div>

        <div className="h-px my-5 bg-gradient-to-r from-[#FF7A00]/60 to-white/10" />

        <div className="relative z-10">
          <div className="text-[11px] font-display font-bold uppercase tracking-[1.6px] text-neutral-400">
            {serviceMeta.recurringLabel}
          </div>
          <div className="text-3xl font-display font-extrabold text-white tracking-tight tabular-nums mt-1">
            {formatBRL(breakdown.monthlyPrice)}{' '}
            <span className="text-sm font-semibold text-neutral-400">/ mês</span>
          </div>
          <div className="text-xs text-neutral-300 mt-1">
            {isConsultoria
              ? `${draft.support_hours}h/mês de acompanhamento executivo (${draft.users_count} ${draft.users_count === 1 ? 'unidade' : 'unidades'})`
              : `${formatBRL(breakdown.perUserPrice)} por usuário/mês (${draft.users_count} usuários · ${draft.support_hours}h suporte)`}
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-2 gap-3 mt-5">
          <div className="bg-white/[0.05] border border-white/10 rounded-xl p-3">
            <span className="block text-[10px] uppercase tracking-wider text-neutral-400">
              LTV ({draft.fidelity_months} meses)
            </span>
            <strong className="text-base font-display font-bold text-white tabular-nums">
              {formatBRL(breakdown.ltvTotal)}
            </strong>
          </div>
          <div className="bg-white/[0.05] border border-white/10 rounded-xl p-3">
            <span className="block text-[10px] uppercase tracking-wider text-neutral-400">
              Lucro Líquido Est.
            </span>
            <strong className="text-base font-display font-bold text-emerald-400 tabular-nums">
              {formatBRL(breakdown.netProfit)}
            </strong>
          </div>
        </div>
      </section>

      <section className="bg-white border border-[#DEDEDB] rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-[#DEDEDB]">
          <div>
            <div className="text-[10px] font-display font-extrabold uppercase tracking-[1.8px] text-[#FF7A00]">
              04 · Diagnóstico Financeiro
            </div>
            <h2 className="text-sm font-display font-extrabold text-[#171717]">
              Composição da Receita &amp; Payback
            </h2>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#F7F7F5] border border-[#DEDEDB] text-[#6E6E6E]">
            Ciclo {draft.fidelity_months}m
          </span>
        </div>

        <div className="mb-4">
          <div className="h-2.5 rounded-full overflow-hidden flex bg-[#E8E8E8] mb-2">
            <div
              className="bg-[#171717] transition-all duration-300"
              style={{ width: `${breakdown.costSharePct.toFixed(1)}%` }}
            />
            <div
              className="bg-neutral-400 transition-all duration-300"
              style={{ width: `${breakdown.taxSharePct.toFixed(1)}%` }}
            />
            <div
              className="bg-[#FF7A00] transition-all duration-300"
              style={{ width: `${breakdown.profitSharePct.toFixed(1)}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] font-semibold text-[#6E6E6E] tabular-nums">
            <span className="flex items-center gap-1.5">
              <i className="w-2 h-2 rounded-xs bg-[#171717]" />
              Custo {formatPercent(breakdown.costSharePct)}
            </span>
            <span className="flex items-center gap-1.5">
              <i className="w-2 h-2 rounded-xs bg-neutral-400" />
              Impostos {formatPercent(breakdown.taxSharePct)}
            </span>
            <span className="flex items-center gap-1.5">
              <i className="w-2 h-2 rounded-xs bg-[#FF7A00]" />
              Lucro {formatPercent(breakdown.realNetMargin)}
            </span>
          </div>
        </div>

        <table className="w-full text-xs tabular-nums">
          <tbody className="divide-y divide-[#DEDEDB]">
            <tr>
              <td className="py-2 text-[#6E6E6E]">
                Custo Base {isConsultoria ? 'Consultoria' : 'Engenharia'} ({breakdown.totalDevHours}h)
              </td>
              <td className="py-2 text-right font-bold text-[#171717]">
                {formatBRL(breakdown.baseSetupCost)}
              </td>
            </tr>
            <tr>
              <td className="py-2 text-[#6E6E6E]">Custo Base Mensal</td>
              <td className="py-2 text-right font-bold text-[#171717]">
                {formatBRL(breakdown.baseMonthlyCost)}
              </td>
            </tr>
            <tr>
              <td className="py-2 text-[#6E6E6E]">
                Impostos Estimados ({draft.fidelity_months}m)
              </td>
              <td className="py-2 text-right font-bold text-[#171717]">
                {formatBRL(breakdown.totalTaxes)}
              </td>
            </tr>
            <tr>
              <td className="py-2 font-semibold text-[#171717]">
                Lucro Líquido Estimado ({draft.fidelity_months}m)
              </td>
              <td className="py-2 text-right font-bold text-emerald-700">
                {formatBRL(breakdown.netProfit)} ({formatPercent(breakdown.realNetMargin)})
              </td>
            </tr>
            <tr className="border-t-2 border-[#171717]">
              <td className="pt-3 font-display font-extrabold text-sm text-[#171717]">
                LTV Total do Contrato
              </td>
              <td className="pt-3 text-right font-display font-extrabold text-sm text-[#FF7A00]">
                {formatBRL(breakdown.ltvTotal)}
              </td>
            </tr>
          </tbody>
        </table>

        {breakdown.setupSubsidyValue > 0 && (
          <div className="mt-4 p-3 rounded-xl bg-[#FFF3E8] border-l-4 border-[#FF7A00] text-xs text-[#171717] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-[#FF7A00] shrink-0 mt-0.5" />
            <div>
              <strong className="text-[#E56900]">
                Subsídio de {formatBRL(breakdown.setupSubsidyValue)}:
              </strong>{' '}
              {breakdown.paybackMonths !== null
                ? `recuperado em ~${breakdown.paybackMonths} ${breakdown.paybackMonths === 1 ? 'mês' : 'meses'} de recorrência líquida.`
                : 'a recorrência atual não gera lucro mensal suficiente para recuperar o subsídio.'}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-5">
          <button
            type="button"
            onClick={onOpenProposalView}
            className="px-4 py-2.5 rounded-xl bg-[#101010] hover:bg-neutral-800 text-white text-xs font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#FF7A00]" />
            Ver Proposta PDF
          </button>
          <button
            type="button"
            onClick={onOpenContractView}
            className="px-4 py-2.5 rounded-xl bg-[#FF7A00] hover:bg-[#E56900] text-white text-xs font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            Gerar Contrato →
          </button>
        </div>

        {draft.id && (
          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-emerald-700 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Proposta sincronizada com a base de dados.
          </div>
        )}
      </section>
    </aside>
  );
}
