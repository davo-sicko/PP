import { Play, Pause } from 'lucide-react';
import TrackCover from '../components/TrackCover';
import { trackModel } from '../api/models';
import { useResource } from '../hooks/useApi';
import { Status } from '../components/UI';
import { usePlayerStore } from '../store/playerStore';
import CollectionManager, { SaveToCollection } from '../components/CollectionManager';
import { useState } from 'react';
import Modal from '../components/Modal';
import api, { uploadFile } from '../api/axios';
import { useAction } from '../hooks/useApi';
import LegacyTrackClaim from '../components/LegacyTrackClaim';

export default function MusicPage() {
  const state = useResource('/tracks?limit=100');
  const action = useAction();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const tracks = (state.data || []).map(trackModel);
  const { playTrack, currentTrack, isPlaying, togglePlay, error, queue } = usePlayerStore();
  return <div className="max-w-6xl mx-auto space-y-6 pb-10">
    <h1 className="text-3xl font-black">Музыка</h1>
    <button className="action" onClick={() => setUploading(!uploading)}>{uploading ? 'Закрыть' : 'Загрузить трек'}</button>
    {uploading && <Modal title="Загрузка трека" onClose={() => { if (!action.busy) setUploading(false); }}><form className="dialog-form" onSubmit={e => {
      e.preventDefault(); const values = new FormData(e.currentTarget);
      action.run(async () => {
        setProgress(0);
        const audioUrl = await uploadFile(values.get('audio'), setProgress);
        const cover = values.get('cover');
        const coverUrl = cover?.size ? await uploadFile(cover) : '';
        await api.post('/tracks', { title: values.get('title'), artist: values.get('artist'), audioUrl, coverUrl, durationSeconds: 0 });
        setUploading(false); await state.reload();
      });
    }}>
      <label>Название<input className="input-field" name="title" required maxLength={200} /></label>
      <label>Исполнитель<input className="input-field" name="artist" required maxLength={200} /></label>
      <label>Аудиофайл<input className="input-field" name="audio" type="file" accept="audio/mpeg,audio/wav,audio/ogg" required /></label>
      <label>Обложка<input className="input-field" name="cover" type="file" accept="image/jpeg,image/png,image/webp,image/gif" /></label>
      {action.busy && <progress max="100" value={progress} />}
      <button className="action" disabled={action.busy}>Опубликовать трек</button><Status error={action.error} />
    </form></Modal>}
    <CollectionManager type="playlists" label="Мои плейлисты" renderItem={item => <button onClick={() => playTrack(trackModel(item))}>{item.title}</button>} />
    <LegacyTrackClaim />
    <Status {...state} empty={tracks.length === 0} /><Status error={error} />
    <details className="panel"><summary>Очередь воспроизведения ({queue.length})</summary>{queue.map(track => <button className="block" key={track.id} onClick={() => playTrack(track)}>{track.title}</button>)}</details>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {tracks.map(track => <article key={track.id} className="panel">
        <TrackCover src={track.cover} title={track.title} />
        <h2 className="font-bold truncate">{track.title}</h2><p>{track.artist}</p>
        <button aria-label={`Воспроизведение: ${track.title}`} className="action" onClick={() => currentTrack?.id === track.id ? togglePlay() : playTrack(track, tracks)}>{currentTrack?.id === track.id && isPlaying ? <Pause /> : <Play />}</button>
        <SaveToCollection type="playlists" itemId={track.id} />
      </article>)}
    </div>
  </div>;
}
