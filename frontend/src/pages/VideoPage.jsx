import { useState } from 'react';
import { mockVideos } from '../api/mockData';
import { Play, ArrowLeft, ThumbsUp, Share2, Upload, X } from 'lucide-react';

export default function VideoPage() {
  const [activeVideo, setActiveVideo] = useState(null);
  const [showUpload, setShowUpload] = useState(false);

  if (activeVideo) {
    return (
      <div className="max-w-5xl mx-auto">
        <button onClick={() => setActiveVideo(null)} className="flex items-center gap-2 text-zinc-400 hover:text-white mb-6">
          <ArrowLeft size={20} /> Назад к каталогу
        </button>
        <div className="aspect-video bg-black rounded-2xl overflow-hidden mb-6 border border-zinc-800">
           <video src={activeVideo.url} controls className="w-full h-full" poster={activeVideo.thumbnail} />
        </div>
        <h1 className="text-2xl font-bold mb-4">{activeVideo.title}</h1>
        <div className="flex justify-between items-center mb-6">
           <div className="flex items-center gap-3">
             <div className="w-10 h-10 bg-zinc-800 rounded-full flex items-center justify-center font-bold">{activeVideo.author[0]}</div>
             <div>
               <p className="font-bold">{activeVideo.author}</p>
               <p className="text-xs text-zinc-500">1.2M подписчиков</p>
             </div>
             <button className="ml-4 bg-white text-black px-4 py-2 rounded-full font-bold text-sm">Подписаться</button>
           </div>
           <div className="flex gap-2">
             <button className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 px-4 py-2 rounded-full hover:bg-zinc-800">
               <ThumbsUp size={18} /> 12K
             </button>
             <button className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 px-4 py-2 rounded-full hover:bg-zinc-800">
               <Share2 size={18} />
             </button>
           </div>
        </div>
        <p className="bg-zinc-900/50 p-4 rounded-xl text-zinc-300 text-sm">{activeVideo.description}</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto pb-10">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-black text-white">Видео</h1>
        <button onClick={() => setShowUpload(true)} className="flex items-center gap-2 bg-gradient-to-r from-orange-500 to-rose-600 px-5 py-2.5 rounded-xl font-bold text-white hover:opacity-90 transition shadow-lg">
          <Upload size={18} /> Загрузить
        </button>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-10">
        {mockVideos.map(video => (
          <div key={video.id} onClick={() => setActiveVideo(video)} className="group cursor-pointer">
            <div className="relative rounded-2xl overflow-hidden mb-4 aspect-video border border-zinc-800/50">
              <img src={video.thumbnail} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt={video.title} />
              <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                 <div className="w-14 h-14 bg-orange-500/90 backdrop-blur-sm rounded-full flex items-center justify-center text-white shadow-[0_0_20px_rgba(249,115,22,0.4)]">
                   <Play fill="currentColor" size={24} className="ml-1" />
                 </div>
              </div>
              <span className="absolute bottom-3 right-3 bg-black/80 backdrop-blur-md text-white text-xs font-bold px-2 py-1 rounded-md">{video.duration}</span>
            </div>
            <div className="flex gap-4">
              <div className="w-10 h-10 bg-gradient-to-br from-zinc-700 to-zinc-900 rounded-full flex-shrink-0 flex items-center justify-center text-white font-bold border border-zinc-700">{video.author[0]}</div>
              <div>
                <h3 className="font-bold text-white leading-tight line-clamp-2 group-hover:text-orange-500 transition-colors">{video.title}</h3>
                <p className="text-zinc-400 text-sm mt-1">{video.author}</p>
                <p className="text-zinc-500 text-xs mt-0.5">{video.views} просмотров • {video.date}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Модалка загрузки */}
      {showUpload && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#141414] border border-zinc-800 rounded-3xl w-full max-w-lg p-6 relative">
            <button onClick={() => setShowUpload(false)} className="absolute top-4 right-4 text-zinc-400 hover:text-white"><X size={24} /></button>
            <h2 className="text-xl font-bold mb-6">Загрузка видео</h2>
            <div className="space-y-4">
              <div className="border-2 border-dashed border-zinc-700 rounded-xl p-8 text-center hover:border-orange-500 transition cursor-pointer">
                <Upload className="mx-auto text-zinc-500 mb-2" size={32} />
                <p className="text-sm text-zinc-400">Перетащите файл сюда или нажмите</p>
              </div>
              <input type="text" placeholder="Название видео" className="w-full bg-[#0a0a0a] border border-zinc-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-orange-500" />
              <textarea placeholder="Описание" rows={3} className="w-full bg-[#0a0a0a] border border-zinc-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-orange-500 resize-none" />
              <button className="w-full bg-gradient-to-r from-orange-500 to-rose-600 py-3 rounded-xl font-bold text-white hover:opacity-90">Опубликовать</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}