import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  Calculator,
  FileText,
  FileSignature,
  Users,
  Settings,
  LogOut,
  RefreshCw,
  AlertCircle,
  KeyRound,
} from 'lucide-react';
import { brandConfig, getServiceLineMeta, pricingConfig } from './config/loader';
import { buildScopeItemsFromCodes, calculatePricing } from './domain/pricing';
import { generateDocumentCode } from './domain/formatters';
import { supabase } from './lib/supabase';
import {
  deleteClient,
  deleteContract,
  deleteProposal,
  deleteSegment,
  fetchClients,
  fetchCompanySettings,
  fetchContracts,
  fetchProposals,
  fetchRecentAuditLogs,
  fetchSegments,
  saveClient,
  saveContract,
  saveProposal,
  saveSegment,
  updateCompanySettings,
  type SaveContractInput,
  type UpsertClientInput,
} from './services/commercialService';
import {
  fetchCurrentUserProfile,
  fetchInvitations,
  fetchTeamMembers,
  revokeInvitation,
  sendMemberInvite,
  updateMemberPermissions,
  type SendInviteInput,
} from './services/teamService';
import type {
  AuditLogRecord,
  ClientRecord,
  CompanySettings,
  ContractRecord,
  ProposalRecord,
  SegmentRecord,
  ServiceLine,
  UserAccountStatus,
  UserInvitationRecord,
  UserProfileRecord,
  UserRole,
} from './types/domain';
import { AuthScreen } from './components/AuthScreen';
import { BrandLogo } from './components/BrandLogo';
import { ServiceLineSelector } from './components/ServiceLineSelector';
import { PricingWorkspace, type ProposalDraft } from './components/PricingWorkspace';
import { ProposalView } from './components/ProposalView';
import { ContractWorkspace } from './components/ContractWorkspace';
import { ClientsCompanyWorkspace } from './components/ClientsCompanyWorkspace';
import { SettingsWorkspace } from './components/SettingsWorkspace';

type ActiveTab = 'pricing' | 'proposal' | 'contract' | 'clients' | 'settings';

function createDefaultDraft(
  serviceLine: ServiceLine,
  clientId: string,
  segment: string,
): ProposalDraft {
  const serviceMeta = getServiceLineMeta(serviceLine);
  const serviceDef = pricingConfig.serviceDefaults[serviceLine];
  const defaultPreset = pricingConfig.milestonePresets[0];
  const scopeItems = buildScopeItemsFromCodes(serviceDef.defaultModuleCodes);

  return {
    code: generateDocumentCode('GRT'),
    client_id: clientId,
    service_line: serviceLine,
    title: serviceMeta.defaultProjectTitle,
    segment,
    status: 'draft',
    delivery_weeks: serviceDef.deliveryWeeks,
    validity_days: pricingConfig.defaults.validityDays,
    selected_module_codes: scopeItems.map((i) => i.code),
    scope_items: scopeItems,
    extra_dev_hours: 0,
    hourly_rate: serviceDef.hourlyRate,
    complexity_factor: serviceDef.complexityFactor,
    ip_model: serviceDef.ipModel,
    setup_discount_pct: pricingConfig.defaults.setupDiscountPct,
    installments: pricingConfig.defaults.installments,
    infra_cost: serviceDef.infraCost,
    support_hours: serviceDef.supportHours,
    users_count: serviceDef.usersCount,
    fidelity_months: serviceDef.fidelityMonths,
    tax_rate: pricingConfig.defaults.taxRate,
    profit_margin: pricingConfig.defaults.profitMargin,
    payment_milestones: defaultPreset ? defaultPreset.milestones.map((m) => ({ ...m })) : [],
    notes: '',
  };
}

