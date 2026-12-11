import { useMemo, useState } from 'react';
import { AlertCircle, Diamond, Edit3, Plus, Search } from 'lucide-react';
import { projectsConfig } from '../../config/extendedLoader';
import { isTaskOverdue } from '../../domain/projectMetrics';
import type { ProjectTaskRecord, TaskPriority, TaskStatus } from '../../types/domain';

interface ProjectTaskListProps {
  tasks: ProjectTaskRecord[];
  onCreateTask: () => void;
  onEditTask: (task: ProjectTaskRecord) => void;
  onQuickStatusChange: (task: ProjectTaskRecord, nextStatus: TaskStatus) => Promise<void>;
}

export function ProjectTaskList({
  tasks,
  onCreateTask,
  onEditTask,
  onQuickStatusChange,
}: ProjectTaskListProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');

  const priorityMap = useMemo(
    () => new Map(projectsConfig.taskPriorities.map((p) => [p.id, p])),
    [],
  );

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return tasks.filter((task) => {
      if (statusFilter !== 'all' && task.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;
      if (query) {
        const haystack = `${task.title} ${task.phase} ${task.assignee_name}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [priorityFilter, search, statusFilter, tasks]);

  const groupedByPhase = useMemo(() => {
    const map = new Map<string, ProjectTaskRecord[]>();
    for (const task of filteredTasks) {
      const bucket = map.get(task.phase) ?? [];
      bucket.push(task);
      map.set(task.phase, bucket);
    }
    return Array.from(map.entries());
  }, [filteredTasks]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white border border-[#DEDEDB] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative min-w-[200px] flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-[#6E6E6E] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar tarefa, fase ou responsável..."
              className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-[#DEDEDB]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as TaskStatus | 'all')}
            className="px-3 py-2 text-xs rounded-xl border border-[#DEDEDB] bg-white"
          >
            <option value="all">Todos os status</option>
            {projectsConfig.kanbanColumns.map((col) => (
              <option key={col.id} value={col.id}>
                {col.label}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | 'all')}
            className="px-3 py-2 text-xs rounded-xl border border-[#DEDEDB] bg-white"
          >
            <option value="all">Todas prioridades</option>
            {projectsConfig.taskPriorities.map((prio) => (
              <option key={prio.id} value={prio.id}>
                {prio.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={onCreateTask}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF7A00] hover:bg-[#E56900] text-white text-xs font-display font-bold cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Nova Tarefa
        </button>
      </div>

      {groupedByPhase.length === 0 ? (
        <div className="rounded-2xl bg-white border border-dashed border-[#DEDEDB] p-10 text-center space-y-2">
          <p className="text-sm font-display font-bold text-[#171717]">
            Nenhuma tarefa encontrada neste filtro
          </p>
          <p className="text-xs text-[#6E6E6E]">
            Adicione novas tarefas ou limpe os filtros para visualizar o cronograma completo.
          </p>
        </div>
      ) : (
        groupedByPhase.map(([phase, phaseTasks]) => (
          <div key={phase} className="rounded-2xl bg-white border border-[#DEDEDB] overflow-hidden">
            <div className="bg-[#101010] text-white px-5 py-3 flex items-center justify-between">
              <span className="font-display font-bold text-xs tracking-wide">{phase}</span>
              <span className="text-[11px] text-neutral-300">
                {phaseTasks.length} atividade(s) ·{' '}
                {phaseTasks.reduce((s, t) => s + t.actual_hours, 0)}h /{' '}
                {phaseTasks.reduce((s, t) => s + t.estimated_hours, 0)}h
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#DEDEDB] text-left text-[#6E6E6E] bg-[#F7F7F5]">
                    <th className="py-2.5 px-4">Tarefa</th>
                    <th className="py-2.5 px-3">Responsável</th>
                    <th className="py-2.5 px-3">Prioridade</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Período</th>
                    <th className="py-2.5 px-3 text-right">Horas</th>
                    <th className="py-2.5 px-3 text-right">Progresso</th>
                    <th className="py-2.5 px-4 text-right">Editar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DEDEDB]/70">
                  {phaseTasks.map((task) => {
                    const overdue = isTaskOverdue(task);
                    const prio = priorityMap.get(task.priority);
                    return (
                      <tr key={task.id} className="hover:bg-[#F7F7F5]/60">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5 font-semibold text-[#171717]">
                            {task.is_milestone && (
                              <Diamond className="w-3.5 h-3.5 text-[#FF7A00] shrink-0" />
                            )}
                            <span>{task.title}</span>
                            {overdue && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-50 text-red-700 text-[10px] font-bold">
                                <AlertCircle className="w-3 h-3" />
                                Atrasada
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-[#6E6E6E]">{task.assignee_name || '-'}</td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              prio?.badgeClass ?? 'bg-neutral-100 text-neutral-700'
                            }`}
                          >
                            {prio?.label ?? task.priority}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <select
                            value={task.status}
                            onChange={(e) =>
                              void onQuickStatusChange(task, e.target.value as TaskStatus)
                            }
                            className="px-2 py-1 text-[11px] rounded-lg border border-[#DEDEDB] bg-white font-semibold"
                          >
                            {projectsConfig.kanbanColumns.map((col) => (
                              <option key={col.id} value={col.id}>
                                {col.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-[#6E6E6E]">
                          {task.start_date} -&gt; {task.due_date}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <strong>{task.actual_hours}h</strong> / {task.estimated_hours}h
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <div className="w-14 h-1.5 rounded-full bg-[#E8E8E8] overflow-hidden">
                              <div
                                className="h-full bg-[#FF7A00]"
                                style={{ width: `${task.progress_pct}%` }}
                              />
                            </div>
                            <span className="font-bold text-[11px]">{task.progress_pct}%</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onEditTask(task)}
                            className="p-1.5 rounded-lg border border-[#DEDEDB] hover:border-[#FF7A00] text-[#171717] cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
