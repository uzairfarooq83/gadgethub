import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { PageHeader, TableWrap, Th, Td, Field, Toggle } from '../../components/admin/AdminUI';
import Modal from '../../components/common/Modal';
import ImageUploader from '../../components/common/ImageUploader';
import StatusBadge from '../../components/common/StatusBadge';
import { visualFor } from '../../components/common/ProductImage';
import { PageLoader, ErrorState } from '../../components/common/Feedback';
import { errMsg } from '../../utils/format';

function CategoryModal({ cat, onClose, onSaved }) {
  const [f, setF] = useState({ name: cat?.name || '', description: cat?.description || '', isActive: cat?.isActive ?? true, image: cat?.image?.url ? [cat.image] : [] });
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    const body = { name: f.name, description: f.description, isActive: f.isActive, ...(f.image[0] ? { image: f.image[0] } : {}) };
    try { if (cat) await api.put(`/categories/${cat._id}`, body); else await api.post('/categories', body); toast.success('Category saved'); onSaved(); onClose(); } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <Modal title={cat ? 'Edit category' : 'New category'} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <Field label="Name"><input className="input" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Description"><textarea className="input" maxLength={300} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        <div><span className="mb-1.5 block text-sm font-semibold">Category image</span><ImageUploader images={f.image} onChange={(image) => setF({ ...f, image })} max={1} endpoint="/upload/category-image" field="image" label="Upload" /></div>
        <Toggle checked={f.isActive} onChange={(v) => setF({ ...f, isActive: v })} label={f.isActive ? 'Active' : 'Inactive (hidden in store)'} />
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Saving…' : 'Save category'}</button>
      </form>
    </Modal>
  );
}

export default function Categories() {
  useTitle('Categories');
  const { data, loading, error, reload } = useFetch('/admin/categories');
  const [modal, setModal] = useState(null);
  const del = async (c) => { if (!window.confirm(`Delete category “${c.name}”?`)) return; try { await api.delete(`/categories/${c._id}`); toast.success('Category deleted'); reload(); } catch (e) { toast.error(errMsg(e)); } };
  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  return (
    <>
      <PageHeader title="Categories" subtitle="Organise your catalogue"><button className="btn-primary" onClick={() => setModal({})}><Plus size={16} /> New category</button></PageHeader>
      <TableWrap><thead><tr><Th>Category</Th><Th>Description</Th><Th>Products</Th><Th>Status</Th><Th right>Actions</Th></tr></thead>
        <tbody>{data.categories.map((c) => { const [, Icon, [c1, c2]] = visualFor(c.name); return (
          <tr key={c._id} className="border-t border-gray-100">
            <Td><div className="flex items-center gap-3">{c.image?.url ? <img src={c.image.url} alt="" className="h-10 w-10 rounded-lg object-cover" /> : <span className="flex h-10 w-10 items-center justify-center rounded-lg" style={{ background: `linear-gradient(135deg,${c1},${c2})` }}><Icon size={20} className="text-navy/70" /></span>}<span className="font-bold">{c.name}</span></div></Td>
            <Td className="max-w-xs text-gray-500"><span className="line-clamp-1">{c.description}</span></Td><Td>{c.productCount}</Td><Td><StatusBadge status={c.isActive ? 'Active' : 'Inactive'} /></Td>
            <Td right><div className="flex justify-end gap-1"><button onClick={() => setModal(c)} className="rounded-lg p-2 text-brand hover:bg-brand/10" aria-label="Edit"><Pencil size={16} /></button><button onClick={() => del(c)} className="rounded-lg p-2 text-red-600 hover:bg-red-50" aria-label="Delete"><Trash2 size={16} /></button></div></Td></tr>); })}</tbody></TableWrap>
      {modal && <CategoryModal cat={modal._id ? modal : null} onClose={() => setModal(null)} onSaved={reload} />}
    </>
  );
}
