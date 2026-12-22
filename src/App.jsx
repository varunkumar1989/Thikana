import { useEffect, useMemo, useRef, useState } from 'react';
import { DESTINATIONS, AMENITIES, STAYS, DATASET, NOT_IN_DATA } from './data/stays.js';
import { parseTrip, emptyFilters, guestsOf, perNightBudget } from './lib/parse.js';
import { rankStays, explain, inr, cityName, typeName } from './lib/rank.js';
import { encodeTrip, decodeTrip } from './lib/share.js';
import Postcard from './components/Postcard.jsx';
import './App.css';

const EXAMPLES = [
  'Hum 2 log aur ek bacha, Goa jaana hai 10 Jan se 13 Jan, total budget 15k, beach ke paas, breakfast chahiye',
  'Me and my wife, Coorg for the weekend, under ₹4,500 a night, lake view would be nice',
  'Solo work trip to Bangalore for 3 nights, need wifi and a desk, max 4k',
  'Group of 6 going to Goa for 2 nights with our dog, want a pool, budget 12k total',
];

function useLocalList(key) {
  const [list, setList] = useState(() => { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; } });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(list)); } catch { /* storage blocked: keep in memory */ } }, [key, list]);
  const toggle = (id) => setList((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  return [list, toggle, setList];
}

const sharedTrip = () => {
  if (typeof window === 'undefined') return null;
  const t = new URLSearchParams(window.location.search).get('trip');
  return t ? decodeTrip(t) : null;
};

export default function App() {
  const [initial] = useState(sharedTrip);
  const [step, setStep] = useState(initial ? 'results' : 'home');
  const [text, setText] = useState('');
  const [read, setRead] = useState({ notes: [], unsupported: [], uncoveredPlace: '' });
  const [f, setF] = useState(() => initial || emptyFilters());
  const [saved, toggleSave] = useLocalList('thikana-saved');
  const [compare, toggleCompare, setCompare] = useLocalList('thikana-compare');
  const [detail, setDetail] = useState(null);
  const [panel, setPanel] = useState(null); // 'saved' | 'compare'

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, [step]);
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (step === 'results') url.searchParams.set('trip', encodeTrip(f)); else url.searchParams.delete('trip');
      window.history.replaceState(null, '', url);
    } catch { /* some hosts block URL changes; sharing still copies the shortlist text */ }
  }, [step, f]);

  const go = (sentence) => {
    const r = parseTrip(sentence);
    setText(sentence);
    setRead({ notes: r.notes, unsupported: r.unsupported, uncoveredPlace: r.uncoveredPlace });
    setF(r.filters);
    setStep('confirm');
  };

  return (
    <div className="app">
      <header className="topbar">
        <button className="brand" onClick={() => setStep('home')} aria-label="Thikana home">
          <span className="logo">ठि</span> Thikana
        </button>
        <nav className="steps" aria-label="Progress">
          {['home', 'confirm', 'results'].map((s, i) => (
            <span key={s} className={step === s ? 'on' : ''}>{i + 1}. {['Tell', 'Check', 'Choose'][i]}</span>
          ))}
        </nav>
        <button className="ghost" onClick={() => setPanel('saved')}>♥ Saved {saved.length}</button>
      </header>

      {step === 'home' && <Home text={text} setText={setText} go={go} pick={(d) => { setF({ ...emptyFilters(), destination: d }); setRead({ notes: [], unsupported: [], uncoveredPlace: '' }); setText(''); setStep('confirm'); }} />}
      {step === 'confirm' && <Confirm text={text} read={read} f={f} setF={setF} back={() => setStep('home')} next={() => setStep('results')} />}
      {step === 'results' && (
        <Results f={f} setF={setF} saved={saved} toggleSave={toggleSave} compare={compare} toggleCompare={toggleCompare}
          open={setDetail} edit={() => setStep('confirm')} />
      )}

      {compare.length > 0 && step === 'results' && (
        <div className="comparebar">
          <span>{compare.length} of 3 picked to compare</span>
          <button className="ghost small" onClick={() => setCompare([])}>Clear</button>
          <button className="primary small" disabled={compare.length < 2} onClick={() => setPanel('compare')}>Compare side by side</button>
        </div>
      )}
      {detail && <Detail stay={STAYS.find((s) => s.id === detail)} f={f} close={() => setDetail(null)} saved={saved.includes(detail)} toggleSave={() => toggleSave(detail)} />}
      {panel === 'saved' && <Saved ids={saved} f={f} close={() => setPanel(null)} open={(id) => { setPanel(null); setDetail(id); }} remove={toggleSave} />}
      {panel === 'compare' && <Compare ids={compare} f={f} close={() => setPanel(null)} />}

      <footer className="foot">
        Thikana · a portfolio demo by Varun Kumar · Data: {DATASET.name} v{DATASET.version} ({STAYS.length} fictional stays, prices {DATASET.priceUnit}). Illustrations, not photos. Rules rank every stay, so the same trip always gives the same list.
      </footer>
    </div>
  );
}

