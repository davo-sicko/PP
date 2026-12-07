import { mockUser, mockPosts } from '../api/mockData';
import { Settings, Bell } from 'lucide-react';

export default function ProfilePage() {
  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-[#141414] border border-zinc-800/60 rounded-3xl overflow-hidden mb-6 shadow-xl">
        {/* Обложка */}
        <div className="h-48 bg-gradient-to-r from-orange-900/40 via-zinc-800 to-rose-900/40 relative">
           <div className="absolute inset-0 bg-gradient-to-t from-[#141414] to-transparent"></div>
        </div>
        
        {/* Информация профиля */}
        <div className="px-6 md:px-8 pb-8">
          <div className="relative -mt-16 md:-mt-20 mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
            {/* Аватар и Имя */}
            <div className="flex flex-col md:flex-row items-center md:items-end gap-4">
              <img 
                src={mockUser.avatar} 
                alt="Avatar" 
                className="w-32 h-32 md:w-40 md:h-40 rounded-full border-4 border-[#141414] bg-[#141414] object-cover shadow-lg" 
              />
              <div className="text-center md:text-left pb-2">
                <h1 className="text-2xl font-black text-white">{mockUser.displayName}</h1>
                <p className="text-zinc-500 font-medium">@{mockUser.username}</p>
                <span className="inline-block mt-2 bg-gradient-to-r from-orange-500/20 to-rose-600/20 text-orange-500 text-xs font-bold px-3 py-1 rounded-full border border-orange-500/30">
                  ⚡ LOCO Premium
                </span>
              </div>
            </div>

            {/* Кнопки */}
            <div className="flex justify-center md:justify-end gap-2 pb-2">
              <button className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl hover:bg-zinc-800 transition text-zinc-300">
                <Bell size={20}/>
              </button>
              <button className="px-6 py-2 bg-gradient-to-r from-orange-500 to-rose-600 rounded-xl font-bold text-white hover:opacity-90 transition shadow-[0_0_15px_rgba(249,115,22,0.2)]">
                Редактировать
              </button>
            </div>
          </div>

          {/* Био и Статистика */}
          <div>
            <p className="text-zinc-300 mb-4">{mockUser.bio}</p>
            <div className="flex justify-center md:justify-start gap-6 text-sm text-zinc-400">
              <span><strong className="text-white text-base">{mockUser.followers}</strong> подписчиков</span>
              <span><strong className="text-white text-base">{mockUser.following}</strong> подписок</span>
            </div>
          </div>
        </div>
      </div>

      <h2 className="text-xl font-bold mb-4 ml-2 text-white">Мои публикации</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
         {mockPosts.map(p => p.image && (
            <div key={p.id} className="relative group rounded-2xl overflow-hidden aspect-square border border-zinc-800/60 cursor-pointer">
              <img src={p.image} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="post" />
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center font-bold text-white backdrop-blur-sm">
                Смотреть
              </div>
            </div>
         ))}
      </div>
    </div>
  );
}