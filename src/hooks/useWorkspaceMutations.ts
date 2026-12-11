import { useState } from 'react';
import {
  deleteClient,
  deleteContract,
  deleteProposal,
  deleteSegment,
  saveClient,
  saveContract,
  saveProposal,
  saveSegment,
  updateCompanySettings,
  type SaveContractInput,
  type UpsertClientInput,
} from '../services/commercialService';
import {
  fetchInvitations,
  fetchTeamMembers,
  revokeInvitation,
  sendMemberInvite,
  updateMemberPermissions,
  type SendInviteInput,
} from '../services/teamService';
import type {
  ClientRecord,
  CompanySettings,
  ContractRecord,
  ProposalRecord,
  SegmentRecord,
  UserAccountStatus,
  UserRole,
} from '../types/domain';
import type { useWorkspaceData } from './useWorkspaceData';
import type { ProposalDraft } from '../components/PricingWorkspace';
import type { PricingBreakdown } from '../domain/pricing';
import { createDefaultDraft, proposalToDraft } from '../domain/proposalDraft';
import { brandConfig } from '../config/loader';
import { useProjectMutations } from './useProjectMutations';

interface UseWorkspaceMutationsParams {
  data: ReturnType<typeof useWorkspaceData>;
  draft: ProposalDraft;
  setDraft: React.Dispatch<React.SetStateAction<ProposalDraft>>;
  breakdown: PricingBreakdown;
  activeClient: ClientRecord | undefined;
  userEmail: string;
  onNotify: (message: string) => void;
}

