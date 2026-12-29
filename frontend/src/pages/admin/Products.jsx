import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { PageHeader, SearchInput, TableWrap, Th, Td } from '../../components/admin/AdminUI';
import ProductImage from '../../components/common/ProductImage';
import Pagination from '../../components/common/Pagination';
import StatusBadge from '../../components/common/StatusBadge';
import { EmptyState, ErrorState } from '../../components/common/Feedback';
import { pkr, errMsg } from '../../utils/format';

export default function Products() {
  useTitle('Products');
  const [q, setQ] = useState(''); const [cat, setCat] = useState(''); const [status, setStatus] = useState(''); const [sort, setSort] = useState('newest'); const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch('/admin/products', { search: q, category: cat, status, sort, page, limit: 15 });
  const { data: cats } = useFetch('/admin/categories');
  const reset = (fn) => (v) => { fn(v); setPage(1); };

  const toggle = async (p) => { try { await api.put(`/products/${p._id}`, { isActive: !p.isActive }); toast.success(p.isActive ? 'Product deactivated' : 'Product activated'); reload(); } catch (e) { toast.error(errMsg(e)); } };
  const del = async (p) => { if (!window.confirm(`Delete “${p.name}”? This cannot be undone. Existing orders keep their records.`)) return; try { await api.delete(`/products/${p._id}`); toast.success('Product deleted'); reload(); } catch (e) { toast.error(errMsg(e)); } };

  return (
    <>
      <PageHeader title="Products" subtitle={`${data?.total ?? '…'} products in your catalogue`}><Link to="/admin/products/new" className="btn-primary"><Plus size={16} /> Add product</Link></PageHeader>
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SearchInput value={q} onChange={reset(setQ)} placeholder="Search name, brand, category" />
        <select className="input" value={cat} onChange={(e) => reset(setCat)(e.target.value)} aria-label="Filter by category"><option value="">All categories</option>{cats?.categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select>
        <select className="input" value={status} onChange={(e) => reset(setStatus)(e.target.value)} aria-label="Filter by status"><option value="">Active &amp; inactive</option><option value="active">Active only</option><option value="inactive">Inactive only</option></select>
        <select className="input" value={sort} onChange={(e) => reset(setSort)(e.target.value)} aria-label="Sort"><option value="newest">Newest</option><option value="name">Name A–Z</option><option value="price-asc">Price low → high</option><option value="price-desc">Price high → low</option><option value="stock-asc">Stock low → high</option><option value="discount">Highest discount</option></select>
      </div>
      {error ? <ErrorState message={error} onRetry={reload} /> : !loading && !data.items.length ? <EmptyState title="No products found" text="Try different filters or add your first product." action={<Link to="/admin/products/new" className="btn-primary">Add product</Link>} /> : (
        <>
          <TableWrap><thead><tr><Th>Product</Th><Th>Category</Th><Th>Price</Th><Th>Discount</Th><Th>Stock</Th><Th>Status</Th><Th right>Actions</Th></tr></thead>
            <tbody>{loading ? Array.from({ length: 6 }, (_, i) => <tr key={i}><td colSpan={7} className="p-3"><div className="skeleton h-10" /></td></tr>) : data.items.map((p) => (
              <tr key={p._id} className="border-t border-gray-100">
                <Td><div className="flex items-center gap-3"><div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg"><ProductImage product={p} className="h-full w-full" iconSize={20} /></div><div className="min-w-0"><p className="line-clamp-1 font-bold">{p.name}</p><p className="text-xs text-gray-500">{p.brand}{p.isFeatured && ' · ★ Featured'}</p></div></div></Td>
                <Td>{p.category?.name}</Td>
                <Td><span className="font-bold">{pkr(p.pricing.finalPrice)}</span>{p.pricing.discountPercentage > 0 && <span className="block text-xs text-gray-400 line-through">{pkr(p.pricing.originalPrice)}</span>}</Td>
                <Td>{p.pricing.discountPercentage > 0 ? <span className="text-xs font-semibold">{p.pricing.discountPercentage}% <span className="text-gray-400">({p.pricing.discountSource.toLowerCase().replace('_', ' ')})</span></span> : '—'}</Td>
                <Td><span className={p.stock <= 5 ? 'font-bold text-red-600' : ''}>{p.stock}</span></Td>
                <Td><StatusBadge status={p.isActive ? 'Active' : 'Inactive'} /></Td>
                <Td right><div className="flex justify-end gap-1">
                  <button onClick={() => toggle(p)} className="rounded-lg p-2 hover:bg-gray-100" aria-label={p.isActive ? 'Deactivate' : 'Activate'} title={p.isActive ? 'Deactivate' : 'Activate'}>{p.isActive ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                  <Link to={`/admin/products/${p._id}/edit`} className="rounded-lg p-2 text-brand hover:bg-brand/10" aria-label="Edit"><Pencil size={16} /></Link>
                  <button onClick={() => del(p)} className="rounded-lg p-2 text-red-600 hover:bg-red-50" aria-label="Delete"><Trash2 size={16} /></button></div></Td>
              </tr>))}</tbody></TableWrap>
          <Pagination page={data?.page || 1} pages={data?.pages || 0} onChange={setPage} />
        </>)}
    </>
  );
}
