import { Minus, Plus } from 'lucide-react';

export default function QuantitySelector({ value, onChange, max = 99, size = 'md' }) {
  const b = `flex items-center justify-center rounded-md text-navy transition hover:bg-gray-100 disabled:opacity-40 ${size === 'sm' ? 'h-7 w-7' : 'h-9 w-9'}`;
  return (
    <div className="inline-flex items-center rounded-lg border border-gray-300">
      <button type="button" className={b} onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Decrease quantity"><Minus size={14} /></button>
      <span className="min-w-8 text-center text-sm font-semibold" aria-live="polite">{value}</span>
      <button type="button" className={b} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase quantity"><Plus size={14} /></button>
    </div>
  );
}
