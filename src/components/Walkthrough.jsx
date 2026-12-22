import { useEffect, useRef, useState } from 'react';
import { inr } from '../lib/rank.js';

// A 40-second animated replay of one real run of the engine, with spoken narration.
// Narration: a recorded voice file per scene if present (public/audio/scene-N.mp3), otherwise the
// clearest natural voice the browser offers (Edge and Chrome have good Indian English voices).
const SCENES = [
  { t: 'Say the trip', say: 'Planning a trip? Just say it, the way you would tell a friend.', d: 8 },
  { t: 'ThikanawithAI reads it', say: 'ThikanawithAI reads it back for you to check. Three guests. Three nights. Five thousand a night.', d: 7 },
  { t: 'Rules narrow it down', say: 'Then clear rules do the sorting. Twelve stays. Eight in Goa. Two that tick every box.', d: 7 },
  { t: 'See why each fits', say: 'Each one shows a score, the full trip cost, and exactly why it fits.', d: 7 },
  { t: 'Close calls, not dead ends', say: 'Missed by one rule? You see the gap, and one tap brings it back.', d: 6 },
  { t: 'Save, compare, share', say: 'Save, compare, and share with your group. Bas trip batao.', d: 5 },
];
// Natural-sounding voices first; robotic system voices last.
const VOICE_PREFS = [/Neerja.*Natural/i, /Prabhat.*Natural/i, /Natural/i, /Google.*(India|IN)/i, /Google UK English Female/i, /Google US English/i, /Samantha|Veena|Rishi|Karen|Moira/i];
function bestVoice() {
  const all = window.speechSynthesis.getVoices().filter((v) => v.lang?.startsWith('en'));
  for (const re of VOICE_PREFS) { const v = all.find((x) => re.test(x.name)); if (v) return v; }
  return all.find((v) => v.lang === 'en-IN') || all.find((v) => v.lang === 'en-GB') || all[0] || null;
}
const TOTAL = SCENES.reduce((a, s) => a + s.d, 0);
const SENTENCE = 'Hum 2 log aur ek bacha, Goa 10 Jan se 13 Jan, total budget 15k, beach ke paas';

