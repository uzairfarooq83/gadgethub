import { useMemo, useState } from 'react';
import { Info, Trash2, List } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { PageHeader, Panel, Field, Toggle, TableWrap, Th, Td, SearchInput } from '../../components/admin/AdminUI';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import { PageLoader, ErrorState } from '../../components/common/Feedback';
import { pkr, fmtDateTime, toInputDate, errMsg } from '../../utils/format';

const iso = (v) => (v ? new Date(v).toISOString() : '');
const SRC = { SELECTED_PRODUCTS: 'Selected campaign', GLOBAL: 'Global', INDIVIDUAL: 'Individual', NONE: 'None' };

function Affected({ campaign, onClose }) {
  const { data, loading, error } = useFetch(`/discounts/${campaign._id}/affected`);
  return (
    <Modal title={`Affected products · ${campaign.name}`} onClose={onClose} wide>
      {loading ? <PageLoader /> : error ? <ErrorState message={error} /> : (
        <>
          <p className="mb-3 text-sm text-gray-500">Campaign is <StatusBadge status={data.status} />. “Overridden” means a higher-priority discount currently applies to that product, so this campaign does not change its price.</p>
          <div className="max-h-96 overflow-auto rounded-xl border border-gray-200"><table className="w-full text-sm"><thead className="bg-surface text-left text-xs text-gray-500"><tr><th className="p-3">Product</th><th className="p-3">Original</th><th className="p-3">Current discount</th><th className="p-3">Final price</th></tr></thead>
            <tbody>{data.items.map((p) => <tr key={p._id} className="border-t border-gray-100"><td className="p-3 font-semibold">{p.name}{!p.isActive && <span className="ml-2 text-xs text-gray-400">(inactive)</span>}</td><td className="p-3">{pkr(p.originalPrice)}</td><td className="p-3">{p.pricing.discountPercentage}% <span className="text-xs text-gray-400">{SRC[p.pricing.discountSource]}</span>{p.overridden && <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">Overridden</span>}</td><td className="p-3 font-bold">{pkr(p.pricing.finalPrice)}</td></tr>)}</tbody></table></div>
        </>)}
    </Modal>
  );
}

const DateRange = ({ f, setF }) => (
  <div className="grid gap-4 sm:grid-cols-2">
    <Field label="Start date & time"><input type="datetime-local" className="input" required value={f.startDate} onChange={(e) => setF({ ...f, startDate: e.target.value })} /></Field>
    <Field label="Expiry date & time" hint="Leave empty for no expiry. Expired campaigns stop applying automatically."><input type="datetime-local" className="input" value={f.endDate} onChange={(e) => setF({ ...f, endDate: e.target.value })} /></Field>
  </div>
);

function GlobalTab({ campaigns, reload, onView }) {
  const existing = campaigns.filter((c) => c.type === 'GLOBAL' && c.status !== 'expired')[0];
  const [f, setF] = useState({ name: existing?.name || 'Global Store Discount', percentage: existing?.percentage || 10, startDate: toInputDate(existing?.startDate || new Date()), endDate: toInputDate(existing?.endDate), isActive: existing?.isActive ?? false });
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    const body = { type: 'GLOBAL', name: f.name, percentage: Number(f.percentage), startDate: iso(f.startDate), endDate: iso(f.endDate) || null, isActive: f.isActive };
    try { if (existing) await api.put(`/discounts/${existing._id}`, body); else await api.post('/discounts', body); toast.success(f.isActive ? 'Global discount saved and enabled' : 'Global discount saved (disabled)'); reload(); } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <Panel title="Global Store Discount">
      <form onSubmit={save} className="max-w-2xl space-y-4">
        <p className="text-sm text-gray-500">When enabled, every active product gets this discount (unless a selected-products campaign applies to it). It replaces individual product discounts, never adds to them.</p>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Campaign name"><input className="input" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Discount percentage"><input className="input" type="number" min="1" max="100" step="0.5" required value={f.percentage} onChange={(e) => setF({ ...f, percentage: e.target.value })} /></Field></div>
        <DateRange f={f} setF={setF} />
        <Toggle checked={f.isActive} onChange={(v) => setF({ ...f, isActive: v })} label={f.isActive ? 'Enabled' : 'Disabled'} />
        <div className="flex flex-wrap gap-2"><button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save global discount'}</button>{existing && <button type="button" className="btn-outline" onClick={() => onView(existing)}><List size={16} /> View affected products</button>}</div>
      </form>
    </Panel>
  );
}

function SelectedTab({ reload }) {
  const [f, setF] = useState({ name: '', percentage: 25, startDate: toInputDate(new Date()), endDate: '', isActive: true });
  const [q, setQ] = useState('');
  const [sel, setSel] = useState([]);
  const [busy, setBusy] = useState(false);
  const { data } = useFetch('/admin/products', { search: q, limit: 60, sort: 'name' });
  const items = data?.items || [];
  const toggle = (id) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const save = async (e) => {
    e.preventDefault(); if (!sel.length) return toast.error('Select at least one product');
    setBusy(true);
    try { await api.post('/discounts', { type: 'SELECTED_PRODUCTS', name: f.name, percentage: Number(f.percentage), startDate: iso(f.startDate), endDate: iso(f.endDate) || null, isActive: f.isActive, selectedProducts: sel }); toast.success('Campaign created'); setSel([]); setF({ ...f, name: '' }); reload(); } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <Panel title="Selected products discount">
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Campaign name"><input className="input" required placeholder="e.g. Weekend audio sale" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Discount percentage"><input className="input" type="number" min="1" max="100" step="0.5" required value={f.percentage} onChange={(e) => setF({ ...f, percentage: e.target.value })} /></Field></div>
        <DateRange f={f} setF={setF} />
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-semibold">Products ({sel.length} selected)</span>
            <div className="flex gap-2"><button type="button" className="text-sm font-bold text-brand" onClick={() => setSel([...new Set([...sel, ...items.map((p) => p._id)])])}>Select shown</button><button type="button" className="text-sm font-bold text-gray-500" onClick={() => setSel([])}>Clear</button></div></div>
          <SearchInput value={q} onChange={setQ} placeholder="Search products to add" />
          <div className="mt-3 max-h-72 divide-y divide-gray-100 overflow-y-auto rounded-xl border border-gray-200">
            {items.map((p) => <label key={p._id} className="flex cursor-pointer items-center gap-3 px-4 py-2.5 text-sm hover:bg-surface"><input type="checkbox" className="accent-brand" checked={sel.includes(p._id)} onChange={() => toggle(p._id)} /><span className="flex-1 font-semibold">{p.name}</span><span className="text-gray-500">{pkr(p.originalPrice)}</span></label>)}
            {!items.length && <p className="p-4 text-sm text-gray-500">No products match.</p>}</div>
          {data?.total > 60 && <p className="mt-1 text-xs text-gray-500">Showing the first 60 of {data.total}. Use search to narrow down.</p>}
        </div>
        <button className="btn-primary" disabled={busy}>{busy ? 'Creating…' : `Apply ${f.percentage}% to ${sel.length} product${sel.length === 1 ? '' : 's'}`}</button>
      </form>
    </Panel>
  );
}

function IndividualTab() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, reload } = useFetch('/admin/products', { search: q, limit: 12, sort: 'name', page });
  const [vals, setVals] = useState({});
  const save = async (p) => {
    const v = Number(vals[p._id] ?? p.individualDiscountPercentage);
    if (!(v >= 0 && v <= 100)) return toast.error('Discount must be between 0 and 100');
    try { await api.put(`/products/${p._id}`, { individualDiscountPercentage: v }); toast.success(`Discount for ${p.name} set to ${v}%`); setVals((s) => { const n = { ...s }; delete n[p._id]; return n; }); reload(); } catch (e) { toast.error(errMsg(e)); }
  };
  return (
    <Panel title="Individual product discount">
      <p className="mb-3 text-sm text-gray-500">Set a separate discount for each product. It applies only when no global or selected-products campaign is active for that product.</p>
      <div className="mb-3 max-w-sm"><SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search products" /></div>
      <TableWrap><thead><tr><Th>Product</Th><Th>Original</Th><Th>Individual %</Th><Th>Effective now</Th><Th right>Save</Th></tr></thead>
        <tbody>{loading ? <tr><td colSpan={5} className="p-4"><div className="skeleton h-8" /></td></tr> : data.items.map((p) => (
          <tr key={p._id} className="border-t border-gray-100"><Td className="font-semibold">{p.name}</Td><Td>{pkr(p.originalPrice)}</Td>
            <Td><input type="number" min="0" max="100" step="0.5" className="input !w-24" aria-label={`Discount for ${p.name}`} value={vals[p._id] ?? p.individualDiscountPercentage} onChange={(e) => setVals({ ...vals, [p._id]: e.target.value })} /></Td>
            <Td>{p.pricing.discountPercentage}% → <b>{pkr(p.pricing.finalPrice)}</b>{p.pricing.discountSource !== 'INDIVIDUAL' && p.pricing.discountSource !== 'NONE' && <span className="ml-1 text-xs text-amber-700">({SRC[p.pricing.discountSource]} active)</span>}</Td>
            <Td right><button className="btn-primary !px-4 !py-1.5" onClick={() => save(p)} disabled={vals[p._id] === undefined}>Save</button></Td></tr>))}</tbody></TableWrap>
      <div className="mt-3 flex items-center justify-between text-sm"><button className="btn-outline !py-1.5" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {data?.page || 1} of {data?.pages || 1}</span><button className="btn-outline !py-1.5" disabled={page >= (data?.pages || 1)} onClick={() => setPage(page + 1)}>Next</button></div>
    </Panel>
  );
}

