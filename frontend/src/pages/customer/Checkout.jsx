import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Wallet, Banknote, Copy, Info } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import useTitle from '../../hooks/useTitle';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useSettings } from '../../context/SettingsContext';
import ImageUploader from '../../components/common/ImageUploader';
import ProductImage from '../../components/common/ProductImage';
import { PageLoader, ErrorState } from '../../components/common/Feedback';
import { OrderTotals } from './Cart';
import { pkr, errMsg } from '../../utils/format';

const Field = ({ label, error, children }) => (
  <label className="block"><span className="mb-1.5 block text-sm font-semibold">{label}</span>{children}{error && <span className="mt-1 block text-xs text-red-600">{error}</span>}</label>
);

export default function Checkout() {
  useTitle('Checkout');
  const { user } = useAuth();
  const { cart, loading: cartLoading, refresh } = useCart();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const buyNow = useLocation().state?.buyNow;

  const items = useMemo(() => (buyNow ? [buyNow] : cart.lines.filter((l) => l.available).map((l) => ({ productId: l.productId, quantity: l.quantity }))), [buyNow, cart.lines]);
  const [quote, setQuote] = useState(null);
  const [qErr, setQErr] = useState(null);
  const [form, setForm] = useState({ fullName: user?.name || '', phone: user?.phone || '', email: user?.email || '', city: '', address: '', instructions: '' });
  const [method, setMethod] = useState('COD');
  const [txn, setTxn] = useState('');
  const [shot, setShot] = useState([]);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const itemsKey = JSON.stringify(items);
  useEffect(() => {
    if (cartLoading || !items.length) return;
    api.post('/orders/quote', { items }).then((r) => { setQuote(r.data.quote); setQErr(null); }).catch((e) => setQErr(errMsg(e)));
  }, [itemsKey, cartLoading]); // eslint-disable-line

  if (cartLoading) return <PageLoader />;
  if (!items.length) return <Navigate to="/cart" replace />;
  if (qErr) return <div className="container-x py-12"><ErrorState message={qErr} /></div>;
  if (!quote) return <PageLoader />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const bad = quote.lines.some((l) => !l.available);

  const validate = () => {
    const e = {};
    if (form.fullName.trim().length < 2) e.fullName = 'Enter your full name';
    if (!/^(?:\+92|0)?3\d{9}$/.test(form.phone.trim())) e.phone = 'Enter a valid mobile number, e.g. 03XXXXXXXXX';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter a valid email';
    if (!form.city.trim()) e.city = 'City is required';
    if (form.address.trim().length < 10) e.address = 'Enter your complete delivery address';
    if (method === 'EASYPAISA') {
      if (!/^[A-Za-z0-9-]{6,30}$/.test(txn.trim())) e.txn = 'Enter the transaction ID from your Easypaisa receipt';
      if (!shot.length) e.shot = 'Upload a screenshot of your payment';
    }
    setErrors(e); return !Object.keys(e).length;
  };

  const place = async (ev) => {
    ev.preventDefault();
    if (!validate()) return toast.error('Please fix the highlighted fields');
    setBusy(true);
    try {
      const { data } = await api.post('/orders', { items, shippingAddress: form, paymentMethod: method, transactionId: txn.trim(), paymentScreenshot: shot[0], fromCart: !buyNow });
      await refresh();
      navigate(`/order-success/${data.order._id}`, { replace: true });
    } catch (err) { toast.error(errMsg(err)); refresh(); api.post('/orders/quote', { items }).then((r) => setQuote(r.data.quote)).catch(() => {}); }
    finally { setBusy(false); }
  };

  const copy = (t) => { navigator.clipboard?.writeText(t); toast.success('Copied'); };
  const radio = (active) => `flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition ${active ? 'border-brand bg-brand/5' : 'border-gray-200 hover:border-gray-300'}`;

  return (
    <form onSubmit={place} noValidate className="container-x py-10">
      <h1 className="text-3xl font-extrabold">Checkout</h1>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          <section className="card p-6">
            <h2 className="mb-4 text-lg font-bold">Delivery information</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" error={errors.fullName}><input className="input" value={form.fullName} onChange={set('fullName')} autoComplete="name" /></Field>
              <Field label="Phone number" error={errors.phone}><input className="input" inputMode="tel" value={form.phone} onChange={set('phone')} placeholder="03XXXXXXXXX" autoComplete="tel" /></Field>
              <Field label="Email" error={errors.email}><input className="input" type="email" value={form.email} onChange={set('email')} autoComplete="email" /></Field>
              <Field label="City" error={errors.city}><input className="input" value={form.city} onChange={set('city')} autoComplete="address-level2" /></Field>
              <div className="sm:col-span-2"><Field label="Complete delivery address" error={errors.address}><textarea className="input min-h-20" value={form.address} onChange={set('address')} placeholder="House / street / area" autoComplete="street-address" /></Field></div>
              <div className="sm:col-span-2"><Field label="Additional instructions (optional)"><input className="input" value={form.instructions} onChange={set('instructions')} maxLength={300} /></Field></div>
            </div>
          </section>

          <section className="card p-6">
            <h2 className="mb-4 text-lg font-bold">Payment method</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={radio(method === 'COD')}><input type="radio" name="pm" className="mt-1 accent-brand" checked={method === 'COD'} onChange={() => setMethod('COD')} /><span><span className="flex items-center gap-2 font-bold"><Banknote size={18} /> Cash on Delivery</span><span className="text-sm text-gray-500">Pay in cash when your order arrives.</span></span></label>
              <label className={radio(method === 'EASYPAISA')}><input type="radio" name="pm" className="mt-1 accent-brand" checked={method === 'EASYPAISA'} onChange={() => setMethod('EASYPAISA')} /><span><span className="flex items-center gap-2 font-bold"><Wallet size={18} /> Easypaisa</span><span className="text-sm text-gray-500">Transfer to our account, then upload proof.</span></span></label>
            </div>

            {method === 'EASYPAISA' && (
              <div className="mt-5 space-y-4 rounded-xl bg-surface p-5">
                <div className="grid gap-3 text-sm sm:grid-cols-3">
                  <div><p className="text-gray-500">Account holder</p><p className="font-bold">{settings?.easypaisaAccountName || 'Uzair'}</p></div>
                  <div><p className="text-gray-500">Easypaisa number</p><p className="flex items-center gap-2 font-bold">{settings?.easypaisaNumber || '03466520321'}<button type="button" onClick={() => copy(settings?.easypaisaNumber || '03466520321')} aria-label="Copy number" className="text-brand"><Copy size={14} /></button></p></div>
                  <div><p className="text-gray-500">Exact amount to send</p><p className="text-lg font-extrabold text-brand">{pkr(quote.totalAmount)}</p></div>
                </div>
                <ol className="list-decimal space-y-1 pl-5 text-sm text-gray-700"><li>Send exactly <b>{pkr(quote.totalAmount)}</b> to the Easypaisa account above.</li><li>Enter the transaction ID from your receipt.</li><li>Upload a screenshot of the payment.</li><li>Confirm your order. We will verify the payment manually.</li></ol>
                <p className="flex gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800"><Info size={16} className="shrink-0" /> Payments are verified by the store owner. Your order stays “Awaiting Verification” until the payment is approved.</p>
                <Field label="Transaction ID" error={errors.txn}><input className="input" value={txn} onChange={(e) => setTxn(e.target.value)} placeholder="e.g. 3021234567" /></Field>
                <div><span className="mb-1.5 block text-sm font-semibold">Payment screenshot</span><ImageUploader images={shot} onChange={setShot} max={1} endpoint="/upload/payment-screenshot" field="image" label="Upload" />{errors.shot && <span className="mt-1 block text-xs text-red-600">{errors.shot}</span>}</div>
              </div>
            )}
          </section>
        </div>

        <aside className="card h-fit p-6 lg:sticky lg:top-28">
          <h2 className="mb-4 text-lg font-bold">Order summary</h2>
          <ul className="max-h-72 space-y-3 overflow-y-auto pr-1">
            {quote.lines.map((l) => (
              <li key={l.key} className="flex gap-3 text-sm">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg"><ProductImage product={l.product || {}} className="h-full w-full" iconSize={24} /></div>
                <div className="min-w-0 flex-1"><p className="line-clamp-2 font-semibold">{l.product?.name}</p>
                  {l.pricing ? <p className="text-gray-500">{l.quantity} × {pkr(l.pricing.finalPrice)}{l.pricing.discountPercentage > 0 && <span className="ml-1 text-green-600">({l.pricing.discountPercentage}% off)</span>}</p> : null}
                  {l.issue && <p className="font-semibold text-red-600">{l.issue}</p>}</div>
                {l.pricing && <span className="font-bold">{pkr(l.lineTotal)}</span>}
              </li>))}
          </ul>
          <div className="mt-4 border-t border-gray-100 pt-3"><OrderTotals cart={quote} delivery={quote.deliveryCharges} total={quote.totalAmount} /></div>
          {quote.deliveryCharges > 0 && quote.freeDeliveryThreshold > 0 && <p className="mt-2 text-xs text-gray-500">Add {pkr(quote.freeDeliveryThreshold - quote.itemsTotal)} more for free delivery.</p>}
          {bad && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">Some items are unavailable. <Link to="/cart" className="font-bold underline">Review cart</Link></p>}
          <button className="btn-primary mt-5 w-full !py-3" disabled={busy || bad}>{busy ? 'Placing order…' : method === 'EASYPAISA' ? 'Confirm order & submit payment proof' : 'Place order (Cash on Delivery)'}</button>
        </aside>
      </div>
    </form>
  );
}
