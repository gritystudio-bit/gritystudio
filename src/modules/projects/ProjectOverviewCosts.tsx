import { useState, type FormEvent } from 'react';
import { DollarSign, Plus, Trash2, TrendingUp, AlertTriangle, Clock } from 'lucide-react';
import { projectsConfig } from '../../config/extendedLoader';
import { formatCurrency, formatPercent } from '../../domain/formatters';
import {
  getProjectMarginHealth,
  todayIsoDate,
  type ClientCostAggregate,
} from '../../domain/projectMetrics';
import type {
  CostCategory,
  CostType,
  ProjectCostRecord,
  ProjectFinancialSummary,
  ProjectRecord,
  ProjectTaskRecord,
  UpsertCostInput,
} from '../../types/domain';

interface ProjectOverviewCostsProps {
  project: ProjectRecord;
  summary: ProjectFinancialSummary;
  clientAggregates: ClientCostAggregate[];
  projectTasks: ProjectTaskRecord[];
  projectCosts: ProjectCostRecord[];
  savingCost: boolean;
  onSaveCost: (input: UpsertCostInput) => Promise<void>;
  onDeleteCost: (cost: ProjectCostRecord) => Promise<void>;
}

export function ProjectOverviewCosts({
  project,
  summary,
  clientAggregates,
  projectTasks,
  projectCosts,
  savingCost,
  onSaveCost,
  onDeleteCost,
}: ProjectOverviewCostsProps) {
  const [description, setDescription] = useState('');
  const [costType, setCostType] = useState<CostType>('actual');
  const [category, setCategory] = useState<CostCategory>('infra');
  const [taskId, setTaskId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [unitCost, setUnitCost] = useState(0);
  const [incurredDate, setIncurredDate] = useState(todayIsoDate());
  const [isBillable, setIsBillable] = useState(false);
  const [notes, setNotes] = useState('');

  const marginHealth = getProjectMarginHealth(summary.realMarginPct);
  const marginBadge =
    marginHealth === 'healthy'
      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
      : marginHealth === 'warning'
        ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
        : 'bg-red-500/20 text-red-300 border-red-500/30';

  const categoryLabelMap = new Map(projectsConfig.costCategories.map((c) => [c.id, c.label]));

  async function handleAddCost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!description.trim()) return;
    await onSaveCost({
      project_id: project.id,
      client_id: project.client_id,
      task_id: taskId || null,
      cost_type: costType,
      category,
      description,
      quantity,
      unit_cost: unitCost,
      incurred_date: incurredDate,
      is_billable: isBillable,
      notes,
    });
    setDescription('');
    setQuantity(1);
    setUnitCost(0);
    setNotes('');
    setTaskId('');
  }

  return (
    <div className="space-y-6">
      {/* KPIs financeiros do projeto selecionado */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#101010] text-white p-5 border border-white/10">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-neutral-400">
            <span>Receita Orçada</span>
            <DollarSign className="w-4 h-4 text-[#FF7A00]" />
          </div>
          <div className="mt-2 font-display font-extrabold text-2xl text-white">
            {formatCurrency(summary.budgetRevenue)}
          </div>
          <div className="mt-2 inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-bold">
            <span className={`px-2 py-0.5 rounded-full border ${marginBadge}`}>
              Margem Real: {formatPercent(summary.realMarginPct)}
            </span>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-[#DEDEDB]">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#6E6E6E]">
            <span>Custo Real Total</span>
            <TrendingUp className="w-4 h-4 text-[#FF7A00]" />
          </div>
          <div className="mt-2 font-display font-extrabold text-2xl text-[#171717]">
            {formatCurrency(summary.totalActualCost)}
          </div>
          <p className="mt-1.5 text-[11px] text-[#6E6E6E]">
            Horas: <strong>{formatCurrency(summary.laborActualCost)}</strong> + Despesas:{' '}
            <strong>{formatCurrency(summary.actualManualCost)}</strong>
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-[#DEDEDB]">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#6E6E6E]">
            <span>Horas Apontadas</span>
            <Clock className="w-4 h-4 text-[#FF7A00]" />
          </div>
          <div className="mt-2 font-display font-extrabold text-2xl text-[#171717]">
            {summary.actualHours}h{' '}
            <span className="text-sm font-semibold text-[#6E6E6E]">
              / {summary.budgetHours || summary.estimatedHours}h
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-[#6E6E6E]">
            Custo/hora padrão: <strong>{formatCurrency(project.default_hourly_cost)}/h</strong>
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-[#DEDEDB]">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#6E6E6E]">
            <span>Entregas e Prazos</span>
            <AlertTriangle
              className={`w-4 h-4 ${summary.overdueTasks > 0 ? 'text-red-600' : 'text-emerald-600'}`}
            />
          </div>
          <div className="mt-2 font-display font-extrabold text-2xl text-[#171717]">
            {summary.completedTasks} / {summary.totalTasks}
          </div>
          <p className="mt-1.5 text-[11px] text-[#6E6E6E]">
            {summary.overdueTasks > 0 ? (
              <span className="text-red-700 font-bold">
                {summary.overdueTasks} tarefa(s) em atraso
              </span>
            ) : (
              <span className="text-emerald-700 font-semibold">Cronograma em dia</span>
            )}
          </p>
        </div>
      </div>

      {/* Lançamento + Lista de Custos do Projeto */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleAddCost}
          className="lg:col-span-5 rounded-2xl bg-white border border-[#DEDEDB] p-5 space-y-3.5"
        >
          <div>
            <span className="text-[10px] font-display font-extrabold uppercase tracking-[1.8px] text-[#FF7A00]">
              Lançamento Financeiro
            </span>
            <h3 className="font-display font-bold text-base text-[#171717]">
              Registrar Custo no Projeto
            </h3>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#171717] mb-1">Descrição *</label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex: Servidor nuvem, licença API, consultoria externa"
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#171717] mb-1">Tipo</label>
              <select
                value={costType}
                onChange={(e) => setCostType(e.target.value as CostType)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB] bg-white"
              >
                {projectsConfig.costTypes.map((ct) => (
                  <option key={ct.id} value={ct.id}>
                    {ct.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#171717] mb-1">Categoria</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CostCategory)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB] bg-white"
              >
                {projectsConfig.costCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#171717] mb-1">Qtd</label>
              <input
                type="number"
                min={0}
                step="0.5"
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#171717] mb-1">
                Valor Unit. (R$)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={unitCost}
                onChange={(e) => setUnitCost(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#171717] mb-1">Data</label>
              <input
                type="date"
                value={incurredDate}
                onChange={(e) => setIncurredDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#171717] mb-1">
              Tarefa vinculada (opcional)
            </label>
            <select
              value={taskId}
              onChange={(e) => setTaskId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB] bg-white"
            >
              <option value="">Custo geral do projeto</option>
              {projectTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.phase} - {t.title}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2 text-xs text-[#171717] cursor-pointer">
            <input
              type="checkbox"
              checked={isBillable}
              onChange={(e) => setIsBillable(e.target.checked)}
              className="accent-[#FF7A00]"
            />
            Custo reembolsável pelo cliente
          </label>

          <button
            type="submit"
            disabled={savingCost}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#FF7A00] hover:bg-[#E56900] disabled:opacity-50 text-white text-xs font-display font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {savingCost
              ? 'Salvando...'
              : `Adicionar Custo (${formatCurrency(quantity * unitCost)})`}
          </button>
        </form>

        <div className="lg:col-span-7 rounded-2xl bg-white border border-[#DEDEDB] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-[10px] font-display font-extrabold uppercase tracking-[1.8px] text-[#FF7A00]">
                Extrato de Custos
              </span>
              <h3 className="font-display font-bold text-base text-[#171717]">
                Lançamentos do Projeto ({projectCosts.length})
              </h3>
            </div>
            <span className="text-xs text-[#6E6E6E]">
              Reembolsável: <strong>{formatCurrency(summary.billableCost)}</strong>
            </span>
          </div>

          {projectCosts.length === 0 ? (
            <div className="rounded-xl bg-[#F7F7F5] border border-dashed border-[#DEDEDB] p-8 text-center text-xs text-[#6E6E6E]">
              Nenhum custo extra lançado ainda. As horas apontadas nas tarefas já entram
              automaticamente no custo de mão de obra ({formatCurrency(summary.laborActualCost)}).
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#DEDEDB] text-left text-[#6E6E6E]">
                    <th className="py-2 pr-3">Data</th>
                    <th className="py-2 pr-3">Descrição</th>
                    <th className="py-2 pr-3">Categoria</th>
                    <th className="py-2 pr-3 text-right">Total</th>
                    <th className="py-2 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DEDEDB]/70">
                  {projectCosts.map((cost) => (
                    <tr key={cost.id}>
                      <td className="py-2.5 pr-3 whitespace-nowrap text-[#6E6E6E]">
                        {cost.incurred_date}
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="font-semibold text-[#171717]">{cost.description}</div>
                        <div className="text-[11px] text-[#6E6E6E]">
                          {cost.cost_type === 'planned' ? 'Planejado' : 'Realizado'} ·{' '}
                          {cost.quantity} × {formatCurrency(cost.unit_cost)}
                          {cost.is_billable ? ' · Reembolsável' : ''}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 text-[#6E6E6E]">
                        {categoryLabelMap.get(cost.category) ?? cost.category}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-display font-bold text-[#171717]">
                        {formatCurrency(cost.total_cost)}
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => void onDeleteCost(cost)}
                          title="Excluir lançamento"
                          className="p-1.5 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Consolidação de Custos por Cliente (todas as empresas liberadas) */}
      <div className="rounded-2xl bg-white border border-[#DEDEDB] p-5">
        <div className="mb-4">
          <span className="text-[10px] font-display font-extrabold uppercase tracking-[1.8px] text-[#FF7A00]">
            Visão Consolidada por Empresa
          </span>
          <h3 className="font-display font-bold text-base text-[#171717]">
            Custos e Rentabilidade por Cliente
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#DEDEDB] text-left text-[#6E6E6E]">
                <th className="py-2 pr-3">Cliente</th>
                <th className="py-2 pr-3 text-center">Projetos</th>
                <th className="py-2 pr-3 text-right">Receita Orçada</th>
                <th className="py-2 pr-3 text-right">Custo Horas</th>
                <th className="py-2 pr-3 text-right">Despesas</th>
                <th className="py-2 pr-3 text-right">Custo Total</th>
                <th className="py-2 pr-3 text-right">Resultado</th>
                <th className="py-2 text-right">Margem Real</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DEDEDB]/70">
              {clientAggregates.map((row) => (
                <tr key={row.clientId}>
                  <td className="py-2.5 pr-3 font-semibold text-[#171717]">{row.clientName}</td>
                  <td className="py-2.5 pr-3 text-center">{row.projectsCount}</td>
                  <td className="py-2.5 pr-3 text-right">{formatCurrency(row.budgetRevenue)}</td>
                  <td className="py-2.5 pr-3 text-right text-[#6E6E6E]">
                    {formatCurrency(row.laborActualCost)} ({row.actualHours}h)
                  </td>
                  <td className="py-2.5 pr-3 text-right text-[#6E6E6E]">
                    {formatCurrency(row.manualActualCost)}
                  </td>
                  <td className="py-2.5 pr-3 text-right font-bold text-[#171717]">
                    {formatCurrency(row.totalActualCost)}
                  </td>
                  <td
                    className={`py-2.5 pr-3 text-right font-bold ${
                      row.realProfit >= 0 ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {formatCurrency(row.realProfit)}
                  </td>
                  <td className="py-2.5 text-right font-display font-extrabold">
                    {formatPercent(row.realMarginPct)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
