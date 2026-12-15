import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ListMusic, Plus, Music2, ArrowUpRight } from 'lucide-react';
import api from '../api/axios';
import { Status } from './UI';
import { useAction, useResource } from '../hooks/useApi';
import Modal from './Modal';

export default function CollectionManager({ type, label }) {
  const state = useResource(`/${type}?limit=100`);
  const [creating, setCreating] = useState(false), [name, setName] = useState('');
  const action = useAction();
  const isPlaylist = type === 'playlists';
  return <section className="panel playlist-panel my-6">
    <div className="playlist-heading"><div className="playlist-heading-icon"><ListMusic /></div><div><h2>{label}</h2><p>{state.data?.length || 0} {state.data?.length === 1 ? 'плейлист' : 'плейлистов'}</p></div><button className="playlist-create" onClick={() => setCreating(true)}><Plus size={17} /> Создать</button></div>
    {creating && <Modal title="Новый плейлист" onClose={() => { if (!action.busy) setCreating(false); }}><form className="dialog-form" onSubmit={e => { e.preventDefault(); action.run(async () => { await api.post(`/${type}`, { name }); setName(''); await state.reload(); setCreating(false); }); }}><label>Название плейлиста<input className="input-field" placeholder="Например, Избранное" required maxLength={120} value={name} onChange={e => setName(e.target.value)} /></label><button className="action" disabled={action.busy}>Создать плейлист</button><Status error={action.error} /></form></Modal>}
    <Status {...state} />
    {state.data?.length ? <div className="playlist-list">{state.data.map(c => <Link key={c.id} to={isPlaylist ? `/music/playlists/${c.id}` : `/${type}/${c.id}`} className="playlist-card"><span className="playlist-card-art"><Music2 size={30} /></span><span className="playlist-card-info"><strong>{c.name}</strong><small>Плейлист · LOCO</small></span><ArrowUpRight size={18} className="playlist-card-arrow" /></Link>)}</div> : !state.loading && <div className="playlist-empty"><Music2 /><span>Здесь появятся твои плейлисты. Создай первый и добавляй в него любимые треки.</span><button className="playlist-create" onClick={() => setCreating(true)}><Plus size={16} /> Создать плейлист</button></div>}
  </section>;
}

export function SaveToCollection({ type, itemId }) {
  const state = useResource(`/${type}?limit=100`), action = useAction();
  const [open, setOpen] = useState(false), [savedId, setSavedId] = useState('');
  return <div onClick={e => e.stopPropagation()} className="save-collection-wrap"><button className={`save-collection-button${savedId ? ' is-saved' : ''}`} aria-label={savedId ? 'Трек добавлен в плейлист' : 'Добавить трек в плейлист'} title={savedId ? 'Добавлен в плейлист' : 'Добавить в плейлист'} onClick={() => setOpen(true)}>{savedId ? <span>✓</span> : <Plus size={17} />}</button>{open && <Modal title="Добавить в плейлист" onClose={() => { if (!action.busy) setOpen(false); }}><div className="dialog-form"><p className="playlist-modal-hint">Выбери плейлист для этого трека</p><Status {...state} empty={state.data?.length === 0} />{state.data?.map(c => <div key={c.id} className="playlist-pick-row"><span className="playlist-row-icon"><Music2 size={18} /></span><span>{c.name}</span><button className="action" disabled={action.busy} onClick={() => action.run(async () => { await api.put(`/${type}/${c.id}/items/${itemId}`); const { data } = await api.get(`/${type}/${c.id}/items?limit=100`); const added = data?.some(item => String(item.id) === String(itemId)); if (!added) throw new Error('Трек не появился в плейлисте. Обнови страницу и попробуй ещё раз.'); setSavedId(String(c.id)); window.dispatchEvent(new Event('api:changed')); setOpen(false); })}>Добавить</button></div>)}<Status error={action.error || state.error} />{!state.loading && !state.data?.length && <p className="playlist-empty">Сначала создай плейлист на странице музыки.</p>}</div></Modal>}</div>;
}
