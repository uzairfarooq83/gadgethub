import { Link, useNavigate } from 'react-router-dom';
import { Trash2, ShoppingCart, AlertCircle } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useSettings } from '../../context/SettingsContext';
import useTitle from '../../hooks/useTitle';
import ProductImage from '../../components/common/ProductImage';
import QuantitySelector from '../../components/common/QuantitySelector';
import PriceBlock from '../../components/common/PriceBlock';
import { EmptyState, PageLoader } from '../../components/common/Feedback';
import { pkr } from '../../utils/format';

export function OrderTotals({ cart, delivery, total }) {
  const row = 'flex justify-between py-1.5 text-sm';
  return (
    <div>
      <div className={row}><span className="text-gray-600">Subtotal</span><span>{pkr(cart.subtotal)}</span></div>
      <div className={row}><span className="text-gray-600">Discount</span><span className="font-semibold text-green-600">− {pkr(cart.totalDiscount)}</span></div>
      {delivery !== undefined && <div className={row}><span className="text-gray-600">Delivery</span><span>{delivery === 0 ? 'Free' : pkr(delivery)}</span></div>}
      <div className="mt-2 flex justify-between border-t border-gray-200 pt-3 text-lg font-extrabold"><span>{delivery === undefined ? 'Total' : 'Grand total'}</span><span>{pkr(total ?? cart.itemsTotal)}</span></div>
    </div>
  );
}

export default function Cart() {
  useTitle('Cart');
  const { cart, loading, setQty, remove } = useCart();
  const { settings } = useSettings();
  const navigate = useNavigate();
  if (loading) return <PageLoader />;
  const blocked = cart.lines.some((l) => !l.available);

  if (!cart.lines.length) return <div className="container-x py-16"><EmptyState icon={ShoppingCart} title="Your cart is empty" text="Add some gadgets and they will show up here." action={<Link to="/shop" className="btn-primary">Continue shopping</Link>} /></div>;

  return (
    <div className="container-x py-10">
      <h1 className="text-3xl font-extrabold">Shopping cart</h1>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          {cart.lines.map((l) => (
            <div key={l.key} className="card flex gap-4 p-4">
              <Link to={`/product/${l.productId}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-lg sm:h-28 sm:w-28"><ProductImage product={l.product || {}} className="h-full w-full" iconSize={36} /></Link>
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-2">
                  <div><p className="text-xs font-semibold text-brand">{l.product?.brand}</p><Link to={`/product/${l.productId}`} className="font-bold hover:text-brand">{l.product?.name}</Link></div>
                  <button onClick={() => remove(l)} className="h-fit rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600" aria-label={`Remove ${l.product?.name}`}><Trash2 size={18} /></button>
                </div>
                {l.pricing && <div className="mt-1"><PriceBlock pricing={l.pricing} /></div>}
                {l.issue && <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-red-600"><AlertCircle size={14} /> {l.issue}</p>}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  {l.pricing ? <QuantitySelector size="sm" value={l.quantity} max={Math.max(l.stock, l.quantity)} onChange={(v) => setQty(l, Math.min(v, l.stock || v))} /> : <span />}
                  {l.pricing && <p className="text-sm text-gray-500">Line total <span className="text-base font-extrabold text-navy">{pkr(l.pricing.finalPrice * l.quantity)}</span></p>}
                </div>
              </div>
            </div>
          ))}
          <Link to="/shop" className="inline-block text-sm font-bold text-brand hover:underline">← Continue shopping</Link>
        </div>
        <aside className="card h-fit p-6 lg:sticky lg:top-28">
          <h2 className="mb-3 text-lg font-bold">Order summary</h2>
          <OrderTotals cart={cart} />
          <p className="mt-3 text-xs text-gray-500">Delivery charges are added at checkout{settings?.freeDeliveryThreshold > 0 && <>. Free delivery on orders of {pkr(settings.freeDeliveryThreshold)} or more.</>}</p>
          {blocked && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">Please fix the highlighted items before checking out.</p>}
          <button className="btn-primary mt-5 w-full !py-3" disabled={blocked} onClick={() => navigate('/checkout')}>Proceed to checkout</button>
        </aside>
      </div>
    </div>
  );
}
