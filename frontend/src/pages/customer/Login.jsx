import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Logo from '../../components/common/Logo';
import useTitle from '../../hooks/useTitle';
import { useAuth } from '../../context/AuthContext';
import { errMsg } from '../../utils/format';

export default function Login() {
  useTitle('Login');
  const { login } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from || '/';
  const [f, setF] = useState({ email: '', password: '', rememberMe: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError('');
    try { const u = await login(f.email, f.password, f.rememberMe); toast.success(`Welcome back, ${u.name.split(' ')[0]}!`); navigate(from, { replace: true }); }
    catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <div className="container-x flex justify-center py-14">
      <form onSubmit={submit} className="card w-full max-w-md space-y-4 p-8">
        <div className="flex justify-center rounded-xl bg-navy py-4"><Logo tagline /></div>
        <h1 className="text-2xl font-extrabold">Log in</h1>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <label className="block"><span className="mb-1.5 block text-sm font-semibold">Email</span><input className="input" type="email" required autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
        <label className="block"><span className="mb-1.5 block text-sm font-semibold">Password</span><input className="input" type="password" required autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-brand" checked={f.rememberMe} onChange={(e) => setF({ ...f, rememberMe: e.target.checked })} /> Keep me logged in on this device</label>
        <button className="btn-primary w-full !py-3" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        <p className="text-center text-sm text-gray-600">New to GadgetHub? <Link to="/register" state={{ from }} className="font-bold text-brand hover:underline">Create an account</Link></p>
      </form>
    </div>
  );
}
