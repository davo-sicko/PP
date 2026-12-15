import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Status } from '../components/UI';
import { useResource } from '../hooks/useApi';

export default function SearchPage() {
  const [query, setQuery] = useState(''), [submitted, setSubmitted] = useState(''), [type, setType] = useState('');
  const state = useResource(submitted ? `/search?q=${encodeURIComponent(submitted)}&type=${type}&limit=100` : null);
  return <div className="max-w-3xl mx-auto space-y-4"><h1 className="text-3xl font-black">Поиск</h1><form className="flex gap-2" onSubmit={e => { e.preventDefault(); setSubmitted(query.trim()); }}><input aria-label="Поисковый запрос" className="input-field" required maxLength={100} value={query} onChange={e => setQuery(e.target.value)} /><button className="action">Найти</button></form><select className="input-field" aria-label="Тип контента" value={type} onChange={e => setType(e.target.value)}>{[['','Всё'],['people','Люди'],['posts','Публикации'],['videos','Видео'],['music','Музыка'],['images','Изображения']].map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select><Status {...state} empty={state.data?.length === 0} />{state.data?.map(item => <Link className="panel block" key={`${item.type}-${item.id}`} to={item.type === 'people' ? `/profile/${item.id}` : item.type === 'videos' ? `/video?id=${item.id}` : item.type === 'images' ? `/images?id=${item.id}` : item.type === 'music' ? '/music' : `/?post=${item.id}`}><p>{item.title}</p><small className="text-zinc-500">{item.type} {item.description}</small></Link>)}</div>;
}
