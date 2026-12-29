import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../services/api';
import useTitle from '../../hooks/useTitle';
import { useAuth } from '../../context/AuthContext';
import { errMsg } from '../../utils/format';

export default function MyAccount() {
  useTitle('My account');
  const { user, setUser } = useAuth();
  const [p, setP] = useState({ name: user.name, phone: user.phone || '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [busy, setBusy] = useState('');

  const saveProfile = async (e) => {
    e.preventDefault(); setBusy('p');
    try { const { data } = await api.put('/auth/profile', p); setUser(data.user); toast.success('Profile updated'); } catch (err) { toast.error(errMsg(err)); } finally { setBusy(''); }
  };
  const savePw = async (e) => {
    e.preventDefault(); setBusy('w');
    try { await api.put('/auth/password', pw); toast.success('Password changed'); setPw({ currentPassword: '', newPassword: '', confirmPassword: '' }); } catch (err) { toast.error(errMsg(err)); } finally { setBusy(''); }
  };
  const L = ({ label, children }) => <label className="block"><span className="mb-1.5 block text-sm font-semibold">{label}</span>{children}</label>;
  return (
    <div className="container-x max-w-3xl py-10">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-extrabold">My account</h1><Link to="/my-orders" className="btn-outline">View my orders</Link></div>
      <form onSubmit={saveProfile} className="card mt-6 space-y-4 p-6">
        <h2 className="text-lg font-bold">Profile</h2>
        <L label="Full name"><input className="input" required value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></L>
        <L label="Email (cannot be changed)"><input className="input bg-gray-50" value={user.email} disabled /></L>
        <L label="Phone number"><input className="input" required placeholder="03XXXXXXXXX" value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} /></L>
        <button className="btn-primary" disabled={busy === 'p'}>{busy === 'p' ? 'Saving…' : 'Save changes'}</button>
      </form>
      <form onSubmit={savePw} className="card mt-6 space-y-4 p-6">
        <h2 className="text-lg font-bold">Change password</h2>
        <L label="Current password"><input className="input" type="password" required autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></L>
        <L label="New password (min 8 characters)"><input className="input" type="password" required minLength={8} autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></L>
        <L label="Confirm new password"><input className="input" type="password" required minLength={8} autoComplete="new-password" value={pw.confirmPassword} onChange={(e) => setPw({ ...pw, confirmPassword: e.target.value })} /></L>
        <button className="btn-dark" disabled={busy === 'w'}>{busy === 'w' ? 'Updating…' : 'Update password'}</button>
      </form>
    </div>
  );
}
