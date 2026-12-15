import { X } from 'lucide-react';
import { imageModel } from '../api/models';
import { useResource } from '../hooks/useApi';
import { Status } from '../components/UI';
import MediaPublisher from '../components/MediaPublisher';
import { useSearchParams } from 'react-router-dom';
import CollectionManager, { SaveToCollection } from '../components/CollectionManager';
import api from '../api/axios';
import { useAuthStore } from '../store/authStore';
import { useAction } from '../hooks/useApi';

export default function ImagesPage() {
  const me = useAuthStore(s => s.user);
  const action = useAction();
  const state = useResource('/images?limit=50');
  const images = (state.data || []).map(imageModel);
  const [params, setParams] = useSearchParams();
  const selected = useResource(params.get('id') ? `/images/${params.get('id')}` : null);
  const selectedImage = selected.data ? imageModel(selected.data) : null;
  const setSelectedImage = image => setParams(image ? { id: String(image.id) } : {});

  return (
    <div className="max-w-7xl mx-auto pb-10">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-black text-white">Изображения</h1>
        <MediaPublisher kind="images" onCreated={state.reload} />
      </div>
      <Status {...state} empty={images.length === 0} />
      <Status {...selected} />
      <Status error={action.error} />
      <CollectionManager type="boards" label="Мои доски" />
      <div className="columns-1 sm:columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4">
        {images.map(img => (
          <button key={img.id} onClick={() => setSelectedImage(img)} className="break-inside-avoid relative group rounded-2xl overflow-hidden cursor-pointer border border-zinc-800/50 block w-full text-left">
            <img src={img.image} alt={img.title || 'Изображение'} className="w-full object-cover" />
            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-4 text-white">
              <p className="font-bold truncate">{img.title || 'Без названия'}</p>
              <p className="text-sm text-zinc-300">{img.author}</p>
            </div>
          </button>
        ))}
      </div>
      {selectedImage && <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={() => setSelectedImage(null)}>
        <button className="absolute top-4 right-4 text-white" onClick={() => setSelectedImage(null)}><X size={24} /></button>
        <img src={selectedImage.image} alt={selectedImage.title || 'Изображение'} className="max-h-[90vh] max-w-full object-contain" />
        {selectedImage.author_id === me?.id && <button className="absolute top-4 left-4 action" onClick={e => { e.stopPropagation(); if (window.confirm('Удалить изображение?')) action.run(async () => { await api.delete(`/images/${selectedImage.id}`); setSelectedImage(null); await state.reload(); }); }}>Удалить изображение</button>}
        <div className="absolute bottom-4 right-4 panel" onClick={e => e.stopPropagation()}><SaveToCollection type="boards" itemId={selectedImage.id} /></div>
      </div>}
    </div>
  );
}