export default function Walkthrough({ demoRows = [] }) {
  const [t, setT] = useState(0); // seconds
  const [playing, setPlaying] = useState(false);
  const [sound, setSound] = useState(true);
  const [speed, setSpeed] = useState(1);
  const last = useRef(null);
  const spoken = useRef(-1);
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const sceneAt = (x) => { let acc = 0; for (let i = 0; i < SCENES.length; i++) { acc += SCENES[i].d; if (x < acc) return i; } return SCENES.length - 1; };
  const startOf = (i) => SCENES.slice(0, i).reduce((a, s) => a + s.d, 0);
  const scene = sceneAt(t);
  const local = t - startOf(scene);

  useEffect(() => {
    if (!playing) { last.current = null; return undefined; }
    let raf;
    const tick = (now) => {
      if (last.current != null) setT((x) => { const nx = x + ((now - last.current) / 1000) * speed; if (nx >= TOTAL) { setPlaying(false); return TOTAL - 0.01; } return nx; });
      last.current = now; raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed]);

  const audio = useRef(null);
  const stopAll = () => { try { audio.current?.pause(); } catch { /* none */ } if (canSpeak) window.speechSynthesis.cancel(); };
  const speak = (i) => {
    if (!canSpeak) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(SCENES[i].say);
      const v = bestVoice();
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-IN';
      u.rate = Math.min(1.5, 0.98 * speed); u.pitch = 1.02;
      window.speechSynthesis.speak(u);
    } catch { /* speech blocked: captions still show */ }
  };
  useEffect(() => {
    if (!playing || !sound) { stopAll(); spoken.current = -1; return; }
    if (spoken.current === scene) return;
    spoken.current = scene;
    stopAll();
    const a = new Audio(`${import.meta.env.BASE_URL}audio/scene-${scene + 1}.mp3`);
    a.playbackRate = speed;
    audio.current = a;
    a.play().catch(() => speak(scene)); // no recorded file: use the browser voice
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, playing, sound, speed]);
  useEffect(() => () => stopAll(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const jump = (i) => { setT(startOf(i)); spoken.current = -1; };
  const typed = SENTENCE.slice(0, Math.floor((Math.min(local, 5) / 5) * SENTENCE.length));
  const shown = (k, at) => scene > k || (scene === k && local >= at);

  return (
    <div className="walk">
      <div className="walkhead"><span className="dot r" /><span className="dot y" /><span className="dot g" /><span>thikanawithai · replay of a real run</span><span className="len">▶ {TOTAL} sec</span></div>
      <div className="walkstage">
        {!playing && t < 0.1 && (
          <button className="bigplay" onClick={() => setPlaying(true)}><span>▶</span> Play with sound</button>
        )}
        <div className={`ws ${scene === 0 ? 'on' : ''}`}>
          <div className="wsbox"><span className="mic">🎙</span><p>{typed}<span className="caret" /></p></div>
        </div>
        <div className={`ws ${scene === 1 ? 'on' : ''}`}>
          <div className="wschips">
            {['📍 Goa', '👨‍👩‍👧 2 adults + 1 child', '🌙 3 nights', '₹15,000 whole trip = ₹5,000/night', '🏖 Beach nearby · must'].map((c, k) => (
              <span key={c} className={shown(1, k * 0.9) ? 'in' : ''}>{c}</span>
            ))}
          </div>
        </div>
        <div className={`ws ${scene === 2 ? 'on' : ''}`}>
          <div className="wsfunnel">
            {[['12', 'stays'], ['8', 'in Goa'], ['7', 'sleep 3'], ['2', 'fit everything']].map(([n, l], k) => (
              <div key={l} className={shown(2, k * 1.2) ? 'in' : ''}><b>{n}</b><span>{l}</span></div>
            ))}
          </div>
        </div>
        <div className={`ws ${scene === 3 ? 'on' : ''}`}>
          <div className="wscards">
            {demoRows.slice(0, 2).map((r, k) => (
              <div key={r.stay.id} className={`wscard ${shown(3, k * 0.8) ? 'in' : ''}`}>
                <div><small>{k === 0 ? 'Top pick' : '#2'}</small><b>{r.stay.name}</b><span>{r.stay.area} · {r.stay.typeLabel} · sleeps {r.stay.sleeps}</span></div>
                <div className="r"><b>{r.score}</b><small>/100</small><span>{inr(r.cost.total)} trip</span></div>
              </div>
            ))}
          </div>
        </div>
        <div className={`ws ${scene === 4 ? 'on' : ''}`}>
          <div className="wscard near in"><div><small>Close call</small><b>Palm Grove Apartment</b><span>Misses one rule: beach not nearby</span></div><div className="r"><span className="relax">Relax this rule</span></div></div>
        </div>
        <div className={`ws ${scene === 5 ? 'on' : ''}`}>
          <div className="wsicons"><span>♥ Saved 2</span><span>⇄ Compare 3</span><span>↗ Share to trip group</span></div>
        </div>
        <p className="caption" aria-live="polite">{SCENES[scene].say}</p>
      </div>
      <input type="range" className="scrub" min="0" max={TOTAL} step="0.1" value={t} onChange={(e) => { setT(+e.target.value); spoken.current = -1; }} aria-label="Replay position" />
      <div className="walkctl">
        <span className="time">0:{String(Math.floor(t)).padStart(2, '0')} / 0:{TOTAL}</span>
        <div className="scenes">{SCENES.map((s, i) => <button key={s.t} className={i === scene ? 'on' : ''} onClick={() => jump(i)} aria-label={`Scene ${i + 1}: ${s.t}`}>{i + 1}</button>)}</div>
        <b className="stitle">{SCENES[scene].t}</b>
        <div className="btns">
          <button onClick={() => jump(Math.max(0, scene - 1))} aria-label="Previous scene">⏮</button>
          <button className="pp" onClick={() => { if (t >= TOTAL - 0.1) setT(0); setPlaying((p) => !p); }} aria-label="Play or pause">{playing ? '❚❚' : '▶'}</button>
          <button onClick={() => jump(Math.min(SCENES.length - 1, scene + 1))} aria-label="Next scene">⏭</button>
          <button onClick={() => setSpeed((s) => (s === 1 ? 1.5 : s === 1.5 ? 2 : 1))} aria-label="Playback speed">{speed}×</button>
          {canSpeak && <button onClick={() => setSound((s) => !s)} aria-pressed={sound} aria-label="Narration sound">{sound ? '🔊' : '🔇'}</button>}
          <button onClick={() => { setT(0); spoken.current = -1; setPlaying(true); }} aria-label="Restart">⟲</button>
        </div>
      </div>
    </div>
  );
}
