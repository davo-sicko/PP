import { UserRoundPlus } from 'lucide-react';
import api from '../api/axios';
import { trackModel } from '../api/models';
import TrackCover from './TrackCover';
import { Status } from './UI';
import { useAction, useResource } from '../hooks/useApi';

export default function LegacyTrackClaim() {
  const state = useResource('/tracks/unclaimed');
  const action = useAction();
  const claim = id => action.run(async () => {
    await api.post(`/tracks/${id}/claim`);
    window.dispatchEvent(new Event('api:changed'));
  });
  if (!state.loading && !state.data?.length) return null;
  return <section className="legacy-tracks panel">
    <div><h2>Старые треки</h2><p>У этих записей не сохранился аккаунт-владелец. Добавь нужные в свою музыку.</p></div>
    <Status {...state} />
    {state.data?.map(raw => { const track = trackModel(raw); return <div key={track.id} className="legacy-track-row"><TrackCover compact src={track.cover} title={track.title} /><div><strong>{track.title}</strong><span>{track.artist}</span></div><button className="legacy-claim-button" disabled={action.busy} onClick={() => claim(track.id)}><UserRoundPlus size={16} /> Забрать</button></div>; })}
    <Status error={action.error} />
  </section>;
}
