import { pkr } from '../../utils/format';

export default function PriceBlock({ pricing, size = 'md' }) {
  if (!pricing) return null;
  const has = pricing.discountPercentage > 0;
  const big = size === 'lg';
  return (
    <div className="flex flex-wrap items-baseline gap-x-2">
      <span className={`font-extrabold text-navy ${big ? 'text-3xl' : 'text-lg'}`}>{pkr(pricing.finalPrice)}</span>
      {has && <span className={`text-gray-400 line-through ${big ? 'text-base' : 'text-sm'}`}>{pkr(pricing.originalPrice)}</span>}
      {has && big && <span className="rounded-md bg-red-50 px-2 py-0.5 text-sm font-bold text-red-600">Save {pkr(pricing.discountAmount)} ({pricing.discountPercentage}% off)</span>}
    </div>
  );
}
