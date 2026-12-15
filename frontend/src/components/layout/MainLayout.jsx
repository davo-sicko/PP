import { useEffect, useState } from 'react';
import { Outlet, NavLink, Link, useLocation } from 'react-router-dom';
import { Home, MessageCircle, Music2, Image, Newspaper, UserRound, Search, Bell, LogOut, Play, Pause, SkipBack, SkipForward, Plus, Video, Pencil, ArrowUpRight, Moon, Sun } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { usePlayerStore } from '../../store/playerStore';
import { Avatar } from '../UI';
import Brand from '../Brand';
import TrackCover from '../TrackCover';
import api from '../../api/axios';
import { useResource } from '../../hooks/useApi';

const links = [
  ['/', Home, 'Главная'], ['/messages', MessageCircle, 'Сообщения'],
  ['/search', Search, 'Поиск'], ['/notifications', Bell, 'Уведомления'],
  ['/music', Music2, 'Музыка'], ['/video', Video, 'Видео'],
  ['/images', Image, 'Медиа'], ['/news', Newspaper, 'Новости'],
];
const mobileLinks = [links[1], links[2], links[0], ['/profile', UserRound, 'Профиль']];

export default function MainLayout() {
  const user = useAuthStore(s => s.user);
  const notifications = useResource('/notifications?limit=100');
  const unreadCount = notifications.data?.filter(item => !item.is_read).length || 0;
  const [lightTheme, setLightTheme] = useState(() => localStorage.getItem('loco-theme') === 'light');
  function toggleTheme() { setLightTheme(current => { const next = !current; localStorage.setItem('loco-theme', next ? 'light' : 'dark'); document.documentElement.dataset.theme = next ? 'light' : 'dark'; return next; }); }
  const player = usePlayerStore();
  const setAudioElement = player.setAudioElement;
  const { pathname, search } = useLocation();
  const chat = pathname === '/messages';
  const conversation = chat && new URLSearchParams(search).has('chat');
  useEffect(() => {
    setAudioElement(document.getElementById('global-audio'));
    return () => usePlayerStore.getState().setAudioElement(null);
  }, [setAudioElement]);
  async function logout() {
    try { await api.post('/auth/logout'); player.audioElement?.pause(); useAuthStore.getState().clearAuth(); }
    catch { window.alert('Не удалось выйти. Повторите попытку.'); }
  }
  return <div className={`loco-app ${conversation ? 'conversation-open' : ''} ${player.currentTrack ? 'has-player' : ''}`}>
    <audio id="global-audio" onEnded={() => player.next()} onTimeUpdate={e => usePlayerStore.setState({ position: e.currentTarget.currentTime })} onLoadedMetadata={e => usePlayerStore.setState({ duration: e.currentTarget.duration || 0 })} onPlay={() => usePlayerStore.setState({ isPlaying: true })} onPause={() => usePlayerStore.setState({ isPlaying: false })} onError={() => usePlayerStore.setState({ isPlaying: false, error: 'Аудиофайл недоступен' })} />
    <header className="desktop-topbar"><Link to="/" aria-label="LOCO — главная"><Brand /></Link><div className="topbar-actions"><button className="topbar-icon" aria-label={lightTheme ? 'Включить тёмную тему' : 'Включить светлую тему'} title={lightTheme ? 'Тёмная тема' : 'Светлая тема'} onClick={toggleTheme}>{lightTheme ? <Moon size={18} /> : <Sun size={18} />}</button><Link to="/notifications" className="topbar-icon topbar-bell" aria-label={`Уведомления${unreadCount ? `, непрочитанных ${unreadCount}` : ''}`}><Bell size={18} />{unreadCount > 0 && <span>{unreadCount > 9 ? '9+' : unreadCount}</span>}</Link><Link to="/profile" className="desktop-topbar-account"><Avatar url={user?.avatar} name={user?.displayName} /><span>{user?.displayName || user?.username || 'Профиль'}</span></Link></div></header>
    <aside className="loco-sidebar">
      <Link to="/" className="sidebar-brand" aria-label="LOCO — главная"><Brand /></Link>
      <nav className="sidebar-links">{links.map(([path, Icon, label]) => <NavLink key={path} to={path} end={path === '/'} className={({ isActive }) => `sidebar-link ${isActive ? 'selected' : ''}`}><Icon size={23} strokeWidth={1.6} /><span>{label}</span></NavLink>)}</nav>
      <div className="sidebar-about"><Brand /><p>Общайся. Создавай.<br />Будь в движении.</p><Link to="/search">Найти единомышленников <ArrowUpRight size={16} /></Link></div>
      <Link to="/profile" className="sidebar-account"><Avatar url={user?.avatar} name={user?.displayName} /><div><strong>{user?.displayName}</strong><small>@{user?.username}</small></div><ArrowUpRight size={17} /></Link>
      <button className="sidebar-logout" onClick={logout}><LogOut size={17} />Выйти из аккаунта</button>
    </aside>
    <div className="loco-workspace">
      <header className="mobile-header"><Link to="/" aria-label="LOCO — главная"><Brand /></Link><div><button className="mobile-theme" aria-label={lightTheme ? 'Включить тёмную тему' : 'Включить светлую тему'} onClick={toggleTheme}>{lightTheme ? <Moon size={19} /> : <Sun size={19} />}</button><Link className="mobile-bell" aria-label="Уведомления" to="/notifications"><Bell size={21} />{unreadCount > 0 && <span>{unreadCount > 9 ? '9+' : unreadCount}</span>}</Link><Link aria-label="Поиск" to="/search"><Search size={22} /></Link><Link aria-label="Создать публикацию" to="/?compose=1" className="round-create"><Plus size={23} /></Link></div></header>
      <div className={`workspace-columns ${chat ? 'chat-workspace' : ''}`}>
        <main className={`loco-content ${chat ? 'chat-content' : ''}`}><Outlet /></main>
        <aside className="loco-rightbar"><ProfileRail user={user} /></aside>
      </div>
    </div>
    <nav className="mobile-nav">{mobileLinks.map(([path, Icon, label]) => <NavLink key={path} to={path} end={path === '/'} className={({ isActive }) => isActive ? 'selected' : ''}><Icon size={22} strokeWidth={1.6} /><span>{label}</span></NavLink>)}</nav>
    {player.currentTrack && <div className="loco-player">
      <TrackCover src={player.currentTrack.cover} compact /><div className="player-title"><strong>{player.currentTrack.title}</strong><small>{player.currentTrack.artist}</small></div>
      <button aria-label="Предыдущий трек" onClick={() => player.next(-1)}><SkipBack size={18} /></button><button className="player-toggle" aria-label={player.isPlaying ? 'Пауза' : 'Воспроизвести'} onClick={player.togglePlay}>{player.isPlaying ? <Pause size={18} /> : <Play size={18} />}</button><button aria-label="Следующий трек" onClick={() => player.next()}><SkipForward size={18} /></button>
      <input aria-label="Позиция воспроизведения" type="range" min="0" max={Number.isFinite(player.duration) ? player.duration : 0} step=".1" value={player.position} onChange={e => player.seek(Number(e.target.value))} />
      <input className="player-volume" aria-label="Громкость" type="range" min="0" max="1" step=".01" value={player.volume} onChange={e => player.setVolume(Number(e.target.value))} />
      {player.error && <small role="alert">{player.error}</small>}
    </div>}
  </div>;
}

function ProfileRail({ user }) {
  return <>
    <div className="rail-banner"><Brand /><p>Общайся. Создавай.<br />Будь в движении.</p><div className="banner-orbit" /></div>
    <section className="rail-profile"><Avatar url={user?.avatar} name={user?.displayName} /><h2>{user?.displayName}</h2><p>@{user?.username}</p><p className="rail-bio">{user?.bio || 'Твоё пространство для общения и идей.'}</p><Link className="outline-action" to="/profile"><Pencil size={16} />Редактировать профиль</Link></section>
    <section className="rail-card"><h3>Быстрые действия</h3><div className="quick-grid"><Link to="/?compose=1"><Pencil />Создать пост</Link><Link to="/search"><Search />Найти людей</Link><Link to="/profile"><UserRound />Мой профиль</Link><Link to="/notifications"><Bell />Уведомления</Link></div></section>
    <section className="rail-card"><h3>В твоём ритме</h3><p className="text-sm text-slate-400 mt-2">Музыка, видео и вдохновение — всё рядом.</p><Link className="outline-action mt-4" to="/music"><Music2 size={17} />Открыть музыку</Link></section>
    <div className="rail-footer">LOCO · Общение без границ</div>
  </>;
}
