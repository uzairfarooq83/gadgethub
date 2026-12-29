import { useState } from 'react';
import { Smartphone, Laptop, Headphones, Keyboard, Mouse, Watch, Speaker, Gamepad2, BatteryCharging, Monitor, Tablet, Cpu } from 'lucide-react';

// Category-specific fallback artwork (used when a product has no uploaded photo or the photo fails to load).
const VISUALS = [
  ['smartphone', Smartphone, ['#dbeafe', '#93c5fd']], ['laptop', Laptop, ['#e0e7ff', '#a5b4fc']],
  ['headphone', Headphones, ['#cffafe', '#67e8f9']], ['keyboard', Keyboard, ['#e2e8f0', '#94a3b8']],
  ['watch', Watch, ['#dcfce7', '#86efac']], ['speaker', Speaker, ['#fef3c7', '#fcd34d']],
  ['gaming', Gamepad2, ['#ede9fe', '#c4b5fd']], ['charger', BatteryCharging, ['#ffedd5', '#fdba74']],
  ['monitor', Monitor, ['#e0f2fe', '#7dd3fc']], ['tablet', Tablet, ['#fae8ff', '#f0abfc']],
  ['accessor', Mouse, ['#f1f5f9', '#cbd5e1']],
];
export const visualFor = (name = '') => VISUALS.find(([k]) => name.toLowerCase().includes(k)) || ['other', Cpu, ['#e5e7eb', '#9ca3af']];

export default function ProductImage({ product, className = '', iconSize = 56, alt }) {
  const [failed, setFailed] = useState(false);
  const src = product?.image || product?.images?.[0]?.url;
  if (src && !failed) return <img src={src} alt={alt || product.name} loading="lazy" onError={() => setFailed(true)} className={`object-cover ${className}`} />;
  const [, Icon, [c1, c2]] = visualFor(product?.category?.name);
  return (
    <div role="img" aria-label={alt || product?.name} className={`flex flex-col items-center justify-center gap-2 ${className}`} style={{ background: `linear-gradient(135deg, ${c1}, ${c2})` }}>
      <Icon size={iconSize} strokeWidth={1.4} className="text-navy/70" />
      {product?.brand && <span className="text-xs font-semibold tracking-wide text-navy/60">{product.brand}</span>}
    </div>
  );
}
