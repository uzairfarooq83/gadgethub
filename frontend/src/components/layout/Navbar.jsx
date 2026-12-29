import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { Search, Heart, ShoppingCart, User, Menu, X, LogOut, Package, LayoutDashboard, Phone } from 'lucide-react';
import Logo from '../common/Logo';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useSettings } from '../../context/SettingsContext';

const LINKS = [['/', 'Home'], ['/shop', 'Shop'], ['/categories', 'Categories'], ['/about', 'About'], ['/contact', 'Contact']];

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const { count } = useCart();
  const { count: wishCount } = useWishlist();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef();

  useEffect(() => { setOpen(false); setMenu(false); }, [location.pathname]);
  useEffect(() => {
    const h = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenu(false);
    document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h);
  }, []);

  const submit = (e) => { e.preventDefault(); navigate(`/shop${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`); setOpen(false); };
  const link = ({ isActive }) => `rounded-md px-3 py-2 text-sm font-semibold transition ${isActive ? 'text-white' : 'text-gray-300 hover:text-white'}`;
  const iconBtn = 'relative rounded-lg p-2 text-gray-200 transition hover:bg-white/10 hover:text-white';
  const Badge = ({ n }) => n > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">{n}</span>;

  const SearchBox = (
    <form onSubmit={submit} role="search" className="relative w-full">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products, brands, categories…" aria-label="Search products" className="w-full rounded-lg border border-transparent bg-white py-2.5 pl-4 pr-11 text-sm text-ink outline-none focus:ring-2 focus:ring-brand-light" />
      <button type="submit" aria-label="Search" className="absolute right-1 top-1/2 -translate-y-1/2 rounded-md bg-brand p-1.5 text-white hover:bg-brand-dark"><Search size={16} /></button>
    </form>
  );

  return (
    <header className="sticky top-0 z-40 bg-navy shadow-md">
      <div className="hidden bg-navy-800 text-xs text-gray-300 md:block">
        <div className="container-x flex h-8 items-center justify-between">
          <span>Everything Tech. One Hub.</span>
          <a href={`tel:${settings?.contactPhone || '03466520321'}`} className="flex items-center gap-1.5 hover:text-white"><Phone size={12} /> {settings?.contactPhone || '03466520321'}</a>
        </div>
      </div>
      <div className="container-x flex h-16 items-center gap-1 sm:gap-4">
        <button className="rounded-lg p-2 text-white hover:bg-white/10 lg:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu">{open ? <X /> : <Menu />}</button>
        <Logo />
        <nav className="ml-4 hidden items-center lg:flex" aria-label="Main">{LINKS.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} className={link}>{label}</NavLink>)}</nav>
        <div className="mx-4 hidden max-w-xl flex-1 md:block">{SearchBox}</div>
        <div className="ml-auto flex items-center md:ml-0 sm:gap-1">
          <Link to="/wishlist" className={iconBtn} aria-label="Wishlist"><Heart size={22} /><Badge n={wishCount} /></Link>
          <Link to="/cart" className={iconBtn} aria-label="Cart"><ShoppingCart size={22} /><Badge n={count} /></Link>
          {user ? (
            <div className="relative" ref={menuRef}>
              <button onClick={() => setMenu(!menu)} className={`${iconBtn} flex items-center gap-2`} aria-haspopup="menu" aria-expanded={menu}>
                <User size={22} /><span className="hidden max-w-[90px] truncate text-sm font-semibold sm:block">{user.name.split(' ')[0]}</span>
              </button>
              {menu && (
                <div role="menu" className="absolute right-0 mt-2 w-52 overflow-hidden rounded-xl bg-white py-1 text-sm text-ink shadow-lift">
                  {isAdmin && <Link role="menuitem" to="/admin/dashboard" className="flex items-center gap-2 px-4 py-2.5 font-semibold text-brand hover:bg-surface"><LayoutDashboard size={16} /> Admin dashboard</Link>}
                  <Link role="menuitem" to="/my-account" className="flex items-center gap-2 px-4 py-2.5 hover:bg-surface"><User size={16} /> My account</Link>
                  <Link role="menuitem" to="/my-orders" className="flex items-center gap-2 px-4 py-2.5 hover:bg-surface"><Package size={16} /> My orders</Link>
                  <Link role="menuitem" to="/wishlist" className="flex items-center gap-2 px-4 py-2.5 hover:bg-surface"><Heart size={16} /> Wishlist</Link>
                  <button role="menuitem" onClick={async () => { await logout(); navigate('/'); }} className="flex w-full items-center gap-2 border-t border-gray-100 px-4 py-2.5 text-left text-red-600 hover:bg-surface"><LogOut size={16} /> Log out</button>
                </div>
              )}
            </div>
          ) : <Link to="/login" className="btn-primary ml-1 !px-3 !py-2 sm:!px-4">Login</Link>}
        </div>
      </div>
      {open && (
        <div className="border-t border-white/10 bg-navy px-4 pb-4 lg:hidden">
          <div className="py-3 md:hidden">{SearchBox}</div>
          <nav className="flex flex-col" aria-label="Mobile">{LINKS.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `rounded-lg px-3 py-3 text-sm font-semibold ${isActive ? 'bg-white/10 text-white' : 'text-gray-300'}`}>{label}</NavLink>)}</nav>
        </div>
      )}
    </header>
  );
}
