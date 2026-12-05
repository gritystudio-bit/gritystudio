import { describe, expect, it } from 'vitest';
import { brandConfig, catalogModules, clausesConfig, pricingConfig } from '../config/loader';
import { buildScopeItemsFromCodes, calculatePricing } from './pricing';
import { renderContractClauses } from './contractEngine';
import type { ClientRecord, CompanySettings } from '../types/domain';

const sampleCompany: CompanySettings = {
  id: 'c1',
  slug: 'grity-studio',
  trade_name: 'Grity Studio',
  legal_name: 'Grity Studio Tecnologia LTDA',
  document: '00.000.000/0001-00',
  address: 'Itajaí - SC',
  legal_representative: 'Gabriel Rocha',
  contact_email: 'contato@gritystudio.com.br',
  default_foro: 'Itajaí/SC',
  tagline: 'Tecnologia sob medida e consultoria. Resultados que movem negócios.',
  updated_at: '2026-12-05T00:00:00Z',
};

const sampleClient: ClientRecord = {
  id: 'cl1',
  name: 'Unica Import',
  legal_name: 'Unica Comercio Atacadista de Artigos Para Decoracao LTDA',
  document: '21.489.755/0001-71',
  address: 'Rua Carlos Seara, 330, Itajaí - SC',
  legal_representative: 'Responsável',
  representative_cpf: '000.000.000-00',
  contact_email: 'contato@unicaimport.com.br',
  contact_phone: '',
  segment: 'Importação e comércio exterior',
  notes: '',
  status: 'active',
  created_at: '2026-12-05T00:00:00Z',
  updated_at: '2026-12-05T00:00:00Z',
};

describe('YAML configuration loader', () => {
  it('loads valid brand, serviceLines, pricing, ASSCON 2026 consultoria services and clauses', () => {
    expect(brandConfig.name).toBe('Grity Studio');
    expect(brandConfig.serviceLines.map((s) => s.id)).toEqual(['dev_saas', 'consultoria']);
    expect(pricingConfig.serviceDefaults.consultoria.hourlyRate).toBe(180);

    const consultoriaModules = catalogModules.filter((m) => m.serviceLine === 'consultoria');
    expect(consultoriaModules.length).toBe(13);
    expect(pricingConfig.serviceDefaults.dev_saas.defaultModuleCodes).toEqual([]);
    expect(pricingConfig.serviceDefaults.consultoria.defaultModuleCodes).toEqual([]);
    expect(consultoriaModules.some((m) => m.code === 'CP1')).toBe(true);
    expect(consultoriaModules.some((m) => m.name.toLowerCase().includes('dre'))).toBe(false);
    expect(clausesConfig.clauses.length).toBe(10);
  });
});

