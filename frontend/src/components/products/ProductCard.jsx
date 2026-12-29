import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Eye } from 'lucide-react';
import ProductImage from '../common/ProductImage';
import PriceBlock from '../common/PriceBlock';
import StarRating from '../common/StarRating';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useSettings } from '../../context/SettingsContext';

export default function ProductCard({ product: p, extra }) {
  const { add } = useCart();
  const { has, toggle } = useWishlist();
  const { settings } = useSettings();
  const wished = has(p._id);
  const low = settings?.lowStockThreshold ?? 5;
  const stockLabel = p.stock === 0 ? ['Out of stock', 'text-red-600'] : p.stock <= low ? [`Only ${p.stock} left`, 'text-amber-600'] : ['In stock', 'text-green-600'];

  return (
    <article className="card group flex h-full flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:shadow-lift">
      <div className="relative">
        <Link to={`/product/${p._id}`} aria-label={`View ${p.name}`}>
          <ProductImage product={p} className="aspect-square w-full transition duration-300 group-hover:scale-[1.03]" />
        </Link>
        {p.pricing.discountPercentage > 0 && <span className="absolute left-3 top-3 rounded-md bg-red-600 px-2 py-1 text-xs font-bold text-white">{p.pricing.discountPercentage}% OFF</span>}
        <button onClick={() => toggle(p._id)} aria-pressed={wished} aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute right-3 top-3 rounded-full bg-white p-2 shadow-card transition hover:scale-110">
          <Heart size={18} className={wished ? 'fill-red-500 text-red-500' : 'text-gray-500'} />
        </button>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-semibold text-brand">{p.brand}</p>
        <Link to={`/product/${p._id}`} className="mt-0.5 line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-snug text-navy hover:text-brand">{p.name}</Link>
        <div className="mt-1.5 min-h-[20px]">{p.numReviews > 0 && <StarRating value={p.ratingAvg} size={13} count={p.numReviews} />}</div>
        <div className="mt-2"><PriceBlock pricing={p.pricing} /></div>
        <p className={`mt-1 text-xs font-semibold ${stockLabel[1]}`}>{stockLabel[0]}</p>
        <div className="mt-auto flex gap-2 pt-4">
          <button onClick={() => add(p._id, 1, p.stock)} disabled={p.stock === 0} className="btn-primary flex-1 !px-3 !py-2 text-xs"><ShoppingCart size={15} /> Add to cart</button>
          <Link to={`/product/${p._id}`} className="btn-outline !px-3 !py-2 text-xs" aria-label={`View details of ${p.name}`}><Eye size={15} /> Details</Link>
        </div>
        {extra}
      </div>
    </article>
  );
}
