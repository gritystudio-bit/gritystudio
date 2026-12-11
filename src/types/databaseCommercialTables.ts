export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type TableShape<
  Row extends Record<string, unknown>,
  OptionalOnInsert extends keyof Row,
> = {
  Row: Row;
  Insert: Omit<Row, OptionalOnInsert> & Partial<Pick<Row, OptionalOnInsert>>;
  Update: Partial<Row>;
  Relationships: [];
};

export type CommercialTables = {
  audit_logs: TableShape<
    {
      id: string;
      entity_type: string;
      entity_id: string;
      action: string;
      summary: string;
      metadata: Json;
      actor_id: string | null;
      actor_email: string;
      created_at: string;
    },
    'id' | 'metadata' | 'actor_id' | 'actor_email' | 'created_at'
  >;
  clients: TableShape<
    {
      id: string;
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
      status: string;
      created_by: string | null;
      updated_by: string | null;
      created_at: string;
      updated_at: string;
    },
    | 'id'
    | 'document'
    | 'address'
    | 'legal_representative'
    | 'representative_cpf'
    | 'contact_email'
    | 'contact_phone'
    | 'segment'
    | 'notes'
    | 'status'
    | 'created_by'
    | 'updated_by'
    | 'created_at'
    | 'updated_at'
  >;
  company_settings: TableShape<
    {
      id: string;
      slug: string;
      trade_name: string;
      legal_name: string;
      document: string;
      address: string;
      legal_representative: string;
      contact_email: string;
      default_foro: string;
      tagline: string;
      updated_by: string | null;
      created_at: string;
      updated_at: string;
    },
    | 'id'
    | 'slug'
    | 'document'
    | 'address'
    | 'legal_representative'
    | 'contact_email'
    | 'default_foro'
    | 'tagline'
    | 'updated_by'
    | 'created_at'
    | 'updated_at'
  >;
  contracts: TableShape<
    {
      id: string;
      code: string;
      proposal_id: string;
      client_id: string;
      status: string;
      contract_date: string;
      due_day: number;
      foro: string;
      warranty_days: number;
      hourly_extra_rate: number;
      scope_summary: string;
      exclusions_text: string;
      rendered_clauses: Json;
      custom_notes: string;
      created_by: string | null;
      updated_by: string | null;
      created_at: string;
      updated_at: string;
    },
    | 'id'
    | 'status'
    | 'contract_date'
    | 'due_day'
    | 'foro'
    | 'warranty_days'
    | 'hourly_extra_rate'
    | 'scope_summary'
    | 'exclusions_text'
    | 'rendered_clauses'
    | 'custom_notes'
    | 'created_by'
    | 'updated_by'
    | 'created_at'
    | 'updated_at'
  >;
  proposals: TableShape<
    {
      id: string;
      code: string;
      client_id: string;
      service_line: string;
      title: string;
      segment: string;
      status: string;
      delivery_weeks: number;
      validity_days: number;
      selected_module_codes: string[];
      scope_items: Json;
      extra_dev_hours: number;
      hourly_rate: number;
      complexity_factor: number;
      ip_model: string;
      setup_discount_pct: number;
      installments: number;
      infra_cost: number;
      support_hours: number;
      users_count: number;
      fidelity_months: number;
      tax_rate: number;
      profit_margin: number;
      payment_milestones: Json;
      total_dev_hours: number;
      base_setup_cost: number;
      final_setup_price: number;
      base_monthly_cost: number;
      monthly_price: number;
      ltv_total: number;
      net_profit: number;
      real_net_margin: number;
      notes: string;
      created_by: string | null;
      updated_by: string | null;
      created_at: string;
      updated_at: string;
    },
    | 'id'
    | 'service_line'
    | 'segment'
    | 'status'
    | 'delivery_weeks'
    | 'validity_days'
    | 'selected_module_codes'
    | 'scope_items'
    | 'extra_dev_hours'
    | 'hourly_rate'
    | 'complexity_factor'
    | 'ip_model'
    | 'setup_discount_pct'
    | 'installments'
    | 'infra_cost'
    | 'support_hours'
    | 'users_count'
    | 'fidelity_months'
    | 'tax_rate'
    | 'profit_margin'
    | 'payment_milestones'
    | 'total_dev_hours'
    | 'base_setup_cost'
    | 'final_setup_price'
    | 'base_monthly_cost'
    | 'monthly_price'
    | 'ltv_total'
    | 'net_profit'
    | 'real_net_margin'
    | 'notes'
    | 'created_by'
    | 'updated_by'
    | 'created_at'
    | 'updated_at'
  >;
  segments: TableShape<
    {
      id: string;
      name: string;
      description: string;
      is_active: boolean;
      sort_order: number;
      created_by: string | null;
      created_at: string;
      updated_at: string;
    },
    'id' | 'description' | 'is_active' | 'sort_order' | 'created_by' | 'created_at' | 'updated_at'
  >;
  user_client_access: TableShape<
    {
      id: string;
      user_id: string;
      client_id: string;
      granted_by: string | null;
      created_at: string;
    },
    'id' | 'granted_by' | 'created_at'
  >;
  user_invitations: TableShape<
    {
      id: string;
      email: string;
      full_name: string;
      role: string;
      allowed_client_ids: string[];
      status: string;
      invited_by: string | null;
      invited_by_email: string;
      accepted_at: string | null;
      created_at: string;
      updated_at: string;
    },
    | 'id'
    | 'full_name'
    | 'role'
    | 'allowed_client_ids'
    | 'status'
    | 'invited_by'
    | 'invited_by_email'
    | 'accepted_at'
    | 'created_at'
    | 'updated_at'
  >;
  user_profiles: TableShape<
    {
      id: string;
      email: string;
      full_name: string;
      role: string;
      status: string;
      created_at: string;
      updated_at: string;
    },
    'full_name' | 'role' | 'status' | 'created_at' | 'updated_at'
  >;
};
