import { useEffect, useRef, useState } from 'react';

import { STAY_CLIPS } from '../lib/clips.js';

function allowed() {
  if (typeof window === 'undefined') return 'none';
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 'none';
  if (navigator.connection?.saveData) return 'none';
  return window.matchMedia?.('(max-width: 760px)').matches ? 'light' : 'all';
}

// Plays the clips one after another (about 7 seconds each), fading in over the photo underneath.
// Pass `index` to pick the clip yourself (the replay changes clip with each scene), and `active` to pause it.
export default function BgVideo({ className = '', index, active = true, secs = 7 }) {
  const [mode] = useState(allowed);
  const clips = mode === 'light' ? STAY_CLIPS.filter((c) => c.light) : STAY_CLIPS;
  const [own, setOwn] = useState(0);
  const [readySrc, setReadySrc] = useState(null);
  const ref = useRef(null);
  const i = (index ?? own) % (clips.length || 1);
  const clip = clips[i];
  const ready = !!clip && readySrc === clip.src[0];

  useEffect(() => {
    const v = ref.current; if (!v) return;
    if (active) v.play?.().catch(() => {}); else v.pause?.();
  }, [active, i]);
  if (mode === 'none' || !clip) return null;

  const next = () => { if (index == null && clips.length > 1) setOwn((x) => (x + 1) % clips.length); };
  return (
    <video
      key={clip.src[0]} ref={ref}
      className={`bgvideo ${ready ? 'show' : ''} ${className}`}
      muted playsInline autoPlay={active} preload={active ? 'auto' : 'none'}
      loop={index != null || clips.length === 1}
      onPlaying={() => setReadySrc(clip.src[0])}
      onEnded={next}
      onTimeUpdate={(e) => { if (index == null && e.currentTarget.currentTime > secs) next(); }}
      onError={next}
      aria-hidden="true"
    >
      {clip.src.map((s, k) => <source key={s} src={s} type="video/mp4" onError={k === clip.src.length - 1 ? next : undefined} />)}
    </video>
  );
}
