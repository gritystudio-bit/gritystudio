import { supabase } from '../lib/supabase';
import type {
  InvitationStatus,
  UserAccountStatus,
  UserInvitationRecord,
  UserProfileRecord,
  UserRole,
} from '../types/domain';

const PROFILE_COLUMNS = 'id, email, full_name, role, status, created_at, updated_at';
const ACCESS_COLUMNS = 'user_id, client_id';
const INVITATION_COLUMNS =
  'id, email, full_name, role, allowed_client_ids, status, invited_by_email, accepted_at, created_at';

function toRole(value: string): UserRole {
  return value === 'admin' ? 'admin' : 'member';
}

function toUserStatus(value: string): UserAccountStatus {
  return value === 'disabled' ? 'disabled' : 'active';
}

function toInvitationStatus(value: string): InvitationStatus {
  if (value === 'accepted' || value === 'revoked') return value;
  return 'pending';
}

export async function fetchCurrentUserProfile(userId: string): Promise<UserProfileRecord | null> {
  const { data: profile, error } = await supabase
    .from('user_profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', userId)
    .maybeSingle();

  if (error) throw new Error(`Erro ao carregar perfil do usuário: ${error.message}`);
  if (!profile) return null;

  const { data: accessRows, error: accessErr } = await supabase
    .from('user_client_access')
    .select(ACCESS_COLUMNS)
    .eq('user_id', userId);

  if (accessErr) throw new Error(`Erro ao carregar permissões de clientes: ${accessErr.message}`);

  return {
    id: profile.id,
    email: profile.email,
    full_name: profile.full_name,
    role: toRole(profile.role),
    status: toUserStatus(profile.status),
    created_at: profile.created_at,
    updated_at: profile.updated_at,
    allowed_client_ids: (accessRows ?? []).map((row) => row.client_id),
  };
}

export async function fetchTeamMembers(): Promise<UserProfileRecord[]> {
  const [{ data: profiles, error: profErr }, { data: accessRows, error: accErr }] =
    await Promise.all([
      supabase.from('user_profiles').select(PROFILE_COLUMNS).order('created_at', { ascending: true }),
      supabase.from('user_client_access').select(ACCESS_COLUMNS),
    ]);

  if (profErr) throw new Error(`Erro ao listar equipe: ${profErr.message}`);
  if (accErr) throw new Error(`Erro ao listar acessos por cliente: ${accErr.message}`);

  const accessByUser = new Map<string, string[]>();
  for (const row of accessRows ?? []) {
    const list = accessByUser.get(row.user_id) ?? [];
    list.push(row.client_id);
    accessByUser.set(row.user_id, list);
  }

  return (profiles ?? []).map((p) => ({
    id: p.id,
    email: p.email,
    full_name: p.full_name,
    role: toRole(p.role),
    status: toUserStatus(p.status),
    created_at: p.created_at,
    updated_at: p.updated_at,
    allowed_client_ids: accessByUser.get(p.id) ?? [],
  }));
}

export async function fetchInvitations(): Promise<UserInvitationRecord[]> {
  const { data, error } = await supabase
    .from('user_invitations')
    .select(INVITATION_COLUMNS)
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Erro ao listar convites: ${error.message}`);

  return (data ?? []).map((row) => ({
    id: row.id,
    email: row.email,
    full_name: row.full_name,
    role: toRole(row.role),
    allowed_client_ids: row.allowed_client_ids ?? [],
    status: toInvitationStatus(row.status),
    invited_by_email: row.invited_by_email,
    accepted_at: row.accepted_at,
    created_at: row.created_at,
  }));
}

export interface SendInviteInput {
  email: string;
  fullName: string;
  role: UserRole;
  clientIds: string[];
  resend?: boolean;
}

export interface SendInviteResult {
  mode: 'invited' | 'updated_existing' | 'invitation_saved_without_email';
  message: string;
  warning?: string;
}

export async function sendMemberInvite(input: SendInviteInput): Promise<SendInviteResult> {
  const { data, error } = await supabase.functions.invoke<
    SendInviteResult & { error?: string }
  >('invite-member', {
    body: {
      email: input.email.trim().toLowerCase(),
      fullName: input.fullName.trim(),
      role: input.role,
      clientIds: input.role === 'admin' ? [] : input.clientIds,
      redirectTo: `${window.location.origin}/?invite=1`,
      resend: Boolean(input.resend),
    },
  });

  if (error) {
    let detailedMessage = error.message || 'Falha ao enviar convite pela Edge Function.';
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === 'function') {
      try {
        const body = (await ctx.json()) as { error?: string; message?: string };
        if (body.error) detailedMessage = body.error;
        else if (body.message) detailedMessage = body.message;
      } catch {
        // mantém mensagem original
      }
    }
    throw new Error(detailedMessage);
  }

  if (!data || data.error) {
    throw new Error(data?.error ?? 'Resposta inválida ao enviar convite.');
  }

  return data;
}

export async function updateMemberPermissions(params: {
  userId: string;
  email: string;
  fullName: string;
  role: UserRole;
  status: UserAccountStatus;
  clientIds: string[];
}): Promise<void> {
  const { data: actorData } = await supabase.auth.getUser();
  const actorId = actorData.user?.id ?? null;
  const actorEmail = actorData.user?.email ?? '';

  const { error: profErr } = await supabase
    .from('user_profiles')
    .update({
      full_name: params.fullName.trim(),
      role: params.role,
      status: params.status,
    })
    .eq('id', params.userId);

  if (profErr) throw new Error(`Erro ao atualizar usuário: ${profErr.message}`);

  const { error: delErr } = await supabase
    .from('user_client_access')
    .delete()
    .eq('user_id', params.userId);

  if (delErr) throw new Error(`Erro ao atualizar permissões de clientes: ${delErr.message}`);

  if (params.role === 'member' && params.clientIds.length > 0) {
    const rows = params.clientIds.map((clientId) => ({
      user_id: params.userId,
      client_id: clientId,
      granted_by: actorId,
    }));
    const { error: insErr } = await supabase.from('user_client_access').insert(rows);
    if (insErr) throw new Error(`Erro ao liberar clientes ao usuário: ${insErr.message}`);
  }

  if (actorId) {
    await supabase.from('audit_logs').insert({
      entity_type: 'user_profile',
      entity_id: params.userId,
      action: 'update',
      summary: `Permissões atualizadas para ${params.email} (${params.role === 'admin' ? 'Admin' : `${params.clientIds.length} cliente(s)`}, ${params.status})`,
      actor_id: actorId,
      actor_email: actorEmail,
    });
  }
}

export async function revokeInvitation(invitationId: string, email: string): Promise<void> {
  const { data: actorData } = await supabase.auth.getUser();
  const actorId = actorData.user?.id ?? null;
  const actorEmail = actorData.user?.email ?? '';

  const { error } = await supabase
    .from('user_invitations')
    .update({ status: 'revoked' })
    .eq('id', invitationId);

  if (error) throw new Error(`Erro ao revogar convite: ${error.message}`);

  if (actorId) {
    await supabase.from('audit_logs').insert({
      entity_type: 'user_invitation',
      entity_id: invitationId,
      action: 'status_change',
      summary: `Convite revogado para ${email}`,
      actor_id: actorId,
      actor_email: actorEmail,
    });
  }
}
