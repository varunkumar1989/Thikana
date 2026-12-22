// Optional AI explanations. The app asks /api/explain once per shortlist; if that is off or fails,
// or the reply breaks any check, the rule-written text stays. AI never changes the ranking.
import { useEffect, useState } from 'react';

const cache = new Map();

// Every number in AI text must appear in the stay's own data or the trip; otherwise we drop the item.
export function validateAi(items, rows, trip) {
  const byId = new Map(rows.map((r) => [r.stay.id, r]));
  const out = {};
  for (const it of items || []) {
    const r = byId.get(it?.id);
    if (!r || typeof it.why !== 'string' || !Array.isArray(it.consider) || it.consider.length !== 3) continue;
    const allowed = new Set([r.stay.price, r.stay.sleeps, r.cost.total, r.cost.nights, trip.adults, trip.kids, trip.nights, trip.perNight, r.score].filter((x) => x != null).map(String));
    const text = [it.why, ...it.consider].join(' ');
    const nums = (text.replace(/,/g, '').match(/\d+/g) || []);
    if (nums.some((n) => !allowed.has(n))) continue;
    out[it.id] = { why: it.why, consider: it.consider };
  }
  return out;
}

export function useAiExplain(rows, trip) {
  const key = JSON.stringify([trip, rows.map((r) => r.stay.id)]);
  const [state, setState] = useState({ key, ai: cache.get(key) || {} });
  const ai = state.key === key ? state.ai : cache.get(key) || {};
  const setAi = (v) => setState({ key, ai: v });
  useEffect(() => {
    if (cache.has(key) || !rows.length) return undefined;
    let dead = false;
    const top = rows.slice(0, 6);
    fetch('/api/explain', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trip, stays: top.map((r) => ({ id: r.stay.id, name: r.stay.name, area: r.stay.area, type: r.stay.typeLabel, price: r.stay.price, sleeps: r.stay.sleeps, amenities: r.stay.amenities, pets: r.stay.pets, family: r.stay.kids, tripTotal: r.cost.total })) }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => { const v = validateAi(data?.items, top, trip); cache.set(key, v); if (!dead) setAi(v); })
      .catch(() => { cache.set(key, {}); });
    return () => { dead = true; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return ai;
}
