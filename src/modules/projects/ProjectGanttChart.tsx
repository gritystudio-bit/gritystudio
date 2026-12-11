import { useMemo, useState } from 'react';
import { CalendarRange, Diamond, Plus } from 'lucide-react';
import { projectsConfig } from '../../config/extendedLoader';
import {
  addDaysIso,
  diffDaysIso,
  isTaskOverdue,
  todayIsoDate,
} from '../../domain/projectMetrics';
import type { GanttScale, ProjectTaskRecord } from '../../types/domain';

interface ProjectGanttChartProps {
  project: {
    code: string;
    start_date: string;
    due_date: string;
  };
  tasks: ProjectTaskRecord[];
  readOnly?: boolean;
  onCreateTask?: () => void;
  onEditTask?: (task: ProjectTaskRecord) => void;
}

const ROW_HEIGHT = 44;

function formatShortDate(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}`;
}

export function ProjectGanttChart({
  project,
  tasks,
  readOnly = false,
  onCreateTask,
  onEditTask,
}: ProjectGanttChartProps) {
  const [scale, setScale] = useState<GanttScale>(projectsConfig.defaults.ganttZoom);

  const scaleMeta =
    projectsConfig.ganttScales.find((s) => s.id === scale) ?? projectsConfig.ganttScales[1]!;

  const pixelsPerDay =
    scale === 'day'
      ? scaleMeta.columnWidthPx
      : scale === 'week'
        ? scaleMeta.columnWidthPx / 7
        : scaleMeta.columnWidthPx / 30;

  const sortedTasks = useMemo(() => {
    return [...tasks].sort((a, b) => {
      if (a.phase !== b.phase) return a.phase.localeCompare(b.phase);
      if (a.start_date !== b.start_date) return a.start_date.localeCompare(b.start_date);
      return a.position - b.position;
    });
  }, [tasks]);

  const timeline = useMemo(() => {
    const today = todayIsoDate();
    const dates = [
      project.start_date,
      project.due_date,
      today,
      ...sortedTasks.flatMap((t) => [t.start_date, t.due_date]),
    ].filter(Boolean);

    const minDate = dates.reduce((a, b) => (a < b ? a : b), today);
    const maxDate = dates.reduce((a, b) => (a > b ? a : b), today);

    const start = addDaysIso(minDate, -3);
    const end = addDaysIso(maxDate, 7);
    const totalDays = Math.max(14, diffDaysIso(start, end) + 1);

    const stepDays = scale === 'day' ? 1 : scale === 'week' ? 7 : 30;
    const ticks: Array<{ iso: string; label: string; leftPx: number; widthPx: number }> = [];
    for (let offset = 0; offset < totalDays; offset += stepDays) {
      const iso = addDaysIso(start, offset);
      const span = Math.min(stepDays, totalDays - offset);
      ticks.push({
        iso,
        label:
          scale === 'month'
            ? iso.slice(0, 7)
            : scale === 'week'
              ? `Sem ${formatShortDate(iso)}`
              : formatShortDate(iso),
        leftPx: offset * pixelsPerDay,
        widthPx: span * pixelsPerDay,
      });
    }

    const todayOffsetPx = diffDaysIso(start, today) * pixelsPerDay;

    return {
      start,
      totalDays,
      totalWidthPx: Math.max(640, Math.round(totalDays * pixelsPerDay)),
      ticks,
      todayOffsetPx,
    };
  }, [pixelsPerDay, project.due_date, project.start_date, scale, sortedTasks]);

  const barCoords = useMemo(() => {
    const map = new Map<string, { left: number; right: number; centerY: number }>();
    sortedTasks.forEach((task, index) => {
      const startOffset = diffDaysIso(timeline.start, task.start_date);
      const duration = Math.max(1, diffDaysIso(task.start_date, task.due_date) + 1);
      const left = startOffset * pixelsPerDay;
      const width = task.is_milestone ? 18 : Math.max(20, duration * pixelsPerDay);
      map.set(task.id, {
        left,
        right: left + width,
        centerY: index * ROW_HEIGHT + ROW_HEIGHT / 2,
      });
    });
    return map;
  }, [pixelsPerDay, sortedTasks, timeline.start]);

  return (
    <div className="rounded-2xl bg-white border border-[#DEDEDB] overflow-hidden">
      <div className="px-5 py-3.5 bg-[#101010] text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <CalendarRange className="w-4 h-4 text-[#FF7A00]" />
          <div>
            <h3 className="font-display font-bold text-xs">
              Cronograma Gantt - {project.code} ({sortedTasks.length} tarefas)
            </h3>
            <p className="text-[11px] text-neutral-400">
              {readOnly
                ? 'Acompanhamento de cronograma, marcos e dependências do projeto.'
                : 'Clique em qualquer tarefa ou barra para ajustar datas, progresso e dependências.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl bg-white/10 p-1">
            {projectsConfig.ganttScales.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setScale(item.id)}
                className={`px-3 py-1 rounded-lg text-[11px] font-display font-bold transition cursor-pointer ${
                  scale === item.id
                    ? 'bg-[#FF7A00] text-white'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {!readOnly && onCreateTask && (
            <button
              type="button"
              onClick={onCreateTask}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FF7A00] hover:bg-[#E56900] text-white text-xs font-display font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tarefa
            </button>
          )}
        </div>
      </div>

      {sortedTasks.length === 0 ? (
        <div className="p-12 text-center space-y-2">
          <p className="text-sm font-display font-bold text-[#171717]">
            Nenhuma tarefa no cronograma ainda
          </p>
          <p className="text-xs text-[#6E6E6E]">
            Cadastre tarefas com data de início e término para visualizar o gráfico de Gantt.
          </p>
        </div>
      ) : (
        <div className="flex overflow-x-auto">
          {/* Coluna fixa de tarefas */}
          <div className="w-64 sm:w-72 shrink-0 border-r border-[#DEDEDB] bg-[#F7F7F5]">
            <div className="h-10 px-4 flex items-center border-b border-[#DEDEDB] text-[11px] font-display font-extrabold uppercase tracking-wider text-[#6E6E6E]">
              Fase / Atividade
            </div>
            {sortedTasks.map((task) => {
              const overdue = isTaskOverdue(task);
              return (
                <button
                  key={task.id}
                  type="button"
                  disabled={readOnly}
                  onClick={() => onEditTask?.(task)}
                  style={{ height: ROW_HEIGHT }}
                  className={`w-full px-4 border-b border-[#DEDEDB]/70 text-left flex flex-col justify-center transition ${
                    readOnly ? 'cursor-default' : 'hover:bg-[#FFF3E8] cursor-pointer'
                  }`}
                >
                  <span className="text-[10px] font-bold text-[#6E6E6E] truncate">{task.phase}</span>
                  <span className="text-xs font-semibold text-[#171717] truncate flex items-center gap-1">
                    {task.is_milestone && <Diamond className="w-3 h-3 text-[#FF7A00] shrink-0" />}
                    <span className={overdue ? 'text-red-700' : ''}>{task.title}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Linha do tempo rolável */}
          <div className="flex-1 overflow-x-auto">
            <div style={{ width: timeline.totalWidthPx }} className="relative">
              {/* Cabeçalho de datas */}
              <div className="h-10 border-b border-[#DEDEDB] bg-white relative">
                {timeline.ticks.map((tick) => (
                  <div
                    key={tick.iso}
                    style={{ left: tick.leftPx, width: tick.widthPx }}
                    className="absolute top-0 bottom-0 border-r border-[#DEDEDB]/70 px-1.5 flex items-center text-[10px] font-display font-bold text-[#6E6E6E] truncate"
                  >
                    {tick.label}
                  </div>
                ))}
              </div>

              {/* Grade e barras */}
              <div
                style={{ height: sortedTasks.length * ROW_HEIGHT }}
                className="relative bg-white"
              >
                {/* Linhas verticais da grade */}
                {timeline.ticks.map((tick) => (
                  <div
                    key={`grid-${tick.iso}`}
                    style={{ left: tick.leftPx, width: tick.widthPx }}
                    className="absolute top-0 bottom-0 border-r border-[#F0F0EC] pointer-events-none"
                  />
                ))}

                {/* Marcador vertical de Hoje */}
                {timeline.todayOffsetPx >= 0 && timeline.todayOffsetPx <= timeline.totalWidthPx && (
                  <div
                    style={{ left: timeline.todayOffsetPx }}
                    className="absolute top-0 bottom-0 w-0.5 bg-[#FF7A00]/80 z-20 pointer-events-none"
                    title="Hoje"
                  />
                )}

                {/* Linhas SVG de dependências */}
                <svg
                  width={timeline.totalWidthPx}
                  height={sortedTasks.length * ROW_HEIGHT}
                  className="absolute inset-0 pointer-events-none z-10"
                >
                  {sortedTasks.map((task) => {
                    const target = barCoords.get(task.id);
                    if (!target || task.dependency_ids.length === 0) return null;
                    return task.dependency_ids.map((depId) => {
                      const source = barCoords.get(depId);
                      if (!source) return null;
                      const midX = Math.max(source.right + 8, target.left - 8);
                      const pathD = `M ${source.right} ${source.centerY} L ${midX} ${source.centerY} L ${midX} ${target.centerY} L ${target.left} ${target.centerY}`;
                      return (
                        <path
                          key={`${depId}-${task.id}`}
                          d={pathD}
                          fill="none"
                          stroke="#FF7A00"
                          strokeWidth="1.5"
                          strokeDasharray="4 3"
                          opacity="0.7"
                        />
                      );
                    });
                  })}
                </svg>

                {/* Barras das tarefas */}
                {sortedTasks.map((task, idx) => {
                  const coord = barCoords.get(task.id);
                  if (!coord) return null;
                  const overdue = isTaskOverdue(task);
                  const barWidth = Math.max(20, coord.right - coord.left);
                  const barBg =
                    task.status === 'done'
                      ? 'bg-emerald-600'
                      : overdue
                        ? 'bg-red-600'
                        : 'bg-[#101010]';

                  return (
                    <div
                      key={task.id}
                      style={{ top: idx * ROW_HEIGHT, height: ROW_HEIGHT }}
                      className="absolute left-0 right-0 border-b border-[#F0F0EC] flex items-center"
                    >
                      {task.is_milestone ? (
                        <button
                          type="button"
                          disabled={readOnly}
                          onClick={() => onEditTask?.(task)}
                          style={{ left: coord.left }}
                          title={`${task.title} (${task.due_date})`}
                          className={`absolute z-20 w-4 h-4 rotate-45 bg-[#FF7A00] border-2 border-[#101010] transition ${
                            readOnly ? 'cursor-default' : 'hover:scale-110 cursor-pointer'
                          }`}
                        />
                      ) : (
                        <button
                          type="button"
                          disabled={readOnly}
                          onClick={() => onEditTask?.(task)}
                          style={{ left: coord.left, width: barWidth }}
                          title={`${task.title} · ${task.start_date} a ${task.due_date} (${task.progress_pct}%)`}
                          className={`absolute z-20 h-7 rounded-lg ${barBg} text-white overflow-hidden shadow-xs transition text-left ${
                            readOnly ? 'cursor-default' : 'hover:ring-2 hover:ring-[#FF7A00] cursor-pointer'
                          }`}
                        >
                          <div
                            className="absolute inset-y-0 left-0 bg-[#FF7A00]/80"
                            style={{ width: `${task.progress_pct}%` }}
                          />
                          <span className="relative z-10 px-2 text-[10px] font-display font-bold truncate block leading-7">
                            {task.title} ({task.progress_pct}%)
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
