import { useState, type FormEvent } from 'react';
import { Ban, Check, MailPlus, Save, Users } from 'lucide-react';
import type { SendInviteInput } from '../../services/teamService';
import type {
  ClientRecord,
  UserAccountStatus,
  UserInvitationRecord,
  UserProfileRecord,
  UserRole,
} from '../../types/domain';

interface SettingsTeamPanelProps {
  currentUser: UserProfileRecord;
  clients: ClientRecord[];
  teamMembers: UserProfileRecord[];
  invitations: UserInvitationRecord[];
  sendingInvite: boolean;
  savingMemberId: string | null;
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
}

export function SettingsTeamPanel({
  currentUser,
  clients,
  teamMembers,
  invitations,
  sendingInvite,
  savingMemberId,
  onSendInvite,
  onUpdateMember,
  onRevokeInvitation,
}: SettingsTeamPanelProps) {
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('member');
  const [inviteClientIds, setInviteClientIds] = useState<string[]>(
    clients[0] ? [clients[0].id] : [],
  );

  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState<UserRole>('member');
  const [editStatus, setEditStatus] = useState<UserAccountStatus>('active');
  const [editName, setEditName] = useState('');
  const [editClientIds, setEditClientIds] = useState<string[]>([]);

  function toggleInviteClient(clientId: string) {
    setInviteClientIds((prev) =>
      prev.includes(clientId) ? prev.filter((id) => id !== clientId) : [...prev, clientId],
    );
  }

  function toggleEditClient(clientId: string) {
    setEditClientIds((prev) =>
      prev.includes(clientId) ? prev.filter((id) => id !== clientId) : [...prev, clientId],
    );
  }

  function startEditMember(member: UserProfileRecord) {
    setEditingMemberId(member.id);
    setEditName(member.full_name);
    setEditRole(member.role);
    setEditStatus(member.status);
    setEditClientIds(member.allowed_client_ids);
  }

  async function handleInviteSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const ok = await onSendInvite({
      email: inviteEmail,
      fullName: inviteName,
      role: inviteRole,
      clientIds: inviteRole === 'admin' ? [] : inviteClientIds,
    });
    if (ok) {
      setInviteEmail('');
      setInviteName('');
      setInviteRole('member');
      setInviteClientIds(clients[0] ? [clients[0].id] : []);
    }
  }

  function getClientName(clientId: string): string {
    return clients.find((c) => c.id === clientId)?.name ?? 'Cliente removido';
  }

  return (
    <div className="lg:col-span-7 space-y-6">
      <section className="bg-white border border-[#DEDEDB] rounded-2xl p-6 shadow-sm">
        <div className="pb-4 mb-5 border-b border-[#DEDEDB]">
          <div className="text-[10px] font-display font-extrabold uppercase tracking-[1.8px] text-[#FF7A00]">
            01 · Convidar Pessoa (Supabase Auth + Edge Function)
          </div>
          <h2 className="text-base font-display font-extrabold text-[#171717] flex items-center gap-2 mt-0.5">
            <MailPlus className="w-4 h-4 text-[#FF7A00]" />
            Enviar Convite com Liberação de Clientes
          </h2>
        </div>

        <form onSubmit={handleInviteSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="inv-email" className="block text-xs font-semibold mb-1">
                E-mail do convidado *
              </label>
              <input
                id="inv-email"
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="pessoa@empresa.com.br"
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
              />
            </div>
            <div>
              <label htmlFor="inv-name" className="block text-xs font-semibold mb-1">
                Nome completo
              </label>
              <input
                id="inv-name"
                type="text"
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                placeholder="Nome do usuário"
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="inv-role" className="block text-xs font-semibold mb-1">
              Nível de Permissão
            </label>
            <select
              id="inv-role"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value === 'admin' ? 'admin' : 'member')}
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB] bg-white focus:outline-none focus:border-[#FF7A00]"
            >
              <option value="member">
                Membro - Acesso restrito aos clientes selecionados abaixo
              </option>
              <option value="admin">
                Administrador - Acesso total a todos os clientes e configurações
              </option>
            </select>
          </div>

          {inviteRole === 'member' && (
            <div className="rounded-xl bg-[#F7F7F5] border border-[#DEDEDB] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-display font-bold text-[#171717]">
                  Clientes liberados na base ({inviteClientIds.length} selecionado
                  {inviteClientIds.length === 1 ? '' : 's'})
                </span>
                <div className="flex gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setInviteClientIds(clients.map((c) => c.id))}
                    className="font-semibold text-[#FF7A00] hover:underline cursor-pointer"
                  >
                    Selecionar todos
                  </button>
                  <button
                    type="button"
                    onClick={() => setInviteClientIds([])}
                    className="font-semibold text-[#6E6E6E] hover:underline cursor-pointer"
                  >
                    Limpar
                  </button>
                </div>
              </div>

              {clients.length === 0 ? (
                <p className="text-xs text-[#6E6E6E]">
                  Cadastre ao menos um cliente na aba Clientes antes de convidar um membro.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {clients.map((client) => {
                    const selected = inviteClientIds.includes(client.id);
                    return (
                      <button
                        key={client.id}
                        type="button"
                        onClick={() => toggleInviteClient(client.id)}
                        className={`text-left px-3 py-2.5 rounded-xl border text-xs transition flex items-center justify-between gap-2 cursor-pointer ${
                          selected
                            ? 'bg-[#FFF3E8] border-[#FF7A00] text-[#171717] font-semibold'
                            : 'bg-white border-[#DEDEDB] text-[#6E6E6E] hover:border-neutral-400'
                        }`}
                      >
                        <div className="truncate">
                          <div className="truncate text-[#171717] font-semibold">{client.name}</div>
                          <div className="text-[10px] text-[#6E6E6E] truncate">
                            {client.document || client.segment}
                          </div>
                        </div>
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                            selected ? 'bg-[#FF7A00] text-white' : 'border border-[#DEDEDB] bg-white'
                          }`}
                        >
                          {selected && <Check className="w-3 h-3" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={
              sendingInvite ||
              !inviteEmail.trim() ||
              (inviteRole === 'member' && inviteClientIds.length === 0)
            }
            className="px-5 py-2.5 rounded-xl bg-[#FF7A00] hover:bg-[#E56900] disabled:opacity-50 text-white text-xs font-display font-bold flex items-center gap-2 cursor-pointer"
          >
            <MailPlus className="w-4 h-4" />
            {sendingInvite ? 'Enviando convite...' : 'Enviar Convite por E-mail'}
          </button>
        </form>
      </section>

      <section className="bg-white border border-[#DEDEDB] rounded-2xl p-6 shadow-sm space-y-4">
        <div className="pb-3 border-b border-[#DEDEDB]">
          <div className="text-[10px] font-display font-extrabold uppercase tracking-[1.8px] text-[#FF7A00]">
            02 · Usuários Ativos ({teamMembers.length})
          </div>
          <h2 className="text-base font-display font-extrabold text-[#171717] flex items-center gap-2 mt-0.5">
            <Users className="w-4 h-4 text-[#FF7A00]" />
            Permissões por Usuário e Cliente
          </h2>
        </div>

        <div className="divide-y divide-[#DEDEDB]">
          {teamMembers.map((member) => {
            const isEditing = editingMemberId === member.id;
            const isSelf = member.id === currentUser.id;
            return (
              <div key={member.id} className="py-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-display font-bold text-[#171717] flex items-center gap-2">
                      {member.full_name || member.email}
                      {isSelf && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#101010] text-white">
                          Você
                        </span>
                      )}
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                          member.role === 'admin'
                            ? 'bg-[#FFF3E8] text-[#E56900] border border-[#FF7A00]/30'
                            : 'bg-[#F7F7F5] text-[#171717] border border-[#DEDEDB]'
                        }`}
                      >
                        {member.role === 'admin' ? 'Admin' : 'Membro'}
                      </span>
                      {member.status === 'disabled' && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200">
                          Desativado
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#6E6E6E]">{member.email}</div>
                    <div className="text-[11px] text-[#6E6E6E] mt-1">
                      {member.role === 'admin' ? (
                        <span className="text-emerald-700 font-medium">
                          Acesso liberado a todos os clientes da base
                        </span>
                      ) : member.allowed_client_ids.length === 0 ? (
                        <span className="text-amber-700">Nenhum cliente liberado</span>
                      ) : (
                        <>
                          Clientes:{' '}
                          <strong className="text-[#171717]">
                            {member.allowed_client_ids.map(getClientName).join(', ')}
                          </strong>
                        </>
                      )}
                    </div>
                  </div>

                  {!isEditing && (
                    <div className="flex items-center gap-2">
                      {!isSelf && (
                        <button
                          type="button"
                          disabled={sendingInvite}
                          onClick={() => {
                            if (window.confirm(`Reenviar convite por e-mail para ${member.email}?`)) {
                              void onSendInvite({
                                email: member.email,
                                fullName: member.full_name,
                                role: member.role,
                                clientIds: member.allowed_client_ids,
                                resend: true,
                              });
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg border border-[#FF7A00]/40 text-[#E56900] hover:bg-[#FFF3E8] disabled:opacity-50 text-xs font-semibold cursor-pointer"
                        >
                          Reenviar Convite
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => startEditMember(member)}
                        className="px-3 py-1.5 rounded-lg border border-[#DEDEDB] hover:border-[#171717] text-xs font-semibold cursor-pointer"
                      >
                        Gerenciar Acesso
                      </button>
                    </div>
                  )}
                </div>

                {isEditing && (
                  <div className="rounded-xl bg-[#F7F7F5] border border-[#DEDEDB] p-4 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">Nome</label>
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DEDEDB] bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">Papel</label>
                        <select
                          value={editRole}
                          disabled={isSelf}
                          onChange={(e) =>
                            setEditRole(e.target.value === 'admin' ? 'admin' : 'member')
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DEDEDB] bg-white disabled:opacity-60"
                        >
                          <option value="member">Membro (Clientes liberados)</option>
                          <option value="admin">Admin (Acesso total)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">Status</label>
                        <select
                          value={editStatus}
                          disabled={isSelf}
                          onChange={(e) =>
                            setEditStatus(e.target.value === 'disabled' ? 'disabled' : 'active')
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DEDEDB] bg-white disabled:opacity-60"
                        >
                          <option value="active">Ativo</option>
                          <option value="disabled">Desativado</option>
                        </select>
                      </div>
                    </div>

                    {editRole === 'member' && (
                      <div>
                        <span className="block text-[11px] font-semibold mb-1.5">
                          Selecione os clientes liberados para {member.email}:
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {clients.map((client) => {
                            const checked = editClientIds.includes(client.id);
                            return (
                              <button
                                key={client.id}
                                type="button"
                                onClick={() => toggleEditClient(client.id)}
                                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                                  checked
                                    ? 'bg-[#FF7A00] text-white border-[#FF7A00]'
                                    : 'bg-white text-[#171717] border-[#DEDEDB]'
                                }`}
                              >
                                {checked ? '✓ ' : '+ '}
                                {client.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setEditingMemberId(null)}
                        className="px-3 py-1.5 rounded-lg border border-[#DEDEDB] bg-white text-xs font-semibold cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        disabled={savingMemberId === member.id}
                        onClick={async () => {
                          await onUpdateMember({
                            userId: member.id,
                            email: member.email,
                            fullName: editName,
                            role: editRole,
                            status: editStatus,
                            clientIds: editRole === 'admin' ? [] : editClientIds,
                          });
                          setEditingMemberId(null);
                        }}
                        className="px-4 py-1.5 rounded-lg bg-[#101010] text-white text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5 text-[#FF7A00]" />
                        {savingMemberId === member.id ? 'Salvando...' : 'Salvar Permissões'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-white border border-[#DEDEDB] rounded-2xl p-6 shadow-sm space-y-3">
        <div className="pb-3 border-b border-[#DEDEDB]">
          <div className="text-[10px] font-display font-extrabold uppercase tracking-[1.8px] text-[#FF7A00]">
            03 · Convites Enviados ({invitations.length})
          </div>
          <h2 className="text-sm font-display font-extrabold text-[#171717]">
            Acompanhamento de Convites
          </h2>
        </div>

        {invitations.length === 0 ? (
          <p className="text-xs text-[#6E6E6E]">Nenhum convite enviado até o momento.</p>
        ) : (
          <div className="divide-y divide-[#DEDEDB] text-xs">
            {invitations.map((inv) => (
              <div key={inv.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-[#171717] flex items-center gap-2">
                    {inv.email}
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        inv.status === 'accepted'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : inv.status === 'revoked'
                            ? 'bg-red-50 text-red-700 border border-red-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {inv.status === 'accepted'
                        ? 'Aceito'
                        : inv.status === 'revoked'
                          ? 'Revogado'
                          : 'Pendente'}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#6E6E6E] mt-0.5">
                    Papel: {inv.role === 'admin' ? 'Admin' : 'Membro'} ·{' '}
                    {inv.role === 'admin'
                      ? 'Todos os clientes'
                      : `Clientes: ${inv.allowed_client_ids.map(getClientName).join(', ') || '-'}`}
                  </div>
                </div>

                {inv.status === 'pending' && (
                  <button
                    type="button"
                    onClick={() => void onRevokeInvitation(inv.id, inv.email)}
                    className="px-2.5 py-1 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Ban className="w-3 h-3" />
                    Revogar
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
