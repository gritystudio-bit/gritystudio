export { fetchRecentAuditLogs } from './auditService';
export {
  deleteClient,
  deleteSegment,
  fetchClients,
  fetchCompanySettings,
  fetchSegments,
  saveClient,
  saveSegment,
  updateCompanySettings,
  type UpsertClientInput,
} from './clientsSegmentsService';
export {
  deleteContract,
  deleteProposal,
  fetchContracts,
  fetchProposals,
  saveContract,
  saveProposal,
  type SaveContractInput,
  type SaveProposalInput,
} from './proposalsContractsService';
