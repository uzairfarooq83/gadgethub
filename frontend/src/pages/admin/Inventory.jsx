import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { useSettings } from '../../context/SettingsContext';
import { PageHeader, SearchInput, TableWrap, Th, Td } from '../../components/admin/AdminUI';
import ProductImage from '../../components/common/ProductImage';
import Pagination from '../../components/common/Pagination';
import { ErrorState } from '../../components/common/Feedback';
import { errMsg } from '../../utils/format';

export default function Inventory() {
  useTitle('Inventory');
  const { settings } = useSettings();
  const [q, setQ] = useState(''); const [low, setLow] = useState(false); const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch('/admin/products', { search: q, lowStock: low ? 'true' : '', sort: 'stock-asc', page, limit: 20 });
  const [vals, setVals] = useState({});
  const threshold = settings?.lowStockThreshold ?? 5;
  const save = async (p) => {
    const v = parseInt(vals[p._id], 10);
    if (!(v >= 0)) return toast.error('Stock must be 0 or more');
    try { await api.patch(`/products/${p._id}/stock`, { stock: v }); toast.success(`${p.name}: stock set to ${v}`); setVals((s) => { const n = { ...s }; delete n[p._id]; return n; }); reload(); } catch (e) { toast.error(errMsg(e)); }
  };
  return (
    <>
      <PageHeader title="Inventory" subtitle={`Products with ${threshold} or fewer units are flagged as low stock`} />
      <div className="mb-4 flex flex-wrap items-center gap-4"><div className="w-full max-w-sm"><SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search products" /></div>
        <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold"><input type="checkbox" className="accent-brand" checked={low} onChange={(e) => { setLow(e.target.checked); setPage(1); }} /> Low stock only</label></div>
      {error ? <ErrorState message={error} onRetry={reload} /> : (
        <><TableWrap><thead><tr><Th>Product</Th><Th>Brand</Th><Th>Sold</Th><Th>In stock</Th><Th>Level</Th><Th right>Update stock</Th></tr></thead>
          <tbody>{loading ? <tr><td colSpan={6} className="p-4"><div className="skeleton h-8" /></td></tr> : data.items.map((p) => (
            <tr key={p._id} className="border-t border-gray-100"><Td><div className="flex items-center gap-3"><div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg"><ProductImage product={p} className="h-full w-full" iconSize={18} /></div><span className="line-clamp-1 font-bold">{p.name}</span></div></Td><Td>{p.brand}</Td><Td>{p.sold}</Td><Td className="font-bold">{p.stock}</Td>
              <Td><span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${p.stock === 0 ? 'bg-red-100 text-red-700' : p.stock <= threshold ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'}`}>{p.stock === 0 ? 'Out of stock' : p.stock <= threshold ? 'Low stock' : 'Healthy'}</span></Td>
              <Td right><div className="flex justify-end gap-2"><input type="number" min="0" className="input !w-24" aria-label={`New stock for ${p.name}`} placeholder={String(p.stock)} value={vals[p._id] ?? ''} onChange={(e) => setVals({ ...vals, [p._id]: e.target.value })} /><button className="btn-primary !px-4 !py-2" disabled={vals[p._id] === undefined || vals[p._id] === ''} onClick={() => save(p)}>Save</button></div></Td></tr>))}</tbody></TableWrap>
          <Pagination page={data?.page || 1} pages={data?.pages || 0} onChange={setPage} /></>)}
    </>
  );
}
