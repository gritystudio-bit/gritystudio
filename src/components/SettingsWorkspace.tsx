import { Lock, Shield } from 'lucide-react';
import type { SendInviteInput } from '../services/teamService';
import type {
  AuditLogRecord,
  ClientRecord,
  CompanySettings,
  SegmentRecord,
  UserAccountStatus,
  UserInvitationRecord,
  UserProfileRecord,
  UserRole,
} from '../types/domain';
import { SettingsTeamPanel } from './settings/SettingsTeamPanel';
import { SettingsCompanySegmentsPanel } from './settings/SettingsCompanySegmentsPanel';

interface SettingsWorkspaceProps {
  currentUser: UserProfileRecord;
  company: CompanySettings;
  clients: ClientRecord[];
  segments: SegmentRecord[];
  teamMembers: UserProfileRecord[];
  invitations: UserInvitationRecord[];
  auditLogs: AuditLogRecord[];
  savingCompany: boolean;
  sendingInvite: boolean;
  savingMemberId: string | null;
  onSaveCompany: (payload: Omit<CompanySettings, 'id' | 'slug' | 'updated_at'>) => Promise<void>;
  onSendInvite: (input: SendInviteInput) => Promise<boolean>;
  onUpdateMember: (params: {
    userId: string;
    email: string;
    fullName: string;
    role: UserRole;
    status: UserAccountStatus;
    clientIds: string[];
  }) => Promise<void>;
  onRevokeInvitation: (invitationId: string, email: string) => Promise<void>;
  onSaveSegment: (input: {
    id?: string;
    name: string;
    description: string;
  }) => Promise<SegmentRecord | null>;
  onDeleteSegment: (id: string, name: string) => Promise<void>;
}

export function SettingsWorkspace({
  currentUser,
  company,
  clients,
  segments,
  teamMembers,
  invitations,
  auditLogs,
  savingCompany,
  sendingInvite,
  savingMemberId,
  onSaveCompany,
  onSendInvite,
  onUpdateMember,
  onRevokeInvitation,
  onSaveSegment,
  onDeleteSegment,
}: SettingsWorkspaceProps) {
  const isAdmin = currentUser.role === 'admin';

  return (
    <div className="space-y-6">
      <section className="rounded-[22px] bg-[#101010] text-white p-6 md:p-7 relative overflow-hidden shadow-xl">
        <div className="pointer-events-none absolute -right-24 -top-28 w-72 h-72 rounded-full border border-[#FF7A00]/25" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-[10px] font-display font-extrabold uppercase tracking-[2px] text-[#FF7A00]">
              Configurações · Controle de Acesso RLS
            </div>
            <h1 className="text-2xl font-display font-extrabold tracking-tight mt-1">
              Equipe, Convites &amp; Dados da Grity Studio
            </h1>
            <p className="text-xs text-neutral-300 mt-1 max-w-2xl">
              Convide pessoas por e-mail e defina exatamente quais clientes da base cada usuário
              pode acessar. O isolamento é aplicado diretamente no Postgres via Row Level Security.
            </p>
          </div>
          <div className="bg-white/[0.06] border border-white/10 rounded-xl px-4 py-3 text-xs">
            <span className="block text-neutral-400 text-[10px] uppercase tracking-wider">
              Seu perfil atual
            </span>
            <strong className="text-white block mt-0.5">{currentUser.email}</strong>
            <span className="inline-flex items-center gap-1 mt-1 text-[11px] font-bold text-[#FF7A00]">
              <Shield className="w-3 h-3" />
              {isAdmin
                ? 'Administrador (Acesso Total)'
                : `Membro (${clients.length} cliente(s) liberado(s))`}
            </span>
          </div>
        </div>
      </section>

      {!isAdmin ? (
        <section className="bg-white border border-[#DEDEDB] rounded-2xl p-6 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-sm font-display font-bold text-[#171717]">
            <Lock className="w-4 h-4 text-[#FF7A00]" />
            Acesso Restrito por Cliente
          </div>
          <p className="text-xs text-[#6E6E6E]">
            Sua conta tem perfil de <strong>Membro</strong>. Apenas administradores podem enviar
            novos convites ou alterar configurações institucionais da Grity Studio.
          </p>
          <div>
            <span className="text-[11px] font-display font-bold uppercase tracking-wider text-[#6E6E6E]">
              Clientes liberados para você:
            </span>
            <div className="flex flex-wrap gap-2 mt-2">
              {clients.length === 0 ? (
                <span className="text-xs text-[#6E6E6E]">Nenhum cliente liberado no momento.</span>
              ) : (
                clients.map((c) => (
                  <span
                    key={c.id}
                    className="px-3 py-1 rounded-full text-xs font-semibold bg-[#FFF3E8] text-[#E56900] border border-[#FF7A00]/30"
                  >
                    {c.name}
                  </span>
                ))
              )}
            </div>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <SettingsTeamPanel
            currentUser={currentUser}
            clients={clients}
            teamMembers={teamMembers}
            invitations={invitations}
            sendingInvite={sendingInvite}
            savingMemberId={savingMemberId}
            onSendInvite={onSendInvite}
            onUpdateMember={onUpdateMember}
            onRevokeInvitation={onRevokeInvitation}
          />
          <SettingsCompanySegmentsPanel
            company={company}
            segments={segments}
            auditLogs={auditLogs}
            savingCompany={savingCompany}
            onSaveCompany={onSaveCompany}
            onSaveSegment={onSaveSegment}
            onDeleteSegment={onDeleteSegment}
          />
        </div>
      )}
    </div>
  );
}