function proposalToDraft(proposal: ProposalRecord): ProposalDraft {
  return {
    id: proposal.id,
    code: proposal.code,
    client_id: proposal.client_id,
    service_line: proposal.service_line,
    title: proposal.title,
    segment: proposal.segment,
    status: proposal.status,
    delivery_weeks: proposal.delivery_weeks,
    validity_days: proposal.validity_days,
    selected_module_codes: proposal.selected_module_codes,
    scope_items:
      proposal.scope_items.length > 0
        ? proposal.scope_items
        : buildScopeItemsFromCodes(proposal.selected_module_codes),
    extra_dev_hours: proposal.extra_dev_hours,
    hourly_rate: proposal.hourly_rate,
    complexity_factor: proposal.complexity_factor,
    ip_model: proposal.ip_model,
    setup_discount_pct: proposal.setup_discount_pct,
    installments: proposal.installments,
    infra_cost: proposal.infra_cost,
    support_hours: proposal.support_hours,
    users_count: proposal.users_count,
    fidelity_months: proposal.fidelity_months,
    tax_rate: proposal.tax_rate,
    profit_margin: proposal.profit_margin,
    payment_milestones: proposal.payment_milestones,
    notes: proposal.notes,
  };
}

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [needsPasswordSetup, setNeedsPasswordSetup] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [activeTab, setActiveTab] = useState<ActiveTab>('pricing');
  const [choosingServiceLine, setChoosingServiceLine] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [currentUser, setCurrentUser] = useState<UserProfileRecord | null>(null);
  const [company, setCompany] = useState<CompanySettings | null>(null);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [segments, setSegments] = useState<SegmentRecord[]>([]);
  const [proposals, setProposals] = useState<ProposalRecord[]>([]);
  const [contracts, setContracts] = useState<ContractRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [teamMembers, setTeamMembers] = useState<UserProfileRecord[]>([]);
  const [invitations, setInvitations] = useState<UserInvitationRecord[]>([]);

  const [draft, setDraft] = useState<ProposalDraft>(() =>
    createDefaultDraft('dev_saas', '', brandConfig.segments[0] ?? 'Gestão e negócios'),
  );

  const [savingProposal, setSavingProposal] = useState(false);
  const [savingContract, setSavingContract] = useState(false);
  const [savingClient, setSavingClient] = useState(false);
  const [savingCompany, setSavingCompany] = useState(false);
  const [sendingInvite, setSendingInvite] = useState(false);
  const [savingMemberId, setSavingMemberId] = useState<string | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 3600);
  }, []);

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const authError =
      searchParams.get('error_description') || hashParams.get('error_description');
    if (authError) {
      notify(`Link de acesso inválido ou expirado: ${authError}`);
      window.history.replaceState({}, document.title, '/');
    }

    const isInviteOrRecovery =
      searchParams.get('invite') === '1' ||
      searchParams.get('type') === 'invite' ||
      searchParams.get('type') === 'recovery' ||
      hashParams.get('type') === 'invite' ||
      hashParams.get('type') === 'recovery';

    if (isInviteOrRecovery) {
      setNeedsPasswordSetup(true);
    }

    const tokenHash = searchParams.get('token_hash');
    const otpType = searchParams.get('type');

    let mounted = true;
    async function initAuth() {
      if (tokenHash && (otpType === 'invite' || otpType === 'recovery' || otpType === 'magiclink')) {
        const { data, error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: otpType,
        });
        if (!mounted) return;
        if (error) {
          notify(`Link de convite inválido ou expirado: ${error.message}`);
          window.history.replaceState({}, document.title, '/');
        } else {
          setSession(data.session);
          setNeedsPasswordSetup(true);
          window.history.replaceState({}, document.title, '/?invite=1');
        }
        setAuthReady(true);
        return;
      }

      const { data } = await supabase.auth.getSession();
      if (!mounted) return;
      setSession(data.session);
      setAuthReady(true);
    }

    void initAuth();

    const { data: subscription } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      setAuthReady(true);
      if (event === 'PASSWORD_RECOVERY') {
        setNeedsPasswordSetup(true);
      }
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, [notify]);

  const loadWorkspaceData = useCallback(async (userId: string) => {
    setLoadingData(true);
    setLoadError(null);
    try {
      const profile = await fetchCurrentUserProfile(userId);
      setCurrentUser(profile);

      if (!profile || profile.status === 'disabled') {
        setLoadingData(false);
        return;
      }

      const [companyData, clientsData, segmentsData, proposalsData, contractsData, logsData] =
        await Promise.all([
          fetchCompanySettings(),
          fetchClients(),
          fetchSegments(),
          fetchProposals(),
          fetchContracts(),
          fetchRecentAuditLogs(25),
        ]);

      setCompany(companyData);
      setClients(clientsData);
      setSegments(segmentsData);
      setProposals(proposalsData);
      setContracts(contractsData);
      setAuditLogs(logsData);

      if (profile.role === 'admin') {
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

      if (proposalsData[0]) {
        setDraft(proposalToDraft(proposalsData[0]));
      } else if (clientsData[0]) {
        setDraft(createDefaultDraft('dev_saas', clientsData[0].id, clientsData[0].segment));
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao carregar dados.';
      setLoadError(msg);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (session?.user.id) {
      void loadWorkspaceData(session.user.id);
    }
  }, [session?.user.id, loadWorkspaceData]);

  const breakdown = useMemo(
    () =>
      calculatePricing({
        serviceLine: draft.service_line,
        scopeItems: draft.scope_items,
        extraDevHours: draft.extra_dev_hours,
        hourlyRate: draft.hourly_rate,
        complexityFactor: draft.complexity_factor,
        ipModel: draft.ip_model,
        setupDiscountPct: draft.setup_discount_pct,
        installments: draft.installments,
        infraCost: draft.infra_cost,
        supportHours: draft.support_hours,
        usersCount: draft.users_count,
        fidelityMonths: draft.fidelity_months,
        taxRate: draft.tax_rate,
        profitMargin: draft.profit_margin,
      }),
    [draft],
  );

  const activeClient = useMemo(
    () => clients.find((c) => c.id === draft.client_id),
    [clients, draft.client_id],
  );

  function handleStartServiceLine(serviceLine: ServiceLine) {
    const firstClient = clients[0];
    const fallbackSeg =
      segments[0]?.name ?? brandConfig.segments[0] ?? 'Comércio e varejo';
    setDraft(
      createDefaultDraft(
        serviceLine,
        firstClient?.id ?? '',
        firstClient?.segment || fallbackSeg,
      ),
    );
    setChoosingServiceLine(false);
    setActiveTab('pricing');
  }

  function handleOpenExistingProposal(proposal: ProposalRecord) {
    setDraft(proposalToDraft(proposal));
    setChoosingServiceLine(false);
    setActiveTab('pricing');
  }

  async function handleSetInvitedPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newPassword.length < 6) {
      notify('A senha precisa ter no mínimo 6 caracteres.');
      return;
    }
    setSavingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setNeedsPasswordSetup(false);
      setNewPassword('');
      window.history.replaceState({}, document.title, '/');
      notify('Senha definida com sucesso! Bem-vindo à Grity Studio.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao definir senha.');
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleSaveProposal(): Promise<string | null> {
    if (!draft.client_id) {
      notify('Selecione um cliente antes de salvar a proposta.');
      return null;
    }
    setSavingProposal(true);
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
        selected_module_codes: draft.scope_items.map((i) => i.code),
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

      setDraft(proposalToDraft(saved));
      setProposals((prev) => {
        const exists = prev.some((p) => p.id === saved.id);
        return exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev];
      });
      setAuditLogs(await fetchRecentAuditLogs(25));
      notify(`Proposta ${saved.code} salva com sucesso!`);
      return saved.id;
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao salvar proposta.');
      return null;
    } finally {
      setSavingProposal(false);
    }
  }

  async function handleSaveContract(payload: SaveContractInput): Promise<ContractRecord | null> {
    setSavingContract(true);
    try {
      const saved = await saveContract(payload);
      setContracts((prev) => {
        const exists = prev.some((c) => c.id === saved.id);
        return exists ? prev.map((c) => (c.id === saved.id ? saved : c)) : [saved, ...prev];
      });
      setAuditLogs(await fetchRecentAuditLogs(25));
      notify(`Contrato ${saved.code} salvo com sucesso!`);
      return saved;
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao salvar contrato.');
      return null;
    } finally {
      setSavingContract(false);
    }
  }

  async function handleSaveClient(input: UpsertClientInput): Promise<ClientRecord | null> {
    setSavingClient(true);
    try {
      const saved = await saveClient(input);
      setClients((prev) => {
        const exists = prev.some((c) => c.id === saved.id);
        return exists ? prev.map((c) => (c.id === saved.id ? saved : c)) : [saved, ...prev];
      });
      if (!draft.client_id) {
        setDraft((prev) => ({ ...prev, client_id: saved.id, segment: saved.segment }));
      }
      setAuditLogs(await fetchRecentAuditLogs(25));
      notify(`Cliente "${saved.name}" salvo com sucesso!`);
      return saved;
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao salvar cliente.');
      return null;
    } finally {
      setSavingClient(false);
    }
  }

  async function handleSaveCompany(
    payload: Omit<CompanySettings, 'id' | 'slug' | 'updated_at'>,
  ): Promise<void> {
    if (!company) return;
    setSavingCompany(true);
    try {
      const updated = await updateCompanySettings(company.id, payload);
      setCompany(updated);
      setAuditLogs(await fetchRecentAuditLogs(25));
      notify('Dados da Grity Studio atualizados!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao atualizar empresa.');
    } finally {
      setSavingCompany(false);
    }
  }

  async function handleSendInvite(input: SendInviteInput): Promise<boolean> {
    setSendingInvite(true);
    try {
      const result = await sendMemberInvite(input);
      const [membersData, invitesData, logsData] = await Promise.all([
        fetchTeamMembers(),
        fetchInvitations(),
        fetchRecentAuditLogs(25),
      ]);
      setTeamMembers(membersData);
      setInvitations(invitesData);
      setAuditLogs(logsData);
      notify(result.message);
      return true;
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao enviar convite.');
      return false;
    } finally {
      setSendingInvite(false);
    }
  }

  async function handleUpdateMember(params: {
    userId: string;
    email: string;
    fullName: string;
    role: UserRole;
    status: UserAccountStatus;
    clientIds: string[];
  }): Promise<void> {
    setSavingMemberId(params.userId);
    try {
      await updateMemberPermissions(params);
      const [membersData, logsData] = await Promise.all([
        fetchTeamMembers(),
        fetchRecentAuditLogs(25),
      ]);
      setTeamMembers(membersData);
      setAuditLogs(logsData);
      notify(`Permissões de ${params.email} atualizadas!`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao atualizar permissões.');
    } finally {
      setSavingMemberId(null);
    }
  }

  async function handleSaveSegment(input: {
    id?: string;
    name: string;
    description: string;
  }): Promise<SegmentRecord | null> {
    try {
      const saved = await saveSegment(input);
      setSegments((prev) => {
        const exists = prev.some((s) => s.id === saved.id);
        return exists ? prev.map((s) => (s.id === saved.id ? saved : s)) : [...prev, saved];
      });
      setAuditLogs(await fetchRecentAuditLogs(25));
      notify(`Segmento "${saved.name}" salvo!`);
      return saved;
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao salvar segmento.');
      return null;
    }
  }

  async function handleDeleteSegment(id: string, name: string): Promise<void> {
    try {
      await deleteSegment(id, name);
      setSegments((prev) => prev.filter((s) => s.id !== id));
      setAuditLogs(await fetchRecentAuditLogs(25));
      notify(`Segmento "${name}" excluído.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao excluir segmento.');
    }
  }

  async function handleDeleteClient(id: string, name: string): Promise<boolean> {
    try {
      await deleteClient(id, name);
      setClients((prev) => prev.filter((c) => c.id !== id));
      setAuditLogs(await fetchRecentAuditLogs(25));
      notify(`Cliente "${name}" excluído.`);
      return true;
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao excluir cliente.');
      return false;
    }
  }

  async function handleDeleteProposal(id: string, code: string): Promise<void> {
    try {
      await deleteProposal(id, code);
      const next = proposals.filter((p) => p.id !== id);
      setProposals(next);
      if (next[0]) {
        setDraft(proposalToDraft(next[0]));
      } else {
        setChoosingServiceLine(true);
      }
      setAuditLogs(await fetchRecentAuditLogs(25));
      notify(`Proposta ${code} excluída.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao excluir proposta.');
    }
  }

  async function handleDeleteContract(id: string, code: string): Promise<boolean> {
    try {
      await deleteContract(id, code);
      setContracts((prev) => prev.filter((c) => c.id !== id));
      setAuditLogs(await fetchRecentAuditLogs(25));
      notify(`Contrato ${code} excluído.`);
      return true;
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao excluir contrato.');
      return false;
    }
  }

  async function handleRevokeInvitation(invitationId: string, email: string): Promise<void> {
    try {
      await revokeInvitation(invitationId, email);
      const [invitesData, logsData] = await Promise.all([
        fetchInvitations(),
        fetchRecentAuditLogs(25),
      ]);
      setInvitations(invitesData);
      setAuditLogs(logsData);
      notify(`Convite de ${email} revogado.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao revogar convite.');
    }
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#101010] text-white flex items-center justify-center">
        <div className="text-center space-y-3">
          <BrandLogo variant="dark" className="h-12 w-auto mx-auto" />
          <p className="text-xs text-neutral-400">Carregando ambiente...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  if (currentUser?.status === 'disabled') {
    return (
      <div className="min-h-screen bg-[#101010] text-white flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white text-[#171717] rounded-2xl p-7 text-center space-y-4">
          <BrandLogo variant="light" className="h-11 w-auto mx-auto" />
          <h1 className="text-lg font-display font-extrabold">Acesso desativado</h1>
          <p className="text-xs text-[#6E6E6E]">
            Sua conta ({currentUser.email}) foi desativada por um administrador da Grity Studio.
          </p>
          <button
            type="button"
            onClick={() => void supabase.auth.signOut()}
            className="px-4 py-2.5 rounded-xl bg-[#101010] text-white text-xs font-display font-bold cursor-pointer"
          >
            Sair
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* TOPBAR ESCURA GRITY STUDIO */}
      <header className="no-print sticky top-0 z-30 bg-[#101010]/95 backdrop-blur border-b border-white/10 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-16 py-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setActiveTab('pricing');
                setChoosingServiceLine(true);
              }}
              className="cursor-pointer"
              title="Voltar à seleção de frente"
            >
              <BrandLogo variant="dark" className="h-9 w-auto" />
            </button>
            <div className="hidden md:block h-6 w-px bg-white/15" />
            <nav className="flex items-center gap-1 flex-wrap" aria-label="Módulos comerciais">
              <button
                type="button"
                onClick={() => setActiveTab('pricing')}
                className={`px-3 py-1.5 rounded-lg text-xs font-display font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  activeTab === 'pricing'
                    ? 'bg-[#FF7A00] text-white'
                    : 'text-neutral-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Calculator className="w-3.5 h-3.5" />
                Precificação
              </button>
              <button
                type="button"
                onClick={() => {
                  setChoosingServiceLine(false);
                  setActiveTab('proposal');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-display font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  activeTab === 'proposal'
                    ? 'bg-[#FF7A00] text-white'
                    : 'text-neutral-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                Proposta PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  setChoosingServiceLine(false);
                  setActiveTab('contract');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-display font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  activeTab === 'contract'
                    ? 'bg-[#FF7A00] text-white'
                    : 'text-neutral-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <FileSignature className="w-3.5 h-3.5" />
                Contrato
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('clients')}
                className={`px-3 py-1.5 rounded-lg text-xs font-display font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  activeTab === 'clients'
                    ? 'bg-[#FF7A00] text-white'
                    : 'text-neutral-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Clientes
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className={`px-3 py-1.5 rounded-lg text-xs font-display font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  activeTab === 'settings'
                    ? 'bg-[#FF7A00] text-white'
                    : 'text-neutral-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Settings className="w-3.5 h-3.5" />
                Configurações
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden xl:inline text-[11px] text-neutral-400">
              {session.user.email}
            </span>
            <button
              type="button"
              onClick={() => void loadWorkspaceData(session.user.id)}
              title="Recarregar dados"
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-neutral-200 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => void supabase.auth.signOut()}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </div>
      </header>

      {/* BANNER PARA CONVIDADO DEFINIR SENHA */}
      {needsPasswordSetup && (
        <div className="no-print bg-[#FFF3E8] border-b border-[#FF7A00]/30 px-4 py-3">
          <form
            onSubmit={handleSetInvitedPassword}
            className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2 text-xs text-[#171717]">
              <KeyRound className="w-4 h-4 text-[#FF7A00]" />
              <strong>Bem-vindo via convite!</strong> Defina sua senha definitiva para os próximos
              acessos:
            </div>
            <div className="flex items-center gap-2">
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nova senha (mín. 6 caracteres)"
                className="px-3 py-1.5 text-xs rounded-lg border border-[#DEDEDB] bg-white"
              />
              <button
                type="submit"
                disabled={savingPassword}
                className="px-3.5 py-1.5 rounded-lg bg-[#FF7A00] text-white text-xs font-display font-bold cursor-pointer"
              >
                {savingPassword ? 'Salvando...' : 'Definir Senha'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CONTEÚDO PRINCIPAL */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-7">
        {loadingData && !company ? (
          <div className="bg-white border border-[#DEDEDB] rounded-2xl p-12 text-center space-y-2">
            <RefreshCw className="w-6 h-6 text-[#FF7A00] animate-spin mx-auto" />
            <p className="text-sm font-display font-bold text-[#171717]">
              Carregando clientes, propostas e permissões...
            </p>
          </div>
        ) : loadError ? (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-6 flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-display font-bold text-red-900">
                  Falha ao carregar dados
                </h2>
                <p className="text-xs text-red-800 mt-1">{loadError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void loadWorkspaceData(session.user.id)}
              className="px-3.5 py-2 rounded-xl bg-red-600 text-white text-xs font-display font-bold cursor-pointer"
            >
              Tentar novamente
            </button>
          </div>
        ) : company && currentUser ? (
          <>
            {activeTab === 'pricing' &&
              (choosingServiceLine ? (
                <ServiceLineSelector
                  clients={clients}
                  proposals={proposals}
                  onStartServiceLine={handleStartServiceLine}
                  onOpenExistingProposal={handleOpenExistingProposal}
                />
              ) : (
                <PricingWorkspace
                  clients={clients}
                  segments={segments}
                  proposals={proposals}
                  draft={draft}
                  breakdown={breakdown}
                  saving={savingProposal}
                  onDraftChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
                  onSelectProposal={(proposal) => setDraft(proposalToDraft(proposal))}
                  onNewProposal={() => setChoosingServiceLine(true)}
                  onChangeServiceLine={() => setChoosingServiceLine(true)}
                  onSaveProposal={async () => {
                    await handleSaveProposal();
                  }}
                  onDeleteProposal={handleDeleteProposal}
                  onCreateSegment={handleSaveSegment}
                  onOpenProposalView={() => setActiveTab('proposal')}
                  onOpenContractView={() => setActiveTab('contract')}
                  onOpenClientsTab={() => setActiveTab('clients')}
                />
              ))}

            {activeTab === 'proposal' && (
              <ProposalView
                company={company}
                client={activeClient}
                draft={draft}
                breakdown={breakdown}
                onNotify={notify}
                onBackToPricing={() => {
                  setChoosingServiceLine(false);
                  setActiveTab('pricing');
                }}
              />
            )}

            {activeTab === 'contract' && (
              <ContractWorkspace
                company={company}
                client={activeClient}
                proposalDraft={draft}
                breakdown={breakdown}
                contracts={contracts}
                saving={savingContract}
                onSaveContract={handleSaveContract}
                onDeleteContract={handleDeleteContract}
                onEnsureProposalSaved={handleSaveProposal}
              />
            )}

            {activeTab === 'clients' && (
              <ClientsCompanyWorkspace
                clients={clients}
                segments={segments}
                isAdmin={currentUser.role === 'admin'}
                savingClient={savingClient}
                onSaveClient={handleSaveClient}
                onDeleteClient={handleDeleteClient}
                onCreateSegment={handleSaveSegment}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsWorkspace
                currentUser={currentUser}
                company={company}
                clients={clients}
                segments={segments}
                teamMembers={teamMembers}
                invitations={invitations}
                auditLogs={auditLogs}
                savingCompany={savingCompany}
                sendingInvite={sendingInvite}
                savingMemberId={savingMemberId}
                onSaveCompany={handleSaveCompany}
                onSendInvite={handleSendInvite}
                onUpdateMember={handleUpdateMember}
                onRevokeInvitation={handleRevokeInvitation}
                onSaveSegment={handleSaveSegment}
                onDeleteSegment={handleDeleteSegment}
              />
            )}
          </>
        ) : null}
      </main>

      {/* RODAPÉ INSTITUCIONAL */}
      <footer className="no-print max-w-7xl w-full mx-auto px-4 sm:px-6 pb-8">
        <div className="rounded-2xl bg-[#101010] text-white px-6 py-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <strong className="font-display text-base font-extrabold text-[#FF7A00]">
              {brandConfig.name}
            </strong>
            <p className="text-xs text-neutral-400">{brandConfig.tagline}</p>
          </div>
          <div className="text-[11px] text-neutral-500 text-right">
            Suíte Comercial · Dev SaaS &amp; Consultoria Financeira, Tributária e Gestão
          </div>
        </div>
      </footer>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 bg-[#101010] text-white border-l-4 border-[#FF7A00] px-4 py-3 rounded-xl shadow-2xl text-xs font-semibold max-w-md"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
