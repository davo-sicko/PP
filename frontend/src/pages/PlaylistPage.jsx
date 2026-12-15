import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ListMusic, Play, Pause, Trash2 } from 'lucide-react';
import { useResource, useAction } from '../hooks/useApi';
import { Status } from '../components/UI';
import TrackCover from '../components/TrackCover';
import { trackModel } from '../api/models';
import { usePlayerStore } from '../store/playerStore';
import api from '../api/axios';

export default function PlaylistPage() {
  const { id } = useParams();
  const playlists = useResource('/playlists?limit=100');
  const items = useResource(`/playlists/${id}/items?limit=100`);
  const action = useAction();
  const player = usePlayerStore();
  const playlist = playlists.data?.find(item => String(item.id) === String(id));
  const tracks = (items.data || []).map(trackModel);
  const playPlaylist = () => { if (tracks.length) player.playTrack(tracks[0], tracks); };

  return <main className="playlist-page">
    <Link to="/music" className="playlist-back"><ArrowLeft size={17} /> Назад к музыке</Link>
    <Status {...playlists} />
    <section className="playlist-hero">
      <div className="playlist-hero-cover">{tracks[0]?.cover ? <TrackCover src={tracks[0].cover} title={playlist?.name} /> : <ListMusic size={72} />}</div>
      <div className="playlist-hero-info"><span className="playlist-overline">МОЯ МУЗЫКА · ПЛЕЙЛИСТ</span><h1>{playlist?.name || 'Плейлист'}</h1><p>{tracks.length} {tracks.length === 1 ? 'трек' : 'треков'}</p><button className="playlist-play-all" onClick={playPlaylist} disabled={!tracks.length}><Play size={18} fill="currentColor" /> Слушать</button></div>
    </section>
    <section className="playlist-page-tracks"><div className="playlist-page-heading"><h2>Треки</h2><span>{tracks.length}</span></div><Status {...items} empty={tracks.length === 0} />
      {tracks.map((track, index) => <div className="playlist-page-track" key={track.id}>
        <button className="playlist-track-play" aria-label={`Слушать ${track.title}`} onClick={() => player.currentTrack?.id === track.id ? player.togglePlay() : player.playTrack(track, tracks)}>{player.currentTrack?.id === track.id && player.isPlaying ? <Pause size={17} /> : <Play size={17} />}</button>
        <TrackCover src={track.cover} title={track.title} compact />
        <div className="playlist-page-track-meta"><strong>{track.title}</strong><span>{track.artist}</span></div>
        <span className="playlist-track-index">{String(index + 1).padStart(2, '0')}</span>
        <button className="playlist-icon-button danger" aria-label={`Убрать ${track.title} из плейлиста`} title="Убрать из плейлиста" disabled={action.busy} onClick={() => action.run(async () => { await api.delete(`/playlists/${id}/items/${track.id}`); await items.reload(); window.dispatchEvent(new Event('api:changed')); })}><Trash2 size={17} /></button>
      </div>)}
      <Status error={action.error} />
    </section>
  </main>;
}
