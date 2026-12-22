import { describe, it, expect } from 'vitest';
import { rankStays, explain, checkRules } from '../src/lib/rank.js';
import { emptyFilters } from '../src/lib/parse.js';
import { STAYS } from '../src/data/stays.js';
import { encodeTrip, decodeTrip } from '../src/lib/share.js';

const goaFamily = { ...emptyFilters(), destination: 'goa', adults: 2, kids: 1, nights: 3, budget: 15000, budgetMode: 'total', must: ['beach', 'breakfast'] };

describe('ranking', () => {
  it('only shows stays that pass every hard rule', () => {
    const { matches } = rankStays(goaFamily);
    expect(matches.length).toBeGreaterThan(0);
    for (const m of matches) expect(checkRules(m.stay, goaFamily)).toEqual([]);
  });
  it('is deterministic: same trip, same order', () => {
    const a = rankStays(goaFamily).matches.map((m) => m.stay.id);
    const b = rankStays(goaFamily).matches.map((m) => m.stay.id);
    expect(a).toEqual(b);
  });
  it('never shows a stay too small for the group', () => {
    const f = { ...emptyFilters(), destination: 'manali', adults: 6 };
    for (const m of rankStays(f).matches) expect(m.stay.sleeps + (m.stay.extraBed ? 1 : 0)).toBeGreaterThanOrEqual(6);
  });
  it('gives close calls with the exact gap', () => {
    const { near } = rankStays(goaFamily);
    for (const n of near) { expect(n.fails).toHaveLength(1); expect(n.fails[0].gap).toBeTruthy(); }
  });
  it('shows the whole trip cost and cost per adult', () => {
    const top = rankStays(goaFamily).matches[0];
    expect(top.cost.total).toBe(top.stay.price * 3);
    expect(top.cost.perAdult).toBe(Math.round((top.stay.price * 3) / 2));
  });
  it('writes reasons only from data and the traveller\'s filters', () => {
    const top = rankStays(goaFamily).matches[0];
    const ex = explain(top, goaFamily);
    expect(ex.why.some((w) => w.includes('under your'))).toBe(true);
    for (const c of ex.consider) expect(top.stay.watchOuts.includes(c) || /nice to have|extra bed|Non-refundable/.test(c)).toBe(true);
  });
  it('scores stay between 0 and 100', () => {
    for (const m of rankStays({ ...emptyFilters(), destination: 'jaipur', nice: ['pool', 'ac'], mood: 'couple' }).matches) {
      expect(m.score).toBeGreaterThanOrEqual(0); expect(m.score).toBeLessThanOrEqual(100);
    }
  });
});

describe('data and sharing', () => {
  it('has 48 sample stays with unique ids', () => {
    expect(STAYS).toHaveLength(48);
    expect(new Set(STAYS.map((s) => s.id)).size).toBe(48);
  });
  it('round-trips a trip through a share link', () => {
    expect(decodeTrip(encodeTrip(goaFamily))).toEqual(goaFamily);
  });
});