describe('Pricing Engine (Dynamic Scope Hours + ASSCON 2026)', () => {
  it('calculates generic Dev SaaS MVP accurately and reflects dynamic hour reduction', () => {
    const items = buildScopeItemsFromCodes(['S1', 'S2', 'S3', 'S4', 'S5', 'S10']);
    const baseline = calculatePricing({
      serviceLine: 'dev_saas',
      scopeItems: items,
      extraDevHours: 0,
      hourlyRate: 120,
      complexityFactor: 1.15,
      ipModel: 'saas_license',
      setupDiscountPct: 0,
      installments: 3,
      infraCost: 150,
      supportHours: 4,
      usersCount: 5,
      fidelityMonths: 12,
      taxRate: 6.0,
      profitMargin: 25.0,
    });

    expect(baseline.totalDevHours).toBe(84);
    expect(baseline.finalSetupPrice).toBe(16800);
    expect(baseline.monthlyPrice).toBeCloseTo(913.04, 2);

    // Redução dinâmica em S4 Cadastros Base (14h -> 6h por base já organizada)
    const adjustedItems = items.map((item) =>
      item.code === 'S4' ? { ...item, hours: 6 } : item,
    );
    const adjusted = calculatePricing({
      serviceLine: 'dev_saas',
      scopeItems: adjustedItems,
      extraDevHours: 0,
      hourlyRate: 120,
      complexityFactor: 1.15,
      ipModel: 'saas_license',
      setupDiscountPct: 0,
      installments: 3,
      infraCost: 150,
      supportHours: 4,
      usersCount: 5,
      fidelityMonths: 12,
      taxRate: 6.0,
      profitMargin: 25.0,
    });

    expect(adjusted.totalDevHours).toBe(76);
    expect(adjusted.hoursDeltaVsDefault).toBe(-8);
    expect(adjusted.finalSetupPrice).toBe(15200);
  });

  it('prices Consultoria using ASSCON 2026 hourly, fixed tier and monthly services', () => {
    // CT1 (4h * R$ 625 = 2500) + CP1 (fixo R$ 5000) + CT4 (mensal R$ 1200/mês)
    const items = buildScopeItemsFromCodes(['CT1', 'CP1', 'CT4']);
    const result = calculatePricing({
      serviceLine: 'consultoria',
      scopeItems: items,
      extraDevHours: 0,
      hourlyRate: 180,
      complexityFactor: 1.0,
      ipModel: 'saas_license',
      setupDiscountPct: 0,
      installments: 2,
      infraCost: 0,
      supportHours: 0,
      usersCount: 1,
      fidelityMonths: 6,
      taxRate: 6.0,
      profitMargin: 25.0,
    });

    expect(result.finalSetupPrice).toBe(7500);
    expect(result.monthlyPrice).toBe(1200);
    expect(result.ltvTotal).toBe(7500 + 1200 * 6);
    expect(result.realNetMargin).toBeGreaterThan(20);
    expect(result.health).toBe('healthy');
  });
});

describe('Contract Engine (Conditional YAML Clauses per Service Line)', () => {
  it('renders Consultoria clauses with Revisão de Cadastro de Produtos and IBS/CBS', () => {
    const items = buildScopeItemsFromCodes(['PT2', 'CP1', 'CT4']);
    const breakdown = calculatePricing({
      serviceLine: 'consultoria',
      scopeItems: items,
      extraDevHours: 0,
      hourlyRate: 180,
      complexityFactor: 1.0,
      ipModel: 'saas_license',
      setupDiscountPct: 10,
      installments: 2,
      infraCost: 0,
      supportHours: 0,
      usersCount: 1,
      fidelityMonths: 6,
      taxRate: 6.0,
      profitMargin: 25.0,
    });

    const clauses = renderContractClauses({
      serviceLine: 'consultoria',
      company: sampleCompany,
      client: sampleClient,
      projectTitle: 'Consultoria Tributária e Revisão de Cadastro de Produtos',
      deliveryWeeks: 4,
      supportHours: 4,
      usersCount: 1,
      fidelityMonths: 6,
      setupDiscountPct: 10,
      installments: 2,
      ipModel: 'saas_license',
      paymentMilestones: [
        { label: 'Assinatura', percent: 50 },
        { label: 'Entrega Final', percent: 50 },
      ],
      dueDay: 10,
      warrantyDays: 60,
      hourlyExtraRate: 350,
      foro: 'Itajaí/SC',
      contractDate: '2026-12-05',
      scopeSummary: '',
      exclusionsText: '',
      breakdown,
    });

    const objeto = clauses.find((c) => c.key === 'objeto');
    const propriedade = clauses.find((c) => c.key === 'propriedade');
    const vigencia = clauses.find((c) => c.key === 'vigencia');

    expect(objeto?.paragraphs[0]).toContain('Consultoria Financeira, Tributária e de Gestão');
    expect(propriedade?.paragraphs.some((p) => p.includes('Entregáveis e Metodologia'))).toBe(true);
    expect(vigencia?.paragraphs.some((p) => p.includes('reembolso proporcional do subsídio'))).toBe(true);
  });
});
