import {
  CheckCircle2,
  FileText,
  Plus,
  Save,
  Trash2,
  AlertTriangle,
  Sparkles,
  ArrowLeftRight,
  BriefcaseBusiness,
  Code2,
} from 'lucide-react';
import { getServiceLineMeta, pricingConfig } from '../config/loader';
import { formatBRL, formatPercent } from '../domain/formatters';
import { formatMilestonesSummary, type PricingBreakdown } from '../domain/pricing';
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

  function applyMilestonePreset(presetId: string) {
    const preset = pricingConfig.milestonePresets.find((p) => p.id === presetId);
    if (!preset) return;
    onDraftChange({
      payment_milestones: preset.milestones.map((m) => ({ ...m })),
      installments: preset.milestones.length,
    });
  }

  const isEmptyQuote = breakdown.ltvTotal <= 0;

  const healthStyles = isEmptyQuote
    ? 'bg-white/10 text-neutral-300 border-white/15'
    : breakdown.health === 'healthy'
      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
      : breakdown.health === 'warning'
        ? 'bg-[#FF7A00]/20 text-orange-200 border-[#FF7A00]/45'
        : 'bg-red-500/20 text-red-200 border-red-500/45';

  const healthLabel = isEmptyQuote
    ? 'Adicione etapas para calcular'
    : breakdown.health === 'healthy'
      ? `Margem Saudável · ${formatPercent(breakdown.realNetMargin)}`
      : breakdown.health === 'warning'
        ? `Margem Comprimida · ${formatPercent(breakdown.realNetMargin)}`
        : `Margem Crítica · ${formatPercent(breakdown.realNetMargin)}`;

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

          {/* BLOCO 02: COMPLEXIDADE, PI (SE SAAS) E MARCOS */}
          <section className="bg-white border border-[#DEDEDB] rounded-2xl p-6 shadow-sm">
            <div className="flex items-start justify-between gap-3 pb-3.5 mb-5 border-b border-[#DEDEDB]">
              <div>
                <div className="text-[10px] font-display font-extrabold uppercase tracking-[1.8px] text-[#FF7A00]">
                  02 · Condições Comerciais
                </div>
                <h2 className="text-base font-display font-extrabold text-[#171717] mt-0.5">
                  {isConsultoria
                    ? 'Complexidade, Desconto & Marcos de Pagamento'
                    : 'Complexidade, Propriedade Intelectual & Pagamento'}
                </h2>
              </div>
            </div>

            <div className={`grid grid-cols-1 ${isConsultoria ? '' : 'md:grid-cols-2'} gap-4 mb-4`}>
              <div>
                <label htmlFor="complexity" className="block text-xs font-semibold mb-1.5">
                  Fator de Complexidade / Risco
                </label>
                <select
                  id="complexity"
                  value={draft.complexity_factor}
                  onChange={(e) => onDraftChange({ complexity_factor: Number(e.target.value) })}
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] bg-white focus:outline-none focus:border-[#FF7A00]"
                >
                  {pricingConfig.complexityOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {!isConsultoria && (
                <div>
                  <label htmlFor="ip-model" className="block text-xs font-semibold mb-1.5">
                    Modelo de Propriedade Intelectual (Cláusula 7ª)
                  </label>
                  <select
                    id="ip-model"
                    value={draft.ip_model}
                    onChange={(e) => onDraftChange({ ip_model: e.target.value as IpModelId })}
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] bg-white focus:outline-none focus:border-[#FF7A00]"
                  >
                    {pricingConfig.ipModels.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="setup-discount" className="block text-xs font-semibold mb-1.5">
                  Subsídio / Desconto Comercial no Projeto (%)
                </label>
                <input
                  id="setup-discount"
                  type="number"
                  min={0}
                  max={pricingConfig.limits.maxSetupDiscountPct}
                  step={5}
                  value={draft.setup_discount_pct}
                  onChange={(e) =>
                    onDraftChange({ setup_discount_pct: Number(e.target.value) || 0 })
                  }
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
                />
                <p className="text-[11px] text-[#6E6E6E] mt-1">
                  Se &gt; 0%, ativa fidelidade proporcional automática na Cláusula 9ª.
                </p>
              </div>

              <div>
                <label htmlFor="milestone-preset" className="block text-xs font-semibold mb-1.5">
                  Estrutura de Marcos de Pagamento
                </label>
                <select
                  id="milestone-preset"
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) applyMilestonePreset(e.target.value);
                  }}
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] bg-white focus:outline-none focus:border-[#FF7A00]"
                >
                  <option value="">Selecionar preset de marcos...</option>
                  {pricingConfig.milestonePresets.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.label}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-[#6E6E6E] mt-1">
                  Atual:{' '}
                  {formatMilestonesSummary(
                    draft.payment_milestones,
                    breakdown.finalSetupPrice,
                    draft.installments,
                  )}
                </p>
              </div>
            </div>
          </section>

          {/* BLOCO 03: RECORRÊNCIA & IMPOSTOS */}
          <section className="bg-white border border-[#DEDEDB] rounded-2xl p-6 shadow-sm">
            <div className="flex items-start justify-between gap-3 pb-3.5 mb-5 border-b border-[#DEDEDB]">
              <div>
                <div className="text-[10px] font-display font-extrabold uppercase tracking-[1.8px] text-[#FF7A00]">
                  03 · Recorrência &amp; Governança Financeira
                </div>
                <h2 className="text-base font-display font-extrabold text-[#171717] mt-0.5">
                  {isConsultoria
                    ? 'Acompanhamento Mensal (Retainer), Impostos & Margem'
                    : 'Infraestrutura, Suporte, Impostos & Margem Alvo'}
                </h2>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#F7F7F5] text-[#6E6E6E] border border-[#DEDEDB]">
                Uso Interno
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label htmlFor="infra-cost" className="block text-xs font-semibold mb-1.5">
                  {isConsultoria
                    ? 'Custo Mensal de Ferramentas / BI (R$)'
                    : 'Custo Mensal de Infraestrutura & APIs (R$)'}
                </label>
                <input
                  id="infra-cost"
                  type="number"
                  min={0}
                  step={10}
                  value={draft.infra_cost}
                  onChange={(e) => onDraftChange({ infra_cost: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
                />
              </div>
              <div>
                <label htmlFor="support-hours" className="block text-xs font-semibold mb-1.5">
                  {isConsultoria
                    ? 'Horas Mensais de Acompanhamento Consultivo (h)'
                    : 'Horas Mensais de Suporte / Evolução (h)'}
                </label>
                <input
                  id="support-hours"
                  type="number"
                  min={0}
                  step={0.5}
                  value={draft.support_hours}
                  onChange={(e) => onDraftChange({ support_hours: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label htmlFor="users-count" className="block text-xs font-semibold mb-1.5">
                  {isConsultoria ? 'Unidades / CNPJs Atendidos' : 'Usuários / Unidades Ativas'}
                </label>
                <input
                  id="users-count"
                  type="number"
                  min={1}
                  step={1}
                  value={draft.users_count}
                  onChange={(e) => onDraftChange({ users_count: Number(e.target.value) || 1 })}
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
                />
              </div>
              <div>
                <label htmlFor="fidelity-months" className="block text-xs font-semibold mb-1.5">
                  Prazo de Vigência / Fidelidade (meses)
                </label>
                <input
                  id="fidelity-months"
                  type="number"
                  min={1}
                  max={60}
                  step={1}
                  value={draft.fidelity_months}
                  onChange={(e) => onDraftChange({ fidelity_months: Number(e.target.value) || 12 })}
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="tax-rate" className="block text-xs font-semibold mb-1.5">
                  Alíquota de Impostos sobre NF (%)
                </label>
                <input
                  id="tax-rate"
                  type="number"
                  min={0}
                  max={pricingConfig.limits.maxTaxRate}
                  step={0.5}
                  value={draft.tax_rate}
                  onChange={(e) => onDraftChange({ tax_rate: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {pricingConfig.taxPresets.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => onDraftChange({ tax_rate: preset.rate })}
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F7F7F5] hover:bg-[#FFF3E8] border border-[#DEDEDB] hover:border-[#FF7A00] text-[#171717] cursor-pointer"
                    >
                      {preset.rate}%
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="profit-margin" className="block text-xs font-semibold mb-1.5">
                  Margem Líquida Alvo (%)
                </label>
                <input
                  id="profit-margin"
                  type="number"
                  min={0}
                  max={pricingConfig.limits.maxProfitMargin}
                  step={1}
                  value={draft.profit_margin}
                  onChange={(e) => onDraftChange({ profit_margin: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
                />
                <p className="text-[11px] text-[#6E6E6E] mt-1">
                  Mark-up divisor: <strong>{breakdown.divisor.toFixed(3)}</strong> (1 - Imp - Margem)
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* COLUNA DIREITA: KPIs E DIAGNÓSTICO */}
        <aside className="lg:col-span-5 lg:sticky lg:top-20 space-y-5">
          {/* PAINEL ESCURO KPI */}
          <section className="relative overflow-hidden rounded-[22px] bg-[#101010] text-white p-6 shadow-xl">
            <div className="pointer-events-none absolute -right-24 -top-24 w-56 h-56 rounded-full border border-[#FF7A00]/20" />

            <div className="relative z-10 flex items-center justify-between gap-2 mb-5">
              <span className="text-xs text-neutral-300">
                {serviceMeta.shortLabel} ·{' '}
                <strong className="text-white">{activeClient?.name ?? '-'}</strong>
              </span>
              <span className={`text-[11px] font-bold px-3 py-1 rounded-full border ${healthStyles}`}>
                {healthLabel}
              </span>
            </div>

            <div className="relative z-10">
              <div className="text-[11px] font-display font-bold uppercase tracking-[1.6px] text-neutral-400">
                {serviceMeta.setupLabel}
              </div>
              <div className="text-3xl font-display font-extrabold text-[#FF7A00] tracking-tight tabular-nums mt-1">
                {formatBRL(breakdown.finalSetupPrice)}
              </div>
              <div className="text-xs text-neutral-300 mt-1">
                {formatMilestonesSummary(
                  draft.payment_milestones,
                  breakdown.finalSetupPrice,
                  draft.installments,
                )}
              </div>
            </div>

            <div className="h-px my-5 bg-gradient-to-r from-[#FF7A00]/60 to-white/10" />

            <div className="relative z-10">
              <div className="text-[11px] font-display font-bold uppercase tracking-[1.6px] text-neutral-400">
                {serviceMeta.recurringLabel}
              </div>
              <div className="text-3xl font-display font-extrabold text-white tracking-tight tabular-nums mt-1">
                {formatBRL(breakdown.monthlyPrice)}{' '}
                <span className="text-sm font-semibold text-neutral-400">/ mês</span>
              </div>
              <div className="text-xs text-neutral-300 mt-1">
                {isConsultoria
                  ? `${draft.support_hours}h/mês de acompanhamento executivo (${draft.users_count} ${draft.users_count === 1 ? 'unidade' : 'unidades'})`
                  : `${formatBRL(breakdown.perUserPrice)} por usuário/mês (${draft.users_count} usuários · ${draft.support_hours}h suporte)`}
              </div>
            </div>

            <div className="relative z-10 grid grid-cols-2 gap-3 mt-5">
              <div className="bg-white/[0.05] border border-white/10 rounded-xl p-3">
                <span className="block text-[10px] uppercase tracking-wider text-neutral-400">
                  LTV ({draft.fidelity_months} meses)
                </span>
                <strong className="text-base font-display font-bold text-white tabular-nums">
                  {formatBRL(breakdown.ltvTotal)}
                </strong>
              </div>
              <div className="bg-white/[0.05] border border-white/10 rounded-xl p-3">
                <span className="block text-[10px] uppercase tracking-wider text-neutral-400">
                  Lucro Líquido Est.
                </span>
                <strong className="text-base font-display font-bold text-emerald-400 tabular-nums">
                  {formatBRL(breakdown.netProfit)}
                </strong>
              </div>
            </div>
          </section>

          {/* COMPOSIÇÃO FINANCEIRA */}
          <section className="bg-white border border-[#DEDEDB] rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-[#DEDEDB]">
              <div>
                <div className="text-[10px] font-display font-extrabold uppercase tracking-[1.8px] text-[#FF7A00]">
                  04 · Diagnóstico Financeiro
                </div>
                <h2 className="text-sm font-display font-extrabold text-[#171717]">
                  Composição da Receita &amp; Payback
                </h2>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#F7F7F5] border border-[#DEDEDB] text-[#6E6E6E]">
                Ciclo {draft.fidelity_months}m
              </span>
            </div>

            <div className="mb-4">
              <div className="h-2.5 rounded-full overflow-hidden flex bg-[#E8E8E8] mb-2">
                <div
                  className="bg-[#171717] transition-all duration-300"
                  style={{ width: `${breakdown.costSharePct.toFixed(1)}%` }}
                />
                <div
                  className="bg-neutral-400 transition-all duration-300"
                  style={{ width: `${breakdown.taxSharePct.toFixed(1)}%` }}
                />
                <div
                  className="bg-[#FF7A00] transition-all duration-300"
                  style={{ width: `${breakdown.profitSharePct.toFixed(1)}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] font-semibold text-[#6E6E6E] tabular-nums">
                <span className="flex items-center gap-1.5">
                  <i className="w-2 h-2 rounded-xs bg-[#171717]" />
                  Custo {formatPercent(breakdown.costSharePct)}
                </span>
                <span className="flex items-center gap-1.5">
                  <i className="w-2 h-2 rounded-xs bg-neutral-400" />
                  Impostos {formatPercent(breakdown.taxSharePct)}
                </span>
                <span className="flex items-center gap-1.5">
                  <i className="w-2 h-2 rounded-xs bg-[#FF7A00]" />
                  Lucro {formatPercent(breakdown.realNetMargin)}
                </span>
              </div>
            </div>

            <table className="w-full text-xs tabular-nums">
              <tbody className="divide-y divide-[#DEDEDB]">
                <tr>
                  <td className="py-2 text-[#6E6E6E]">
                    Custo Base {isConsultoria ? 'Consultoria' : 'Engenharia'} ({breakdown.totalDevHours}h)
                  </td>
                  <td className="py-2 text-right font-bold text-[#171717]">
                    {formatBRL(breakdown.baseSetupCost)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 text-[#6E6E6E]">Custo Base Mensal</td>
                  <td className="py-2 text-right font-bold text-[#171717]">
                    {formatBRL(breakdown.baseMonthlyCost)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 text-[#6E6E6E]">
                    Impostos Estimados ({draft.fidelity_months}m)
                  </td>
                  <td className="py-2 text-right font-bold text-[#171717]">
                    {formatBRL(breakdown.totalTaxes)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 font-semibold text-[#171717]">
                    Lucro Líquido Estimado ({draft.fidelity_months}m)
                  </td>
                  <td className="py-2 text-right font-bold text-emerald-700">
                    {formatBRL(breakdown.netProfit)} ({formatPercent(breakdown.realNetMargin)})
                  </td>
                </tr>
                <tr className="border-t-2 border-[#171717]">
                  <td className="pt-3 font-display font-extrabold text-sm text-[#171717]">
                    LTV Total do Contrato
                  </td>
                  <td className="pt-3 text-right font-display font-extrabold text-sm text-[#FF7A00]">
                    {formatBRL(breakdown.ltvTotal)}
                  </td>
                </tr>
              </tbody>
            </table>

            {breakdown.setupSubsidyValue > 0 && (
              <div className="mt-4 p-3 rounded-xl bg-[#FFF3E8] border-l-4 border-[#FF7A00] text-xs text-[#171717] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-[#FF7A00] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[#E56900]">
                    Subsídio de {formatBRL(breakdown.setupSubsidyValue)}:
                  </strong>{' '}
                  {breakdown.paybackMonths !== null
                    ? `recuperado em ~${breakdown.paybackMonths} ${breakdown.paybackMonths === 1 ? 'mês' : 'meses'} de recorrência líquida.`
                    : 'a recorrência atual não gera lucro mensal suficiente para recuperar o subsídio.'}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-5">
              <button
                type="button"
                onClick={onOpenProposalView}
                className="px-4 py-2.5 rounded-xl bg-[#101010] hover:bg-neutral-800 text-white text-xs font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#FF7A00]" />
                Ver Proposta PDF
              </button>
              <button
                type="button"
                onClick={onOpenContractView}
                className="px-4 py-2.5 rounded-xl bg-[#FF7A00] hover:bg-[#E56900] text-white text-xs font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                Gerar Contrato →
              </button>
            </div>

            {draft.id && (
              <div className="mt-3 flex items-center gap-1.5 text-[11px] text-emerald-700 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Proposta sincronizada com a base de dados.
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
