import { useState } from 'react';
import { ImageIcon } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { PageHeader, TableWrap, Th, Td } from '../../components/admin/AdminUI';
import OrderDetailModal from '../../components/admin/OrderDetailModal';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import { EmptyState, ErrorState } from '../../components/common/Feedback';
import { pkr, fmtDate, PAYMENT_STATUSES } from '../../utils/format';

export default function Payments() {
  useTitle('Payments');
  const [method, setMethod] = useState('EASYPAISA'); const [ps, setPs] = useState('Awaiting Verification'); const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch('/admin/orders', { paymentMethod: method, paymentStatus: ps, page, limit: 15 });
  const [open, setOpen] = useState(null);
  return (
    <>
      <PageHeader title="Payments" subtitle="Verify Easypaisa transfers and track cash on delivery payments" />
      <div className="mb-4 flex flex-wrap gap-3">
        <select className="input !w-auto" value={method} onChange={(e) => { setMethod(e.target.value); setPage(1); }} aria-label="Payment method"><option value="EASYPAISA">Easypaisa</option><option value="COD">Cash on Delivery</option><option value="">All methods</option></select>
        <select className="input !w-auto" value={ps} onChange={(e) => { setPs(e.target.value); setPage(1); }} aria-label="Payment status"><option value="">All statuses</option>{PAYMENT_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        <span className="self-center text-sm text-gray-500">{data?.total ?? '…'} payments</span>
      </div>
      {error ? <ErrorState message={error} onRetry={reload} /> : !loading && !data.orders.length ? <EmptyState title="Nothing to review" text={ps === 'Awaiting Verification' ? 'No Easypaisa payments are waiting for verification.' : 'No payments match these filters.'} /> : (
        <>
          <TableWrap><thead><tr><Th>Order</Th><Th>Customer</Th><Th>Method</Th><Th>Amount</Th><Th>Transaction ID</Th><Th>Proof</Th><Th>Payment status</Th><Th>Date</Th><Th right>Action</Th></tr></thead>
            <tbody>{loading ? <tr><td colSpan={9} className="p-4"><div className="skeleton h-8" /></td></tr> : data.orders.map((o) => (
              <tr key={o._id} className="border-t border-gray-100"><Td className="font-bold text-brand">{o.orderNumber}</Td><Td>{o.shippingAddress.fullName}</Td><Td>{o.paymentMethod === 'EASYPAISA' ? 'Easypaisa' : 'COD'}</Td><Td className="font-bold">{pkr(o.totalAmount)}</Td><Td>{o.transactionId || '—'}</Td>
                <Td>{o.paymentScreenshot?.url ? <a href={o.paymentScreenshot.url} target="_blank" rel="noreferrer" className="flex items-center gap-1 font-semibold text-brand"><ImageIcon size={14} /> View</a> : '—'}</Td>
                <Td><StatusBadge status={o.paymentStatus} /></Td><Td>{fmtDate(o.createdAt)}</Td><Td right><button className="btn-primary !px-3 !py-1.5" onClick={() => setOpen(o._id)}>{o.paymentStatus === 'Awaiting Verification' ? 'Verify' : 'Open'}</button></Td></tr>))}</tbody></TableWrap>
          <Pagination page={data?.page || 1} pages={data?.pages || 0} onChange={setPage} />
        </>)}
      {open && <OrderDetailModal id={open} onClose={() => setOpen(null)} onChanged={reload} />}
    </>
  );
}
