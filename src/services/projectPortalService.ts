import { supabase } from '../lib/supabase';
import type {
  ProjectRecord,
  ProjectStatus,
  ProjectTaskRecord,
  ServiceLine,
  SharedPortalProject,
  SharedProjectPortalPayload,
  TaskPriority,
  TaskStatus,
} from '../types/domain';
import { recordAuditLog } from './auditService';

const SHARE_SELECT =
  'id, code, client_id, proposal_id, contract_id, service_line, name, description, status, start_date, due_date, budget_revenue, budget_cost, budget_hours, default_hourly_cost, manager_name, notes, share_token, share_enabled, share_updated_at, created_at, updated_at';

export function generateSecureShareToken(): string {
  const bytes = new Uint8Array(24);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function buildClientPortalUrl(token: string): string {
  return `${window.location.origin}/portal/${token}`;
}

export async function updateProjectShareLink(params: {
  projectId: string;
  projectCode: string;
  enabled: boolean;
  regenerateToken?: boolean;
  currentToken?: string | null;
}): Promise<ProjectRecord> {
  const nextToken =
    params.regenerateToken || (params.enabled && !params.currentToken)
      ? generateSecureShareToken()
      : params.currentToken ?? null;

  const { data, error } = await supabase
    .from('projects')
    .update({
      share_enabled: params.enabled,
      share_token: nextToken,
      share_updated_at: new Date().toISOString(),
    })
    .eq('id', params.projectId)
    .select(SHARE_SELECT)
    .single();

  if (error) {
    throw new Error(`Erro ao atualizar link de acompanhamento: ${error.message}`);
  }

  await recordAuditLog({
    entityType: 'project',
    entityId: params.projectId,
    action: 'update',
    summary: params.enabled
      ? params.regenerateToken
        ? `Link do portal do cliente regenerado (${params.projectCode})`
        : `Link do portal do cliente ativado (${params.projectCode})`
      : `Link do portal do cliente desativado (${params.projectCode})`,
  });

  const validStatuses: ProjectStatus[] = ['planning', 'active', 'paused', 'completed', 'cancelled'];
  const status: ProjectStatus = validStatuses.includes(data.status as ProjectStatus)
    ? (data.status as ProjectStatus)
    : 'planning';
  const serviceLine: ServiceLine =
    data.service_line === 'consultoria' ? 'consultoria' : 'dev_saas';

  return {
    id: data.id,
    code: data.code,
    client_id: data.client_id,
    proposal_id: data.proposal_id,
    contract_id: data.contract_id,
    service_line: serviceLine,
    name: data.name,
    description: data.description,
    status,
    start_date: data.start_date,
    due_date: data.due_date,
    budget_revenue: Number(data.budget_revenue),
    budget_cost: Number(data.budget_cost),
    budget_hours: Number(data.budget_hours),
    default_hourly_cost: Number(data.default_hourly_cost),
    manager_name: data.manager_name,
    notes: data.notes,
    share_token: data.share_token,
    share_enabled: Boolean(data.share_enabled),
    share_updated_at: data.share_updated_at,
    created_at: data.created_at,
    updated_at: data.updated_at,
  };
}

export async function fetchSharedProjectPortal(
  token: string,
): Promise<SharedProjectPortalPayload | null> {
  const clean = token.trim();
  if (clean.length < 16) return null;

  const { data, error } = await supabase.rpc('get_shared_project_portal', {
    p_token: clean,
  });

  if (error) {
    throw new Error(`Não foi possível carregar o acompanhamento do projeto: ${error.message}`);
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return null;
  }

  const raw = data as {
    project?: Record<string, unknown>;
    tasks?: Array<Record<string, unknown>>;
  };

  if (!raw.project || typeof raw.project.id !== 'string') {
    return null;
  }

  const validProjStatuses: ProjectStatus[] = [
    'planning',
    'active',
    'paused',
    'completed',
    'cancelled',
  ];
  const validTaskStatuses: TaskStatus[] = [
    'backlog',
    'todo',
    'in_progress',
    'review',
    'done',
    'blocked',
  ];
  const validPriorities: TaskPriority[] = ['low', 'medium', 'high', 'urgent'];

  const project: SharedPortalProject = {
    id: String(raw.project.id),
    code: String(raw.project.code ?? ''),
    name: String(raw.project.name ?? ''),
    description: String(raw.project.description ?? ''),
    service_line: raw.project.service_line === 'consultoria' ? 'consultoria' : 'dev_saas',
    status: validProjStatuses.includes(raw.project.status as ProjectStatus)
      ? (raw.project.status as ProjectStatus)
      : 'active',
    start_date: String(raw.project.start_date ?? ''),
    due_date: String(raw.project.due_date ?? ''),
    budget_hours: Number(raw.project.budget_hours ?? 0),
    manager_name: String(raw.project.manager_name ?? ''),
    client_name: String(raw.project.client_name ?? ''),
    share_updated_at:
      typeof raw.project.share_updated_at === 'string' ? raw.project.share_updated_at : null,
  };

  const tasks: ProjectTaskRecord[] = Array.isArray(raw.tasks)
    ? raw.tasks.map((t, idx) => ({
        id: String(t.id ?? `task-${idx}`),
        project_id: project.id,
        client_id: '',
        phase: String(t.phase ?? ''),
        title: String(t.title ?? ''),
        description: String(t.description ?? ''),
        status: validTaskStatuses.includes(t.status as TaskStatus)
          ? (t.status as TaskStatus)
          : 'todo',
        priority: validPriorities.includes(t.priority as TaskPriority)
          ? (t.priority as TaskPriority)
          : 'medium',
        position: Number(t.position ?? idx),
        assignee_name: String(t.assignee_name ?? ''),
        start_date: String(t.start_date ?? project.start_date),
        due_date: String(t.due_date ?? project.due_date),
        estimated_hours: Number(t.estimated_hours ?? 0),
        actual_hours: Number(t.actual_hours ?? 0),
        progress_pct: Number(t.progress_pct ?? 0),
        is_milestone: Boolean(t.is_milestone),
        dependency_ids: Array.isArray(t.dependency_ids)
          ? t.dependency_ids.filter((id): id is string => typeof id === 'string')
          : [],
        created_at: '',
        updated_at: '',
      }))
    : [];

  return { project, tasks };
}
