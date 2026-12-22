// Rules rank: hard filters first, then a transparent score out of 100.
import { STAYS, TYPES, HAS, MISSING } from '../data/stays.js';
import { guestsOf, perNightBudget } from './parse.js';

const inr = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
export { inr };

// Score weights. Each part only counts when the traveller asked for it, so a perfect fit is 100.
export const WEIGHTS = { budget: 35, nice: 35, mood: 15, flexible: 5, central: 10 };

export function capacityOf(stay) { return stay.sleeps + (stay.extraBed ? 1 : 0); }

// Returns the list of hard rules a stay fails, each with a plain-words gap.
export function checkRules(stay, f) {
  const fails = [];
  const guests = guestsOf(f);
  const nightly = perNightBudget(f);
  if (guests && capacityOf(stay) < guests) fails.push({ rule: 'capacity', gap: `Sleeps ${capacityOf(stay)}, you are ${guests}` });
  if (nightly && stay.price > nightly) fails.push({ rule: 'budget', over: stay.price - nightly, gap: `${inr(stay.price - nightly)} over your nightly budget` });
  for (const a of f.must || []) if (!stay.amenities.includes(a)) fails.push({ rule: `must:${a}`, amenity: a, gap: MISSING[a] });
  if (f.pets && !stay.pets) fails.push({ rule: 'pets', gap: 'Pets not allowed' });
  if (f.kids > 0 && !stay.kids) fails.push({ rule: 'kids', gap: 'Not set up for kids' });
  return fails;
}

export function scoreStay(stay, f) {
  const parts = [];
  const nightly = perNightBudget(f);
  if (nightly) {
    const headroom = (nightly - stay.price) / nightly; // 0 = exactly on budget
    // Full marks from 0% to 40% under budget; very cheap stays lose a little, as they often trade quality.
    const pts = headroom < 0 ? 0 : headroom <= 0.4 ? WEIGHTS.budget : Math.round(WEIGHTS.budget * 0.8);
    parts.push({ key: 'budget', label: 'Fits budget', pts, max: WEIGHTS.budget });
  }
  if (f.nice?.length) {
    const hit = f.nice.filter((a) => stay.amenities.includes(a));
    parts.push({ key: 'nice', label: `Nice-to-haves (${hit.length} of ${f.nice.length})`, pts: Math.round((WEIGHTS.nice * hit.length) / f.nice.length), max: WEIGHTS.nice });
  }
  if (f.mood) {
    const ok = stay.vibe.includes(f.mood);
    parts.push({ key: 'mood', label: `Suits a ${f.mood} trip`, pts: ok ? WEIGHTS.mood : 0, max: WEIGHTS.mood });
  }
  parts.push({ key: 'flexible', label: 'Free cancellation', pts: stay.freeCancel ? WEIGHTS.flexible : 0, max: WEIGHTS.flexible });
  const central = stay.centreKm <= 3 ? 1 : stay.centreKm <= 8 ? 0.6 : 0.2;
  parts.push({ key: 'central', label: `${stay.centreKm} km from the centre`, pts: Math.round(WEIGHTS.central * central), max: WEIGHTS.central });
  const pts = parts.reduce((a, p) => a + p.pts, 0);
  const max = parts.reduce((a, p) => a + p.max, 0);
  return { score: Math.round((pts / max) * 100), parts };
}

export function tripCost(stay, f) {
  const nights = Math.max(1, f.nights || 1);
  const total = stay.price * nights;
  const adults = Math.max(1, f.adults || guestsOf(f) || 1);
  return { nights, total, perAdult: Math.round(total / adults), adults };
}

// Main entry: returns matches (pass every hard rule), near misses (fail exactly one), and counts for the funnel.
export function rankStays(f, stays = STAYS) {
  const inCity = f.destination ? stays.filter((s) => s.city === f.destination) : stays;
  const matches = [];
  const near = [];
  for (const stay of inCity) {
    const fails = checkRules(stay, f);
    const { score, parts } = scoreStay(stay, f);
    const row = { stay, score, parts, fails, cost: tripCost(stay, f) };
    if (fails.length === 0) matches.push(row);
    else if (fails.length === 1 && (fails[0].rule !== 'budget' || fails[0].over <= perNightBudget(f) * 0.3)) near.push(row);
  }
  const byScore = (a, b) => b.score - a.score || a.stay.price - b.stay.price || a.stay.id.localeCompare(b.stay.id);
  matches.sort(byScore);
  near.sort((a, b) => (a.fails[0].over || 0) - (b.fails[0].over || 0) || byScore(a, b));
  const guests = guestsOf(f);
  const funnel = [
    { label: 'stays in our data', n: stays.length },
    { label: f.destination ? `in ${inCity[0]?.city ? cityName(inCity[0].city) : ''}` : 'anywhere', n: inCity.length },
    { label: guests ? `sleep ${guests}` : 'any size', n: inCity.filter((s) => !guests || capacityOf(s) >= guests).length },
    { label: 'fit every must-have', n: matches.length },
  ];
  return { matches, near: near.slice(0, 3), funnel };
}

const CITY = { goa: 'Goa', pondicherry: 'Pondicherry', rishikesh: 'Rishikesh', munnar: 'Munnar', jaipur: 'Jaipur', manali: 'Manali' };
export const cityName = (id) => CITY[id] || id;
export const typeName = (t) => TYPES[t] || t;

// Rule-written reasons. Only facts from the data and the traveller's own filters, never filler.
export function explain(row, f) {
  const { stay, cost } = row;
  const why = [];
  const consider = [];
  const nightly = perNightBudget(f);
  const guests = guestsOf(f);
  if (nightly && stay.price <= nightly) why.push(`${inr(nightly - stay.price)} under your ${inr(nightly)} nightly budget`);
  for (const a of f.must || []) if (stay.amenities.includes(a)) why.push(`Has ${HAS[a]}, your must-have`);
  const niceHit = (f.nice || []).filter((a) => stay.amenities.includes(a));
  if (niceHit.length) why.push(`Also has ${niceHit.map((a) => HAS[a]).join(', ')}`);
  if (guests && capacityOf(stay) >= guests) why.push(stay.sleeps >= guests ? `Sleeps ${stay.sleeps}, room for your ${guests}` : `Sleeps ${stay.sleeps} plus an extra bed, so your ${guests} fit`);
  if (f.pets && stay.pets) why.push('Pets welcome');
  if (f.kids && stay.kids) why.push('Set up for kids');
  if (stay.highlights[0]) why.push(stay.highlights[0]);

  for (const a of f.nice || []) if (!stay.amenities.includes(a)) consider.push(`${MISSING[a]} (you said nice to have)`);
  if (guests && stay.sleeps < guests) consider.push('Your group needs the extra bed; ask if it costs more');
  if (!stay.freeCancel) consider.push('Non-refundable rate');
  for (const w of stay.watchOuts) if (!consider.includes(w)) consider.push(w);
  return { why: why.slice(0, 4), consider: consider.slice(0, 3), total: cost };
}
