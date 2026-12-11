import { supabase } from '../lib/supabase';
import type { Database } from '../types/database';
import type {
  ClientRecord,
  ClientStatus,
  CompanySettings,
  SegmentRecord,
} from '../types/domain';
import { getCurrentActor, recordAuditLog } from './auditService';

const COMPANY_COLUMNS =
  'id, slug, trade_name, legal_name, document, address, legal_representative, contact_email, default_foro, tagline, updated_at';

const CLIENT_COLUMNS =
  'id, name, legal_name, document, address, legal_representative, representative_cpf, contact_email, contact_phone, segment, notes, status, created_at, updated_at';

const SEGMENT_COLUMNS = 'id, name, description, is_active, sort_order, created_at, updated_at';

type ClientRow = Database['public']['Tables']['clients']['Row'];

function mapClient(row: ClientRow): ClientRecord {
  return {
    id: row.id,
    name: row.name,
    legal_name: row.legal_name,
    document: row.document,
    address: row.address,
    legal_representative: row.legal_representative,
    representative_cpf: row.representative_cpf,
    contact_email: row.contact_email,
    contact_phone: row.contact_phone,
    segment: row.segment,
    notes: row.notes,
    status: row.status === 'archived' ? 'archived' : 'active',
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function fetchCompanySettings(): Promise<CompanySettings | null> {
  const { data, error } = await supabase
    .from('company_settings')
    .select(COMPANY_COLUMNS)
    .eq('slug', 'grity-studio')
    .maybeSingle();

  if (error) throw new Error(`Erro ao carregar dados da empresa: ${error.message}`);
  return data;
}

export async function updateCompanySettings(
  id: string,
  payload: Omit<CompanySettings, 'id' | 'slug' | 'updated_at'>,
): Promise<CompanySettings> {
  const actor = await getCurrentActor();
  const { data, error } = await supabase
    .from('company_settings')
    .update({
      trade_name: payload.trade_name.trim(),
      legal_name: payload.legal_name.trim(),
      document: payload.document.trim(),
      address: payload.address.trim(),
      legal_representative: payload.legal_representative.trim(),
      contact_email: payload.contact_email.trim(),
      default_foro: payload.default_foro.trim(),
      tagline: payload.tagline.trim(),
      updated_by: actor.id,
    })
    .eq('id', id)
    .select(COMPANY_COLUMNS)
    .single();

  if (error) throw new Error(`Erro ao atualizar dados da empresa: ${error.message}`);

  await recordAuditLog({
    entityType: 'company_settings',
    entityId: data.id,
    action: 'update',
    summary: `Configurações institucionais atualizadas (${data.trade_name})`,
  });

  return data;
}

export async function fetchClients(): Promise<ClientRecord[]> {
  const { data, error } = await supabase
    .from('clients')
    .select(CLIENT_COLUMNS)
    .order('updated_at', { ascending: false });

  if (error) throw new Error(`Erro ao carregar clientes: ${error.message}`);
  return (data ?? []).map((row) => mapClient(row as ClientRow));
}

export interface UpsertClientInput {
  id?: string;
  name: string;
  legal_name: string;
  document: string;
  address: string;
  legal_representative: string;
  representative_cpf: string;
  contact_email: string;
  contact_phone: string;
  segment: string;
  notes: string;
  status: ClientStatus;
}

export async function saveClient(input: UpsertClientInput): Promise<ClientRecord> {
  const actor = await getCurrentActor();
  const cleanName = input.name.trim();
  const cleanLegal = input.legal_name.trim() || cleanName;
  if (!cleanName) throw new Error('Informe o nome fantasia ou identificação do cliente.');

  if (input.id) {
    const { data, error } = await supabase
      .from('clients')
      .update({
        name: cleanName,
        legal_name: cleanLegal,
        document: input.document.trim(),
        address: input.address.trim(),
        legal_representative: input.legal_representative.trim(),
        representative_cpf: input.representative_cpf.trim(),
        contact_email: input.contact_email.trim(),
        contact_phone: input.contact_phone.trim(),
        segment: input.segment,
        notes: input.notes.trim(),
        status: input.status,
        updated_by: actor.id,
      })
      .eq('id', input.id)
      .select(CLIENT_COLUMNS)
      .single();

    if (error) throw new Error(`Erro ao atualizar cliente: ${error.message}`);
    const mapped = mapClient(data as ClientRow);
    await recordAuditLog({
      entityType: 'client',
      entityId: mapped.id,
      action: 'update',
      summary: `Cliente atualizado: ${mapped.name}`,
    });
    return mapped;
  }

  const { data, error } = await supabase
    .from('clients')
    .insert({
      name: cleanName,
      legal_name: cleanLegal,
      document: input.document.trim(),
      address: input.address.trim(),
      legal_representative: input.legal_representative.trim(),
      representative_cpf: input.representative_cpf.trim(),
      contact_email: input.contact_email.trim(),
      contact_phone: input.contact_phone.trim(),
      segment: input.segment,
      notes: input.notes.trim(),
      status: input.status,
      created_by: actor.id,
      updated_by: actor.id,
    })
    .select(CLIENT_COLUMNS)
    .single();

  if (error) throw new Error(`Erro ao cadastrar cliente: ${error.message}`);
  const mapped = mapClient(data as ClientRow);
  await recordAuditLog({
    entityType: 'client',
    entityId: mapped.id,
    action: 'create',
    summary: `Novo cliente cadastrado: ${mapped.name}`,
  });
  return mapped;
}

export async function deleteClient(id: string, name: string): Promise<void> {
  const { error } = await supabase.from('clients').delete().eq('id', id);
  if (error) {
    if (error.code === '23503') {
      throw new Error(
        `Não é possível excluir "${name}" porque existem propostas ou contratos vinculados. Altere o status para Arquivado.`,
      );
    }
    throw new Error(`Erro ao excluir cliente: ${error.message}`);
  }
  await recordAuditLog({
    entityType: 'client',
    entityId: id,
    action: 'delete',
    summary: `Cliente excluído: ${name}`,
  });
}

export async function fetchSegments(): Promise<SegmentRecord[]> {
  const { data, error } = await supabase
    .from('segments')
    .select(SEGMENT_COLUMNS)
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true });

  if (error) throw new Error(`Erro ao carregar segmentos: ${error.message}`);
  return (data ?? []) as SegmentRecord[];
}

