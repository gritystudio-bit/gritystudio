import {
  Plus,
  Save,
  Trash2,
  ArrowLeftRight,
  BriefcaseBusiness,
  Code2,
} from 'lucide-react';
import { getServiceLineMeta } from '../config/loader';
import type { PricingBreakdown } from '../domain/pricing';
import type {
  ClientRecord,
  IpModelId,
  PaymentMilestone,
  ProposalRecord,
  ProposalStatus,
  ScopeItem,
  SegmentRecord,
  ServiceLine,
} from '../types/domain';
import { ScopeFlowEditor } from './ScopeFlowEditor';
import { SegmentSelect } from './SegmentSelect';
import { PricingFinancialControls } from './pricing/PricingFinancialControls';
import { PricingSummarySidebar } from './pricing/PricingSummarySidebar';

export interface ProposalDraft {
  id?: string;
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
  notes: string;
}

interface PricingWorkspaceProps {
  clients: ClientRecord[];
  segments: SegmentRecord[];
  proposals: ProposalRecord[];
  draft: ProposalDraft;
  breakdown: PricingBreakdown;
  saving: boolean;
  onDraftChange: (patch: Partial<ProposalDraft>) => void;
  onSelectProposal: (proposal: ProposalRecord) => void;
  onNewProposal: () => void;
  onChangeServiceLine: () => void;
  onSaveProposal: () => Promise<void>;
  onDeleteProposal: (id: string, code: string) => Promise<void>;
  onCreateSegment: (input: { name: string; description: string }) => Promise<SegmentRecord | null>;
  onOpenProposalView: () => void;
  onOpenContractView: () => void;
  onOpenClientsTab: () => void;
}

