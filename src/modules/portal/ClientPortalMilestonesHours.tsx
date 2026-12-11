import { useMemo } from 'react';
import { CheckCircle2, Clock, Diamond } from 'lucide-react';
import { projectsConfig } from '../../config/extendedLoader';
import type { ProjectTaskRecord } from '../../types/domain';

interface ClientPortalMilestonesHoursProps {
  tasks: ProjectTaskRecord[];
}

export function ClientPortalMilestonesHours({ tasks }: ClientPortalMilestonesHoursProps) {
  const statusLabelMap = useMemo(
    () => new Map(projectsConfig.kanbanColumns.map((c) => [c.id, c.label])),
    [],
  );

  const milestones = useMemo(
    () => tasks.filter((t) => t.is_milestone).sort((a, b) => a.due_date.localeCompare(b.due_date)),
    [tasks],
  );

  const phasesSummary = useMemo(() => {
    const map = new Map<
      string,
      {
        phase: string;
        totalTasks: number;
        doneTasks: number;
        estimatedHours: number;
        actualHours: number;
        avgProgress: number;
      }
    >();

    for (const task of tasks) {
      const current = map.get(task.phase) ?? {
        phase: task.phase,
        totalTasks: 0,
        doneTasks: 0,
        estimatedHours: 0,
        actualHours: 0,
        avgProgress: 0,
      };
      current.totalTasks += 1;
      if (task.status === 'done') current.doneTasks += 1;
      current.estimatedHours += task.estimated_hours;
      current.actualHours += task.actual_hours;
      current.avgProgress += task.progress_pct;
      map.set(task.phase, current);
    }

    return Array.from(map.values()).map((item) => ({
      ...item,
      avgProgress: item.totalTasks > 0 ? Math.round(item.avgProgress / item.totalTasks) : 0,
    }));
  }, [tasks]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <section className="lg:col-span-5 rounded-2xl bg-white border border-[#DEDEDB] p-5 space-y-4">
        <div>
          <span className="text-[10px] font-display font-extrabold uppercase tracking-[1.8px] text-[#FF7A00]">
            Entregas Chave
          </span>
          <h2 className="font-display font-bold text-base text-[#171717] flex items-center gap-2 mt-0.5">
            <Diamond className="w-4 h-4 text-[#FF7A00]" />
            Marcos do Projeto ({milestones.length})
          </h2>
        </div>

        {milestones.length === 0 ? (
          <div className="rounded-xl bg-[#F7F7F5] border border-dashed border-[#DEDEDB] p-6 text-center text-xs text-[#6E6E6E]">
            Nenhum marco destacado ainda. Acompanhe o detalhamento completo nas abas Kanban e Gantt.
          </div>
        ) : (
          <div className="space-y-2.5">
            {milestones.map((m) => (
              <div
                key={m.id}
                className="rounded-xl border border-[#DEDEDB] bg-[#F7F7F5]/60 p-3.5 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase text-[#6E6E6E]">{m.phase}</div>
                  <div className="text-xs font-display font-bold text-[#171717] mt-0.5">
                    {m.title}
                  </div>
                  <div className="text-[11px] text-[#6E6E6E] mt-1">Previsão: {m.due_date}</div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 inline-flex items-center gap-1 ${
                    m.status === 'done'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-[#FFF3E8] text-[#B85400] border border-[#FF7A00]/30'
                  }`}
                >
                  {m.status === 'done' && <CheckCircle2 className="w-3 h-3" />}
                  {statusLabelMap.get(m.status) ?? m.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="lg:col-span-7 rounded-2xl bg-white border border-[#DEDEDB] p-5 space-y-4">
        <div>
          <span className="text-[10px] font-display font-extrabold uppercase tracking-[1.8px] text-[#FF7A00]">
            Transparência de Esforço
          </span>
          <h2 className="font-display font-bold text-base text-[#171717] flex items-center gap-2 mt-0.5">
            <Clock className="w-4 h-4 text-[#FF7A00]" />
            Controle de Horas &amp; Evolução por Etapa
          </h2>
        </div>

        {phasesSummary.length === 0 ? (
          <div className="rounded-xl bg-[#F7F7F5] border border-dashed border-[#DEDEDB] p-6 text-center text-xs text-[#6E6E6E]">
            Nenhuma atividade cadastrada no projeto até o momento.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#DEDEDB] text-left text-[#6E6E6E]">
                  <th className="py-2 pr-3">Etapa / Fase</th>
                  <th className="py-2 pr-3 text-center">Entregas</th>
                  <th className="py-2 pr-3 text-right">Horas Realizadas</th>
                  <th className="py-2 pr-3 text-right">Horas Previstas</th>
                  <th className="py-2 text-right">Evolução</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DEDEDB]/70">
                {phasesSummary.map((row) => (
                  <tr key={row.phase}>
                    <td className="py-3 pr-3 font-semibold text-[#171717]">{row.phase}</td>
                    <td className="py-3 pr-3 text-center text-[#6E6E6E]">
                      {row.doneTasks} / {row.totalTasks}
                    </td>
                    <td className="py-3 pr-3 text-right font-bold text-[#171717]">
                      {row.actualHours}h
                    </td>
                    <td className="py-3 pr-3 text-right text-[#6E6E6E]">{row.estimatedHours}h</td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <div className="w-16 h-1.5 rounded-full bg-[#E8E8E8] overflow-hidden">
                          <div
                            className="h-full bg-[#FF7A00]"
                            style={{ width: `${row.avgProgress}%` }}
                          />
                        </div>
                        <span className="font-display font-bold text-[11px]">
                          {row.avgProgress}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
