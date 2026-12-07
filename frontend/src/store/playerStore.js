import { create } from 'zustand';

export const usePlayerStore = create((set, get) => ({
  currentTrack: null,
  isPlaying: false,
  volume: 0.5,
  audioElement: null,

  // ВОТ ЭТА ФУНКЦИЯ ДОЛЖНА БЫТЬ, ЧТОБЫ MAINLAYOUT НЕ ПАДАЛ
  setAudioElement: (el) => set({ audioElement: el }),
  
  playTrack: (track) => {
    const { audioElement } = get();
    if (audioElement) {
      audioElement.src = track.url;
      // Обработка ошибки автовоспроизведения (браузеры иногда блокируют)
      audioElement.play().catch(e => console.log('Ошибка воспроизведения:', e));
    }
    set({ currentTrack: track, isPlaying: true });
  },

  togglePlay: () => {
    const { isPlaying, audioElement } = get();
    if (!audioElement) return;
    
    if (isPlaying) {
      audioElement.pause();
      set({ isPlaying: false });
    } else {
      audioElement.play().catch(e => console.log('Ошибка воспроизведения:', e));
      set({ isPlaying: true });
    }
  },
  
  setVolume: (vol) => {
    const { audioElement } = get();
    if (audioElement) audioElement.volume = vol;
    set({ volume: vol });
  }
}));