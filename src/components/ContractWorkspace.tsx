import { useEffect, useState } from 'react';
import { FileCheck2, Printer, RefreshCw, Save, Edit3, Check, Trash2 } from 'lucide-react';
import { getServiceLineMeta, pricingConfig } from '../config/loader';
import {
  buildScopeSummaryFromModules,
  getDefaultExclusionsForService,
  renderContractClauses,
} from '../domain/contractEngine';
import { generateDocumentCode } from '../domain/formatters';
import type { PricingBreakdown } from '../domain/pricing';
import type {
  ClientRecord,
  CompanySettings,
  ContractRecord,
  ContractStatus,
  RenderedClause,
} from '../types/domain';
import type { ProposalDraft } from './PricingWorkspace';
import { ContractDocumentSheet } from './contract/ContractDocumentSheet';
import { ContractParametersFields } from './contract/ContractParametersFields';

interface ContractWorkspaceProps {
  company: CompanySettings;
  client: ClientRecord | undefined;
  proposalDraft: ProposalDraft;
  breakdown: PricingBreakdown;
  contracts: ContractRecord[];
  saving: boolean;
  onSaveContract: (payload: {
    id?: string;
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
  }) => Promise<ContractRecord | null>;
  onDeleteContract: (id: string, code: string) => Promise<boolean>;
  onEnsureProposalSaved: () => Promise<string | null>;
}

