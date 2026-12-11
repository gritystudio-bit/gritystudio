import { useState } from 'react';
import { GitBranch, Layers, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  catalogModuleToScopeItem,
  getCatalogModulesByService,
  type PricingBreakdown,
} from '../domain/pricing';
import type { ScopeItem, ServiceLine } from '../types/domain';
import { ScopeCatalogView } from './scope/ScopeCatalogView';
import { ScopeTimelineFlowView } from './scope/ScopeTimelineFlowView';

interface ScopeFlowEditorProps {
  serviceLine: ServiceLine;
  scopeItems: ScopeItem[];
  extraDevHours: number;
  hourlyRate: number;
  deliveryWeeks: number;
  breakdown: PricingBreakdown;
  onScopeItemsChange: (items: ScopeItem[]) => void;
  onExtraHoursChange: (hours: number) => void;
  onHourlyRateChange: (rate: number) => void;
}

const NEW_PHASE_SENTINEL = '__NEW_PHASE__';

export function ScopeFlowEditor({
  serviceLine,
  scopeItems,
  extraDevHours,
  hourlyRate,
  deliveryWeeks,
  breakdown,
  onScopeItemsChange,
  onExtraHoursChange,
  onHourlyRateChange,
}: ScopeFlowEditorProps) {
  const [viewMode, setViewMode] = useState<'catalog' | 'flow'>('catalog');
  const [showActivityForm, setShowActivityForm] = useState(false);

  const availableCatalog = getCatalogModulesByService(serviceLine);
  const catalogByCode = new Map(availableCatalog.map((m) => [m.code, m]));

  const existingPhases = Array.from(
    new Set([
      ...availableCatalog.map((m) => m.phase),
      ...scopeItems.map((i) => i.phase).filter(Boolean),
    ]),
  );

  const defaultPhaseName =
    existingPhases[0] ??
    (serviceLine === 'consultoria'
      ? '1. Consultoria Tributária'
      : 'Fase 1 · Discovery & Arquitetura');

  const [customCode, setCustomCode] = useState('');
  const [customName, setCustomName] = useState('');
  const [selectedPhaseOption, setSelectedPhaseOption] = useState(defaultPhaseName);
  const [newPhaseInput, setNewPhaseInput] = useState('');
  const [customHours, setCustomHours] = useState(8);
  const [customPriceMode, setCustomPriceMode] = useState<'hourly_cost' | 'fixed_table'>(
    serviceLine === 'consultoria' ? 'fixed_table' : 'hourly_cost',
  );
  const [customUnitPrice, setCustomUnitPrice] = useState(1500);
  const [customDesc, setCustomDesc] = useState('');

  function openNewActivityForPhase(phase?: string) {
    const targetPhase =
      phase ??
      (existingPhases.includes(selectedPhaseOption) ? selectedPhaseOption : defaultPhaseName);
    setSelectedPhaseOption(targetPhase);
    setNewPhaseInput('');
    setShowActivityForm(true);
  }

  function insertItemGroupedByPhase(items: ScopeItem[], newItem: ScopeItem): ScopeItem[] {
    let lastSamePhaseIdx = -1;
    items.forEach((item, idx) => {
      if (item.phase === newItem.phase) lastSamePhaseIdx = idx;
    });
    if (lastSamePhaseIdx >= 0) {
      const copy = [...items];
      copy.splice(lastSamePhaseIdx + 1, 0, newItem);
      return copy;
    }
    return [...items, newItem];
  }

  function toggleCatalogModule(code: string) {
    if (scopeItems.some((item) => item.code === code)) {
      onScopeItemsChange(scopeItems.filter((item) => item.code !== code));
      return;
    }
    const found = catalogByCode.get(code);
    if (!found) return;
    onScopeItemsChange(insertItemGroupedByPhase(scopeItems, catalogModuleToScopeItem(found)));
  }

  function updateItem(id: string, patch: Partial<ScopeItem>) {
    onScopeItemsChange(scopeItems.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  function applyTierToItem(itemId: string, modCode: string, tierLabel: string) {
    const mod = catalogByCode.get(modCode);
    const tier = mod?.tiers?.find((t) => t.label === tierLabel);
    if (!tier) return;
    updateItem(itemId, {
      selectedTierLabel: tier.label,
      unitPrice: tier.unitPrice,
      hours: tier.suggestedHours,
      defaultHours: tier.suggestedHours,
    });
  }

  function removeItem(id: string) {
    onScopeItemsChange(scopeItems.filter((item) => item.id !== id));
  }

  function moveItem(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= scopeItems.length) return;
    const copy = [...scopeItems];
    const current = copy[index];
    const swap = copy[target];
    if (!current || !swap) return;
    copy[index] = swap;
    copy[target] = current;
    onScopeItemsChange(copy);
  }

  function handleAddCustomActivity() {
    const cleanName = customName.trim();
    if (!cleanName) return;
    const targetPhase =
      selectedPhaseOption === NEW_PHASE_SENTINEL
        ? newPhaseInput.trim() || defaultPhaseName
        : selectedPhaseOption || defaultPhaseName;
    const prefix = serviceLine === 'consultoria' ? 'CA' : 'SA';
    const nextNum = scopeItems.filter((i) => i.source === 'custom').length + 1;
    const code = customCode.trim().toUpperCase() || `${prefix}${nextNum}`;
    const hours = Math.max(0, Number(customHours) || 0);

    const newItem: ScopeItem = {
      id: `custom-${Date.now()}`,
      code,
      name: cleanName,
      phase: targetPhase,
      category: 'Personalizada',
      hours,
      defaultHours: hours,
      description:
        customDesc.trim() || 'Atividade específica conforme escopo alinhado com o cliente.',
      source: 'custom',
      pricingMode: customPriceMode,
      unitPrice: customPriceMode === 'fixed_table' ? Math.max(0, customUnitPrice) : undefined,
    };

    onScopeItemsChange(insertItemGroupedByPhase(scopeItems, newItem));
    setCustomCode('');
    setCustomName('');
    setCustomHours(8);
    setCustomDesc('');
    setNewPhaseInput('');
    setShowActivityForm(false);
  }

  return (
    <section className="bg-white border border-[#DEDEDB] rounded-2xl p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#DEDEDB]">
        <div>
          <div className="text-[10px] font-display font-extrabold uppercase tracking-[1.8px] text-[#FF7A00]">
            01 · Etapas &amp; Atividades Dinâmicas (
            {serviceLine === 'consultoria' ? 'Tabela ASSCON 2026' : 'Dev SaaS'})
          </div>
          <h2 className="text-base font-display font-extrabold text-[#171717] mt-0.5 flex items-center gap-2">
            {viewMode === 'flow' ? (
              <GitBranch className="w-4 h-4 text-[#FF7A00]" />
            ) : (
              <Layers className="w-4 h-4 text-[#FF7A00]" />
            )}
            Escopo, Horas Editáveis &amp; Fluxo de Etapas
          </h2>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[#F7F7F5] border border-[#DEDEDB]">
          <button
            type="button"
            onClick={() => setViewMode('catalog')}
            className={`px-3 py-1.5 rounded-lg text-xs font-display font-bold flex items-center gap-1.5 transition cursor-pointer ${
              viewMode === 'catalog'
                ? 'bg-[#101010] text-white'
                : 'text-[#6E6E6E] hover:text-[#171717]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Catálogo &amp; Faixas
          </button>
          <button
            type="button"
            onClick={() => setViewMode('flow')}
            className={`px-3 py-1.5 rounded-lg text-xs font-display font-bold flex items-center gap-1.5 transition cursor-pointer ${
              viewMode === 'flow'
                ? 'bg-[#FF7A00] text-white'
                : 'text-[#6E6E6E] hover:text-[#171717]'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            Visualizar em Fluxo
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#F7F7F5] border border-[#DEDEDB] rounded-xl px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-3 tabular-nums">
          <span className="font-semibold text-[#171717]">
            {scopeItems.length} {scopeItems.length === 1 ? 'atividade ativa' : 'atividades ativas'}
          </span>
          <span className="text-[#DEDEDB]">|</span>
          <span className="font-display font-bold text-[#FF7A00]">
            {breakdown.moduleHours}h estimadas
          </span>
          {breakdown.hoursDeltaVsDefault !== 0 && (
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                breakdown.hoursDeltaVsDefault < 0
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border border-amber-200'
              }`}
            >
              {breakdown.hoursDeltaVsDefault > 0 ? '+' : ''}
              {breakdown.hoursDeltaVsDefault}h vs padrão
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {breakdown.hoursDeltaVsDefault !== 0 && (
            <button
              type="button"
              onClick={() =>
                onScopeItemsChange(scopeItems.map((i) => ({ ...i, hours: i.defaultHours })))
              }
              className="text-[11px] font-semibold text-[#6E6E6E] hover:text-[#171717] flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Restaurar horas
            </button>
          )}
          {scopeItems.length > 0 && (
            <button
              type="button"
              onClick={() => onScopeItemsChange([])}
              className="text-[11px] font-semibold text-red-600 hover:text-red-800 flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              Zerar
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              showActivityForm ? setShowActivityForm(false) : openNewActivityForPhase()
            }
            className="px-2.5 py-1 rounded-lg bg-[#101010] hover:bg-neutral-800 text-white text-[11px] font-display font-bold flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3 h-3 text-[#FF7A00]" />
            Nova Atividade
          </button>
        </div>
      </div>

      {showActivityForm && (
        <div className="rounded-xl bg-[#FFF3E8]/60 border border-[#FF7A00]/40 p-4 space-y-3">
          <div className="text-xs font-display font-bold text-[#171717]">
            Incluir Nova Atividade em uma Etapa
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-6">
              <label className="block text-[11px] font-semibold mb-1">
                Etapa / Fase de Destino *
              </label>
              <select
                value={selectedPhaseOption}
                onChange={(e) => setSelectedPhaseOption(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DEDEDB] bg-white focus:outline-none focus:border-[#FF7A00]"
              >
                {existingPhases.map((phase) => (
                  <option key={phase} value={phase}>
                    {phase}
                  </option>
                ))}
                <option value={NEW_PHASE_SENTINEL}>+ Criar nova etapa/fase...</option>
              </select>
            </div>
            {selectedPhaseOption === NEW_PHASE_SENTINEL ? (
              <div className="sm:col-span-6">
                <label className="block text-[11px] font-semibold mb-1">
                  Nome da Nova Etapa/Fase *
                </label>
                <input
                  type="text"
                  value={newPhaseInput}
                  onChange={(e) => setNewPhaseInput(e.target.value)}
                  placeholder="Ex: Fase 5 · Pós-Go-Live"
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DEDEDB] bg-white"
                />
              </div>
            ) : (
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold mb-1">Código</label>
                <input
                  type="text"
                  value={customCode}
                  onChange={(e) => setCustomCode(e.target.value)}
                  placeholder={serviceLine === 'consultoria' ? 'CA1' : 'SA1'}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DEDEDB] bg-white"
                />
              </div>
            )}
            <div
              className={
                selectedPhaseOption === NEW_PHASE_SENTINEL ? 'sm:col-span-8' : 'sm:col-span-4'
              }
            >
              <label className="block text-[11px] font-semibold mb-1">Horas Estimadas (h)</label>
              <input
                type="number"
                min={0}
                step={0.5}
                value={customHours}
                onChange={(e) => setCustomHours(Number(e.target.value) || 0)}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DEDEDB] bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-6">
              <label className="block text-[11px] font-semibold mb-1">Nome da Atividade *</label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Ex: Controle específico de cheques e baixas parciais"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DEDEDB] bg-white"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block text-[11px] font-semibold mb-1">Precificação</label>
              <select
                value={customPriceMode}
                onChange={(e) =>
                  setCustomPriceMode(
                    e.target.value === 'fixed_table' ? 'fixed_table' : 'hourly_cost',
                  )
                }
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DEDEDB] bg-white"
              >
                <option value="hourly_cost">Horas × valor/hora (mark-up)</option>
                <option value="fixed_table">Valor fechado (R$)</option>
              </select>
            </div>
            {customPriceMode === 'fixed_table' && (
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold mb-1">Valor (R$)</label>
                <input
                  type="number"
                  min={0}
                  step={50}
                  value={customUnitPrice}
                  onChange={(e) => setCustomUnitPrice(Number(e.target.value) || 0)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DEDEDB] bg-white"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-semibold mb-1">
              Descrição da entrega (vai para Proposta PDF e Cláusula 2ª)
            </label>
            <input
              type="text"
              value={customDesc}
              onChange={(e) => setCustomDesc(e.target.value)}
              placeholder="Descreva objetivamente o que será entregue nesta atividade..."
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DEDEDB] bg-white"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowActivityForm(false)}
              className="px-3 py-1.5 rounded-lg border border-[#DEDEDB] bg-white text-xs font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleAddCustomActivity}
              disabled={
                !customName.trim() ||
                (selectedPhaseOption === NEW_PHASE_SENTINEL && !newPhaseInput.trim())
              }
              className="px-4 py-1.5 rounded-lg bg-[#FF7A00] hover:bg-[#E56900] disabled:opacity-50 text-white text-xs font-display font-bold cursor-pointer"
            >
              Adicionar Atividade na Etapa
            </button>
          </div>
        </div>
      )}

      {viewMode === 'catalog' ? (
        <ScopeCatalogView
          existingPhases={existingPhases}
          availableCatalog={availableCatalog}
          scopeItems={scopeItems}
          onOpenNewActivityForPhase={openNewActivityForPhase}
          onToggleCatalogModule={toggleCatalogModule}
          onUpdateItem={updateItem}
          onApplyTierToItem={applyTierToItem}
          onRemoveItem={removeItem}
        />
      ) : (
        <ScopeTimelineFlowView
          scopeItems={scopeItems}
          hourlyRate={hourlyRate}
          deliveryWeeks={deliveryWeeks}
          breakdown={breakdown}
          onUpdateItem={updateItem}
          onMoveItem={moveItem}
          onRemoveItem={removeItem}
        />
      )}

      <div className="pt-4 border-t border-[#DEDEDB] grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="extra-hours" className="block text-xs font-semibold mb-1.5">
            Horas Adicionais / Contingência (h)
          </label>
          <input
            id="extra-hours"
            type="number"
            min={0}
            step={1}
            value={extraDevHours}
            onChange={(e) => onExtraHoursChange(Math.max(0, Number(e.target.value) || 0))}
            className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
          />
          <p className="text-[11px] text-[#6E6E6E] mt-1 tabular-nums">
            Total: {breakdown.moduleHours}h (atividades) + {extraDevHours}h (adicionais) ={' '}
            <strong>{breakdown.totalDevHours}h</strong>
          </p>
        </div>

        <div>
          <label htmlFor="hourly-rate" className="block text-xs font-semibold mb-1.5">
            {serviceLine === 'consultoria'
              ? 'Custo Interno por Hora Consultiva (R$)'
              : 'Valor da Hora Técnica (R$)'}
          </label>
          <input
            id="hourly-rate"
            type="number"
            min={10}
            step={5}
            value={hourlyRate}
            onChange={(e) => onHourlyRateChange(Math.max(0, Number(e.target.value) || 0))}
            className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
          />
          <p className="text-[11px] text-[#6E6E6E] mt-1">
            {serviceLine === 'consultoria'
              ? 'Usado para apurar seu custo interno e margem líquida real frente à tabela ASSCON 2026'
              : 'Custo/hora de engenharia ou pró-labore técnico'}
          </p>
        </div>
      </div>
    </section>
  );
}
