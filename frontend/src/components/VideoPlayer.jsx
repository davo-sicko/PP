import { useEffect, useState } from 'react';

export default function VideoPlayer({ src, onPlay, ...props }) {
  const [failedSource, setFailedSource] = useState(null);
  const [selectedSource, setSelectedSource] = useState(null);
  const [rejectedSource, setRejectedSource] = useState(null);
  const compatible = /\.mp4(?:\?|$)/i.test(src)
    ? src.replace(/\.mp4(?=\?|$)/i, '.compat.webm')
    : null;

  useEffect(() => {
    if (!compatible) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    fetch(compatible, { method: 'HEAD', signal: controller.signal })
      .then(response => {
        if (response.ok && !controller.signal.aborted) setSelectedSource({ original: src, url: compatible });
      }).catch(() => {}).finally(() => clearTimeout(timeout));
    return () => { controller.abort(); clearTimeout(timeout); };
  }, [src, compatible]);

  const url = selectedSource?.original === src && rejectedSource !== selectedSource.url ? selectedSource.url : src;

  return <div className="video-player">
    <video
      {...props}
      key={url}
      src={url}
      controls
      playsInline
      preload="metadata"
      onPlay={onPlay}
      onLoadedMetadata={event => {
        setFailedSource(null);
        event.currentTarget.defaultMuted = false;
        event.currentTarget.muted = false;
        event.currentTarget.volume = 1;
      }}
      onPlaying={() => setFailedSource(null)}
      onError={event => {
        if (!event.currentTarget.error) return;
        if (url !== src) setRejectedSource(url);
        else setFailedSource(src);
      }}
    />
    {failedSource === src && <p role="alert" className="p-3 text-rose-400">Не удалось воспроизвести видео.</p>}
  </div>;
}
