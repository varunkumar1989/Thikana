import { useEffect, useRef, useState } from 'react';
import { inr } from '../lib/rank.js';

// A 40-second animated replay of one real run of the engine, with spoken narration.
// Narration: a recorded voice file per scene if present (public/audio/scene-N.mp3), otherwise the
// clearest natural voice the browser offers (Edge and Chrome have good Indian English voices).
const SCENES = [
  { t: 'Say the trip', say: 'Planning a trip? Just say it, the way you’d tell a friend.', d: 5 },
  { t: 'ThikanawithAI reads it', say: 'ThikanawithAI reads it back: three guests, three nights, five thousand a night.', d: 5 },
  { t: 'Rules narrow it down', say: 'Clear rules do the sorting. Twelve stays, eight in Goa, two that tick every box.', d: 5 },
  { t: 'See why each fits', say: 'Each one shows a score, the full trip cost, and exactly why it fits.', d: 5 },
  { t: 'Close calls, not dead ends', say: 'Missed by one rule? See the gap, and bring it back in one tap.', d: 4.5 },
  { t: 'Save, compare, share', say: 'Save, compare, share with your group. Bas trip batao!', d: 4.5 },
];
// Natural-sounding voices first; robotic system voices last.
const VOICE_PREFS = [/Neerja.*Natural/i, /Prabhat.*Natural/i, /Natural/i, /Google.*(India|IN)/i, /Google UK English Female/i, /Google US English/i, /Samantha|Veena|Rishi|Karen|Moira/i];
function bestVoice() {
  const all = window.speechSynthesis.getVoices().filter((v) => v.lang?.startsWith('en'));
  for (const re of VOICE_PREFS) { const v = all.find((x) => re.test(x.name)); if (v) return v; }
  return all.find((v) => v.lang === 'en-IN') || all.find((v) => v.lang === 'en-GB') || all[0] || null;
}
const TOTAL = SCENES.reduce((a, s) => a + s.d, 0);
const MIN_VISUAL = 2.6; // seconds a scene stays on screen before an early cut to the next
const CHORDS = [[261.6, 329.6, 392, 493.9], [220, 261.6, 329.6, 392], [174.6, 220, 261.6, 329.6], [196, 246.9, 293.7, 392], [220, 261.6, 329.6, 440], [261.6, 329.6, 392, 523.3]];

// A soft music bed made in the browser (no audio files): a warm chord per scene, quieter under the voice,
// and a light chime on each cut.
function useMusic() {
  const ctx = useRef(null); const bus = useRef(null); const voices = useRef([]);
  const start = () => {
    try {
      if (!ctx.current) {
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
        ctx.current = new C();
        const lp = ctx.current.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
        bus.current = ctx.current.createGain(); bus.current.gain.value = 0;
        lp.connect(bus.current); bus.current.connect(ctx.current.destination);
        voices.current = [0, 1, 2, 3].map(() => { const o = ctx.current.createOscillator(); o.type = 'triangle'; const g = ctx.current.createGain(); g.gain.value = 0.25; o.connect(g); g.connect(lp); o.start(); return o; });
      }
      ctx.current.resume?.();
    } catch { /* no audio */ }
  };
  const level = (v, secs = 0.6) => { if (!ctx.current) return; const n = ctx.current.currentTime; bus.current.gain.cancelScheduledValues(n); bus.current.gain.setTargetAtTime(v, n, secs / 3); };
  const chord = (i) => {
    if (!ctx.current) return; const n = ctx.current.currentTime;
    CHORDS[i % CHORDS.length].forEach((f, k) => voices.current[k]?.frequency.setTargetAtTime(f / 2, n, 0.25));
    try { const o = ctx.current.createOscillator(); const g = ctx.current.createGain(); o.type = 'sine'; o.frequency.value = 1318.5; g.gain.setValueAtTime(0.0001, n); g.gain.exponentialRampToValueAtTime(0.05, n + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, n + 0.6); o.connect(g); g.connect(ctx.current.destination); o.start(n); o.stop(n + 0.65); } catch { /* none */ }
  };
  const stop = () => level(0, 0.4);
  useEffect(() => () => { try { ctx.current?.close(); } catch { /* none */ } }, []);
  return { start, level, chord, stop };
}

