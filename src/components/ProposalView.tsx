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
    <div className="space-y-5 print:space-y-0">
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
              Proposta Comercial (Padrão ABNT) - {serviceMeta.shortLabel} · {draft.code}
            </strong>
            <span className="text-xs text-[#6E6E6E]">
              Layout compacto (1 a 2 páginas A4), sem custos internos nem margens.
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

      {/* FOLHA DE PROPOSTA COMERCIAL A4 (ABNT + BRANDBOOK GRITY - SEM CABEÇALHO DO BROWSER) */}
      <article className="print-sheet print-proposal-page max-w-4xl mx-auto bg-white border border-[#DEDEDB] rounded-[22px] p-7 md:p-9 shadow-md">
        <table className="print-frame">
          <thead className="print-running-header">
            <tr>
              <td className="print-margin-top">
                <div className="flex justify-between items-center text-[7.5pt] text-[#6E6E6E] border-b border-[#DEDEDB] pb-1.5 mb-1">
                  <span className="font-display font-bold text-[#171717]">
                    {company.trade_name.toUpperCase()}
                  </span>
                  <span>
                    Proposta Comercial {draft.code} · {client?.name ?? 'Cliente'}
                  </span>
                </div>
              </td>
            </tr>
          </thead>

          <tfoot className="print-running-footer">
            <tr>
              <td className="print-margin-bottom">
                <div className="flex justify-between items-center text-[7.5pt] text-[#6E6E6E] border-t border-[#DEDEDB] pt-1.5 mt-1">
                  <span>
                    <strong className="text-[#171717]">{company.trade_name}</strong> -{' '}
                    {company.tagline}
                  </span>
                  <span>{company.contact_email || 'Documento comercial confidencial'}</span>
                </div>
              </td>
            </tr>
          </tfoot>

          <tbody className="print-frame-body">
            <tr>
              <td className="print-content-cell">
                <div className="space-y-4 print:space-y-3">
        {/* Cabeçalho Escuro Enxuto */}
        <header className="rounded-xl bg-[#101010] text-white px-5 py-4 print:px-4 print:py-3 border-b-[3px] border-[#FF7A00] flex justify-between items-center gap-4 break-inside-avoid">
          <BrandLogo variant="dark" className="h-10 print:h-9 w-auto" />
          <div className="text-right text-[11px] print:text-[9pt] text-neutral-300 leading-snug">
            <strong className="block font-display text-[11px] print:text-[9.5pt] uppercase tracking-[1.6px] text-[#FF7A00]">
              Proposta Comercial · {serviceMeta.shortLabel} · {draft.code}
            </strong>
            <div>Emitida em {todayFormatted}</div>
            <div>Validade: {draft.validity_days} dias corridos</div>
          </div>
        </header>

        {/* Dados do Cliente */}
        <section className="rounded-xl bg-[#F7F7F5] border border-[#DEDEDB] border-l-4 border-l-[#FF7A00] px-4 py-3 print:px-3.5 print:py-2.5 break-inside-avoid">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <div className="text-[9px] font-display font-extrabold uppercase tracking-[1.6px] text-[#FF7A00]">
                Preparada exclusivamente para
              </div>
              <h1 className="text-lg print:text-[13pt] font-display font-extrabold text-[#171717] leading-tight">
                {client?.name ?? 'Cliente'}
              </h1>
            </div>
            <div className="text-[11px] print:text-[8.5pt] text-[#6E6E6E] text-right">
              {client?.document && <span>CNPJ {client.document}</span>}
              {client?.document && draft.segment && <span> · </span>}
              <span>Segmento: {draft.segment}</span>
            </div>
          </div>
          {client?.legal_name && client.legal_name !== client.name && (
            <p className="text-[11px] print:text-[8.5pt] text-[#6E6E6E] mt-0.5">
              {client.legal_name}
            </p>
          )}
          <p className="text-xs print:text-[9.5pt] text-[#171717] mt-1">
            <strong>Objeto:</strong> {draft.title} ({serviceMeta.title})
          </p>
        </section>

        {/* Cards de Investimento (sempre 2 colunas na impressão) */}
        <section className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-3 break-inside-avoid">
          <div className="rounded-xl bg-[#101010] text-white px-4 py-3.5 print:px-3.5 print:py-3">
            <div className="text-[9.5px] font-display font-extrabold uppercase tracking-[1.5px] text-[#FF7A00]">
              01 · {serviceMeta.setupLabel}
            </div>
            <div className="text-2xl print:text-[16pt] font-display font-extrabold text-white tabular-nums mt-1">
              {formatBRL(breakdown.finalSetupPrice)}
            </div>
            <p className="text-[11px] print:text-[8.5pt] text-neutral-300 mt-1 leading-snug">
              {formatMilestonesSummary(
                draft.payment_milestones,
                breakdown.finalSetupPrice,
                draft.installments,
              )}
            </p>
          </div>

          <div className="rounded-xl bg-white border border-[#DEDEDB] px-4 py-3.5 print:px-3.5 print:py-3">
            <div className="text-[9.5px] font-display font-extrabold uppercase tracking-[1.5px] text-[#FF7A00]">
              02 · {serviceMeta.recurringLabel}
            </div>
            <div className="text-2xl print:text-[16pt] font-display font-extrabold text-[#171717] tabular-nums mt-1">
              {formatBRL(breakdown.monthlyPrice)}{' '}
              <span className="text-xs font-semibold text-[#6E6E6E]">/ mês</span>
            </div>
            <p className="text-[11px] print:text-[8.5pt] text-[#6E6E6E] mt-1 leading-snug">
              {isConsultoria
                ? `${draft.support_hours > 0 ? `${draft.support_hours}h/mês de acompanhamento` : 'Acompanhamento mensal / apuração assistida'} (${draft.users_count} ${draft.users_count === 1 ? 'unidade' : 'unidades'}).`
                : `Referência de ${formatBRL(breakdown.perUserPrice)}/usuário/mês (${draft.users_count} usuários · nuvem, backups e ${draft.support_hours}h/mês de suporte).`}
            </p>
          </div>
        </section>

        {/* Fluxo de Execução & Tabela Compacta (permite quebra natural entre linhas sem gerar páginas vazias) */}
        {breakdown.scopeItems.length > 0 && (
          <section className="border border-[#DEDEDB] rounded-xl px-4 py-3.5 print:px-3.5 print:py-3 space-y-2.5">
            <div className="print-heading flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-[#DEDEDB]">
              <h2 className="text-[11px] print:text-[9.5pt] font-display font-extrabold uppercase tracking-[1.4px] text-[#171717]">
                1. Fluxo de Execução e Escopo das Entregas
              </h2>
              <span className="text-[10px] print:text-[8.5pt] font-semibold text-[#6E6E6E] tabular-nums">
                {breakdown.scopeItems.length} etapas · {breakdown.totalDevHours}h estimadas
              </span>
            </div>

            {/* Fluxo horizontal enxuto das macro-fases */}
            <div className="flex flex-wrap items-center gap-1.5 break-inside-avoid">
              {breakdown.phases.map((group, idx) => (
                <div key={group.phase} className="flex items-center gap-1.5">
                  <div className="rounded-lg bg-[#F7F7F5] border border-[#DEDEDB] px-2.5 py-1 text-[10px] print:text-[8pt]">
                    <span className="font-display font-extrabold uppercase text-[#FF7A00] mr-1.5">
                      {group.phase}
                    </span>
                    <strong className="text-[#171717] tabular-nums">{group.totalHours}h</strong>
                  </div>
                  {idx < breakdown.phases.length - 1 && (
                    <ChevronRight className="w-3.5 h-3.5 text-[#FF7A00]" />
                  )}
                </div>
              ))}
            </div>

            <table className="print-table w-full text-[11px] print:text-[8.5pt] border-collapse table-fixed">
              <thead>
                <tr className="bg-[#101010] text-white text-left">
                  <th className="px-2 py-1.5 border border-[#101010] font-display font-bold w-[26%]">
                    Etapa
                  </th>
                  <th className="px-2 py-1.5 border border-[#101010] font-display font-bold w-[16%]">
                    Fase / Pilar
                  </th>
                  <th className="px-2 py-1.5 border border-[#101010] font-display font-bold w-[58%]">
                    Principais Entregas
                  </th>
                </tr>
              </thead>
              <tbody>
                {breakdown.scopeItems.map((item, idx) => (
                  <tr key={item.id} className={idx % 2 === 1 ? 'bg-[#F7F7F5]/60' : 'bg-white'}>
                    <td className="px-2 py-1.5 border border-[#DEDEDB] font-semibold text-[#171717] align-top">
                      <span className="text-[#FF7A00] font-bold mr-1">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      {item.code} - {item.name}
                    </td>
                    <td className="px-2 py-1.5 border border-[#DEDEDB] text-[#6E6E6E] align-top">
                      {item.phase}
                    </td>
                    <td className="px-2 py-1.5 border border-[#DEDEDB] text-[#222] text-justify leading-snug align-top">
                      {item.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {/* Condições Comerciais & Método Grity (sempre 2 colunas no PDF) */}
        <section className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-3 break-inside-avoid">
          <div className="border border-[#DEDEDB] rounded-xl px-4 py-3 print:px-3.5 print:py-2.5">
            <h2 className="text-[10.5px] print:text-[9pt] font-display font-extrabold uppercase tracking-[1.3px] text-[#171717] pb-1.5 mb-2 border-b border-[#DEDEDB]">
              2. Condições Comerciais
            </h2>
            <ul className="space-y-1.5 text-[11px] print:text-[8.5pt] text-[#222] leading-snug">
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3 h-3 text-[#FF7A00] shrink-0 mt-0.5" />
                <span>
                  <strong>Prazo estimado:</strong> {draft.delivery_weeks}{' '}
                  {draft.delivery_weeks === 1 ? 'semana' : 'semanas'} após kickoff.
                </span>
              </li>
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3 h-3 text-[#FF7A00] shrink-0 mt-0.5" />
                <span>
                  <strong>Modelo:</strong> {breakdown.ipContractSummary}.
                </span>
              </li>
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3 h-3 text-[#FF7A00] shrink-0 mt-0.5" />
                <span>
                  <strong>Recorrência:</strong> {serviceMeta.recurringDetail}
                </span>
              </li>
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3 h-3 text-[#FF7A00] shrink-0 mt-0.5" />
                <span>
                  <strong>Vigência sugerida:</strong> {draft.fidelity_months} meses.
                </span>
              </li>
            </ul>
          </div>

          <div className="border border-[#DEDEDB] rounded-xl px-4 py-3 print:px-3.5 print:py-2.5">
            <h2 className="text-[10.5px] print:text-[9pt] font-display font-extrabold uppercase tracking-[1.3px] text-[#171717] pb-1.5 mb-2 border-b border-[#DEDEDB]">
              3. Método {company.trade_name}
            </h2>
            <ul className="space-y-1.5 text-[11px] print:text-[8.5pt] text-[#222] leading-snug">
              {brandConfig.method.map((item) => (
                <li key={item.step} className="text-justify">
                  <strong className="text-[#FF7A00]">{item.step}:</strong> {item.description}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Rodapé institucional na visualização em tela (no PDF o tfoot repete em todas as páginas) */}
        <footer className="no-print pt-2.5 border-t-2 border-[#171717] flex justify-between items-center gap-2 text-[10px] text-[#6E6E6E]">
          <div>
            <strong className="text-[#171717]">{company.trade_name}</strong> - {company.tagline}
          </div>
          <div>{company.contact_email || 'Documento comercial confidencial'}</div>
        </footer>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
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
