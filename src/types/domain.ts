export type ServiceLine = 'dev_saas' | 'consultoria';

export type IpModelId = 'saas_license' | 'exclusive_transfer';

export type ProposalStatus = 'draft' | 'sent' | 'approved' | 'rejected' | 'archived';

export type ContractStatus = 'draft' | 'review' | 'signed' | 'cancelled';

export type ClientStatus = 'active' | 'archived';

export type MarginHealth = 'healthy' | 'warning' | 'critical';

export type UserRole = 'admin' | 'member';

export type UserAccountStatus = 'active' | 'disabled';

export type InvitationStatus = 'pending' | 'accepted' | 'revoked';

export interface PaymentMilestone {
  label: string;
  percent: number;
}

export type ScopePricingMode = 'hourly_cost' | 'hourly_table' | 'fixed_table' | 'monthly_table';

export interface ScopeItem {
  id: string;
  code: string;
  name: string;
  phase: string;
  category: string;
  hours: number;
  defaultHours: number;
  description: string;
  source: 'catalog' | 'custom';
  pricingMode?: ScopePricingMode;
  unitPrice?: number;
  selectedTierLabel?: string;
  referenceRange?: string;
}

export interface RenderedClause {
  key: string;
  number: string;
  title: string;
  includeModulesTable: boolean;
  paragraphs: string[];
}

export interface CompanySettings {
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
  updated_at: string;
}

export interface ClientRecord {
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
  status: ClientStatus;
  created_at: string;
  updated_at: string;
}

export interface ProposalRecord {
  id: string;
  code: string;
  client_id: string;
  service_line: ServiceLine;
  title: string;
  segment: string;
  status: ProposalStatus;
  delivery_weeks: number;
  validity_days: number;
  selected_module_codes: string[];
  scope_items: ScopeItem[];
  extra_dev_hours: number;
  hourly_rate: number;
  complexity_factor: number;
  ip_model: IpModelId;
  setup_discount_pct: number;
  installments: number;
  infra_cost: number;
  support_hours: number;
  users_count: number;
  fidelity_months: number;
  tax_rate: number;
  profit_margin: number;
  payment_milestones: PaymentMilestone[];
  total_dev_hours: number;
  base_setup_cost: number;
  final_setup_price: number;
  base_monthly_cost: number;
  monthly_price: number;
  ltv_total: number;
  net_profit: number;
  real_net_margin: number;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface ContractRecord {
  id: string;
  code: string;
  proposal_id: string;
  client_id: string;
  status: ContractStatus;
  contract_date: string;
  due_day: number;
  foro: string;
  warranty_days: number;
  hourly_extra_rate: number;
  scope_summary: string;
  exclusions_text: string;
  rendered_clauses: RenderedClause[];
  custom_notes: string;
  created_at: string;
  updated_at: string;
}

export interface UserProfileRecord {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  status: UserAccountStatus;
  created_at: string;
  updated_at: string;
  allowed_client_ids: string[];
}

export interface UserInvitationRecord {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  allowed_client_ids: string[];
  status: InvitationStatus;
  invited_by_email: string;
  accepted_at: string | null;
  created_at: string;
}

export interface SegmentRecord {
  id: string;
  name: string;
  description: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface AuditLogRecord {
  id: string;
  entity_type:
    | 'company_settings'
    | 'client'
    | 'proposal'
    | 'contract'
    | 'user_profile'
    | 'user_invitation'
    | 'segment'
    | 'project'
    | 'project_task'
    | 'project_cost';
  entity_id: string;
  action: 'create' | 'update' | 'delete' | 'status_change' | 'archive';
  summary: string;
  actor_email: string;
  created_at: string;
}

export * from './project';
