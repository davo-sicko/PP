import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const usePlayerStore = create(persist((set, get) => ({
  currentTrack: null, queue: [], isPlaying: false, volume: 0.5,
  position: 0, duration: 0, error: '', audioElement: null,
  setAudioElement: audio => {
    set({ audioElement: audio });
    if (audio) { audio.volume = get().volume; if (get().currentTrack) audio.src = get().currentTrack.url; }
  },
  playTrack: async (track, queue) => {
    const audio = get().audioElement;
    set({ currentTrack: track, queue: queue || get().queue, isPlaying: false, error: '', position: 0 });
    if (!audio) return;
    audio.src = track.url;
    try { await audio.play(); set({ isPlaying: !audio.paused }); }
    catch { set({ isPlaying: false, error: 'Не удалось воспроизвести трек. Проверьте файл и попробуйте ещё раз.' }); }
  },
  togglePlay: async () => {
    const audio = get().audioElement;
    if (!audio) return;
    if (!audio.paused) { audio.pause(); set({ isPlaying: false }); return; }
    try { await audio.play(); set({ isPlaying: !audio.paused, error: '' }); }
    catch { set({ isPlaying: false, error: 'Воспроизведение недоступно. Попробуйте ещё раз.' }); }
  },
  next: (direction = 1) => {
    const { queue, currentTrack, playTrack } = get();
    const index = queue.findIndex(track => track.id === currentTrack?.id);
    const track = queue[index + direction];
    if (track) playTrack(track); else { get().audioElement?.pause(); set({ isPlaying: false }); }
  },
  seek: position => { if (get().audioElement) get().audioElement.currentTime = position; set({ position }); },
  setVolume: volume => { if (get().audioElement) get().audioElement.volume = volume; set({ volume }); },
}), { name: 'multiapp-player', partialize: state => ({ currentTrack: state.currentTrack, queue: state.queue, volume: state.volume }) }));
