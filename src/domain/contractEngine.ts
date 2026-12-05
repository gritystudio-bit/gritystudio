import { clausesConfig, getServiceLineMeta, type ClauseCondition } from '../config/loader';
import type {
  ClientRecord,
  CompanySettings,
  PaymentMilestone,
  RenderedClause,
  ServiceLine,
} from '../types/domain';
import { formatBRL, formatDateLongPtBR } from './formatters';
import { formatMilestonesSummary, type PricingBreakdown } from './pricing';

export interface ContractRenderInput {
  serviceLine: ServiceLine;
  company: CompanySettings;
  client: ClientRecord;
  projectTitle: string;
  deliveryWeeks: number;
  supportHours: number;
  usersCount: number;
  fidelityMonths: number;
  setupDiscountPct: number;
  installments: number;
  ipModel: 'saas_license' | 'exclusive_transfer';
  paymentMilestones: PaymentMilestone[];
  dueDay: number;
  warrantyDays: number;
  hourlyExtraRate: number;
  foro: string;
  contractDate: string;
  scopeSummary: string;
  exclusionsText: string;
  breakdown: PricingBreakdown;
}

function evaluateCondition(condition: ClauseCondition, input: ContractRenderInput): boolean {
  switch (condition) {
    case 'always':
      return true;
    case 'service_dev_saas':
      return input.serviceLine === 'dev_saas';
    case 'service_consultoria':
      return input.serviceLine === 'consultoria';
    case 'ip_saas_license':
      return input.serviceLine === 'dev_saas' && input.ipModel === 'saas_license';
    case 'ip_exclusive_transfer':
      return input.serviceLine === 'dev_saas' && input.ipModel === 'exclusive_transfer';
    case 'has_setup_subsidy':
      return input.setupDiscountPct > 0;
    case 'no_setup_subsidy':
      return input.setupDiscountPct <= 0;
  }
}

