import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Smartphone, Laptop, Headphones, Gamepad2, Wallet, Truck, ListChecks, Tag, Quote } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import ProductSection from '../../components/products/ProductSection';
import ProductImage, { visualFor } from '../../components/common/ProductImage';
import StarRating from '../../components/common/StarRating';
import { fmtDate, errMsg } from '../../utils/format';

const TILES = [['Smartphones', Smartphone, 'smartphones'], ['Laptops', Laptop, 'laptops'], ['Audio', Headphones, 'headphones'], ['Gaming', Gamepad2, 'gaming-accessories']];
const WHY = [
  [Tag, 'Clear pricing', 'Original price, discount and final price are always shown before you add to cart.'],
  [Wallet, 'Easypaisa or Cash on Delivery', 'Pay by Easypaisa transfer or when your order arrives.'],
  [ListChecks, 'Track every order', 'Follow order and payment status any time from My Orders.'],
  [Truck, 'Delivery across Pakistan', 'Free delivery above the amount shown at checkout.'],
];

export default function Home() {
  useTitle();
  const { data: cats } = useFetch('/categories');
  const { data: sale } = useFetch('/discounts/public/global');
  const { data: rev } = useFetch('/reviews/latest');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);

  const subscribe = async (e) => {
    e.preventDefault(); setBusy(true);
    try { const { data } = await api.post('/newsletter', { email }); toast.success(data.message); setEmail(''); }
    catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <>
      {/* Hero */}
      <section className="bg-navy text-white">
        <div className="container-x grid items-center gap-10 py-14 lg:grid-cols-2 lg:py-20">
          <div>
            <h1 className="text-4xl font-extrabold leading-tight !text-white sm:text-5xl lg:text-6xl">Everything Tech.<br />One Hub.</h1>
            <p className="mt-5 max-w-lg text-lg text-gray-300">Discover the latest gadgets, electronics and accessories at prices you'll love.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/shop" className="btn-primary !px-7 !py-3 text-base">Shop Now</Link>
              <Link to="/shop?minDiscount=1&sort=discount" className="btn !px-7 !py-3 text-base border border-white/30 text-white hover:bg-white/10">Explore Deals</Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {TILES.map(([label, Icon, slug]) => (
              <Link key={slug} to={`/shop?category=${slug}`} className="group rounded-xl2 border border-white/10 bg-white/5 p-6 transition hover:border-brand-light hover:bg-white/10">
                <Icon size={38} strokeWidth={1.5} className="text-brand-light" />
                <p className="mt-6 font-bold">{label}</p>
                <p className="mt-1 flex items-center gap-1 text-sm text-gray-400 group-hover:text-brand-light">Browse <ArrowRight size={14} /></p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="container-x py-12">
        <div className="mb-6 flex items-end justify-between"><h2 className="text-2xl font-extrabold sm:text-3xl">Shop by category</h2><Link to="/categories" className="text-sm font-bold text-brand hover:underline">All categories</Link></div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {!cats ? Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton h-32" />) : cats.categories.slice(0, 12).map((c) => {
            const [, Icon, [c1, c2]] = visualFor(c.name);
            return (
              <Link key={c._id} to={`/shop?category=${c.slug}`} className="card flex flex-col items-center gap-3 p-5 text-center transition hover:-translate-y-0.5 hover:shadow-lift">
                {c.image?.url ? <img src={c.image.url} alt="" className="h-14 w-14 rounded-full object-cover" /> :
                  <span className="flex h-14 w-14 items-center justify-center rounded-full" style={{ background: `linear-gradient(135deg, ${c1}, ${c2})` }}><Icon size={26} className="text-navy/70" /></span>}
                <span className="text-sm font-bold leading-tight">{c.name}</span>
                <span className="text-xs text-gray-500">{c.productCount} items</span>
              </Link>
            );
          })}
        </div>
      </section>

      <ProductSection title="Featured products" subtitle="Hand-picked by the GadgetHub team" params={{ featured: 'true' }} viewAll="/shop?featured=true" />
      <ProductSection title="Best sellers" subtitle="What other customers buy most" params={{ sort: 'popular' }} viewAll="/shop?sort=popular" />

      {sale?.active && (
        <section className="container-x py-6">
          <div className="flex flex-col items-start justify-between gap-5 rounded-xl2 bg-brand p-8 text-white sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-white/80">{sale.name}</p>
              <h2 className="mt-1 text-3xl font-extrabold !text-white">{sale.percentage}% off across the store</h2>
              <p className="mt-1 text-white/90">{sale.endDate ? `Sale ends ${fmtDate(sale.endDate)}.` : 'Limited-time store-wide sale.'} Discount is applied automatically.</p>
            </div>
            <Link to="/shop?minDiscount=1&sort=discount" className="btn bg-white !px-7 !py-3 text-brand hover:bg-gray-100">Shop the sale</Link>
          </div>
        </section>
      )}

      <ProductSection title="Latest arrivals" subtitle="Freshly added to the store" params={{ sort: 'newest' }} viewAll="/shop?sort=newest" />
      <ProductSection title="Special discounts" subtitle="Biggest savings right now" params={{ minDiscount: 1, sort: 'discount' }} viewAll="/shop?minDiscount=1&sort=discount" />

      {/* Why */}
      <section className="mt-6 bg-surface py-14">
        <div className="container-x">
          <h2 className="mb-8 text-center text-2xl font-extrabold sm:text-3xl">Why choose GadgetHub?</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WHY.map(([Icon, t, d]) => (
              <div key={t} className="card p-6"><span className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand/10 text-brand"><Icon size={22} /></span><h3 className="mt-4 font-bold">{t}</h3><p className="mt-1 text-sm text-gray-600">{d}</p></div>
            ))}
          </div>
        </div>
      </section>

      {/* Reviews */}
      <section className="container-x py-14">
        <h2 className="mb-6 text-2xl font-extrabold sm:text-3xl">What customers say</h2>
        {rev?.reviews?.length ? (
          <div className="grid gap-5 md:grid-cols-3">
            {rev.reviews.slice(0, 3).map((r) => (
              <figure key={r._id} className="card p-6">
                <Quote className="text-brand/30" size={28} />
                <StarRating value={r.rating} />
                <blockquote className="mt-3 line-clamp-4 text-sm text-gray-700">{r.comment}</blockquote>
                <figcaption className="mt-4 text-sm"><span className="font-bold">{r.user.name}</span>{r.product && <> on <Link to={`/product/${r.product._id}`} className="text-brand hover:underline">{r.product.name}</Link></>}</figcaption>
              </figure>
            ))}
          </div>
        ) : <p className="rounded-xl2 bg-surface p-8 text-center text-gray-500">Verified-purchase reviews from delivered orders will appear here.</p>}
      </section>

      {/* Newsletter */}
      <section className="container-x pb-4">
        <div className="rounded-xl2 bg-navy px-6 py-10 text-center text-white sm:px-12">
          <h2 className="text-2xl font-extrabold !text-white">Get deals before everyone else</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-gray-300">Join the GadgetHub list for new arrivals and sale announcements.</p>
          <form onSubmit={subscribe} className="mx-auto mt-6 flex max-w-md flex-col gap-3 sm:flex-row">
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email address" aria-label="Email address" className="input flex-1" />
            <button disabled={busy} className="btn-primary">{busy ? 'Subscribing…' : 'Subscribe'}</button>
          </form>
        </div>
      </section>
    </>
  );
}
