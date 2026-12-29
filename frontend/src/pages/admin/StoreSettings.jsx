import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { useSettings } from '../../context/SettingsContext';
import { PageHeader, Panel, Field } from '../../components/admin/AdminUI';
import { PageLoader } from '../../components/common/Feedback';
import { errMsg } from '../../utils/format';

export default function StoreSettings() {
  useTitle('Store settings');
  const { reload: reloadCtx } = useSettings();
  const { data, loading } = useFetch('/settings');
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setF(data.settings); }, [data]);
  if (loading || !f) return <PageLoader />;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      await api.put('/settings', { storeName: f.storeName, contactEmail: f.contactEmail, contactPhone: f.contactPhone, easypaisaNumber: f.easypaisaNumber, easypaisaAccountName: f.easypaisaAccountName, deliveryCharge: Number(f.deliveryCharge), freeDeliveryThreshold: Number(f.freeDeliveryThreshold), lowStockThreshold: Number(f.lowStockThreshold) });
      toast.success('Settings saved'); reloadCtx();
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={save}>
      <PageHeader title="Store settings" subtitle="Contact details, payment account and delivery rules"><button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</button></PageHeader>
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Store & contact"><div className="space-y-4">
          <Field label="Store name"><input className="input" required value={f.storeName} onChange={set('storeName')} /></Field>
          <Field label="Contact email"><input className="input" type="email" required value={f.contactEmail} onChange={set('contactEmail')} /></Field>
          <Field label="Contact phone"><input className="input" required value={f.contactPhone} onChange={set('contactPhone')} /></Field></div></Panel>
        <Panel title="Easypaisa account (shown to customers at checkout)"><div className="space-y-4">
          <Field label="Account holder name"><input className="input" required value={f.easypaisaAccountName} onChange={set('easypaisaAccountName')} /></Field>
          <Field label="Easypaisa number"><input className="input" required value={f.easypaisaNumber} onChange={set('easypaisaNumber')} /></Field>
          <p className="text-xs text-gray-500">Easypaisa payments are verified manually from the Payments page. Currency: {f.currency}.</p></div></Panel>
        <Panel title="Delivery"><div className="space-y-4">
          <Field label="Delivery charge (Rs.)"><input className="input" type="number" min="0" required value={f.deliveryCharge} onChange={set('deliveryCharge')} /></Field>
          <Field label="Free delivery above (Rs.)" hint="Orders at or above this total ship free. Set 0 to disable free delivery."><input className="input" type="number" min="0" required value={f.freeDeliveryThreshold} onChange={set('freeDeliveryThreshold')} /></Field></div></Panel>
        <Panel title="Inventory"><Field label="Low stock alert level" hint="Products with this many units or fewer are flagged as low stock."><input className="input" type="number" min="0" required value={f.lowStockThreshold} onChange={set('lowStockThreshold')} /></Field></Panel>
      </div>
    </form>
  );
}
