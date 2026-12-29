import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { errMsg } from '../utils/format';

const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);

const KEY = 'gh_guest_cart';
const readGuest = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const writeGuest = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage unavailable */ } };
const EMPTY = { lines: [], subtotal: 0, totalDiscount: 0, itemsTotal: 0, hasIssues: false };

export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [cart, setCart] = useState(EMPTY);
  const [loading, setLoading] = useState(true);

  const loadGuest = useCallback(async () => {
    const items = readGuest();
    if (!items.length) return setCart(EMPTY);
    const { data } = await api.post('/products/quote', { items });
    setCart(data.cart);
  }, []);

  const refresh = useCallback(async () => {
    try {
      if (user) {
        const guest = readGuest();
        if (guest.length) { const { data } = await api.post('/cart/merge', { items: guest }); writeGuest([]); setCart(data.cart); }
        else { const { data } = await api.get('/cart'); setCart(data.cart); }
      } else await loadGuest();
    } catch { /* keep previous cart */ } finally { setLoading(false); }
  }, [user, loadGuest]);

  useEffect(() => { if (!authLoading) refresh(); }, [authLoading, user?.id]); // eslint-disable-line

  const add = async (productId, quantity = 1, stock = 99) => {
    try {
      if (user) { const { data } = await api.post('/cart', { productId, quantity }); setCart(data.cart); }
      else {
        const items = readGuest(); const ex = items.find((i) => i.productId === productId);
        if (ex) ex.quantity = Math.min(ex.quantity + quantity, stock); else items.push({ productId, quantity: Math.min(quantity, stock) });
        writeGuest(items); await loadGuest();
      }
      toast.success('Added to cart');
      return true;
    } catch (e) { toast.error(errMsg(e)); return false; }
  };

  const setQty = async (line, quantity) => {
    if (quantity < 1) return;
    try {
      if (user) { const { data } = await api.put(`/cart/${line.itemId}`, { quantity }); setCart(data.cart); }
      else { writeGuest(readGuest().map((i) => (i.productId === line.productId ? { ...i, quantity } : i))); await loadGuest(); }
    } catch (e) { toast.error(errMsg(e)); }
  };

  const remove = async (line) => {
    try {
      if (user) { const { data } = await api.delete(`/cart/${line.itemId}`); setCart(data.cart); }
      else { writeGuest(readGuest().filter((i) => i.productId !== line.productId)); await loadGuest(); }
    } catch (e) { toast.error(errMsg(e)); }
  };

  const count = cart.lines.reduce((n, l) => n + (l.quantity || 0), 0);
  return <CartContext.Provider value={{ cart, loading, count, add, setQty, remove, refresh }}>{children}</CartContext.Provider>;
}
