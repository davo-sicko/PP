import { useParams, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import api, { uploadFile } from '../api/axios';
import { useResource, useAction } from '../hooks/useApi';
import { Status, Avatar } from '../components/UI';
import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { postModel } from '../api/models';
import PostCard from '../components/PostCard';
import { createPortal } from 'react-dom';

export default function ProfilePage() {
  const [editing, setEditing] = useState(false);
  const me = useAuthStore(s => s.user);
  const { id } = useParams();
  const userId = id || me?.id;
  const own = String(userId) === String(me?.id);
  const profile = useResource(`/users/${userId}`);
  const posts = useResource(`/posts?authorId=${userId}&limit=100`);
  const action = useAction();
  const navigate = useNavigate();
  const user = profile.data;
  return <div className="profile-page">
    <Status {...profile} /><Status error={action.error} />
    {user && <section className="profile-hero">
      <div className="profile-cover" />
      <div className="profile-body">
      <div className="profile-identity"><Avatar url={user.avatar} name={user.displayName} />
        {own && <button className="outline-action" onClick={() => setEditing(!editing)}><Pencil size={16} />{editing ? 'Закрыть' : 'Редактировать'}</button>}
      </div>
      <h1>{user.displayName}</h1><p className="profile-handle">@{user.username}</p>
      <div className="profile-stats"><div><strong>{posts.data?.length ?? '—'}</strong><span>публикаций</span></div><div><strong>{user.followers}</strong><span>подписчиков</span></div><div><strong>{user.following}</strong><span>подписок</span></div></div>
      {user.bio && <p className="profile-bio">{user.bio}</p>}
      {own && editing && createPortal(<div className="profile-dialog-overlay" onClick={() => setEditing(false)}><section role="dialog" aria-modal="true" aria-label="Редактирование профиля" className="profile-dialog" onClick={e => e.stopPropagation()}>
      <div className="profile-dialog-title"><h2>Редактирование профиля</h2><button aria-label="Закрыть" onClick={() => setEditing(false)}>×</button></div>
      <form key={user.id} className="space-y-3" onSubmit={e => {
        e.preventDefault(); const values = new FormData(e.currentTarget);
        action.run(async () => {
          const file = values.get('avatar');
          await api.patch('/users/me', { displayName: values.get('displayName'), bio: values.get('bio'), avatar: file?.size ? await uploadFile(file) : user.avatar || '' });
          const { data } = await api.get('/users/me');
          useAuthStore.getState().setAuth({ user: data, accessToken: useAuthStore.getState().accessToken });
          await profile.reload();
          setEditing(false);
        });
      }}>
        <label>Имя<input name="displayName" className="input-field" defaultValue={user.displayName} required maxLength={100} /></label>
        <label>О себе<textarea name="bio" className="input-field" defaultValue={user.bio} maxLength={2000} /></label>
        <label>Аватар<input name="avatar" type="file" accept="image/jpeg,image/png,image/webp,image/gif" /></label>
        <button className="action" disabled={action.busy}>Сохранить профиль</button>
      </form><Status error={action.error} /></section></div>, document.body)}
      {!own && <div className="flex gap-3">
        <button className="action" disabled={action.busy} onClick={() => action.run(async () => { await api.request({ method: user.isFollowing ? 'DELETE' : 'POST', url: `/users/${userId}/follow` }); await profile.reload(); })}>{user.isFollowing ? 'Отписаться' : 'Подписаться'}</button>
        <button className="action" disabled={action.busy} onClick={() => action.run(async () => { const { data } = await api.post('/chats', { userId: Number(userId) }); navigate(`/messages?chat=${data.id}`); })}>Написать</button>
      </div>}
      </div>
    </section>}
    <div className="profile-tabs"><span>Публикации</span></div><Status {...posts} empty={posts.data?.length === 0} />
    <div className="feed-stream">{posts.data?.map(post => <PostCard key={post.id} post={postModel(post)} onDeleted={posts.reload} onChanged={posts.reload} />)}</div>
  </div>;
}
