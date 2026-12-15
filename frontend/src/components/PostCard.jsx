import { useState, useId } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MessageCircle, MoreHorizontal, Trash2, Share2 } from 'lucide-react';
import api from '../api/axios';
import { useAction } from '../hooks/useApi';
import { Avatar, Comments, Status } from './UI';
import { useAuthStore } from '../store/authStore';
import VideoPlayer from './VideoPlayer';

export default function PostCard({ post, onDeleted, onChanged }) {
  const user = useAuthStore(s => s.user);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reaction, setReaction] = useState(null);
  const [notice, setNotice] = useState('');
  const action = useAction();
  const commentsId = useId();
  const liked = reaction?.liked ?? Boolean(post.liked);
  const likes = reaction?.likes ?? Number(post.likes || 0);
  const date = new Date(post.created_at);
  const timestamp = Number.isNaN(date.getTime()) ? '' : date.toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  function toggleLike() {
    action.run(async () => {
      const previous = reaction;
      setReaction({ liked: !liked, likes: Math.max(0, likes + (liked ? -1 : 1)) });
      try { await api.request({ method: liked ? 'DELETE' : 'POST', url: `/posts/${post.id}/like` }); }
      catch (error) { setReaction(previous); throw error; }
    });
  }
  async function share() {
    const url = `${window.location.origin}/?post=${post.id}`;
    try { await navigator.clipboard.writeText(url); setNotice('Ссылка скопирована'); }
    catch { setNotice(url); }
  }
  return <article className="post-card">
    <header className="post-header">
      <Link to={`/profile/${post.author_id}`} className="post-author-link"><Avatar url={post.avatar} name={post.author.name} /></Link>
      <div className="post-author"><Link to={`/profile/${post.author_id}`}>{post.author.name}</Link><Link className="post-date" to={`/?post=${post.id}`}>@{post.author.username} · {timestamp}</Link></div>
      <div className="post-menu-wrap"><button className="post-menu-button" aria-label="Действия с публикацией" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><MoreHorizontal size={22} /></button>
        {menuOpen && <div className="post-menu"><button onClick={share}><Share2 size={16} />Скопировать ссылку</button>
          {post.author_id === user?.id && <button disabled={action.busy} onClick={() => { if (window.confirm('Удалить публикацию?')) action.run(async () => { await api.delete(`/posts/${post.id}`); await onDeleted(); }); }}><Trash2 size={16} />Удалить</button>}
        </div>}
      </div>
    </header>
    {post.content && <p className="post-text">{post.content}</p>}
    {post.link_url && <a className="post-link" href={post.link_url} target="_blank" rel="noopener noreferrer">{post.link_url}</a>}
    {post.image && <div className="post-media"><img src={post.image} alt="Изображение публикации" loading="lazy" /></div>}
    {post.video && <div className="post-media"><VideoPlayer src={post.video} /></div>}
    <footer className="post-actions">
      <button className={`post-reaction ${liked ? 'is-liked' : ''}`} aria-label={liked ? 'Убрать лайк' : 'Поставить лайк'} aria-pressed={liked} disabled={action.busy} onClick={toggleLike}><Heart size={22} fill={liked ? 'currentColor' : 'none'} /><span>{likes}</span></button>
      <button className={`post-reaction ${commentsOpen ? 'is-open' : ''}`} aria-label="Комментарии публикации" aria-expanded={commentsOpen} aria-controls={commentsId} onClick={() => setCommentsOpen(!commentsOpen)}><MessageCircle size={22} /><span>{post.comments ?? 0}</span></button>
      <button className="post-reaction" aria-label="Поделиться публикацией" onClick={share}><Share2 size={21} /></button>
    </footer>
    {notice && <p role="status" className="post-notice">{notice}</p>}<Status error={action.error} />
    {commentsOpen && <div id={commentsId} className="post-comments"><Comments resource="posts" id={post.id} onCreated={onChanged} /></div>}
  </article>;
}
