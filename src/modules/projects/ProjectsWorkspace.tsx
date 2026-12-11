import { useMemo, useState } from 'react';
import {
  CalendarRange,
  DollarSign,
  Edit3,
  FolderKanban,
  Kanban,
  Link2,
  ListTodo,
  Plus,
  Trash2,
} from 'lucide-react';
import { projectsConfig } from '../../config/extendedLoader';
import {
  aggregateCostsByClient,
  calculateProjectSummary,
} from '../../domain/projectMetrics';
import type {
  ClientRecord,
  ProjectCostRecord,
  ProjectRecord,
  ProjectTaskRecord,
  ProposalRecord,
  TaskStatus,
  UpsertCostInput,
  UpsertProjectInput,
  UpsertTaskInput,
} from '../../types/domain';
import { ProjectFormModal } from './ProjectFormModal';
import { ProjectShareModal } from './ProjectShareModal';
import { TaskEditorModal } from './TaskEditorModal';
import { ProjectOverviewCosts } from './ProjectOverviewCosts';
import { ProjectTaskList } from './ProjectTaskList';
import { ProjectKanbanBoard } from './ProjectKanbanBoard';
import { ProjectGanttChart } from './ProjectGanttChart';

type ProjectSubView = 'overview' | 'tasks' | 'kanban' | 'gantt';

interface ProjectsWorkspaceProps {
  clients: ClientRecord[];
  proposals: ProposalRecord[];
  projects: ProjectRecord[];
  tasks: ProjectTaskRecord[];
  costs: ProjectCostRecord[];
  defaultManagerName: string;
  savingProject: boolean;
  savingTask: boolean;
  savingCost: boolean;
  onSaveProject: (input: UpsertProjectInput) => Promise<ProjectRecord | null>;
  onCreateProjectFromProposal: (proposal: ProposalRecord) => Promise<ProjectRecord | null>;
  onDeleteProject: (project: ProjectRecord) => Promise<void>;
  onUpdateProjectShare: (params: {
    project: ProjectRecord;
    enabled: boolean;
    regenerateToken?: boolean;
  }) => Promise<void>;
  onSaveTask: (input: UpsertTaskInput) => Promise<void>;
  onMoveTask: (task: ProjectTaskRecord, status: TaskStatus, pos: number) => Promise<void>;
  onDeleteTask: (task: ProjectTaskRecord) => Promise<void>;
  onSaveCost: (input: UpsertCostInput) => Promise<void>;
  onDeleteCost: (cost: ProjectCostRecord) => Promise<void>;
}