export default function Discounts() {
  useTitle('Discounts & promotions');
  const { data, loading, error, reload } = useFetch('/discounts');
  const [tab, setTab] = useState('global');
  const [view, setView] = useState(null);
  const campaigns = data?.campaigns || [];
  const key = useMemo(() => campaigns.map((c) => c._id + c.updatedAt).join(), [campaigns]);

  const toggle = async (c) => { try { await api.put(`/discounts/${c._id}`, { isActive: !c.isActive }); toast.success(c.isActive ? 'Campaign disabled' : 'Campaign enabled'); reload(); } catch (e) { toast.error(errMsg(e)); } };
  const del = async (c) => { if (!window.confirm(`Delete campaign “${c.name}”?`)) return; try { await api.delete(`/discounts/${c._id}`); toast.success('Campaign deleted'); reload(); } catch (e) { toast.error(errMsg(e)); } };

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const tabBtn = (id, label) => <button key={id} onClick={() => setTab(id)} className={`rounded-lg px-4 py-2 text-sm font-bold transition ${tab === id ? 'bg-navy text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}>{label}</button>;

  return (
    <>
      <PageHeader title="Discounts & promotions" subtitle="Control product, store-wide and campaign discounts" />
      <div className="mb-6 flex gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900"><Info size={18} className="mt-0.5 shrink-0" />
        <div><b>Only one discount applies to a product at a time (never stacked).</b> Priority: 1) selected-products campaign → 2) global discount → 3) individual product discount → 4) no discount. Prices are always calculated on the server.</div></div>
      <div className="mb-5 flex flex-wrap gap-2">{tabBtn('global', 'Global store discount')}{tabBtn('selected', 'Selected products')}{tabBtn('individual', 'Individual products')}</div>
      {tab === 'global' && <GlobalTab key={key} campaigns={campaigns} reload={reload} onView={setView} />}
      {tab === 'selected' && <SelectedTab reload={reload} />}
      {tab === 'individual' && <IndividualTab />}

      <h2 className="mb-3 mt-10 text-lg font-bold">All campaigns</h2>
      {campaigns.length ? (
        <TableWrap><thead><tr><Th>Campaign</Th><Th>Type</Th><Th>Discount</Th><Th>Starts</Th><Th>Expires</Th><Th>Products</Th><Th>Status</Th><Th right>Actions</Th></tr></thead>
          <tbody>{campaigns.map((c) => (
            <tr key={c._id} className="border-t border-gray-100"><Td className="font-bold">{c.name}</Td><Td>{c.type === 'GLOBAL' ? 'Global' : 'Selected products'}</Td><Td>{c.percentage}%</Td><Td>{fmtDateTime(c.startDate)}</Td><Td>{c.endDate ? fmtDateTime(c.endDate) : 'No expiry'}</Td><Td>{c.type === 'GLOBAL' ? 'All active' : c.affectedCount}</Td><Td><StatusBadge status={c.status} /></Td>
              <Td right><div className="flex justify-end gap-1"><button className="rounded-lg px-2 py-1 text-xs font-bold text-brand hover:bg-brand/10" onClick={() => setView(c)}>View</button>{c.status !== 'expired' && <button className="rounded-lg px-2 py-1 text-xs font-bold hover:bg-gray-100" onClick={() => toggle(c)}>{c.isActive ? 'Disable' : 'Enable'}</button>}<button className="rounded-lg p-2 text-red-600 hover:bg-red-50" aria-label="Delete" onClick={() => del(c)}><Trash2 size={15} /></button></div></Td></tr>))}</tbody></TableWrap>
      ) : <p className="rounded-xl bg-white p-6 text-sm text-gray-500">No campaigns yet.</p>}
      {view && <Affected campaign={view} onClose={() => setView(null)} />}
    </>
  );
}
