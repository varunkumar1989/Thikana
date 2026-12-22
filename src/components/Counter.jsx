import { useEffect, useRef, useState } from 'react';

// Counts up from 0 when it scrolls into view.
export default function Counter({ to, suffix = '' }) {
  const reduce = typeof window !== 'undefined' && (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window));
  const [n, setN] = useState(reduce ? to : 0);
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (reduce) return undefined;
    let raf;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const step = (t) => { const p = Math.min(1, (t - t0) / 900); setN(Math.round(to * (1 - (1 - p) ** 3))); if (p < 1) raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [to, reduce]);
  return <span ref={ref}>{n}{suffix}</span>;
}
