import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
globalThis.window = { localStorage: globalThis.localStorage };
const { usePlayerStore } = await import('../src/store/playerStore.js');

test('playback failure does not display playing state', async () => {
  usePlayerStore.getState().setAudioElement({ paused: true, play: async () => { throw new Error('blocked'); } });
  await usePlayerStore.getState().playTrack({ id: 1, url: '/missing.mp3' });
  assert.equal(usePlayerStore.getState().isPlaying, false);
  assert.ok(usePlayerStore.getState().error);
});

test('queue navigation, pause, volume and seek use actual audio state', async () => {
  const audio = { paused: true, play: async () => { audio.paused = false; }, pause: () => { audio.paused = true; } };
  const first = { id: 1, url: '/1.mp3' }, second = { id: 2, url: '/2.mp3' };
  usePlayerStore.getState().setAudioElement(audio);
  await usePlayerStore.getState().playTrack(first, [first, second]);
  usePlayerStore.getState().next();
  await Promise.resolve();
  assert.equal(audio.src, second.url);
  await usePlayerStore.getState().togglePlay();
  assert.equal(usePlayerStore.getState().isPlaying, false);
  usePlayerStore.getState().seek(12);
  usePlayerStore.getState().setVolume(0.3);
  assert.equal(audio.currentTime, 12);
  assert.equal(audio.volume, 0.3);
});
