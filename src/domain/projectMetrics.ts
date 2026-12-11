import { projectsConfig } from '../config/extendedLoader';
import type {
  ClientRecord,
  ProjectCostRecord,
  ProjectFinancialSummary,
  ProjectRecord,
  ProjectTaskRecord,
} from '../types/domain';

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysIso(isoDate: string, days: number): string {
  const base = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(base.getTime())) {
    const fallback = new Date();
    fallback.setUTCDate(fallback.getUTCDate() + days);
    return fallback.toISOString().slice(0, 10);
  }
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

export function diffDaysIso(startIso: string, endIso: string): number {
  const start = new Date(`${startIso}T12:00:00Z`).getTime();
  const end = new Date(`${endIso}T12:00:00Z`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return 0;
  return Math.round((end - start) / 86_400_000);
}

export function isTaskOverdue(task: ProjectTaskRecord, referenceDate = todayIsoDate()): boolean {
  if (task.status === 'done') return false;
  return task.due_date < referenceDate;
}

export function calculateProjectSummary(
  project: ProjectRecord,
  tasks: ProjectTaskRecord[],
  costs: ProjectCostRecord[],
  referenceDate = todayIsoDate(),
): ProjectFinancialSummary {
  const projectTasks = tasks.filter((t) => t.project_id === project.id);
  const projectCosts = costs.filter((c) => c.project_id === project.id);

  const estimatedHours = projectTasks.reduce((sum, t) => sum + Number(t.estimated_hours || 0), 0);
  const actualHours = projectTasks.reduce((sum, t) => sum + Number(t.actual_hours || 0), 0);

  const plannedManualCost = projectCosts
    .filter((c) => c.cost_type === 'planned')
    .reduce((sum, c) => sum + Number(c.total_cost || 0), 0);

  const actualManualCost = projectCosts
    .filter((c) => c.cost_type === 'actual')
    .reduce((sum, c) => sum + Number(c.total_cost || 0), 0);

  const billableCost = projectCosts
    .filter((c) => c.cost_type === 'actual' && c.is_billable)
    .reduce((sum, c) => sum + Number(c.total_cost || 0), 0);

  const laborActualCost = Number((actualHours * Number(project.default_hourly_cost || 0)).toFixed(2));
  const totalActualCost = Number((laborActualCost + actualManualCost).toFixed(2));
  const budgetRevenue = Number(project.budget_revenue || 0);
  const budgetCost = Number(project.budget_cost || 0);
  const realProfit = Number((budgetRevenue - totalActualCost).toFixed(2));
  const realMarginPct = budgetRevenue > 0 ? Number(((realProfit / budgetRevenue) * 100).toFixed(1)) : 0;

  const effectiveBudgetCost = budgetCost > 0 ? budgetCost : plannedManualCost;
  const budgetUsageRatio =
    effectiveBudgetCost > 0 ? Number((totalActualCost / effectiveBudgetCost).toFixed(3)) : 0;

  const completedTasks = projectTasks.filter((t) => t.status === 'done').length;
  const overdueTasks = projectTasks.filter((t) => isTaskOverdue(t, referenceDate)).length;

  return {
    projectId: project.id,
    clientId: project.client_id,
    budgetRevenue,
    budgetCost,
    plannedManualCost: Number(plannedManualCost.toFixed(2)),
    actualManualCost: Number(actualManualCost.toFixed(2)),
    laborActualCost,
    totalActualCost,
    billableCost: Number(billableCost.toFixed(2)),
    estimatedHours: Number(estimatedHours.toFixed(2)),
    actualHours: Number(actualHours.toFixed(2)),
    budgetHours: Number(project.budget_hours || 0),
    realProfit,
    realMarginPct,
    budgetUsageRatio,
    completedTasks,
    totalTasks: projectTasks.length,
    overdueTasks,
  };
}

export interface ClientCostAggregate {
  clientId: string;
  clientName: string;
  projectsCount: number;
  budgetRevenue: number;
  budgetCost: number;
  laborActualCost: number;
  manualActualCost: number;
  totalActualCost: number;
  realProfit: number;
  realMarginPct: number;
  actualHours: number;
  budgetHours: number;
  overdueTasks: number;
}

export function aggregateCostsByClient(
  clients: ClientRecord[],
  projects: ProjectRecord[],
  tasks: ProjectTaskRecord[],
  costs: ProjectCostRecord[],
  referenceDate = todayIsoDate(),
): ClientCostAggregate[] {
  const clientMap = new Map(clients.map((c) => [c.id, c.name]));
  const aggregates = new Map<string, ClientCostAggregate>();

  for (const project of projects) {
    const summary = calculateProjectSummary(project, tasks, costs, referenceDate);
    const existing = aggregates.get(project.client_id) ?? {
      clientId: project.client_id,
      clientName: clientMap.get(project.client_id) ?? 'Cliente',
      projectsCount: 0,
      budgetRevenue: 0,
      budgetCost: 0,
      laborActualCost: 0,
      manualActualCost: 0,
      totalActualCost: 0,
      realProfit: 0,
      realMarginPct: 0,
      actualHours: 0,
      budgetHours: 0,
      overdueTasks: 0,
    };

    existing.projectsCount += 1;
    existing.budgetRevenue = Number((existing.budgetRevenue + summary.budgetRevenue).toFixed(2));
    existing.budgetCost = Number((existing.budgetCost + summary.budgetCost).toFixed(2));
    existing.laborActualCost = Number((existing.laborActualCost + summary.laborActualCost).toFixed(2));
    existing.manualActualCost = Number((existing.manualActualCost + summary.actualManualCost).toFixed(2));
    existing.totalActualCost = Number((existing.totalActualCost + summary.totalActualCost).toFixed(2));
    existing.actualHours = Number((existing.actualHours + summary.actualHours).toFixed(2));
    existing.budgetHours = Number((existing.budgetHours + summary.budgetHours).toFixed(2));
    existing.overdueTasks += summary.overdueTasks;
    existing.realProfit = Number((existing.budgetRevenue - existing.totalActualCost).toFixed(2));
    existing.realMarginPct =
      existing.budgetRevenue > 0
        ? Number(((existing.realProfit / existing.budgetRevenue) * 100).toFixed(1))
        : 0;

    aggregates.set(project.client_id, existing);
  }

  return Array.from(aggregates.values()).sort((a, b) => b.totalActualCost - a.totalActualCost);
}

export function getProjectMarginHealth(marginPct: number): 'healthy' | 'warning' | 'critical' {
  if (marginPct >= projectsConfig.healthThresholds.marginHealthyPct) return 'healthy';
  if (marginPct >= projectsConfig.healthThresholds.marginWarningPct) return 'warning';
  return 'critical';
}
