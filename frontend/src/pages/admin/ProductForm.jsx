import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { PageHeader, Panel, Field, Toggle } from '../../components/admin/AdminUI';
import ImageUploader from '../../components/common/ImageUploader';
import { PageLoader } from '../../components/common/Feedback';
import { pkr, errMsg } from '../../utils/format';

const BLANK = { name: '', description: '', brand: '', category: '', images: [], originalPrice: '', individualDiscountPercentage: 0, stock: 0, specifications: [{ key: '', value: '' }], isFeatured: false, isActive: true };

export default function ProductForm() {
  const { id } = useParams();
  const edit = !!id;
  useTitle(edit ? 'Edit product' : 'Add product');
  const navigate = useNavigate();
  const { data: cats } = useFetch('/admin/categories');
  const { data: existing, loading } = useFetch(`/products/${id}`, null, { enabled: edit });
  const [f, setF] = useState(BLANK);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const p = existing?.product; if (!p) return;
    setF({ name: p.name, description: p.description, brand: p.brand, category: p.category?._id || '', images: p.images || [], originalPrice: p.originalPrice, individualDiscountPercentage: p.individualDiscountPercentage, stock: p.stock, specifications: p.specifications?.length ? p.specifications : [{ key: '', value: '' }], isFeatured: p.isFeatured, isActive: p.isActive });
  }, [existing]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  // Live preview only. The server always recalculates the real selling price.
  const price = Number(f.originalPrice) || 0, pct = Math.min(Math.max(Number(f.individualDiscountPercentage) || 0, 0), 100);
  const discountAmount = Math.round((price * pct) / 100);
  const setSpec = (i, k, v) => setF({ ...f, specifications: f.specifications.map((s, j) => (j === i ? { ...s, [k]: v } : s)) });

  const submit = async (e) => {
    e.preventDefault();
    if (!f.category) return toast.error('Select a category');
    setBusy(true);
    const body = { ...f, originalPrice: Number(f.originalPrice), individualDiscountPercentage: pct, stock: parseInt(f.stock, 10) || 0, specifications: f.specifications.filter((s) => s.key.trim() && s.value.trim()) };
    try {
      if (edit) await api.put(`/products/${id}`, body); else await api.post('/products', body);
      toast.success(edit ? 'Product updated' : 'Product created'); navigate('/admin/products');
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  if (edit && loading) return <PageLoader />;
  return (
    <form onSubmit={submit}>
      <PageHeader title={edit ? 'Edit product' : 'Add product'} subtitle={edit ? f.name : 'Create a new product for your store'}>
        <button type="button" className="btn-outline" onClick={() => navigate('/admin/products')}>Cancel</button>
        <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : edit ? 'Save changes' : 'Create product'}</button>
      </PageHeader>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Panel title="Basic information"><div className="space-y-4">
            <Field label="Product name"><input className="input" required maxLength={140} value={f.name} onChange={set('name')} /></Field>
            <Field label="Description"><textarea className="input min-h-32" required value={f.description} onChange={set('description')} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Brand"><input className="input" required value={f.brand} onChange={set('brand')} /></Field>
              <Field label="Category"><select className="input" required value={f.category} onChange={set('category')}><option value="">Select category</option>{cats?.categories.map((c) => <option key={c._id} value={c._id}>{c.name}{c.isActive ? '' : ' (inactive)'}</option>)}</select></Field>
            </div></div></Panel>
          <Panel title="Images"><ImageUploader images={f.images} onChange={(images) => setF({ ...f, images })} max={6} /><p className="mt-2 text-xs text-gray-500">Up to 6 images (JPG, PNG, WEBP · max 5MB each). The first image is the main photo. Stored on Cloudinary. Without photos, the store shows a category illustration.</p></Panel>
          <Panel title="Specifications" action={<button type="button" className="text-sm font-bold text-brand" onClick={() => setF({ ...f, specifications: [...f.specifications, { key: '', value: '' }] })}><Plus size={14} className="mr-1 inline" />Add row</button>}>
            <div className="space-y-2">{f.specifications.map((s, i) => (
              <div key={i} className="flex gap-2"><input className="input" placeholder="e.g. Battery" aria-label="Specification name" value={s.key} onChange={(e) => setSpec(i, 'key', e.target.value)} /><input className="input" placeholder="e.g. 5000mAh" aria-label="Specification value" value={s.value} onChange={(e) => setSpec(i, 'value', e.target.value)} />
                <button type="button" className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600" aria-label="Remove row" onClick={() => setF({ ...f, specifications: f.specifications.filter((_, j) => j !== i) })}><X size={16} /></button></div>))}</div></Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Pricing & stock"><div className="space-y-4">
            <Field label="Original price (Rs.)"><input className="input" type="number" min="1" step="1" required value={f.originalPrice} onChange={set('originalPrice')} /></Field>
            <Field label="Individual discount (%)" hint="May be overridden by an active global or selected-products campaign."><input className="input" type="number" min="0" max="100" step="0.5" value={f.individualDiscountPercentage} onChange={set('individualDiscountPercentage')} /></Field>
            <div className="rounded-xl bg-surface p-4 text-sm"><div className="flex justify-between"><span className="text-gray-500">Discount amount</span><span>− {pkr(discountAmount)}</span></div><div className="mt-1 flex justify-between text-base font-extrabold"><span>Selling price</span><span className="text-brand">{pkr(price - discountAmount)}</span></div></div>
            <Field label="Stock quantity"><input className="input" type="number" min="0" step="1" required value={f.stock} onChange={set('stock')} /></Field></div></Panel>
          <Panel title="Visibility"><div className="space-y-4"><Toggle checked={f.isFeatured} onChange={(v) => setF({ ...f, isFeatured: v })} label="Featured product" /><Toggle checked={f.isActive} onChange={(v) => setF({ ...f, isActive: v })} label={f.isActive ? 'Active (visible in store)' : 'Inactive (hidden)'} /></div></Panel>
        </div>
      </div>
    </form>
  );
}