function normalizeText(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

function interpolate(template: string, variables: Record<string, string>): string {
  return normalizeText(
    template.replace(/\{\{([a-z0-9_]+)\}\}/gi, (_match, key: string) => {
      return variables[key] ?? `[${key.toUpperCase()}]`;
    }),
  );
}

export function getDefaultExclusionsForService(serviceLine: ServiceLine): string {
  return normalizeText(clausesConfig.defaultExclusionsByService[serviceLine]);
}

export function buildScopeSummaryFromModules(breakdown: PricingBreakdown): string {
  if (breakdown.scopeItems.length === 0) {
    const label =
      breakdown.serviceLine === 'consultoria'
        ? 'Consultoria sob medida'
        : 'Desenvolvimento sob medida';
    return `${label} (${breakdown.totalDevHours}h estimadas)`;
  }
  const codes = breakdown.scopeItems.map((m) => m.code).join(', ');
  const phases = breakdown.phases.map((p) => p.phase).join(' → ');
  return `${phases} (${codes})`;
}

export function renderContractClauses(input: ContractRenderInput): RenderedClause[] {
  const milestonesText = formatMilestonesSummary(
    input.paymentMilestones,
    input.breakdown.finalSetupPrice,
    input.installments,
  );

  const scopeSummary =
    input.scopeSummary.trim() || buildScopeSummaryFromModules(input.breakdown);

  const exclusions =
    input.exclusionsText.trim() || getDefaultExclusionsForService(input.serviceLine);

  const variables: Record<string, string> = {
    contratada: input.company.legal_name || input.company.trade_name || '[RAZÃO SOCIAL DA CONTRATADA]',
    contratada_doc: input.company.document || '[CNPJ DA CONTRATADA]',
    contratante: input.client.legal_name || input.client.name || '[RAZÃO SOCIAL DA CONTRATANTE]',
    contratante_doc: input.client.document || '[CNPJ DA CONTRATANTE]',
    projeto_nome: input.projectTitle || getServiceLineMeta(input.serviceLine).defaultProjectTitle,
    escopo_resumo: scopeSummary,
    exclusoes_texto: exclusions,
    usuarios_qtd: String(input.usersCount),
    horas_totais: String(input.breakdown.totalDevHours),
    prazo_semanas: String(input.deliveryWeeks),
    valor_hora_extra: formatBRL(input.hourlyExtraRate),
    valor_setup: formatBRL(input.breakdown.finalSetupPrice),
    valor_subsidio_setup: formatBRL(input.breakdown.setupSubsidyValue),
    desconto_setup_pct: input.setupDiscountPct.toFixed(0),
    marcos_pagamento: milestonesText,
    valor_mensalidade: formatBRL(input.breakdown.monthlyPrice),
    dia_vencimento: String(input.dueDay),
    horas_suporte: String(input.supportHours),
    dias_garantia: String(input.warrantyDays),
    fidelidade_meses: String(input.fidelityMonths),
    foro: input.foro || input.company.default_foro || '[CIDADE/UF]',
    data_contrato: formatDateLongPtBR(input.contractDate),
  };

  return clausesConfig.clauses.map((clause) => ({
    key: clause.key,
    number: clause.number,
    title: clause.title,
    includeModulesTable: Boolean(clause.includeModulesTable),
    paragraphs: clause.paragraphs
      .filter((p) => evaluateCondition(p.when, input))
      .map((p) => interpolate(p.text, variables)),
  }));
}

export function buildWhatsappProposalText(params: {
  serviceLine: ServiceLine;
  companyName: string;
  tagline: string;
  proposalCode: string;
  clientName: string;
  projectTitle: string;
  segment: string;
  deliveryWeeks: number;
  validityDays: number;
  supportHours: number;
  usersCount: number;
  fidelityMonths: number;
  installments: number;
  paymentMilestones: PaymentMilestone[];
  breakdown: PricingBreakdown;
}): string {
  const serviceMeta = getServiceLineMeta(params.serviceLine);
  const milestonesText = formatMilestonesSummary(
    params.paymentMilestones,
    params.breakdown.finalSetupPrice,
    params.installments,
  );
  const stepsLine =
    params.breakdown.scopeItems.length > 0
      ? `• Etapas inclusas: ${params.breakdown.scopeItems
          .map((item) => `${item.code} ${item.name} (${item.hours}h)`)
          .join(' → ')}\n`
      : '';

  const recurringLine =
    params.serviceLine === 'consultoria'
      ? params.breakdown.monthlyPrice > 0
        ? `• ${serviceMeta.recurringLabel}: ${formatBRL(params.breakdown.monthlyPrice)}/mês (${params.supportHours}h/mês de acompanhamento executivo)\n`
        : ''
      : `• ${serviceMeta.recurringLabel}: ${formatBRL(params.breakdown.monthlyPrice)}/mês (nuvem, backups e ${params.supportHours}h/mês de suporte)\n` +
        `• Referência por usuário: ${formatBRL(params.breakdown.perUserPrice)}/usuário/mês (${params.usersCount} ${params.usersCount === 1 ? 'usuário' : 'usuários'})\n`;

  return (
    `PROPOSTA COMERCIAL — ${params.companyName.toUpperCase()} (${params.proposalCode})\n` +
    `Frente: ${serviceMeta.title}\n` +
    `Cliente: ${params.clientName}\n` +
    `Projeto: ${params.projectTitle} (${params.segment})\n\n` +
    stepsLine +
    `• ${serviceMeta.setupLabel}: ${formatBRL(params.breakdown.finalSetupPrice)}\n` +
    `  Condições: ${milestonesText}\n` +
    recurringLine +
    `• Prazo estimado: ${params.deliveryWeeks} ${params.deliveryWeeks === 1 ? 'semana' : 'semanas'}\n` +
    `• Modelo: ${params.breakdown.ipContractSummary}\n` +
    `• Vigência sugerida: ${params.fidelityMonths} meses | Validade da proposta: ${params.validityDays} dias\n\n` +
    `${params.companyName} — ${params.tagline}`
  );
}
