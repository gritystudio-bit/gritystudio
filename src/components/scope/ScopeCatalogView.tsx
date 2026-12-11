import { Clock, Plus, Tag, Trash2 } from 'lucide-react';
import type { CatalogModule } from '../../config/loader';
import type { ScopeItem } from '../../types/domain';

interface ScopeCatalogViewProps {
  existingPhases: string[];
  availableCatalog: CatalogModule[];
  scopeItems: ScopeItem[];
  onOpenNewActivityForPhase: (phase: string) => void;
  onToggleCatalogModule: (code: string) => void;
  onUpdateItem: (id: string, patch: Partial<ScopeItem>) => void;
  onApplyTierToItem: (itemId: string, modCode: string, tierLabel: string) => void;
  onRemoveItem: (id: string) => void;
}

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

export function ScopeCatalogView({
  existingPhases,
  availableCatalog,
  scopeItems,
  onOpenNewActivityForPhase,
  onToggleCatalogModule,
  onUpdateItem,
  onApplyTierToItem,
  onRemoveItem,
}: ScopeCatalogViewProps) {
  const catalogByCode = new Map(availableCatalog.map((m) => [m.code, m]));
  const selectedIds = new Set(scopeItems.map((i) => i.code));

  return (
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
                onClick={() => onOpenNewActivityForPhase(phase)}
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
                        onClick={() => onToggleCatalogModule(mod.code)}
                        className="text-left flex-1 cursor-pointer"
                      >
                        <div className="text-xs font-display font-bold text-[#171717] flex items-center flex-wrap gap-1.5">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                              checked ? 'bg-[#FF7A00] text-white' : 'bg-[#171717] text-white'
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
                              onApplyTierToItem(activeItem.id, mod.code, e.target.value)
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
                                onUpdateItem(activeItem.id, {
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
                                  onUpdateItem(activeItem.id, {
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
                      onClick={() => onRemoveItem(item.id)}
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
                          onUpdateItem(item.id, {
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
                            onUpdateItem(item.id, {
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
  );
}
