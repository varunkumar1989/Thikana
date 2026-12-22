// Shareable shortlist links: the trip filters travel in the URL, nothing is stored on a server.
import { emptyFilters } from './parse.js';

export function encodeTrip(f) {
  const short = [f.destination, f.adults, f.kids, f.checkIn, f.nights, f.budget, f.budgetMode === 'total' ? 't' : 'n', f.must.join('.'), f.nice.join('.'), f.pets ? 1 : 0, f.mood, (f.types || []).join('.'), f.area || ''];
  return short.join('~');
}

export function decodeTrip(s) {
  try {
    const p = String(s).split('~');
    if (p.length < 11) return null;
    const f = emptyFilters();
    f.destination = p[0];
    f.adults = +p[1] || 0; f.kids = +p[2] || 0; f.checkIn = p[3] || ''; f.nights = +p[4] || 0;
    f.budget = +p[5] || 0; f.budgetMode = p[6] === 't' ? 'total' : 'night';
    f.must = p[7] ? p[7].split('.') : []; f.nice = p[8] ? p[8].split('.') : [];
    f.pets = p[9] === '1'; f.mood = p[10] || ''; f.types = p[11] ? p[11].split('.') : []; f.area = p[12] || '';
    return f;
  } catch { return null; }
}
