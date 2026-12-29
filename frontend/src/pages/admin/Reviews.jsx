import { useState } from 'react';
import { Trash2, EyeOff, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { PageHeader, TableWrap, Th, Td } from '../../components/admin/AdminUI';
import StarRating from '../../components/common/StarRating';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import { EmptyState, ErrorState } from '../../components/common/Feedback';
import { fmtDate, errMsg } from '../../utils/format';

export default function Reviews() {
  useTitle('Reviews');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch('/reviews/admin/all', { page, limit: 20 });
  const toggle = async (r) => { try { await api.put(`/reviews/admin/${r._id}/toggle`); toast.success(r.isHidden ? 'Review is visible again' : 'Review hidden from the store'); reload(); } catch (e) { toast.error(errMsg(e)); } };
  const del = async (r) => { if (!window.confirm('Delete this review permanently?')) return; try { await api.delete(`/reviews/admin/${r._id}`); toast.success('Review deleted'); reload(); } catch (e) { toast.error(errMsg(e)); } };
  return (
    <>
      <PageHeader title="Reviews" subtitle="Moderate customer reviews. Hidden reviews are removed from product pages and ratings." />
      {error ? <ErrorState message={error} onRetry={reload} /> : !loading && !data.reviews.length ? <EmptyState title="No reviews yet" text="Customers can review products after delivery." /> : (
        <><TableWrap><thead><tr><Th>Product</Th><Th>Customer</Th><Th>Rating</Th><Th>Review</Th><Th>Date</Th><Th>Status</Th><Th right>Actions</Th></tr></thead>
          <tbody>{loading ? <tr><td colSpan={7} className="p-4"><div className="skeleton h-8" /></td></tr> : data.reviews.map((r) => (
            <tr key={r._id} className="border-t border-gray-100 align-top"><Td className="font-bold">{r.product?.name || '(deleted product)'}</Td><Td>{r.user?.name}<span className="block text-xs text-gray-400">{r.user?.email}</span></Td><Td><StarRating value={r.rating} size={14} /></Td><Td className="max-w-sm text-gray-700">{r.comment}</Td><Td>{fmtDate(r.createdAt)}</Td><Td><StatusBadge status={r.isHidden ? 'Inactive' : 'Active'} /></Td>
              <Td right><div className="flex justify-end gap-1"><button onClick={() => toggle(r)} className="rounded-lg p-2 hover:bg-gray-100" aria-label={r.isHidden ? 'Show' : 'Hide'} title={r.isHidden ? 'Show' : 'Hide'}>{r.isHidden ? <Eye size={16} /> : <EyeOff size={16} />}</button><button onClick={() => del(r)} className="rounded-lg p-2 text-red-600 hover:bg-red-50" aria-label="Delete"><Trash2 size={16} /></button></div></Td></tr>))}</tbody></TableWrap>
          <Pagination page={data?.page || 1} pages={data?.pages || 0} onChange={setPage} /></>)}
    </>
  );
}
