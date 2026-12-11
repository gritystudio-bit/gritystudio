import { useState, type FormEvent } from 'react';
import { CheckSquare, Trash2, X } from 'lucide-react';
import { projectsConfig } from '../../config/extendedLoader';
import { addDaysIso, todayIsoDate } from '../../domain/projectMetrics';
import type {
  ProjectRecord,
  ProjectTaskRecord,
  TaskPriority,
  TaskStatus,
  UpsertTaskInput,
} from '../../types/domain';

interface TaskEditorModalProps {
  project: ProjectRecord;
  existingTasks: ProjectTaskRecord[];
  initialTask: ProjectTaskRecord | null;
  defaultStatus?: TaskStatus;
  saving: boolean;
  onClose: () => void;
  onSave: (input: UpsertTaskInput) => Promise<void>;
  onDelete?: (task: ProjectTaskRecord) => Promise<void>;
}

export function TaskEditorModal({
  project,
  existingTasks,
  initialTask,
  defaultStatus = 'todo',
  saving,
  onClose,
  onSave,
  onDelete,
}: TaskEditorModalProps) {
  const defaultStart = initialTask?.start_date ?? project.start_date ?? todayIsoDate();
  const defaultDue =
    initialTask?.due_date ?? addDaysIso(defaultStart, projectsConfig.defaults.taskDurationDays);

  const [phase, setPhase] = useState(
    initialTask?.phase ?? projectsConfig.defaults.defaultPhase,
  );
  const [title, setTitle] = useState(initialTask?.title ?? '');
  const [description, setDescription] = useState(initialTask?.description ?? '');
  const [status, setStatus] = useState<TaskStatus>(initialTask?.status ?? defaultStatus);
  const [priority, setPriority] = useState<TaskPriority>(initialTask?.priority ?? 'medium');
  const [assigneeName, setAssigneeName] = useState(
    initialTask?.assignee_name ?? project.manager_name,
  );
  const [startDate, setStartDate] = useState(defaultStart);
  const [dueDate, setDueDate] = useState(defaultDue);
  const [estimatedHours, setEstimatedHours] = useState(initialTask?.estimated_hours ?? 4);
  const [actualHours, setActualHours] = useState(initialTask?.actual_hours ?? 0);
  const [progressPct, setProgressPct] = useState(initialTask?.progress_pct ?? 0);
  const [isMilestone, setIsMilestone] = useState(initialTask?.is_milestone ?? false);
  const [dependencyIds, setDependencyIds] = useState<string[]>(
    initialTask?.dependency_ids ?? [],
  );

  const availablePhases = Array.from(
    new Set([
      projectsConfig.defaults.defaultPhase,
      ...existingTasks.map((t) => t.phase).filter(Boolean),
    ]),
  );

  const candidateDependencies = existingTasks.filter((t) => t.id !== initialTask?.id);

  function toggleDependency(depId: string) {
    setDependencyIds((prev) =>
      prev.includes(depId) ? prev.filter((id) => id !== depId) : [...prev, depId],
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const sameColumnCount = existingTasks.filter((t) => t.status === status).length;
    await onSave({
      id: initialTask?.id,
      project_id: project.id,
      client_id: project.client_id,
      phase,
      title,
      description,
      status,
      priority,
      position: initialTask?.position ?? sameColumnCount,
      assignee_name: assigneeName,
      start_date: startDate,
      due_date: dueDate,
      estimated_hours: estimatedHours,
      actual_hours: actualHours,
      progress_pct: status === 'done' ? 100 : progressPct,
      is_milestone: isMilestone,
      dependency_ids: dependencyIds,
    });
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#DEDEDB] shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-[#101010] text-white px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <div className="flex items-center gap-2.5">
            <CheckSquare className="w-4 h-4 text-[#FF7A00]" />
            <h2 className="font-display font-extrabold text-sm">
              {initialTask ? 'Editar Tarefa' : 'Nova Tarefa do Projeto'}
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#171717] mb-1">
                Título da Tarefa *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Parametrização NCM/CFOP no ERP ou Módulo de Pedidos"
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] mb-1">Fase / Etapa</label>
              <input
                type="text"
                list="project-phases-list"
                value={phase}
                onChange={(e) => setPhase(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB]"
              />
              <datalist id="project-phases-list">
                {availablePhases.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] mb-1">Responsável</label>
              <input
                type="text"
                value={assigneeName}
                onChange={(e) => setAssigneeName(e.target.value)}
                placeholder="Nome do responsável"
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] mb-1">
                Status (Kanban)
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB] bg-white"
              >
                {projectsConfig.kanbanColumns.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] mb-1">Prioridade</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB] bg-white"
              >
                {projectsConfig.taskPriorities.map((prio) => (
                  <option key={prio.id} value={prio.id}>
                    {prio.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] mb-1">
                Data Início (Gantt)
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] mb-1">
                Data Término (Gantt)
              </label>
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
                Horas Estimadas (h)
              </label>
              <input
                type="number"
                min={0}
                step="0.5"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] mb-1">
                Horas Realizadas (h)
              </label>
              <input
                type="number"
                min={0}
                step="0.5"
                value={actualHours}
                onChange={(e) => setActualHours(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB]"
              />
            </div>

            <div className="sm:col-span-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[#171717] mb-1">
                <span>Progresso físico</span>
                <span className="text-[#FF7A00]">{status === 'done' ? 100 : progressPct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={status === 'done' ? 100 : progressPct}
                onChange={(e) => setProgressPct(Number(e.target.value))}
                className="w-full accent-[#FF7A00]"
              />
            </div>

            <div className="sm:col-span-2 flex items-center gap-2">
              <input
                id="task-milestone"
                type="checkbox"
                checked={isMilestone}
                onChange={(e) => setIsMilestone(e.target.checked)}
                className="accent-[#FF7A00] w-4 h-4"
              />
              <label htmlFor="task-milestone" className="text-xs font-semibold text-[#171717]">
                Marcar como Marco de Entrega (exibe losango de destaque no Gantt)
              </label>
            </div>

            {candidateDependencies.length > 0 && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#171717] mb-1.5">
                  Dependências (tarefas predecessoras no Gantt)
                </label>
                <div className="max-h-32 overflow-y-auto rounded-xl border border-[#DEDEDB] p-2.5 space-y-1.5 bg-[#F7F7F5]">
                  {candidateDependencies.map((cand) => (
                    <label
                      key={cand.id}
                      className="flex items-center gap-2 text-xs text-[#171717] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={dependencyIds.includes(cand.id)}
                        onChange={() => toggleDependency(cand.id)}
                        className="accent-[#FF7A00]"
                      />
                      <span className="font-semibold text-[#6E6E6E]">{cand.phase}:</span>
                      <span className="truncate">{cand.title}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#171717] mb-1">Descrição</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB]"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[#DEDEDB] flex items-center justify-between gap-2">
            <div>
              {initialTask && onDelete && (
                <button
                  type="button"
                  onClick={() => void onDelete(initialTask)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-display font-bold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Excluir
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-[#DEDEDB] text-xs font-display font-bold text-[#6E6E6E] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-[#FF7A00] hover:bg-[#E56900] disabled:opacity-50 text-white text-xs font-display font-bold cursor-pointer"
              >
                {saving ? 'Salvando...' : initialTask ? 'Salvar Tarefa' : 'Adicionar Tarefa'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
