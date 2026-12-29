import { Link } from 'react-router-dom';
import { Heart, ShoppingCart } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import useTitle from '../../hooks/useTitle';
import ProductCard from '../../components/products/ProductCard';
import { EmptyState, PageLoader } from '../../components/common/Feedback';

export default function Wishlist() {
  useTitle('Wishlist');
  const { user, loading: authLoading } = useAuth();
  const { items, loading, toggle } = useWishlist();
  const { add } = useCart();
  if (authLoading || loading) return <PageLoader />;
  if (!user) return <div className="container-x py-16"><EmptyState icon={Heart} title="Log in to see your wishlist" text="Save products you love and come back to them any time." action={<Link to="/login" state={{ from: '/wishlist' }} className="btn-primary">Log in</Link>} /></div>;
  if (!items.length) return <div className="container-x py-16"><EmptyState icon={Heart} title="Your wishlist is empty" text="Tap the heart on any product to save it here." action={<Link to="/shop" className="btn-primary">Browse products</Link>} /></div>;

  const move = async (p) => { if (await add(p._id, 1, p.stock)) toggle(p._id); };
  return (
    <div className="container-x py-10">
      <h1 className="text-3xl font-extrabold">My wishlist <span className="text-lg font-semibold text-gray-400">({items.length})</span></h1>
      <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
        {items.map((p) => <ProductCard key={p._id} product={p} extra={<button disabled={p.stock === 0} onClick={() => move(p)} className="btn-dark mt-2 w-full !py-2 text-xs"><ShoppingCart size={14} /> Move to cart</button>} />)}
      </div>
    </div>
  );
}