export function useWorkspaceMutations({
  data,
  draft,
  setDraft,
  breakdown,
  activeClient,
  userEmail,
  onNotify,
}: UseWorkspaceMutationsParams) {
  const projectOps = useProjectMutations({ data, userEmail, onNotify });
  const [savingFlags, setSavingFlags] = useState({
    proposal: false,
    contract: false,
    client: false,
    company: false,
    invite: false,
  });
  const [savingMemberId, setSavingMemberId] = useState<string | null>(null);

  async function handleSaveProposal(): Promise<ProposalRecord | null> {
    if (!draft.client_id) {
      onNotify('Selecione ou cadastre um cliente antes de salvar a proposta.');
      return null;
    }
    setSavingFlags((f) => ({ ...f, proposal: true }));
    try {
      const saved = await saveProposal({
        id: draft.id,
        code: draft.code,
        client_id: draft.client_id,
        service_line: draft.service_line,
        title: draft.title,
        segment: draft.segment,
        status: draft.status,
        delivery_weeks: draft.delivery_weeks,
        validity_days: draft.validity_days,
        selected_module_codes: draft.scope_items.map((item) => item.code),
        scope_items: draft.scope_items,
        extra_dev_hours: draft.extra_dev_hours,
        hourly_rate: draft.hourly_rate,
        complexity_factor: draft.complexity_factor,
        ip_model: draft.ip_model,
        setup_discount_pct: draft.setup_discount_pct,
        installments: draft.installments,
        infra_cost: draft.infra_cost,
        support_hours: draft.support_hours,
        users_count: draft.users_count,
        fidelity_months: draft.fidelity_months,
        tax_rate: draft.tax_rate,
        profit_margin: draft.profit_margin,
        payment_milestones: draft.payment_milestones,
        total_dev_hours: breakdown.totalDevHours,
        base_setup_cost: breakdown.baseSetupCost,
        final_setup_price: breakdown.finalSetupPrice,
        base_monthly_cost: breakdown.baseMonthlyCost,
        monthly_price: breakdown.monthlyPrice,
        ltv_total: breakdown.ltvTotal,
        net_profit: breakdown.netProfit,
        real_net_margin: breakdown.realNetMargin,
        notes: draft.notes,
      });
      data.setProposals((prev) => [saved, ...prev.filter((p) => p.id !== saved.id)]);
      setDraft(proposalToDraft(saved));
      await data.refreshLogs();
      onNotify(`Proposta ${saved.code} salva no Supabase!`);
      return saved;
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar proposta.');
      return null;
    } finally {
      setSavingFlags((f) => ({ ...f, proposal: false }));
    }
  }

  async function handleEnsureProposalSaved(): Promise<string | null> {
    if (draft.id) return draft.id;
    const saved = await handleSaveProposal();
    return saved?.id ?? null;
  }

  async function handleDeleteProposal(id: string, code: string) {
    try {
      await deleteProposal(id, code);
      const remaining = data.proposals.filter((p) => p.id !== id);
      data.setProposals(remaining);
      if (draft.id === id) {
        setDraft(
          remaining[0]
            ? proposalToDraft(remaining[0])
            : createDefaultDraft(
                draft.service_line,
                activeClient?.id ?? '',
                data.segments[0]?.name ?? brandConfig.segments[0] ?? 'Comércio e varejo',
              ),
        );
      }
      await data.refreshLogs();
      onNotify(`Proposta ${code} excluída.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao excluir proposta.');
    }
  }

  async function handleSaveContract(input: SaveContractInput): Promise<ContractRecord | null> {
    setSavingFlags((f) => ({ ...f, contract: true }));
    try {
      const saved = await saveContract(input);
      data.setContracts((prev) => [saved, ...prev.filter((c) => c.id !== saved.id)]);
      await data.refreshLogs();
      onNotify(`Contrato ${saved.code} salvo com sucesso!`);
      return saved;
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar contrato.');
      return null;
    } finally {
      setSavingFlags((f) => ({ ...f, contract: false }));
    }
  }

  async function handleDeleteContract(id: string, code: string): Promise<boolean> {
    try {
      await deleteContract(id, code);
      data.setContracts((prev) => prev.filter((c) => c.id !== id));
      await data.refreshLogs();
      onNotify(`Contrato ${code} excluído.`);
      return true;
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao excluir contrato.');
      return false;
    }
  }

  async function handleSaveClient(input: UpsertClientInput): Promise<ClientRecord | null> {
    setSavingFlags((f) => ({ ...f, client: true }));
    try {
      const saved = await saveClient(input);
      data.setClients((prev) => [saved, ...prev.filter((c) => c.id !== saved.id)]);
      if (!draft.client_id) setDraft((prev) => ({ ...prev, client_id: saved.id }));
      await data.refreshLogs();
      onNotify(`Cliente ${saved.name} salvo no Supabase!`);
      return saved;
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar cliente.');
      return null;
    } finally {
      setSavingFlags((f) => ({ ...f, client: false }));
    }
  }

  async function handleDeleteClient(id: string, name: string): Promise<boolean> {
    try {
      await deleteClient(id, name);
      data.setClients((prev) => prev.filter((c) => c.id !== id));
      await data.refreshLogs();
      onNotify(`Cliente "${name}" excluído.`);
      return true;
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao excluir cliente.');
      return false;
    }
  }

  async function handleSaveSegment(input: {
    id?: string;
    name: string;
    description: string;
  }): Promise<SegmentRecord | null> {
    try {
      const saved = await saveSegment(input);
      data.setSegments((prev) => {
        const next = prev.filter((s) => s.id !== saved.id);
        next.push(saved);
        return next.sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
      });
      await data.refreshLogs();
      onNotify(`Segmento "${saved.name}" salvo!`);
      return saved;
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar segmento.');
      return null;
    }
  }

  async function handleDeleteSegment(id: string, name: string) {
    try {
      await deleteSegment(id, name);
      data.setSegments((prev) => prev.filter((s) => s.id !== id));
      await data.refreshLogs();
      onNotify(`Segmento "${name}" excluído.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao excluir segmento.');
    }
  }

  async function handleSaveCompany(payload: Omit<CompanySettings, 'id' | 'slug' | 'updated_at'>) {
    if (!data.company) return;
    setSavingFlags((f) => ({ ...f, company: true }));
    try {
      const updated = await updateCompanySettings(data.company.id, payload);
      data.setCompany(updated);
      await data.refreshLogs();
      onNotify('Dados da Grity Studio atualizados!');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao atualizar empresa.');
    } finally {
      setSavingFlags((f) => ({ ...f, company: false }));
    }
  }

  async function handleSendInvite(input: SendInviteInput): Promise<boolean> {
    setSavingFlags((f) => ({ ...f, invite: true }));
    try {
      const result = await sendMemberInvite(input);
      const [invitesData, membersData] = await Promise.all([
        fetchInvitations(),
        fetchTeamMembers(),
      ]);
      data.setInvitations(invitesData);
      data.setTeamMembers(membersData);
      await data.refreshLogs();
      onNotify(result.message);
      return true;
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao enviar convite.');
      return false;
    } finally {
      setSavingFlags((f) => ({ ...f, invite: false }));
    }
  }

  async function handleUpdateMember(params: {
    userId: string;
    email: string;
    fullName: string;
    role: UserRole;
    status: UserAccountStatus;
    clientIds: string[];
  }) {
    setSavingMemberId(params.userId);
    try {
      await updateMemberPermissions(params);
      data.setTeamMembers(await fetchTeamMembers());
      await data.refreshLogs();
      onNotify('Permissões do usuário atualizadas!');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao atualizar permissões.');
    } finally {
      setSavingMemberId(null);
    }
  }

  async function handleRevokeInvitation(invitationId: string, email: string) {
    try {
      await revokeInvitation(invitationId, email);
      data.setInvitations((prev) =>
        prev.map((inv) => (inv.id === invitationId ? { ...inv, status: 'revoked' } : inv)),
      );
      await data.refreshLogs();
      onNotify('Convite revogado.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao revogar convite.');
    }
  }

  return {
    savingFlags: {
      ...savingFlags,
      project: projectOps.savingProject,
      task: projectOps.savingTask,
      cost: projectOps.savingCost,
    },
    savingMemberId,
    handleSaveProposal,
    handleEnsureProposalSaved,
    handleDeleteProposal,
    handleSaveContract,
    handleDeleteContract,
    handleSaveClient,
    handleDeleteClient,
    handleSaveSegment,
    handleDeleteSegment,
    handleSaveCompany,
    handleSendInvite,
    handleUpdateMember,
    handleRevokeInvitation,
    handleSaveProject: projectOps.handleSaveProject,
    handleCreateProjectFromProposal: projectOps.handleCreateProjectFromProposal,
    handleDeleteProject: projectOps.handleDeleteProject,
    handleUpdateProjectShare: projectOps.handleUpdateProjectShare,
    handleSaveTask: projectOps.handleSaveTask,
    handleMoveTask: projectOps.handleMoveTask,
    handleDeleteTask: projectOps.handleDeleteTask,
    handleSaveCost: projectOps.handleSaveCost,
    handleDeleteCost: projectOps.handleDeleteCost,
  };
}
