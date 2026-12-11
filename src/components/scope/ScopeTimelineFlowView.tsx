import { ArrowDown, ArrowUp, ChevronRight, Clock, Trash2 } from 'lucide-react';
import { formatBRL } from '../../domain/formatters';
import { getScopeItemSellingPrice, type PricingBreakdown } from '../../domain/pricing';
import type { ScopeItem } from '../../types/domain';

interface ScopeTimelineFlowViewProps {
  scopeItems: ScopeItem[];
  hourlyRate: number;
  deliveryWeeks: number;
  breakdown: PricingBreakdown;
  onUpdateItem: (id: string, patch: Partial<ScopeItem>) => void;
  onMoveItem: (index: number, direction: -1 | 1) => void;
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

export function ScopeTimelineFlowView({
  scopeItems,
  hourlyRate,
  deliveryWeeks,
  breakdown,
  onUpdateItem,
  onMoveItem,
  onRemoveItem,
}: ScopeTimelineFlowViewProps) {
  if (scopeItems.length === 0) {
    return (
      <div className="rounded-xl bg-[#F7F7F5] border border-dashed border-[#DEDEDB] p-8 text-center text-xs text-[#6E6E6E]">
        Nenhuma atividade no fluxo. Alterne para <strong>Catálogo &amp; Faixas</strong> ou clique em{' '}
        <strong>+ Nova Atividade</strong> para montar o pipeline.
      </div>
    );
  }

  return (
    <div className="space-y-5">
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
                  <p className="text-xs text-[#6E6E6E] leading-relaxed">{item.description}</p>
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
                            onUpdateItem(item.id, {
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
                              onUpdateItem(item.id, {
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
                      onClick={() => onMoveItem(idx, -1)}
                      disabled={idx === 0}
                      title="Mover atividade para cima"
                      className="p-1 rounded border border-[#DEDEDB] bg-white hover:border-[#171717] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveItem(idx, 1)}
                      disabled={idx === scopeItems.length - 1}
                      title="Mover atividade para baixo"
                      className="p-1 rounded border border-[#DEDEDB] bg-white hover:border-[#171717] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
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
    </div>
  );
}
