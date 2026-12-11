import { useMemo } from 'react';
import { AlertCircle, Clock, Diamond } from 'lucide-react';
import { projectsConfig } from '../../config/extendedLoader';
import { isTaskOverdue } from '../../domain/projectMetrics';
import type { ProjectTaskRecord, TaskStatus } from '../../types/domain';

interface ClientPortalKanbanProps {
  tasks: ProjectTaskRecord[];
}

export function ClientPortalKanban({ tasks }: ClientPortalKanbanProps) {
  const priorityMap = useMemo(
    () => new Map(projectsConfig.taskPriorities.map((p) => [p.id, p])),
    [],
  );

  const tasksByColumn = useMemo(() => {
    const map = new Map<TaskStatus, ProjectTaskRecord[]>();
    for (const col of projectsConfig.kanbanColumns) {
      map.set(col.id, []);
    }
    for (const task of tasks) {
      const bucket = map.get(task.status);
      if (bucket) bucket.push(task);
    }
    return map;
  }, [tasks]);

  return (
    <div className="overflow-x-auto pb-3">
      <div className="grid grid-flow-col auto-cols-[265px] gap-4 min-w-max">
        {projectsConfig.kanbanColumns.map((col) => {
          const columnTasks = tasksByColumn.get(col.id) ?? [];
          return (
            <section
              key={col.id}
              className="rounded-2xl border border-[#DEDEDB] bg-[#F7F7F5] flex flex-col max-h-[68vh]"
            >
              <header className="px-3.5 py-3 border-b border-[#DEDEDB] flex items-center justify-between bg-white rounded-t-2xl">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: col.accentColor }}
                  />
                  <h3 className="font-display font-extrabold text-xs text-[#171717] truncate">
                    {col.label}
                  </h3>
                </div>
                <span className="px-1.5 py-0.5 rounded-md bg-[#F7F7F5] text-[10px] font-bold text-[#6E6E6E]">
                  {columnTasks.length}
                </span>
              </header>

              <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1">
                {columnTasks.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#DEDEDB] p-4 text-center text-[11px] text-[#6E6E6E]">
                    Sem atividades nesta coluna
                  </div>
                ) : (
                  columnTasks.map((task) => {
                    const overdue = isTaskOverdue(task);
                    const prio = priorityMap.get(task.priority);

                    return (
                      <article
                        key={task.id}
                        className="rounded-xl bg-white border border-[#DEDEDB] p-3 shadow-xs space-y-2"
                      >
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#6E6E6E] truncate">
                          {task.phase}
                        </div>

                        <div className="font-display font-bold text-xs text-[#171717] flex items-start gap-1">
                          {task.is_milestone && (
                            <Diamond className="w-3.5 h-3.5 text-[#FF7A00] shrink-0 mt-0.5" />
                          )}
                          <span>{task.title}</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              prio?.badgeClass ?? 'bg-neutral-100 text-neutral-600'
                            }`}
                          >
                            {prio?.label ?? task.priority}
                          </span>
                          {overdue && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-red-50 text-red-700 text-[10px] font-bold">
                              <AlertCircle className="w-3 h-3" />
                              Em atraso
                            </span>
                          )}
                        </div>

                        <div className="pt-2 border-t border-[#F0F0EC] flex items-center justify-between text-[11px] text-[#6E6E6E]">
                          <span className="truncate max-w-[125px]">
                            {task.assignee_name || 'Equipe Grity'}
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-[#171717]">
                            <Clock className="w-3 h-3 text-[#FF7A00]" />
                            {task.actual_hours}/{task.estimated_hours}h
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-[#E8E8E8] overflow-hidden">
                            <div
                              className="h-full bg-[#FF7A00]"
                              style={{ width: `${task.progress_pct}%` }}
                            />
                          </div>
                          <span className="text-[10px] font-bold text-[#171717]">
                            {task.progress_pct}%
                          </span>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
