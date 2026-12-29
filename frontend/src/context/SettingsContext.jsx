import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const Ctx = createContext({ settings: null, reload: () => {} });
export const useSettings = () => useContext(Ctx);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(null);
  const reload = () => api.get('/settings').then((r) => setSettings(r.data.settings)).catch(() => {});
  useEffect(() => { reload(); }, []);
  return <Ctx.Provider value={{ settings, reload }}>{children}</Ctx.Provider>;
}
