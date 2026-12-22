// Rough door-to-door estimates by flight, car and bike. Labelled as estimates in the app.
import { AREA_COORDS, CITY_CENTRE } from '../data/photos.js';

export const ORIGINS = {
  mumbai: { name: 'Mumbai', at: [19.076, 72.877] }, delhi: { name: 'Delhi', at: [28.61, 77.21] },
  bangalore: { name: 'Bengaluru', at: [12.97, 77.59] }, pune: { name: 'Pune', at: [18.52, 73.856] },
  hyderabad: { name: 'Hyderabad', at: [17.385, 78.487] }, chennai: { name: 'Chennai', at: [13.083, 80.27] },
  kolkata: { name: 'Kolkata', at: [22.57, 88.36] },
};
// Drive from the nearest airport to the destination, in hours.
const AIRPORT_TRANSFER = { goa: 1, bangalore: 1, coorg: 3 };

export function km([a, b], [c, d]) {
  const r = (x) => (x * Math.PI) / 180;
  const h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

export const stayCoords = (stay) => AREA_COORDS[stay.area] || CITY_CENTRE[stay.city];

export function travel(from, stay) {
  if (!from) return null;
  const straight = km(from, stayCoords(stay));
  const road = straight * 1.3; // roads wind; 1.3x straight line is a common rule of thumb
  const car = road / 50; // average 50 km/h with stops
  const bike = road / 40; // average 40 km/h with breaks
  const flight = straight > 350 ? 2 + straight / 700 + (AIRPORT_TRANSFER[stay.city] ?? 1.5) : null; // 2 h airport time
  const options = [
    { mode: 'flight', hours: flight },
    { mode: 'car', hours: road > 1500 ? null : car },
    { mode: 'bike', hours: road > 700 ? null : bike },
  ].filter((o) => o.hours);
  const fastest = options.reduce((a, b) => (b.hours < a.hours ? b : a), options[0]);
  // Prefer the car when it is within an hour of the fastest option: fewer transfers.
  const carOpt = options.find((o) => o.mode === 'car');
  const best = carOpt && carOpt.hours - fastest.hours <= 1 ? carOpt : fastest;
  return { km: Math.round(road), options, best: best?.mode };
}

export function fmtHours(h) {
  const m = Math.round(h * 60);
  if (m < 60) return `${m} min`;
  const hh = Math.floor(m / 60); const mm = Math.round((m % 60) / 15) * 15;
  return mm ? `${hh} h ${mm === 60 ? 0 : mm} min` : `${hh} h`;
}
