import { supabase } from '../lib/supabase';
import type { Database, Json } from '../types/database';
import type {
  AuditLogRecord,
  ClientRecord,
  ClientStatus,
  CompanySettings,
  ContractRecord,
  ContractStatus,
  IpModelId,
  PaymentMilestone,
  ProposalRecord,
  ProposalStatus,
  RenderedClause,
  ScopeItem,
  SegmentRecord,
  ServiceLine,
} from '../types/domain';
import { buildScopeItemsFromCodes } from '../domain/pricing';

const COMPANY_COLUMNS =
  'id, slug, trade_name, legal_name, document, address, legal_representative, contact_email, default_foro, tagline, updated_at';

const CLIENT_COLUMNS =
  'id, name, legal_name, document, address, legal_representative, representative_cpf, contact_email, contact_phone, segment, notes, status, created_at, updated_at';

const PROPOSAL_COLUMNS =
  'id, code, client_id, service_line, title, segment, status, delivery_weeks, validity_days, selected_module_codes, scope_items, extra_dev_hours, hourly_rate, complexity_factor, ip_model, setup_discount_pct, installments, infra_cost, support_hours, users_count, fidelity_months, tax_rate, profit_margin, payment_milestones, total_dev_hours, base_setup_cost, final_setup_price, base_monthly_cost, monthly_price, ltv_total, net_profit, real_net_margin, notes, created_at, updated_at';

const CONTRACT_COLUMNS =
  'id, code, proposal_id, client_id, status, contract_date, due_day, foro, warranty_days, hourly_extra_rate, scope_summary, exclusions_text, rendered_clauses, custom_notes, created_at, updated_at';

const AUDIT_COLUMNS = 'id, entity_type, entity_id, action, summary, actor_email, created_at';
const SEGMENT_COLUMNS = 'id, name, description, is_active, sort_order, created_at, updated_at';

type ProposalRow = Database['public']['Tables']['proposals']['Row'];
type ContractRow = Database['public']['Tables']['contracts']['Row'];
type ClientRow = Database['public']['Tables']['clients']['Row'];

function parseMilestones(raw: Json): PaymentMilestone[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is { label: string; percent: number } => {
      if (typeof item !== 'object' || item === null || Array.isArray(item)) return false;
      return typeof item.label === 'string' && typeof item.percent === 'number';
    })
    .map((item) => ({ label: item.label, percent: item.percent }));
}

function parseClauses(raw: Json): RenderedClause[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, Json | undefined> => {
      return typeof item === 'object' && item !== null && !Array.isArray(item);
    })
    .map((item) => ({
      key: typeof item.key === 'string' ? item.key : 'clause',
      number: typeof item.number === 'string' ? item.number : '',
      title: typeof item.title === 'string' ? item.title : '',
      includeModulesTable: Boolean(item.includeModulesTable),
      paragraphs: Array.isArray(item.paragraphs)
        ? item.paragraphs.filter((p): p is string => typeof p === 'string')
        : [],
    }));
}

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

function parseScopeItems(raw: Json, fallbackCodes: string[]): ScopeItem[] {
  if (Array.isArray(raw) && raw.length > 0) {
    return raw
      .filter((item): item is Record<string, Json | undefined> => {
        return typeof item === 'object' && item !== null && !Array.isArray(item);
      })
      .map((item, idx) => {
        const rawMode = typeof item.pricingMode === 'string' ? item.pricingMode : 'hourly_cost';
        const pricingMode =
          rawMode === 'hourly_table' || rawMode === 'fixed_table' || rawMode === 'monthly_table'
            ? rawMode
            : 'hourly_cost';

        return {
          id: typeof item.id === 'string' ? item.id : `item-${idx}`,
          code: typeof item.code === 'string' ? item.code : `E${idx + 1}`,
          name: typeof item.name === 'string' ? item.name : 'Etapa',
          phase: typeof item.phase === 'string' ? item.phase : 'Fase 1',
          category: typeof item.category === 'string' ? item.category : 'Geral',
          hours: typeof item.hours === 'number' ? item.hours : Number(item.hours) || 0,
          defaultHours:
            typeof item.defaultHours === 'number'
              ? item.defaultHours
              : Number(item.hours) || 0,
          description: typeof item.description === 'string' ? item.description : '',
          source: item.source === 'custom' ? 'custom' : 'catalog',
          pricingMode,
          unitPrice:
            typeof item.unitPrice === 'number' ? item.unitPrice : undefined,
          selectedTierLabel:
            typeof item.selectedTierLabel === 'string' ? item.selectedTierLabel : undefined,
          referenceRange:
            typeof item.referenceRange === 'string' ? item.referenceRange : undefined,
        };
      });
  }
  return buildScopeItemsFromCodes(fallbackCodes);
}

