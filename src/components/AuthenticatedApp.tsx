import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import { AlertCircle, KeyRound, RefreshCw } from 'lucide-react';
import { brandConfig } from '../config/loader';
import { calculatePricing } from '../domain/pricing';
import { createDefaultDraft, proposalToDraft } from '../domain/proposalDraft';
import { useWorkspaceData } from '../hooks/useWorkspaceData';
import { useWorkspaceMutations } from '../hooks/useWorkspaceMutations';
import { supabase } from '../lib/supabase';
import type { ServiceLine } from '../types/domain';
import { BrandLogo } from './BrandLogo';
import { ClientsCompanyWorkspace } from './ClientsCompanyWorkspace';
import { ContractWorkspace } from './ContractWorkspace';
import { PricingWorkspace, type ProposalDraft } from './PricingWorkspace';
import { ProposalView } from './ProposalView';
import { ServiceLineSelector } from './ServiceLineSelector';
import { SettingsWorkspace } from './SettingsWorkspace';
import { WorkspaceHeader, type ActiveTab } from './WorkspaceHeader';
import { ProjectsWorkspace } from '../modules/projects/ProjectsWorkspace';

interface AuthenticatedAppProps {
  session: Session;
  needsPasswordSetup: boolean;
  savingPassword: boolean;
  onUpdatePassword: (password: string) => Promise<boolean>;
  onGoToSite: () => void;
  onNotify: (message: string) => void;
}

