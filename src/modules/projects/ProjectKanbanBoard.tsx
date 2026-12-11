import { useMemo, useState } from 'react';
import { AlertCircle, Clock, Diamond, GripVertical, Plus } from 'lucide-react';
import { projectsConfig } from '../../config/extendedLoader';
import { isTaskOverdue } from '../../domain/projectMetrics';
import type { ProjectTaskRecord, TaskStatus } from '../../types/domain';

interface ProjectKanbanBoardProps {
  tasks: ProjectTaskRecord[];
  onCreateTaskInColumn: (status: TaskStatus) => void;
  onEditTask: (task: ProjectTaskRecord) => void;
  onMoveTask: (task: ProjectTaskRecord, nextStatus: TaskStatus, nextPos: number) => Promise<void>;
}

export function ProjectKanbanBoard({
  tasks,
  onCreateTaskInColumn,
  onEditTask,
  onMoveTask,
}: ProjectKanbanBoardProps) {
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);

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
    for (const bucket of map.values()) {
      bucket.sort((a, b) => a.position - b.position);
    }
    return map;
  }, [tasks]);

  async function handleDrop(columnId: TaskStatus) {
    setDragOverColumn(null);
    if (!draggingTaskId) return;
    const task = tasks.find((t) => t.id === draggingTaskId);
    setDraggingTaskId(null);
    if (!task || task.status === columnId) return;
    const nextPos = tasksByColumn.get(columnId)?.length ?? 0;
    await onMoveTask(task, columnId, nextPos);
  }

  return (
    <div className="overflow-x-auto pb-3">
      <div className="grid grid-flow-col auto-cols-[270px] gap-4 min-w-max">
        {projectsConfig.kanbanColumns.map((col) => {
          const columnTasks = tasksByColumn.get(col.id) ?? [];
          const isOver = dragOverColumn === col.id;

          return (
            <section
              key={col.id}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverColumn(col.id);
              }}
              onDragLeave={() => setDragOverColumn((cur) => (cur === col.id ? null : cur))}
              onDrop={() => void handleDrop(col.id)}
              className={`rounded-2xl border transition flex flex-col max-h-[70vh] ${
                isOver
                  ? 'bg-[#FFF3E8] border-[#FF7A00]'
                  : 'bg-[#F7F7F5] border-[#DEDEDB]'
              }`}
            >
              <header className="px-3.5 py-3 border-b border-[#DEDEDB] flex items-center justify-between gap-2 bg-white rounded-t-2xl">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: col.accentColor }}
                  />
                  <h3 className="font-display font-extrabold text-xs text-[#171717] truncate">
                    {col.label}
                  </h3>
                  <span className="px-1.5 py-0.5 rounded-md bg-[#F7F7F5] text-[10px] font-bold text-[#6E6E6E]">
                    {columnTasks.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onCreateTaskInColumn(col.id)}
                  title={`Nova tarefa em ${col.label}`}
                  className="p-1 rounded-lg hover:bg-[#FFF3E8] text-[#6E6E6E] hover:text-[#FF7A00] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </header>

              <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1">
                {columnTasks.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#DEDEDB] p-4 text-center text-[11px] text-[#6E6E6E]">
                    Arraste cards para cá ou clique em +
                  </div>
                ) : (
                  columnTasks.map((task) => {
                    const overdue = isTaskOverdue(task);
                    const prio = priorityMap.get(task.priority);

                    return (
                      <article
                        key={task.id}
                        draggable
                        onDragStart={() => setDraggingTaskId(task.id)}
                        onDragEnd={() => {
                          setDraggingTaskId(null);
                          setDragOverColumn(null);
                        }}
                        className={`rounded-xl bg-white border p-3 shadow-xs hover:border-[#FF7A00] transition cursor-grab active:cursor-grabbing ${
                          draggingTaskId === task.id
                            ? 'opacity-50 border-[#FF7A00]'
                            : 'border-[#DEDEDB]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#6E6E6E] truncate">
                            {task.phase}
                          </span>
                          <GripVertical className="w-3.5 h-3.5 text-neutral-300 shrink-0" />
                        </div>

                        <button
                          type="button"
                          onClick={() => onEditTask(task)}
                          className="mt-1.5 text-left w-full font-display font-bold text-xs text-[#171717] hover:text-[#FF7A00] transition flex items-start gap-1 cursor-pointer"
                        >
                          {task.is_milestone && (
                            <Diamond className="w-3.5 h-3.5 text-[#FF7A00] shrink-0 mt-0.5" />
                          )}
                          <span>{task.title}</span>
                        </button>

                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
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
                              Atraso
                            </span>
                          )}
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-[#F0F0EC] flex items-center justify-between text-[11px] text-[#6E6E6E]">
                          <span className="truncate max-w-[120px]">
                            {task.assignee_name || 'Sem responsável'}
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-[#171717]">
                            <Clock className="w-3 h-3 text-[#FF7A00]" />
                            {task.actual_hours}/{task.estimated_hours}h
                          </span>
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-[#E8E8E8] overflow-hidden">
                            <div
                              className="h-full bg-[#FF7A00]"
                              style={{ width: `${task.progress_pct}%` }}
                            />
                          </div>
                          <select
                            aria-label={`Mover ${task.title}`}
                            value={task.status}
                            onChange={(e) => {
                              const nextCol = e.target.value as TaskStatus;
                              const nextPos = tasksByColumn.get(nextCol)?.length ?? 0;
                              void onMoveTask(task, nextCol, nextPos);
                            }}
                            className="text-[10px] rounded border border-[#DEDEDB] bg-[#F7F7F5] px-1.5 py-0.5 text-[#171717]"
                          >
                            {projectsConfig.kanbanColumns.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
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
