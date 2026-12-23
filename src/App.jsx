import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DESTINATIONS, AMENITIES, STAYS, DATASET, NOT_IN_DATA, TYPES } from './data/stays.js';
import { PHOTO_POOL, PHOTO_CREDITS, photosFor } from './data/photos.js';
import { parseTrip, emptyFilters, guestsOf, perNightBudget } from './lib/parse.js';
import { rankStays, explain, inr, cityName, typeName, checklist } from './lib/rank.js';
import { travel, fmtHours, ORIGINS } from './lib/travel.js';
import { encodeTrip, decodeTrip } from './lib/share.js';
import { useAiExplain } from './lib/ai.js';
import Photo from './components/Photo.jsx';
import Gallery from './components/Gallery.jsx';
import MapView from './components/MapView.jsx';
import BgVideo from './components/BgVideo.jsx';
import { CLIP_CREDIT } from './lib/clips.js';
import Walkthrough from './components/Walkthrough.jsx';
import Counter from './components/Counter.jsx';
import './App.css';

const EXAMPLES = [
  'Hum 2 log aur ek bacha, Goa jaana hai 10 Jan se 13 Jan, total budget 15k, beach ke paas, breakfast chahiye',
  'Me and my wife, Coorg for the weekend, under ₹4,500 a night, lake view would be nice',
  'Solo work trip to Bangalore for 3 nights, need wifi and a desk, max 4k',
  'Group of 6 going to Goa for 2 nights with our dog, want a pool, budget 12k total',
];
const MODE_ICON = { flight: '✈', car: '🚗', bike: '🏍' };
const DEMO = { ...emptyFilters(), destination: 'goa', adults: 2, kids: 1, nights: 3, budget: 15000, budgetMode: 'total', must: ['beach'] };

function useLocalList(key) {
  const [list, setList] = useState(() => { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; } });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(list)); } catch { /* storage blocked */ } }, [key, list]);
  const toggle = (id) => setList((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  return [list, toggle, setList];
}

// Quick filters used on the home page strip and the Explore page.
const CITY_CHIPS = [['', 'All'], ['goa', 'Goa'], ['bangalore', 'Bangalore'], ['coorg', 'Coorg']];
const QUICK = [
  ['pool', '🏊 Pool', (s) => s.amenities.includes('pool')],
  ['beach', '🏖 Beach nearby', (s) => s.amenities.includes('beach')],
  ['pets', '🐾 Pet-friendly', (s) => s.pets],
  ['family', '👨‍👩‍👧 Family', (s) => s.kids],
  ['under3k', 'Under ₹3,000', (s) => s.price < 3000],
  ['group', 'Sleeps 5+', (s) => s.sleeps >= 5],
];
const filterStays = ({ city, tags }) => STAYS.filter((s) => (!city || s.city === city) && tags.every((t) => QUICK.find((q) => q[0] === t)?.[2](s)));
const param = (k) => (typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get(k));
const stayLink = (id) => `${window.location.origin}/s/${id}`;

const sharedTrip = () => {
  if (typeof window === 'undefined') return null;
  const t = new URLSearchParams(window.location.search).get('trip');
  return t ? decodeTrip(t) : null;
};

export default function App() {
  const [initial] = useState(sharedTrip);
  const [step, setStep] = useState(initial ? 'results' : param('explore') !== null ? 'explore' : 'home');
  const [ex, setEx] = useState(() => ({ city: DESTINATIONS.some((d) => d.id === param('explore')) ? param('explore') : '', tags: [] }));
  const [text, setText] = useState('');
  const [read, setRead] = useState({ notes: [], unsupported: [], uncoveredPlace: '' });
  const [f, setF] = useState(() => initial || emptyFilters());
  const [saved, toggleSave] = useLocalList('thikana-saved');
  const [compare, toggleCompare, setCompare] = useLocalList('thikana-compare');
  const [detail, setDetail] = useState(() => (STAYS.some((s) => s.id === param('stay')) ? param('stay') : null));
  const pending = useRef(null);
  const [panel, setPanel] = useState(null);
  const [origin, setOrigin] = useState(null); // { name, at }

  useEffect(() => {
    const id = pending.current;
    pending.current = null;
    if (!id) { window.scrollTo({ top: 0 }); return; }
    requestAnimationFrame(() => {
      const el = document.getElementById(id);
      el?.scrollIntoView({ behavior: 'smooth', block: id === 'plan' ? 'center' : 'start' });
      if (id === 'plan') el?.querySelector('textarea')?.focus({ preventScroll: true });
    });
  }, [step]);
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (step === 'results') url.searchParams.set('trip', encodeTrip(f)); else url.searchParams.delete('trip');
      if (step === 'explore') url.searchParams.set('explore', ex.city || ''); else url.searchParams.delete('explore');
      if (detail) url.searchParams.set('stay', detail); else url.searchParams.delete('stay');
      window.history.replaceState(null, '', url);
    } catch { /* host blocks URL changes */ }
  }, [step, f, ex.city, detail]);

  const goSection = (id) => {
    if (step === 'home') {
      const el = document.getElementById(id);
      el?.scrollIntoView({ behavior: 'smooth', block: id === 'plan' ? 'center' : 'start' });
      if (id === 'plan') el?.querySelector('textarea')?.focus({ preventScroll: true });
      return;
    }
    pending.current = id;
    setStep('home');
  };
  const browse = (city = '') => { setEx({ city, tags: [] }); setStep('explore'); };

  const go = (sentence) => {
    const r = parseTrip(sentence);
    setText(sentence);
    setRead({ notes: r.notes, unsupported: r.unsupported, uncoveredPlace: r.uncoveredPlace });
    setF(r.filters);
    setStep('confirm');
  };
  const pick = (d) => { setDetail(null); setF({ ...emptyFilters(), destination: d }); setRead({ notes: [], unsupported: [], uncoveredPlace: '' }); setText(''); setStep('confirm'); };
  const canConfirm = !!(text || f.destination);
  const inFlow = step === 'confirm' || step === 'results';
  const tileProps = { saved, toggleSave, compare, toggleCompare, open: setDetail };

  return (
    <div className="app">
      <header className="topbar">
        <button className="brand" onClick={() => setStep('home')} aria-label="ThikanawithAI home"><span className="logo" aria-hidden>ठि</span><span>Thikana<em>withAI</em></span></button>
        <nav className="mainnav" aria-label="Main">
          <button className={step === 'explore' ? 'on' : ''} onClick={() => browse(ex.city)}>Explore stays</button>
          <button onClick={() => goSection('destinations')}>Destinations</button>
          <button onClick={() => goSection('how')}>How it works</button>
        </nav>
        <div className="topright">
          <button className="savedbtn" onClick={() => setPanel('saved')}><span aria-hidden>♥</span> Saved <b>{saved.length}</b></button>
          <button className="primary small plan" onClick={() => goSection('plan')}>Plan my trip</button>
        </div>
      </header>
      {inFlow && (
        <nav className="progress" aria-label="Trip steps">
          <button className="done" onClick={() => goSection('plan')}><span>1</span> Tell</button>
          <i aria-hidden />
          <button className={step === 'confirm' ? 'on' : 'done'} disabled={!canConfirm} onClick={() => setStep('confirm')}><span>2</span> Check</button>
          <i aria-hidden />
          <button className={step === 'results' ? 'on' : ''} disabled={!f.destination} onClick={() => setStep('results')}><span>3</span> Choose</button>
        </nav>
      )}

      {step === 'home' && <Home text={text} setText={setText} go={go} pick={pick} browse={browse} tileProps={tileProps} />}
      {step === 'explore' && <Explore ex={ex} setEx={setEx} tileProps={tileProps} plan={pick} />}
      {step === 'confirm' && <Confirm text={text} read={read} f={f} setF={setF} back={() => setStep('home')} next={() => setStep('results')} />}
      {step === 'results' && (
        <Results f={f} setF={setF} saved={saved} toggleSave={toggleSave} compare={compare} toggleCompare={toggleCompare}
          open={setDetail} edit={() => setStep('confirm')} origin={origin} setOrigin={setOrigin} />
      )}

      {compare.length > 0 && (step === 'results' || step === 'explore') && (
        <div className="comparebar">
          <span>{compare.length} of 3 picked</span>
          <button className="ghost small" onClick={() => setCompare([])}>Clear</button>
          <button className="primary small" disabled={compare.length < 2} onClick={() => setPanel('compare')}>Compare side by side</button>
        </div>
      )}
      {detail && <StayPage stay={STAYS.find((s) => s.id === detail)} f={f} origin={origin} close={() => setDetail(null)} saved={saved.includes(detail)} toggleSave={() => toggleSave(detail)} plan={pick} />}
      {panel === 'saved' && <Saved ids={saved} f={f} close={() => setPanel(null)} open={(id) => { setPanel(null); setDetail(id); }} remove={toggleSave} />}
      {panel === 'compare' && <Compare ids={compare} f={f} origin={origin} close={() => setPanel(null)} />}

      <nav className="tabbar" aria-label="Phone menu">
        <button className={step === 'home' ? 'on' : ''} onClick={() => { setDetail(null); setPanel(null); setStep('home'); }}><span aria-hidden>⌂</span>Home</button>
        <button className={step === 'explore' ? 'on' : ''} onClick={() => { setDetail(null); setPanel(null); browse(ex.city); }}><span aria-hidden>⌕</span>Explore</button>
        <button className={panel === 'saved' ? 'on' : ''} onClick={() => { setDetail(null); setPanel('saved'); }}><span aria-hidden>♡</span>Saved{saved.length > 0 && <b>{saved.length}</b>}</button>
        <button className={panel === 'compare' ? 'on' : ''} onClick={() => { setDetail(null); setPanel('compare'); }}><span aria-hidden>⇄</span>Compare{compare.length > 0 && <b>{compare.length}</b>}</button>
      </nav>

      <footer className="foot">
        <div className="footin">
          <div><b className="brand small"><span className="logo" aria-hidden>ठि</span><span>Thikana<em>withAI</em></span></b><p>Tell your trip once. Rules rank, you decide.</p></div>
          <div><p>Data: {DATASET.name} v{DATASET.version}, {STAYS.length} fictional stays, prices {DATASET.priceUnit}.</p>
            <p>Photos are representative, from Unsplash, by {PHOTO_CREDITS.join(', ')}. Map © OpenStreetMap contributors.</p>
            <p>A portfolio project by Varun Kumar · <a href="./PRD.md" target="_blank" rel="noreferrer">Read the PRD</a> · <a className="lnk" href="https://www.linkedin.com/in/varun-pm01" target="_blank" rel="noreferrer">Connect on LinkedIn</a></p></div>
        </div>
      </footer>
    </div>
  );
}

