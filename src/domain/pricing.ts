import { catalogModules, pricingConfig, type CatalogModule } from '../config/loader';
import type {
  IpModelId,
  MarginHealth,
  PaymentMilestone,
  ScopeItem,
  ServiceLine,
} from '../types/domain';
import { formatBRL } from './formatters';

export interface PricingInput {
  serviceLine: ServiceLine;
  scopeItems: ScopeItem[];
  extraDevHours: number;
  hourlyRate: number;
  complexityFactor: number;
  ipModel: IpModelId;
  setupDiscountPct: number;
  installments: number;
  infraCost: number;
  supportHours: number;
  usersCount: number;
  fidelityMonths: number;
  taxRate: number;
  profitMargin: number;
}

export interface PhaseBreakdown {
  phase: string;
  items: ScopeItem[];
  totalHours: number;
  sharePct: number;
}

export interface PricingBreakdown {
  serviceLine: ServiceLine;
  scopeItems: ScopeItem[];
  phases: PhaseBreakdown[];
  moduleHours: number;
  defaultModuleHours: number;
  hoursDeltaVsDefault: number;
  extraDevHours: number;
  totalDevHours: number;
  ipMultiplier: number;
  ipLabel: string;
  ipContractSummary: string;
  divisor: number;
  baseSetupCost: number;
  fullSetupPrice: number;
  setupSubsidyValue: number;
  finalSetupPrice: number;
  installmentValue: number;
  baseMonthlyCost: number;
  monthlyPrice: number;
  perUserPrice: number;
  monthlyNetProfit: number;
  ltvTotal: number;
  totalCost: number;
  totalTaxes: number;
  netProfit: number;
  realNetMargin: number;
  costSharePct: number;
  taxSharePct: number;
  profitSharePct: number;
  paybackMonths: number | null;
  health: MarginHealth;
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function catalogModuleToScopeItem(mod: CatalogModule): ScopeItem {
  const defaultTier = mod.tiers?.find((t) => t.unitPrice === mod.defaultUnitPrice) ?? mod.tiers?.[0];
  return {
    id: mod.code,
    code: mod.code,
    name: mod.name,
    phase: mod.phase,
    category: mod.category,
    hours: mod.defaultHours,
    defaultHours: mod.defaultHours,
    description: mod.contractDescription,
    source: 'catalog',
    pricingMode: mod.pricingMode,
    unitPrice: mod.defaultUnitPrice ?? defaultTier?.unitPrice,
    selectedTierLabel: defaultTier?.label,
    referenceRange: mod.referenceRange,
  };
}

export function getCatalogModulesByService(serviceLine: ServiceLine): CatalogModule[] {
  return catalogModules.filter((m) => m.serviceLine === serviceLine);
}

export function buildScopeItemsFromCodes(codes: string[]): ScopeItem[] {
  const byCode = new Map(catalogModules.map((m) => [m.code, m]));
  const items: ScopeItem[] = [];
  for (const code of codes) {
    const found = byCode.get(code);
    if (found) items.push(catalogModuleToScopeItem(found));
  }
  return items;
}

export function getScopeItemSellingPrice(
  item: ScopeItem,
  hourlyRate: number,
  complexityFactor: number,
  ipMultiplier: number,
  divisor: number,
): number {
  const hours = Math.max(0, Number.isFinite(item.hours) ? item.hours : 0);
  const mode = item.pricingMode ?? 'hourly_cost';
  const unitPrice = Math.max(0, Number.isFinite(item.unitPrice ?? 0) ? (item.unitPrice ?? 0) : 0);

  switch (mode) {
    case 'hourly_table':
      return roundMoney(hours * unitPrice * complexityFactor);
    case 'fixed_table':
      return roundMoney(unitPrice * complexityFactor);
    case 'monthly_table':
      return roundMoney(unitPrice);
    case 'hourly_cost':
    default:
      return roundMoney((hours * hourlyRate * complexityFactor * ipMultiplier) / divisor);
  }
}

export function groupScopeByPhase(items: ScopeItem[]): PhaseBreakdown[] {
  const order: string[] = [];
  const grouped = new Map<string, ScopeItem[]>();

  for (const item of items) {
    const phase = item.phase.trim() || 'Etapa Única';
    if (!grouped.has(phase)) {
      order.push(phase);
      grouped.set(phase, []);
    }
    grouped.get(phase)!.push(item);
  }

  const grandTotal = items.reduce((acc, item) => acc + Math.max(0, item.hours), 0);

  return order.map((phase) => {
    const phaseItems = grouped.get(phase) ?? [];
    const totalHours = phaseItems.reduce((acc, item) => acc + Math.max(0, item.hours), 0);
    return {
      phase,
      items: phaseItems,
      totalHours,
      sharePct: grandTotal > 0 ? roundMoney((totalHours / grandTotal) * 100) : 0,
    };
  });
}

export function calculatePricing(input: PricingInput): PricingBreakdown {
  const scopeItems = input.scopeItems;
  const setupScopeItems = scopeItems.filter((item) => item.pricingMode !== 'monthly_table');
  const monthlyScopeItems = scopeItems.filter((item) => item.pricingMode === 'monthly_table');

  const moduleHours = roundMoney(
    scopeItems.reduce(
      (acc, item) => acc + Math.max(0, Number.isFinite(item.hours) ? item.hours : 0),
      0,
    ),
  );
  const defaultModuleHours = roundMoney(
    scopeItems.reduce((acc, item) => acc + Math.max(0, item.defaultHours || 0), 0),
  );
  const hoursDeltaVsDefault = roundMoney(moduleHours - defaultModuleHours);

  const extraDevHours = Math.max(0, Number.isFinite(input.extraDevHours) ? input.extraDevHours : 0);
  const totalDevHours = roundMoney(moduleHours + extraDevHours);

  const hourlyRate = Math.max(0, input.hourlyRate || 0);
  const complexityFactor = Math.max(1, input.complexityFactor || 1);

  const ipOption =
    pricingConfig.ipModels.find((item) => item.id === input.ipModel) ?? pricingConfig.ipModels[0]!;
  const ipMultiplier = input.serviceLine === 'consultoria' ? 1.0 : ipOption.multiplier;

  const setupDiscountPct = Math.min(
    pricingConfig.limits.maxSetupDiscountPct,
    Math.max(0, input.setupDiscountPct || 0),
  );
  const installments = Math.max(1, Math.round(input.installments || 1));

  const infraCost = Math.max(0, input.infraCost || 0);
  const supportHours = Math.max(0, input.supportHours || 0);
  const usersCount = Math.max(1, Math.round(input.usersCount || 1));
  const fidelityMonths = Math.max(1, Math.round(input.fidelityMonths || 1));

  const taxPct = Math.min(pricingConfig.limits.maxTaxRate, Math.max(0, input.taxRate || 0));
  const profitPct = Math.min(
    pricingConfig.limits.maxProfitMargin,
    Math.max(0, input.profitMargin || 0),
  );
  const taxRate = taxPct / 100;
  const profitMargin = profitPct / 100;

  const divisor = Math.max(pricingConfig.limits.minDivisor, 1 - taxRate - profitMargin);

  // Investimento Inicial (Setup / Honorários de Projeto)
  let baseSetupCostAcc = extraDevHours * hourlyRate * complexityFactor * ipMultiplier;
  let fullSetupPriceAcc = (extraDevHours * hourlyRate * complexityFactor * ipMultiplier) / divisor;

  for (const item of setupScopeItems) {
    const hours = Math.max(0, Number.isFinite(item.hours) ? item.hours : 0);
    const mode = item.pricingMode ?? 'hourly_cost';
    const unitPrice = Math.max(0, item.unitPrice ?? 0);

    if (mode === 'hourly_table') {
      baseSetupCostAcc += hours * hourlyRate;
      fullSetupPriceAcc += hours * unitPrice * complexityFactor;
    } else if (mode === 'fixed_table') {
      baseSetupCostAcc += hours * hourlyRate;
      fullSetupPriceAcc += unitPrice * complexityFactor;
    } else {
      const itemCost = hours * hourlyRate * complexityFactor * ipMultiplier;
      baseSetupCostAcc += itemCost;
      fullSetupPriceAcc += itemCost / divisor;
    }
  }

  const baseSetupCost = roundMoney(baseSetupCostAcc);
  const fullSetupPrice = roundMoney(fullSetupPriceAcc);
  const setupSubsidyValue = roundMoney(fullSetupPrice * (setupDiscountPct / 100));
  const finalSetupPrice = roundMoney(fullSetupPrice - setupSubsidyValue);
  const installmentValue = roundMoney(finalSetupPrice / installments);

  // Recorrência Mensal (SaaS + Itens Mensais da Tabela ASSCON ex: Apuração Assistida IBS/CBS)
  const monthlyTablePrice = monthlyScopeItems.reduce(
    (acc, item) => acc + Math.max(0, item.unitPrice ?? 0),
    0,
  );
  const monthlyTableCost = monthlyScopeItems.reduce(
    (acc, item) => acc + Math.max(0, item.hours || 0) * hourlyRate,
    0,
  );

  const recurringBaseCost = infraCost + supportHours * hourlyRate;
  const baseMonthlyCost = roundMoney(recurringBaseCost + monthlyTableCost);
  const monthlyPrice = roundMoney(recurringBaseCost / divisor + monthlyTablePrice);
  const perUserPrice = roundMoney(monthlyPrice / usersCount);
  const monthlyNetProfit = roundMoney(monthlyPrice - baseMonthlyCost - monthlyPrice * taxRate);

  // LTV & Margem
  const ltvTotal = roundMoney(finalSetupPrice + monthlyPrice * fidelityMonths);
  const totalCost = roundMoney(baseSetupCost + baseMonthlyCost * fidelityMonths);
  const totalTaxes = roundMoney(ltvTotal * taxRate);
  const netProfit = roundMoney(ltvTotal - totalCost - totalTaxes);
  const realNetMargin = ltvTotal > 0 ? roundMoney((netProfit / ltvTotal) * 100) : 0;

  const costSharePct = ltvTotal > 0 ? Math.min(100, Math.max(0, (totalCost / ltvTotal) * 100)) : 0;
  const taxSharePct = ltvTotal > 0 ? Math.min(100, Math.max(0, (totalTaxes / ltvTotal) * 100)) : 0;
  const profitSharePct = ltvTotal > 0 ? Math.max(0, 100 - costSharePct - taxSharePct) : 0;

  const paybackMonths =
    setupSubsidyValue > 0
      ? monthlyNetProfit > 0
        ? Math.ceil(setupSubsidyValue / monthlyNetProfit)
        : null
      : 0;

  let health: MarginHealth = 'critical';
  if (realNetMargin >= pricingConfig.healthThresholds.healthyMinPct) {
    health = 'healthy';
  } else if (realNetMargin >= pricingConfig.healthThresholds.warningMinPct) {
    health = 'warning';
  }

  return {
    serviceLine: input.serviceLine,
    scopeItems,
    phases: groupScopeByPhase(scopeItems),
    moduleHours,
    defaultModuleHours,
    hoursDeltaVsDefault,
    extraDevHours,
    totalDevHours,
    ipMultiplier,
    ipLabel:
      input.serviceLine === 'consultoria'
        ? 'Entregáveis & Metodologia Consultiva'
        : ipOption.label,
    ipContractSummary:
      input.serviceLine === 'consultoria'
        ? 'Uso permanente dos entregáveis consultivos pelo cliente'
        : ipOption.contractSummary,
    divisor,
    baseSetupCost,
    fullSetupPrice,
    setupSubsidyValue,
    finalSetupPrice,
    installmentValue,
    baseMonthlyCost,
    monthlyPrice,
    perUserPrice,
    monthlyNetProfit,
    ltvTotal,
    totalCost,
    totalTaxes,
    netProfit,
    realNetMargin,
    costSharePct,
    taxSharePct,
    profitSharePct,
    paybackMonths,
    health,
  };
}

export function formatMilestonesSummary(
  milestones: PaymentMilestone[],
  finalSetupPrice: number,
  installments: number,
): string {
  if (milestones.length > 0) {
    return milestones
      .map((m) => {
        const val = formatBRL((finalSetupPrice * m.percent) / 100);
        return `${m.percent}% (${val}) - ${m.label}`;
      })
      .join('; ');
  }
  if (installments <= 1) {
    return `pagamento único de ${formatBRL(finalSetupPrice)} na contratação`;
  }
  return `${installments}x de ${formatBRL(finalSetupPrice / installments)}`;
}
