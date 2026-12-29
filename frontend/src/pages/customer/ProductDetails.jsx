import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Heart, ShoppingCart, Zap, ChevronRight, BadgeCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import ProductImage from '../../components/common/ProductImage';
import PriceBlock from '../../components/common/PriceBlock';
import StarRating from '../../components/common/StarRating';
import QuantitySelector from '../../components/common/QuantitySelector';
import ProductGrid from '../../components/products/ProductGrid';
import { PageLoader, EmptyState, ErrorState } from '../../components/common/Feedback';
import { fmtDate, errMsg } from '../../utils/format';

function Reviews({ product }) {
  const { user } = useAuth();
  const { data, reload } = useFetch(`/reviews/${product._id}`);
  const { data: can, reload: reloadCan } = useFetch(`/reviews/${product._id}/can-review`, null, { enabled: !!user });
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await api.post(`/reviews/${product._id}`, { rating, comment }); toast.success('Thanks for your review!'); setComment(''); reload(); reloadCan(); }
    catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <section className="mt-12" aria-labelledby="rev">
      <h2 id="rev" className="text-2xl font-extrabold">Customer reviews</h2>
      {can?.canReview && (
        <form onSubmit={submit} className="card mt-5 space-y-3 p-5">
          <p className="font-bold">Write a review</p>
          <StarRating value={rating} onChange={setRating} size={24} />
          <textarea required minLength={3} maxLength={1000} className="input min-h-24" placeholder="How was the product?" value={comment} onChange={(e) => setComment(e.target.value)} />
          <button className="btn-primary" disabled={busy}>{busy ? 'Submitting…' : 'Submit review'}</button>
        </form>
      )}
      {can?.hasReviewed && <p className="mt-4 text-sm text-gray-500">You have already reviewed this product.</p>}
      {user && can && !can.canReview && !can.hasReviewed && <p className="mt-4 text-sm text-gray-500">Reviews can be written after this product has been delivered to you.</p>}
      <div className="mt-5 space-y-4">
        {data?.reviews.length ? data.reviews.map((r) => (
          <div key={r._id} className="card p-5">
            <div className="flex flex-wrap items-center gap-3"><StarRating value={r.rating} /><span className="font-bold">{r.user.name}</span>
              {r.isVerifiedPurchase && <span className="flex items-center gap-1 text-xs font-semibold text-green-600"><BadgeCheck size={14} /> Verified purchase</span>}
              <span className="ml-auto text-xs text-gray-400">{fmtDate(r.createdAt)}</span></div>
            <p className="mt-2 text-sm text-gray-700">{r.comment}</p>
          </div>
        )) : <p className="text-gray-500">No reviews yet.</p>}
      </div>
    </section>
  );
}

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch(`/products/${id}`);
  const { data: rel } = useFetch(`/products/${id}/related`);
  const { add } = useCart();
  const { has, toggle } = useWishlist();
  const [qty, setQty] = useState(1);
  const [img, setImg] = useState(0);
  const p = data?.product;
  useTitle(p?.name);
  useEffect(() => { setQty(1); setImg(0); }, [id]);

  if (loading) return <PageLoader />;
  if (error || !p) return <div className="container-x py-16"><EmptyState title="Product not found" text="This product may have been removed or is no longer available." action={<Link to="/shop" className="btn-primary">Back to shop</Link>} />{error && error !== 'Product not found.' && <div className="mt-4"><ErrorState message={error} onRetry={reload} /></div>}</div>;

  const out = p.stock === 0;
  const images = p.images?.length ? p.images : [null];
  const wished = has(p._id);

  return (
    <div className="container-x py-8">
      <nav className="mb-6 flex flex-wrap items-center gap-1 text-sm text-gray-500" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-brand">Home</Link><ChevronRight size={14} /><Link to="/shop" className="hover:text-brand">Shop</Link><ChevronRight size={14} />
        {p.category && <><Link to={`/shop?category=${p.category.slug}`} className="hover:text-brand">{p.category.name}</Link><ChevronRight size={14} /></>}<span className="font-semibold text-navy">{p.name}</span>
      </nav>
      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <div className="relative overflow-hidden rounded-xl2 border border-gray-100"><ProductImage product={{ ...p, images: images[img] ? [images[img]] : [] }} className="aspect-square w-full" iconSize={96} />
            {p.pricing.discountPercentage > 0 && <span className="absolute left-4 top-4 rounded-md bg-red-600 px-3 py-1.5 text-sm font-bold text-white">{p.pricing.discountPercentage}% OFF</span>}</div>
          {p.images?.length > 1 && <div className="mt-3 flex gap-3 overflow-x-auto">{p.images.map((im, i) => (
            <button key={im.url} onClick={() => setImg(i)} aria-label={`Show image ${i + 1}`} className={`h-20 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${i === img ? 'border-brand' : 'border-transparent'}`}><img src={im.url} alt="" className="h-full w-full object-cover" /></button>))}</div>}
        </div>
        <div>
          <p className="text-sm font-bold text-brand">{p.brand}</p>
          <h1 className="mt-1 text-3xl font-extrabold">{p.name}</h1>
          <div className="mt-2 flex items-center gap-3">{p.numReviews > 0 ? <StarRating value={p.ratingAvg} count={p.numReviews} /> : <span className="text-sm text-gray-400">No reviews yet</span>}<span className="text-sm text-gray-400">· {p.category?.name}</span></div>
          <div className="mt-5"><PriceBlock pricing={p.pricing} size="lg" /></div>
          {p.pricing.campaignName && <p className="mt-2 text-sm font-semibold text-red-600">{p.pricing.campaignName}</p>}
          <p className={`mt-4 text-sm font-bold ${out ? 'text-red-600' : p.stock <= 5 ? 'text-amber-600' : 'text-green-600'}`}>{out ? 'Out of stock' : p.stock <= 5 ? `Hurry! Only ${p.stock} left in stock` : `In stock (${p.stock} available)`}</p>
          <p className="mt-5 whitespace-pre-line text-gray-700">{p.description}</p>
          {!out && (
            <div className="mt-6 flex items-center gap-3"><span className="text-sm font-bold">Quantity</span><QuantitySelector value={qty} onChange={(v) => setQty(Math.min(Math.max(v, 1), p.stock))} max={p.stock} />
              {qty >= p.stock && <span className="text-xs text-amber-600">Maximum available</span>}</div>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <button className="btn-primary flex-1 !py-3" disabled={out} onClick={() => add(p._id, qty, p.stock)}><ShoppingCart size={18} /> Add to cart</button>
            <button className="btn-dark flex-1 !py-3" disabled={out} onClick={() => navigate('/checkout', { state: { buyNow: { productId: p._id, quantity: qty } } })}><Zap size={18} /> Buy now</button>
            <button className="btn-outline !py-3" onClick={() => toggle(p._id)} aria-pressed={wished} aria-label="Toggle wishlist"><Heart size={18} className={wished ? 'fill-red-500 text-red-500' : ''} /></button>
          </div>
          {p.specifications?.length > 0 && (
            <div className="mt-8"><h2 className="mb-3 text-lg font-bold">Specifications</h2>
              <dl className="overflow-hidden rounded-xl border border-gray-200 text-sm">{p.specifications.map((s, i) => (
                <div key={s.key} className={`grid grid-cols-[40%_1fr] gap-3 px-4 py-2.5 ${i % 2 ? '' : 'bg-surface'}`}><dt className="font-semibold">{s.key}</dt><dd className="text-gray-700">{s.value}</dd></div>))}</dl></div>
          )}
        </div>
      </div>
      <Reviews product={p} />
      {rel?.items?.length > 0 && <section className="mt-14"><h2 className="mb-5 text-2xl font-extrabold">Related products</h2><ProductGrid products={rel.items} cols="grid-cols-2 lg:grid-cols-4" /></section>}
    </div>
  );
}
