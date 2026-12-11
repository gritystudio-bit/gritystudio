import { useState, type FormEvent } from 'react';
import { FolderPlus, Sparkles, X } from 'lucide-react';
import { brandConfig } from '../../config/loader';
import { projectsConfig } from '../../config/extendedLoader';
import { formatCurrency, generateDocumentCode } from '../../domain/formatters';
import { addDaysIso, todayIsoDate } from '../../domain/projectMetrics';
import type {
  ClientRecord,
  ProjectRecord,
  ProjectStatus,
  ProposalRecord,
  ServiceLine,
  UpsertProjectInput,
} from '../../types/domain';

interface ProjectFormModalProps {
  clients: ClientRecord[];
  proposals: ProposalRecord[];
  initialProject: ProjectRecord | null;
  defaultClientId: string;
  defaultManagerName: string;
  saving: boolean;
  onClose: () => void;
  onSave: (input: UpsertProjectInput) => Promise<void>;
  onCreateFromProposal: (proposal: ProposalRecord) => Promise<void>;
}

export function ProjectFormModal({
  clients,
  proposals,
  initialProject,
  defaultClientId,
  defaultManagerName,
  saving,
  onClose,
  onSave,
  onCreateFromProposal,
}: ProjectFormModalProps) {
  const startDefault = todayIsoDate();
  const [mode, setMode] = useState<'manual' | 'proposal'>('manual');
  const [selectedProposalId, setSelectedProposalId] = useState(proposals[0]?.id ?? '');

  const [code, setCode] = useState(
    initialProject?.code ?? generateDocumentCode(projectsConfig.defaults.codePrefix),
  );
  const [clientId, setClientId] = useState(
    initialProject?.client_id ?? defaultClientId ?? clients[0]?.id ?? '',
  );
  const [serviceLine, setServiceLine] = useState<ServiceLine>(
    initialProject?.service_line ?? 'dev_saas',
  );
  const [name, setName] = useState(initialProject?.name ?? '');
  const [description, setDescription] = useState(initialProject?.description ?? '');
  const [status, setStatus] = useState<ProjectStatus>(initialProject?.status ?? 'active');
  const [startDate, setStartDate] = useState(initialProject?.start_date ?? startDefault);
  const [dueDate, setDueDate] = useState(
    initialProject?.due_date ?? addDaysIso(startDefault, projectsConfig.defaults.durationDays),
  );
  const [budgetRevenue, setBudgetRevenue] = useState(initialProject?.budget_revenue ?? 0);
  const [budgetCost, setBudgetCost] = useState(initialProject?.budget_cost ?? 0);
  const [budgetHours, setBudgetHours] = useState(initialProject?.budget_hours ?? 0);
  const [defaultHourlyCost, setDefaultHourlyCost] = useState(
    initialProject?.default_hourly_cost ?? projectsConfig.defaults.hourlyCostRate,
  );
  const [managerName, setManagerName] = useState(
    initialProject?.manager_name ?? defaultManagerName,
  );
  const [notes, setNotes] = useState(initialProject?.notes ?? '');

  const selectedProposal = proposals.find((p) => p.id === selectedProposalId) ?? null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode === 'proposal' && !initialProject) {
      if (!selectedProposal) return;
      await onCreateFromProposal(selectedProposal);
      return;
    }

    await onSave({
      id: initialProject?.id,
      code,
      client_id: clientId,
      proposal_id: initialProject?.proposal_id ?? null,
      contract_id: initialProject?.contract_id ?? null,
      service_line: serviceLine,
      name,
      description,
      status,
      start_date: startDate,
      due_date: dueDate,
      budget_revenue: budgetRevenue,
      budget_cost: budgetCost,
      budget_hours: budgetHours,
      default_hourly_cost: defaultHourlyCost,
      manager_name: managerName,
      notes,
    });
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#DEDEDB] shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-[#101010] text-white px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <div className="flex items-center gap-2.5">
            <FolderPlus className="w-4 h-4 text-[#FF7A00]" />
            <h2 className="font-display font-extrabold text-sm">
              {initialProject ? `Editar Projeto (${initialProject.code})` : 'Novo Projeto'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-neutral-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {!initialProject && proposals.length > 0 && (
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F7F7F5] border border-[#DEDEDB]">
              <button
                type="button"
                onClick={() => setMode('manual')}
                className={`py-2 px-3 rounded-lg text-xs font-display font-bold transition cursor-pointer ${
                  mode === 'manual'
                    ? 'bg-[#101010] text-white'
                    : 'text-[#6E6E6E] hover:text-[#171717]'
                }`}
              >
                Criar manualmente
              </button>
              <button
                type="button"
                onClick={() => setMode('proposal')}
                className={`py-2 px-3 rounded-lg text-xs font-display font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  mode === 'proposal'
                    ? 'bg-[#FF7A00] text-white'
                    : 'text-[#6E6E6E] hover:text-[#171717]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Importar de Proposta
              </button>
            </div>
          )}

          {mode === 'proposal' && !initialProject ? (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#171717] mb-1.5">
                  Selecione a proposta comercial
                </label>
                <select
                  value={selectedProposalId}
                  onChange={(e) => setSelectedProposalId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#DEDEDB] bg-white"
                >
                  {proposals.map((prop) => {
                    const cli = clients.find((c) => c.id === prop.client_id);
                    return (
                      <option key={prop.id} value={prop.id}>
                        {prop.code} - {cli?.name ?? 'Cliente'} - {prop.title}
                      </option>
                    );
                  })}
                </select>
              </div>

              {selectedProposal && (
                <div className="rounded-xl bg-[#FFF3E8] border border-[#FF7A00]/30 p-4 space-y-2 text-xs text-[#171717]">
                  <div className="font-display font-bold text-sm">
                    Resumo que será importado automaticamente
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                    <div>
                      <span className="text-[#6E6E6E] block">Receita Orçada</span>
                      <strong>{formatCurrency(selectedProposal.final_setup_price)}</strong>
                    </div>
                    <div>
                      <span className="text-[#6E6E6E] block">Custo Base</span>
                      <strong>{formatCurrency(selectedProposal.base_setup_cost)}</strong>
                    </div>
                    <div>
                      <span className="text-[#6E6E6E] block">Horas Vendidas</span>
                      <strong>{selectedProposal.total_dev_hours}h</strong>
                    </div>
                    <div>
                      <span className="text-[#6E6E6E] block">Tarefas do Escopo</span>
                      <strong>{selectedProposal.scope_items.length} atividades</strong>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#171717] mb-1">Cliente *</label>
                <select
                  required
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB] bg-white"
                >
                  {clients.map((cli) => (
                    <option key={cli.id} value={cli.id}>
                      {cli.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#171717] mb-1">Código</label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#171717] mb-1">
                  Nome do Projeto *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Implantação Portal SaaS ou Revisão Fiscal IBS/CBS"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#171717] mb-1">Frente</label>
                <select
                  value={serviceLine}
                  onChange={(e) => setServiceLine(e.target.value as ServiceLine)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB] bg-white"
                >
                  {brandConfig.serviceLines.map((line) => (
                    <option key={line.id} value={line.id}>
                      {line.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#171717] mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB] bg-white"
                >
                  {projectsConfig.projectStatuses.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#171717] mb-1">Início</label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#171717] mb-1">Previsão Fim</label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#171717] mb-1">
                  Receita Contratada (R$)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={budgetRevenue}
                  onChange={(e) => setBudgetRevenue(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#171717] mb-1">
                  Custo Orçado (R$)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={budgetCost}
                  onChange={(e) => setBudgetCost(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#171717] mb-1">
                  Horas Vendidas (h)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={budgetHours}
                  onChange={(e) => setBudgetHours(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#171717] mb-1">
                  Custo/Hora Interno (R$/h)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={defaultHourlyCost}
                  onChange={(e) => setDefaultHourlyCost(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#171717] mb-1">
                  Gestor / Responsável
                </label>
                <input
                  type="text"
                  value={managerName}
                  onChange={(e) => setManagerName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#171717] mb-1">Descrição</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#171717] mb-1">
                  Observações internas
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB]"
                />
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-[#DEDEDB] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#DEDEDB] text-xs font-display font-bold text-[#6E6E6E] hover:text-[#171717] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || (mode === 'manual' && !clientId)}
              className="px-5 py-2.5 rounded-xl bg-[#FF7A00] hover:bg-[#E56900] disabled:opacity-50 text-white text-xs font-display font-bold cursor-pointer"
            >
              {saving
                ? 'Salvando...'
                : mode === 'proposal' && !initialProject
                  ? 'Gerar Projeto e Tarefas'
                  : initialProject
                    ? 'Salvar Alterações'
                    : 'Criar Projeto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