export function ContractWorkspace({
  company,
  client,
  proposalDraft,
  breakdown,
  contracts,
  saving,
  onSaveContract,
  onDeleteContract,
  onEnsureProposalSaved,
}: ContractWorkspaceProps) {
  const serviceMeta = getServiceLineMeta(proposalDraft.service_line);
  const isConsultoria = proposalDraft.service_line === 'consultoria';

  const linkedContracts = proposalDraft.id
    ? contracts.filter((c) => c.proposal_id === proposalDraft.id)
    : [];

  const [activeContractId, setActiveContractId] = useState<string | undefined>(undefined);
  const [code, setCode] = useState<string>(() => generateDocumentCode('CTR'));
  const [status, setStatus] = useState<ContractStatus>('draft');
  const [contractDate, setContractDate] = useState<string>(
    () => new Date().toISOString().slice(0, 10),
  );
  const [dueDay, setDueDay] = useState<number>(pricingConfig.defaults.dueDay);
  const [foro, setForo] = useState<string>(company.default_foro || 'Itajaí/SC');
  const [warrantyDays, setWarrantyDays] = useState<number>(pricingConfig.defaults.warrantyDays);
  const [hourlyExtraRate, setHourlyExtraRate] = useState<number>(
    pricingConfig.serviceDefaults[proposalDraft.service_line].hourlyExtraRate,
  );
  const [scopeSummary, setScopeSummary] = useState<string>(() =>
    buildScopeSummaryFromModules(breakdown),
  );
  const [exclusionsText, setExclusionsText] = useState<string>(() =>
    getDefaultExclusionsForService(proposalDraft.service_line),
  );
  const [customNotes, setCustomNotes] = useState<string>('');
  const [clauses, setClauses] = useState<RenderedClause[]>([]);
  const [editingClauses, setEditingClauses] = useState<boolean>(false);

  function rebuildClausesFromYaml(overrides?: {
    dueDay?: number;
    foro?: string;
    warrantyDays?: number;
    hourlyExtraRate?: number;
    contractDate?: string;
    scopeSummary?: string;
    exclusionsText?: string;
  }) {
    if (!client) return;
    const generated = renderContractClauses({
      serviceLine: proposalDraft.service_line,
      company,
      client,
      projectTitle: proposalDraft.title,
      deliveryWeeks: proposalDraft.delivery_weeks,
      supportHours: proposalDraft.support_hours,
      usersCount: proposalDraft.users_count,
      fidelityMonths: proposalDraft.fidelity_months,
      setupDiscountPct: proposalDraft.setup_discount_pct,
      installments: proposalDraft.installments,
      ipModel: proposalDraft.ip_model,
      paymentMilestones: proposalDraft.payment_milestones,
      dueDay: overrides?.dueDay ?? dueDay,
      warrantyDays: overrides?.warrantyDays ?? warrantyDays,
      hourlyExtraRate: overrides?.hourlyExtraRate ?? hourlyExtraRate,
      foro: overrides?.foro ?? foro,
      contractDate: overrides?.contractDate ?? contractDate,
      scopeSummary: overrides?.scopeSummary ?? scopeSummary,
      exclusionsText: overrides?.exclusionsText ?? exclusionsText,
      breakdown,
    });
    setClauses(generated);
  }

  useEffect(() => {
    const existing = linkedContracts[0];
    if (existing) {
      setActiveContractId(existing.id);
      setCode(existing.code);
      setStatus(existing.status);
      setContractDate(existing.contract_date);
      setDueDay(existing.due_day);
      setForo(existing.foro);
      setWarrantyDays(existing.warranty_days);
      setHourlyExtraRate(existing.hourly_extra_rate);
      setScopeSummary(existing.scope_summary || buildScopeSummaryFromModules(breakdown));
      setExclusionsText(
        existing.exclusions_text || getDefaultExclusionsForService(proposalDraft.service_line),
      );
      setCustomNotes(existing.custom_notes);
      if (existing.rendered_clauses.length > 0) {
        setClauses(existing.rendered_clauses);
      } else if (client) {
        rebuildClausesFromYaml();
      }
    } else {
      setActiveContractId(undefined);
      setCode(generateDocumentCode('CTR'));
      setStatus('draft');
      const autoScope = buildScopeSummaryFromModules(breakdown);
      const autoExclusions = getDefaultExclusionsForService(proposalDraft.service_line);
      const autoExtraRate =
        pricingConfig.serviceDefaults[proposalDraft.service_line].hourlyExtraRate;
      setScopeSummary(autoScope);
      setExclusionsText(autoExclusions);
      setHourlyExtraRate(autoExtraRate);
      if (client) {
        rebuildClausesFromYaml({
          scopeSummary: autoScope,
          exclusionsText: autoExclusions,
          hourlyExtraRate: autoExtraRate,
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [proposalDraft.id, proposalDraft.service_line, client?.id]);

  function loadSavedContract(contract: ContractRecord) {
    setActiveContractId(contract.id);
    setCode(contract.code);
    setStatus(contract.status);
    setContractDate(contract.contract_date);
    setDueDay(contract.due_day);
    setForo(contract.foro);
    setWarrantyDays(contract.warranty_days);
    setHourlyExtraRate(contract.hourly_extra_rate);
    setScopeSummary(contract.scope_summary);
    setExclusionsText(contract.exclusions_text);
    setCustomNotes(contract.custom_notes);
    setClauses(contract.rendered_clauses);
  }

  function updateParagraph(clauseKey: string, index: number, text: string) {
    setClauses((prev) =>
      prev.map((c) =>
        c.key === clauseKey
          ? { ...c, paragraphs: c.paragraphs.map((p, idx) => (idx === index ? text : p)) }
          : c,
      ),
    );
  }

  async function handleSave() {
    if (!client) return;
    let proposalId = proposalDraft.id ?? null;
    if (!proposalId) {
      proposalId = await onEnsureProposalSaved();
    }
    if (!proposalId) return;

    const saved = await onSaveContract({
      id: activeContractId,
      code,
      proposal_id: proposalId,
      client_id: client.id,
      status,
      contract_date: contractDate,
      due_day: dueDay,
      foro,
      warranty_days: warrantyDays,
      hourly_extra_rate: hourlyExtraRate,
      scope_summary: scopeSummary,
      exclusions_text: exclusionsText,
      rendered_clauses: clauses,
      custom_notes: customNotes,
    });
    if (saved) {
      setActiveContractId(saved.id);
    }
  }

  if (!client) {
    return (
      <div className="bg-white border border-[#DEDEDB] rounded-2xl p-8 text-center">
        <p className="text-sm font-semibold text-[#171717]">
          Selecione ou cadastre um cliente antes de gerar o contrato comercial.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* PAINEL DE CONTROLE DO CONTRATO (OCULTO NA IMPRESSÃO) */}
      <section className="no-print bg-white border border-[#DEDEDB] rounded-2xl p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#DEDEDB]">
          <div>
            <div className="text-[10px] font-display font-extrabold uppercase tracking-[1.8px] text-[#FF7A00]">
              Motor Jurídico Parametrizado · {serviceMeta.title}
            </div>
            <h1 className="text-lg font-display font-extrabold text-[#171717] mt-0.5 flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-[#FF7A00]" />
              Contrato Comercial - {client.name}
            </h1>
            <div className="flex flex-wrap gap-2 mt-2">
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#101010] text-white">
                {serviceMeta.shortLabel} · {proposalDraft.code}
              </span>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#FFF3E8] text-[#E56900] border border-[#FF7A00]/30">
                Cláusula 7ª:{' '}
                {isConsultoria
                  ? 'Entregáveis & Metodologia'
                  : proposalDraft.ip_model === 'exclusive_transfer'
                    ? 'Cessão Exclusiva'
                    : 'Licença SaaS'}
              </span>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F7F7F5] text-[#171717] border border-[#DEDEDB]">
                Cláusula 9ª:{' '}
                {proposalDraft.setup_discount_pct > 0
                  ? `Fidelidade ${proposalDraft.fidelity_months}m (Subsidiado)`
                  : 'Rescisão padrão (30 dias)'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => rebuildClausesFromYaml()}
              className="px-3.5 py-2 rounded-xl border border-[#DEDEDB] bg-white hover:border-[#171717] text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sincronizar YAML
            </button>
            <button
              type="button"
              onClick={() => setEditingClauses((prev) => !prev)}
              className={`px-3.5 py-2 rounded-xl border text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer ${
                editingClauses
                  ? 'bg-[#101010] text-white border-[#101010]'
                  : 'bg-white text-[#171717] border-[#DEDEDB] hover:border-[#171717]'
              }`}
            >
              {editingClauses ? (
                <Check className="w-3.5 h-3.5 text-[#FF7A00]" />
              ) : (
                <Edit3 className="w-3.5 h-3.5" />
              )}
              {editingClauses ? 'Concluir Edição' : 'Editar Cláusulas'}
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-[#FF7A00] hover:bg-[#E56900] disabled:opacity-60 text-white text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Salvando...' : activeContractId ? 'Atualizar Contrato' : 'Salvar Contrato'}
            </button>
            {activeContractId && (
              <button
                type="button"
                onClick={async () => {
                  if (window.confirm(`Deseja excluir o contrato ${code}?`)) {
                    const deleted = await onDeleteContract(activeContractId, code);
                    if (deleted) {
                      setActiveContractId(undefined);
                      setCode(generateDocumentCode('CTR'));
                    }
                  }
                }}
                className="px-3 py-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Excluir
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-[#101010] hover:bg-neutral-800 text-white text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[#FF7A00]" />
              Exportar PDF
            </button>
          </div>
        </div>

        {linkedContracts.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-display font-bold uppercase text-[10px] tracking-wider text-[#6E6E6E]">
              Versões salvas:
            </span>
            {linkedContracts.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => loadSavedContract(c)}
                className={`px-3 py-1 rounded-full border font-semibold cursor-pointer ${
                  c.id === activeContractId
                    ? 'bg-[#101010] text-white border-[#101010]'
                    : 'bg-[#F7F7F5] text-[#171717] border-[#DEDEDB]'
                }`}
              >
                {c.code} · {c.status}
              </button>
            ))}
          </div>
        )}

        <ContractParametersFields
          code={code}
          status={status}
          contractDate={contractDate}
          dueDay={dueDay}
          warrantyDays={warrantyDays}
          hourlyExtraRate={hourlyExtraRate}
          foro={foro}
          scopeSummary={scopeSummary}
          exclusionsText={exclusionsText}
          onCodeChange={setCode}
          onStatusChange={setStatus}
          onContractDateChange={(v) => {
            setContractDate(v);
            rebuildClausesFromYaml({ contractDate: v });
          }}
          onDueDayChange={(v) => {
            setDueDay(v);
            rebuildClausesFromYaml({ dueDay: v });
          }}
          onWarrantyDaysChange={(v) => {
            setWarrantyDays(v);
            rebuildClausesFromYaml({ warrantyDays: v });
          }}
          onHourlyExtraRateChange={(v) => {
            setHourlyExtraRate(v);
            rebuildClausesFromYaml({ hourlyExtraRate: v });
          }}
          onForoChange={(v) => {
            setForo(v);
            rebuildClausesFromYaml({ foro: v });
          }}
          onScopeSummaryChange={(v) => {
            setScopeSummary(v);
            rebuildClausesFromYaml({ scopeSummary: v });
          }}
          onExclusionsTextChange={(v) => {
            setExclusionsText(v);
            rebuildClausesFromYaml({ exclusionsText: v });
          }}
        />
      </section>

      <ContractDocumentSheet
        company={company}
        client={client}
        code={code}
        proposalCode={proposalDraft.code}
        projectTitle={proposalDraft.title}
        isConsultoria={isConsultoria}
        contractDate={contractDate}
        foro={foro}
        breakdown={breakdown}
        clauses={clauses}
        editingClauses={editingClauses}
        onUpdateParagraph={updateParagraph}
      />
    </div>
  );
}
