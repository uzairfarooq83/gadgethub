import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import Logo from '../../components/common/Logo';
import useTitle from '../../hooks/useTitle';
import { useAuth } from '../../context/AuthContext';
import { errMsg } from '../../utils/format';

export default function AdminLogin() {
  useTitle('Admin login');
  const { user, adminLogin, loading } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!loading && user?.role === 'admin') return <Navigate to="/admin/dashboard" replace />;

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError('');
    try { await adminLogin(f.email, f.password); navigate('/admin/dashboard', { replace: true }); } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <div className="flex min-h-screen items-center justify-center bg-navy px-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-8 shadow-lift">
        <div className="flex justify-center rounded-xl bg-navy py-4"><Logo /></div>
        <div className="text-center"><h1 className="flex items-center justify-center gap-2 text-xl font-extrabold"><Lock size={18} /> Admin login</h1><p className="mt-1 text-sm text-gray-500">Store owner access only</p></div>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <label className="block"><span className="mb-1.5 block text-sm font-semibold">Email</span><input className="input" type="email" required autoComplete="username" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
        <label className="block"><span className="mb-1.5 block text-sm font-semibold">Password</span><input className="input" type="password" required autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        <button className="btn-primary w-full !py-3" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  );
}
