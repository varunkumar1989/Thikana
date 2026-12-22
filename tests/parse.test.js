import { describe, it, expect } from 'vitest';
import { parseTrip, perNightBudget } from '../src/lib/parse.js';

const today = new Date('2026-12-22T00:00:00Z');
const p = (s) => parseTrip(s, today);

describe('reading a trip sentence', () => {
  it('reads Hinglish people, dates and a total budget (the case StayAI missed)', () => {
    const r = p('Hum 2 log aur ek bacha, Goa jaana hai 10 Jan se 13 Jan, total budget 15k, beach ke paas, breakfast chahiye');
    expect(r.filters).toMatchObject({ destination: 'goa', adults: 2, kids: 1, checkIn: '2027-01-10', nights: 3, budget: 15000, budgetMode: 'total', pets: false });
    expect(perNightBudget(r.filters)).toBe(5000);
    expect(r.filters.must).toContain('beach');
    expect(r.unsupported).toContain('Breakfast'); // not in the class dataset, so said plainly
  });
  it('counts "my 5 friends" as 6 and explains days vs nights', () => {
    const r = p("I'm travelling with my 5 friends to Goa for 3 days. We need a pool, near the beach, budget around ₹5,000 per night");
    expect(r.filters.adults).toBe(6);
    expect(r.filters.nights).toBe(2);
    expect(r.notes.join(' ')).toMatch(/3 days/);
    expect(r.filters.must).toEqual(expect.arrayContaining(['pool', 'beach']));
  });
  it('does not read "a night" as 1 night, and a weekend is 2 nights', () => {
    const { filters: f } = p('Me and my wife, Coorg for the weekend, under 4500 a night, lake view would be nice');
    expect(f).toMatchObject({ destination: 'coorg', adults: 2, nights: 2, budget: 4500, budgetMode: 'night' });
    expect(f.nice).toContain('lakeview');
  });
  it('reads Bengaluru and work needs', () => {
    const { filters: f } = p('Solo work trip to Bengaluru for 3 nights, need wifi and a desk, max 4k');
    expect(f).toMatchObject({ destination: 'bangalore', adults: 1, nights: 3, budget: 4000 });
    expect(f.must).toEqual(expect.arrayContaining(['wifi', 'workspace']));
  });
  it('flags places the dataset does not cover instead of guessing', () => {
    const r = p('Family of 4 including 2 kids going to Ooty, 3 nights, need a lift for my mom');
    expect(r.filters.destination).toBe('');
    expect(r.uncoveredPlace).toBe('Ooty');
    expect(r.filters).toMatchObject({ adults: 2, kids: 2, nights: 3 });
    expect(r.unsupported).toContain('Lift');
  });
  it('reads group size, pets and a whole-trip budget', () => {
    const { filters: f } = p('Group of 6 going to Goa for 2 nights with our dog, want a pool, budget 12k total');
    expect(f).toMatchObject({ adults: 6, pets: true, budget: 12000, budgetMode: 'total', nights: 2 });
    expect(perNightBudget(f)).toBe(6000);
  });
  it('turns a per-person budget into a nightly one', () => {
    const r = p('4 people to Goa Jan 26 to 28, 1200 per person, gym and AC');
    expect(r.filters).toMatchObject({ destination: 'goa', adults: 4, nights: 2, budget: 4800 });
    expect(r.unsupported).toEqual(expect.arrayContaining(['Gym', 'AC']));
  });
});
