// Rules rank: hard filters first, then a transparent score out of 100.
import { STAYS, TYPES, HAS, MISSING, DESTINATIONS } from '../data/stays.js';
import { guestsOf, perNightBudget } from './parse.js';

const inr = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
export { inr };

// Score weights. Each part only counts when the traveller asked for it, so a perfect fit is 100.
// Only fields the dataset has: price, capacity, amenities, pets, family.
export const WEIGHTS = { budget: 40, nice: 40, fit: 20, area: 15 };

export function capacityOf(stay) { return stay.sleeps; }

// Returns the list of hard rules a stay fails, each with a plain-words gap.
export function checkRules(stay, f) {
  const fails = [];
  const guests = guestsOf(f);
  const nightly = perNightBudget(f);
  if (guests && capacityOf(stay) < guests) fails.push({ rule: 'capacity', gap: `Sleeps ${capacityOf(stay)}, you are ${guests}` });
  if (nightly && stay.price > nightly) fails.push({ rule: 'budget', over: stay.price - nightly, gap: `${inr(stay.price - nightly)} over your nightly budget` });
  for (const a of f.must || []) if (!stay.amenities.includes(a)) fails.push({ rule: `must:${a}`, amenity: a, gap: MISSING[a] });
  if (f.pets && !stay.pets) fails.push({ rule: 'pets', gap: 'Pets not allowed' });
  if (f.kids > 0 && !stay.kids) fails.push({ rule: 'kids', gap: 'Not marked family-friendly' });
  if (f.types?.length && !f.types.includes(stay.type)) fails.push({ rule: 'type', gap: `It's a ${TYPES[stay.type] || stay.type}` });
  return fails;
}

export function scoreStay(stay, f) {
  const parts = [];
  const nightly = perNightBudget(f);
  const guests = guestsOf(f);
  if (nightly) {
    const headroom = (nightly - stay.price) / nightly; // 0 = exactly on budget
    // Full marks from 0% to 40% under budget; very cheap stays lose a little, as they often trade space or comfort.
    const pts = headroom < 0 ? 0 : headroom <= 0.4 ? WEIGHTS.budget : Math.round(WEIGHTS.budget * 0.8);
    parts.push({ key: 'budget', label: 'Fits budget', pts, max: WEIGHTS.budget });
  }
  if (f.nice?.length) {
    const hit = f.nice.filter((a) => stay.amenities.includes(a));
    parts.push({ key: 'nice', label: `Nice-to-haves (${hit.length} of ${f.nice.length})`, pts: Math.round((WEIGHTS.nice * hit.length) / f.nice.length), max: WEIGHTS.nice });
  }
  if (f.area) {
    parts.push({ key: 'area', label: `In ${f.area}, your preferred area`, pts: stay.area === f.area ? WEIGHTS.area : 0, max: WEIGHTS.area });
  }
  if (guests) {
    const spare = stay.sleeps - guests;
    // A stay sized for your group is better value than paying for empty beds.
    const pts = spare < 0 ? 0 : spare <= 2 ? WEIGHTS.fit : spare <= 4 ? Math.round(WEIGHTS.fit * 0.6) : Math.round(WEIGHTS.fit * 0.3);
    parts.push({ key: 'fit', label: `Right size (sleeps ${stay.sleeps} for ${guests})`, pts, max: WEIGHTS.fit });
  }
  if (!parts.length) parts.push({ key: 'any', label: 'No preferences set, so every stay scores the same', pts: 1, max: 1 });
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

export const cityName = (id) => DESTINATIONS.find((d) => d.id === id)?.name || id;
export const typeName = (t) => TYPES[t] || t;

// Rule-written reasons. Only facts from the data and the traveller's own filters, never filler.
export function explain(row, f) {
  const { stay, cost } = row;
  const why = [];
  const consider = [];
  const nightly = perNightBudget(f);
  const guests = guestsOf(f);
  if (nightly && stay.price < nightly) why.push(`${inr(nightly - stay.price)} under your ${inr(nightly)} nightly budget`);
  else if (nightly && stay.price === nightly) why.push(`Exactly your ${inr(nightly)} nightly budget`);
  for (const a of f.must || []) if (stay.amenities.includes(a)) why.push(`Has ${HAS[a]}, your must-have`);
  const niceHit = (f.nice || []).filter((a) => stay.amenities.includes(a));
  if (niceHit.length) why.push(`Also has ${niceHit.map((a) => HAS[a]).join(', ')}`);
  if (guests && stay.sleeps >= guests) why.push(`Sleeps ${stay.sleeps}, room for your ${guests}`);
  if (f.pets && stay.pets) why.push('Pet-friendly');
  if (f.kids && stay.kids) why.push('Family-friendly');

  for (const a of f.nice || []) if (!stay.amenities.includes(a)) consider.push(`${MISSING[a]} (you said nice to have)`);
  if (guests && stay.sleeps - guests >= 4) consider.push(`Sleeps ${stay.sleeps}, so you may pay for space you won't use`);
  return { why: why.slice(0, 4), consider: consider.slice(0, 3), total: cost };
}

// The full ✓/✕ checklist for a stay against the traveller's rules and wishes.
export function checklist(stay, f) {
  const rows = [];
  const nightly = perNightBudget(f);
  const guests = guestsOf(f);
  if (f.destination) rows.push({ ok: stay.city === f.destination, label: `In ${cityName(f.destination)}` });
  if (guests) rows.push({ ok: stay.sleeps >= guests, label: `Sleeps ${guests} (it sleeps ${stay.sleeps})` });
  if (nightly) rows.push({ ok: stay.price <= nightly, label: `Within ${inr(nightly)}/night (it's ${inr(stay.price)})` });
  for (const a of f.must || []) rows.push({ ok: stay.amenities.includes(a), label: `${HAS[a][0].toUpperCase()}${HAS[a].slice(1)} (must)` });
  for (const a of f.nice || []) rows.push({ ok: stay.amenities.includes(a), label: `${HAS[a][0].toUpperCase()}${HAS[a].slice(1)} (nice to have)`, soft: true });
  if (f.pets) rows.push({ ok: stay.pets, label: 'Pet-friendly' });
  if (f.kids) rows.push({ ok: stay.kids, label: 'Family-friendly' });
  if (f.types?.length) rows.push({ ok: f.types.includes(stay.type), label: `Type: ${f.types.map((t) => TYPES[t]).join(' or ')}` });
  return rows;
}
