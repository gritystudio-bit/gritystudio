import { getServiceLineMeta, pricingConfig } from '../config/loader';
import { buildScopeItemsFromCodes } from './pricing';
import { generateDocumentCode } from './formatters';
import type { ProposalRecord, ServiceLine } from '../types/domain';
import type { ProposalDraft } from '../components/PricingWorkspace';

export function createDefaultDraft(
  serviceLine: ServiceLine,
  clientId: string,
  segment: string,
): ProposalDraft {
  const serviceMeta = getServiceLineMeta(serviceLine);
  const serviceDef = pricingConfig.serviceDefaults[serviceLine];
  const defaultPreset = pricingConfig.milestonePresets[0];
  const scopeItems = buildScopeItemsFromCodes(serviceDef.defaultModuleCodes);

  return {
    code: generateDocumentCode('GRT'),
    client_id: clientId,
    service_line: serviceLine,
    title: serviceMeta.defaultProjectTitle,
    segment,
    status: 'draft',
    delivery_weeks: serviceDef.deliveryWeeks,
    validity_days: pricingConfig.defaults.validityDays,
    selected_module_codes: scopeItems.map((i) => i.code),
    scope_items: scopeItems,
    extra_dev_hours: 0,
    hourly_rate: serviceDef.hourlyRate,
    complexity_factor: serviceDef.complexityFactor,
    ip_model: serviceDef.ipModel,
    setup_discount_pct: pricingConfig.defaults.setupDiscountPct,
    installments: pricingConfig.defaults.installments,
    infra_cost: serviceDef.infraCost,
    support_hours: serviceDef.supportHours,
    users_count: serviceDef.usersCount,
    fidelity_months: serviceDef.fidelityMonths,
    tax_rate: pricingConfig.defaults.taxRate,
    profit_margin: pricingConfig.defaults.profitMargin,
    payment_milestones: defaultPreset ? defaultPreset.milestones.map((m) => ({ ...m })) : [],
    notes: '',
  };
}

export function proposalToDraft(proposal: ProposalRecord): ProposalDraft {
  return {
    id: proposal.id,
    code: proposal.code,
    client_id: proposal.client_id,
    service_line: proposal.service_line,
    title: proposal.title,
    segment: proposal.segment,
    status: proposal.status,
    delivery_weeks: proposal.delivery_weeks,
    validity_days: proposal.validity_days,
    selected_module_codes: proposal.selected_module_codes,
    scope_items:
      proposal.scope_items.length > 0
        ? proposal.scope_items
        : buildScopeItemsFromCodes(proposal.selected_module_codes),
    extra_dev_hours: proposal.extra_dev_hours,
    hourly_rate: proposal.hourly_rate,
    complexity_factor: proposal.complexity_factor,
    ip_model: proposal.ip_model,
    setup_discount_pct: proposal.setup_discount_pct,
    installments: proposal.installments,
    infra_cost: proposal.infra_cost,
    support_hours: proposal.support_hours,
    users_count: proposal.users_count,
    fidelity_months: proposal.fidelity_months,
    tax_rate: proposal.tax_rate,
    profit_margin: proposal.profit_margin,
    payment_milestones: proposal.payment_milestones,
    notes: proposal.notes,
  };
}
