import { useState } from 'react';
import { newsModel } from '../api/models';
import { useResource } from '../hooks/useApi';
import { Status } from '../components/UI';

export default function NewsPage() {
  const [category, setCategory] = useState('');
  const categories = useResource('/news/categories');
  const state = useResource(`/news?limit=100&category=${encodeURIComponent(category)}`);
  const news = (state.data || []).map(newsModel);
  return <div className="max-w-4xl mx-auto space-y-6 pb-10">
    <h1 className="text-3xl font-black">Новости</h1>
    <select aria-label="Категория новостей" className="input-field" value={category} onChange={e => setCategory(e.target.value)}>
      <option value="">Все категории</option>{categories.data?.map(item => <option key={item.category}>{item.category}</option>)}
    </select><Status {...categories} /><Status {...state} empty={news.length === 0} />
    {news.map(item => <article key={item.id} className="panel md:flex gap-6">
      {item.image_url && <img src={item.image} alt="" loading="lazy" className="md:w-2/5 h-56 object-cover rounded-xl" />}
      <div><p className="text-orange-500 text-sm">{item.category} · {item.date}</p>
        <h2 className="text-2xl font-bold mt-2">{item.title}</h2><p className="text-zinc-400 mt-3">{item.desc}</p>
      </div>
    </article>)}
  </div>;
}
