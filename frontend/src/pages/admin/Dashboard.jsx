import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ShoppingBag, Users, Banknote, Clock, CheckCircle2, Wallet, AlertTriangle } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { PageHeader, Panel, TableWrap, Th, Td } from '../../components/admin/AdminUI';
import OrderDetailModal from '../../components/admin/OrderDetailModal';
import StatusBadge from '../../components/common/StatusBadge';
import { PageLoader, ErrorState } from '../../components/common/Feedback';
import { pkr, fmtDate } from '../../utils/format';

export default function Dashboard() {
  useTitle('Dashboard');
  const { data, loading, error, reload } = useFetch('/admin/dashboard');
  const [open, setOpen] = useState(null);
  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const s = data.stats;
  const cards = [
    ['Total products', s.totalProducts, Package, 'text-brand bg-brand/10', '/admin/products'], ['Total orders', s.totalOrders, ShoppingBag, 'text-indigo-600 bg-indigo-50', '/admin/orders'],
    ['Customers', s.totalCustomers, Users, 'text-cyan-600 bg-cyan-50', '/admin/customers'], ['Revenue (paid)', pkr(s.totalRevenue), Banknote, 'text-green-600 bg-green-50', '/admin/analytics'],
    ['Pending orders', s.pendingOrders, Clock, 'text-amber-600 bg-amber-50', '/admin/orders'], ['Delivered orders', s.deliveredOrders, CheckCircle2, 'text-green-600 bg-green-50', '/admin/orders'],
    ['Pending payments', s.pendingPayments, Wallet, 'text-orange-600 bg-orange-50', '/admin/payments'], ['Low stock products', s.lowStockCount, AlertTriangle, 'text-red-600 bg-red-50', '/admin/inventory'],
  ];
  return (
    <>
      <PageHeader title="Dashboard" subtitle="Live overview of your store" />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {cards.map(([label, value, Icon, tone, to]) => (
          <Link key={label} to={to} className="card flex items-center gap-4 p-5 transition hover:shadow-lift"><span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon size={22} /></span>
            <span className="min-w-0"><span className="block text-xs font-semibold text-gray-500">{label}</span><span className="block truncate text-xl font-extrabold">{value}</span></span></Link>))}
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Panel title="Recent orders" action={<Link to="/admin/orders" className="text-sm font-bold text-brand">View all</Link>} className="!p-0">
            {data.recentOrders.length ? <TableWrap><thead><tr><Th>Order</Th><Th>Customer</Th><Th>Total</Th><Th>Payment</Th><Th>Status</Th><Th>Date</Th></tr></thead>
              <tbody>{data.recentOrders.map((o) => <tr key={o._id} className="cursor-pointer border-t border-gray-100 hover:bg-surface" onClick={() => setOpen(o._id)}>
                <Td className="font-bold text-brand">{o.orderNumber}</Td><Td>{o.shippingAddress.fullName}</Td><Td>{pkr(o.totalAmount)}</Td><Td><StatusBadge status={o.paymentStatus} /></Td><Td><StatusBadge status={o.orderStatus} /></Td><Td>{fmtDate(o.createdAt)}</Td></tr>)}</tbody></TableWrap>
              : <p className="p-6 text-sm text-gray-500">No orders yet.</p>}
          </Panel>
        </div>
        <Panel title="Low stock alerts" action={<Link to="/admin/inventory" className="text-sm font-bold text-brand">Manage</Link>}>
          {data.lowStockProducts.length ? <ul className="space-y-3">{data.lowStockProducts.map((p) => <li key={p._id} className="flex items-center justify-between gap-3 text-sm"><Link to={`/admin/products/${p._id}/edit`} className="line-clamp-1 font-semibold hover:text-brand">{p.name}</Link><span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${p.stock === 0 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'}`}>{p.stock === 0 ? 'Out of stock' : `${p.stock} left`}</span></li>)}</ul>
            : <p className="text-sm text-gray-500">All products are comfortably in stock (alert level: {data.lowStockThreshold} or fewer).</p>}
        </Panel>
      </div>
      {open && <OrderDetailModal id={open} onClose={() => setOpen(null)} onChanged={reload} />}
    </>
  );
}
