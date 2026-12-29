import { Star } from 'lucide-react';

export default function StarRating({ value = 0, size = 16, onChange, count }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = n <= Math.round(value);
        const star = <Star size={size} className={filled ? 'fill-amber-400 text-amber-400' : 'text-gray-300'} />;
        return onChange
          ? <button type="button" key={n} onClick={() => onChange(n)} aria-label={`${n} star`} className="p-0.5">{star}</button>
          : <span key={n}>{star}</span>;
      })}
      {count !== undefined && <span className="ml-1 text-xs text-gray-500">({count})</span>}
    </span>
  );
}
