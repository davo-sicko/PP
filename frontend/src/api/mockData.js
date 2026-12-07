// Используем placehold.co для надежной загрузки картинок

export const mockUser = {
  id: 1, displayName: 'Demyan', username: 'demyan_lox', 
  avatar: 'https://i.pravatar.cc/150?img=11',
  bio: 'Люблю игры, аниме и технологии. Здесь делюсь интересным, общаюсь и создаю контент. ⚡',
  followers: '12.4K', following: '256'
};

export const mockPosts = [
  { 
    id: 1, 
    author: { name: 'Игровые новости', username: 'gamenews', avatar: 'https://i.pravatar.cc/150?img=33' }, 
    date: '2 ч. назад', 
    content: 'Elden Ring — новый трейлер и дата выхода DLC. Релиз — 21 июня 2024 года. 🔥', 
    image: 'https://placehold.co/800x600/1a1a1a/FFF?text=Elden+Ring+Trailer', 
    likes: 1203, 
    comments: 243 
  },
  { 
    id: 2, 
    author: { name: 'Demyan', username: 'demyan_lox', avatar: 'https://i.pravatar.cc/150?img=11' }, 
    date: '5 ч. назад', 
    content: 'Сегодня шикарный день для игры и хорошего настроения! 🚀', 
    image: 'https://placehold.co/800x600/1a1a1a/FFF?text=Gaming+Setup', 
    likes: 856, 
    comments: 112 
  },
];

export const mockChats = [
  { id: 1, name: 'LOCO Комьюнити', lastMessage: 'Алексей: Кто играет в сегодня?', time: '09:42', unread: 12, avatar: 'https://i.pravatar.cc/150?img=1', online: true },
  { id: 2, name: 'Аниме | Обсуждения', lastMessage: 'Новый тред: Какой жанр лучше?', time: '09:31', unread: 48, avatar: 'https://i.pravatar.cc/150?img=2', online: true },
  { id: 3, name: 'Друзья', lastMessage: 'Макс: Го в доту?', time: '09:17', unread: 3, avatar: 'https://i.pravatar.cc/150?img=3', online: false },
];

export const mockMessages = [
  { id: 1, senderId: 2, text: 'Кто уже пробовал новый режим в игре?', time: '09:12' },
  { id: 2, senderId: 1, text: 'Я уже час играю, это кайф!', time: '09:14' },
  { id: 3, senderId: 2, text: 'Есть кто из Питера? Давайте соберемся на выходных 😄', time: '09:20' },
];

export const mockTracks = [
  { 
    id: 1, 
    title: 'Neon Blade', 
    artist: 'Synthwave Artist', 
    cover: 'https://placehold.co/400x400/141414/FF4D00?text=Neon+Blade', 
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' 
  },
  { 
    id: 2, 
    title: 'Cyberpunk City', 
    artist: 'Night Runner', 
    cover: 'https://placehold.co/400x400/141414/FF4D00?text=Cyberpunk+City', 
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' 
  },
  { 
    id: 3, 
    title: 'Midnight Drive', 
    artist: 'Retro Wave', 
    cover: 'https://placehold.co/400x400/141414/FF4D00?text=Midnight+Drive', 
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' 
  },
];

export const mockVideos = [
  { 
    id: 1, 
    title: 'Elden Ring — новый трейлер и дата выхода DLC', 
    author: 'Игровые новости', 
    views: '148.6K', 
    date: '2 дня назад', 
    duration: '12:34', 
    thumbnail: 'https://placehold.co/800x450/1a1a1a/FFF?text=Elden+Ring', 
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4', 
    description: 'FromSoftware представила новый трейлер дополнения Shadow of the Erdtree.' 
  },
  { 
    id: 2, 
    title: 'Cyberpunk 2077 — обзор всех обновлений 2.0', 
    author: 'Demyan', 
    views: '56.2K', 
    date: '5 дней назад', 
    duration: '24:10', 
    thumbnail: 'https://placehold.co/800x450/1a1a1a/FFF?text=Cyberpunk+2077', 
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4', 
    description: 'Разбираем все изменения патча 2.0.' 
  },
];

export const mockImages = [
  { id: 1, title: 'Neon City', author: 'Demyan', image: 'https://placehold.co/500x700/1a1a1a/FF4D00?text=Neon+City' },
  { id: 2, title: 'Mountain Lake', author: 'Anna', image: 'https://placehold.co/500x600/1a1a1a/FF4D00?text=Mountain+Lake' },
  { id: 3, title: 'Street Photography', author: 'Mike', image: 'https://placehold.co/500x800/1a1a1a/FF4D00?text=Street+Photo' },
  { id: 4, title: 'Minimal Interior', author: 'Kate', image: 'https://placehold.co/500x650/1a1a1a/FF4D00?text=Interior' },
  { id: 5, title: 'Tokyo Streets', author: 'Yuki', image: 'https://placehold.co/500x750/1a1a1a/FF4D00?text=Tokyo' },
];

export const mockNews = [
  { 
    id: 1, 
    title: 'Apple представила новые чипы M4 — прорыв в производительности', 
    desc: 'Новая линейка чипов обещает до 40% прироста производительности и улучшенную энергоэффективность.', 
    category: 'Технологии', 
    date: '5 часов назад', 
    image: 'https://placehold.co/800x500/1a1a1a/FFF?text=Apple+M4' 
  },
  { 
    id: 2, 
    title: 'SpaceX успешно запустила Starship в шестой раз', 
    desc: 'Миссия прошла успешно: ракета достигла орбиты, а ступень вернулась на Землю.', 
    category: 'Наука', 
    date: '1 день назад', 
    image: 'https://placehold.co/800x500/1a1a1a/FFF?text=SpaceX' 
  },
];