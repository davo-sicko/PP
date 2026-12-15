import { useState } from 'react';
import api, { mediaURL } from '../api/axios';
import { useAction, useResource } from '../hooks/useApi';
export function Status({ loading, error, empty }) {
  return <>{loading && <p role="status" className="p-4 text-zinc-400 animate-pulse">Загрузка…</p>}{error && <p role="alert" className="p-3 text-rose-400">{error}</p>}{!loading && !error && empty && <p className="p-4 text-zinc-400">Пока ничего нет.</p>}</>;
}
export function Avatar({ url, name = '' }) {
  const [failed, setFailed] = useState(null);
  const label = name || 'Пользователь';
  return url && failed !== url
    ? <img className="loco-avatar w-10 h-10 rounded-full object-cover" src={mediaURL(url)} alt={label} onError={() => setFailed(url)} />
    : <span className="loco-avatar avatar-fallback w-10 h-10 rounded-full grid place-items-center shrink-0" role="img" aria-label={label}>{label.trim().slice(0, 1).toUpperCase() || '?'}</span>;
}
export function FileField({ label, accept, onChange, required = false }) { return <label className="block text-sm text-zinc-400">{label}<input className="input-field" type="file" accept={accept} required={required} onChange={e => onChange(e.target.files[0] || null)} /></label>; }
export function Comments({ resource, id, onCreated }) {
  const state = useResource(`/${resource}/${id}/comments?limit=100`), action = useAction();
  const [content, setContent] = useState('');
  return <section className="space-y-3"><h3>Комментарии</h3><Status {...state} empty={state.data?.length === 0} />{state.data?.map(c => <p key={c.id}><b>{c.displayName || c.username}</b>: {c.content}</p>)}<form className="flex gap-2" onSubmit={e => { e.preventDefault(); action.run(async () => { await api.post(`/${resource}/${id}/comments`, { content }); setContent(''); await state.reload(); await onCreated?.(); }); }}><input aria-label="Комментарий" className="input-field" required maxLength={4000} value={content} onChange={e => setContent(e.target.value)} /><button className="action" disabled={action.busy}>Отправить</button></form><Status error={action.error} /></section>;
}
