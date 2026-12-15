import { useState } from 'react';
import { Music2 } from 'lucide-react';

export default function TrackCover({ src, title = '', compact = false }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const showImage = src && src !== '/logo.png' && src !== failedSrc;
  return <div className={`track-cover${compact ? ' track-cover--compact' : ''}`}>
    {showImage ? <img src={src} alt={title} onError={() => setFailedSrc(src)} /> :
      <Music2 aria-hidden="true" />}
  </div>;
}
