import { useState } from 'react';
import { photoUrl } from '../data/photos.js';
import Postcard from './Postcard.jsx';

// A free Unsplash photo; if it cannot load (offline, blocked host), an original illustration shows instead.
export default function Photo({ photo, city, w = 900, h, className = '', eager }) {
  const [failed, setFailed] = useState(false);
  if (!photo || failed) return <div className={`photo ${className}`}><Postcard city={city} seed={w} label={photo?.alt} height="100%" /></div>;
  return (
    <img className={`photo ${className}`} src={photoUrl(photo.id, w, h)} alt={photo.alt} loading={eager ? 'eager' : 'lazy'}
      onError={() => setFailed(true)} referrerPolicy="no-referrer" />
  );
}