const SENTENCE = 'Hum 2 log aur ek bacha, Goa 10 Jan se 13 Jan, total budget 15k, beach ke paas';

export default function Walkthrough({ demoRows = [] }) {
  const [t, setT] = useState(0); // seconds
  const [playing, setPlaying] = useState(false);
  const [sound, setSound] = useState(true);
  const [music, setMusic] = useState(true);
  const [speed, setSpeed] = useState(1);
  const last = useRef(null);
  const spoken = useRef(-1);
  const talking = useRef(false);
  const held = useRef(0);
  const tRef = useRef(0);
  const bed = useMusic();
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const sceneAt = (x) => { let acc = 0; for (let i = 0; i < SCENES.length; i++) { acc += SCENES[i].d; if (x < acc) return i; } return SCENES.length - 1; };
  const startOf = (i) => SCENES.slice(0, i).reduce((a, s) => a + s.d, 0);
  const scene = sceneAt(t);
  const local = t - startOf(scene);

  useEffect(() => {
    if (!playing) { last.current = null; return undefined; }
    let raf;
    const tick = (now) => {
      if (last.current != null) setT((x) => {
        let nx = x + ((now - last.current) / 1000) * speed;
        const end = startOf(sceneAt(x) + 1);
        if (talking.current && nx >= end - 0.05) { // hold the scene until the voice finishes its line (3 s at most)
          held.current = held.current || now;
          if (now - held.current < 3000) nx = end - 0.05; else talking.current = false;
        } else held.current = 0;
        if (nx >= TOTAL) { setPlaying(false); return TOTAL - 0.01; }
        tRef.current = nx;
        return nx;
      });
      last.current = now; raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed]); // eslint-disable-line react-hooks/exhaustive-deps

  // When a line ends early, cut straight to the next scene so there is no silent gap.
  const lineDone = (i) => {
    talking.current = false;
    const x = tRef.current;
    if (sceneAt(x) !== i || i >= SCENES.length - 1) return;
    const wait = Math.max(0, (MIN_VISUAL - (x - startOf(i))) / speed) * 1000;
    setTimeout(() => { if (sceneAt(tRef.current) === i) { const nx = startOf(i + 1); tRef.current = nx; setT(nx); } }, wait + 120);
  };
  useEffect(() => { if (canSpeak) { window.speechSynthesis.getVoices(); window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices(); } }, [canSpeak]);
  useEffect(() => { if (playing && music) { bed.start(); bed.level(talking.current ? 0.05 : 0.09); } else bed.stop(); }, [playing, music]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (playing && music) bed.chord(scene); }, [scene, playing, music]); // eslint-disable-line react-hooks/exhaustive-deps

  const audio = useRef(null);
  const stopAll = () => { talking.current = false; try { audio.current?.pause(); } catch { /* none */ } if (canSpeak) window.speechSynthesis.cancel(); };
  const speak = (i) => {
    if (!canSpeak) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(SCENES[i].say);
      const v = bestVoice();
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-IN';
      u.rate = Math.min(1.7, 1.12 * speed); u.pitch = 1.03;
      u.onstart = () => { talking.current = true; if (music) bed.level(0.045, 0.3); };
      u.onend = () => { if (music) bed.level(0.09, 0.5); lineDone(i); };
      u.onerror = () => { talking.current = false; };
      talking.current = true;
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
    const i = scene;
    a.onended = () => { if (music) bed.level(0.09, 0.5); lineDone(i); };
    talking.current = true;
    a.play().then(() => { if (music) bed.level(0.045, 0.3); }).catch(() => speak(i)); // no recorded file: use the browser voice
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, playing, sound, speed]);
  useEffect(() => () => stopAll(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const jump = (i) => { stopAll(); tRef.current = startOf(i); setT(startOf(i)); spoken.current = -1; };
  const typed = SENTENCE.slice(0, Math.floor((Math.min(local, 2.6) / 2.6) * SENTENCE.length));
  const shown = (k, at) => scene > k || (scene === k && local >= at);

  return (
    <div className="walk">
      <div className="walkhead"><span className="dot r" /><span className="dot y" /><span className="dot g" /><span>thikanawithai · replay of a real run</span><span className="len">▶ {Math.round(TOTAL)} sec</span></div>
      <div className="walkstage">
        <div className="wsbar" aria-hidden>{SCENES.map((x, i) => <i key={x.t}><b style={{ width: `${i < scene ? 100 : i > scene ? 0 : Math.min(100, (local / x.d) * 100)}%` }} /></i>)}</div>
        <span className="wstag">{scene + 1} / {SCENES.length} · {SCENES[scene].t}</span>
        {!playing && t < 0.1 && (
          <button className="bigplay" onClick={() => { tRef.current = 0; setPlaying(true); }}><span>▶</span> Play with sound</button>
        )}
        <div className={`ws ${scene === 0 ? 'on' : ''}`}>
          <div className="wsbox"><span className="mic">🎙</span><p>{typed}<span className="caret" /></p></div>
        </div>
        <div className={`ws ${scene === 1 ? 'on' : ''}`}>
          <div className="wschips">
            {['📍 Goa', '👨‍👩‍👧 2 adults + 1 child', '🌙 3 nights', '₹15,000 whole trip = ₹5,000/night', '🏖 Beach nearby · must'].map((c, k) => (
              <span key={c} className={shown(1, 0.3 + k * 0.45) ? 'in' : ''}>{c}</span>
            ))}
          </div>
        </div>
        <div className={`ws ${scene === 2 ? 'on' : ''}`}>
          <div className="wsfunnel">
            {[['12', 'stays'], ['8', 'in Goa'], ['7', 'sleep 3'], ['2', 'fit everything']].map(([n, l], k) => (
              <div key={l} className={shown(2, 0.2 + k * 0.7) ? 'in' : ''}><b>{n}</b><span>{l}</span></div>
            ))}
          </div>
        </div>
        <div className={`ws ${scene === 3 ? 'on' : ''}`}>
          <div className="wscards">
            {demoRows.slice(0, 2).map((r, k) => (
              <div key={r.stay.id} className={`wscard ${shown(3, 0.2 + k * 0.5) ? 'in' : ''}`}>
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
      <input type="range" className="scrub" min="0" max={TOTAL} step="0.1" value={t} onChange={(e) => { stopAll(); tRef.current = +e.target.value; setT(+e.target.value); spoken.current = -1; }} aria-label="Replay position" />
      <div className="walkctl">
        <span className="time">0:{String(Math.floor(t)).padStart(2, '0')} / 0:{Math.round(TOTAL)}</span>
        <div className="scenes">{SCENES.map((s, i) => <button key={s.t} className={i === scene ? 'on' : ''} onClick={() => jump(i)} aria-label={`Scene ${i + 1}: ${s.t}`}>{i + 1}</button>)}</div>
        <b className="stitle">{SCENES[scene].t}</b>
        <div className="btns">
          <button onClick={() => jump(Math.max(0, scene - 1))} aria-label="Previous scene">⏮</button>
          <button className="pp" onClick={() => { if (t >= TOTAL - 0.1) setT(0); setPlaying((p) => !p); }} aria-label="Play or pause">{playing ? '❚❚' : '▶'}</button>
          <button onClick={() => jump(Math.min(SCENES.length - 1, scene + 1))} aria-label="Next scene">⏭</button>
          <button onClick={() => setSpeed((s) => (s === 1 ? 1.25 : s === 1.25 ? 1.5 : 1))} aria-label="Playback speed">{speed}×</button>
          {canSpeak && <button onClick={() => setSound((s) => !s)} aria-pressed={sound} aria-label="Narration voice">{sound ? '🔊' : '🔇'}</button>}
          <button onClick={() => setMusic((m) => !m)} aria-pressed={music} aria-label="Background music" className={music ? '' : 'off'}>♪</button>
          <button onClick={() => { stopAll(); tRef.current = 0; setT(0); spoken.current = -1; setPlaying(true); }} aria-label="Restart">⟲</button>
        </div>
      </div>
    </div>
  );
}