export function ProjectsWorkspace({
  clients,
  proposals,
  projects,
  tasks,
  costs,
  defaultManagerName,
  savingProject,
  savingTask,
  savingCost,
  onSaveProject,
  onCreateProjectFromProposal,
  onDeleteProject,
  onUpdateProjectShare,
  onSaveTask,
  onMoveTask,
  onDeleteTask,
  onSaveCost,
  onDeleteCost,
}: ProjectsWorkspaceProps) {
  const [clientFilter, setClientFilter] = useState<string>('all');
  const [selectedProjectId, setSelectedProjectId] = useState<string>(() => projects[0]?.id ?? '');
  const [subView, setSubView] = useState<ProjectSubView>('overview');

  const [showProjectModal, setShowProjectModal] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectRecord | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);

  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState<ProjectTaskRecord | null>(null);
  const [newTaskDefaultStatus, setNewTaskDefaultStatus] = useState<TaskStatus>('todo');

  const filteredProjects = useMemo(() => {
    if (clientFilter === 'all') return projects;
    return projects.filter((p) => p.client_id === clientFilter);
  }, [clientFilter, projects]);

  const activeProject = useMemo(() => {
    return (
      filteredProjects.find((p) => p.id === selectedProjectId) ?? filteredProjects[0] ?? null
    );
  }, [filteredProjects, selectedProjectId]);

  const activeProjectTasks = useMemo(
    () => (activeProject ? tasks.filter((t) => t.project_id === activeProject.id) : []),
    [activeProject, tasks],
  );

  const activeProjectCosts = useMemo(
    () => (activeProject ? costs.filter((c) => c.project_id === activeProject.id) : []),
    [activeProject, costs],
  );

  const activeSummary = useMemo(
    () =>
      activeProject
        ? calculateProjectSummary(activeProject, activeProjectTasks, activeProjectCosts)
        : null,
    [activeProject, activeProjectCosts, activeProjectTasks],
  );

  const clientAggregates = useMemo(
    () => aggregateCostsByClient(clients, filteredProjects, tasks, costs),
    [clients, costs, filteredProjects, tasks],
  );

  const statusMetaMap = useMemo(
    () => new Map(projectsConfig.projectStatuses.map((s) => [s.id, s])),
    [],
  );

  const clientNameMap = useMemo(() => new Map(clients.map((c) => [c.id, c.name])), [clients]);

  return (
    <div className="space-y-6">
      {/* Banner executivo do módulo */}
      <section className="rounded-2xl bg-[#101010] text-white p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-display font-extrabold tracking-[2px] uppercase text-[#FF7A00]">
            <FolderKanban className="w-3.5 h-3.5" />
            Gestão de Projetos &amp; Custos por Cliente
          </div>
          <h1 className="mt-1.5 text-xl sm:text-2xl font-display font-extrabold tracking-tight">
            {activeProject
              ? `${activeProject.code} - ${activeProject.name}`
              : 'Carteira de Projetos Grity Studio'}
          </h1>
          <p className="mt-1 text-xs text-neutral-400">
            Controle de entregas, apontamento de horas, custos por cliente, quadro Kanban e
            cronograma Gantt.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {activeProject && (
            <>
              <button
                type="button"
                onClick={() => setShowShareModal(true)}
                className={`px-3.5 py-2 rounded-xl text-xs font-display font-bold inline-flex items-center gap-1.5 cursor-pointer border transition ${
                  activeProject.share_enabled
                    ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/30'
                    : 'bg-white/10 border-white/15 text-white hover:bg-white/20'
                }`}
              >
                <Link2 className="w-3.5 h-3.5 text-[#FF7A00]" />
                {activeProject.share_enabled ? 'Link do Cliente (Ativo)' : 'Link do Cliente'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingProject(activeProject);
                  setShowProjectModal(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-display font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Editar Projeto
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`Excluir o projeto "${activeProject.name}" e suas tarefas?`)) {
                    void onDeleteProject(activeProject);
                  }
                }}
                className="px-3 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-200 text-xs font-display font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          <button
            type="button"
            disabled={clients.length === 0}
            onClick={() => {
              setEditingProject(null);
              setShowProjectModal(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-[#FF7A00] hover:bg-[#E56900] disabled:opacity-50 text-white text-xs font-display font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Novo Projeto
          </button>
        </div>
      </section>

      {/* Seletor de Cliente, Projeto e Abas de Visão */}
      <section className="rounded-2xl bg-white border border-[#DEDEDB] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filtrar por cliente"
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold rounded-xl border border-[#DEDEDB] bg-white"
          >
            <option value="all">Todos os clientes ({clients.length})</option>
            {clients.map((cli) => (
              <option key={cli.id} value={cli.id}>
                {cli.name}
              </option>
            ))}
          </select>

          {filteredProjects.length > 0 && (
            <select
              aria-label="Selecionar projeto"
              value={activeProject?.id ?? ''}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="px-3 py-2 text-xs font-display font-bold rounded-xl border border-[#DEDEDB] bg-[#F7F7F5] min-w-[220px]"
            >
              {filteredProjects.map((prj) => (
                <option key={prj.id} value={prj.id}>
                  {prj.code} - {clientNameMap.get(prj.client_id) ?? 'Cliente'} - {prj.name}
                </option>
              ))}
            </select>
          )}

          {activeProject && (
            <span
              className={`px-2.5 py-1 rounded-full border text-[11px] font-bold ${
                statusMetaMap.get(activeProject.status)?.badgeClass ?? ''
              }`}
            >
              {statusMetaMap.get(activeProject.status)?.label ?? activeProject.status}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-[#F7F7F5] p-1 rounded-xl border border-[#DEDEDB]">
          {[
            { id: 'overview' as const, label: 'Custos & Resumo', Icon: DollarSign },
            { id: 'tasks' as const, label: 'Tarefas', Icon: ListTodo },
            { id: 'kanban' as const, label: 'Kanban', Icon: Kanban },
            { id: 'gantt' as const, label: 'Gantt', Icon: CalendarRange },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubView(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-display font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                subView === id
                  ? 'bg-[#101010] text-white'
                  : 'text-[#6E6E6E] hover:text-[#171717]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* Conteúdo da Visão Ativa */}
      {!activeProject || !activeSummary ? (
        <div className="rounded-2xl bg-white border border-dashed border-[#DEDEDB] p-12 text-center space-y-3">
          <FolderKanban className="w-8 h-8 text-[#FF7A00] mx-auto" />
          <h2 className="font-display font-extrabold text-base text-[#171717]">
            Nenhum projeto cadastrado ainda
          </h2>
          <p className="text-xs text-[#6E6E6E] max-w-md mx-auto">
            Crie um projeto manualmente ou importe diretamente de uma proposta comercial para gerar
            o escopo, o quadro Kanban e o cronograma Gantt automaticamente.
          </p>
          <button
            type="button"
            disabled={clients.length === 0}
            onClick={() => {
              setEditingProject(null);
              setShowProjectModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#FF7A00] hover:bg-[#E56900] disabled:opacity-50 text-white text-xs font-display font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Criar Primeiro Projeto
          </button>
        </div>
      ) : (
        <>
          {subView === 'overview' && (
            <ProjectOverviewCosts
              project={activeProject}
              summary={activeSummary}
              clientAggregates={clientAggregates}
              projectTasks={activeProjectTasks}
              projectCosts={activeProjectCosts}
              savingCost={savingCost}
              onSaveCost={onSaveCost}
              onDeleteCost={onDeleteCost}
            />
          )}

          {subView === 'tasks' && (
            <ProjectTaskList
              tasks={activeProjectTasks}
              onCreateTask={() => {
                setEditingTask(null);
                setNewTaskDefaultStatus('todo');
                setShowTaskModal(true);
              }}
              onEditTask={(task) => {
                setEditingTask(task);
                setShowTaskModal(true);
              }}
              onQuickStatusChange={async (task, nextStatus) => {
                await onMoveTask(task, nextStatus, task.position);
              }}
            />
          )}

          {subView === 'kanban' && (
            <ProjectKanbanBoard
              tasks={activeProjectTasks}
              onCreateTaskInColumn={(status) => {
                setEditingTask(null);
                setNewTaskDefaultStatus(status);
                setShowTaskModal(true);
              }}
              onEditTask={(task) => {
                setEditingTask(task);
                setShowTaskModal(true);
              }}
              onMoveTask={onMoveTask}
            />
          )}

          {subView === 'gantt' && (
            <ProjectGanttChart
              project={activeProject}
              tasks={activeProjectTasks}
              onCreateTask={() => {
                setEditingTask(null);
                setNewTaskDefaultStatus('todo');
                setShowTaskModal(true);
              }}
              onEditTask={(task) => {
                setEditingTask(task);
                setShowTaskModal(true);
              }}
            />
          )}
        </>
      )}

      {/* Modal Criar/Editar Projeto ou Importar Proposta */}
      {showProjectModal && (
        <ProjectFormModal
          clients={clients}
          proposals={proposals}
          initialProject={editingProject}
          defaultClientId={clientFilter !== 'all' ? clientFilter : clients[0]?.id ?? ''}
          defaultManagerName={defaultManagerName}
          saving={savingProject}
          onClose={() => setShowProjectModal(false)}
          onSave={async (input) => {
            const saved = await onSaveProject(input);
            if (saved) {
              setSelectedProjectId(saved.id);
              setShowProjectModal(false);
            }
          }}
          onCreateFromProposal={async (proposal) => {
            const created = await onCreateProjectFromProposal(proposal);
            if (created) {
              setSelectedProjectId(created.id);
              setShowProjectModal(false);
            }
          }}
        />
      )}

      {/* Modal Link de Acompanhamento do Cliente */}
      {showShareModal && activeProject && (
        <ProjectShareModal
          project={activeProject}
          clientName={clientNameMap.get(activeProject.client_id) ?? 'Cliente'}
          saving={savingProject}
          onClose={() => setShowShareModal(false)}
          onUpdateShare={onUpdateProjectShare}
        />
      )}

      {/* Modal Criar/Editar Tarefa */}
      {showTaskModal && activeProject && (
        <TaskEditorModal
          project={activeProject}
          existingTasks={activeProjectTasks}
          initialTask={editingTask}
          defaultStatus={newTaskDefaultStatus}
          saving={savingTask}
          onClose={() => setShowTaskModal(false)}
          onSave={async (input) => {
            await onSaveTask(input);
            setShowTaskModal(false);
          }}
          onDelete={async (task) => {
            if (window.confirm(`Excluir a tarefa "${task.title}"?`)) {
              await onDeleteTask(task);
              setShowTaskModal(false);
            }
          }}
        />
      )}
    </div>
  );
}
