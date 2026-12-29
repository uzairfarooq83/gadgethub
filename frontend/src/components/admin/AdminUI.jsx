import { Search } from 'lucide-react';

export const PageHeader = ({ title, subtitle, children }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div><h1 className="text-2xl font-extrabold">{title}</h1>{subtitle && <p className="mt-0.5 text-sm text-gray-500">{subtitle}</p>}</div>
    <div className="flex flex-wrap items-center gap-2">{children}</div>
  </div>
);

export const Panel = ({ title, action, children, className = '' }) => (
  <section className={`card p-5 ${className}`}>
    {(title || action) && <div className="mb-4 flex items-center justify-between"><h2 className="font-bold">{title}</h2>{action}</div>}
    {children}
  </section>
);

export const SearchInput = ({ value, onChange, placeholder = 'Search…' }) => (
  <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
    <input className="input !pl-9" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} /></div>
);

export const TableWrap = ({ children }) => <div className="card overflow-x-auto"><table className="w-full min-w-[720px] text-sm">{children}</table></div>;
export const Th = ({ children, right }) => <th className={`whitespace-nowrap bg-surface px-4 py-3 text-xs font-bold text-gray-500 ${right ? 'text-right' : 'text-left'}`}>{children}</th>;
export const Td = ({ children, right, className = '' }) => <td className={`px-4 py-3 align-middle ${right ? 'text-right' : ''} ${className}`}>{children}</td>;
export const Field = ({ label, hint, children }) => <label className="block"><span className="mb-1.5 block text-sm font-semibold">{label}</span>{children}{hint && <span className="mt-1 block text-xs text-gray-500">{hint}</span>}</label>;
export const Toggle = ({ checked, onChange, label }) => (
  <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold">
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={`relative h-6 w-11 rounded-full transition ${checked ? 'bg-brand' : 'bg-gray-300'}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${checked ? 'left-[22px]' : 'left-0.5'}`} /></button>{label}
  </label>
);
