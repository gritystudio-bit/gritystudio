import { useState } from 'react';
import {
  createProjectFromProposal,
  deleteProject,
  deleteProjectCost,
  deleteProjectTask,
  moveProjectTaskStatus,
  saveProject,
  saveProjectCost,
  saveProjectTask,
} from '../services/projectsService';
import { updateProjectShareLink } from '../services/projectPortalService';
import type {
  ProjectCostRecord,
  ProjectRecord,
  ProjectTaskRecord,
  ProposalRecord,
  TaskStatus,
  UpsertCostInput,
  UpsertProjectInput,
  UpsertTaskInput,
} from '../types/domain';
import type { useWorkspaceData } from './useWorkspaceData';

interface UseProjectMutationsParams {
  data: ReturnType<typeof useWorkspaceData>;
  userEmail: string;
  onNotify: (message: string) => void;
}

export function useProjectMutations({ data, userEmail, onNotify }: UseProjectMutationsParams) {
  const [savingProject, setSavingProject] = useState(false);
  const [savingTask, setSavingTask] = useState(false);
  const [savingCost, setSavingCost] = useState(false);

  async function handleSaveProject(input: UpsertProjectInput): Promise<ProjectRecord | null> {
    setSavingProject(true);
    try {
      const saved = await saveProject(input);
      data.setProjects((prev) => [saved, ...prev.filter((p) => p.id !== saved.id)]);
      await data.refreshLogs();
      onNotify(`Projeto ${saved.code} salvo com sucesso!`);
      return saved;
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar projeto.');
      return null;
    } finally {
      setSavingProject(false);
    }
  }

  async function handleCreateProjectFromProposal(
    proposal: ProposalRecord,
  ): Promise<ProjectRecord | null> {
    setSavingProject(true);
    try {
      const manager = data.currentUser?.full_name || userEmail;
      const created = await createProjectFromProposal(proposal, manager);
      data.setProjects((prev) => [created.project, ...prev]);
      if (created.tasks.length > 0) {
        data.setProjectTasks((prev) => [...prev, ...created.tasks]);
      }
      await data.refreshLogs();
      onNotify(
        `Projeto ${created.project.code} gerado com ${created.tasks.length} tarefa(s) da proposta ${proposal.code}!`,
      );
      return created.project;
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao importar proposta para projeto.');
      return null;
    } finally {
      setSavingProject(false);
    }
  }

  async function handleDeleteProject(project: ProjectRecord) {
    try {
      await deleteProject(project.id, project.name);
      data.setProjects((prev) => prev.filter((p) => p.id !== project.id));
      data.setProjectTasks((prev) => prev.filter((t) => t.project_id !== project.id));
      data.setProjectCosts((prev) => prev.filter((c) => c.project_id !== project.id));
      await data.refreshLogs();
      onNotify(`Projeto ${project.code} excluído.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao excluir projeto.');
    }
  }

  async function handleUpdateProjectShare(params: {
    project: ProjectRecord;
    enabled: boolean;
    regenerateToken?: boolean;
  }) {
    setSavingProject(true);
    try {
      const updated = await updateProjectShareLink({
        projectId: params.project.id,
        projectCode: params.project.code,
        enabled: params.enabled,
        regenerateToken: params.regenerateToken,
        currentToken: params.project.share_token,
      });
      data.setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      await data.refreshLogs();
      onNotify(
        updated.share_enabled
          ? 'Link exclusivo do cliente pronto para compartilhamento!'
          : 'Link de acompanhamento do cliente revogado.',
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao atualizar link do cliente.');
    } finally {
      setSavingProject(false);
    }
  }

  async function handleSaveTask(input: UpsertTaskInput) {
    setSavingTask(true);
    try {
      const saved = await saveProjectTask(input);
      data.setProjectTasks((prev) => [saved, ...prev.filter((t) => t.id !== saved.id)]);
      onNotify(`Tarefa "${saved.title}" salva.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar tarefa.');
    } finally {
      setSavingTask(false);
    }
  }

  async function handleMoveTask(task: ProjectTaskRecord, nextStatus: TaskStatus, pos: number) {
    const previous = data.projectTasks;
    data.setProjectTasks((prev) =>
      prev.map((item) =>
        item.id === task.id
          ? {
              ...item,
              status: nextStatus,
              position: pos,
              progress_pct: nextStatus === 'done' ? 100 : item.progress_pct,
            }
          : item,
      ),
    );
    try {
      const updated = await moveProjectTaskStatus(task.id, nextStatus, pos);
      data.setProjectTasks((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    } catch (err) {
      data.setProjectTasks(previous);
      onNotify(err instanceof Error ? err.message : 'Erro ao mover tarefa.');
    }
  }

  async function handleDeleteTask(task: ProjectTaskRecord) {
    try {
      await deleteProjectTask(task.id, task.title);
      data.setProjectTasks((prev) => prev.filter((t) => t.id !== task.id));
      onNotify(`Tarefa "${task.title}" excluída.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao excluir tarefa.');
    }
  }

  async function handleSaveCost(input: UpsertCostInput) {
    setSavingCost(true);
    try {
      const saved = await saveProjectCost(input);
      data.setProjectCosts((prev) => [saved, ...prev.filter((c) => c.id !== saved.id)]);
      await data.refreshLogs();
      onNotify(`Custo "${saved.description}" registrado.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar custo.');
    } finally {
      setSavingCost(false);
    }
  }

  async function handleDeleteCost(cost: ProjectCostRecord) {
    try {
      await deleteProjectCost(cost.id, cost.description);
      data.setProjectCosts((prev) => prev.filter((c) => c.id !== cost.id));
      await data.refreshLogs();
      onNotify(`Custo "${cost.description}" excluído.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao excluir custo.');
    }
  }

  return {
    savingProject,
    savingTask,
    savingCost,
    handleSaveProject,
    handleCreateProjectFromProposal,
    handleDeleteProject,
    handleUpdateProjectShare,
    handleSaveTask,
    handleMoveTask,
    handleDeleteTask,
    handleSaveCost,
    handleDeleteCost,
  };
}
