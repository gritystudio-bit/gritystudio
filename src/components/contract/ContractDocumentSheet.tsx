import { formatDateLongPtBR } from '../../domain/formatters';
import type { PricingBreakdown } from '../../domain/pricing';
import type { ClientRecord, CompanySettings, RenderedClause } from '../../types/domain';
import { BrandLogo } from '../BrandLogo';

interface ContractDocumentSheetProps {
  company: CompanySettings;
  client: ClientRecord;
  code: string;
  proposalCode: string;
  projectTitle: string;
  isConsultoria: boolean;
  contractDate: string;
  foro: string;
  breakdown: PricingBreakdown;
  clauses: RenderedClause[];
  editingClauses: boolean;
  onUpdateParagraph: (clauseKey: string, index: number, text: string) => void;
}

export function ContractDocumentSheet({
  company,
  client,
  code,
  proposalCode,
  projectTitle,
  isConsultoria,
  contractDate,
  foro,
  breakdown,
  clauses,
  editingClauses,
  onUpdateParagraph,
}: ContractDocumentSheetProps) {
  return (
    <article className="print-sheet print-contract-page max-w-4xl mx-auto bg-white border border-[#DEDEDB] rounded-[22px] p-8 md:p-10 shadow-md">
      <table className="print-frame">
        <thead className="print-running-header">
          <tr>
            <td className="print-margin-top">
              <div className="flex justify-between items-center text-[7.5pt] text-[#6E6E6E] border-b border-[#DEDEDB] pb-1.5">
                <span className="font-display font-extrabold tracking-wider text-[#171717]">
                  {company.trade_name.toUpperCase()}{' '}
                  <span className="text-[#FF7A00]">·</span> CONTRATO {code}
                </span>
                <span>
                  {client.name} · Ref. {proposalCode}
                </span>
              </div>
            </td>
          </tr>
        </thead>

        <tfoot className="print-running-footer">
          <tr>
            <td className="print-margin-bottom">
              <div className="flex justify-between items-center text-[7.5pt] text-[#6E6E6E] border-t border-[#DEDEDB] pt-1.5">
                <span>
                  {company.trade_name} - Instrumento Particular · Documento Confidencial
                </span>
                <span>Rubricas: Contratante ___________ · Contratada ___________</span>
              </div>
            </td>
          </tr>
        </tfoot>

        <tbody className="print-frame-body">
          <tr>
            <td className="print-content-cell">
              <header className="flex items-center justify-between gap-4 pb-3.5 mb-5 print:pb-3 print:mb-4 border-b-2 border-[#171717] break-inside-avoid">
                <BrandLogo variant="light" className="h-10 print:h-9 w-auto" />
                <div className="text-right">
                  <div className="text-[10px] print:text-[8.5pt] font-display font-extrabold uppercase tracking-[1.6px] text-[#FF7A00]">
                    Instrumento Particular · {code}
                  </div>
                  <div className="text-[11px] print:text-[8.5pt] text-[#6E6E6E] mt-0.5">
                    Ref. Proposta {proposalCode} · {formatDateLongPtBR(contractDate)}
                  </div>
                </div>
              </header>

              <div className="text-center mb-5 print:mb-4 break-inside-avoid">
                <h2 className="text-base md:text-lg print:text-[12pt] font-display font-extrabold uppercase tracking-tight text-[#171717]">
                  {isConsultoria
                    ? 'Contrato de Prestação de Serviços de Consultoria Tributária, Cadastro de Produtos e Gestão'
                    : 'Contrato de Desenvolvimento Sob Medida, Implantação e Licenciamento SaaS'}
                </h2>
                <p className="text-xs print:text-[9.5pt] text-[#6E6E6E] mt-1">{projectTitle}</p>
              </div>

              <section className="rounded-xl bg-[#F7F7F5] border border-[#DEDEDB] border-l-4 border-l-[#FF7A00] p-3.5 mb-4 text-xs print:text-[9.5pt] leading-relaxed space-y-2 text-justify break-inside-avoid">
                <p>
                  <strong>CONTRATANTE:</strong>{' '}
                  <span className="font-semibold text-[#171717]">
                    {client.legal_name || client.name}
                  </span>
                  , pessoa jurídica de direito privado, inscrita no CNPJ sob o nº{' '}
                  <span className="font-semibold">{client.document || '[CNPJ DA CONTRATANTE]'}</span>
                  , com sede na{' '}
                  <span className="font-semibold">
                    {client.address || '[ENDEREÇO DA CONTRATANTE]'}
                  </span>
                  , neste ato representada na forma de seu contrato social por{' '}
                  <span className="font-semibold">
                    {client.legal_representative || '[NOME DO REPRESENTANTE LEGAL]'}
                  </span>
                  , portador(a) do CPF nº{' '}
                  <span className="font-semibold">
                    {client.representative_cpf || '[CPF DO REPRESENTANTE]'}
                  </span>
                  .
                </p>
                <p>
                  <strong>CONTRATADA:</strong>{' '}
                  <span className="font-semibold text-[#171717]">
                    {company.legal_name || company.trade_name}
                  </span>
                  , inscrita no CNPJ sob o nº{' '}
                  <span className="font-semibold">{company.document || '[CNPJ DA CONTRATADA]'}</span>
                  , com endereço na{' '}
                  <span className="font-semibold">
                    {company.address || '[ENDEREÇO DA CONTRATADA]'}
                  </span>
                  , representada por{' '}
                  <span className="font-semibold">
                    {company.legal_representative || '[RESPONSÁVEL LEGAL]'}
                  </span>
                  , e-mail{' '}
                  <span className="font-semibold">
                    {company.contact_email || '[E-MAIL DE CONTATO]'}
                  </span>
                  .
                </p>
              </section>

              <p className="text-xs print:text-[10pt] leading-relaxed text-justify mb-4 text-[#171717]">
                As partes acima qualificadas celebram o presente instrumento particular, que se
                regerá pelas cláusulas e condições a seguir estipuladas:
              </p>

              <div className="space-y-4 print:space-y-3">
                {clauses.map((clause) => (
                  <section key={clause.key} className="space-y-2 print:space-y-1.5">
                    <h3 className="print-heading text-xs print:text-[10pt] font-display font-extrabold uppercase tracking-wider text-[#171717] border-b border-[#DEDEDB] pb-1 flex items-center gap-2">
                      <span className="text-[#FF7A00]">{clause.number}</span>
                      <span>- {clause.title}</span>
                    </h3>

                    {clause.includeModulesTable && breakdown.scopeItems.length > 0 && (
                      <div className="my-2">
                        <table className="print-table w-full text-[11px] print:text-[8.5pt] border-collapse table-fixed">
                          <thead>
                            <tr className="bg-[#101010] text-white text-left">
                              <th className="px-2 py-1.5 border border-[#101010] font-display font-bold w-[24%]">
                                Etapa / Módulo
                              </th>
                              <th className="px-2 py-1.5 border border-[#101010] font-display font-bold w-[15%]">
                                Fase
                              </th>
                              <th className="px-2 py-1.5 border border-[#101010] font-display font-bold text-right w-[9%]">
                                Esforço
                              </th>
                              <th className="px-2 py-1.5 border border-[#101010] font-display font-bold w-[52%]">
                                Principais Entregas
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {breakdown.scopeItems.map((item, idx) => (
                              <tr
                                key={item.id}
                                className={idx % 2 === 1 ? 'bg-[#F7F7F5]/60' : 'bg-white'}
                              >
                                <td className="px-2 py-1.5 border border-[#DEDEDB] font-semibold text-[#171717] align-top">
                                  <span className="text-[#FF7A00] font-bold mr-1">
                                    {String(idx + 1).padStart(2, '0')}.
                                  </span>
                                  {item.code} - {item.name}
                                </td>
                                <td className="px-2 py-1.5 border border-[#DEDEDB] text-[#6E6E6E] align-top">
                                  {item.phase}
                                </td>
                                <td className="px-2 py-1.5 border border-[#DEDEDB] text-right font-semibold tabular-nums align-top">
                                  {item.hours}h
                                </td>
                                <td className="px-2 py-1.5 border border-[#DEDEDB] text-justify leading-snug align-top">
                                  {item.description}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {clause.paragraphs.map((paragraph, pIdx) =>
                      editingClauses ? (
                        <textarea
                          key={`${clause.key}-${pIdx}`}
                          rows={3}
                          value={paragraph}
                          onChange={(e) => onUpdateParagraph(clause.key, pIdx, e.target.value)}
                          className="no-print w-full p-2.5 text-xs rounded-lg border border-[#FF7A00]/50 bg-[#FFF3E8]/30 focus:outline-none focus:border-[#FF7A00]"
                        />
                      ) : (
                        <p
                          key={`${clause.key}-${pIdx}`}
                          className="text-xs print:text-[10pt] leading-relaxed print:leading-[1.42] text-justify text-[#171717]"
                        >
                          {paragraph}
                        </p>
                      ),
                    )}
                  </section>
                ))}
              </div>

              <div className="break-inside-avoid mt-6 print:mt-5">
                <p className="text-xs print:text-[10pt] leading-relaxed text-justify text-[#171717]">
                  E, por estarem justas e contratadas, as partes assinam o presente instrumento em 2
                  (duas) vias de igual teor e forma (ou por assinatura eletrônica com validade
                  jurídica), na presença das testemunhas abaixo.
                </p>

                <p className="text-xs print:text-[10pt] text-right font-semibold mt-3 text-[#171717]">
                  {foro || '[CIDADE/UF]'}, {formatDateLongPtBR(contractDate)}.
                </p>

                <div className="grid grid-cols-2 gap-8 mt-9 print:mt-8 text-center text-xs print:text-[9pt]">
                  <div>
                    <div className="border-t border-[#171717] pt-1.5 font-bold">
                      {client.legal_name || client.name}
                    </div>
                    <div className="text-[#FF7A00] font-display font-bold text-[10px] uppercase tracking-wider">
                      Contratante
                    </div>
                    <div className="text-[10.5px] text-[#6E6E6E]">CNPJ: {client.document || '-'}</div>
                  </div>
                  <div>
                    <div className="border-t border-[#171717] pt-1.5 font-bold">
                      {company.legal_name || company.trade_name}
                    </div>
                    <div className="text-[#FF7A00] font-display font-bold text-[10px] uppercase tracking-wider">
                      Contratada
                    </div>
                    <div className="text-[10.5px] text-[#6E6E6E]">
                      CNPJ: {company.document || '-'}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-8 mt-7 print:mt-6 text-center text-[11px] print:text-[8.5pt] text-[#6E6E6E]">
                  <div>
                    <div className="border-t border-[#DEDEDB] pt-1.5 font-semibold text-[#171717]">
                      Testemunha 1
                    </div>
                    <div>Nome: ____________________________</div>
                    <div>CPF: _____________________________</div>
                  </div>
                  <div>
                    <div className="border-t border-[#DEDEDB] pt-1.5 font-semibold text-[#171717]">
                      Testemunha 2
                    </div>
                    <div>Nome: ____________________________</div>
                    <div>CPF: _____________________________</div>
                  </div>
                </div>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </article>
  );
}
