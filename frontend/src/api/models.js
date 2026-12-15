import { mediaURL } from './axios';
import { date } from '../utils/time';

export const fallbackImage = '/logo.png';
export const imageURL = value => value ? mediaURL(value) : fallbackImage;
export const postModel = p => ({ ...p, author: { name: p.displayName || p.username, username: p.username, avatar: imageURL(p.avatar) }, image: p.image_url ? mediaURL(p.image_url) : null, video: p.video_url ? mediaURL(p.video_url) : null, date: date(p.created_at) });
export const trackModel = t => ({ ...t, url: mediaURL(t.audio_url), cover: t.cover_url ? mediaURL(t.cover_url) : null, duration: t.duration_seconds });
export const videoModel = v => ({ ...v, thumbnail: imageURL(v.thumbnail_url), author: v.displayName || v.username || 'Автор недоступен', views: v.views_count, date: date(v.created_at) });
export const imageModel = i => ({ ...i, image: imageURL(i.image_url), author: i.displayName || i.username || `Автор #${i.author_id}` });
export const newsModel = n => ({ ...n, image: imageURL(n.image_url), desc: n.description, date: date(n.published_at) });
