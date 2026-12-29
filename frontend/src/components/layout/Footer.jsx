import { Link } from 'react-router-dom';
import { Phone, Mail, Wallet, Banknote } from 'lucide-react';
import Logo from '../common/Logo';
import { useSettings } from '../../context/SettingsContext';

export default function Footer() {
  const { settings } = useSettings();
  const phone = settings?.contactPhone || '03466520321';
  const email = settings?.contactEmail || 'uzairf89@gmail.com';
  const h = 'mb-3 text-sm font-bold text-white';
  const a = 'block py-1 text-sm text-gray-400 transition hover:text-white';
  return (
    <footer className="mt-16 bg-navy text-gray-300">
      <div className="container-x grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo tagline />
          <p className="mt-4 text-sm text-gray-400">Quality gadgets, modern technology and convenient online shopping across Pakistan.</p>
        </div>
        <div>
          <h4 className={h}>Shop</h4>
          <Link to="/shop" className={a}>All products</Link><Link to="/categories" className={a}>Categories</Link>
          <Link to="/shop?minDiscount=1&sort=discount" className={a}>Deals</Link><Link to="/wishlist" className={a}>Wishlist</Link>
        </div>
        <div>
          <h4 className={h}>Help</h4>
          <Link to="/my-orders" className={a}>Track my order</Link><Link to="/my-account" className={a}>My account</Link>
          <Link to="/about" className={a}>About GadgetHub</Link><Link to="/contact" className={a}>Contact &amp; FAQ</Link>
        </div>
        <div>
          <h4 className={h}>Contact</h4>
          <a href={`tel:${phone}`} className={`${a} flex items-center gap-2`}><Phone size={14} /> {phone}</a>
          <a href={`mailto:${email}`} className={`${a} flex items-center gap-2`}><Mail size={14} /> {email}</a>
          <p className="mb-2 mt-4 text-xs font-semibold text-gray-300">We accept</p>
          <div className="flex gap-2 text-xs">
            <span className="flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1.5"><Wallet size={14} /> Easypaisa</span>
            <span className="flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1.5"><Banknote size={14} /> Cash on Delivery</span>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-gray-500">© {new Date().getFullYear()} GadgetHub. Everything Tech. One Hub. Owned by Uzair.</div>
    </footer>
  );
}
