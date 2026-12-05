import { useState } from 'react';
import { Plus, Check, X } from 'lucide-react';
import type { SegmentRecord } from '../types/domain';

interface SegmentSelectProps {
  id: string;
  value: string;
  segments: SegmentRecord[];
  onChange: (value: string) => void;
  onCreateSegment: (input: { name: string; description: string }) => Promise<SegmentRecord | null>;
}

export function SegmentSelect({
  id,
  value,
  segments,
  onChange,
  onCreateSegment,
}: SegmentSelectProps) {
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [saving, setSaving] = useState(false);

  const selectedSegment = segments.find((s) => s.name === value);
  const hasCurrentValueInList = segments.some((s) => s.name === value);

  async function handleAdd() {
    if (!newName.trim()) return;
    setSaving(true);
    try {
      const created = await onCreateSegment({
        name: newName.trim(),
        description: newDesc.trim(),
      });
      if (created) {
        onChange(created.name);
        setNewName('');
        setNewDesc('');
        setAdding(false);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <label htmlFor={id} className="block text-xs font-semibold">
          Segmento
        </label>
        <button
          type="button"
          onClick={() => setAdding((prev) => !prev)}
          className="text-[11px] font-display font-bold text-[#FF7A00] hover:text-[#E56900] inline-flex items-center gap-0.5 cursor-pointer"
        >
          {adding ? (
            <>
              <X className="w-3 h-3" />
              Cancelar
            </>
          ) : (
            <>
              <Plus className="w-3 h-3" />
              Novo segmento
            </>
          )}
        </button>
      </div>

      {adding ? (
        <div className="rounded-xl bg-[#FFF3E8]/60 border border-[#FF7A00]/40 p-2.5 space-y-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nome do segmento (ex: Automotivo)"
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DEDEDB] bg-white focus:outline-none focus:border-[#FF7A00]"
          />
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Exemplos / descrição (opcional)"
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DEDEDB] bg-white focus:outline-none focus:border-[#FF7A00]"
          />
          <button
            type="button"
            disabled={saving || !newName.trim()}
            onClick={() => void handleAdd()}
            className="w-full py-1.5 rounded-lg bg-[#FF7A00] hover:bg-[#E56900] disabled:opacity-50 text-white text-xs font-display font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            {saving ? 'Salvando...' : 'Salvar e Selecionar'}
          </button>
        </div>
      ) : (
        <>
          <select
            id={id}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#DEDEDB] bg-white focus:outline-none focus:border-[#FF7A00]"
          >
            {!hasCurrentValueInList && value && <option value={value}>{value}</option>}
            {segments.map((seg) => (
              <option key={seg.id} value={seg.name}>
                {seg.name}
              </option>
            ))}
          </select>
          {selectedSegment?.description && (
            <p className="text-[11px] text-[#6E6E6E] mt-1 leading-snug">
              {selectedSegment.description}
            </p>
          )}
        </>
      )}
    </div>
  );
}