const STATUS_LABELS: Record<ProposalStatus, { label: string; className: string }> = {
  draft: { label: 'Rascunho', className: 'bg-neutral-100 text-neutral-700 border-neutral-200' },
  sent: { label: 'Enviada', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  approved: { label: 'Aprovada', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  rejected: { label: 'Recusada', className: 'bg-red-50 text-red-800 border-red-200' },
  archived: { label: 'Arquivada', className: 'bg-neutral-100 text-neutral-500 border-neutral-200' },
};

export function PricingWorkspace({
  clients,
  segments,
  proposals,
  draft,
  breakdown,
  saving,
  onDraftChange,
  onSelectProposal,
  onNewProposal,
  onChangeServiceLine,
  onSaveProposal,
  onDeleteProposal,
  onCreateSegment,
  onOpenProposalView,
  onOpenContractView,
  onOpenClientsTab,
}: PricingWorkspaceProps) {
  const activeClient = clients.find((c) => c.id === draft.client_id);
  const serviceMeta = getServiceLineMeta(draft.service_line);
  const isConsultoria = draft.service_line === 'consultoria';
  const ServiceIcon = isConsultoria ? BriefcaseBusiness : Code2;

  return (
    <div className="space-y-6">
      {/* HERO ESCURO - BRANDBOOK GRITY */}
      <section className="relative overflow-hidden rounded-[22px] bg-[#101010] text-white p-7 md:p-8 shadow-xl">
        <div className="pointer-events-none absolute -right-24 -top-36 w-[380px] h-[380px] rounded-full border border-[#FF7A00]/25" />
        <div className="pointer-events-none absolute -right-10 -top-20 w-[250px] h-[250px] rounded-full border border-[#FF7A00]/15" />
        <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#FF7A00] via-[#FF7A00]/70 to-transparent" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8">
            <div className="flex flex-wrap items-center gap-3 mb-2">
              <div className="inline-flex items-center gap-2 text-[11px] font-display font-extrabold tracking-[2.2px] uppercase text-[#FF7A00]">
                <ServiceIcon className="w-3.5 h-3.5" />
                Frente ativa: {serviceMeta.shortLabel}
              </div>
              <button
                type="button"
                onClick={onChangeServiceLine}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-neutral-200 cursor-pointer"
              >
                <ArrowLeftRight className="w-3 h-3 text-[#FF7A00]" />
                Trocar Frente
              </button>
            </div>
            <h1 className="text-2xl md:text-3xl font-display font-extrabold tracking-tight leading-tight">
              {serviceMeta.title}.{' '}
              <span className="text-[#FF7A00]">Margem protegida em cada etapa.</span>
            </h1>
            <p className="text-sm text-neutral-300 mt-2 max-w-2xl">{serviceMeta.description}</p>
          </div>

          <div className="lg:col-span-4 bg-white/[0.04] border border-white/10 rounded-2xl p-4 space-y-2 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-neutral-400">Código da proposta</span>
              <strong className="font-display text-[#FF7A00]">{draft.code}</strong>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-neutral-400">Cliente ativo</span>
              <strong className="text-white text-right">
                {activeClient?.name ?? 'Não selecionado'}
              </strong>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-neutral-400">Escopo dinâmico</span>
              <strong className="text-white tabular-nums">
                {draft.scope_items.length} etapas · {breakdown.totalDevHours}h
              </strong>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-neutral-400">Status</span>
              <strong className="text-emerald-400">
                {draft.id ? 'Salva na base' : 'Rascunho local'}
              </strong>
            </div>
          </div>
        </div>
      </section>

      {/* BARRA DE PROPOSTAS SALVAS */}
      <section className="bg-white border border-[#DEDEDB] rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap flex-1 min-w-[260px]">
          <span className="text-[11px] font-display font-extrabold uppercase tracking-[1.6px] text-[#FF7A00]">
            Propostas ({proposals.length})
          </span>
          {proposals.length === 0 ? (
            <span className="text-xs text-[#6E6E6E]">Nenhuma proposta salva ainda.</span>
          ) : (
            <div className="flex flex-wrap gap-2">
              {proposals.map((prop) => {
                const client = clients.find((c) => c.id === prop.client_id);
                const isActive = prop.id === draft.id;
                return (
                  <button
                    key={prop.id}
                    type="button"
                    onClick={() => onSelectProposal(prop)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition flex items-center gap-2 cursor-pointer ${
                      isActive
                        ? 'bg-[#101010] text-white border-[#101010]'
                        : 'bg-[#F7F7F5] text-[#171717] border-[#DEDEDB] hover:border-[#FF7A00]'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-[#FF7A00]' : 'bg-neutral-400'}`}
                    />
                    <span>{client?.name ?? 'Cliente'}</span>
                    <span className={isActive ? 'text-neutral-400' : 'text-[#6E6E6E]'}>
                      · {prop.service_line === 'consultoria' ? 'Cons.' : 'SaaS'} · {prop.code}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {draft.id && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Deseja excluir a proposta ${draft.code}?`)) {
                  void onDeleteProposal(draft.id!, draft.code);
                }
              }}
              className="px-3 py-2 rounded-xl text-xs font-display font-bold border border-red-200 text-red-700 hover:bg-red-50 flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Excluir
            </button>
          )}
          <button
            type="button"
            onClick={onNewProposal}
            className="px-3.5 py-2 rounded-xl text-xs font-display font-bold border border-[#DEDEDB] bg-white hover:border-[#171717] text-[#171717] flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Nova Proposta
          </button>
          <button
            type="button"
            onClick={onSaveProposal}
            disabled={saving || !draft.client_id}
            className="px-4 py-2 rounded-xl text-xs font-display font-bold bg-[#FF7A00] hover:bg-[#E56900] disabled:opacity-60 text-white flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Salvando...' : draft.id ? 'Atualizar Proposta' : 'Salvar Proposta'}
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* COLUNA ESQUERDA: PARÂMETROS */}
        <div className="lg:col-span-7 space-y-5">
          {/* BLOCO 00: CLIENTE E IDENTIFICAÇÃO */}
          <section className="bg-white border border-[#DEDEDB] rounded-2xl p-6 shadow-sm">
            <div className="flex items-start justify-between gap-3 pb-3.5 mb-5 border-b border-[#DEDEDB]">
              <div>
                <div className="text-[10px] font-display font-extrabold uppercase tracking-[1.8px] text-[#FF7A00]">
                  00 · Identificação
                </div>
                <h2 className="text-base font-display font-extrabold text-[#171717] mt-0.5">
                  Cliente &amp; Contexto do Projeto
                </h2>
              </div>
              <span
                className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${STATUS_LABELS[draft.status].className}`}
              >
                {STATUS_LABELS[draft.status].label}
              </span>
            </div>

            {clients.length === 0 ? (
              <div className="rounded-xl bg-[#FFF3E8] border border-[#FF7A00]/30 p-4 text-sm flex items-center justify-between gap-4">
                <div>
                  <strong className="text-[#171717]">Nenhum cliente cadastrado.</strong>
                  <p className="text-xs text-[#6E6E6E] mt-0.5">
                    Cadastre o primeiro cliente para vincular propostas e contratos.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenClientsTab}
                  className="px-3.5 py-2 rounded-xl bg-[#FF7A00] text-white text-xs font-display font-bold shrink-0 cursor-pointer"
                >
                  Cadastrar Cliente
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="prop-client" className="block text-xs font-semibold mb-1.5">
                      Cliente
                    </label>
                    <select
                      id="prop-client"
                      value={draft.client_id}
                      onChange={(e) => {
                        const chosen = clients.find((c) => c.id === e.target.value);
                        onDraftChange({
                          client_id: e.target.value,
                          segment: chosen?.segment ?? draft.segment,
                        });
                      }}
                      className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] bg-white focus:outline-none focus:border-[#FF7A00]"
                    >
                      {clients.map((client) => (
                        <option key={client.id} value={client.id}>
                          {client.name} {client.document ? `(${client.document})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="prop-status" className="block text-xs font-semibold mb-1.5">
                      Status Comercial
                    </label>
                    <select
                      id="prop-status"
                      value={draft.status}
                      onChange={(e) => onDraftChange({ status: e.target.value as ProposalStatus })}
                      className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] bg-white focus:outline-none focus:border-[#FF7A00]"
                    >
                      <option value="draft">Rascunho</option>
                      <option value="sent">Enviada ao Cliente</option>
                      <option value="approved">Aprovada</option>
                      <option value="rejected">Recusada</option>
                      <option value="archived">Arquivada</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="prop-title" className="block text-xs font-semibold mb-1.5">
                      Nome do Projeto
                    </label>
                    <input
                      id="prop-title"
                      type="text"
                      value={draft.title}
                      onChange={(e) => onDraftChange({ title: e.target.value })}
                      className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
                    />
                  </div>
                  <SegmentSelect
                    id="prop-segment"
                    value={draft.segment}
                    segments={segments}
                    onChange={(segment) => onDraftChange({ segment })}
                    onCreateSegment={onCreateSegment}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="prop-code" className="block text-xs font-semibold mb-1.5">
                      Código da Proposta
                    </label>
                    <input
                      id="prop-code"
                      type="text"
                      value={draft.code}
                      onChange={(e) => onDraftChange({ code: e.target.value })}
                      className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
                    />
                  </div>
                  <div>
                    <label htmlFor="prop-weeks" className="block text-xs font-semibold mb-1.5">
                      Prazo Estimado (semanas)
                    </label>
                    <input
                      id="prop-weeks"
                      type="number"
                      min={1}
                      max={104}
                      value={draft.delivery_weeks}
                      onChange={(e) =>
                        onDraftChange({ delivery_weeks: Number(e.target.value) || 1 })
                      }
                      className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
                    />
                  </div>
                  <div>
                    <label htmlFor="prop-validity" className="block text-xs font-semibold mb-1.5">
                      Validade (dias)
                    </label>
                    <input
                      id="prop-validity"
                      type="number"
                      min={1}
                      max={180}
                      value={draft.validity_days}
                      onChange={(e) =>
                        onDraftChange({ validity_days: Number(e.target.value) || 15 })
                      }
                      className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
                    />
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* BLOCO 01: EDITOR DINÂMICO DE ETAPAS, HORAS E VISÃO EM FLUXO */}
          <ScopeFlowEditor
            serviceLine={draft.service_line}
            scopeItems={draft.scope_items}
            extraDevHours={draft.extra_dev_hours}
            hourlyRate={draft.hourly_rate}
            deliveryWeeks={draft.delivery_weeks}
            breakdown={breakdown}
            onScopeItemsChange={(items) =>
              onDraftChange({
                scope_items: items,
                selected_module_codes: items.map((i) => i.code),
              })
            }
            onExtraHoursChange={(hours) => onDraftChange({ extra_dev_hours: hours })}
            onHourlyRateChange={(rate) => onDraftChange({ hourly_rate: rate })}
          />

          <PricingFinancialControls
            draft={draft}
            breakdown={breakdown}
            isConsultoria={isConsultoria}
            onDraftChange={onDraftChange}
          />
        </div>

        <PricingSummarySidebar
          draft={draft}
          breakdown={breakdown}
          serviceMeta={serviceMeta}
          activeClient={activeClient}
          isConsultoria={isConsultoria}
          onOpenProposalView={onOpenProposalView}
          onOpenContractView={onOpenContractView}
        />
      </div>
    </div>
  );
}
