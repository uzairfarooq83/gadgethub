import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/auth/me').then((r) => setUser(r.data.user)).catch(() => setUser(null)).finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password, rememberMe) => {
    const { data } = await api.post('/auth/login', { email, password, rememberMe });
    setUser(data.user); return data.user;
  }, []);
  const adminLogin = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/admin/login', { email, password });
    setUser(data.user); return data.user;
  }, []);
  const register = useCallback(async (form) => {
    const { data } = await api.post('/auth/register', form);
    setUser(data.user); return data.user;
  }, []);
  const logout = useCallback(async () => { try { await api.post('/auth/logout'); } finally { setUser(null); } }, []);

  return <AuthContext.Provider value={{ user, setUser, loading, login, adminLogin, register, logout, isAdmin: user?.role === 'admin' }}>{children}</AuthContext.Provider>;
}
