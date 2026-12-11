import { useState, type FormEvent } from 'react';
import { Building2, FileCode2, History, Plus, Save, Tags, Trash2 } from 'lucide-react';
import { brandConfig, catalogModules, clausesConfig, pricingConfig } from '../../config/loader';
import { projectsConfig } from '../../config/extendedLoader';
import { formatDateShortPtBR } from '../../domain/formatters';
import type { AuditLogRecord, CompanySettings, SegmentRecord } from '../../types/domain';

interface SettingsCompanySegmentsPanelProps {
  company: CompanySettings;
  segments: SegmentRecord[];
  auditLogs: AuditLogRecord[];
  savingCompany: boolean;
  onSaveCompany: (payload: Omit<CompanySettings, 'id' | 'slug' | 'updated_at'>) => Promise<void>;
  onSaveSegment: (input: {
    id?: string;
    name: string;
    description: string;
  }) => Promise<SegmentRecord | null>;
  onDeleteSegment: (id: string, name: string) => Promise<void>;
}

export function SettingsCompanySegmentsPanel({
  company,
  segments,
  auditLogs,
  savingCompany,
  onSaveCompany,
  onSaveSegment,
  onDeleteSegment,
}: SettingsCompanySegmentsPanelProps) {
  const [segEditId, setSegEditId] = useState<string | undefined>(undefined);
  const [segName, setSegName] = useState('');
  const [segDesc, setSegDesc] = useState('');
  const [savingSeg, setSavingSeg] = useState(false);

  const [companyForm, setCompanyForm] = useState({
    trade_name: company.trade_name,
    legal_name: company.legal_name,
    document: company.document,
    address: company.address,
    legal_representative: company.legal_representative,
    contact_email: company.contact_email,
    default_foro: company.default_foro,
    tagline: company.tagline,
  });

  async function handleCompanySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSaveCompany(companyForm);
  }

  return (
    <div className="lg:col-span-5 space-y-6">
      <section className="bg-white border border-[#DEDEDB] rounded-2xl p-6 shadow-sm space-y-5">
        <div className="pb-4 border-b border-[#DEDEDB]">
          <div className="text-[10px] font-display font-extrabold uppercase tracking-[1.8px] text-[#FF7A00]">
            Dados da Contratada · company_settings
          </div>
          <h2 className="text-base font-display font-extrabold text-[#171717] flex items-center gap-2 mt-0.5">
            <Building2 className="w-4 h-4 text-[#FF7A00]" />
            Identificação Oficial da Grity Studio
          </h2>
        </div>

        <form onSubmit={handleCompanySubmit} className="space-y-3.5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="cfg-trade" className="block text-xs font-semibold mb-1">
                Nome Fantasia
              </label>
              <input
                id="cfg-trade"
                type="text"
                required
                value={companyForm.trade_name}
                onChange={(e) => setCompanyForm({ ...companyForm, trade_name: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
              />
            </div>
            <div>
              <label htmlFor="cfg-doc" className="block text-xs font-semibold mb-1">
                CNPJ / CPF
              </label>
              <input
                id="cfg-doc"
                type="text"
                value={companyForm.document}
                onChange={(e) => setCompanyForm({ ...companyForm, document: e.target.value })}
                placeholder="00.000.000/0001-00"
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cfg-legal" className="block text-xs font-semibold mb-1">
              Razão Social
            </label>
            <input
              id="cfg-legal"
              type="text"
              required
              value={companyForm.legal_name}
              onChange={(e) => setCompanyForm({ ...companyForm, legal_name: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
            />
          </div>

          <div>
            <label htmlFor="cfg-address" className="block text-xs font-semibold mb-1">
              Endereço
            </label>
            <input
              id="cfg-address"
              type="text"
              value={companyForm.address}
              onChange={(e) => setCompanyForm({ ...companyForm, address: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="cfg-rep" className="block text-xs font-semibold mb-1">
                Responsável Legal
              </label>
              <input
                id="cfg-rep"
                type="text"
                value={companyForm.legal_representative}
                onChange={(e) =>
                  setCompanyForm({ ...companyForm, legal_representative: e.target.value })
                }
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
              />
            </div>
            <div>
              <label htmlFor="cfg-foro" className="block text-xs font-semibold mb-1">
                Foro Padrão
              </label>
              <input
                id="cfg-foro"
                type="text"
                value={companyForm.default_foro}
                onChange={(e) => setCompanyForm({ ...companyForm, default_foro: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cfg-email" className="block text-xs font-semibold mb-1">
              E-mail Comercial
            </label>
            <input
              id="cfg-email"
              type="email"
              value={companyForm.contact_email}
              onChange={(e) => setCompanyForm({ ...companyForm, contact_email: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
            />
          </div>

          <button
            type="submit"
            disabled={savingCompany}
            className="w-full px-4 py-2.5 rounded-xl bg-[#101010] hover:bg-neutral-800 disabled:opacity-60 text-white text-xs font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-[#FF7A00]" />
            {savingCompany ? 'Salvando...' : 'Salvar Dados da Grity Studio'}
          </button>
        </form>

        <div className="pt-4 border-t border-[#DEDEDB]">
          <div className="flex items-center gap-1.5 text-xs font-display font-bold text-[#171717] mb-2">
            <FileCode2 className="w-4 h-4 text-[#FF7A00]" />
            Regras YAML Ativas (Zod Validated)
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px] text-[#6E6E6E]">
            <div className="p-2.5 rounded-xl bg-[#F7F7F5] border border-[#DEDEDB]">
              <strong className="text-[#171717] block">pricing.yaml</strong>
              R$ {pricingConfig.defaults.hourlyRate}/h · {pricingConfig.taxPresets.length} alíquotas
            </div>
            <div className="p-2.5 rounded-xl bg-[#F7F7F5] border border-[#DEDEDB]">
              <strong className="text-[#171717] block">modules.yaml</strong>
              {catalogModules.length} serviços / módulos
            </div>
            <div className="p-2.5 rounded-xl bg-[#F7F7F5] border border-[#DEDEDB]">
              <strong className="text-[#171717] block">clauses.yaml</strong>
              {clausesConfig.clauses.length} cláusulas
            </div>
            <div className="p-2.5 rounded-xl bg-[#F7F7F5] border border-[#DEDEDB]">
              <strong className="text-[#171717] block">projects.yaml</strong>
              {projectsConfig.kanbanColumns.length} colunas Kanban · Brand v{brandConfig.version}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white border border-[#DEDEDB] rounded-2xl p-6 shadow-sm space-y-4">
        <div className="pb-3 border-b border-[#DEDEDB]">
          <div className="text-[10px] font-display font-extrabold uppercase tracking-[1.8px] text-[#FF7A00]">
            Base de Segmentos · segments ({segments.length})
          </div>
          <h2 className="text-sm font-display font-extrabold text-[#171717] flex items-center gap-2 mt-0.5">
            <Tags className="w-4 h-4 text-[#FF7A00]" />
            Gerenciar Segmentos
          </h2>
        </div>

        <div className="space-y-2">
          <input
            type="text"
            value={segName}
            onChange={(e) => setSegName(e.target.value)}
            placeholder="Nome do segmento (ex: Automotivo)"
            className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
          />
          <input
            type="text"
            value={segDesc}
            onChange={(e) => setSegDesc(e.target.value)}
            placeholder="Exemplos de negócios neste segmento"
            className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={savingSeg || !segName.trim()}
              onClick={async () => {
                setSavingSeg(true);
                try {
                  const saved = await onSaveSegment({
                    id: segEditId,
                    name: segName,
                    description: segDesc,
                  });
                  if (saved) {
                    setSegEditId(undefined);
                    setSegName('');
                    setSegDesc('');
                  }
                } finally {
                  setSavingSeg(false);
                }
              }}
              className="flex-1 px-3 py-2 rounded-xl bg-[#FF7A00] hover:bg-[#E56900] disabled:opacity-50 text-white text-xs font-display font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {savingSeg
                ? 'Salvando...'
                : segEditId
                  ? 'Atualizar Segmento'
                  : 'Adicionar Segmento'}
            </button>
            {segEditId && (
              <button
                type="button"
                onClick={() => {
                  setSegEditId(undefined);
                  setSegName('');
                  setSegDesc('');
                }}
                className="px-3 py-2 rounded-xl border border-[#DEDEDB] text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
            )}
          </div>
        </div>

        <div className="divide-y divide-[#DEDEDB] max-h-60 overflow-y-auto pr-1 text-xs">
          {segments.map((seg) => (
            <div key={seg.id} className="py-2 flex items-start justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setSegEditId(seg.id);
                  setSegName(seg.name);
                  setSegDesc(seg.description);
                }}
                className="text-left flex-1 cursor-pointer group"
              >
                <div className="font-semibold text-[#171717] group-hover:text-[#FF7A00]">
                  {seg.name}
                </div>
                {seg.description && (
                  <div className="text-[10px] text-[#6E6E6E] line-clamp-1">{seg.description}</div>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`Excluir o segmento "${seg.name}"?`)) {
                    void onDeleteSegment(seg.id, seg.name);
                  }
                }}
                title="Excluir segmento"
                className="p-1 rounded text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white border border-[#DEDEDB] rounded-2xl p-6 shadow-sm">
        <div className="pb-3 mb-3 border-b border-[#DEDEDB]">
          <h2 className="text-sm font-display font-extrabold text-[#171717] flex items-center gap-2">
            <History className="w-4 h-4 text-[#FF7A00]" />
            Trilha de Auditoria Recente
          </h2>
        </div>
        {auditLogs.length === 0 ? (
          <p className="text-xs text-[#6E6E6E]">Sem eventos registrados ainda.</p>
        ) : (
          <div className="divide-y divide-[#DEDEDB] text-xs max-h-72 overflow-y-auto pr-1">
            {auditLogs.map((log) => (
              <div key={log.id} className="py-2">
                <div className="text-[#171717] font-medium">{log.summary}</div>
                <div className="text-[10px] text-[#6E6E6E] mt-0.5">
                  {log.entity_type} · {log.actor_email || 'Equipe'} ·{' '}
                  {formatDateShortPtBR(log.created_at)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
