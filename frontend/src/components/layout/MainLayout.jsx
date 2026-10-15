import { useEffect } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { 
  Home, MessageSquare, PlaySquare, Music, Image as ImageIcon, 
  Newspaper, User, Play, Pause, SkipBack, SkipForward, Volume2 
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { usePlayerStore } from '../../store/playerStore';

const navItems = [
  { path: '/', icon: Home, label: 'Главная' },
  { path: '/messages', icon: MessageSquare, label: 'Сообщения' },
  { path: '/music', icon: Music, label: 'Музыка' },
  { path: '/video', icon: PlaySquare, label: 'Видео' },
  { path: '/images', icon: ImageIcon, label: 'Изображения' },
  { path: '/news', icon: Newspaper, label: 'Новости' },
];

// --- КОДОВЫЙ ЛОГОТИП (БЕЗ КАРТИНОК) ---
const LocoLogo = () => (
  <div className="flex items-center gap-3 select-none">
    <div className="relative w-11 h-10 flex items-center">
      {/* Полоски скорости слева */}
      <div className="absolute left-0 top-2 w-4 h-1.5 bg-gradient-to-r from-orange-500 to-rose-600 rounded-full"></div>
      <div className="absolute left-[-4px] top-[18px] w-6 h-1.5 bg-gradient-to-r from-orange-500 to-rose-600 rounded-full"></div>
      <div className="absolute left-1 bottom-2 w-3 h-1.5 bg-gradient-to-r from-orange-500 to-rose-600 rounded-full"></div>
      
      {/* Основная "голова" с градиентом */}
      <div className="absolute right-0 w-9 h-9 bg-gradient-to-br from-orange-500 via-orange-600 to-rose-600 rounded-full flex items-center justify-center shadow-[0_0_15px_rgba(249,115,22,0.5)] z-10">
         {/* Внутренняя тёмная маска */}
         <div className="w-6 h-6 bg-[#0a0a0a] rounded-full flex items-center justify-center gap-[3px]">
            {/* Глаза */}
            <div className="w-1.5 h-2.5 bg-white rounded-full rotate-12"></div>
            <div className="w-1.5 h-2.5 bg-white rounded-full rotate-12"></div>
         </div>
      </div>
    </div>
    {/* Текст LOCO */}
    <span className="text-2xl font-black italic tracking-tighter text-white mt-1">
      LOCO
    </span>
  </div>
);

export default function MainLayout() {
  const { user } = useAuthStore();
  const { currentTrack, isPlaying, togglePlay, setAudioElement, volume, setVolume } = usePlayerStore();

  useEffect(() => {
    const audio = document.getElementById('global-audio');
    if (audio) setAudioElement(audio);
  }, [setAudioElement]);

  return (
    <div className="flex h-screen overflow-hidden bg-[#0a0a0a]">
      <audio id="global-audio" className="hidden" onEnded={() => usePlayerStore.getState().togglePlay()} />

      {/* Sidebar (Desktop) */}
      <aside className="hidden md:flex flex-col w-64 border-r border-zinc-800/60 bg-[#0a0a0a] flex-shrink-0">
        
        {/* Вставляем наш кодовый логотип */}
        <div className="p-6">
          <LocoLogo />
        </div>
        
        <nav className="flex-1 px-4 space-y-2 mt-2">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-4 px-4 py-3 rounded-xl transition-all font-medium ${
                  isActive 
                    ? 'bg-gradient-to-r from-orange-500/10 to-rose-600/10 text-orange-500 border border-orange-500/20' 
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon size={22} className={isActive ? 'text-orange-500' : ''} />
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-zinc-800/60">
          <NavLink to="/profile" className="flex items-center gap-3 p-2 rounded-xl hover:bg-zinc-900 transition-colors">
            <img 
              src={user?.avatar || "https://i.pravatar.cc/150"} 
              alt="Avatar" 
              className="w-10 h-10 rounded-full object-cover border border-zinc-700" 
            />
            <div className="overflow-hidden">
              <p className="text-sm font-bold truncate text-white">{user?.displayName || 'Пользователь'}</p>
              <p className="text-xs text-zinc-500 truncate">@{user?.username || 'user'}</p>
            </div>
          </NavLink>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        <div className="flex-1 overflow-y-auto p-4 md:p-8 pb-32">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 w-full bg-[#0f0f0f]/90 backdrop-blur-md border-t border-zinc-800/60 flex justify-around py-3 z-50">
        {navItems.slice(0, 5).map((item) => (
          <NavLink 
            key={item.path} 
            to={item.path} 
            className={({ isActive }) => isActive ? 'text-orange-500' : 'text-zinc-500'}
          >
            <item.icon size={24} />
          </NavLink>
        ))}
        <NavLink to="/profile" className={({ isActive }) => isActive ? 'text-orange-500' : 'text-zinc-500'}>
           <User size={24} />
        </NavLink>
      </nav>

      {/* Global Music Player */}
      {currentTrack && (
        <div className="fixed bottom-[60px] md:bottom-0 left-0 md:left-64 right-0 bg-[#0f0f0f]/90 backdrop-blur-xl border-t border-zinc-800/60 p-3 md:p-4 flex items-center justify-between z-40 shadow-[0_-10px_40px_rgba(0,0,0,0.5)]">
          <div className="flex items-center gap-4 w-1/3">
            <img src={currentTrack.cover} alt="Cover" className="w-10 h-10 md:w-14 md:h-14 rounded-lg object-cover border border-zinc-800" />
            <div className="hidden sm:block overflow-hidden">
              <p className="text-sm font-bold text-white truncate">{currentTrack.title}</p>
              <p className="text-xs text-zinc-400 truncate">{currentTrack.artist}</p>
            </div>
          </div>
          
          <div className="flex flex-col items-center w-1/3">
            <div className="flex items-center gap-4 md:gap-6">
              <button className="text-zinc-400 hover:text-white transition hidden sm:block"><SkipBack size={20} /></button>
              <button onClick={togglePlay} className="w-10 h-10 md:w-12 md:h-12 bg-white text-black rounded-full flex items-center justify-center hover:scale-105 transition-transform shadow-[0_0_15px_rgba(255,255,255,0.2)]">
                {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-1" />}
              </button>
              <button className="text-zinc-400 hover:text-white transition hidden sm:block"><SkipForward size={20} /></button>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-3 w-1/3 justify-end">
            <Volume2 size={18} className="text-zinc-400" />
            <input 
              type="range" min="0" max="1" step="0.01" value={volume} 
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-24 accent-orange-500" 
            />
          </div>
        </div>
      )}
    </div>
  );
}