import { supabase } from '../lib/supabase';
import type { Json } from '../types/database';
import type { AuditLogRecord } from '../types/domain';

const AUDIT_COLUMNS = 'id, entity_type, entity_id, action, summary, actor_email, created_at';

export async function getCurrentActor(): Promise<{ id: string | null; email: string }> {
  const { data } = await supabase.auth.getUser();
  return {
    id: data.user?.id ?? null,
    email: data.user?.email ?? '',
  };
}

export async function recordAuditLog(params: {
  entityType: AuditLogRecord['entity_type'];
  entityId: string;
  action: AuditLogRecord['action'];
  summary: string;
  metadata?: Json;
}): Promise<void> {
  const actor = await getCurrentActor();
  if (!actor.id) return;

  await supabase.from('audit_logs').insert({
    entity_type: params.entityType,
    entity_id: params.entityId,
    action: params.action,
    summary: params.summary,
    metadata: params.metadata ?? {},
    actor_id: actor.id,
    actor_email: actor.email,
  });
}

export async function fetchRecentAuditLogs(limit = 25): Promise<AuditLogRecord[]> {
  const { data, error } = await supabase
    .from('audit_logs')
    .select(AUDIT_COLUMNS)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Erro ao carregar trilha de auditoria: ${error.message}`);
  return (data ?? []) as AuditLogRecord[];
}
