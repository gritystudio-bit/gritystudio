import { useCallback, useState } from 'react';
import {
  fetchClients,
  fetchCompanySettings,
  fetchContracts,
  fetchProposals,
  fetchRecentAuditLogs,
  fetchSegments,
} from '../services/commercialService';
import {
  fetchProjectCosts,
  fetchProjects,
  fetchProjectTasks,
} from '../services/projectsService';
import {
  fetchCurrentUserProfile,
  fetchInvitations,
  fetchTeamMembers,
} from '../services/teamService';
import type {
  AuditLogRecord,
  ClientRecord,
  CompanySettings,
  ContractRecord,
  ProjectCostRecord,
  ProjectRecord,
  ProjectTaskRecord,
  ProposalRecord,
  SegmentRecord,
  UserInvitationRecord,
  UserProfileRecord,
} from '../types/domain';

export function useWorkspaceData() {
  const [loadingData, setLoadingData] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [currentUser, setCurrentUser] = useState<UserProfileRecord | null>(null);
  const [company, setCompany] = useState<CompanySettings | null>(null);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [segments, setSegments] = useState<SegmentRecord[]>([]);
  const [proposals, setProposals] = useState<ProposalRecord[]>([]);
  const [contracts, setContracts] = useState<ContractRecord[]>([]);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [projectTasks, setProjectTasks] = useState<ProjectTaskRecord[]>([]);
  const [projectCosts, setProjectCosts] = useState<ProjectCostRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [teamMembers, setTeamMembers] = useState<UserProfileRecord[]>([]);
  const [invitations, setInvitations] = useState<UserInvitationRecord[]>([]);

  const loadWorkspaceData = useCallback(async (userId: string) => {
    setLoadingData(true);
    setLoadError(null);
    try {
      const [
        profileData,
        companyData,
        clientsData,
        segmentsData,
        proposalsData,
        contractsData,
        projectsData,
        tasksData,
        costsData,
        logsData,
      ] = await Promise.all([
        fetchCurrentUserProfile(userId),
        fetchCompanySettings(),
        fetchClients(),
        fetchSegments(),
        fetchProposals(),
        fetchContracts(),
        fetchProjects(),
        fetchProjectTasks(),
        fetchProjectCosts(),
        fetchRecentAuditLogs(30),
      ]);

      setCurrentUser(profileData);
      setCompany(companyData);
      setClients(clientsData);
      setSegments(segmentsData);
      setProposals(proposalsData);
      setContracts(contractsData);
      setProjects(projectsData);
      setProjectTasks(tasksData);
      setProjectCosts(costsData);
      setAuditLogs(logsData);

      if (profileData?.role === 'admin') {
        const [membersData, invitesData] = await Promise.all([
          fetchTeamMembers(),
          fetchInvitations(),
        ]);
        setTeamMembers(membersData);
        setInvitations(invitesData);
      } else {
        setTeamMembers([]);
        setInvitations([]);
      }

      return { clientsData, proposalsData, segmentsData };
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Erro ao carregar dados do Supabase.');
      return null;
    } finally {
      setLoadingData(false);
    }
  }, []);

  const refreshLogs = useCallback(async () => {
    const logs = await fetchRecentAuditLogs(30);
    setAuditLogs(logs);
  }, []);

  return {
    loadingData,
    loadError,
    currentUser,
    company,
    setCompany,
    clients,
    setClients,
    segments,
    setSegments,
    proposals,
    setProposals,
    contracts,
    setContracts,
    projects,
    setProjects,
    projectTasks,
    setProjectTasks,
    projectCosts,
    setProjectCosts,
    auditLogs,
    teamMembers,
    setTeamMembers,
    invitations,
    setInvitations,
    loadWorkspaceData,
    refreshLogs,
  };
}
