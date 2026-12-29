import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page, pages, onChange }) {
  if (!pages || pages <= 1) return null;
  const nums = [];
  for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i); else if (nums[nums.length - 1] !== '…') nums.push('…');
  const base = 'flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-semibold transition';
  return (
    <nav className="mt-8 flex items-center justify-center gap-1.5" aria-label="Pagination">
      <button className={`${base} border-gray-200 hover:border-brand disabled:opacity-40`} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
      {nums.map((n, i) => n === '…' ? <span key={`e${i}`} className="px-1 text-gray-400">…</span>
        : <button key={n} onClick={() => onChange(n)} className={`${base} ${n === page ? 'border-brand bg-brand text-white' : 'border-gray-200 hover:border-brand'}`}>{n}</button>)}
      <button className={`${base} border-gray-200 hover:border-brand disabled:opacity-40`} disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
    </nav>
  );
}
