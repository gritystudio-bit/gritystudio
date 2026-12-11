import { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Link2,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
  X,
} from 'lucide-react';
import { buildClientPortalUrl } from '../../services/projectPortalService';
import type { ProjectRecord } from '../../types/domain';

interface ProjectShareModalProps {
  project: ProjectRecord;
  clientName: string;
  saving: boolean;
  onClose: () => void;
  onUpdateShare: (params: {
    project: ProjectRecord;
    enabled: boolean;
    regenerateToken?: boolean;
  }) => Promise<void>;
}

export function ProjectShareModal({
  project,
  clientName,
  saving,
  onClose,
  onUpdateShare,
}: ProjectShareModalProps) {
  const [copied, setCopied] = useState(false);

  const portalUrl =
    project.share_enabled && project.share_token
      ? buildClientPortalUrl(project.share_token)
      : '';

  async function handleCopy() {
    if (!portalUrl) return;
    try {
      await navigator.clipboard.writeText(portalUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#DEDEDB] shadow-2xl w-full max-w-xl overflow-hidden">
        <div className="bg-[#101010] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Link2 className="w-4 h-4 text-[#FF7A00]" />
            <div>
              <h2 className="font-display font-extrabold text-sm">
                Link de Acompanhamento do Cliente
              </h2>
              <p className="text-[11px] text-neutral-400">
                {project.code} · {clientName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-neutral-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="rounded-xl bg-[#F7F7F5] border border-[#DEDEDB] p-4 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              {project.share_enabled ? (
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <ShieldOff className="w-5 h-5 text-[#6E6E6E] shrink-0 mt-0.5" />
              )}
              <div>
                <div className="text-xs font-display font-extrabold text-[#171717]">
                  {project.share_enabled
                    ? 'Acesso externo ativo para este projeto'
                    : 'Acesso externo desativado'}
                </div>
                <p className="text-[11px] text-[#6E6E6E] mt-0.5">
                  {project.share_enabled
                    ? 'Quem possuir o link exclusivo abaixo acompanha somente este projeto em modo leitura.'
                    : 'Ative para gerar um link criptográfico exclusivo para enviar ao cliente.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={() =>
                void onUpdateShare({
                  project,
                  enabled: !project.share_enabled,
                })
              }
              className={`px-3.5 py-2 rounded-xl text-xs font-display font-bold shrink-0 cursor-pointer disabled:opacity-50 ${
                project.share_enabled
                  ? 'border border-red-200 bg-white text-red-700 hover:bg-red-50'
                  : 'bg-[#FF7A00] hover:bg-[#E56900] text-white'
              }`}
            >
              {saving
                ? 'Atualizando...'
                : project.share_enabled
                  ? 'Revogar Link'
                  : 'Gerar Link'}
            </button>
          </div>

          {portalUrl && (
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-[#171717]">
                Link exclusivo do cliente ({clientName})
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={portalUrl}
                  className="flex-1 px-3 py-2.5 text-xs font-mono rounded-xl border border-[#DEDEDB] bg-[#F7F7F5] text-[#171717]"
                />
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="px-3.5 py-2.5 rounded-xl bg-[#101010] hover:bg-neutral-800 text-white text-xs font-display font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#FF7A00]" />
                      Copiar
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <a
                  href={portalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-display font-bold text-[#FF7A00] hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Abrir prévia do portal em nova aba
                </a>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    if (
                      window.confirm(
                        'Gerar um novo link invalidará o endereço anterior imediatamente. Deseja continuar?',
                      )
                    ) {
                      void onUpdateShare({
                        project,
                        enabled: true,
                        regenerateToken: true,
                      });
                    }
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6E6E6E] hover:text-[#171717] cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Regenerar token (invalidar anterior)
                </button>
              </div>
            </div>
          )}

          <div className="rounded-xl bg-[#FFF3E8] border-l-4 border-[#FF7A00] p-3.5 text-[11px] text-[#171717] leading-relaxed">
            <strong>Isolamento e privacidade garantidos:</strong> o link dá acesso somente leitura
            a <strong>Marcos, Kanban, Cronograma Gantt e Controle de Horas</strong> deste projeto.
            Custos internos, margem, propostas, contratos e outros clientes nunca são expostos.
          </div>
        </div>
      </div>
    </div>
  );
}
