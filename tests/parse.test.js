import { describe, it, expect } from 'vitest';
import { parseTrip, perNightBudget } from '../src/lib/parse.js';

const today = new Date('2026-12-22T00:00:00Z');
const p = (s) => parseTrip(s, today);

describe('reading a trip sentence', () => {
  it('reads Hinglish people, dates and a total budget (the case StayAI missed)', () => {
    const { filters: f } = p('Hum 2 log aur ek bacha, Goa jaana hai 10 Jan se 13 Jan, total budget 15k, beach ke paas, breakfast chahiye');
    expect(f).toMatchObject({ destination: 'goa', adults: 2, kids: 1, checkIn: '2027-01-10', nights: 3, budget: 15000, budgetMode: 'total', pets: false, mood: 'family' });
    expect(perNightBudget(f)).toBe(5000);
    expect(f.must).toEqual(expect.arrayContaining(['beach', 'breakfast']));
  });
  it('counts "me and my 5 friends" as 6 and explains days vs nights', () => {
    const r = p("I'm travelling with my 5 friends to Goa for 3 days. We need a pool, near the beach, budget around ₹5,000 per night");
    expect(r.filters.adults).toBe(6);
    expect(r.filters.nights).toBe(2);
    expect(r.notes.join(' ')).toMatch(/3 days/);
    expect(r.filters.must).toEqual(expect.arrayContaining(['pool', 'beach']));
  });
  it('does not read "a night" as 1 night, and a weekend is 2 nights', () => {
    const { filters: f } = p('Me and my wife, Pondy for the weekend, under 4000 a night, sea view would be nice');
    expect(f).toMatchObject({ destination: 'pondicherry', adults: 2, nights: 2, budget: 4000, budgetMode: 'night', mood: 'couple' });
    expect(f.nice).toContain('view');
  });
  it('flags places we do not cover instead of guessing', () => {
    const r = p('Family of 4 including 2 kids going to Ooty, 3 nights, need a lift for my mom');
    expect(r.filters.destination).toBe('');
    expect(r.uncoveredPlace).toBe('Ooty');
    expect(r.filters).toMatchObject({ adults: 2, kids: 2, nights: 3 });
    expect(r.unsupported).toContain('Lift');
  });
  it('reads group size, pets and a whole-trip budget', () => {
    const { filters: f } = p('Group of 8 going to Goa for 3 nights with our dog, want a pool and parking, budget 80k total');
    expect(f).toMatchObject({ adults: 8, pets: true, budget: 80000, budgetMode: 'total', mood: 'group' });
    expect(perNightBudget(f)).toBe(26667);
  });
  it('turns a per-person budget into a nightly one', () => {
    const r = p('4 people to Jaipur Jan 26 to 28, 2500 per person, gym and AC');
    expect(r.filters).toMatchObject({ destination: 'jaipur', adults: 4, nights: 2, budget: 10000 });
    expect(r.unsupported).toContain('Gym');
  });
  it('reads a solo workation', () => {
    const { filters: f } = p('Solo workation in Manali for 5 nights, need wifi and a desk, max 3k');
    expect(f).toMatchObject({ destination: 'manali', adults: 1, nights: 5, budget: 3000, mood: 'workation' });
    expect(f.must).toEqual(expect.arrayContaining(['wifi', 'workspace']));
  });
});
