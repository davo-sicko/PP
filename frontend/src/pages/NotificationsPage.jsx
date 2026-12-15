import { Link } from 'react-router-dom';
import api from '../api/axios';
import { Status } from '../components/UI';
import { date } from '../utils/time';
import { useAction, useResource } from '../hooks/useApi';
export default function NotificationsPage() {
  const state = useResource('/notifications?limit=100'), action = useAction();
  return <div className="max-w-3xl mx-auto space-y-4"><h1 className="text-3xl font-black">Уведомления</h1><Status {...state} empty={state.data?.length === 0} /><Status error={action.error} />{state.data?.map(n => <div className="panel" key={n.id}><p>{n.type === 'follow' ? 'Новый подписчик' : n.type.includes('comment') ? 'Новый комментарий' : 'Новый лайк'}{n.actor_id && <> — <Link to={`/profile/${n.actor_id}`}>пользователь #{n.actor_id}</Link></>}</p><small>{date(n.created_at)}</small>{!n.is_read && <button className="action" disabled={action.busy} onClick={() => action.run(async () => { await api.patch(`/notifications/${n.id}/read`); await state.reload(); })}>Прочитано</button>}</div>)}</div>;
}
