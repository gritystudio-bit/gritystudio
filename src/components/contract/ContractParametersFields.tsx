import type { ContractStatus } from '../../types/domain';

interface ContractParametersFieldsProps {
  code: string;
  status: ContractStatus;
  contractDate: string;
  dueDay: number;
  warrantyDays: number;
  hourlyExtraRate: number;
  foro: string;
  scopeSummary: string;
  exclusionsText: string;
  onCodeChange: (v: string) => void;
  onStatusChange: (v: ContractStatus) => void;
  onContractDateChange: (v: string) => void;
  onDueDayChange: (v: number) => void;
  onWarrantyDaysChange: (v: number) => void;
  onHourlyExtraRateChange: (v: number) => void;
  onForoChange: (v: string) => void;
  onScopeSummaryChange: (v: string) => void;
  onExclusionsTextChange: (v: string) => void;
}

export function ContractParametersFields({
  code,
  status,
  contractDate,
  dueDay,
  warrantyDays,
  hourlyExtraRate,
  foro,
  scopeSummary,
  exclusionsText,
  onCodeChange,
  onStatusChange,
  onContractDateChange,
  onDueDayChange,
  onWarrantyDaysChange,
  onHourlyExtraRateChange,
  onForoChange,
  onScopeSummaryChange,
  onExclusionsTextChange,
}: ContractParametersFieldsProps) {
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
        <div>
          <label htmlFor="ctr-code" className="block text-[11px] font-semibold mb-1">
            Código
          </label>
          <input
            id="ctr-code"
            type="text"
            value={code}
            onChange={(e) => onCodeChange(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
          />
        </div>
        <div>
          <label htmlFor="ctr-status" className="block text-[11px] font-semibold mb-1">
            Status
          </label>
          <select
            id="ctr-status"
            value={status}
            onChange={(e) => onStatusChange(e.target.value as ContractStatus)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB] bg-white focus:outline-none focus:border-[#FF7A00]"
          >
            <option value="draft">Minuta</option>
            <option value="review">Em Revisão</option>
            <option value="signed">Assinado</option>
            <option value="cancelled">Cancelado</option>
          </select>
        </div>
        <div>
          <label htmlFor="ctr-date" className="block text-[11px] font-semibold mb-1">
            Data do Contrato
          </label>
          <input
            id="ctr-date"
            type="date"
            value={contractDate}
            onChange={(e) => onContractDateChange(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
          />
        </div>
        <div>
          <label htmlFor="ctr-due" className="block text-[11px] font-semibold mb-1">
            Dia Vencimento
          </label>
          <input
            id="ctr-due"
            type="number"
            min={1}
            max={28}
            value={dueDay}
            onChange={(e) => onDueDayChange(Number(e.target.value) || 10)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
          />
        </div>
        <div>
          <label htmlFor="ctr-warranty" className="block text-[11px] font-semibold mb-1">
            Garantia (dias)
          </label>
          <input
            id="ctr-warranty"
            type="number"
            min={0}
            max={365}
            value={warrantyDays}
            onChange={(e) => onWarrantyDaysChange(Number(e.target.value) || 60)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
          />
        </div>
        <div>
          <label htmlFor="ctr-extra-rate" className="block text-[11px] font-semibold mb-1">
            Hora Adicional (R$)
          </label>
          <input
            id="ctr-extra-rate"
            type="number"
            min={0}
            step={10}
            value={hourlyExtraRate}
            onChange={(e) => onHourlyExtraRateChange(Number(e.target.value) || 0)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div>
          <label htmlFor="ctr-foro" className="block text-[11px] font-semibold mb-1">
            Comarca / Foro
          </label>
          <input
            id="ctr-foro"
            type="text"
            value={foro}
            onChange={(e) => onForoChange(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
          />
        </div>
        <div>
          <label htmlFor="ctr-scope" className="block text-[11px] font-semibold mb-1">
            Resumo do Escopo (Cláusula 1ª)
          </label>
          <input
            id="ctr-scope"
            type="text"
            value={scopeSummary}
            onChange={(e) => onScopeSummaryChange(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
          />
        </div>
      </div>

      <div>
        <label htmlFor="ctr-exclusions" className="block text-[11px] font-semibold mb-1">
          Exclusões Expressas (Cláusula 1.3)
        </label>
        <textarea
          id="ctr-exclusions"
          rows={2}
          value={exclusionsText}
          onChange={(e) => onExclusionsTextChange(e.target.value)}
          className="w-full px-3 py-2 text-xs rounded-xl border border-[#DEDEDB] focus:outline-none focus:border-[#FF7A00]"
        />
      </div>
    </>
  );
}
