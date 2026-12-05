import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  GitBranch,
  Layers,
  Plus,
  RotateCcw,
  Trash2,
  ChevronRight,
  Clock,
  Tag,
} from 'lucide-react';
import { formatBRL } from '../domain/formatters';
import {
  catalogModuleToScopeItem,
  getCatalogModulesByService,
  getScopeItemSellingPrice,
  type PricingBreakdown,
} from '../domain/pricing';
import type { ScopeItem, ServiceLine } from '../types/domain';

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

function getPricingModeUnitLabel(mode?: ScopeItem['pricingMode']): string {
  switch (mode) {
    case 'hourly_table':
      return 'R$/h';
    case 'monthly_table':
      return 'R$/mês';
    case 'fixed_table':
      return 'R$ fixo';
    default:
      return '';
  }
}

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

  // Lista unificada de etapas/fases existentes (catálogo + eventuais fases já presentes na proposta)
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

  const selectedIds = new Set(scopeItems.map((i) => i.code));

  function openNewActivityForPhase(phase?: string) {
    const targetPhase = phase ?? (existingPhases.includes(selectedPhaseOption) ? selectedPhaseOption : defaultPhaseName);
    setSelectedPhaseOption(targetPhase);
    setNewPhaseInput('');
    setShowActivityForm(true);
  }

  function insertItemGroupedByPhase(items: ScopeItem[], newItem: ScopeItem): ScopeItem[] {
    let lastSamePhaseIdx = -1;
    items.forEach((item, idx) => {
      if (item.phase === newItem.phase) {
        lastSamePhaseIdx = idx;
      }
    });
    if (lastSamePhaseIdx >= 0) {
      const copy = [...items];
      copy.splice(lastSamePhaseIdx + 1, 0, newItem);
      return copy;
    }
    return [...items, newItem];
  }

  function toggleCatalogModule(code: string) {
    const exists = scopeItems.some((item) => item.code === code);
    if (exists) {
      onScopeItemsChange(scopeItems.filter((item) => item.code !== code));
      return;
    }
    const found = catalogByCode.get(code);
    if (!found) return;
    onScopeItemsChange(insertItemGroupedByPhase(scopeItems, catalogModuleToScopeItem(found)));
  }

  function updateItem(id: string, patch: Partial<ScopeItem>) {
    onScopeItemsChange(
      scopeItems.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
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

  function resetAllHoursToDefault() {
    onScopeItemsChange(
      scopeItems.map((item) => ({
        ...item,
        hours: item.defaultHours,
      })),
    );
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
      {/* Cabeçalho + Switcher Catálogo vs Fluxo */}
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

      {/* Resumo de horas e ações rápidas */}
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
              onClick={resetAllHoursToDefault}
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

      {/* Formulário: Incluir Nova Atividade em uma Etapa Existente */}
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
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DEDEDB] bg-white focus:outline-none focus:border-[#FF7A00]"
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
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DEDEDB] bg-white focus:outline-none focus:border-[#FF7A00]"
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

      {/* VISÃO 1: CATÁLOGO + ATIVIDADES PERSONALIZADAS DENTRO DE CADA ETAPA */}
      {viewMode === 'catalog' ? (
        <div className="space-y-5">
          {existingPhases.map((phase) => {
            const mods = availableCatalog.filter((m) => m.phase === phase);
            const extraItemsInPhase = scopeItems.filter(
              (item) =>
                item.phase === phase && (item.source === 'custom' || !catalogByCode.has(item.code)),
            );

            return (
              <div key={phase}>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="text-[11px] font-display font-extrabold uppercase tracking-wider text-[#171717] flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#FF7A00]" />
                    {phase}
                  </div>
                  <button
                    type="button"
                    onClick={() => openNewActivityForPhase(phase)}
                    className="text-[11px] font-display font-bold text-[#FF7A00] hover:text-[#E56900] inline-flex items-center gap-0.5 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    Atividade nesta etapa
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {mods.map((mod) => {
                    const activeItem = scopeItems.find((i) => i.code === mod.code);
                    const checked = selectedIds.has(mod.code);
                    const isTablePriced =
                      mod.pricingMode === 'hourly_table' ||
                      mod.pricingMode === 'fixed_table' ||
                      mod.pricingMode === 'monthly_table';

                    return (
                      <div
                        key={mod.code}
                        className={`p-3.5 rounded-xl border transition space-y-2.5 ${
                          checked
                            ? 'bg-[#FFF3E8]/70 border-[#FF7A00]'
                            : 'bg-[#F7F7F5]/60 border-[#DEDEDB] hover:border-neutral-400'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => toggleCatalogModule(mod.code)}
                            className="text-left flex-1 cursor-pointer"
                          >
                            <div className="text-xs font-display font-bold text-[#171717] flex items-center flex-wrap gap-1.5">
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                                  checked
                                    ? 'bg-[#FF7A00] text-white'
                                    : 'bg-[#171717] text-white'
                                }`}
                              >
                                {mod.code}
                              </span>
                              <span>{mod.name}</span>
                              {mod.pricingMode === 'monthly_table' && (
                                <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-[#101010] text-[#FF7A00] font-extrabold">
                                  Mensal
                                </span>
                              )}
                            </div>
                            {mod.referenceRange && (
                              <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-[#E56900]">
                                <Tag className="w-2.5 h-2.5 shrink-0" />
                                {mod.referenceRange}
                              </div>
                            )}
                            <p className="text-[11px] text-[#6E6E6E] mt-1 line-clamp-2 leading-relaxed">
                              {mod.contractDescription}
                            </p>
                          </button>

                          {!checked && (
                            <span className="text-[11px] font-bold text-[#6E6E6E] tabular-nums shrink-0">
                              {mod.defaultHours}h
                            </span>
                          )}
                        </div>

                        {checked && activeItem && (
                          <div className="pt-2 border-t border-[#FF7A00]/25 space-y-2">
                            {mod.tiers && mod.tiers.length > 0 && (
                              <select
                                aria-label={`Faixa de ${mod.name}`}
                                value={activeItem.selectedTierLabel ?? ''}
                                onChange={(e) =>
                                  applyTierToItem(activeItem.id, mod.code, e.target.value)
                                }
                                className="w-full px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-[#FF7A00]/40 bg-white text-[#171717] focus:outline-none focus:border-[#FF7A00]"
                              >
                                {mod.tiers.map((tier) => (
                                  <option key={tier.label} value={tier.label}>
                                    Faixa: {tier.label}
                                  </option>
                                ))}
                              </select>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-1 bg-white border border-[#DEDEDB] rounded-lg px-2 py-1">
                                <Clock className="w-3 h-3 text-[#FF7A00]" />
                                <input
                                  type="number"
                                  min={0}
                                  step={0.5}
                                  aria-label={`Horas de ${mod.name}`}
                                  value={activeItem.hours}
                                  onChange={(e) =>
                                    updateItem(activeItem.id, {
                                      hours: Math.max(0, Number(e.target.value) || 0),
                                    })
                                  }
                                  className="w-12 text-right text-xs font-bold text-[#171717] focus:outline-none tabular-nums"
                                />
                                <span className="text-[10px] font-bold text-[#6E6E6E]">h</span>
                              </div>

                              {isTablePriced && (
                                <div className="flex items-center gap-1 bg-white border border-[#FF7A00]/50 rounded-lg px-2 py-1">
                                  <span className="text-[10px] font-bold text-[#6E6E6E]">
                                    {getPricingModeUnitLabel(activeItem.pricingMode)}
                                  </span>
                                  <input
                                    type="number"
                                    min={0}
                                    step={25}
                                    aria-label={`Valor de ${mod.name}`}
                                    value={activeItem.unitPrice ?? 0}
                                    onChange={(e) =>
                                      updateItem(activeItem.id, {
                                        unitPrice: Math.max(0, Number(e.target.value) || 0),
                                      })
                                    }
                                    className="w-20 text-right text-xs font-extrabold text-[#171717] focus:outline-none tabular-nums"
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Atividades personalizadas/específicas pertencentes a ESTA etapa */}
                  {extraItemsInPhase.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl bg-[#FFF3E8]/80 border border-[#FF7A00] space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-display font-bold text-[#171717] flex items-center flex-wrap gap-1.5">
                            <span className="px-1.5 py-0.5 rounded bg-[#FF7A00] text-white text-[10px] font-extrabold">
                              {item.code}
                            </span>
                            <span>{item.name}</span>
                            <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-white border border-[#FF7A00]/40 text-[#E56900] font-bold">
                              Específica
                            </span>
                          </div>
                          <p className="text-[11px] text-[#6E6E6E] mt-1 leading-relaxed">
                            {item.description}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          title="Remover atividade"
                          className="p-1 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="pt-2 border-t border-[#FF7A00]/25 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1 bg-white border border-[#DEDEDB] rounded-lg px-2 py-1">
                          <Clock className="w-3 h-3 text-[#FF7A00]" />
                          <input
                            type="number"
                            min={0}
                            step={0.5}
                            aria-label={`Horas de ${item.name}`}
                            value={item.hours}
                            onChange={(e) =>
                              updateItem(item.id, {
                                hours: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-12 text-right text-xs font-bold tabular-nums focus:outline-none"
                          />
                          <span className="text-[10px] font-bold text-[#6E6E6E]">h</span>
                        </div>

                        {item.pricingMode === 'fixed_table' && (
                          <div className="flex items-center gap-1 bg-white border border-[#FF7A00]/50 rounded-lg px-2 py-1">
                            <span className="text-[10px] font-bold text-[#6E6E6E]">R$</span>
                            <input
                              type="number"
                              min={0}
                              step={50}
                              aria-label={`Valor de ${item.name}`}
                              value={item.unitPrice ?? 0}
                              onChange={(e) =>
                                updateItem(item.id, {
                                  unitPrice: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="w-20 text-right text-xs font-bold tabular-nums focus:outline-none"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* VISÃO 2: FLUXO VISUAL DAS ETAPAS E ATIVIDADES */
        <div className="space-y-5">
          {scopeItems.length === 0 ? (
            <div className="rounded-xl bg-[#F7F7F5] border border-dashed border-[#DEDEDB] p-8 text-center text-xs text-[#6E6E6E]">
              Nenhuma atividade no fluxo. Alterne para <strong>Catálogo &amp; Faixas</strong> ou
              clique em <strong>+ Nova Atividade</strong> para montar o pipeline.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                {breakdown.phases.map((group, idx) => {
                  const estWeeks =
                    breakdown.moduleHours > 0
                      ? Math.max(0.5, (group.totalHours / breakdown.moduleHours) * deliveryWeeks)
                      : 0;
                  return (
                    <div key={group.phase} className="flex items-center gap-2">
                      <div className="rounded-xl bg-[#101010] text-white px-3.5 py-2 text-xs">
                        <div className="text-[10px] font-display font-bold uppercase tracking-wider text-[#FF7A00]">
                          {group.phase}
                        </div>
                        <div className="font-display font-extrabold tabular-nums mt-0.5">
                          {group.totalHours}h{' '}
                          <span className="text-[10px] font-normal text-neutral-400">
                            ({group.sharePct.toFixed(0)}% · ~{estWeeks.toFixed(1)} sem)
                          </span>
                        </div>
                      </div>
                      {idx < breakdown.phases.length - 1 && (
                        <ChevronRight className="w-4 h-4 text-[#FF7A00] shrink-0" />
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="relative pl-6 space-y-3 before:content-[''] before:absolute before:left-[11px] before:top-3 before:bottom-3 before:w-0.5 before:bg-gradient-to-b before:from-[#FF7A00] before:via-[#FF7A00]/60 before:to-[#DEDEDB]">
                {scopeItems.map((item, idx) => {
                  const delta = item.hours - item.defaultHours;
                  const itemSelling = getScopeItemSellingPrice(
                    item,
                    hourlyRate,
                    1,
                    breakdown.ipMultiplier,
                    breakdown.divisor,
                  );
                  const isTable =
                    item.pricingMode === 'hourly_table' ||
                    item.pricingMode === 'fixed_table' ||
                    item.pricingMode === 'monthly_table';

                  return (
                    <div
                      key={item.id}
                      className="relative rounded-2xl border border-[#DEDEDB] bg-[#F7F7F5]/60 hover:bg-white hover:border-[#FF7A00]/60 transition p-4"
                    >
                      <span className="absolute -left-[25px] top-5 w-6 h-6 rounded-full bg-[#101010] border-2 border-[#FF7A00] text-white text-[10px] font-display font-extrabold flex items-center justify-center tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>

                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-[#FF7A00] text-white text-[10px] font-display font-extrabold">
                              {item.code}
                            </span>
                            <strong className="text-sm font-display font-bold text-[#171717]">
                              {item.name}
                            </strong>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-[#DEDEDB] text-[#6E6E6E]">
                              {item.phase}
                            </span>
                            <span className="text-[11px] font-display font-bold text-[#FF7A00] tabular-nums">
                              {formatBRL(itemSelling)}
                              {item.pricingMode === 'monthly_table' ? '/mês' : ''}
                            </span>
                          </div>
                          {item.selectedTierLabel && (
                            <div className="text-[11px] font-semibold text-[#171717]">
                              Faixa: {item.selectedTierLabel}
                            </div>
                          )}
                          <p className="text-xs text-[#6E6E6E] leading-relaxed">
                            {item.description}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div className="flex flex-col items-end gap-1">
                            <div className="flex items-center gap-1.5">
                              <div className="flex items-center gap-1 bg-white border border-[#DEDEDB] rounded-xl px-2 py-1">
                                <Clock className="w-3 h-3 text-[#FF7A00]" />
                                <input
                                  type="number"
                                  min={0}
                                  step={0.5}
                                  aria-label={`Horas da atividade ${item.name}`}
                                  value={item.hours}
                                  onChange={(e) =>
                                    updateItem(item.id, {
                                      hours: Math.max(0, Number(e.target.value) || 0),
                                    })
                                  }
                                  className="w-11 text-right text-xs font-extrabold text-[#171717] focus:outline-none tabular-nums"
                                />
                                <span className="text-[10px] font-bold text-[#6E6E6E]">h</span>
                              </div>

                              {isTable && (
                                <div className="flex items-center gap-1 bg-white border border-[#FF7A00]/50 rounded-xl px-2 py-1">
                                  <span className="text-[10px] font-bold text-[#6E6E6E]">
                                    {getPricingModeUnitLabel(item.pricingMode)}
                                  </span>
                                  <input
                                    type="number"
                                    min={0}
                                    step={25}
                                    aria-label={`Honorário da atividade ${item.name}`}
                                    value={item.unitPrice ?? 0}
                                    onChange={(e) =>
                                      updateItem(item.id, {
                                        unitPrice: Math.max(0, Number(e.target.value) || 0),
                                      })
                                    }
                                    className="w-16 text-right text-xs font-extrabold text-[#171717] focus:outline-none tabular-nums"
                                  />
                                </div>
                              )}
                            </div>

                            {delta !== 0 && (
                              <span
                                className={`text-[10px] font-bold tabular-nums ${
                                  delta < 0 ? 'text-emerald-700' : 'text-amber-700'
                                }`}
                              >
                                {delta > 0 ? `+${delta}h` : `${delta}h`} vs padrão ({item.defaultHours}h)
                              </span>
                            )}
                          </div>

                          <div className="flex flex-col gap-1">
                            <button
                              type="button"
                              onClick={() => moveItem(idx, -1)}
                              disabled={idx === 0}
                              title="Mover atividade para cima"
                              className="p-1 rounded border border-[#DEDEDB] bg-white hover:border-[#171717] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveItem(idx, 1)}
                              disabled={idx === scopeItems.length - 1}
                              title="Mover atividade para baixo"
                              className="p-1 rounded border border-[#DEDEDB] bg-white hover:border-[#171717] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            title="Remover atividade do fluxo"
                            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* Horas Extras e Custo da Hora Interna */}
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
