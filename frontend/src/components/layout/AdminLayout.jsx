import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, Package, PlusSquare, Tags, Percent, ShoppingBag, Users, Boxes, Wallet, Star, BarChart3, Settings, LogOut, Menu, X, ExternalLink } from 'lucide-react';
import Logo from '../common/Logo';
import { useAuth } from '../../context/AuthContext';

const NAV = [
  ['/admin/dashboard', 'Dashboard', LayoutDashboard], ['/admin/products', 'Products', Package, true], ['/admin/products/new', 'Add Product', PlusSquare],
  ['/admin/categories', 'Categories', Tags], ['/admin/discounts', 'Discounts & Promotions', Percent], ['/admin/orders', 'Orders', ShoppingBag],
  ['/admin/customers', 'Customers', Users], ['/admin/inventory', 'Inventory', Boxes], ['/admin/payments', 'Payments', Wallet],
  ['/admin/reviews', 'Reviews', Star], ['/admin/analytics', 'Analytics', BarChart3], ['/admin/settings', 'Store Settings', Settings],
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);

  const doLogout = async () => { await logout(); navigate('/admin/login'); };
  const item = ({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-brand text-white' : 'text-gray-300 hover:bg-white/10 hover:text-white'}`;

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center border-b border-white/10 px-4"><Logo to="/admin/dashboard" /></div>
      <p className="px-4 pt-4 text-xs font-semibold text-gray-400">Admin panel</p>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Admin">
        {NAV.map(([to, label, Icon, end]) => <NavLink key={to} to={to} end={end} className={item}><Icon size={18} />{label}</NavLink>)}
      </nav>
      <div className="border-t border-white/10 p-3">
        <button onClick={doLogout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-red-300 hover:bg-red-500/10"><LogOut size={18} /> Logout</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-navy lg:block">{sidebar}</aside>
      {open && <div className="fixed inset-0 z-40 bg-navy/60 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-navy transition-transform lg:hidden ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <button onClick={() => setOpen(false)} className="absolute right-3 top-4 text-white" aria-label="Close menu"><X /></button>{sidebar}
      </aside>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-4 sm:px-6">
          <button onClick={() => setOpen(true)} className="rounded-lg p-2 hover:bg-gray-100 lg:hidden" aria-label="Open menu"><Menu /></button>
          <span className="hidden text-sm text-gray-500 lg:block">GadgetHub store management</span>
          <div className="flex items-center gap-4 text-sm">
            <a href={import.meta.env.BASE_URL} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 font-semibold text-brand hover:underline"><ExternalLink size={14} /> View store</a>
            <span className="font-semibold">{user?.name}</span>
          </div>
        </header>
        <main className="p-4 sm:p-6"><Outlet /></main>
      </div>
    </div>
  );
}
