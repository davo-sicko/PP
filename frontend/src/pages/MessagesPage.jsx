import { useState, useEffect, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuthStore } from '../store/authStore';
import { useResource, useAction } from '../hooks/useApi';
import { Status, Avatar } from '../components/UI';
import { Search, Plus, ArrowLeft, Send, MoreHorizontal } from 'lucide-react';
import Brand from '../components/Brand';

export default function MessagesPage() {
  const [query, setQuery] = useState('');
  const [params, setParams] = useSearchParams();
  const active = params.get('chat');
  const user = useAuthStore(s => s.user);
  const chats = useResource('/chats?limit=100');
  const reloadChats = chats.reload;
  const messages = useResource(active ? `/chats/${active}/messages?limit=100` : null);
  const [connection, setConnection] = useState('Подключение…');
  const action = useAction();
  const bottom = useRef(null);
  useEffect(() => {
    let disposed = false, socket, timer, attempt = 0;
    async function connect() {
      try {
        const { data } = await api.post('/ws-ticket');
        if (disposed) return;
        const url = new URL(`${api.defaults.baseURL}/ws`, window.location.origin);
        url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
        url.searchParams.set('ticket', data.ticket);
        socket = new WebSocket(url);
        socket.onopen = () => { attempt = 0; setConnection('Подключено'); window.dispatchEvent(new Event('api:changed')); };
        socket.onmessage = event => {
          try { if (JSON.parse(event.data).type === 'message') window.dispatchEvent(new Event('api:changed')); } catch { /* Ignore unknown events. */ }
        };
        socket.onclose = retry;
        socket.onerror = () => socket.close();
      } catch { retry(); }
    }
    function retry() {
      if (disposed) return;
      setConnection('Переподключение…');
      timer = setTimeout(connect, Math.min(30000, 1000 * 2 ** attempt++));
    }
    connect();
    return () => { disposed = true; clearTimeout(timer); socket?.close(); };
  }, []);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'nearest' });
    if (active && messages.data) api.post(`/chats/${active}/read`).then(reloadChats).catch(() => {});
  }, [active, messages.data, reloadChats]);
  const ordered = [...(messages.data || [])].sort((a, b) => a.id - b.id);
  const peer = chats.data?.find(chat => String(chat.id) === active)?.peer;
  const filtered = (chats.data || []).filter(chat => (chat.peer?.displayName || chat.peer?.username || '').toLowerCase().includes(query.toLowerCase()));
  const time = value => value ? new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
  return <div className="chat-shell">
    <aside className={`chat-list ${active ? 'is-hidden' : ''}`}>
      <label className="chat-search"><Search size={19} /><input placeholder="Поиск" aria-label="Поиск по чатам" value={query} onChange={e => setQuery(e.target.value)} /></label>
      <div className="chat-list-title"><h1>Все чаты</h1><Link to="/search" aria-label="Новый диалог"><Plus size={21} /></Link></div>
      <div className="chat-items"><Status {...chats} empty={filtered.length === 0} />
        {filtered.map(chat => <button key={chat.id} className={`chat-row ${String(chat.id) === active ? 'active' : ''}`} onClick={() => setParams({ chat: String(chat.id) })}>
          <Avatar url={chat.peer?.avatar} name={chat.peer?.displayName || chat.peer?.username || '?'} />
          <div className="chat-row-copy"><strong>{chat.peer?.displayName || chat.peer?.username}</strong><p>{chat.lastMessage?.content || 'Начните общение'}</p></div>
          <div className="chat-meta"><time>{time(chat.lastMessage?.created_at)}</time>{chat.unread > 0 && <span className="chat-badge">{chat.unread}</span>}</div>
        </button>)}
      </div>
      <p className="chat-connection" role="status">{connection}</p>
    </aside>
    <section className={`conversation ${active ? '' : 'is-hidden'}`}>
      {active ? <>
        <header className="conversation-header">
          <button className="conversation-back" aria-label="Назад к чатам" onClick={() => setParams({})}><ArrowLeft size={23} /></button>
          <Avatar url={peer?.avatar} name={peer?.displayName || '?'} />
          <div><h2>{peer?.displayName || peer?.username || 'Диалог'}</h2><p>Личная переписка</p></div>
          {peer && <Link className="conversation-tools" to={`/profile/${peer.id}`} aria-label="Профиль собеседника"><MoreHorizontal size={23} /></Link>}
        </header>
        <div className="message-history"><Status {...messages} empty={messages.data?.length === 0} />
          {ordered.length > 0 && <div className="date-divider"><span>{new Date(ordered[0].created_at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}</span></div>}
          {ordered.map(message => <div key={message.id} className={`message-row ${message.sender_id === user.id ? 'mine' : ''}`}>
            {message.sender_id !== user.id && <Avatar url={peer?.avatar} name={peer?.displayName || '?'} />}
            <div className="message-bubble">
              {message.sender_id !== user.id && <strong>{peer?.displayName || peer?.username}</strong>}
              <p>{message.content}</p><time>{time(message.created_at)}</time>
            </div>
          </div>)}<div ref={bottom} />
        </div>
        <Status error={action.error} />
        <form className="message-compose" onSubmit={e => {
          e.preventDefault(); const form = e.currentTarget; const content = new FormData(form).get('content').trim();
          if (!content) return;
          action.run(async () => { await api.post(`/chats/${active}/messages`, { content }); form.reset(); await messages.reload(); await chats.reload(); });
        }}>
          <textarea name="content" aria-label="Сообщение" placeholder="Написать сообщение…" required maxLength={4000} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form.requestSubmit(); } }} />
          <button className="message-send" aria-label="Отправить сообщение" disabled={action.busy}><Send size={19} /></button>
        </form>
      </> : <div className="conversation-empty"><Brand /><p>Выберите чат и будьте на связи.</p><Link className="outline-action px-5" to="/search">Найти собеседника</Link></div>}
    </section>
  </div>;
}
