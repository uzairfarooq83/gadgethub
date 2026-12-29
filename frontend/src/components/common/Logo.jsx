import { Link } from 'react-router-dom';

export function LogoMark({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="15" fill="#1677FF" />
      <path d="M13 19h6l5 22h21l5-15H23" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="28" cy="49" r="3.6" fill="#42A5FF" /><circle cx="43" cy="49" r="3.6" fill="#42A5FF" />
      <path d="M30 31h9M34.5 26.5v9" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export default function Logo({ light = true, to = '/', tagline = false }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2 sm:gap-2.5" aria-label="GadgetHub home">
      <LogoMark />
      <span className="leading-none">
        <span className={`block text-lg font-extrabold sm:text-xl tracking-tight ${light ? 'text-white' : 'text-navy'}`}>Gadget<span className="text-brand-light">Hub</span></span>
        {tagline && <span className={`mt-1 block text-[11px] font-medium ${light ? 'text-gray-300' : 'text-gray-500'}`}>Everything Tech. One Hub.</span>}
      </span>
    </Link>
  );
}
