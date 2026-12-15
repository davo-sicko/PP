import { useState, useRef, useEffect } from 'react';
import { ImagePlus, Link as LinkIcon, Send } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import api, { uploadFile } from '../api/axios';
import { Status, Avatar } from './UI';
import { useAction } from '../hooks/useApi';
import { useAuthStore } from '../store/authStore';
import Modal from './Modal';

export default function PostComposer({ onCreated }) {
  const [content, setContent] = useState('');
  const [file, setFile] = useState(null);
  const [linkUrl, setLinkUrl] = useState('');
  const [showLink, setShowLink] = useState(false);
  const input = useRef(null);
  const [params] = useSearchParams();
  const compose = params.has('compose');
  const [open, setOpen] = useState(false);
  const action = useAction();
  const user = useAuthStore(s => s.user);
  useEffect(() => { if (compose) setOpen(true); }, [compose]);
  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  return <><button className="feed-composer composer-trigger" onClick={() => setOpen(true)}><Avatar url={user?.avatar} name={user?.displayName || '?'} /><span>Чем хочешь поделиться?</span></button>
  {open && <Modal title="Новая публикация" onClose={() => { if (!action.busy) setOpen(false); }}><form className="dialog-form" onSubmit={e => {
    e.preventDefault(); const form = e.currentTarget;
    action.run(async () => {
      const url = file ? await uploadFile(file) : '';
      await api.post('/posts', { content, linkUrl, imageUrl: file?.type.startsWith('image/') ? url : '', videoUrl: file?.type.startsWith('video/') ? url : '' });
      setContent(''); setLinkUrl(''); setFile(null); setShowLink(false); form.reset(); setOpen(false); await onCreated();
    });
  }}>
    <div className="composer-main"><Avatar url={user?.avatar} name={user?.displayName || '?'} /><textarea ref={input} aria-label="Текст публикации" value={content} onChange={e => setContent(e.target.value)} maxLength={10000} placeholder="Чем хочешь поделиться?" /></div>
    {showLink && <input aria-label="Ссылка публикации" className="input-field composer-link" type="url" placeholder="Вставь ссылку…" value={linkUrl} onChange={e => setLinkUrl(e.target.value)} />}
    <div className="composer-tools">
      <label title="Добавить фото или видео"><ImagePlus size={21} /><input className="sr-only" aria-label="Медиа публикации" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm" onChange={e => setFile(e.target.files[0] || null)} /></label>
      <button type="button" aria-label="Добавить ссылку" aria-expanded={showLink} onClick={() => setShowLink(!showLink)}><LinkIcon size={20} /></button>
      <button className="action" disabled={action.busy || (!content.trim() && !file && !linkUrl)}><Send size={14} className="mr-2" />{action.busy ? 'Публикация…' : 'Опубликовать'}</button>
    </div>
    {file && <small>{file.name} <button type="button" onClick={() => setFile(null)}>Убрать</button></small>}<Status error={action.error} />
  </form></Modal>}</>;
}
