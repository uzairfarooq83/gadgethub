import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../services/api';

/** GET helper with loading/error state. Re-fetches whenever url or params change. */
export default function useFetch(url, params, { enabled = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState(null);
  const key = url + JSON.stringify(params || {});
  const seq = useRef(0);

  const load = useCallback(async () => {
    if (!enabled || !url) return;
    const id = ++seq.current;
    setLoading(true); setError(null);
    try {
      const res = await api.get(url, { params });
      if (id === seq.current) setData(res.data);
    } catch (e) { if (id === seq.current) setError(e.userMessage || 'Failed to load'); }
    finally { if (id === seq.current) setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled]);

  useEffect(() => { load(); }, [load]);
  return { data, loading, error, reload: load, setData };
}
