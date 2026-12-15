import { useSearchParams, useNavigate } from 'react-router-dom';
import { postModel } from '../api/models';
import { useResource } from '../hooks/useApi';
import { Status } from '../components/UI';
import PostComposer from '../components/PostComposer';
import PostCard from '../components/PostCard';
import { Sparkles } from 'lucide-react';

export default function HomePage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const id = params.get('post');
  const state = useResource(id ? `/posts/${id}` : '/posts?limit=100');
  const posts = (id ? (state.data ? [state.data] : []) : state.data || []).map(postModel);
  return <div className="feed-stream">
    <header className="feed-heading"><div><span><Sparkles size={14} /> Твоя лента</span><h1>{id ? 'Публикация' : 'Главная'}</h1><p>{id ? 'Обсуждение публикации' : 'Всё интересное от людей рядом с тобой'}</p></div></header>
    <PostComposer onCreated={state.reload} />
    <Status {...state} empty={posts.length === 0} />
    {posts.map(post => <PostCard key={post.id} post={post} onChanged={state.reload} onDeleted={async () => { if (id) navigate('/'); else await state.reload(); }} />)}
  </div>;
}
