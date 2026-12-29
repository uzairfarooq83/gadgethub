import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PackageSearch } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import ImageUploader from '../../components/common/ImageUploader';
import { EmptyState, PageLoader, ErrorState } from '../../components/common/Feedback';
import { pkr, fmtDate, fmtDateTime, errMsg } from '../../utils/format';

const STEPS = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

function OrderModal({ id, onClose, onChanged }) {
  const { data, loading, error, reload } = useFetch(`/orders/${id}`);
  const [txn, setTxn] = useState('');
  const [shot, setShot] = useState([]);
  const [busy, setBusy] = useState(false);
  const o = data?.order;

  const cancel = async () => {
    if (!window.confirm('Cancel this order?')) return;
    try { await api.put(`/orders/${id}/cancel`); toast.success('Order cancelled'); reload(); onChanged(); } catch (e) { toast.error(errMsg(e)); }
  };
  const resubmit = async () => {
    if (!shot.length || !txn.trim()) return toast.error('Enter the transaction ID and upload the screenshot');
    setBusy(true);
    try { await api.put(`/orders/${id}/payment-proof`, { transactionId: txn, paymentScreenshot: shot[0] }); toast.success('Payment proof submitted'); setShot([]); setTxn(''); reload(); onChanged(); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <Modal title={o ? `Order ${o.orderNumber}` : 'Order details'} onClose={onClose} wide>
      {loading ? <PageLoader /> : error ? <ErrorState message={error} onRetry={reload} /> : (
        <div className="space-y-6 text-sm">
          <div className="flex flex-wrap gap-6">
            <div><p className="text-gray-500">Placed on</p><p className="font-semibold">{fmtDateTime(o.createdAt)}</p></div>
            <div><p className="text-gray-500">Order status</p><StatusBadge status={o.orderStatus} /></div>
            <div><p className="text-gray-500">Payment</p><p className="font-semibold">{o.paymentMethod === 'EASYPAISA' ? 'Easypaisa' : 'Cash on Delivery'} <StatusBadge status={o.paymentStatus} /></p></div>
          </div>
          {o.orderStatus !== 'Cancelled' && (
            <ol className="flex items-center" aria-label="Order progress">{STEPS.map((s, i) => { const done = i <= STEPS.indexOf(o.orderStatus); return (
              <li key={s} className="flex flex-1 flex-col items-center text-center"><div className="flex w-full items-center"><span className={`h-1 flex-1 ${i === 0 ? 'opacity-0' : done ? 'bg-brand' : 'bg-gray-200'}`} /><span className={`h-4 w-4 rounded-full ${done ? 'bg-brand' : 'bg-gray-200'}`} /><span className={`h-1 flex-1 ${i === STEPS.length - 1 ? 'opacity-0' : i < STEPS.indexOf(o.orderStatus) ? 'bg-brand' : 'bg-gray-200'}`} /></div><span className={`mt-1 text-[11px] ${done ? 'font-bold text-navy' : 'text-gray-400'}`}>{s}</span></li>); })}</ol>
          )}
          {o.paymentStatus === 'Rejected' && <p className="rounded-lg bg-red-50 p-3 text-red-700">Your payment could not be verified{o.paymentNote ? `: ${o.paymentNote}` : '.'} Please submit a new transaction ID and screenshot below, or contact us.</p>}
          {o.paymentMethod === 'EASYPAISA' && ['Rejected', 'Awaiting Verification'].includes(o.paymentStatus) && o.orderStatus !== 'Cancelled' && (
            <div className="rounded-xl bg-surface p-4"><p className="mb-2 font-bold">{o.paymentStatus === 'Rejected' ? 'Re-submit payment proof' : 'Update payment proof'}</p>
              <input className="input mb-3" placeholder="Transaction ID" value={txn} onChange={(e) => setTxn(e.target.value)} />
              <ImageUploader images={shot} onChange={setShot} max={1} endpoint="/upload/payment-screenshot" field="image" label="Screenshot" />
              <button className="btn-primary mt-3" disabled={busy} onClick={resubmit}>{busy ? 'Submitting…' : 'Submit proof'}</button></div>
          )}
          <div className="overflow-x-auto rounded-xl border border-gray-200"><table className="w-full">
            <thead className="bg-surface text-left text-xs text-gray-500"><tr><th className="p-3">Product</th><th className="p-3">Price</th><th className="p-3">Qty</th><th className="p-3 text-right">Total</th></tr></thead>
            <tbody>{o.orderItems.map((i, k) => <tr key={k} className="border-t border-gray-100"><td className="p-3 font-semibold">{i.name}</td><td className="p-3">{pkr(i.price)}{i.discountPercentage > 0 && <span className="ml-1 text-xs text-green-600">({i.discountPercentage}% off)</span>}</td><td className="p-3">{i.quantity}</td><td className="p-3 text-right font-semibold">{pkr(i.price * i.quantity)}</td></tr>)}</tbody></table></div>
          <div className="ml-auto max-w-xs space-y-1">
            <div className="flex justify-between"><span className="text-gray-500">Subtotal</span>{pkr(o.subtotal)}</div>
            <div className="flex justify-between"><span className="text-gray-500">Discount</span>− {pkr(o.totalDiscount)}</div>
            <div className="flex justify-between"><span className="text-gray-500">Delivery</span>{o.deliveryCharges ? pkr(o.deliveryCharges) : 'Free'}</div>
            <div className="flex justify-between border-t pt-2 text-base font-extrabold"><span>Total</span>{pkr(o.totalAmount)}</div>
          </div>
          <div><p className="mb-1 font-bold">Delivery information</p><p>{o.shippingAddress.fullName} · {o.shippingAddress.phone}</p><p className="text-gray-600">{o.shippingAddress.address}, {o.shippingAddress.city}</p>{o.shippingAddress.instructions && <p className="text-gray-500">Note: {o.shippingAddress.instructions}</p>}</div>
          {o.transactionId && <p><span className="text-gray-500">Transaction ID:</span> <b>{o.transactionId}</b></p>}
          <div><p className="mb-1 font-bold">History</p><ul className="space-y-1 text-gray-600">{[...o.history].reverse().map((h, i) => <li key={i}>{fmtDateTime(h.at)} — <b>{h.type === 'payment' ? 'Payment' : 'Order'}: {h.status}</b>{h.note ? ` (${h.note})` : ''}</li>)}</ul></div>
          {['Pending', 'Confirmed'].includes(o.orderStatus) && o.paymentStatus !== 'Paid' && <button onClick={cancel} className="btn border border-red-300 text-red-600 hover:bg-red-50">Cancel order</button>}
        </div>
      )}
    </Modal>
  );
}

export default function MyOrders() {
  useTitle('My orders');
  const { data, loading, error, reload } = useFetch('/orders/my-orders');
  const [sp, setSp] = useSearchParams();
  const [open, setOpen] = useState(sp.get('open'));
  useEffect(() => { if (sp.get('open')) setSp({}, { replace: true }); }, []); // eslint-disable-line

  if (loading) return <PageLoader />;
  if (error) return <div className="container-x py-12"><ErrorState message={error} onRetry={reload} /></div>;
  return (
    <div className="container-x max-w-4xl py-10">
      <h1 className="text-3xl font-extrabold">My orders</h1>
      {!data.orders.length ? <div className="mt-6"><EmptyState icon={PackageSearch} title="No orders yet" text="When you place an order it will show up here so you can track it." action={<Link to="/shop" className="btn-primary">Start shopping</Link>} /></div> : (
        <div className="mt-6 space-y-4">
          {data.orders.map((o) => (
            <div key={o._id} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><p className="font-extrabold">{o.orderNumber}</p><p className="text-sm text-gray-500">{fmtDate(o.createdAt)} · {o.orderItems.length} item{o.orderItems.length > 1 ? 's' : ''}</p></div>
                <div className="flex flex-wrap items-center gap-2"><StatusBadge status={o.orderStatus} /><StatusBadge status={o.paymentStatus} /></div>
              </div>
              <p className="mt-3 line-clamp-1 text-sm text-gray-600">{o.orderItems.map((i) => `${i.name} ×${i.quantity}`).join(', ')}</p>
              <div className="mt-3 flex items-center justify-between"><span className="font-extrabold">{pkr(o.totalAmount)}</span><button className="btn-outline !py-2" onClick={() => setOpen(o._id)}>View details</button></div>
            </div>))}
        </div>
      )}
      {open && <OrderModal id={open} onClose={() => setOpen(null)} onChanged={reload} />}
    </div>
  );
}
