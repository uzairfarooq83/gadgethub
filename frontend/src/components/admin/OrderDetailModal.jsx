import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import useFetch from '../../hooks/useFetch';
import Modal from '../common/Modal';
import StatusBadge from '../common/StatusBadge';
import { PageLoader, ErrorState } from '../common/Feedback';
import { pkr, fmtDateTime, errMsg, ORDER_STATUSES } from '../../utils/format';

const FLOW = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

export default function OrderDetailModal({ id, onClose, onChanged }) {
  const { data, loading, error, reload } = useFetch(`/admin/orders/${id}`);
  const [note, setNote] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const o = data?.order;

  const run = async (fn, ok) => {
    setBusy(true);
    try { await fn(); toast.success(ok); setNote(''); setStatus(''); await reload(); onChanged?.(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const pay = (action) => {
    if (action === 'reject' && !note.trim()) return toast.error('Add a short reason (it is shown to the customer)');
    run(() => api.put(`/admin/orders/${id}/payment`, { action, note }), `Payment ${action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'marked refunded'}`);
  };
  const setOrderStatus = (s) => {
    if (s === 'Cancelled' && !window.confirm('Cancel this order? Stock will be returned to inventory.')) return;
    run(() => api.put(`/admin/orders/${id}/status`, { status: s, note }), `Order ${s.toLowerCase()}`);
  };
  const final = o && ['Delivered', 'Cancelled'].includes(o.orderStatus);
  const options = o ? FLOW.filter((s) => FLOW.indexOf(s) > FLOW.indexOf(o.orderStatus)) : [];

  return (
    <Modal title={o ? `Order ${o.orderNumber}` : 'Order'} onClose={onClose} wide>
      {loading ? <PageLoader /> : error ? <ErrorState message={error} onRetry={reload} /> : (
        <div className="space-y-6 text-sm">
          <div className="grid gap-4 sm:grid-cols-3">
            <div><p className="text-gray-500">Placed</p><p className="font-semibold">{fmtDateTime(o.createdAt)}</p></div>
            <div><p className="text-gray-500">Order status</p><StatusBadge status={o.orderStatus} /></div>
            <div><p className="text-gray-500">Payment ({o.paymentMethod === 'EASYPAISA' ? 'Easypaisa' : 'COD'})</p><StatusBadge status={o.paymentStatus} /></div>
          </div>
          <div className="grid gap-4 rounded-xl bg-surface p-4 sm:grid-cols-2">
            <div><p className="font-bold">Customer</p><p>{o.shippingAddress.fullName}</p><p><a className="text-brand" href={`tel:${o.shippingAddress.phone}`}>{o.shippingAddress.phone}</a> · {o.shippingAddress.email}</p><p className="text-xs text-gray-500">Account: {o.user?.email}</p></div>
            <div><p className="font-bold">Deliver to</p><p>{o.shippingAddress.address}, {o.shippingAddress.city}</p>{o.shippingAddress.instructions && <p className="text-gray-500">Note: {o.shippingAddress.instructions}</p>}</div>
          </div>
          <div className="overflow-x-auto rounded-xl border border-gray-200"><table className="w-full"><thead className="bg-surface text-left text-xs text-gray-500"><tr><th className="p-3">Product</th><th className="p-3">Unit price</th><th className="p-3">Qty</th><th className="p-3 text-right">Total</th></tr></thead>
            <tbody>{o.orderItems.map((i, k) => <tr key={k} className="border-t border-gray-100"><td className="p-3 font-semibold">{i.name}</td><td className="p-3">{pkr(i.price)} <span className="text-xs text-gray-400 line-through">{i.discountPercentage > 0 && pkr(i.originalPrice)}</span></td><td className="p-3">{i.quantity}</td><td className="p-3 text-right font-semibold">{pkr(i.price * i.quantity)}</td></tr>)}</tbody></table></div>
          <div className="ml-auto max-w-xs space-y-1"><div className="flex justify-between"><span className="text-gray-500">Subtotal</span>{pkr(o.subtotal)}</div><div className="flex justify-between"><span className="text-gray-500">Discount</span>− {pkr(o.totalDiscount)}</div><div className="flex justify-between"><span className="text-gray-500">Delivery</span>{pkr(o.deliveryCharges)}</div><div className="flex justify-between border-t pt-2 text-base font-extrabold"><span>Total</span>{pkr(o.totalAmount)}</div></div>

          {o.paymentMethod === 'EASYPAISA' && (
            <div className="rounded-xl border border-orange-200 bg-orange-50/50 p-4">
              <p className="mb-2 font-bold">Easypaisa payment proof</p>
              <p>Transaction ID: <b>{o.transactionId}</b> · Amount expected: <b>{pkr(o.totalAmount)}</b></p>
              {o.paymentScreenshot?.url && <a href={o.paymentScreenshot.url} target="_blank" rel="noreferrer" className="mt-3 inline-block"><img src={o.paymentScreenshot.url} alt="Payment screenshot" className="max-h-72 rounded-lg border border-gray-200" /><span className="mt-1 block text-xs font-semibold text-brand">Open full size ↗</span></a>}
              {o.paymentNote && <p className="mt-2 text-gray-600">Note: {o.paymentNote}</p>}
            </div>
          )}

          <div className="space-y-3 rounded-xl border border-gray-200 p-4">
            <p className="font-bold">Actions</p>
            <input className="input" placeholder="Note (required when rejecting; optional otherwise)" value={note} onChange={(e) => setNote(e.target.value)} />
            <div className="flex flex-wrap gap-2">
              {['Awaiting Verification', 'Rejected', 'Pending'].includes(o.paymentStatus) && o.orderStatus !== 'Cancelled' && <button disabled={busy} className="btn bg-green-600 text-white hover:bg-green-700" onClick={() => pay('approve')}>{o.paymentMethod === 'COD' ? 'Mark as paid' : 'Approve payment'}</button>}
              {o.paymentStatus === 'Awaiting Verification' && <button disabled={busy} className="btn bg-red-600 text-white hover:bg-red-700" onClick={() => pay('reject')}>Reject payment</button>}
              {o.paymentStatus === 'Paid' && <button disabled={busy} className="btn border border-purple-300 text-purple-700 hover:bg-purple-50" onClick={() => pay('refund')}>Mark refunded</button>}
            </div>
            {!final && (
              <div className="flex flex-wrap items-center gap-2">
                <select className="input !w-auto" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="New order status"><option value="">Update status…</option>{options.map((s) => <option key={s}>{s}</option>)}</select>
                <button disabled={busy || !status} className="btn-primary" onClick={() => setOrderStatus(status)}>Update</button>
                <button disabled={busy} className="btn ml-auto border border-red-300 text-red-600 hover:bg-red-50" onClick={() => setOrderStatus('Cancelled')}>Cancel order</button>
              </div>)}
          </div>
          <div><p className="mb-1 font-bold">History</p><ul className="space-y-1 text-gray-600">{[...o.history].reverse().map((h, i) => <li key={i}>{fmtDateTime(h.at)} — <b>{h.type === 'payment' ? 'Payment' : 'Order'}: {h.status}</b> <span className="text-xs">by {h.by}</span>{h.note ? ` (${h.note})` : ''}</li>)}</ul></div>
        </div>
      )}
    </Modal>
  );
}
export { ORDER_STATUSES };
