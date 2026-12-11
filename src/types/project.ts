import type { ServiceLine } from './domain';

export type ProjectStatus = 'planning' | 'active' | 'paused' | 'completed' | 'cancelled';

export type TaskStatus = 'backlog' | 'todo' | 'in_progress' | 'review' | 'done' | 'blocked';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export type CostType = 'planned' | 'actual';

export type CostCategory =
  | 'labor'
  | 'infra'
  | 'software_license'
  | 'third_party'
  | 'tax'
  | 'operational'
  | 'other';

export type GanttScale = 'day' | 'week' | 'month';

export interface ProjectRecord {
  id: string;
  code: string;
  client_id: string;
  proposal_id: string | null;
  contract_id: string | null;
  service_line: ServiceLine;
  name: string;
  description: string;
  status: ProjectStatus;
  start_date: string;
  due_date: string;
  budget_revenue: number;
  budget_cost: number;
  budget_hours: number;
  default_hourly_cost: number;
  manager_name: string;
  notes: string;
  share_token: string | null;
  share_enabled: boolean;
  share_updated_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectTaskRecord {
  id: string;
  project_id: string;
  client_id: string;
  phase: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  position: number;
  assignee_name: string;
  start_date: string;
  due_date: string;
  estimated_hours: number;
  actual_hours: number;
  progress_pct: number;
  is_milestone: boolean;
  dependency_ids: string[];
  created_at: string;
  updated_at: string;
}

export interface ProjectCostRecord {
  id: string;
  project_id: string;
  client_id: string;
  task_id: string | null;
  cost_type: CostType;
  category: CostCategory;
  description: string;
  quantity: number;
  unit_cost: number;
  total_cost: number;
  incurred_date: string;
  is_billable: boolean;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface UpsertProjectInput {
  id?: string;
  code: string;
  client_id: string;
  proposal_id?: string | null;
  contract_id?: string | null;
  service_line: ServiceLine;
  name: string;
  description: string;
  status: ProjectStatus;
  start_date: string;
  due_date: string;
  budget_revenue: number;
  budget_cost: number;
  budget_hours: number;
  default_hourly_cost: number;
  manager_name: string;
  notes: string;
}

export interface UpsertTaskInput {
  id?: string;
  project_id: string;
  client_id: string;
  phase: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  position: number;
  assignee_name: string;
  start_date: string;
  due_date: string;
  estimated_hours: number;
  actual_hours: number;
  progress_pct: number;
  is_milestone: boolean;
  dependency_ids: string[];
}

export interface UpsertCostInput {
  id?: string;
  project_id: string;
  client_id: string;
  task_id?: string | null;
  cost_type: CostType;
  category: CostCategory;
  description: string;
  quantity: number;
  unit_cost: number;
  incurred_date: string;
  is_billable: boolean;
  notes: string;
}

export interface ProjectFinancialSummary {
  projectId: string;
  clientId: string;
  budgetRevenue: number;
  budgetCost: number;
  plannedManualCost: number;
  actualManualCost: number;
  laborActualCost: number;
  totalActualCost: number;
  billableCost: number;
  estimatedHours: number;
  actualHours: number;
  budgetHours: number;
  realProfit: number;
  realMarginPct: number;
  budgetUsageRatio: number;
  completedTasks: number;
  totalTasks: number;
  overdueTasks: number;
}

export interface SharedPortalProject {
  id: string;
  code: string;
  name: string;
  description: string;
  service_line: ServiceLine;
  status: ProjectStatus;
  start_date: string;
  due_date: string;
  budget_hours: number;
  manager_name: string;
  client_name: string;
  share_updated_at: string | null;
}

export interface SharedProjectPortalPayload {
  project: SharedPortalProject;
  tasks: ProjectTaskRecord[];
}
