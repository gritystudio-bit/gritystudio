import { supabase } from '../lib/supabase';
import { projectsConfig } from '../config/extendedLoader';
import { generateDocumentCode } from '../domain/formatters';
import { addDaysIso, todayIsoDate } from '../domain/projectMetrics';
import type { Database } from '../types/database';
import type {
  CostCategory,
  CostType,
  ProjectCostRecord,
  ProjectRecord,
  ProjectStatus,
  ProjectTaskRecord,
  ProposalRecord,
  ServiceLine,
  TaskPriority,
  TaskStatus,
  UpsertCostInput,
  UpsertProjectInput,
  UpsertTaskInput,
} from '../types/domain';
import { getCurrentActor, recordAuditLog } from './auditService';

const PROJECT_COLUMNS =
  'id, code, client_id, proposal_id, contract_id, service_line, name, description, status, start_date, due_date, budget_revenue, budget_cost, budget_hours, default_hourly_cost, manager_name, notes, share_token, share_enabled, share_updated_at, created_at, updated_at';

const TASK_COLUMNS =
  'id, project_id, client_id, phase, title, description, status, priority, position, assignee_name, start_date, due_date, estimated_hours, actual_hours, progress_pct, is_milestone, dependency_ids, created_at, updated_at';

const COST_COLUMNS =
  'id, project_id, client_id, task_id, cost_type, category, description, quantity, unit_cost, total_cost, incurred_date, is_billable, notes, created_at, updated_at';

type ProjectRow = Database['public']['Tables']['projects']['Row'];
type TaskRow = Database['public']['Tables']['project_tasks']['Row'];
type CostRow = Database['public']['Tables']['project_costs']['Row'];

