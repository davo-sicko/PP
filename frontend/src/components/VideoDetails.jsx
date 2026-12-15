import VideoPlayer from './VideoPlayer';
import { Link } from 'react-router-dom';
import { useRef, useEffect } from 'react';
import api, { mediaURL } from '../api/axios';
import { imageURL } from '../api/models';
import { Comments, Status } from './UI';
import { useAction, useResource } from '../hooks/useApi';
import { useAuthStore } from '../store/authStore';

export default function VideoDetails({ id, onSelect, onClose }) {
  const state = useResource(`/videos/${id}`), recommendations = useResource(`/videos/${id}/recommendations`), action = useAction();
  const video = state.data;
  const me = useAuthStore(s => s.user);
  const viewed = useRef(false);
  const deletion = video && video.author_id === me?.id ? <button className="action" onClick={() => { if (window.confirm('Удалить видео?')) action.run(async () => { await api.delete(`/videos/${id}`); onClose(); }); }}>Удалить видео</button> : null;
  useEffect(() => { viewed.current = false; }, [id]);
  // Keep owner actions above the video details.
  return <section className="panel mb-8">{deletion}<button className="action" onClick={onClose}>Назад к каталогу</button><Status {...state} /><Status error={action.error} />{video && <><VideoPlayer key={id} src={mediaURL(video.video_url)} poster={imageURL(video.thumbnail_url)} className="w-full max-h-[65vh] rounded-xl" onPlay={() => { if (!viewed.current) { viewed.current = true; action.run(async () => { await api.post(`/videos/${id}/view`); await state.reload(); }); } }} /><h2 className="text-2xl font-bold">{video.title}</h2><p>{video.description}</p><Link className="text-orange-400" to={`/profile/${video.author_id}`}>{video.displayName || video.username}</Link><p>{video.views_count} просмотров · {video.likes} лайков</p><div className="flex gap-2"><button className="action" disabled={action.busy} onClick={() => action.run(async () => { await api.post(`/videos/${id}/like`); await state.reload(); })}>Нравится</button><button className="action" disabled={action.busy} onClick={() => action.run(async () => { await api.delete(`/videos/${id}/like`); await state.reload(); })}>Убрать лайк</button></div><Comments resource="videos" id={id} /><h3>Рекомендуем</h3><Status {...recommendations} />{recommendations.data?.map(v => <button key={v.id} className="action mr-2" onClick={() => onSelect(v.id)}>{v.title}</button>)}</>}</section>;
}