/* ---------- Home ---------- */
function useVoice(setText) {
  const [listening, setListening] = useState(false);
  const [err, setErr] = useState('');
  const rec = useRef(null);
  const Speech = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
  const toggle = () => {
    if (!Speech) { setErr('Voice works in Chrome and Edge. You can type instead.'); return; }
    if (listening) { rec.current?.stop(); return; }
    try {
      const r = new Speech();
      r.lang = 'en-IN'; r.interimResults = true; r.continuous = false;
      r.onresult = (e) => setText([...e.results].map((x) => x[0].transcript).join(' '));
      r.onerror = (e) => { setErr(e.error === 'not-allowed' ? 'Microphone access is off. Allow it in the browser, or type instead.' : 'I couldn’t hear that. Try again or type.'); setListening(false); };
      r.onend = () => setListening(false);
      rec.current = r; r.start(); setListening(true); setErr('');
    } catch { setErr('Voice isn’t available here. Please type your trip.'); }
  };
  return { listening, err, toggle };
}

function Home({ text, setText, go, pick, browse, tileProps }) {
  const [fx, setFx] = useState({ city: '', tags: [] });
  const featured = useMemo(() => filterStays(fx), [fx]);
  const voice = useVoice(setText);
  const box = useRef(null);
  const walk = useRef(null);
  const demoRows = useMemo(() => rankStays(DEMO).matches, []);
  const minPrice = (id) => Math.min(...STAYS.filter((s) => s.city === id).map((s) => s.price));
  return (
    <main className="home">
      <section className="hero">
        <Photo photo={PHOTO_POOL.hero[0]} city="goa" w={2000} className="herobg" eager />
        <BgVideo className="herovideo" />
        <div className="heroshade" />
        <div className="heroin">
          <p className="eyebrow">Goa · Bangalore · Coorg · English or Hinglish</p>
          <h1>Bas trip batao.<br /><span>Sahi thikana</span> hum dhoondhenge.</h1>
          <p className="sub">Say your trip the way you’d tell a friend. ThikanawithAI shows exactly what it understood, ranks stays with rules you can check, and gives you the whole-trip cost.</p>
          <div className="herocta">
            <button className="primary lg" onClick={() => { box.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); box.current?.querySelector('textarea')?.focus(); }}>Start your trip →</button>
            <button className="glass lg" onClick={() => walk.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>▶ Watch the 30-sec replay</button>
          </div>
          <div className="heropills"><span>🎙 Speak or type</span><span>⚖ Rules rank, AI never decides</span><span>🗺 Map and travel times</span></div>
        </div>
        <p className="credit">Photo: {PHOTO_POOL.hero[0].by} / Unsplash · {CLIP_CREDIT}</p>
      </section>

      <form className="ask" id="plan" ref={box} onSubmit={(e) => { e.preventDefault(); if (text.trim()) go(text); }}>
        <label htmlFor="trip" className="sr">Describe your trip</label>
        <textarea id="trip" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Hum 4 log, Goa 10 Jan se 13 Jan, total budget 20k, pool chahiye" />
        <div className="askrow">
          <button type="button" className={`mic ${voice.listening ? 'live' : ''}`} onClick={voice.toggle} aria-pressed={voice.listening}>
            <span className="micdot" aria-hidden>🎙</span>
            <span><b>{voice.listening ? 'Listening… tap to stop' : 'Tap to speak'}</b><small>{voice.err || 'Chrome or Edge. Or just type.'}</small></span>
          </button>
          <button className="primary lg" disabled={!text.trim()}>Find my stay →</button>
        </div>
        <div className="examples"><span>Try one:</span>{EXAMPLES.map((e) => <button type="button" key={e} onClick={() => go(e)}>{e}</button>)}</div>
      </form>

      <section className="sec featured" id="featured">
        <div className="sechead">
          <div><p className="eyebrow">Featured stays</p><h2>Browse first, plan when you’re ready</h2></div>
          <button className="ghost" onClick={() => browse(fx.city)}>See all {STAYS.length} stays →</button>
        </div>
        <QuickChips value={fx} set={setFx} />
        {featured.length ? (
          <div className="strip">{featured.map((s) => <StayTile key={s.id} stay={s} {...tileProps} />)}</div>
        ) : <p className="muted">No stay matches all of those. Try removing a filter.</p>}
      </section>

      <section className="stats">
        <div><b><Counter to={STAYS.length} /></b><span>fictional stays from the class dataset</span></div>
        <div><b><Counter to={DESTINATIONS.length} /></b><span>destinations, {new Set(STAYS.map((s) => s.area)).size} areas on the map</span></div>
        <div><b><Counter to={3} /></b><span>ways to get there: flight, car, bike</span></div>
        <div><b><Counter to={0} /></b><span>rankings decided by AI. Rules rank; you decide.</span></div>
      </section>

      <section className="sec" ref={walk}>
        <p className="eyebrow">See it work</p>
        <h2>One Hinglish sentence becomes a shortlist</h2>
        <p className="lead">A replay of a real run, using the same engine as the app. Turn the sound on to hear it explained.</p>
        <Walkthrough demoRows={demoRows} />
      </section>

      <section className="sec" id="how">
        <p className="eyebrow">How it works</p>
        <h2>Three steps, under a minute</h2>
        <div className="how">
          <div className="howc"><span className="n">1</span><div className="mock"><span className="bubble">🎙 Hum 2 log aur ek bacha, Goa, 15k total</span></div><h3>Tell</h3><p>Speak or type the whole trip: who, where, dates, budget, must-haves.</p></div>
          <div className="howc"><span className="n">2</span><div className="mock chipsm"><span>📍 Goa</span><span>2 adults + 1 child</span><span>3 nights</span><span>₹5,000/night</span></div><h3>Check</h3><p>See every filter and assumption. Fix anything in one tap.</p></div>
          <div className="howc"><span className="n">3</span><div className="mock scorem"><span><b>100</b> Beachside Bungalow</span><span><b>87</b> Sea Breeze Villa</span></div><h3>Choose</h3><p>Ranked stays with reasons, trip totals, a map and travel times.</p></div>
        </div>
      </section>

      <section className="sec">
        <p className="eyebrow">What’s inside</p>
        <h2>Built to make the decision easy</h2>
        <div className="feats">
          {[
            ['🗣', 'Speaks your language', 'English or Hinglish: “2 log aur ek bacha”, “10 Jan se 13 Jan”, “15k total”.'],
            ['✅', 'Shows its working', 'Every filter and assumption on one screen, editable in a tap.'],
            ['⚖', 'Rules rank, not AI', 'Hard rules first, then a score out of 100 you can open and check.'],
            ['💰', 'Whole-trip cost', 'Price per night, for the trip, and per adult on every card.'],
            ['🧭', 'Close calls, no dead ends', 'Stays that miss one rule show the gap, with one-tap “Relax this rule”.'],
            ['🗺', 'Map and travel times', 'Price pins by area, plus flight, car and bike estimates from your city.'],
            ['⇄', 'Compare and share', 'Compare 3 stays side by side and share the shortlist with your group.'],
            ['🛡', 'Honest by design', 'Anything not in the data is said plainly. No invented reviews or photos claimed as real.'],
          ].map(([i, t, d]) => <div key={t} className="feat"><span className="fi" aria-hidden>{i}</span><h3>{t}</h3><p>{d}</p></div>)}
        </div>
      </section>

      <section className="sec" id="destinations">
        <p className="eyebrow">Where to</p>
        <h2>Pick a place to start</h2>
        <div className="dests">
          {DESTINATIONS.map((d) => (
            <div key={d.id} className="dest" role="button" tabIndex={0} onClick={() => browse(d.id)} onKeyDown={(e) => e.key === 'Enter' && browse(d.id)} aria-label={`See stays in ${d.name}`}>
              <Photo photo={PHOTO_POOL[d.id]?.[0]} city={d.id} w={900} />
              <div className="destin"><b>{d.name}</b><span>{d.blurb}</span><small>{STAYS.filter((s) => s.city === d.id).length} stays · from {inr(minPrice(d.id))}/night</small></div>
              <div className="destgo">
                <button className="primary small" onClick={(e) => { e.stopPropagation(); browse(d.id); }}>See stays →</button>
                <button className="glass small" onClick={(e) => { e.stopPropagation(); pick(d.id); }}>Plan a trip</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="sec">
        <p className="eyebrow">Why it’s different</p>
        <h2>Typical filter search vs ThikanawithAI</h2>
        <div className="vs">
          <div className="vsrow head"><span /><span>Typical filter search</span><span>ThikanawithAI</span></div>
          {[
            ['How you ask', 'A dozen dropdowns and sliders', 'One sentence, spoken or typed, in English or Hinglish'],
            ['Budget', 'Per night only', 'Per night or whole trip, plus cost per adult'],
            ['Must vs nice', 'One tick-box each', 'Tap once for nice-to-have, twice for must-have'],
            ['Something we don’t have', 'Ignored, or zero results', 'Listed as “not in our data”, never guessed'],
            ['Nothing matches', '“0 results”', 'Closest stays, the exact gap, and one tap to relax it'],
            ['Why this result?', 'Hidden', 'Score out of 100 with its breakdown and a ✓/✕ checklist'],
            ['Getting there', 'A straight-line distance', 'Flight, car and bike estimates with the best one marked'],
            ['Deciding with others', 'Screenshots in a chat', 'Compare 3 side by side and share one link'],
          ].map(([a, b, c]) => <div className="vsrow" key={a}><span>{a}</span><span>{b}</span><span>{c}</span></div>)}
        </div>
      </section>

      <section className="closing">
        <h2>Your trip, in one line.</h2>
        <p>Try it with your own words. It takes less time than opening three filter menus.</p>
        <div className="herocta center">
          <button className="primary lg" onClick={() => { box.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); box.current?.querySelector('textarea')?.focus(); }}>Start your trip →</button>
          <button className="ghost lg" onClick={() => browse('')}>Explore all stays</button>
        </div>
      </section>
    </main>
  );
}

/* ---------- Browse: tiles, quick filters, Explore ---------- */
function QuickChips({ value, set }) {
  const toggle = (t) => set((v) => ({ ...v, tags: v.tags.includes(t) ? v.tags.filter((x) => x !== t) : [...v.tags, t] }));
  return (
    <div className="quick" role="group" aria-label="Quick filters">
      {CITY_CHIPS.map(([id, label]) => <button key={label} className={`qchip ${value.city === id ? 'on' : ''}`} aria-pressed={value.city === id} onClick={() => set((v) => ({ ...v, city: id }))}>{label}</button>)}
      <span className="qsep" aria-hidden />
      {QUICK.map(([id, label]) => <button key={id} className={`qchip ${value.tags.includes(id) ? 'on' : ''}`} aria-pressed={value.tags.includes(id)} onClick={() => toggle(id)}>{label}</button>)}
    </div>
  );
}

function StayTile({ stay, saved, toggleSave, compare, toggleCompare, open }) {
  const isSaved = saved.includes(stay.id);
  const inCmp = compare.includes(stay.id);
  return (
    <article className="tile">
      <button className="tileimg" onClick={() => open(stay.id)} aria-label={`Open ${stay.name}`}>
        <Photo photo={photosFor(stay)[0]} city={stay.city} w={700} />
        <span className="pricetag">{inr(stay.price)}<small>/night</small></span>
        <span className="tiletype">{typeName(stay.type)}</span>
      </button>
      <button className={`heart ${isSaved ? 'on' : ''}`} onClick={() => toggleSave(stay.id)} aria-label={isSaved ? 'Remove from saved' : 'Save'}>{isSaved ? '♥' : '♡'}</button>
      <div className="tilebody">
        <p className="where">{stay.area} · {cityName(stay.city)}</p>
        <h3><button className="titlebtn" onClick={() => open(stay.id)}>{stay.name}</button></h3>
        <p className="facts">👥 Sleeps {stay.sleeps}{stay.pets ? ' · 🐾 Pets ok' : ''}{stay.kids ? ' · 👨‍👩‍👧 Family' : ''}</p>
        <div className="amchips">{stay.amenities.slice(0, 3).map((a) => <span key={a}>{AMENITIES[a]}</span>)}{stay.amenities.length > 3 && <span>+{stay.amenities.length - 3}</span>}</div>
        <div className="tileact">
          <label className="cmp"><input type="checkbox" checked={inCmp} disabled={!inCmp && compare.length >= 3} onChange={() => toggleCompare(stay.id)} /> Compare</label>
          <button className="ghost small" onClick={() => open(stay.id)}>View →</button>
        </div>
      </div>
    </article>
  );
}

function Explore({ ex, setEx, tileProps, plan }) {
  const [sort, setSort] = useState('low');
  const [view, setView] = useState('grid');
  const list = useMemo(() => {
    const l = filterStays(ex);
    if (sort === 'low') l.sort((a, b) => a.price - b.price);
    if (sort === 'high') l.sort((a, b) => b.price - a.price);
    if (sort === 'sleeps') l.sort((a, b) => b.sleeps - a.sleeps);
    return l;
  }, [ex, sort]);
  const city = DESTINATIONS.find((d) => d.id === ex.city);
  return (
    <main className="page explore">
      <div className="exhead">
        <div>
          <p className="eyebrow">Explore stays</p>
          <h1>{list.length} {list.length === 1 ? 'stay' : 'stays'}{city ? ` in ${city.name}` : placesLine(list)}</h1>
          <p className="muted">{city ? city.blurb + '.' : 'Every stay in the class dataset.'} Prices per night. Photos are representative.</p>
        </div>
        <div className="resctl">
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
            <option value="sleeps">Sleeps the most</option>
          </select>
          <div className="seg big"><button className={view === 'grid' ? 'on' : ''} onClick={() => setView('grid')}>▦ Grid</button><button className={view === 'map' ? 'on' : ''} onClick={() => setView('map')}>🗺 Map</button></div>
        </div>
      </div>
      <QuickChips value={ex} set={setEx} />
      {view === 'map' && list.length > 0 && <div className="exmap"><MapView rows={list.map((stay) => ({ stay, score: 0, cost: { total: stay.price } }))} onPick={tileProps.open} height={420} /></div>}
      {list.length ? <div className="tilegrid">{list.map((s) => <StayTile key={s.id} stay={s} {...tileProps} />)}</div>
        : <div className="empty"><b>No stay matches all of those.</b><p className="muted">Remove a filter, or plan a trip and see the closest matches with the exact gap.</p><button className="ghost" onClick={() => setEx({ city: ex.city, tags: [] })}>Clear filters</button></div>}
      <div className="planband">
        <div><b>Want these ranked for your trip?</b><span>Tell ThikanawithAI who’s going, the dates and your budget. You get a score, the whole-trip cost and travel times.</span></div>
        <button className="primary lg" onClick={() => plan(ex.city || '')}>Plan my trip{city ? ` in ${city.name}` : ''} →</button>
      </div>
    </main>
  );
}

/* ---------- Confirm ---------- */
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
  const areas = [...new Set(STAYS.filter((s) => !f.destination || s.city === f.destination).map((s) => s.area))];
  return (
    <main className="page confirm">
      <p className="eyebrow">Step 2 of 3</p>
      <h1>Here’s what I understood</h1>
      <p className="lead">Fix anything that’s off. Rules rank the stays; you make the call.</p>
      {text && <blockquote>“{text}”</blockquote>}
      {read.uncoveredPlace && <div className="alert warn"><b>We don’t cover {read.uncoveredPlace} yet.</b> This dataset has stays in {DESTINATIONS.map((d) => d.name).join(', ')}. Pick one below; I won’t guess.</div>}
      {missing.length > 0 && <div className="alert">Please add: <b>{missing.join(', ')}</b>. Results work without them, but the trip total and size check need them.</div>}

      <div className="grid">
        <label className="field"><span className="flabel">Destination</span>
          <select value={f.destination} onChange={(e) => setF((x) => ({ ...x, destination: e.target.value, area: '' }))}>
            <option value="">Choose a place</option>
            {DESTINATIONS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </label>
        <Stepper label="Adults" value={f.adults} set={(v) => set('adults', v)} />
        <Stepper label="Kids" value={f.kids} set={(v) => set('kids', v)} />
        <Stepper label="Nights" value={f.nights} set={(v) => set('nights', v)} max={30} />
        <label className="field"><span className="flabel">Check-in (optional)</span><input type="date" value={f.checkIn} onChange={(e) => set('checkIn', e.target.value)} /></label>
        <div className="field budget"><span className="flabel">Budget (₹)</span>
          <input type="number" inputMode="numeric" min="0" step="500" value={f.budget || ''} placeholder="No limit" onChange={(e) => set('budget', Math.max(0, parseInt(e.target.value || '0', 10)))} />
          <div className="seg" role="group" aria-label="Budget is for">
            <button type="button" className={f.budgetMode === 'night' ? 'on' : ''} onClick={() => set('budgetMode', 'night')}>per night</button>
            <button type="button" className={f.budgetMode === 'total' ? 'on' : ''} onClick={() => set('budgetMode', 'total')}>whole trip</button>
          </div>
          {f.budget > 0 && f.budgetMode === 'total' && f.nights > 0 && <small>= {inr(nightly)} a night for {f.nights} nights</small>}
        </div>
        <label className="field"><span className="flabel">Preferred area</span>
          <select value={f.area} onChange={(e) => set('area', e.target.value)}>
            <option value="">Any area</option>
            {areas.map((a) => <option key={a}>{a}</option>)}
          </select>
        </label>
        <label className="field"><span className="flabel">Stay type</span>
          <select value={f.types[0] || ''} onChange={(e) => set('types', e.target.value ? [e.target.value] : [])}>
            <option value="">Any type</option>
            {Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
      </div>

      <h3>Amenities <small>Tap once: nice to have (helps ranking). Twice: must-have (hard rule). Three times: off.</small></h3>
      <div className="chips">
        {Object.entries(AMENITIES).map(([k, label]) => {
          const state = f.must.includes(k) ? 'must' : f.nice.includes(k) ? 'nice' : '';
          return <button key={k} type="button" className={`chip ${state}`} onClick={() => cycle(k)} aria-pressed={!!state}>{label}{state === 'must' ? ' · must ✓' : state === 'nice' ? ' · nice' : ''}</button>;
        })}
      </div>
      <div className="chips">
        <button type="button" className={`chip ${f.pets ? 'must' : ''}`} onClick={() => set('pets', !f.pets)}>🐾 Pet-friendly required</button>
        <button type="button" className={`chip ${f.kids ? 'must' : ''}`} onClick={() => set('kids', f.kids ? 0 : 1)}>👨‍👩‍👧 Family-friendly required</button>
      </div>

      {(read.notes.length > 0 || read.unsupported.length > 0) && (
        <div className="assume"><h3>What I assumed</h3><ul>
          {read.notes.map((n) => <li key={n}>{n}</li>)}
          {read.unsupported.length > 0 && <li><b>Not in our data:</b> {read.unsupported.join(', ')}. I can’t promise these, so I’m not ranking on them. Ask the stay directly.</li>}
        </ul></div>
      )}
      <div className="actions">
        <button className="ghost" onClick={back}>← Edit what I said</button>
        <button className="primary lg" disabled={!f.destination} onClick={next}>Show stays →</button>
      </div>
    </main>
  );
}

/* ---------- Results ---------- */
function ScoreRing({ score }) {
  const r = 20; const c = 2 * Math.PI * r;
  return (
    <svg className="ring" viewBox="0 0 50 50" role="img" aria-label={`Match score ${score} out of 100`}>
      <circle cx="25" cy="25" r={r} fill="none" stroke="var(--line)" strokeWidth="5" />
      <circle cx="25" cy="25" r={r} fill="none" stroke="var(--ok)" strokeWidth="5" strokeDasharray={`${(c * score) / 100} ${c}`} transform="rotate(-90 25 25)" strokeLinecap="round" />
      <text x="25" y="29" textAnchor="middle">{score}</text>
    </svg>
  );
}

function TravelRow({ origin, stay, compact }) {
  const t = travel(origin?.at, stay);
  if (!t) return null;
  return (
    <div className={`travel ${compact ? 'compact' : ''}`}>
      {t.options.map((o) => <span key={o.mode} className={o.mode === t.best ? 'best' : ''}>{MODE_ICON[o.mode]} {fmtHours(o.hours)}{o.mode === t.best ? ' · best' : ''}</span>)}
      {!compact && <small>From {origin.name}, about {t.km.toLocaleString('en-IN')} km by road. Estimates.</small>}
    </div>
  );
}

function StayCard({ row, f, rank, saved, toggleSave, inCompare, toggleCompare, open, nearMiss, relax, ai, origin, active, setActive }) {
  const { stay, score, parts, cost } = row;
  const ex = explain(row, f);
  const aiText = ai?.[stay.id];
  const checks = checklist(stay, f);
  return (
    <article className={`card ${rank === 1 && !nearMiss ? 'toppick' : ''} ${active === stay.id ? 'active' : ''}`} onMouseEnter={() => setActive?.(stay.id)} id={`stay-${stay.id}`}>
      <Gallery photos={photosFor(stay)} city={stay.city} height={220} onOpen={() => open(stay.id)} overlay={<>
        <span className="badge">{nearMiss ? 'Close call' : rank === 1 ? '★ Best match' : `#${rank}`}</span>
        <span className="pricetag">{inr(stay.price)}<small>/night</small></span>
        <button className={`heart ${saved ? 'on' : ''}`} onClick={(e) => { e.stopPropagation(); toggleSave(stay.id); }} aria-label={saved ? 'Remove from saved' : 'Save'}>{saved ? '♥' : '♡'}</button>
      </>} />
      <div className="cardbody">
        <div className="cardhead">
          <div>
            <p className="where">{stay.area} · {cityName(stay.city)}</p>
            <h3><button className="titlebtn" onClick={() => open(stay.id)}>{stay.name}</button></h3>
            <p className="facts">👥 Sleeps {stay.sleeps} · 🏠 {typeName(stay.type)}{stay.pets ? ' · 🐾 Pets ok' : ' · 🚫 No pets'}{stay.kids ? ' · 👨‍👩‍👧 Family' : ''}</p>
          </div>
          {!nearMiss && <ScoreRing score={score} />}
        </div>
        <div className="amchips">{stay.amenities.map((a) => <span key={a} className={(f.must.includes(a) || f.nice.includes(a)) ? 'hit' : ''}>{AMENITIES[a]}</span>)}</div>
        {nearMiss && <div className="gap"><span>Misses one rule: <b>{row.fails[0].gap}</b></span><button className="small ghost" onClick={() => relax(row.fails[0])}>Relax this rule</button></div>}
        <div className="money">
          <div><b>{inr(stay.price)}</b><span>per night</span></div>
          <div><b>{inr(cost.total)}</b><span>{cost.nights} night{cost.nights > 1 ? 's' : ''} total</span></div>
          {cost.adults > 1 && <div><b>{inr(cost.perAdult)}</b><span>per adult</span></div>}
        </div>
        <TravelRow origin={origin} stay={stay} compact />
        <div className="why-box">
          <div className="whyhead"><b>Why this fits</b><span className={`tag ${aiText ? 'ai' : ''}`}>{aiText ? '✨ AI-written, checked against the data' : 'Rule-written from the data'}</span></div>
          {aiText ? <p>{aiText.why}</p> : <ul className="why">{ex.why.map((w) => <li key={w}>{w}</li>)}</ul>}
          {(aiText?.consider || ex.consider).length > 0 && (<><b className="sm">Things to consider</b><ul className="consider">{(aiText?.consider || ex.consider).map((w) => <li key={w}>{w}</li>)}</ul></>)}
        </div>
        <details className="breakdown">
          <summary>Match checklist {!nearMiss && `· how ${score} was worked out`}</summary>
          <ul className="checks">{checks.map((c) => <li key={c.label} className={c.ok ? 'ok' : c.soft ? 'soft' : 'no'}>{c.ok ? '✓' : '✕'} {c.label}</li>)}</ul>
          {!nearMiss && parts.map((p) => (
            <div key={p.key} className="bar"><span>{p.label}</span><span className="track"><span style={{ width: `${(p.pts / p.max) * 100}%` }} /></span><span>{p.pts}/{p.max}</span></div>
          ))}
        </details>
        <div className="cardactions">
          {!nearMiss ? <label className="cmp"><input type="checkbox" checked={!!inCompare} onChange={() => toggleCompare(stay.id)} /> Compare</label> : <span />}
          <button className="primary small" onClick={() => open(stay.id)}>View stay →</button>
        </div>
      </div>
    </article>
  );
}

function OriginPicker({ origin, setOrigin }) {
  const [msg, setMsg] = useState('');
  const locate = () => {
    if (!navigator.geolocation) { setMsg('Location isn’t available here. Pick your city.'); return; }
    setMsg('Finding you…');
    navigator.geolocation.getCurrentPosition(
      (p) => { setOrigin({ name: 'your location', at: [p.coords.latitude, p.coords.longitude] }); setMsg(''); },
      () => setMsg('Location is off. Pick your city instead.'), { timeout: 8000 },
    );
  };
  return (
    <div className="origin">
      <button className="ghost small" onClick={locate}>📍 Use my location</button>
      <select value={Object.keys(ORIGINS).find((k) => ORIGINS[k].name === origin?.name) || ''} onChange={(e) => setOrigin(e.target.value ? ORIGINS[e.target.value] : null)} aria-label="Travelling from">
        <option value="">Travelling from…</option>
        {Object.entries(ORIGINS).map(([k, o]) => <option key={k} value={k}>{o.name}</option>)}
      </select>
      <small>{msg || (origin ? `Showing flight, car and bike times from ${origin.name}.` : 'See flight, car and bike times.')}</small>
    </div>
  );
}

function Refine({ f, setF, maxPrice }) {
  const nightly = perNightBudget(f) || maxPrice;
  const [openR, setOpenR] = useState(false);
  const active = f.types.length + f.must.length + (f.pets ? 1 : 0) + (f.kids ? 1 : 0) + (perNightBudget(f) ? 1 : 0);
  const toggleIn = (k, v) => setF((x) => ({ ...x, [k]: x[k].includes(v) ? x[k].filter((y) => y !== v) : [...x[k], v] }));
  return (
    <aside className={`refine ${openR ? 'open' : ''}`} aria-label="Refine results">
      <h3>Refine</h3>
      <button className="reftoggle" aria-expanded={openR} onClick={() => setOpenR((o) => !o)}>
        <span>⚙ Refine{active ? ` · ${active} on` : ''}</span><span>{openR ? '▴' : '▾'}</span>
      </button>
      <div className="refbody">
      <label className="flabel" htmlFor="price">Max price per night</label>
      <input id="price" type="range" min="1500" max={maxPrice} step="100" value={Math.min(nightly, maxPrice)}
        onChange={(e) => setF((x) => ({ ...x, budget: +e.target.value === maxPrice ? 0 : +e.target.value, budgetMode: 'night' }))} />
      <p className="pv">{perNightBudget(f) ? `Up to ${inr(perNightBudget(f))}` : 'Any price'}</p>
      <span className="flabel">Stay type</span>
      <div className="chips sm">{Object.entries(TYPES).map(([k, v]) => <button key={k} className={`chip ${f.types.includes(k) ? 'must' : ''}`} onClick={() => toggleIn('types', k)}>{v}</button>)}</div>
      <span className="flabel">Needs</span>
      <div className="chips sm">
        <button className={`chip ${f.pets ? 'must' : ''}`} onClick={() => setF((x) => ({ ...x, pets: !x.pets }))}>🐾 Pets ok</button>
        <button className={`chip ${f.kids ? 'must' : ''}`} onClick={() => setF((x) => ({ ...x, kids: x.kids ? 0 : 1 }))}>👨‍👩‍👧 Family-friendly</button>
      </div>
      <span className="flabel">Must have</span>
      <div className="chips sm">{Object.entries(AMENITIES).map(([k, v]) => <button key={k} className={`chip ${f.must.includes(k) ? 'must' : ''}`} onClick={() => setF((x) => ({ ...x, must: x.must.includes(k) ? x.must.filter((m) => m !== k) : [...x.must, k], nice: x.nice.filter((m) => m !== k) }))}>{v}</button>)}</div>
      <button className="ghost small" onClick={() => setF((x) => ({ ...x, types: [], pets: false, must: [], budget: 0 }))}>↺ Reset filters</button>
      </div>
    </aside>
  );
}

function Results({ f, setF, saved, toggleSave, compare, toggleCompare, open, edit, origin, setOrigin }) {
  const [sort, setSort] = useState('best');
  const [view, setView] = useState('list');
  const [copied, setCopied] = useState(false);
  const [active, setActive] = useState(null);
  const { matches, near, funnel } = useMemo(() => rankStays(f), [f]);
  const list = useMemo(() => {
    const l = [...matches];
    if (sort === 'price') l.sort((a, b) => a.stay.price - b.stay.price);
    if (sort === 'total') l.sort((a, b) => a.cost.total - b.cost.total);
    if (sort === 'time' && origin) l.sort((a, b) => Math.min(...travel(origin.at, a.stay).options.map((o) => o.hours)) - Math.min(...travel(origin.at, b.stay).options.map((o) => o.hours)));
    return l;
  }, [matches, sort, origin]);
  const nightly = perNightBudget(f);
  const trip = useMemo(() => ({ destination: cityName(f.destination), adults: f.adults, kids: f.kids, nights: f.nights, perNight: nightly, must: f.must, nice: f.nice, pets: f.pets }), [f, nightly]);
  const ai = useAiExplain(list, trip);
  const toggleCmp = (id) => { if (compare.includes(id) || compare.length < 3) toggleCompare(id); };
  const relax = (fail) => setF((x) => {
    if (fail.rule === 'budget') { const n = perNightBudget(x) + fail.over; return x.budgetMode === 'total' && x.nights ? { ...x, budget: n * x.nights } : { ...x, budget: n }; }
    if (fail.rule.startsWith('must:')) return { ...x, must: x.must.filter((m) => m !== fail.amenity), nice: [...x.nice, fail.amenity] };
    if (fail.rule === 'pets') return { ...x, pets: false };
    if (fail.rule === 'kids') return { ...x, kids: 0 };
    if (fail.rule === 'type') return { ...x, types: [] };
    if (fail.rule === 'capacity') return x;
    return x;
  });
  const share = async () => {
    const url = window.location.href;
    const top = list.slice(0, 3).map((r, i) => `${i + 1}. ${r.stay.name}, ${r.stay.area}: ${inr(r.stay.price)}/night`).join('\n');
    const msg = `My ${cityName(f.destination)} stay shortlist on ThikanawithAI:\n${top}\n${url}`;
    if (navigator.share) { try { await navigator.share({ title: 'ThikanawithAI shortlist', text: msg }); return; } catch { /* closed */ } }
    try { await navigator.clipboard.writeText(msg); setCopied(true); } catch { setCopied(false); }
    setTimeout(() => setCopied(false), 2000);
  };
  const guests = guestsOf(f);
  const hidden = funnel[0].n - matches.length;
  const pick = useCallback((id) => { setActive(id); document.getElementById(`stay-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, []);
  const summary = [cityName(f.destination), guests ? `${guests} guest${guests > 1 ? 's' : ''}` : '', f.nights ? `${f.nights} night${f.nights > 1 ? 's' : ''}` : '', nightly ? `≤ ${inr(nightly)}/night` : 'any budget', f.area ? `near ${f.area}` : '', ...f.must.map((m) => `${AMENITIES[m]} (must)`), f.pets ? 'with pet' : ''].filter(Boolean).join(' · ');
  const maxPrice = Math.max(...STAYS.map((s) => s.price));
  return (
    <main className="page results">
      <div className="reshead">
        <div>
          <p className="eyebrow">Step 3 of 3</p>
          <h1>{matches.length ? `${matches.length} stay${matches.length > 1 ? 's' : ''} fit everything` : 'No exact match yet'}</h1>
          <p className="summary">{summary} · {hidden} hidden <button className="link" onClick={edit}>Change filters</button></p>
        </div>
        <div className="resctl">
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
            <option value="best">Best match</option>
            <option value="price">Lowest price per night</option>
            <option value="total">Lowest trip total</option>
            {origin && <option value="time">Quickest to reach</option>}
          </select>
          <div className="seg big"><button className={view === 'list' ? 'on' : ''} onClick={() => setView('list')}>☰ List</button><button className={view === 'map' ? 'on' : ''} onClick={() => setView('map')}>🗺 Map</button></div>
          <button className="ghost" onClick={share}>{copied ? 'Copied ✓' : '↗ Share'}</button>
        </div>
      </div>
      <div className="toolrow">
        <ol className="funnel" aria-label="How the list was narrowed">{funnel.map((s) => <li key={s.label}><b>{s.n}</b> {s.label}</li>)}</ol>
        <OriginPicker origin={origin} setOrigin={setOrigin} />
      </div>
      <p className="notdata">Not in this dataset: {NOT_IN_DATA.join(', ')}. Photos are representative. Check details with the stay before you book.</p>

      <div className={`reslayout ${view}`}>
        <Refine f={f} setF={setF} maxPrice={maxPrice} />
        <div className="reslist">
          {list.length > 0 && list[0].score < 60 && <p className="weak">These fit your rules, but none has most of what you’d like. {near.length ? 'The close calls below may be worth a small stretch.' : 'Loosen a nice-to-have or the budget to see more.'}</p>}
          <div className="cards">
            {list.map((row, i) => (
              <StayCard key={row.stay.id} row={row} f={f} rank={i + 1} saved={saved.includes(row.stay.id)} toggleSave={toggleSave} inCompare={compare.includes(row.stay.id)} toggleCompare={toggleCmp}
                open={open} ai={ai} origin={origin} active={active} setActive={setActive} />
            ))}
          </div>
          {near.length > 0 && (
            <section className="nearwrap">
              <h2>Close calls</h2>
              <p className="muted">Each misses exactly one of your rules. Tap “Relax this rule” to bring it in.</p>
              <div className="cards">{near.map((row) => <StayCard key={row.stay.id} row={row} f={f} nearMiss relax={relax} saved={saved.includes(row.stay.id)} toggleSave={toggleSave} open={open} origin={origin} active={active} setActive={setActive} />)}</div>
            </section>
          )}
          {!list.length && !near.length && (
            <div className="empty"><h2>Nothing close enough</h2><p>Your rules rule out every stay in {cityName(f.destination)}. Try a higher budget, fewer must-haves, or another place.</p><button className="primary" onClick={edit}>Change filters</button></div>
          )}
        </div>
        <div className="resmap">
          <MapView rows={list} near={near} active={active} onPick={pick} height="100%" />
          <p className="mapnote">Pins sit at each area’s centre; the dataset has no exact addresses. Gold pins are close calls.</p>
        </div>
      </div>
    </main>
  );
}

/* ---------- Stay page, Saved, Compare ---------- */
function placesLine(list) {
  const names = DESTINATIONS.filter((d) => list.some((s) => s.city === d.id)).map((d) => d.name);
  if (!names.length) return '';
  if (names.length === 1) return ` in ${names[0]}`;
  return ` across ${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

function Modal({ title, close, children, wide }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && close();
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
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

function StayPage({ stay, f, origin, close, saved, toggleSave, plan }) {
  const [nights, setNights] = useState(Math.max(1, f.nights || 1));
  const [guests, setGuests] = useState(Math.max(1, guestsOf(f) || 1));
  const [shareMsg, setShareMsg] = useState('');
  if (!stay) return null;
  const link = stayLink(stay.id);
  const shareText = `${stay.name}, ${stay.area} · ${inr(stay.price)}/night on ThikanawithAI`;
  const share = async () => {
    if (navigator.share) { try { await navigator.share({ title: stay.name, text: shareText, url: link }); return; } catch { /* closed */ } }
    try { await navigator.clipboard.writeText(link); setShareMsg('Link copied'); } catch { setShareMsg(link); }
    setTimeout(() => setShareMsg(''), 2500);
  };
  const checks = checklist(stay, f);
  const photos = photosFor(stay);
  const total = stay.price * nights;
  const fits = guests <= stay.sleeps;
  return (
    <Modal title={stay.name} close={close} wide>
      <Gallery photos={photos} city={stay.city} height={360} big />
      <div className="detail">
        <div className="dhead">
          <div><p className="where">{stay.area} · {cityName(stay.city)} · {typeName(stay.type)} · ID {stay.id}</p><h2>{stay.name}</h2>
            <p className="facts">👥 Sleeps {stay.sleeps} · {stay.pets ? '🐾 Pet-friendly' : '🚫 No pets'} · {stay.kids ? '👨‍👩‍👧 Family-friendly' : 'Not marked family-friendly'}</p></div>
          <div className="dbtns">
            <button className={saved ? 'ghost' : 'primary'} onClick={toggleSave}>{saved ? '♥ Saved' : '♡ Save'}</button>
            <button className="ghost" onClick={share}>↗ Share</button>
            <a className="ghost wa" href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${link}`)}`} target="_blank" rel="noreferrer">WhatsApp</a>
          </div>
        </div>
        {shareMsg && <p className="sharemsg" role="status">{shareMsg}</p>}
        <div className="dgrid">
          <div>
            <h3>Amenities</h3>
            <div className="amen">{Object.entries(AMENITIES).map(([k, v]) => <span key={k} className={stay.amenities.includes(k) ? 'yes' : 'no'}>{stay.amenities.includes(k) ? '✓' : '–'} {v}</span>)}</div>
            <h3>Your checklist</h3>
            {checks.length ? <ul className="checks">{checks.map((c) => <li key={c.label} className={c.ok ? 'ok' : c.soft ? 'soft' : 'no'}>{c.ok ? '✓' : '✕'} {c.label}</li>)}</ul>
              : <div className="planmini"><p className="muted small">Plan a trip to see how this stay fits your group, dates and budget.</p><button className="primary small" onClick={() => { close(); plan(stay.city); }}>Plan a trip in {cityName(stay.city)} →</button></div>}
            <h3>Getting there</h3>
            {origin ? <TravelRow origin={origin} stay={stay} /> : <p className="muted small">Pick “Travelling from” on the results page to see flight, car and bike times.</p>}
            <h3>Not in the dataset</h3>
            <p className="muted small">{NOT_IN_DATA.join(', ')}. Ask the stay before booking. Photos are representative.</p>
          </div>
          <div>
            <div className="calc">
              <h3>Price check</h3>
              <Stepper label="Nights" value={nights} set={(v) => setNights(Math.max(1, v))} min={1} max={30} />
              <Stepper label="Guests" value={guests} set={(v) => setGuests(Math.max(1, v))} min={1} max={20} />
              <div className="calcrow"><span>{inr(stay.price)} × {nights} night{nights > 1 ? 's' : ''}</span><b>{inr(total)}</b></div>
              <div className="calcrow"><span>Per guest</span><b>{inr(total / guests)}</b></div>
              {!fits && <p className="warnline">Sleeps {stay.sleeps}; you are {guests}.</p>}
              <p className="muted small">Fictional class-dataset price, before taxes.</p>
            </div>
            <div className="minimap"><MapView rows={[{ stay, score: 0, cost: { total } }]} height={220} /></div>
          </div>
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
              <Photo photo={photosFor(s)[0]} city={s.city} w={300} className="thumb" />
              <div><button className="link" onClick={() => open(s.id)}>{s.name}</button><span>{s.area} · {inr(s.price)}/night{f.nights ? ` · ${inr(s.price * f.nights)} for ${f.nights}` : ''}</span></div>
              <button className="small ghost" onClick={() => remove(s.id)}>Remove</button>
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}

function Compare({ ids, f, origin, close }) {
  const stays = ids.map((id) => STAYS.find((s) => s.id === id)).filter(Boolean);
  const nights = Math.max(1, f.nights || 1);
  const rows = [
    ['Per night', (s) => inr(s.price)],
    [`Total, ${nights} night${nights > 1 ? 's' : ''}`, (s) => inr(s.price * nights)],
    ['Sleeps', (s) => `${s.sleeps}`],
    ['Type', (s) => typeName(s.type)],
    ['Area', (s) => s.area],
    ...(origin ? [[`Fastest from ${origin.name}`, (s) => { const t = travel(origin.at, s); const b = t.options.find((o) => o.mode === t.best); return `${MODE_ICON[b.mode]} ${fmtHours(b.hours)}`; }]] : []),
    ...Object.entries(AMENITIES).map(([k, v]) => [v, (s) => (s.amenities.includes(k) ? '✓' : '–')]),
    ['Pet-friendly', (s) => (s.pets ? '✓' : '–')],
    ['Family-friendly', (s) => (s.kids ? '✓' : '–')],
  ];
  return (
    <Modal title="Compare stays" close={close} wide>
      <div className="detail">
        <h2>Side by side</h2>
        {stays.length < 2 ? <p className="muted">Tick “Compare” on 2 or 3 stays, in Explore or your results, to see them side by side here.</p> : <div className="tablewrap"><table className="cmptable">
          <thead><tr><th />{stays.map((s) => <th key={s.id}><Photo photo={photosFor(s)[0]} city={s.city} w={300} className="cmpimg" />{s.name}</th>)}</tr></thead>
          <tbody>{rows.map(([label, fn]) => <tr key={label}><th>{label}</th>{stays.map((s) => <td key={s.id}>{fn(s)}</td>)}</tr>)}</tbody>
        </table></div>}
      </div>
    </Modal>
  );
}
