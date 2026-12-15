import { useState } from 'react';
import Modal from './Modal';
import api, { uploadFile } from '../api/axios';
import { FileField, Status } from './UI';
import { useAction } from '../hooks/useApi';

export default function MediaPublisher({ kind, onCreated }) {
  const [file, setFile] = useState(null);
  const [cover, setCover] = useState(null);
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState(0);
  const action = useAction();
  const video = kind === 'videos';
  return <section className="mb-6">
    <button className="action" onClick={() => setOpen(!open)}>{video ? 'Загрузить видео' : 'Загрузить изображение'}</button>
    {open && <Modal title={video ? 'Загрузка видео' : 'Загрузка изображения'} onClose={() => { if (!action.busy) setOpen(false); }}><form className="dialog-form" onSubmit={e => {
      e.preventDefault(); const values = new FormData(e.currentTarget);
      action.run(async () => {
        setProgress(0);
        const url = await uploadFile(file, setProgress);
        const payload = video
          ? { title: values.get('title'), description: values.get('description'), videoUrl: url, thumbnailUrl: cover ? await uploadFile(cover) : '' }
          : { title: values.get('title'), imageUrl: url };
        await api.post(`/${kind}`, payload);
        setOpen(false); setFile(null); setCover(null); await onCreated();
      });
    }}>
      <input className="input-field" aria-label="Название публикации" name="title" placeholder="Название" required maxLength={255} />
      {video && <textarea className="input-field" aria-label="Описание видео" name="description" placeholder="Описание" maxLength={10000} />}
      <FileField label={video ? 'Видеофайл' : 'Изображение'} required accept={video ? 'video/mp4,video/webm' : 'image/jpeg,image/png,image/webp,image/gif'} onChange={setFile} />
      {video && <FileField label="Обложка" accept="image/*" onChange={setCover} />}
      <p className="text-sm text-zinc-400">Максимальный размер файла — 99 МБ.</p>
      {action.busy && <label>Загрузка: {progress}%<progress className="w-full" value={progress} max="100" /></label>}
      <button className="action" disabled={action.busy || !file}>Опубликовать</button><Status error={action.error} />
    </form></Modal>}
  </section>;
}