export async function saveSegment(input: {
  id?: string;
  name: string;
  description: string;
}): Promise<SegmentRecord> {
  const actor = await getCurrentActor();
  const cleanName = input.name.trim();
  const cleanDesc = input.description.trim();
  if (!cleanName) throw new Error('Informe o nome do segmento.');

  if (input.id) {
    const { data, error } = await supabase
      .from('segments')
      .update({ name: cleanName, description: cleanDesc })
      .eq('id', input.id)
      .select(SEGMENT_COLUMNS)
      .single();

    if (error) throw new Error(`Erro ao atualizar segmento: ${error.message}`);
    const saved = data as SegmentRecord;
    await recordAuditLog({
      entityType: 'segment',
      entityId: saved.id,
      action: 'update',
      summary: `Segmento atualizado: ${saved.name}`,
    });
    return saved;
  }

  const { data, error } = await supabase
    .from('segments')
    .insert({
      name: cleanName,
      description: cleanDesc,
      sort_order: 200,
      created_by: actor.id,
    })
    .select(SEGMENT_COLUMNS)
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error(`O segmento "${cleanName}" já existe.`);
    }
    throw new Error(`Erro ao cadastrar segmento: ${error.message}`);
  }

  const saved = data as SegmentRecord;
  await recordAuditLog({
    entityType: 'segment',
    entityId: saved.id,
    action: 'create',
    summary: `Novo segmento cadastrado: ${saved.name}`,
  });
  return saved;
}

export async function deleteSegment(id: string, name: string): Promise<void> {
  const { error } = await supabase.from('segments').delete().eq('id', id);
  if (error) throw new Error(`Erro ao excluir segmento: ${error.message}`);
  await recordAuditLog({
    entityType: 'segment',
    entityId: id,
    action: 'delete',
    summary: `Segmento excluído: ${name}`,
  });
}
