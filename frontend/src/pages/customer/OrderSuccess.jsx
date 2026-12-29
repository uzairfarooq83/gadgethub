import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Clock } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import StatusBadge from '../../components/common/StatusBadge';
import { PageLoader, ErrorState } from '../../components/common/Feedback';
import { pkr } from '../../utils/format';

export default function OrderSuccess() {
  useTitle('Order placed');
  const { id } = useParams();
  const { data, loading, error } = useFetch(`/orders/${id}`);
  if (loading) return <PageLoader />;
  if (error) return <div className="container-x py-12"><ErrorState message={error} /></div>;
  const o = data.order, ep = o.paymentMethod === 'EASYPAISA';
  return (
    <div className="container-x max-w-2xl py-14 text-center">
      <CheckCircle2 className="mx-auto h-16 w-16 text-green-500" />
      <h1 className="mt-4 text-3xl font-extrabold">Order placed</h1>
      <p className="mt-2 text-gray-600">Your order number is <b className="text-navy">{o.orderNumber}</b>.</p>
      <div className="card mt-8 space-y-3 p-6 text-left text-sm">
        <div className="flex justify-between"><span className="text-gray-500">Total</span><b>{pkr(o.totalAmount)}</b></div>
        <div className="flex justify-between"><span className="text-gray-500">Payment method</span><b>{ep ? 'Easypaisa' : 'Cash on Delivery'}</b></div>
        <div className="flex justify-between"><span className="text-gray-500">Payment status</span><StatusBadge status={o.paymentStatus} /></div>
        <div className="flex justify-between"><span className="text-gray-500">Order status</span><StatusBadge status={o.orderStatus} /></div>
      </div>
      {ep && <p className="mt-5 flex items-start gap-2 rounded-xl bg-amber-50 p-4 text-left text-sm text-amber-800"><Clock className="mt-0.5 shrink-0" size={18} /> We received your transaction ID and screenshot. The owner will verify your Easypaisa payment, and the status will update in My Orders. Your order is not marked as paid until then.</p>}
      {!ep && <p className="mt-5 text-sm text-gray-600">Please keep {pkr(o.totalAmount)} ready in cash for delivery.</p>}
      <div className="mt-8 flex justify-center gap-3"><Link to={`/my-orders?open=${o._id}`} className="btn-primary">Track my order</Link><Link to="/shop" className="btn-outline">Continue shopping</Link></div>
    </div>
  );
}
