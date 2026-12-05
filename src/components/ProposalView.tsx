import { Copy, Printer, CheckCircle2, ArrowLeft, ChevronRight } from 'lucide-react';
import { brandConfig, getServiceLineMeta } from '../config/loader';
import { buildWhatsappProposalText } from '../domain/contractEngine';
import { formatBRL } from '../domain/formatters';
import { formatMilestonesSummary, type PricingBreakdown } from '../domain/pricing';
import type { ClientRecord, CompanySettings } from '../types/domain';
import type { ProposalDraft } from './PricingWorkspace';
import { BrandLogo } from './BrandLogo';

interface ProposalViewProps {
  company: CompanySettings;
  client: ClientRecord | undefined;
  draft: ProposalDraft;
  breakdown: PricingBreakdown;
  onNotify: (message: string) => void;
  onBackToPricing: () => void;
}

export function ProposalView({
  company,
  client,
  draft,
  breakdown,
  onNotify,
  onBackToPricing,
}: ProposalViewProps) {
  const serviceMeta = getServiceLineMeta(draft.service_line);
  const isConsultoria = draft.service_line === 'consultoria';

  const todayFormatted = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const whatsappText = buildWhatsappProposalText({
    serviceLine: draft.service_line,
    companyName: company.trade_name,
    tagline: company.tagline,
    proposalCode: draft.code,
    clientName: client?.name ?? 'Cliente',
    projectTitle: draft.title,
    segment: draft.segment,
    deliveryWeeks: draft.delivery_weeks,
    validityDays: draft.validity_days,
    supportHours: draft.support_hours,
    usersCount: draft.users_count,
    fidelityMonths: draft.fidelity_months,
    installments: draft.installments,
    paymentMilestones: draft.payment_milestones,
    breakdown,
  });

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(whatsappText);
      onNotify('Resumo comercial copiado para a área de transferência!');
    } catch {
      onNotify('Não foi possível acessar a área de transferência.');
    }
  }

  return (
    <div className="space-y-5">
      {/* BARRA DE AÇÕES (OCULTA NA IMPRESSÃO) */}
      <div className="no-print bg-white border border-[#DEDEDB] rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToPricing}
            className="px-3 py-2 rounded-xl border border-[#DEDEDB] text-xs font-display font-bold hover:border-[#171717] flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar à Precificação
          </button>
          <div>
            <strong className="block text-sm font-display text-[#171717]">
              Visão Limpa do Cliente — {serviceMeta.shortLabel} · {draft.code}
            </strong>
            <span className="text-xs text-[#6E6E6E]">
              Custos internos, valor/hora, alíquota e margem líquida são omitidos automaticamente.
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="px-4 py-2 rounded-xl border border-[#DEDEDB] bg-white hover:border-[#171717] text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            Copiar Texto WhatsApp
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-[#FF7A00] hover:bg-[#E56900] text-white text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimir / Salvar PDF
          </button>
        </div>
      </div>

      {/* FOLHA DE PROPOSTA COMERCIAL A4 (BRANDBOOK GRITY) */}
      <article className="print-sheet max-w-4xl mx-auto bg-white border border-[#DEDEDB] rounded-[22px] p-8 md:p-10 shadow-md space-y-6">
        <header className="rounded-2xl bg-[#101010] text-white p-7 border-b-4 border-[#FF7A00] flex flex-wrap justify-between items-center gap-4">
          <BrandLogo variant="dark" className="h-12 w-auto" />
          <div className="text-right text-xs text-neutral-300">
            <strong className="block font-display text-xs uppercase tracking-[1.8px] text-[#FF7A00] mb-1">
              Proposta Comercial · {serviceMeta.shortLabel} · {draft.code}
            </strong>
            <div>Emitida em {todayFormatted}</div>
            <div>Validade: {draft.validity_days} dias corridos</div>
          </div>
        </header>

        {/* Dados do Cliente */}
        <section className="rounded-2xl bg-[#F7F7F5] border border-[#DEDEDB] border-l-4 border-l-[#FF7A00] p-5">
          <div className="text-[10px] font-display font-extrabold uppercase tracking-[1.8px] text-[#FF7A00]">
            Preparada exclusivamente para
          </div>
          <h1 className="text-2xl font-display font-extrabold text-[#171717] mt-1">
            {client?.name ?? 'Cliente'}
          </h1>
          {client?.legal_name && client.legal_name !== client.name && (
            <p className="text-xs text-[#6E6E6E] mt-0.5">
              {client.legal_name} {client.document ? `· CNPJ ${client.document}` : ''}
            </p>
          )}
          <p className="text-sm text-[#171717] mt-2">
            <strong>{draft.title}</strong> · Frente: {serviceMeta.title} · {draft.segment}
          </p>
        </section>

        {/* Cards de Investimento */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4 break-inside-avoid">
          <div className="rounded-2xl bg-[#101010] text-white p-6">
            <div className="text-[10px] font-display font-extrabold uppercase tracking-[1.8px] text-[#FF7A00]">
              01 · {serviceMeta.setupLabel}
            </div>
            <div className="text-3xl font-display font-extrabold text-white tabular-nums mt-2">
              {formatBRL(breakdown.finalSetupPrice)}
            </div>
            <p className="text-xs text-neutral-300 mt-2">
              {formatMilestonesSummary(
                draft.payment_milestones,
                breakdown.finalSetupPrice,
                draft.installments,
              )}
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-[#DEDEDB] p-6">
            <div className="text-[10px] font-display font-extrabold uppercase tracking-[1.8px] text-[#FF7A00]">
              02 · {serviceMeta.recurringLabel}
            </div>
            <div className="text-3xl font-display font-extrabold text-[#171717] tabular-nums mt-2">
              {formatBRL(breakdown.monthlyPrice)}{' '}
              <span className="text-sm font-semibold text-[#6E6E6E]">/ mês</span>
            </div>
            <p className="text-xs text-[#6E6E6E] mt-2">
              {isConsultoria
                ? `${draft.support_hours}h/mês de acompanhamento executivo, indicadores e rituais de gestão.`
                : `Referência de ${formatBRL(breakdown.perUserPrice)} por usuário/mês (${draft.users_count} usuários · nuvem, backups e ${draft.support_hours}h/mês de suporte).`}
            </p>
          </div>
        </section>

        {/* Fluxo Visual de Etapas */}
        {breakdown.phases.length > 0 && (
          <section className="border border-[#DEDEDB] rounded-2xl p-6 break-inside-avoid space-y-4">
            <h2 className="text-xs font-display font-extrabold uppercase tracking-[1.5px] text-[#171717] pb-2.5 border-b border-[#DEDEDB]">
              Fluxo de Execução &amp; Entregas Previstas
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              {breakdown.phases.map((group, idx) => (
                <div key={group.phase} className="flex items-center gap-2">
                  <div className="rounded-xl bg-[#F7F7F5] border border-[#DEDEDB] px-3 py-2 text-xs">
                    <span className="block text-[10px] font-display font-extrabold uppercase text-[#FF7A00]">
                      {group.phase}
                    </span>
                    <strong className="text-[#171717] font-display">
                      {group.items.length} {group.items.length === 1 ? 'entrega' : 'entregas'} ·{' '}
                      {group.totalHours}h
                    </strong>
                  </div>
                  {idx < breakdown.phases.length - 1 && (
                    <ChevronRight className="w-4 h-4 text-[#FF7A00]" />
                  )}
                </div>
              ))}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#F7F7F5] text-left">
                    <th className="p-2.5 border border-[#DEDEDB] font-display font-bold">Etapa</th>
                    <th className="p-2.5 border border-[#DEDEDB] font-display font-bold">Fase</th>
                    <th className="p-2.5 border border-[#DEDEDB] font-display font-bold">
                      Principais Entregas
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {breakdown.scopeItems.map((item, idx) => (
                    <tr key={item.id}>
                      <td className="p-2.5 border border-[#DEDEDB] font-bold text-[#171717] whitespace-nowrap">
                        {String(idx + 1).padStart(2, '0')}. {item.code} — {item.name}
                      </td>
                      <td className="p-2.5 border border-[#DEDEDB] whitespace-nowrap text-[#6E6E6E]">
                        {item.phase}
                      </td>
                      <td className="p-2.5 border border-[#DEDEDB] text-[#333] leading-relaxed">
                        {item.description}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Condições e Método Grity */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4 break-inside-avoid">
          <div className="border border-[#DEDEDB] rounded-2xl p-5">
            <h2 className="text-xs font-display font-extrabold uppercase tracking-[1.5px] text-[#171717] pb-2 mb-3 border-b border-[#DEDEDB]">
              Condições Comerciais
            </h2>
            <ul className="space-y-2 text-xs text-[#333]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#FF7A00] shrink-0 mt-0.5" />
                <span>
                  <strong>Prazo estimado:</strong> {draft.delivery_weeks}{' '}
                  {draft.delivery_weeks === 1 ? 'semana' : 'semanas'} após kickoff.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#FF7A00] shrink-0 mt-0.5" />
                <span>
                  <strong>Modelo:</strong> {breakdown.ipContractSummary}.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#FF7A00] shrink-0 mt-0.5" />
                <span>
                  <strong>Recorrência:</strong> {serviceMeta.recurringDetail}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#FF7A00] shrink-0 mt-0.5" />
                <span>
                  <strong>Vigência contratual sugerida:</strong> {draft.fidelity_months} meses.
                </span>
              </li>
            </ul>
          </div>

          <div className="border border-[#DEDEDB] rounded-2xl p-5">
            <h2 className="text-xs font-display font-extrabold uppercase tracking-[1.5px] text-[#171717] pb-2 mb-3 border-b border-[#DEDEDB]">
              Método {company.trade_name}
            </h2>
            <ul className="space-y-2 text-xs text-[#333]">
              {brandConfig.method.map((item) => (
                <li key={item.step}>
                  <strong className="text-[#FF7A00]">{item.step}:</strong> {item.description}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <footer className="pt-4 border-t-2 border-[#171717] flex flex-wrap justify-between gap-2 text-[11px] text-[#6E6E6E]">
          <div>
            <strong className="text-[#171717]">{company.trade_name}</strong> — {company.tagline}
          </div>
          <div>{company.contact_email || 'Documento comercial confidencial'}</div>
        </footer>
      </article>

      {/* PREVIEW WHATSAPP */}
      <section className="no-print max-w-4xl mx-auto bg-white border border-[#DEDEDB] rounded-2xl p-5 shadow-sm">
        <div className="text-[11px] font-display font-extrabold uppercase tracking-[1.6px] text-[#6E6E6E] mb-2">
          Prévia do Resumo para WhatsApp / E-mail
        </div>
        <pre className="whitespace-pre-wrap font-sans text-xs bg-[#F7F7F5] border border-[#DEDEDB] border-l-4 border-l-[#FF7A00] rounded-xl p-4 text-[#171717]">
          {whatsappText}
        </pre>
      </section>
    </div>
  );
}
