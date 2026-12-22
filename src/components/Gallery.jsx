import { useEffect, useRef, useState } from 'react';
import Photo from './Photo.jsx';

// Swipeable photo strip with dots, arrows and a full-screen viewer.
export default function Gallery({ photos, city, height = 230, overlay, onOpen, big }) {
  const [i, setI] = useState(0);
  const [full, setFull] = useState(false);
  const n = photos.length;
  const go = (d, e) => { e?.stopPropagation(); setI((x) => (x + d + n) % n); };
  return (
    <div className={`gallery ${big ? 'big' : ''}`} style={{ height }} onClick={() => (onOpen ? onOpen() : setFull(true))}>
      <Photo photo={photos[i]} city={city} w={big ? 1400 : 800} eager={i === 0} />
      {n > 1 && (<>
        <button className="gnav l" onClick={(e) => go(-1, e)} aria-label="Previous photo">‹</button>
        <button className="gnav r" onClick={(e) => go(1, e)} aria-label="Next photo">›</button>
        <div className="gdots">{photos.map((p, k) => <span key={p.id + k} className={k === i ? 'on' : ''} />)}</div>
      </>)}
      <span className="gcount" onClick={(e) => { e.stopPropagation(); setFull(true); }}>▦ {n} photos</span>
      {overlay}
      {full && <Lightbox photos={photos} city={city} start={i} close={() => setFull(false)} />}
    </div>
  );
}

function Lightbox({ photos, city, start, close }) {
  const [i, setI] = useState(start);
  const n = photos.length;
  const ref = useRef(null);
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') setI((x) => (x + 1) % n); if (e.key === 'ArrowLeft') setI((x) => (x - 1 + n) % n); };
    window.addEventListener('keydown', k); ref.current?.focus();
    return () => window.removeEventListener('keydown', k);
  }, [close, n]);
  return (
    <div className="lightbox" onClick={(e) => { e.stopPropagation(); close(); }} role="dialog" aria-label="Photo viewer" tabIndex={-1} ref={ref}>
      <button className="x" onClick={close} aria-label="Close">×</button>
      <div className="lbimg" onClick={(e) => e.stopPropagation()}>
        <Photo photo={photos[i]} city={city} w={1800} eager />
        <p>{photos[i].alt} · Photo by {photos[i].by} on Unsplash · representative, not this property · {i + 1}/{n}</p>
      </div>
      <button className="gnav l" onClick={(e) => { e.stopPropagation(); setI((i - 1 + n) % n); }} aria-label="Previous photo">‹</button>
      <button className="gnav r" onClick={(e) => { e.stopPropagation(); setI((i + 1) % n); }} aria-label="Next photo">›</button>
    </div>
  );
}
