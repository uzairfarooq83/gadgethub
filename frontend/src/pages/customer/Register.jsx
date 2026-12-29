import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Logo from '../../components/common/Logo';
import useTitle from '../../hooks/useTitle';
import { useAuth } from '../../context/AuthContext';
import { errMsg } from '../../utils/format';

export default function Register() {
  useTitle('Create account');
  const { register } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from || '/';
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault(); setError('');
    if (f.password !== f.confirmPassword) return setError('Passwords do not match');
    setBusy(true);
    try { await register(f); toast.success('Account created. Welcome to GadgetHub!'); navigate(from, { replace: true }); }
    catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };
  const Input = ({ label, k, ...p }) => <label className="block"><span className="mb-1.5 block text-sm font-semibold">{label}</span><input className="input" required value={f[k]} onChange={set(k)} {...p} /></label>;
  return (
    <div className="container-x flex justify-center py-12">
      <form onSubmit={submit} className="card w-full max-w-md space-y-4 p-8">
        <div className="flex justify-center rounded-xl bg-navy py-4"><Logo tagline /></div>
        <h1 className="text-2xl font-extrabold">Create your account</h1>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <Input label="Full name" k="name" autoComplete="name" />
        <Input label="Email" k="email" type="email" autoComplete="email" />
        <Input label="Phone number" k="phone" inputMode="tel" placeholder="03XXXXXXXXX" autoComplete="tel" />
        <Input label="Password (min 8 characters)" k="password" type="password" minLength={8} autoComplete="new-password" />
        <Input label="Confirm password" k="confirmPassword" type="password" minLength={8} autoComplete="new-password" />
        <button className="btn-primary w-full !py-3" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
        <p className="text-center text-sm text-gray-600">Already have an account? <Link to="/login" state={{ from }} className="font-bold text-brand hover:underline">Log in</Link></p>
      </form>
    </div>
  );
}
