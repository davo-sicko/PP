import { videoModel } from '../api/models';
import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useResource } from '../hooks/useApi';
import { Status } from '../components/UI';
import MediaPublisher from '../components/MediaPublisher';
import VideoDetails from '../components/VideoDetails';
import { useSearchParams } from 'react-router-dom';

export default function VideoPage() {
  const [params, setParams] = useSearchParams();
  const selected = params.get('id');
  const setSelected = id => setParams(id ? { id: String(id) } : {});
  const state = useResource('/videos?limit=50');
  const [authors, setAuthors] = useState({});
  useEffect(() => {
    let active = true;
    const ids = [...new Set((state.data || []).filter(v => !v.displayName && !v.username && v.author_id).map(v => v.author_id))];
    Promise.all(ids.map(async id => {
      try { const { data } = await api.get(`/users/${id}`); return [id, data]; }
      catch { return [id, null]; }
    })).then(entries => { if (active) setAuthors(Object.fromEntries(entries)); });
    return () => { active = false; };
  }, [state.data]);
  const videos = (state.data || []).map(video => {
    const author = authors[video.author_id];
    return videoModel({ ...video, displayName: video.displayName || author?.displayName, username: video.username || author?.username });
  });
  if (selected) return <VideoDetails id={selected} onClose={() => setSelected(null)} onSelect={setSelected} />;
  return <div className="max-w-7xl mx-auto pb-10"><div className="flex justify-between items-center mb-8"><h1 className="text-3xl font-black">Видео</h1><MediaPublisher kind="videos" onCreated={state.reload} /></div><Status {...state} empty={videos.length === 0} /><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">{videos.map(video => <button key={video.id} onClick={() => setSelected(video.id)} className="text-left group"><img src={video.thumbnail} alt={video.title} className="w-full aspect-video object-cover rounded-2xl border border-zinc-800 group-hover:opacity-80" /><h2 className="font-bold mt-3 line-clamp-2">{video.title}</h2><p className="text-sm text-zinc-500">{video.author} · {video.views ?? 0} просмотров</p></button>)}</div></div>;
}
