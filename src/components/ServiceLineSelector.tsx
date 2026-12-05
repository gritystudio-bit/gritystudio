import { ArrowRight, BriefcaseBusiness, Code2, Clock, FolderOpen } from 'lucide-react';
import { brandConfig, pricingConfig } from '../config/loader';
import { formatBRL, formatDateShortPtBR } from '../domain/formatters';
import type { ClientRecord, ProposalRecord, ServiceLine } from '../types/domain';

interface ServiceLineSelectorProps {
  clients: ClientRecord[];
  proposals: ProposalRecord[];
  onStartServiceLine: (serviceLine: ServiceLine) => void;
  onOpenExistingProposal: (proposal: ProposalRecord) => void;
}

export function ServiceLineSelector({
  clients,
  proposals,
  onStartServiceLine,
  onOpenExistingProposal,
}: ServiceLineSelectorProps) {
  function getClientName(clientId: string): string {
    return clients.find((c) => c.id === clientId)?.name ?? 'Cliente';
  }

  return (
    <div className="space-y-8">
      {/* HERO DE ESCOLHA DA FRENTE */}
      <section className="relative overflow-hidden rounded-[22px] bg-[#101010] text-white p-8 md:p-10 shadow-xl">
        <div className="pointer-events-none absolute -right-24 -top-36 w-[420px] h-[420px] rounded-full border border-[#FF7A00]/25" />
        <div className="pointer-events-none absolute -right-8 -top-20 w-[280px] h-[280px] rounded-full border border-[#FF7A00]/15" />
        <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#FF7A00] via-[#FF7A00]/60 to-transparent" />

        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-[11px] font-display font-extrabold tracking-[2.2px] uppercase text-[#FF7A00] mb-3">
            <span className="w-5 h-0.5 bg-[#FF7A00]" />
            Formação de Preço · Grity Studio
          </div>
          <h1 className="text-2xl md:text-4xl font-display font-extrabold tracking-tight leading-tight">
            Qual frente você vai <span className="text-[#FF7A00]">precificar agora?</span>
          </h1>
          <p className="text-sm text-neutral-300 mt-3 leading-relaxed">
            Escolha entre <strong>Desenvolvimento SaaS</strong> ou{' '}
            <strong>Consultoria Financeira, Tributária &amp; Gestão</strong>. O catálogo de etapas,
            horas dinâmicas, proposta comercial e cláusulas do contrato se adaptam automaticamente.
          </p>
        </div>
      </section>

      {/* CARDS DE SELEÇÃO: DEV SAAS vs CONSULTORIA */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {brandConfig.serviceLines.map((service) => {
          const isConsultoria = service.id === 'consultoria';
          const defaults = pricingConfig.serviceDefaults[service.id];
          const Icon = isConsultoria ? BriefcaseBusiness : Code2;

          return (
            <button
              key={service.id}
              type="button"
              onClick={() => onStartServiceLine(service.id)}
              className="group text-left bg-white border border-[#DEDEDB] hover:border-[#FF7A00] rounded-[22px] p-7 shadow-sm hover:shadow-lg transition-all flex flex-col justify-between gap-6 cursor-pointer relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 right-0 h-1 bg-transparent group-hover:bg-[#FF7A00] transition-colors" />

              <div>
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#101010] group-hover:bg-[#FF7A00] text-[#FF7A00] group-hover:text-white flex items-center justify-center transition-colors">
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-[10px] font-display font-extrabold uppercase tracking-[1.8px] px-3 py-1 rounded-full bg-[#FFF3E8] text-[#E56900] border border-[#FF7A00]/30">
                    {service.eyebrow}
                  </span>
                </div>

                <h2 className="text-xl font-display font-extrabold text-[#171717] tracking-tight">
                  {service.title}
                </h2>
                <p className="text-sm text-[#6E6E6E] mt-2 leading-relaxed">{service.description}</p>

                <div className="grid grid-cols-2 gap-3 mt-5 pt-4 border-t border-[#DEDEDB] text-xs">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#6E6E6E] block">
                      Hora Base (YAML)
                    </span>
                    <strong className="font-display text-[#171717]">
                      {formatBRL(defaults.hourlyRate)}/h
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#6E6E6E] block">
                      Modelo Recorrente
                    </span>
                    <strong className="font-display text-[#171717]">
                      {isConsultoria ? 'Retainer Mensal' : 'Licença SaaS + Suporte'}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 text-xs font-display font-extrabold text-[#171717] group-hover:text-[#FF7A00] transition-colors">
                <span>Iniciar precificação de {service.shortLabel}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
          );
        })}
      </section>

      {/* PROPOSTAS RECENTES NO SUPABASE */}
      <section className="bg-white border border-[#DEDEDB] rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#DEDEDB]">
          <div>
            <div className="text-[10px] font-display font-extrabold uppercase tracking-[1.8px] text-[#FF7A00]">
              Continuar de onde parou
            </div>
            <h2 className="text-sm font-display font-extrabold text-[#171717] flex items-center gap-2 mt-0.5">
              <FolderOpen className="w-4 h-4 text-[#FF7A00]" />
              Propostas Salvas na Base ({proposals.length})
            </h2>
          </div>
        </div>

        {proposals.length === 0 ? (
          <p className="text-xs text-[#6E6E6E]">
            Nenhuma proposta salva ainda. Selecione uma das frentes acima para criar a primeira.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {proposals.map((prop) => {
              const isConsultoria = prop.service_line === 'consultoria';
              return (
                <button
                  key={prop.id}
                  type="button"
                  onClick={() => onOpenExistingProposal(prop)}
                  className="text-left p-4 rounded-xl bg-[#F7F7F5] hover:bg-[#FFF3E8]/60 border border-[#DEDEDB] hover:border-[#FF7A00] transition cursor-pointer space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-display font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#101010] text-white">
                      {isConsultoria ? 'Consultoria' : 'Dev SaaS'}
                    </span>
                    <span className="text-[11px] font-bold text-[#FF7A00]">{prop.code}</span>
                  </div>
                  <div>
                    <div className="text-sm font-display font-bold text-[#171717] truncate">
                      {getClientName(prop.client_id)}
                    </div>
                    <div className="text-xs text-[#6E6E6E] truncate">{prop.title}</div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#DEDEDB] text-[11px] tabular-nums">
                    <span className="font-bold text-[#171717]">
                      {formatBRL(prop.final_setup_price)}
                    </span>
                    <span className="text-[#6E6E6E] flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {prop.total_dev_hours}h · {formatDateShortPtBR(prop.updated_at)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
