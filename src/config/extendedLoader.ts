import yaml from 'js-yaml';
import { z } from 'zod';

import landingRaw from '../../config/landing.yaml?raw';
import projectsRaw from '../../config/projects.yaml?raw';

const landingSchema = z.object({
  navigation: z.array(
    z.object({
      label: z.string().min(1),
      href: z.string().min(1),
    }),
  ).min(1),
  hero: z.object({
    eyebrow: z.string().min(1),
    headline: z.string().min(1),
    subheadline: z.string().min(1),
    primaryCta: z.string().min(1),
    secondaryCta: z.string().min(1),
    loginCta: z.string().min(1),
    highlights: z.array(
      z.object({
        value: z.string().min(1),
        label: z.string().min(1),
      }),
    ).min(1),
  }),
  solutionsSection: z.object({
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    subtitle: z.string().min(1),
    pillars: z.array(
      z.object({
        id: z.enum(['dev_saas', 'consultoria']),
        badge: z.string().min(1),
        title: z.string().min(1),
        summary: z.string().min(1),
        deliverables: z.array(z.string().min(1)).min(1),
      }),
    ).min(1),
  }),
  methodSection: z.object({
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    subtitle: z.string().min(1),
  }),
  differentialsSection: z.object({
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    items: z.array(
      z.object({
        title: z.string().min(1),
        description: z.string().min(1),
      }),
    ).min(1),
  }),
  segmentsSection: z.object({
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    subtitle: z.string().min(1),
  }),
  contact: z.object({
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    subtitle: z.string().min(1),
    email: z.string().email(),
    defaultSubject: z.string().min(1),
    defaultBody: z.string().min(1),
    ctaLabel: z.string().min(1),
    copyEmailLabel: z.string().min(1),
    portalHint: z.string().min(1),
    portalCta: z.string().min(1),
  }),
});

const projectsConfigSchema = z.object({
  defaults: z.object({
    codePrefix: z.string().min(1),
    durationDays: z.number().int().min(1),
    taskDurationDays: z.number().int().min(1),
    hourlyCostRate: z.number().nonnegative(),
    defaultPhase: z.string().min(1),
    ganttZoom: z.enum(['day', 'week', 'month']),
  }),
  projectStatuses: z.array(
    z.object({
      id: z.enum(['planning', 'active', 'paused', 'completed', 'cancelled']),
      label: z.string().min(1),
      badgeClass: z.string().min(1),
    }),
  ).min(1),
  kanbanColumns: z.array(
    z.object({
      id: z.enum(['backlog', 'todo', 'in_progress', 'review', 'done', 'blocked']),
      label: z.string().min(1),
      accentColor: z.string().min(4),
    }),
  ).min(1),
  taskPriorities: z.array(
    z.object({
      id: z.enum(['low', 'medium', 'high', 'urgent']),
      label: z.string().min(1),
      badgeClass: z.string().min(1),
    }),
  ).min(1),
  costTypes: z.array(
    z.object({
      id: z.enum(['planned', 'actual']),
      label: z.string().min(1),
    }),
  ).min(1),
  costCategories: z.array(
    z.object({
      id: z.enum([
        'labor',
        'infra',
        'software_license',
        'third_party',
        'tax',
        'operational',
        'other',
      ]),
      label: z.string().min(1),
    }),
  ).min(1),
  ganttScales: z.array(
    z.object({
      id: z.enum(['day', 'week', 'month']),
      label: z.string().min(1),
      columnWidthPx: z.number().int().min(20),
    }),
  ).min(1),
  healthThresholds: z.object({
    budgetWarningRatio: z.number().positive(),
    budgetCriticalRatio: z.number().positive(),
    marginHealthyPct: z.number().min(0),
    marginWarningPct: z.number().min(0),
  }),
});

export type LandingConfig = z.infer<typeof landingSchema>;
export type ProjectsConfig = z.infer<typeof projectsConfigSchema>;

function parseExtendedYaml<T>(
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

export const landingConfig: LandingConfig = parseExtendedYaml(
  landingRaw,
  landingSchema,
  'config/landing.yaml',
);

export const projectsConfig: ProjectsConfig = parseExtendedYaml(
  projectsRaw,
  projectsConfigSchema,
  'config/projects.yaml',
);
