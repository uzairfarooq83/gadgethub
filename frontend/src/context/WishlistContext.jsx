import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { errMsg } from '../utils/format';

const Ctx = createContext(null);
export const useWishlist = () => useContext(Ctx);

export function WishlistProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [ids, setIds] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const apply = (d) => { setIds(d.ids); setItems(d.items); };
  const refresh = useCallback(async () => {
    if (!user) { setIds([]); setItems([]); return; }
    setLoading(true);
    try { apply((await api.get('/wishlist')).data); } catch { /* ignore */ } finally { setLoading(false); }
  }, [user]);
  useEffect(() => { if (!authLoading) refresh(); }, [authLoading, user?.id]); // eslint-disable-line

  const has = (id) => ids.includes(String(id));
  const toggle = async (productId) => {
    if (!user) { toast('Please log in to save items to your wishlist'); navigate('/login', { state: { from: location.pathname + location.search } }); return; }
    try {
      if (has(productId)) { apply((await api.delete(`/wishlist/${productId}`)).data); toast.success('Removed from wishlist'); }
      else { apply((await api.post('/wishlist', { productId })).data); toast.success('Saved to wishlist'); }
    } catch (e) { toast.error(errMsg(e)); }
  };
  return <Ctx.Provider value={{ ids, items, loading, has, toggle, refresh, count: ids.length }}>{children}</Ctx.Provider>;
}
