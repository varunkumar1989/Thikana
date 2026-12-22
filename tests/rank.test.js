import { describe, it, expect } from 'vitest';
import { rankStays, explain, checkRules } from '../src/lib/rank.js';
import { emptyFilters } from '../src/lib/parse.js';
import { STAYS, DESTINATIONS } from '../src/data/stays.js';
import raw from '../src/data/class-dataset.json';
import { encodeTrip, decodeTrip } from '../src/lib/share.js';

const goaFamily = { ...emptyFilters(), destination: 'goa', adults: 2, kids: 1, nights: 3, budget: 15000, budgetMode: 'total', must: ['beach'] };

describe('class dataset is used exactly as given', () => {
  it('has all 12 stays with the same ids, names, prices, capacity and flags', () => {
    expect(STAYS).toHaveLength(raw.properties.length);
    raw.properties.forEach((p, i) => {
      const s = STAYS[i];
      expect([s.id, s.name, s.area, s.price, s.sleeps, s.pets, s.kids]).toEqual([p.id, p.name, p.area, p.nightly_price_inr, p.capacity, p.pet_friendly, p.family_friendly]);
      expect(s.amenities).toHaveLength(p.amenities.length); // every amenity label is mapped
      expect(s.unknownAmenities).toEqual([]);
    });
  });
  it('has the 3 destinations from the data', () => {
    expect(DESTINATIONS.map((d) => d.name)).toEqual(['Goa', 'Bangalore', 'Coorg']);
  });
});

describe('ranking', () => {
  it('only shows stays that pass every hard rule', () => {
    const { matches } = rankStays(goaFamily);
    expect(matches.length).toBeGreaterThan(0);
    for (const m of matches) expect(checkRules(m.stay, goaFamily)).toEqual([]);
  });
  it('gives the expected Goa family shortlist', () => {
    // ₹5,000 a night, beach nearby, family-friendly, sleeps 3+
    expect(rankStays(goaFamily).matches.map((m) => m.stay.id)).toEqual(['GOA008', 'GOA001']);
  });
  it('is deterministic: same trip, same order', () => {
    const a = rankStays(goaFamily).matches.map((m) => m.stay.id);
    expect(rankStays(goaFamily).matches.map((m) => m.stay.id)).toEqual(a);
  });
  it('never shows a stay too small for the group', () => {
    const f = { ...emptyFilters(), destination: 'goa', adults: 6 };
    for (const m of rankStays(f).matches) expect(m.stay.sleeps).toBeGreaterThanOrEqual(6);
  });
  it('respects pets and family as hard rules', () => {
    const f = { ...emptyFilters(), destination: 'goa', adults: 2, kids: 1, pets: true };
    for (const m of rankStays(f).matches) { expect(m.stay.pets).toBe(true); expect(m.stay.kids).toBe(true); }
  });
  it('gives close calls with the exact gap', () => {
    const { near } = rankStays(goaFamily);
    expect(near.length).toBeGreaterThan(0);
    for (const n of near) { expect(n.fails).toHaveLength(1); expect(n.fails[0].gap).toBeTruthy(); }
  });
  it('shows the whole trip cost and cost per adult', () => {
    const top = rankStays(goaFamily).matches[0];
    expect(top.cost.total).toBe(top.stay.price * 3);
    expect(top.cost.perAdult).toBe(Math.round((top.stay.price * 3) / 2));
  });
  it('writes reasons only from data and filters', () => {
    const top = rankStays(goaFamily).matches[0];
    const ex = explain(top, goaFamily);
    expect(ex.why[0]).toMatch(/₹5,000 nightly budget/);
  });
  it('keeps every score between 0 and 100', () => {
    for (const m of rankStays({ ...emptyFilters(), destination: 'coorg', adults: 2, nice: ['lakeview', 'garden'] }).matches) {
      expect(m.score).toBeGreaterThanOrEqual(0); expect(m.score).toBeLessThanOrEqual(100);
    }
  });
});

describe('sharing', () => {
  it('round-trips a trip through a share link', () => {
    expect(decodeTrip(encodeTrip(goaFamily))).toEqual(goaFamily);
  });
});