function mapProposal(row: ProposalRow): ProposalRecord {
  const validStatuses: ProposalStatus[] = ['draft', 'sent', 'approved', 'rejected', 'archived'];
  const status: ProposalStatus = validStatuses.includes(row.status as ProposalStatus)
    ? (row.status as ProposalStatus)
    : 'draft';
  const ipModel: IpModelId =
    row.ip_model === 'exclusive_transfer' ? 'exclusive_transfer' : 'saas_license';
  const serviceLine: ServiceLine =
    row.service_line === 'consultoria' ? 'consultoria' : 'dev_saas';
  const codes = row.selected_module_codes ?? [];

  return {
    id: row.id,
    code: row.code,
    client_id: row.client_id,
    service_line: serviceLine,
    title: row.title,
    segment: row.segment,
    status,
    delivery_weeks: Number(row.delivery_weeks),
    validity_days: Number(row.validity_days),
    selected_module_codes: codes,
    scope_items: parseScopeItems(row.scope_items, codes),
    extra_dev_hours: Number(row.extra_dev_hours),
    hourly_rate: Number(row.hourly_rate),
    complexity_factor: Number(row.complexity_factor),
    ip_model: ipModel,
    setup_discount_pct: Number(row.setup_discount_pct),
    installments: Number(row.installments),
    infra_cost: Number(row.infra_cost),
    support_hours: Number(row.support_hours),
    users_count: Number(row.users_count),
    fidelity_months: Number(row.fidelity_months),
    tax_rate: Number(row.tax_rate),
    profit_margin: Number(row.profit_margin),
    payment_milestones: parseMilestones(row.payment_milestones),
    total_dev_hours: Number(row.total_dev_hours),
    base_setup_cost: Number(row.base_setup_cost),
    final_setup_price: Number(row.final_setup_price),
    base_monthly_cost: Number(row.base_monthly_cost),
    monthly_price: Number(row.monthly_price),
    ltv_total: Number(row.ltv_total),
    net_profit: Number(row.net_profit),
    real_net_margin: Number(row.real_net_margin),
    notes: row.notes,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function mapContract(row: ContractRow): ContractRecord {
  const validStatuses: ContractStatus[] = ['draft', 'review', 'signed', 'cancelled'];
  const status: ContractStatus = validStatuses.includes(row.status as ContractStatus)
    ? (row.status as ContractStatus)
    : 'draft';

  return {
    id: row.id,
    code: row.code,
    proposal_id: row.proposal_id,
    client_id: row.client_id,
    status,
    contract_date: row.contract_date,
    due_day: Number(row.due_day),
    foro: row.foro,
    warranty_days: Number(row.warranty_days),
    hourly_extra_rate: Number(row.hourly_extra_rate),
    scope_summary: row.scope_summary,
    exclusions_text: row.exclusions_text,
    rendered_clauses: parseClauses(row.rendered_clauses),
    custom_notes: row.custom_notes,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

async function getCurrentActor(): Promise<{ id: string | null; email: string }> {
  const { data } = await supabase.auth.getUser();
  return {
    id: data.user?.id ?? null,
    email: data.user?.email ?? '',
  };
}

async function recordAuditLog(params: {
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

export async function fetchProposals(): Promise<ProposalRecord[]> {
  const { data, error } = await supabase
    .from('proposals')
    .select(PROPOSAL_COLUMNS)
    .order('updated_at', { ascending: false });

  if (error) throw new Error(`Erro ao carregar propostas: ${error.message}`);
  return (data ?? []).map((row) => mapProposal(row as ProposalRow));
}

export type SaveProposalInput = Omit<ProposalRecord, 'id' | 'created_at' | 'updated_at'> & {
  id?: string;
};

export async function saveProposal(input: SaveProposalInput): Promise<ProposalRecord> {
  const actor = await getCurrentActor();
  const basePayload = {
    code: input.code.trim(),
    client_id: input.client_id,
    service_line: input.service_line,
    title: input.title.trim() || 'Plataforma SaaS Sob Medida',
    segment: input.segment,
    status: input.status,
    delivery_weeks: input.delivery_weeks,
    validity_days: input.validity_days,
    selected_module_codes: input.selected_module_codes,
    scope_items: input.scope_items as unknown as Json,
    extra_dev_hours: input.extra_dev_hours,
    hourly_rate: input.hourly_rate,
    complexity_factor: input.complexity_factor,
    ip_model: input.ip_model,
    setup_discount_pct: input.setup_discount_pct,
    installments: input.installments,
    infra_cost: input.infra_cost,
    support_hours: input.support_hours,
    users_count: input.users_count,
    fidelity_months: input.fidelity_months,
    tax_rate: input.tax_rate,
    profit_margin: input.profit_margin,
    payment_milestones: input.payment_milestones as unknown as Json,
    total_dev_hours: input.total_dev_hours,
    base_setup_cost: input.base_setup_cost,
    final_setup_price: input.final_setup_price,
    base_monthly_cost: input.base_monthly_cost,
    monthly_price: input.monthly_price,
    ltv_total: input.ltv_total,
    net_profit: input.net_profit,
    real_net_margin: input.real_net_margin,
    notes: input.notes.trim(),
    updated_by: actor.id,
  };

  if (input.id) {
    const { data, error } = await supabase
      .from('proposals')
      .update(basePayload)
      .eq('id', input.id)
      .select(PROPOSAL_COLUMNS)
      .single();

    if (error) throw new Error(`Erro ao atualizar proposta: ${error.message}`);
    const mapped = mapProposal(data as ProposalRow);
    await recordAuditLog({
      entityType: 'proposal',
      entityId: mapped.id,
      action: 'update',
      summary: `Proposta ${mapped.code} atualizada (Setup R$ ${mapped.final_setup_price.toFixed(2)}, MRR R$ ${mapped.monthly_price.toFixed(2)})`,
    });
    return mapped;
  }

  const { data, error } = await supabase
    .from('proposals')
    .insert({
      ...basePayload,
      created_by: actor.id,
    })
    .select(PROPOSAL_COLUMNS)
    .single();

  if (error) throw new Error(`Erro ao salvar nova proposta: ${error.message}`);
  const mapped = mapProposal(data as ProposalRow);
  await recordAuditLog({
    entityType: 'proposal',
    entityId: mapped.id,
    action: 'create',
    summary: `Nova proposta ${mapped.code} criada (${mapped.title})`,
  });
  return mapped;
}

export async function fetchContracts(): Promise<ContractRecord[]> {
  const { data, error } = await supabase
    .from('contracts')
    .select(CONTRACT_COLUMNS)
    .order('updated_at', { ascending: false });

  if (error) throw new Error(`Erro ao carregar contratos: ${error.message}`);
  return (data ?? []).map((row) => mapContract(row as ContractRow));
}

export type SaveContractInput = Omit<ContractRecord, 'id' | 'created_at' | 'updated_at'> & {
  id?: string;
};

export async function saveContract(input: SaveContractInput): Promise<ContractRecord> {
  const actor = await getCurrentActor();
  const payload = {
    code: input.code.trim(),
    proposal_id: input.proposal_id,
    client_id: input.client_id,
    status: input.status,
    contract_date: input.contract_date,
    due_day: input.due_day,
    foro: input.foro.trim(),
    warranty_days: input.warranty_days,
    hourly_extra_rate: input.hourly_extra_rate,
    scope_summary: input.scope_summary.trim(),
    exclusions_text: input.exclusions_text.trim(),
    rendered_clauses: input.rendered_clauses as unknown as Json,
    custom_notes: input.custom_notes.trim(),
    updated_by: actor.id,
  };

  if (input.id) {
    const { data, error } = await supabase
      .from('contracts')
      .update(payload)
      .eq('id', input.id)
      .select(CONTRACT_COLUMNS)
      .single();

    if (error) throw new Error(`Erro ao atualizar contrato: ${error.message}`);
    const mapped = mapContract(data as ContractRow);
    await recordAuditLog({
      entityType: 'contract',
      entityId: mapped.id,
      action: 'update',
      summary: `Contrato ${mapped.code} atualizado (status: ${mapped.status})`,
    });
    return mapped;
  }

  const { data, error } = await supabase
    .from('contracts')
    .insert({
      ...payload,
      created_by: actor.id,
    })
    .select(CONTRACT_COLUMNS)
    .single();

  if (error) throw new Error(`Erro ao salvar contrato: ${error.message}`);
  const mapped = mapContract(data as ContractRow);
  await recordAuditLog({
    entityType: 'contract',
    entityId: mapped.id,
    action: 'create',
    summary: `Contrato ${mapped.code} gerado a partir da proposta`,
  });
  return mapped;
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
      .update({
        name: cleanName,
        description: cleanDesc,
      })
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

export async function deleteProposal(id: string, code: string): Promise<void> {
  const { error } = await supabase.from('proposals').delete().eq('id', id);
  if (error) {
    if (error.code === '23503') {
      throw new Error(
        `A proposta ${code} possui contrato vinculado. Exclua o contrato primeiro ou arquive a proposta.`,
      );
    }
    throw new Error(`Erro ao excluir proposta: ${error.message}`);
  }
  await recordAuditLog({
    entityType: 'proposal',
    entityId: id,
    action: 'delete',
    summary: `Proposta excluída: ${code}`,
  });
}

export async function deleteContract(id: string, code: string): Promise<void> {
  const { error } = await supabase.from('contracts').delete().eq('id', id);
  if (error) throw new Error(`Erro ao excluir contrato: ${error.message}`);
  await recordAuditLog({
    entityType: 'contract',
    entityId: id,
    action: 'delete',
    summary: `Contrato excluído: ${code}`,
  });
}
