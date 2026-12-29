import { useState } from 'react';
import { Phone, Mail, User, ChevronDown } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import useTitle from '../../hooks/useTitle';
import { useSettings } from '../../context/SettingsContext';
import { errMsg } from '../../utils/format';

const FAQS = [
  ['Which payment methods do you accept?', 'We accept Easypaisa (manual transfer with proof upload) and Cash on Delivery.'],
  ['How does Easypaisa payment work?', 'Choose Easypaisa at checkout, send the exact order amount to the account shown, then enter the transaction ID and upload a screenshot. The store owner verifies it manually, and your payment status updates in My Orders.'],
  ['Can I cancel my order?', 'Yes, from My Orders while it is still Pending or Confirmed and not yet paid. For anything else, please contact us.'],
  ['How much is delivery?', 'The delivery charge and the free-delivery amount are shown transparently at checkout before you confirm your order.'],
  ['How do reviews work?', 'Customers can review a product after an order containing it has been delivered, so every review comes from a real purchase.'],
];

export default function Contact() {
  useTitle('Contact');
  const { settings } = useSettings();
  const phone = settings?.contactPhone || '03466520321', email = settings?.contactEmail || 'uzairf89@gmail.com';
  const [f, setF] = useState({ name: '', email: '', subject: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(0);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try { const { data } = await api.post('/contact', f); toast.success(data.message); setF({ name: '', email: '', subject: '', message: '' }); } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <div className="container-x py-10">
      <h1 className="text-3xl font-extrabold">Contact GadgetHub</h1>
      <p className="mt-1 text-gray-500">Questions about an order or a product? We're happy to help.</p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <form onSubmit={submit} className="card space-y-4 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label><span className="mb-1.5 block text-sm font-semibold">Your name</span><input className="input" required value={f.name} onChange={set('name')} /></label>
            <label><span className="mb-1.5 block text-sm font-semibold">Email</span><input className="input" type="email" required value={f.email} onChange={set('email')} /></label>
          </div>
          <label className="block"><span className="mb-1.5 block text-sm font-semibold">Subject</span><input className="input" value={f.subject} onChange={set('subject')} /></label>
          <label className="block"><span className="mb-1.5 block text-sm font-semibold">Message</span><textarea className="input min-h-32" required minLength={5} value={f.message} onChange={set('message')} /></label>
          <button className="btn-primary" disabled={busy}>{busy ? 'Sending…' : 'Send message'}</button>
        </form>
        <aside className="card h-fit space-y-4 p-6">
          <h2 className="text-lg font-bold">Store information</h2>
          <p className="flex items-center gap-3 text-sm"><User size={18} className="text-brand" /> Owner: Uzair</p>
          <a href={`tel:${phone}`} className="flex items-center gap-3 text-sm hover:text-brand"><Phone size={18} className="text-brand" /> {phone}</a>
          <a href={`mailto:${email}`} className="flex items-center gap-3 text-sm hover:text-brand"><Mail size={18} className="text-brand" /> {email}</a>
          <p className="border-t border-gray-100 pt-3 text-xs text-gray-500">GadgetHub is an online-only store. Delivery is available across Pakistan.</p>
        </aside>
      </div>
      <section className="mt-12 max-w-3xl">
        <h2 className="mb-4 text-2xl font-extrabold">Frequently asked questions</h2>
        <div className="divide-y divide-gray-200 rounded-xl2 border border-gray-200">
          {FAQS.map(([q, a], i) => (
            <div key={q}><button className="flex w-full items-center justify-between gap-4 p-4 text-left font-semibold" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>{q}<ChevronDown size={18} className={`shrink-0 transition ${open === i ? 'rotate-180' : ''}`} /></button>{open === i && <p className="px-4 pb-4 text-sm text-gray-600">{a}</p>}</div>))}
        </div>
      </section>
    </div>
  );
}
