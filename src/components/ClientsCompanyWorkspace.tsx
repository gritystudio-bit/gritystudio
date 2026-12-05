import { useState, type FormEvent } from 'react';
import { Users, Plus, Save, Lock, Trash2 } from 'lucide-react';
import type { UpsertClientInput } from '../services/commercialService';
import type { ClientRecord, SegmentRecord } from '../types/domain';
import { SegmentSelect } from './SegmentSelect';

interface ClientsWorkspaceProps {
  clients: ClientRecord[];
  segments: SegmentRecord[];
  isAdmin: boolean;
  savingClient: boolean;
  onSaveClient: (input: UpsertClientInput) => Promise<ClientRecord | null>;
  onDeleteClient: (id: string, name: string) => Promise<boolean>;
  onCreateSegment: (input: { name: string; description: string }) => Promise<SegmentRecord | null>;
}

const EMPTY_CLIENT_FORM: UpsertClientInput = {
  name: '',
  legal_name: '',
  document: '',
  address: '',
  legal_representative: '',
  representative_cpf: '',
  contact_email: '',
  contact_phone: '',
  segment: 'Comércio e varejo',
  notes: '',
  status: 'active',
};

export function ClientsCompanyWorkspace({
  clients,
  segments,
  isAdmin,
  savingClient,
  onSaveClient,
  onDeleteClient,
  onCreateSegment,
}: ClientsWorkspaceProps) {
  const [clientForm, setClientForm] = useState<UpsertClientInput>(
    clients[0]
      ? {
          id: clients[0].id,
          name: clients[0].name,
          legal_name: clients[0].legal_name,
          document: clients[0].document,
          address: clients[0].address,
          legal_representative: clients[0].legal_representative,
          representative_cpf: clients[0].representative_cpf,
          contact_email: clients[0].contact_email,
          contact_phone: clients[0].contact_phone,
          segment: clients[0].segment,
          notes: clients[0].notes,
          status: clients[0].status,
        }
      : EMPTY_CLIENT_FORM,
  );

  function selectClientToEdit(client: ClientRecord) {
    setClientForm({
      id: client.id,
      name: client.name,
      legal_name: client.legal_name,
      document: client.document,
      address: client.address,
      legal_representative: client.legal_representative,
      representative_cpf: client.representative_cpf,
      contact_email: client.contact_email,
      contact_phone: client.contact_phone,
      segment: client.segment,
      notes: client.notes,
      status: client.status,
    });
  }

  async function handleClientSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const saved = await onSaveClient(clientForm);
    if (saved) {
      selectClientToEdit(saved);
    }
  }

  return (
    <section className="max-w-4xl mx-auto bg-white border border-[#DEDEDB] rounded-2xl p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#DEDEDB]">
        <div>
          <div className="text-[10px] font-display font-extrabold uppercase tracking-[1.8px] text-[#FF7A00]">
            CRM Comercial · Supabase RLS
          </div>
          <h1 className="text-base font-display font-extrabold text-[#171717] flex items-center gap-2 mt-0.5">
            <Users className="w-4 h-4 text-[#FF7A00]" />
            Clientes Liberados na Base ({clients.length})
          </h1>
        </div>
        {isAdmin ? (
          <button
            type="button"
            onClick={() => setClientForm(EMPTY_CLIENT_FORM)}
            className="px-3.5 py-2 rounded-xl bg-[#101010] hover:bg-neutral-800 text-white text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#FF7A00]" />
            Novo Cliente
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1 rounded-full bg-[#F7F7F5] border border-[#DEDEDB] text-[#6E6E6E]">
            <Lock className="w-3 h-3 text-[#FF7A00]" />
            Somente clientes autorizados
          </span>
        )}
      </div>

      {clients.length === 0 ? (
        <div className="rounded-xl bg-[#F7F7F5] border border-[#DEDEDB] p-5 text-xs text-[#6E6E6E]">
          {isAdmin
            ? 'Nenhum cliente cadastrado no Supabase. Preencha o formulário abaixo para cadastrar o primeiro.'
            : 'Nenhum cliente foi liberado para o seu usuário ainda. Solicite acesso a um administrador.'}
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {clients.map((client) => {
            const selected = client.id === clientForm.id;
            return (
              <button
                key={client.id}
                type="button"
                onClick={() => selectClientToEdit(client)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                  selected
                    ? 'bg-[#101010] text-white border-[#101010]'
                    : 'bg-[#F7F7F5] text-[#171717] border-[#DEDEDB] hover:border-[#FF7A00]'
                }`}
              >
                {client.name}
                {client.status === 'archived' ? ' (arquivado)' : ''}
              </button>
            );
          })}
        </div>
      )}

      {(isAdmin || clientForm.id) && (
        <form onSubmit={handleClientSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cli-name" className="block text-xs font-semibold mb-1">
                Nome Fantasia / Identificação *
              </label>
              <input
                id="cli-name"
                type="text"
                required
                value={clientForm.name}
                onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })}
                placeholder="Ex: Unica Import"
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
              />
            </div>
            <div>
              <label htmlFor="cli-legal" className="block text-xs font-semibold mb-1">
                Razão Social *
              </label>
              <input
                id="cli-legal"
                type="text"
                required
                value={clientForm.legal_name}
                onChange={(e) => setClientForm({ ...clientForm, legal_name: e.target.value })}
                placeholder="Razão social completa para contrato"
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cli-doc" className="block text-xs font-semibold mb-1">
                CNPJ / CPF
              </label>
              <input
                id="cli-doc"
                type="text"
                value={clientForm.document}
                onChange={(e) => setClientForm({ ...clientForm, document: e.target.value })}
                placeholder="00.000.000/0001-00"
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
              />
            </div>
            <SegmentSelect
              id="cli-segment"
              value={clientForm.segment}
              segments={segments}
              onChange={(segment) => setClientForm({ ...clientForm, segment })}
              onCreateSegment={onCreateSegment}
            />
          </div>

          <div>
            <label htmlFor="cli-address" className="block text-xs font-semibold mb-1">
              Endereço Completo (Cláusula de Qualificação)
            </label>
            <input
              id="cli-address"
              type="text"
              value={clientForm.address}
              onChange={(e) => setClientForm({ ...clientForm, address: e.target.value })}
              placeholder="Rua, número, bairro, cidade - UF, CEP"
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cli-rep" className="block text-xs font-semibold mb-1">
                Representante Legal
              </label>
              <input
                id="cli-rep"
                type="text"
                value={clientForm.legal_representative}
                onChange={(e) =>
                  setClientForm({ ...clientForm, legal_representative: e.target.value })
                }
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
              />
            </div>
            <div>
              <label htmlFor="cli-rep-cpf" className="block text-xs font-semibold mb-1">
                CPF do Representante
              </label>
              <input
                id="cli-rep-cpf"
                type="text"
                value={clientForm.representative_cpf}
                onChange={(e) =>
                  setClientForm({ ...clientForm, representative_cpf: e.target.value })
                }
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="cli-email" className="block text-xs font-semibold mb-1">
                E-mail
              </label>
              <input
                id="cli-email"
                type="email"
                value={clientForm.contact_email}
                onChange={(e) => setClientForm({ ...clientForm, contact_email: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
              />
            </div>
            <div>
              <label htmlFor="cli-phone" className="block text-xs font-semibold mb-1">
                Telefone / WhatsApp
              </label>
              <input
                id="cli-phone"
                type="text"
                value={clientForm.contact_phone}
                onChange={(e) => setClientForm({ ...clientForm, contact_phone: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
              />
            </div>
            <div>
              <label htmlFor="cli-status" className="block text-xs font-semibold mb-1">
                Status
              </label>
              <select
                id="cli-status"
                value={clientForm.status}
                onChange={(e) =>
                  setClientForm({
                    ...clientForm,
                    status: e.target.value === 'archived' ? 'archived' : 'active',
                  })
                }
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB] bg-white focus:outline-none focus:border-[#FF7A00]"
              >
                <option value="active">Ativo</option>
                <option value="archived">Arquivado</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="cli-notes" className="block text-xs font-semibold mb-1">
              Observações Comerciais
            </label>
            <textarea
              id="cli-notes"
              rows={2}
              value={clientForm.notes}
              onChange={(e) => setClientForm({ ...clientForm, notes: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="submit"
              disabled={savingClient}
              className="px-5 py-2.5 rounded-xl bg-[#FF7A00] hover:bg-[#E56900] disabled:opacity-60 text-white text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {savingClient
                ? 'Salvando...'
                : clientForm.id
                  ? 'Atualizar Cliente'
                  : 'Cadastrar Cliente'}
            </button>

            {isAdmin && clientForm.id && (
              <button
                type="button"
                onClick={async () => {
                  if (
                    window.confirm(
                      `Deseja excluir o cliente "${clientForm.name}"? (Só é permitido se não houver propostas ou contratos vinculados.)`,
                    )
                  ) {
                    const deleted = await onDeleteClient(clientForm.id!, clientForm.name);
                    if (deleted) {
                      setClientForm(EMPTY_CLIENT_FORM);
                    }
                  }
                }}
                className="px-4 py-2.5 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Excluir Cliente
              </button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
