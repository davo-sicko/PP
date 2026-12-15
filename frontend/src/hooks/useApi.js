import { useCallback, useEffect, useRef, useState } from 'react';
import api, { errorMessage } from '../api/axios';

export function useResource(path) {
  const [snapshot, setSnapshot] = useState({ path: null, data: null, loading: false, error: '' });
  const sequence = useRef(0);
  const invalidate = useCallback(() => { sequence.current++; }, []);
  const reload = useCallback(async () => {
    const version = ++sequence.current;
    if (!path) return;
    setSnapshot(old => ({ path, data: old.path === path ? old.data : null, loading: true, error: '' }));
    try { const result = await api.get(path); if (version === sequence.current) setSnapshot({ path, data: result.data, loading: false, error: '' }); }
    catch (error) { if (version === sequence.current) setSnapshot(old => ({ ...old, loading: false, error: errorMessage(error) })); }
  }, [path]);
  useEffect(() => { let active = true; queueMicrotask(() => { if (active) reload(); }); window.addEventListener('api:changed', reload); return () => { active = false; invalidate(); window.removeEventListener('api:changed', reload); }; }, [reload, invalidate]);
  return { data: snapshot.path === path ? snapshot.data : null, loading: !!path && (snapshot.path !== path || snapshot.loading), error: snapshot.path === path ? snapshot.error : '', reload };
}
export function useAction() {
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const running = useRef(false);
  async function run(fn) {
    if (running.current) return false;
    running.current = true; setBusy(true); setError('');
    try { await fn(); return true; } catch (e) { setError(errorMessage(e)); return false; }
    finally { running.current = false; setBusy(false); }
  }
  return { busy, error, run };
}
