import { useEffect, useState } from 'react';
import { FileCheck2, Printer, RefreshCw, Save, Edit3, Check, Trash2 } from 'lucide-react';
import { getServiceLineMeta, pricingConfig } from '../config/loader';
import {
  buildScopeSummaryFromModules,
  getDefaultExclusionsForService,
  renderContractClauses,
} from '../domain/contractEngine';
import { formatDateLongPtBR, generateDocumentCode } from '../domain/formatters';
import type { PricingBreakdown } from '../domain/pricing';
import type {
  ClientRecord,
  CompanySettings,
  ContractRecord,
  ContractStatus,
  RenderedClause,
} from '../types/domain';
import type { ProposalDraft } from './PricingWorkspace';
import { BrandLogo } from './BrandLogo';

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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
          <div>
            <label htmlFor="ctr-code" className="block text-[11px] font-semibold mb-1">
              Código
            </label>
            <input
              id="ctr-code"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
            />
          </div>
          <div>
            <label htmlFor="ctr-status" className="block text-[11px] font-semibold mb-1">
              Status
            </label>
            <select
              id="ctr-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ContractStatus)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB] bg-white focus:outline-none focus:border-[#FF7A00]"
            >
              <option value="draft">Minuta</option>
              <option value="review">Em Revisão</option>
              <option value="signed">Assinado</option>
              <option value="cancelled">Cancelado</option>
            </select>
          </div>
          <div>
            <label htmlFor="ctr-date" className="block text-[11px] font-semibold mb-1">
              Data do Contrato
            </label>
            <input
              id="ctr-date"
              type="date"
              value={contractDate}
              onChange={(e) => {
                setContractDate(e.target.value);
                rebuildClausesFromYaml({ contractDate: e.target.value });
              }}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
            />
          </div>
          <div>
            <label htmlFor="ctr-due" className="block text-[11px] font-semibold mb-1">
              Dia Vencimento
            </label>
            <input
              id="ctr-due"
              type="number"
              min={1}
              max={28}
              value={dueDay}
              onChange={(e) => {
                const v = Number(e.target.value) || 10;
                setDueDay(v);
                rebuildClausesFromYaml({ dueDay: v });
              }}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
            />
          </div>
          <div>
            <label htmlFor="ctr-warranty" className="block text-[11px] font-semibold mb-1">
              Garantia (dias)
            </label>
            <input
              id="ctr-warranty"
              type="number"
              min={0}
              max={365}
              value={warrantyDays}
              onChange={(e) => {
                const v = Number(e.target.value) || 60;
                setWarrantyDays(v);
                rebuildClausesFromYaml({ warrantyDays: v });
              }}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
            />
          </div>
          <div>
            <label htmlFor="ctr-extra-rate" className="block text-[11px] font-semibold mb-1">
              Hora Adicional (R$)
            </label>
            <input
              id="ctr-extra-rate"
              type="number"
              min={0}
              step={10}
              value={hourlyExtraRate}
              onChange={(e) => {
                const v = Number(e.target.value) || 0;
                setHourlyExtraRate(v);
                rebuildClausesFromYaml({ hourlyExtraRate: v });
              }}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="ctr-foro" className="block text-[11px] font-semibold mb-1">
              Comarca / Foro
            </label>
            <input
              id="ctr-foro"
              type="text"
              value={foro}
              onChange={(e) => {
                setForo(e.target.value);
                rebuildClausesFromYaml({ foro: e.target.value });
              }}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
            />
          </div>
          <div>
            <label htmlFor="ctr-scope" className="block text-[11px] font-semibold mb-1">
              Resumo do Escopo (Cláusula 1ª)
            </label>
            <input
              id="ctr-scope"
              type="text"
              value={scopeSummary}
              onChange={(e) => {
                setScopeSummary(e.target.value);
                rebuildClausesFromYaml({ scopeSummary: e.target.value });
              }}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="ctr-exclusions" className="block text-[11px] font-semibold mb-1">
            Exclusões Expressas (Cláusula 1.3)
          </label>
          <textarea
            id="ctr-exclusions"
            rows={2}
            value={exclusionsText}
            onChange={(e) => {
              setExclusionsText(e.target.value);
              rebuildClausesFromYaml({ exclusionsText: e.target.value });
            }}
            className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
          />
        </div>
      </section>

      {/* DOCUMENTO DO CONTRATO (PDF A4 - PADRÃO ABNT NBR 14724 + TIMBRE E RUBRICAS POR PÁGINA) */}
      <article className="print-sheet print-contract-page max-w-4xl mx-auto bg-white border border-[#DEDEDB] rounded-[22px] p-8 md:p-10 shadow-md">
        <table className="print-frame">
          <thead className="print-running-header">
            <tr>
              <td className="print-margin-top">
                <div className="flex justify-between items-center text-[7.5pt] text-[#6E6E6E] border-b border-[#DEDEDB] pb-1.5">
                  <span className="font-display font-extrabold tracking-wider text-[#171717]">
                    {company.trade_name.toUpperCase()}{' '}
                    <span className="text-[#FF7A00]">·</span> CONTRATO {code}
                  </span>
                  <span>
                    {client.name} · Ref. {proposalDraft.code}
                  </span>
                </div>
              </td>
            </tr>
          </thead>

          <tfoot className="print-running-footer">
            <tr>
              <td className="print-margin-bottom">
                <div className="flex justify-between items-center text-[7.5pt] text-[#6E6E6E] border-t border-[#DEDEDB] pt-1.5">
                  <span>
                    {company.trade_name} - Instrumento Particular · Documento Confidencial
                  </span>
                  <span>Rubricas: Contratante ___________ · Contratada ___________</span>
                </div>
              </td>
            </tr>
          </tfoot>

          <tbody className="print-frame-body">
            <tr>
              <td className="print-content-cell">
        <header className="flex items-center justify-between gap-4 pb-3.5 mb-5 print:pb-3 print:mb-4 border-b-2 border-[#171717] break-inside-avoid">
          <BrandLogo variant="light" className="h-10 print:h-9 w-auto" />
          <div className="text-right">
            <div className="text-[10px] print:text-[8.5pt] font-display font-extrabold uppercase tracking-[1.6px] text-[#FF7A00]">
              Instrumento Particular · {code}
            </div>
            <div className="text-[11px] print:text-[8.5pt] text-[#6E6E6E] mt-0.5">
              Ref. Proposta {proposalDraft.code} · {formatDateLongPtBR(contractDate)}
            </div>
          </div>
        </header>

        <div className="text-center mb-5 print:mb-4 break-inside-avoid">
          <h2 className="text-base md:text-lg print:text-[12pt] font-display font-extrabold uppercase tracking-tight text-[#171717]">
            {isConsultoria
              ? 'Contrato de Prestação de Serviços de Consultoria Tributária, Cadastro de Produtos e Gestão'
              : 'Contrato de Desenvolvimento Sob Medida, Implantação e Licenciamento SaaS'}
          </h2>
          <p className="text-xs print:text-[9.5pt] text-[#6E6E6E] mt-1">{proposalDraft.title}</p>
        </div>

        <section className="rounded-xl bg-[#F7F7F5] border border-[#DEDEDB] border-l-4 border-l-[#FF7A00] p-3.5 mb-4 text-xs print:text-[9.5pt] leading-relaxed space-y-2 text-justify break-inside-avoid">
          <p>
            <strong>CONTRATANTE:</strong>{' '}
            <span className="font-semibold text-[#171717]">{client.legal_name || client.name}</span>,
            pessoa jurídica de direito privado, inscrita no CNPJ sob o nº{' '}
            <span className="font-semibold">{client.document || '[CNPJ DA CONTRATANTE]'}</span>, com
            sede na{' '}
            <span className="font-semibold">{client.address || '[ENDEREÇO DA CONTRATANTE]'}</span>,
            neste ato representada na forma de seu contrato social por{' '}
            <span className="font-semibold">
              {client.legal_representative || '[NOME DO REPRESENTANTE LEGAL]'}
            </span>
            , portador(a) do CPF nº{' '}
            <span className="font-semibold">
              {client.representative_cpf || '[CPF DO REPRESENTANTE]'}
            </span>
            .
          </p>
          <p>
            <strong>CONTRATADA:</strong>{' '}
            <span className="font-semibold text-[#171717]">
              {company.legal_name || company.trade_name}
            </span>
            , inscrita no CNPJ sob o nº{' '}
            <span className="font-semibold">{company.document || '[CNPJ DA CONTRATADA]'}</span>, com
            endereço na{' '}
            <span className="font-semibold">{company.address || '[ENDEREÇO DA CONTRATADA]'}</span>,
            representada por{' '}
            <span className="font-semibold">
              {company.legal_representative || '[RESPONSÁVEL LEGAL]'}
            </span>
            , e-mail{' '}
            <span className="font-semibold">{company.contact_email || '[E-MAIL DE CONTATO]'}</span>.
          </p>
        </section>

        <p className="text-xs print:text-[10pt] leading-relaxed text-justify mb-4 text-[#171717]">
          As partes acima qualificadas celebram o presente instrumento particular, que se regerá
          pelas cláusulas e condições a seguir estipuladas:
        </p>

        <div className="space-y-4 print:space-y-3">
          {clauses.map((clause) => (
            <section key={clause.key} className="space-y-2 print:space-y-1.5">
              <h3 className="print-heading text-xs print:text-[10pt] font-display font-extrabold uppercase tracking-wider text-[#171717] border-b border-[#DEDEDB] pb-1 flex items-center gap-2">
                <span className="text-[#FF7A00]">{clause.number}</span>
                <span>- {clause.title}</span>
              </h3>

              {clause.includeModulesTable && breakdown.scopeItems.length > 0 && (
                <div className="my-2">
                  <table className="print-table w-full text-[11px] print:text-[8.5pt] border-collapse table-fixed">
                    <thead>
                      <tr className="bg-[#101010] text-white text-left">
                        <th className="px-2 py-1.5 border border-[#101010] font-display font-bold w-[24%]">
                          Etapa / Módulo
                        </th>
                        <th className="px-2 py-1.5 border border-[#101010] font-display font-bold w-[15%]">
                          Fase
                        </th>
                        <th className="px-2 py-1.5 border border-[#101010] font-display font-bold text-right w-[9%]">
                          Esforço
                        </th>
                        <th className="px-2 py-1.5 border border-[#101010] font-display font-bold w-[52%]">
                          Principais Entregas
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {breakdown.scopeItems.map((item, idx) => (
                        <tr
                          key={item.id}
                          className={idx % 2 === 1 ? 'bg-[#F7F7F5]/60' : 'bg-white'}
                        >
                          <td className="px-2 py-1.5 border border-[#DEDEDB] font-semibold text-[#171717] align-top">
                            <span className="text-[#FF7A00] font-bold mr-1">
                              {String(idx + 1).padStart(2, '0')}.
                            </span>
                            {item.code} - {item.name}
                          </td>
                          <td className="px-2 py-1.5 border border-[#DEDEDB] text-[#6E6E6E] align-top">
                            {item.phase}
                          </td>
                          <td className="px-2 py-1.5 border border-[#DEDEDB] text-right font-semibold tabular-nums align-top">
                            {item.hours}h
                          </td>
                          <td className="px-2 py-1.5 border border-[#DEDEDB] text-justify leading-snug align-top">
                            {item.description}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {clause.paragraphs.map((paragraph, pIdx) =>
                editingClauses ? (
                  <textarea
                    key={`${clause.key}-${pIdx}`}
                    rows={3}
                    value={paragraph}
                    onChange={(e) => updateParagraph(clause.key, pIdx, e.target.value)}
                    className="no-print w-full p-2.5 text-xs rounded-lg border border-[#FF7A00]/50 bg-[#FFF3E8]/30 focus:outline-none focus:border-[#FF7A00]"
                  />
                ) : (
                  <p
                    key={`${clause.key}-${pIdx}`}
                    className="text-xs print:text-[10pt] leading-relaxed print:leading-[1.42] text-justify text-[#171717]"
                  >
                    {paragraph}
                  </p>
                ),
              )}
            </section>
          ))}
        </div>

        {/* Fechamento e Assinaturas agrupados para evitar folha órfã */}
        <div className="break-inside-avoid mt-6 print:mt-5">
          <p className="text-xs print:text-[10pt] leading-relaxed text-justify text-[#171717]">
            E, por estarem justas e contratadas, as partes assinam o presente instrumento em 2
            (duas) vias de igual teor e forma (ou por assinatura eletrônica com validade jurídica),
            na presença das testemunhas abaixo.
          </p>

          <p className="text-xs print:text-[10pt] text-right font-semibold mt-3 text-[#171717]">
            {foro || '[CIDADE/UF]'}, {formatDateLongPtBR(contractDate)}.
          </p>

          <div className="grid grid-cols-2 gap-8 mt-9 print:mt-8 text-center text-xs print:text-[9pt]">
            <div>
              <div className="border-t border-[#171717] pt-1.5 font-bold">
                {client.legal_name || client.name}
              </div>
              <div className="text-[#FF7A00] font-display font-bold text-[10px] uppercase tracking-wider">
                Contratante
              </div>
              <div className="text-[10.5px] text-[#6E6E6E]">CNPJ: {client.document || '-'}</div>
            </div>
            <div>
              <div className="border-t border-[#171717] pt-1.5 font-bold">
                {company.legal_name || company.trade_name}
              </div>
              <div className="text-[#FF7A00] font-display font-bold text-[10px] uppercase tracking-wider">
                Contratada
              </div>
              <div className="text-[10.5px] text-[#6E6E6E]">CNPJ: {company.document || '-'}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 mt-7 print:mt-6 text-center text-[11px] print:text-[8.5pt] text-[#6E6E6E]">
            <div>
              <div className="border-t border-[#DEDEDB] pt-1.5 font-semibold text-[#171717]">
                Testemunha 1
              </div>
              <div>Nome: ____________________________</div>
              <div>CPF: _____________________________</div>
            </div>
            <div>
              <div className="border-t border-[#DEDEDB] pt-1.5 font-semibold text-[#171717]">
                Testemunha 2
              </div>
              <div>Nome: ____________________________</div>
              <div>CPF: _____________________________</div>
            </div>
          </div>
        </div>
              </td>
            </tr>
          </tbody>
        </table>
      </article>
    </div>
  );
}
