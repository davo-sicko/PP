import { useState } from 'react';
import { mockImages } from '../api/mockData';
import { Plus, X, Heart } from 'lucide-react';

const mockBoards = [
  { id: 1, name: 'Архитектура', count: 24 },
  { id: 2, name: 'Дизайн', count: 18 },
];

export default function ImagesPage() {
  const [selectedImage, setSelectedImage] = useState(null);
  const [showBoardModal, setShowBoardModal] = useState(false);
  const [newBoardName, setNewBoardName] = useState('');
  const [boards, setBoards] = useState(mockBoards);

  const createBoard = () => {
    if (!newBoardName.trim()) return;
    setBoards([...boards, { id: Date.now(), name: newBoardName, count: 0 }]);
    setNewBoardName('');
    setShowBoardModal(false);
  };

  return (
    <div className="max-w-7xl mx-auto pb-10">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-black text-white">Изображения</h1>
        <button onClick={() => setShowBoardModal(true)} className="flex items-center gap-2 bg-[#141414] border border-zinc-800 hover:bg-zinc-800 text-white px-4 py-2 rounded-xl font-bold transition-colors">
          <Plus size={18} /> Новая доска
        </button>
      </div>

      {/* Список досок */}
      <div className="flex gap-4 mb-8 overflow-x-auto pb-2">
        {boards.map(b => (
          <div key={b.id} className="bg-[#141414] border border-zinc-800 px-4 py-3 rounded-xl min-w-[150px] cursor-pointer hover:border-orange-500 transition">
            <p className="font-bold text-white text-sm">{b.name}</p>
            <p className="text-xs text-zinc-500">{b.count} пинов</p>
          </div>
        ))}
      </div>

      <div className="columns-1 sm:columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4">
        {mockImages.map(img => (
          <div key={img.id} onClick={() => setSelectedImage(img)} className="break-inside-avoid relative group rounded-2xl overflow-hidden cursor-pointer border border-zinc-800/50">
            <img src={img.image} alt={img.title} className="w-full object-cover" />
            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-between p-4">
              <button className="self-end bg-gradient-to-r from-orange-500 to-rose-600 text-white font-bold px-4 py-2 rounded-xl shadow-[0_0_15px_rgba(249,115,22,0.4)] hover:scale-105 transition-transform">
                Сохранить
              </button>
              <div className="text-white">
                <p className="font-bold text-lg leading-tight truncate">{img.title}</p>
                <p className="text-sm text-zinc-300 mt-1">{img.author}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Модалка просмотра картинки */}
      {selectedImage && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#141414] border border-zinc-800 rounded-3xl w-full max-w-4xl flex flex-col md:flex-row overflow-hidden relative max-h-[90vh]">
            <button onClick={() => setSelectedImage(null)} className="absolute top-4 right-4 z-10 bg-black/50 p-2 rounded-full text-white hover:bg-black"><X size={20}/></button>
            <div className="md:w-3/5 bg-black flex items-center justify-center">
              <img src={selectedImage.image} className="max-h-[90vh] w-full object-contain" />
            </div>
            <div className="md:w-2/5 p-8 flex flex-col">
              <h2 className="text-2xl font-bold mb-2">{selectedImage.title}</h2>
              <p className="text-zinc-400 text-sm mb-6">Автор: {selectedImage.author}</p>
              
              <h3 className="font-bold text-sm mb-3">Сохранить в доску</h3>
              <div className="space-y-2 mb-6 overflow-y-auto">
                {boards.map(b => (
                  <button key={b.id} className="w-full text-left bg-[#0a0a0a] border border-zinc-800 rounded-xl px-4 py-3 hover:border-orange-500 transition text-sm">
                    {b.name}
                  </button>
                ))}
              </div>
              
              <button className="mt-auto w-full bg-gradient-to-r from-orange-500 to-rose-600 py-3 rounded-xl font-bold flex justify-center items-center gap-2 hover:opacity-90">
                <Heart size={18} /> Сохранить пин
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Модалка создания доски */}
      {showBoardModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#141414] border border-zinc-800 rounded-3xl w-full max-w-md p-6 relative">
            <button onClick={() => setShowBoardModal(false)} className="absolute top-4 right-4 text-zinc-400 hover:text-white"><X size={24} /></button>
            <h2 className="text-xl font-bold mb-4">Создать доску</h2>
            <input 
              value={newBoardName} onChange={(e) => setNewBoardName(e.target.value)}
              placeholder="Название (например: Игры)" 
              className="w-full bg-[#0a0a0a] border border-zinc-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-orange-500 mb-4" 
            />
            <button onClick={createBoard} className="w-full bg-gradient-to-r from-orange-500 to-rose-600 py-3 rounded-xl font-bold text-white hover:opacity-90">Создать</button>
          </div>
        </div>
      )}
    </div>
  );
}