export function AuthenticatedApp({
  session,
  needsPasswordSetup,
  savingPassword,
  onUpdatePassword,
  onGoToSite,
  onNotify,
}: AuthenticatedAppProps) {
  const data = useWorkspaceData();
  const [activeTab, setActiveTab] = useState<ActiveTab>('pricing');
  const [choosingServiceLine, setChoosingServiceLine] = useState(true);
  const [newPassword, setNewPassword] = useState('');

  const [draft, setDraft] = useState<ProposalDraft>(() =>
    createDefaultDraft('dev_saas', '', brandConfig.segments[0] ?? 'Comércio e varejo'),
  );

  const userId = session.user.id;
  const userEmail = session.user.email ?? '';
  const { loadWorkspaceData } = data;

  useEffect(() => {
    void loadWorkspaceData(userId).then((res) => {
      if (!res) return;
      const { clientsData, proposalsData, segmentsData } = res;
      if (proposalsData.length > 0) {
        setDraft((prev) => (prev.id ? prev : proposalToDraft(proposalsData[0]!)));
      } else if (clientsData.length > 0) {
        setDraft((prev) => ({
          ...prev,
          client_id: prev.client_id || clientsData[0]!.id,
          segment: prev.segment || segmentsData[0]?.name || clientsData[0]!.segment,
        }));
      }
    });
  }, [loadWorkspaceData, userId]);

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
    () => data.clients.find((c) => c.id === draft.client_id) ?? data.clients[0],
    [data.clients, draft.client_id],
  );

  const mutations = useWorkspaceMutations({
    data,
    draft,
    setDraft,
    breakdown,
    activeClient,
    userEmail,
    onNotify,
  });

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const ok = await onUpdatePassword(newPassword);
    if (ok) setNewPassword('');
  }

  if (data.currentUser?.status === 'disabled') {
    return (
      <div className="min-h-screen bg-[#101010] text-white flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white text-[#171717] rounded-2xl p-7 text-center space-y-4">
          <BrandLogo variant="light" className="h-11 w-auto mx-auto" />
          <h1 className="text-lg font-display font-extrabold">Acesso desativado</h1>
          <p className="text-xs text-[#6E6E6E]">
            Sua conta ({data.currentUser.email}) foi desativada por um administrador da Grity
            Studio.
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
    <div className="min-h-screen flex flex-col bg-[#F7F7F5]">
      <WorkspaceHeader
        activeTab={activeTab}
        userEmail={userEmail}
        loadingData={data.loadingData}
        onSelectTab={(tab) => {
          if (tab === 'proposal' || tab === 'contract') setChoosingServiceLine(false);
          setActiveTab(tab);
        }}
        onResetToServiceLine={() => {
          setActiveTab('pricing');
          setChoosingServiceLine(true);
        }}
        onRefresh={() => void data.loadWorkspaceData(userId)}
        onGoToSite={onGoToSite}
        onSignOut={() => void supabase.auth.signOut()}
      />

      {needsPasswordSetup && (
        <div className="no-print bg-[#FFF3E8] border-b border-[#FF7A00]/30 px-4 py-3">
          <form
            onSubmit={handlePasswordSubmit}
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

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-7">
        {data.loadingData && !data.company ? (
          <div className="bg-white border border-[#DEDEDB] rounded-2xl p-12 text-center space-y-2">
            <RefreshCw className="w-6 h-6 text-[#FF7A00] animate-spin mx-auto" />
            <p className="text-sm font-display font-bold text-[#171717]">
              Carregando clientes, propostas, projetos e permissões...
            </p>
          </div>
        ) : data.loadError ? (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-6 flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-display font-bold text-red-900">
                  Falha ao carregar dados
                </h2>
                <p className="text-xs text-red-800 mt-1">{data.loadError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void data.loadWorkspaceData(userId)}
              className="px-3.5 py-2 rounded-xl bg-red-600 text-white text-xs font-display font-bold cursor-pointer"
            >
              Tentar novamente
            </button>
          </div>
        ) : data.company && data.currentUser ? (
          <>
            {activeTab === 'pricing' &&
              (choosingServiceLine ? (
                <ServiceLineSelector
                  clients={data.clients}
                  proposals={data.proposals}
                  onStartServiceLine={(serviceLine: ServiceLine) => {
                    const defaultSeg =
                      data.segments[0]?.name ??
                      activeClient?.segment ??
                      brandConfig.segments[0] ??
                      'Comércio e varejo';
                    setDraft(createDefaultDraft(serviceLine, activeClient?.id ?? '', defaultSeg));
                    setChoosingServiceLine(false);
                  }}
                  onOpenExistingProposal={(proposal) => {
                    setDraft(proposalToDraft(proposal));
                    setChoosingServiceLine(false);
                  }}
                />
              ) : (
                <PricingWorkspace
                  clients={data.clients}
                  segments={data.segments}
                  proposals={data.proposals}
                  draft={draft}
                  breakdown={breakdown}
                  saving={mutations.savingFlags.proposal}
                  onDraftChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
                  onSelectProposal={(proposal) => setDraft(proposalToDraft(proposal))}
                  onNewProposal={() => setChoosingServiceLine(true)}
                  onChangeServiceLine={() => setChoosingServiceLine(true)}
                  onSaveProposal={async () => {
                    await mutations.handleSaveProposal();
                  }}
                  onDeleteProposal={mutations.handleDeleteProposal}
                  onCreateSegment={mutations.handleSaveSegment}
                  onOpenProposalView={() => setActiveTab('proposal')}
                  onOpenContractView={() => setActiveTab('contract')}
                  onOpenClientsTab={() => setActiveTab('clients')}
                />
              ))}

            {activeTab === 'proposal' && (
              <ProposalView
                company={data.company}
                client={activeClient}
                draft={draft}
                breakdown={breakdown}
                onNotify={onNotify}
                onBackToPricing={() => {
                  setChoosingServiceLine(false);
                  setActiveTab('pricing');
                }}
              />
            )}

            {activeTab === 'contract' && (
              <ContractWorkspace
                company={data.company}
                client={activeClient}
                proposalDraft={draft}
                breakdown={breakdown}
                contracts={data.contracts}
                saving={mutations.savingFlags.contract}
                onSaveContract={mutations.handleSaveContract}
                onDeleteContract={mutations.handleDeleteContract}
                onEnsureProposalSaved={mutations.handleEnsureProposalSaved}
              />
            )}

            {activeTab === 'projects' && (
              <ProjectsWorkspace
                clients={data.clients}
                proposals={data.proposals}
                projects={data.projects}
                tasks={data.projectTasks}
                costs={data.projectCosts}
                defaultManagerName={data.currentUser.full_name || data.currentUser.email}
                savingProject={mutations.savingFlags.project}
                savingTask={mutations.savingFlags.task}
                savingCost={mutations.savingFlags.cost}
                onSaveProject={mutations.handleSaveProject}
                onCreateProjectFromProposal={mutations.handleCreateProjectFromProposal}
                onDeleteProject={mutations.handleDeleteProject}
                onUpdateProjectShare={mutations.handleUpdateProjectShare}
                onSaveTask={mutations.handleSaveTask}
                onMoveTask={mutations.handleMoveTask}
                onDeleteTask={mutations.handleDeleteTask}
                onSaveCost={mutations.handleSaveCost}
                onDeleteCost={mutations.handleDeleteCost}
              />
            )}

            {activeTab === 'clients' && (
              <ClientsCompanyWorkspace
                clients={data.clients}
                segments={data.segments}
                isAdmin={data.currentUser.role === 'admin'}
                savingClient={mutations.savingFlags.client}
                onSaveClient={mutations.handleSaveClient}
                onDeleteClient={mutations.handleDeleteClient}
                onCreateSegment={mutations.handleSaveSegment}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsWorkspace
                currentUser={data.currentUser}
                company={data.company}
                clients={data.clients}
                segments={data.segments}
                teamMembers={data.teamMembers}
                invitations={data.invitations}
                auditLogs={data.auditLogs}
                savingCompany={mutations.savingFlags.company}
                sendingInvite={mutations.savingFlags.invite}
                savingMemberId={mutations.savingMemberId}
                onSaveCompany={mutations.handleSaveCompany}
                onSendInvite={mutations.handleSendInvite}
                onUpdateMember={mutations.handleUpdateMember}
                onRevokeInvitation={mutations.handleRevokeInvitation}
                onSaveSegment={mutations.handleSaveSegment}
                onDeleteSegment={mutations.handleDeleteSegment}
              />
            )}
          </>
        ) : null}
      </main>

      <footer className="no-print max-w-7xl w-full mx-auto px-4 sm:px-6 pb-8">
        <div className="rounded-2xl bg-[#101010] text-white px-6 py-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <strong className="font-display text-base font-extrabold text-[#FF7A00]">
              {brandConfig.name}
            </strong>
            <p className="text-xs text-neutral-400">{brandConfig.tagline}</p>
          </div>
          <div className="text-[11px] text-neutral-500 text-right">
            Plataforma Grity · Comercial, Contratos &amp; Gestão de Projetos
          </div>
        </div>
      </footer>
    </div>
  );
}