function Home({ text, setText, go, pick }) {
  const [listening, setListening] = useState(false);
  const recRef = useRef(null);
  const Speech = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
  const [micError, setMicError] = useState('');
  const speak = () => {
    if (!Speech) return;
    if (listening) { recRef.current?.stop(); return; }
    try {
      const rec = new Speech();
      rec.lang = 'en-IN';
      rec.interimResults = true;
      rec.onresult = (e) => setText([...e.results].map((r) => r[0].transcript).join(' '));
      rec.onerror = () => { setMicError('Voice isn’t available here. Please type your trip instead.'); setListening(false); };
      rec.onend = () => setListening(false);
      recRef.current = rec;
      rec.start();
      setListening(true);
      setMicError('');
    } catch {
      setMicError('Voice isn’t available here. Please type your trip instead.');
    }
  };
  return (
    <main className="home">
      <section className="hero">
        <p className="kicker">Goa · Bangalore · Coorg · English or Hinglish</p>
        <h1>Bas trip batao.<br /><em>Sahi thikana</em> hum dhoondhenge.</h1>
        <p className="sub">Tell your trip the way you would tell a friend. Thikana reads it, shows you exactly what it understood, and gives you a short list with the full trip cost and honest trade-offs.</p>
        <form className="ask" onSubmit={(e) => { e.preventDefault(); if (text.trim()) go(text); }}>
          <label htmlFor="trip" className="sr">Describe your trip</label>
          <textarea id="trip" rows={3} value={text} onChange={(e) => setText(e.target.value)}
            placeholder="e.g. Hum 4 log, Goa 10 Jan se 13 Jan, total budget 20k, pool chahiye" />
          <div className="askrow">
            {Speech ? (
              <button type="button" className={`mic ${listening ? 'live' : ''}`} onClick={speak}>{listening ? '● Listening… tap to stop' : '🎙 Speak'}</button>
            ) : <span className="hint">Voice works in Chrome and Edge. Typing works everywhere.</span>}
            <button className="primary" disabled={!text.trim()}>Find my stay →</button>
          </div>
          {micError && <p className="hint" role="status">{micError}</p>}
        </form>
        <div className="examples">
          <span>Try:</span>
          {EXAMPLES.map((e) => <button key={e} onClick={() => go(e)}>{e}</button>)}
        </div>
      </section>

      <section className="how">
        <h2>How Thikana decides</h2>
        <ol>
          <li><b>Reads your words.</b> People, kids, dates, total or nightly budget, must-haves, pets. Hinglish too: “2 log aur ek bacha” means 2 adults and 1 child.</li>
          <li><b>Shows its working.</b> You see every filter and every assumption, and you fix anything in one tap.</li>
          <li><b>Ranks by rules, not mood.</b> Hard rules first, then a score out of 100 you can open and check. No paid placements.</li>
          <li><b>Never leaves you stuck.</b> If nothing fits, you get the closest stays and a one-tap “relax this rule”.</li>
        </ol>
      </section>

      <section className="dests">
        <h2>Or start with a place</h2>
        <div className="destgrid">
          {DESTINATIONS.map((d, i) => {
            const n = STAYS.filter((s) => s.city === d.id);
            return (
              <button key={d.id} className="dest" onClick={() => pick(d.id)}>
                <Postcard city={d.id} seed={i} height={110} label={d.name} />
                <span className="dname">{d.name}</span>
                <span className="dmeta">{d.blurb} · {n.length} stays from {inr(Math.min(...n.map((s) => s.price)))}</span>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}

function Stepper({ label, value, set, min = 0, max = 20 }) {
  return (
    <div className="field">
      <span className="flabel">{label}</span>
      <div className="stepper">
        <button type="button" onClick={() => set(Math.max(min, value - 1))} aria-label={`Fewer ${label}`}>−</button>
        <span>{value || '–'}</span>
        <button type="button" onClick={() => set(Math.min(max, value + 1))} aria-label={`More ${label}`}>+</button>
      </div>
    </div>
  );
}

function Confirm({ text, read, f, setF, back, next }) {
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const cycle = (a) => setF((x) => {
    if (x.must.includes(a)) return { ...x, must: x.must.filter((m) => m !== a) };
    if (x.nice.includes(a)) return { ...x, nice: x.nice.filter((m) => m !== a), must: [...x.must, a] };
    return { ...x, nice: [...x.nice, a] };
  });
  const missing = [];
  if (!f.destination) missing.push('where');
  if (!guestsOf(f)) missing.push('how many people');
  if (!f.nights) missing.push('how many nights');
  const nightly = perNightBudget(f);
  return (
    <main className="confirm">
      <p className="kicker">Step 2 of 3</p>
      <h1>Here’s what I understood</h1>
      {text && <blockquote>“{text}”</blockquote>}

      {read.uncoveredPlace && (
        <div className="alert warn"><b>We don’t cover {read.uncoveredPlace} yet.</b> Thikana has stays in {DESTINATIONS.map((d) => d.name).join(', ')}. Pick one below, or I won’t guess.</div>
      )}
      {missing.length > 0 && <div className="alert">Please add: <b>{missing.join(', ')}</b>. Results work without them, but the total cost and size check need them.</div>}

      <div className="grid">
        <label className="field">
          <span className="flabel">Where</span>
          <select value={f.destination} onChange={(e) => set('destination', e.target.value)}>
            <option value="">Choose a place</option>
            {DESTINATIONS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </label>
        <Stepper label="Adults" value={f.adults} set={(v) => set('adults', v)} />
        <Stepper label="Kids" value={f.kids} set={(v) => set('kids', v)} />
        <label className="field">
          <span className="flabel">Check-in (optional)</span>
          <input type="date" value={f.checkIn} onChange={(e) => set('checkIn', e.target.value)} />
        </label>
        <Stepper label="Nights" value={f.nights} set={(v) => set('nights', v)} min={0} max={30} />
        <div className="field budget">
          <span className="flabel">Budget (₹)</span>
          <input type="number" inputMode="numeric" min="0" step="500" value={f.budget || ''} placeholder="No limit"
            onChange={(e) => set('budget', Math.max(0, parseInt(e.target.value || '0', 10)))} />
          <div className="seg" role="group" aria-label="Budget is for">
            <button type="button" className={f.budgetMode === 'night' ? 'on' : ''} onClick={() => set('budgetMode', 'night')}>per night</button>
            <button type="button" className={f.budgetMode === 'total' ? 'on' : ''} onClick={() => set('budgetMode', 'total')}>whole trip</button>
          </div>
          {f.budget > 0 && f.budgetMode === 'total' && f.nights > 0 && <small>= {inr(nightly)} a night for {f.nights} nights</small>}
        </div>
      </div>

      <h3>Amenities <small>Tap once: nice to have (helps ranking). Twice: must-have (hard rule). Three times: off.</small></h3>
      <div className="chips">
        {Object.entries(AMENITIES).map(([k, label]) => {
          const state = f.must.includes(k) ? 'must' : f.nice.includes(k) ? 'nice' : '';
          return (
            <button key={k} type="button" className={`chip ${state}`} onClick={() => cycle(k)} aria-pressed={!!state}>
              {label}{state === 'must' ? ' · must' : state === 'nice' ? ' · nice' : ''}
            </button>
          );
        })}
      </div>
      <div className="chips">
        <button type="button" className={`chip ${f.pets ? 'must' : ''}`} onClick={() => set('pets', !f.pets)}>🐾 Bringing a pet</button>
        <span className="chipnote">Kids make “family-friendly” a must.</span>
      </div>

      {(read.notes.length > 0 || read.unsupported.length > 0) && (
        <div className="assume">
          <h3>What I assumed</h3>
          <ul>
            {read.notes.map((n) => <li key={n}>{n}</li>)}
            {read.unsupported.length > 0 && <li><b>Not in our data:</b> {read.unsupported.join(', ')}. I can’t promise these, so I’m not ranking on them. Ask the stay directly.</li>}
          </ul>
        </div>
      )}

      <div className="actions">
        <button className="ghost" onClick={back}>← Edit what I said</button>
        <button className="primary" disabled={!f.destination} onClick={next}>Show stays →</button>
      </div>
    </main>
  );
}

function ScoreRing({ score }) {
  const r = 20; const c = 2 * Math.PI * r;
  return (
    <svg className="ring" viewBox="0 0 50 50" role="img" aria-label={`Score ${score} out of 100`}>
      <circle cx="25" cy="25" r={r} fill="none" stroke="var(--line)" strokeWidth="5" />
      <circle cx="25" cy="25" r={r} fill="none" stroke="var(--teal)" strokeWidth="5" strokeDasharray={`${(c * score) / 100} ${c}`} transform="rotate(-90 25 25)" strokeLinecap="round" />
      <text x="25" y="29" textAnchor="middle">{score}</text>
    </svg>
  );
}

function StayCard({ row, f, rank, saved, toggleSave, inCompare, toggleCompare, open, nearMiss, relax }) {
  const { stay, score, parts, cost } = row;
  const ex = explain(row, f);
  return (
    <article className={`card ${rank === 1 && !nearMiss ? 'toppick' : ''}`}>
      <div className="cardart" onClick={() => open(stay.id)}>
        <Postcard city={stay.city} seed={stay.id.length + stay.price} label={stay.name} />
        <span className="badge">{nearMiss ? 'Close call' : rank === 1 ? '★ Top pick' : `#${rank}`}</span>
        <button className={`heart ${saved ? 'on' : ''}`} onClick={(e) => { e.stopPropagation(); toggleSave(stay.id); }} aria-label={saved ? 'Remove from saved' : 'Save'}>{saved ? '♥' : '♡'}</button>
      </div>
      <div className="cardbody">
        <div className="cardhead">
          <div>
            <p className="where">{stay.area} · {cityName(stay.city)} · {typeName(stay.type)}</p>
            <h3 onClick={() => open(stay.id)}>{stay.name}</h3>
            <p className="facts">Sleeps {stay.sleeps}{stay.pets ? ' · Pet-friendly' : ''}{stay.kids ? ' · Family-friendly' : ''}</p>
          </div>
          {!nearMiss && <ScoreRing score={score} />}
        </div>
        {nearMiss && (
          <div className="gap">
            <span>Misses one rule: <b>{row.fails[0].gap}</b></span>
            <button className="small ghost" onClick={() => relax(row.fails[0])}>Relax this rule</button>
          </div>
        )}
        <div className="money">
          <div><b>{inr(stay.price)}</b><span>/night</span></div>
          <div><b>{inr(cost.total)}</b><span>for {cost.nights} night{cost.nights > 1 ? 's' : ''}</span></div>
          {cost.adults > 1 && <div><b>{inr(cost.perAdult)}</b><span>per adult</span></div>}
        </div>
        <div className="reasons">
          <ul className="why">{ex.why.map((w) => <li key={w}>{w}</li>)}</ul>
          {ex.consider.length > 0 && <ul className="consider">{ex.consider.map((w) => <li key={w}>{w}</li>)}</ul>}
        </div>
        {!nearMiss && (
          <details className="breakdown">
            <summary>How {score} was worked out</summary>
            {parts.map((p) => (
              <div key={p.key} className="bar">
                <span>{p.label}</span>
                <span className="track"><span style={{ width: `${(p.pts / p.max) * 100}%` }} /></span>
                <span>{p.pts}/{p.max}</span>
              </div>
            ))}
          </details>
        )}
        <div className="cardactions">
          <button className="ghost small" onClick={() => open(stay.id)}>Details</button>
          {!nearMiss && <label className="cmp"><input type="checkbox" checked={inCompare} onChange={() => toggleCompare(stay.id)} /> Compare</label>}
        </div>
      </div>
    </article>
  );
}

function Results({ f, setF, saved, toggleSave, compare, toggleCompare, open, edit }) {
  const [sort, setSort] = useState('best');
  const [copied, setCopied] = useState(false);
  const { matches, near, funnel } = useMemo(() => rankStays(f), [f]);
  const list = useMemo(() => {
    const l = [...matches];
    if (sort === 'price') l.sort((a, b) => a.stay.price - b.stay.price);
    return l;
  }, [matches, sort]);
  const toggleCmp = (id) => { if (compare.includes(id) || compare.length < 3) toggleCompare(id); };
  const relax = (fail) => setF((x) => {
    if (fail.rule === 'budget') {
      const nightly = perNightBudget(x) + fail.over;
      return x.budgetMode === 'total' && x.nights ? { ...x, budget: nightly * x.nights } : { ...x, budget: nightly };
    }
    if (fail.rule.startsWith('must:')) return { ...x, must: x.must.filter((m) => m !== fail.amenity), nice: [...x.nice, fail.amenity] };
    if (fail.rule === 'pets') return { ...x, pets: false };
    if (fail.rule === 'kids') return { ...x, kids: 0 };
    return x;
  });
  const share = async () => {
    const url = window.location.href;
    const top = list.slice(0, 3).map((r, i) => `${i + 1}. ${r.stay.name}, ${inr(r.stay.price)}/night`).join('\n');
    const msg = `My ${cityName(f.destination)} stay shortlist on Thikana:\n${top}\n${url}`;
    if (navigator.share) { try { await navigator.share({ title: 'Thikana shortlist', text: msg }); return; } catch { /* closed or blocked */ } }
    try { await navigator.clipboard.writeText(msg); setCopied(true); } catch { setCopied(false); }
    setTimeout(() => setCopied(false), 2000);
  };
  const guests = guestsOf(f);
  const nightly = perNightBudget(f);
  const summary = [cityName(f.destination), guests ? `${guests} guest${guests > 1 ? 's' : ''}` : '', f.nights ? `${f.nights} night${f.nights > 1 ? 's' : ''}` : '', nightly ? `up to ${inr(nightly)}/night` : 'any budget', ...f.must.map((m) => `${AMENITIES[m]} (must)`), f.pets ? 'with pet' : ''].filter(Boolean).join(' · ');
  return (
    <main className="results">
      <div className="reshead">
        <div>
          <p className="kicker">Step 3 of 3</p>
          <h1>{matches.length ? `${matches.length} stay${matches.length > 1 ? 's' : ''} fit everything` : 'No exact match yet'}</h1>
          <p className="summary">{summary} <button className="link" onClick={edit}>Change</button></p>
        </div>
        <div className="resctl">
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
            <option value="best">Best fit first</option>
            <option value="price">Lowest price first</option>
          </select>
          <button className="ghost" onClick={share}>{copied ? 'Copied ✓' : 'Share shortlist'}</button>
        </div>
      </div>

      <p className="notdata">This dataset has no {NOT_IN_DATA.join(', ')}. Check those with the stay before you book.</p>
      <ol className="funnel" aria-label="How the list was narrowed">
        {funnel.map((s) => <li key={s.label}><b>{s.n}</b> {s.label}</li>)}
      </ol>

      {list.length > 0 && list[0].score < 60 && (
        <p className="weak">These fit your rules, but none has most of what you’d like. {near.length ? 'The close calls below may be worth a small stretch.' : 'Loosen a nice-to-have or the budget to see more.'}</p>
      )}
      {list.length > 0 && (
        <div className="cards">
          {list.map((row, i) => (
            <StayCard key={row.stay.id} row={row} f={f} rank={i + 1} saved={saved.includes(row.stay.id)} toggleSave={toggleSave}
              inCompare={compare.includes(row.stay.id)} toggleCompare={toggleCmp} open={open} />
          ))}
        </div>
      )}

      {near.length > 0 && (
        <section className="nearwrap">
          <h2>Close calls</h2>
          <p className="muted">Each misses exactly one of your rules. Tap “Relax this rule” to bring it in.</p>
          <div className="cards">
            {near.map((row) => (
              <StayCard key={row.stay.id} row={row} f={f} nearMiss relax={relax} saved={saved.includes(row.stay.id)} toggleSave={toggleSave} open={open} />
            ))}
          </div>
        </section>
      )}

      {!list.length && !near.length && (
        <div className="empty">
          <h2>Nothing close enough</h2>
          <p>Your rules rule out every stay in {cityName(f.destination)}. Try a higher budget, fewer must-haves, or another place.</p>
          <button className="primary" onClick={edit}>Change filters</button>
        </div>
      )}
    </main>
  );
}

function Modal({ title, close, children, wide }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && close();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [close]);
  return (
    <div className="scrim" onClick={close}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <button className="x" onClick={close} aria-label="Close">×</button>
        {children}
      </div>
    </div>
  );
}

function Detail({ stay, f, close, saved, toggleSave }) {
  const [nights, setNights] = useState(Math.max(1, f.nights || 1));
  if (!stay) return null;
  const adults = Math.max(1, f.adults || 1);
  return (
    <Modal title={stay.name} close={close}>
      <Postcard city={stay.city} seed={stay.id.length + stay.price} height={190} label={stay.name} />
      <div className="detail">
        <p className="where">{stay.area} · {cityName(stay.city)} · {typeName(stay.type)} · ID {stay.id}</p>
        <h2>{stay.name}</h2>
        <div className="amen">
          {Object.entries(AMENITIES).map(([k, v]) => <span key={k} className={stay.amenities.includes(k) ? 'yes' : 'no'}>{stay.amenities.includes(k) ? '✓' : '–'} {v}</span>)}
          <span className={stay.pets ? 'yes' : 'no'}>{stay.pets ? '✓' : '–'} Pet-friendly</span>
          <span className={stay.kids ? 'yes' : 'no'}>{stay.kids ? '✓' : '–'} Family-friendly</span>
        </div>
        <h3>Not in the dataset</h3>
        <p className="muted small">{NOT_IN_DATA.join(', ')}. Ask the stay before booking.</p>
        <h3>Price check</h3>
        <div className="calc">
          <Stepper label="Nights" value={nights} set={(v) => setNights(Math.max(1, v))} min={1} max={30} />
          <div><span className="flabel">Total</span><b>{inr(stay.price * nights)}</b></div>
          <div><span className="flabel">Per adult ({adults})</span><b>{inr((stay.price * nights) / adults)}</b></div>
        </div>
        <p className="muted small">Sleeps {stay.sleeps}. Fictional price from the class dataset, {DATASET.priceUnit}; real prices, taxes and availability will differ.</p>
        <div className="actions">
          <button className={saved ? 'ghost' : 'primary'} onClick={toggleSave}>{saved ? '♥ Saved' : '♡ Save this stay'}</button>
        </div>
      </div>
    </Modal>
  );
}

function Saved({ ids, f, close, open, remove }) {
  const stays = ids.map((id) => STAYS.find((s) => s.id === id)).filter(Boolean);
  return (
    <Modal title="Saved stays" close={close}>
      <div className="detail">
        <h2>Saved stays</h2>
        {!stays.length && <p className="muted">Tap ♡ on any stay to keep it here. Saved on this device only.</p>}
        <ul className="savedlist">
          {stays.map((s) => (
            <li key={s.id}>
              <button className="link" onClick={() => open(s.id)}>{s.name}</button>
              <span>{cityName(s.city)} · {inr(s.price)}/night{f.nights ? ` · ${inr(s.price * f.nights)} for ${f.nights}` : ''}</span>
              <button className="small ghost" onClick={() => remove(s.id)}>Remove</button>
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}

function Compare({ ids, f, close }) {
  const stays = ids.map((id) => STAYS.find((s) => s.id === id)).filter(Boolean);
  const nights = Math.max(1, f.nights || 1);
  const rows = [
    ['Per night', (s) => inr(s.price)],
    [`Total, ${nights} night${nights > 1 ? 's' : ''}`, (s) => inr(s.price * nights)],
    ['Sleeps', (s) => `${s.sleeps}`],
    ['Type', (s) => typeName(s.type)],
    ['Area', (s) => s.area],
    ...Object.entries(AMENITIES).map(([k, v]) => [v, (s) => (s.amenities.includes(k) ? '✓' : '–')]),
    ['Pet-friendly', (s) => (s.pets ? '✓' : '–')],
    ['Family-friendly', (s) => (s.kids ? '✓' : '–')],
  ];
  return (
    <Modal title="Compare stays" close={close} wide>
      <div className="detail">
        <h2>Side by side</h2>
        <div className="tablewrap">
          <table className="cmptable">
            <thead><tr><th />{stays.map((s) => <th key={s.id}>{s.name}</th>)}</tr></thead>
            <tbody>{rows.map(([label, fn]) => <tr key={label}><th>{label}</th>{stays.map((s) => <td key={s.id}>{fn(s)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </div>
    </Modal>
  );
}
