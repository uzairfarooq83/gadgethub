import { useState } from 'react';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { PageHeader, SearchInput, TableWrap, Th, Td } from '../../components/admin/AdminUI';
import OrderDetailModal from '../../components/admin/OrderDetailModal';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import { EmptyState, ErrorState } from '../../components/common/Feedback';
import { pkr, fmtDate, ORDER_STATUSES, PAYMENT_STATUSES } from '../../utils/format';

export default function Orders() {
  useTitle('Orders');
  const [search, setSearch] = useState(''); const [status, setStatus] = useState(''); const [paymentStatus, setPs] = useState(''); const [paymentMethod, setPm] = useState(''); const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch('/admin/orders', { search, status, paymentStatus, paymentMethod, page, limit: 15 });
  const [open, setOpen] = useState(null);
  const f = (fn) => (e) => { fn(e.target ? e.target.value : e); setPage(1); };
  return (
    <>
      <PageHeader title="Orders" subtitle={`${data?.total ?? '…'} orders`} />
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SearchInput value={search} onChange={f(setSearch)} placeholder="Order no., name, phone, transaction ID" />
        <select className="input" value={status} onChange={f(setStatus)} aria-label="Order status"><option value="">All order statuses</option>{ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        <select className="input" value={paymentStatus} onChange={f(setPs)} aria-label="Payment status"><option value="">All payment statuses</option>{PAYMENT_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        <select className="input" value={paymentMethod} onChange={f(setPm)} aria-label="Payment method"><option value="">All payment methods</option><option value="EASYPAISA">Easypaisa</option><option value="COD">Cash on Delivery</option></select>
      </div>
      {error ? <ErrorState message={error} onRetry={reload} /> : !loading && !data.orders.length ? <EmptyState title="No orders found" text="Orders will appear here as customers check out." /> : (
        <>
          <div className="card overflow-x-auto"><table className="w-full min-w-[1150px] text-sm"><thead><tr><Th>Order ID</Th><Th>Customer</Th><Th>Phone</Th><Th>Products</Th><Th>Total</Th><Th>Method</Th><Th>Payment</Th><Th>Date</Th><Th>Delivery address</Th><Th>Status</Th></tr></thead>
            <tbody>{loading ? Array.from({ length: 6 }, (_, i) => <tr key={i}><td colSpan={10} className="p-3"><div className="skeleton h-8" /></td></tr>) : data.orders.map((o) => (
              <tr key={o._id} className="cursor-pointer border-t border-gray-100 hover:bg-surface" onClick={() => setOpen(o._id)}>
                <Td className="font-bold text-brand">{o.orderNumber}</Td><Td className="font-semibold">{o.shippingAddress.fullName}</Td><Td>{o.shippingAddress.phone}</Td>
                <Td className="max-w-[220px]"><span className="line-clamp-2">{o.orderItems.map((i) => `${i.name} ×${i.quantity}`).join(', ')}</span></Td><Td className="font-bold">{pkr(o.totalAmount)}</Td>
                <Td>{o.paymentMethod === 'EASYPAISA' ? 'Easypaisa' : 'COD'}</Td><Td><StatusBadge status={o.paymentStatus} /></Td><Td>{fmtDate(o.createdAt)}</Td>
                <Td className="max-w-[200px]"><span className="line-clamp-2 text-gray-600">{o.shippingAddress.address}, {o.shippingAddress.city}</span></Td><Td><StatusBadge status={o.orderStatus} /></Td></tr>))}</tbody></table></div>
          <Pagination page={data?.page || 1} pages={data?.pages || 0} onChange={setPage} />
        </>)}
      {open && <OrderDetailModal id={open} onClose={() => setOpen(null)} onChanged={reload} />}
    </>
  );
}
