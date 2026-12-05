import yaml from 'js-yaml';
import { z } from 'zod';

import brandRaw from '../../config/brand.yaml?raw';
import pricingRaw from '../../config/pricing.yaml?raw';
import modulesRaw from '../../config/modules.yaml?raw';
import clausesRaw from '../../config/clauses.yaml?raw';

const serviceLineSchema = z.enum(['dev_saas', 'consultoria']);

const brandSchema = z.object({
  name: z.string().min(1),
  tagline: z.string().min(1),
  version: z.string().min(1),
  colors: z.object({
    orange: z.string().min(4),
    orangeHover: z.string().min(4),
    orangeTint: z.string().min(4),
    black: z.string().min(4),
    ink: z.string().min(4),
    paper: z.string().min(4),
    gray: z.string().min(4),
    line: z.string().min(4),
    muted: z.string().min(4),
  }),
  serviceLines: z.array(
    z.object({
      id: serviceLineSchema,
      title: z.string().min(1),
      shortLabel: z.string().min(1),
      eyebrow: z.string().min(1),
      description: z.string().min(1),
      setupLabel: z.string().min(1),
      recurringLabel: z.string().min(1),
      recurringDetail: z.string().min(1),
      defaultProjectTitle: z.string().min(1),
    }),
  ).min(2),
  method: z.array(
    z.object({
      step: z.string().min(1),
      description: z.string().min(1),
    }),
  ).min(1),
  segments: z.array(z.string().min(1)).min(1),
});

const serviceDefaultEntrySchema = z.object({
  hourlyRate: z.number().positive(),
  hourlyExtraRate: z.number().nonnegative(),
  complexityFactor: z.number().min(1),
  ipModel: z.enum(['saas_license', 'exclusive_transfer']),
  infraCost: z.number().nonnegative(),
  supportHours: z.number().nonnegative(),
  usersCount: z.number().int().min(1),
  fidelityMonths: z.number().int().min(1),
  deliveryWeeks: z.number().int().min(1),
  defaultModuleCodes: z.array(z.string().min(1)),
});

const pricingSchema = z.object({
  defaults: z.object({
    hourlyRate: z.number().positive(),
    hourlyExtraRate: z.number().nonnegative(),
    complexityFactor: z.number().min(1),
    ipModel: z.enum(['saas_license', 'exclusive_transfer']),
    setupDiscountPct: z.number().min(0).max(80),
    installments: z.number().int().min(1),
    infraCost: z.number().nonnegative(),
    supportHours: z.number().nonnegative(),
    usersCount: z.number().int().min(1),
    fidelityMonths: z.number().int().min(1),
    taxRate: z.number().min(0).max(45),
    profitMargin: z.number().min(0).max(80),
    deliveryWeeks: z.number().int().min(1),
    validityDays: z.number().int().min(1),
    warrantyDays: z.number().int().min(0),
    dueDay: z.number().int().min(1).max(28),
  }),
  serviceDefaults: z.object({
    dev_saas: serviceDefaultEntrySchema,
    consultoria: serviceDefaultEntrySchema,
  }),
  limits: z.object({
    minDivisor: z.number().positive().max(0.9),
    maxSetupDiscountPct: z.number().min(0).max(100),
    maxTaxRate: z.number().min(0).max(100),
    maxProfitMargin: z.number().min(0).max(100),
  }),
  healthThresholds: z.object({
    healthyMinPct: z.number().min(0),
    warningMinPct: z.number().min(0),
  }),
  complexityOptions: z.array(
    z.object({
      value: z.number().min(1),
      label: z.string().min(1),
    }),
  ).min(1),
  ipModels: z.array(
    z.object({
      id: z.enum(['saas_license', 'exclusive_transfer']),
      multiplier: z.number().min(1),
      label: z.string().min(1),
      contractSummary: z.string().min(1),
    }),
  ).min(1),
  taxPresets: z.array(
    z.object({
      label: z.string().min(1),
      rate: z.number().min(0).max(100),
    }),
  ).min(1),
  milestonePresets: z.array(
    z.object({
      id: z.string().min(1),
      label: z.string().min(1),
      milestones: z.array(
        z.object({
          label: z.string().min(1),
          percent: z.number().min(1).max(100),
        }),
      ).min(1),
    }),
  ).min(1),
});

const scopePricingModeSchema = z.enum([
  'hourly_cost',
  'hourly_table',
  'fixed_table',
  'monthly_table',
]);

const moduleTierSchema = z.object({
  label: z.string().min(1),
  unitPrice: z.number().nonnegative(),
  suggestedHours: z.number().nonnegative(),
});

const modulesSchema = z.object({
  modules: z.array(
    z.object({
      code: z.string().min(1),
      serviceLine: serviceLineSchema,
      name: z.string().min(1),
      phase: z.string().min(1),
      category: z.string().min(1),
      defaultHours: z.number().nonnegative(),
      pricingMode: scopePricingModeSchema.optional().default('hourly_cost'),
      defaultUnitPrice: z.number().nonnegative().optional(),
      referenceRange: z.string().optional(),
      tiers: z.array(moduleTierSchema).optional(),
      contractDescription: z.string().min(1),
    }),
  ).min(1),
});

const clauseConditionSchema = z.enum([
  'always',
  'service_dev_saas',
  'service_consultoria',
  'ip_saas_license',
  'ip_exclusive_transfer',
  'has_setup_subsidy',
  'no_setup_subsidy',
]);

const clausesSchema = z.object({
  defaultExclusions: z.string().min(1),
  defaultExclusionsByService: z.object({
    dev_saas: z.string().min(1),
    consultoria: z.string().min(1),
  }),
  clauses: z.array(
    z.object({
      key: z.string().min(1),
      number: z.string().min(1),
      title: z.string().min(1),
      includeModulesTable: z.boolean().optional().default(false),
      paragraphs: z.array(
        z.object({
          when: clauseConditionSchema,
          text: z.string().min(1),
        }),
      ).min(1),
    }),
  ).min(1),
});

export type BrandConfig = z.infer<typeof brandSchema>;
export type ServiceLineMeta = BrandConfig['serviceLines'][number];
export type PricingConfig = z.infer<typeof pricingSchema>;
export type CatalogModule = z.infer<typeof modulesSchema>['modules'][number];
export type ClausesConfig = z.infer<typeof clausesSchema>;
export type ClauseCondition = z.infer<typeof clauseConditionSchema>;

function parseYaml<T>(
  raw: string,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  filename: string,
): T {
  const loaded: unknown = yaml.load(raw);
  const parsed = schema.safeParse(loaded);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Falha ao validar ${filename}: ${details}`);
  }
  return parsed.data;
}

export const brandConfig: BrandConfig = parseYaml(brandRaw, brandSchema, 'config/brand.yaml');
export const pricingConfig: PricingConfig = parseYaml(pricingRaw, pricingSchema, 'config/pricing.yaml');
export const catalogModules: CatalogModule[] = parseYaml(modulesRaw, modulesSchema, 'config/modules.yaml').modules;
export const clausesConfig: ClausesConfig = parseYaml(clausesRaw, clausesSchema, 'config/clauses.yaml');

export function getServiceLineMeta(id: 'dev_saas' | 'consultoria'): ServiceLineMeta {
  return brandConfig.serviceLines.find((s) => s.id === id) ?? brandConfig.serviceLines[0]!;
}