function mapProject(row: ProjectRow): ProjectRecord {
  const validStatuses: ProjectStatus[] = ['planning', 'active', 'paused', 'completed', 'cancelled'];
  const status: ProjectStatus = validStatuses.includes(row.status as ProjectStatus)
    ? (row.status as ProjectStatus)
    : 'planning';
  const serviceLine: ServiceLine =
    row.service_line === 'consultoria' ? 'consultoria' : 'dev_saas';

  return {
    id: row.id,
    code: row.code,
    client_id: row.client_id,
    proposal_id: row.proposal_id,
    contract_id: row.contract_id,
    service_line: serviceLine,
    name: row.name,
    description: row.description,
    status,
    start_date: row.start_date,
    due_date: row.due_date,
    budget_revenue: Number(row.budget_revenue),
    budget_cost: Number(row.budget_cost),
    budget_hours: Number(row.budget_hours),
    default_hourly_cost: Number(row.default_hourly_cost),
    manager_name: row.manager_name,
    notes: row.notes,
    share_token: row.share_token,
    share_enabled: Boolean(row.share_enabled),
    share_updated_at: row.share_updated_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function mapTask(row: TaskRow): ProjectTaskRecord {
  const validStatuses: TaskStatus[] = ['backlog', 'todo', 'in_progress', 'review', 'done', 'blocked'];
  const validPriorities: TaskPriority[] = ['low', 'medium', 'high', 'urgent'];
  const status: TaskStatus = validStatuses.includes(row.status as TaskStatus)
    ? (row.status as TaskStatus)
    : 'todo';
  const priority: TaskPriority = validPriorities.includes(row.priority as TaskPriority)
    ? (row.priority as TaskPriority)
    : 'medium';

  return {
    id: row.id,
    project_id: row.project_id,
    client_id: row.client_id,
    phase: row.phase,
    title: row.title,
    description: row.description,
    status,
    priority,
    position: Number(row.position),
    assignee_name: row.assignee_name,
    start_date: row.start_date,
    due_date: row.due_date,
    estimated_hours: Number(row.estimated_hours),
    actual_hours: Number(row.actual_hours),
    progress_pct: Number(row.progress_pct),
    is_milestone: Boolean(row.is_milestone),
    dependency_ids: row.dependency_ids ?? [],
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function mapCost(row: CostRow): ProjectCostRecord {
  const costType: CostType = row.cost_type === 'planned' ? 'planned' : 'actual';
  const validCategories: CostCategory[] = [
    'labor',
    'infra',
    'software_license',
    'third_party',
    'tax',
    'operational',
    'other',
  ];
  const category: CostCategory = validCategories.includes(row.category as CostCategory)
    ? (row.category as CostCategory)
    : 'operational';

  return {
    id: row.id,
    project_id: row.project_id,
    client_id: row.client_id,
    task_id: row.task_id,
    cost_type: costType,
    category,
    description: row.description,
    quantity: Number(row.quantity),
    unit_cost: Number(row.unit_cost),
    total_cost: Number(row.total_cost),
    incurred_date: row.incurred_date,
    is_billable: Boolean(row.is_billable),
    notes: row.notes,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function fetchProjects(): Promise<ProjectRecord[]> {
  const { data, error } = await supabase
    .from('projects')
    .select(PROJECT_COLUMNS)
    .order('updated_at', { ascending: false });

  if (error) throw new Error(`Erro ao carregar projetos: ${error.message}`);
  return (data ?? []).map((row) => mapProject(row as ProjectRow));
}

export async function fetchProjectTasks(): Promise<ProjectTaskRecord[]> {
  const { data, error } = await supabase
    .from('project_tasks')
    .select(TASK_COLUMNS)
    .order('position', { ascending: true })
    .order('start_date', { ascending: true });

  if (error) throw new Error(`Erro ao carregar tarefas dos projetos: ${error.message}`);
  return (data ?? []).map((row) => mapTask(row as TaskRow));
}

export async function fetchProjectCosts(): Promise<ProjectCostRecord[]> {
  const { data, error } = await supabase
    .from('project_costs')
    .select(COST_COLUMNS)
    .order('incurred_date', { ascending: false });

  if (error) throw new Error(`Erro ao carregar custos dos projetos: ${error.message}`);
  return (data ?? []).map((row) => mapCost(row as CostRow));
}

export async function saveProject(input: UpsertProjectInput): Promise<ProjectRecord> {
  const actor = await getCurrentActor();
  const cleanName = input.name.trim();
  if (!cleanName) throw new Error('Informe o nome do projeto.');
  if (!input.client_id) throw new Error('Selecione o cliente do projeto.');

  const payload = {
    code: input.code.trim() || generateDocumentCode(projectsConfig.defaults.codePrefix),
    client_id: input.client_id,
    proposal_id: input.proposal_id ?? null,
    contract_id: input.contract_id ?? null,
    service_line: input.service_line,
    name: cleanName,
    description: input.description.trim(),
    status: input.status,
    start_date: input.start_date,
    due_date: input.due_date >= input.start_date ? input.due_date : input.start_date,
    budget_revenue: input.budget_revenue,
    budget_cost: input.budget_cost,
    budget_hours: input.budget_hours,
    default_hourly_cost: input.default_hourly_cost,
    manager_name: input.manager_name.trim(),
    notes: input.notes.trim(),
  };

  if (input.id) {
    const { data, error } = await supabase
      .from('projects')
      .update(payload)
      .eq('id', input.id)
      .select(PROJECT_COLUMNS)
      .single();

    if (error) throw new Error(`Erro ao atualizar projeto: ${error.message}`);
    const saved = mapProject(data as ProjectRow);
    await recordAuditLog({
      entityType: 'project',
      entityId: saved.id,
      action: 'update',
      summary: `Projeto atualizado: ${saved.code} - ${saved.name}`,
    });
    return saved;
  }

  const { data, error } = await supabase
    .from('projects')
    .insert({ ...payload, created_by: actor.id })
    .select(PROJECT_COLUMNS)
    .single();

  if (error) throw new Error(`Erro ao criar projeto: ${error.message}`);
  const saved = mapProject(data as ProjectRow);
  await recordAuditLog({
    entityType: 'project',
    entityId: saved.id,
    action: 'create',
    summary: `Novo projeto criado: ${saved.code} - ${saved.name}`,
  });
  return saved;
}

export async function deleteProject(id: string, name: string): Promise<void> {
  const { error } = await supabase.from('projects').delete().eq('id', id);
  if (error) throw new Error(`Erro ao excluir projeto: ${error.message}`);
  await recordAuditLog({
    entityType: 'project',
    entityId: id,
    action: 'delete',
    summary: `Projeto excluído: ${name}`,
  });
}

export async function saveProjectTask(input: UpsertTaskInput): Promise<ProjectTaskRecord> {
  const actor = await getCurrentActor();
  const cleanTitle = input.title.trim();
  if (!cleanTitle) throw new Error('Informe o título da tarefa.');

  const safeDue = input.due_date >= input.start_date ? input.due_date : input.start_date;
  const safeProgress = input.status === 'done' ? 100 : Math.min(100, Math.max(0, input.progress_pct));

  const payload = {
    project_id: input.project_id,
    client_id: input.client_id,
    phase: input.phase.trim() || projectsConfig.defaults.defaultPhase,
    title: cleanTitle,
    description: input.description.trim(),
    status: input.status,
    priority: input.priority,
    position: input.position,
    assignee_name: input.assignee_name.trim(),
    start_date: input.start_date,
    due_date: safeDue,
    estimated_hours: input.estimated_hours,
    actual_hours: input.actual_hours,
    progress_pct: safeProgress,
    is_milestone: input.is_milestone,
    dependency_ids: input.dependency_ids.filter((depId) => depId !== input.id),
  };

  if (input.id) {
    const { data, error } = await supabase
      .from('project_tasks')
      .update(payload)
      .eq('id', input.id)
      .select(TASK_COLUMNS)
      .single();

    if (error) throw new Error(`Erro ao atualizar tarefa: ${error.message}`);
    return mapTask(data as TaskRow);
  }

  const { data, error } = await supabase
    .from('project_tasks')
    .insert({ ...payload, created_by: actor.id })
    .select(TASK_COLUMNS)
    .single();

  if (error) throw new Error(`Erro ao criar tarefa: ${error.message}`);
  const saved = mapTask(data as TaskRow);
  await recordAuditLog({
    entityType: 'project_task',
    entityId: saved.id,
    action: 'create',
    summary: `Tarefa criada: ${saved.title}`,
  });
  return saved;
}

export async function moveProjectTaskStatus(
  taskId: string,
  status: TaskStatus,
  position: number,
): Promise<ProjectTaskRecord> {
  const progressPatch = status === 'done' ? { progress_pct: 100 } : {};
  const { data, error } = await supabase
    .from('project_tasks')
    .update({ status, position, ...progressPatch })
    .eq('id', taskId)
    .select(TASK_COLUMNS)
    .single();

  if (error) throw new Error(`Erro ao mover tarefa no Kanban: ${error.message}`);
  return mapTask(data as TaskRow);
}

export async function deleteProjectTask(id: string, title: string): Promise<void> {
  const { error } = await supabase.from('project_tasks').delete().eq('id', id);
  if (error) throw new Error(`Erro ao excluir tarefa: ${error.message}`);
  await recordAuditLog({
    entityType: 'project_task',
    entityId: id,
    action: 'delete',
    summary: `Tarefa excluída: ${title}`,
  });
}

export async function saveProjectCost(input: UpsertCostInput): Promise<ProjectCostRecord> {
  const actor = await getCurrentActor();
  const cleanDesc = input.description.trim();
  if (!cleanDesc) throw new Error('Informe a descrição do custo.');

  const payload = {
    project_id: input.project_id,
    client_id: input.client_id,
    task_id: input.task_id ?? null,
    cost_type: input.cost_type,
    category: input.category,
    description: cleanDesc,
    quantity: input.quantity,
    unit_cost: input.unit_cost,
    incurred_date: input.incurred_date,
    is_billable: input.is_billable,
    notes: input.notes.trim(),
  };

  if (input.id) {
    const { data, error } = await supabase
      .from('project_costs')
      .update(payload)
      .eq('id', input.id)
      .select(COST_COLUMNS)
      .single();

    if (error) throw new Error(`Erro ao atualizar custo: ${error.message}`);
    return mapCost(data as CostRow);
  }

  const { data, error } = await supabase
    .from('project_costs')
    .insert({ ...payload, created_by: actor.id })
    .select(COST_COLUMNS)
    .single();

  if (error) throw new Error(`Erro ao registrar custo: ${error.message}`);
  const saved = mapCost(data as CostRow);
  await recordAuditLog({
    entityType: 'project_cost',
    entityId: saved.id,
    action: 'create',
    summary: `Custo registrado: ${saved.description} (R$ ${saved.total_cost.toFixed(2)})`,
  });
  return saved;
}

export async function deleteProjectCost(id: string, description: string): Promise<void> {
  const { error } = await supabase.from('project_costs').delete().eq('id', id);
  if (error) throw new Error(`Erro ao excluir custo: ${error.message}`);
  await recordAuditLog({
    entityType: 'project_cost',
    entityId: id,
    action: 'delete',
    summary: `Custo excluído: ${description}`,
  });
}

export async function createProjectFromProposal(
  proposal: ProposalRecord,
  managerName: string,
): Promise<{ project: ProjectRecord; tasks: ProjectTaskRecord[] }> {
  const startDate = todayIsoDate();
  const totalDays = Math.max(7, (proposal.delivery_weeks || 4) * 7);
  const dueDate = addDaysIso(startDate, totalDays);

  const project = await saveProject({
    code: generateDocumentCode(projectsConfig.defaults.codePrefix),
    client_id: proposal.client_id,
    proposal_id: proposal.id,
    service_line: proposal.service_line,
    name: proposal.title,
    description: `Projeto originado da proposta ${proposal.code}.`,
    status: 'active',
    start_date: startDate,
    due_date: dueDate,
    budget_revenue: proposal.final_setup_price,
    budget_cost: proposal.base_setup_cost,
    budget_hours: proposal.total_dev_hours,
    default_hourly_cost: proposal.hourly_rate || projectsConfig.defaults.hourlyCostRate,
    manager_name: managerName,
    notes: proposal.notes,
  });

  const actor = await getCurrentActor();
  const items = proposal.scope_items;
  if (items.length === 0) {
    return { project, tasks: [] };
  }

  const slotDays = Math.max(2, Math.floor(totalDays / items.length));
  const taskRows = items.map((item, idx) => {
    const taskStart = addDaysIso(startDate, idx * slotDays);
    const taskEnd = addDaysIso(taskStart, Math.max(2, slotDays - 1));
    return {
      project_id: project.id,
      client_id: project.client_id,
      phase: item.phase || projectsConfig.defaults.defaultPhase,
      title: item.name,
      description: item.description,
      status: 'todo',
      priority: 'medium',
      position: idx,
      assignee_name: managerName,
      start_date: taskStart,
      due_date: taskEnd > dueDate ? dueDate : taskEnd,
      estimated_hours: item.hours,
      actual_hours: 0,
      progress_pct: 0,
      is_milestone: false,
      dependency_ids: [],
      created_by: actor.id,
    };
  });

  const { data, error } = await supabase
    .from('project_tasks')
    .insert(taskRows)
    .select(TASK_COLUMNS);

  if (error) throw new Error(`Projeto criado, mas falhou ao gerar tarefas: ${error.message}`);
  return { project, tasks: (data ?? []).map((row) => mapTask(row as TaskRow)) };
}
