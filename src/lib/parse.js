// Turns one trip sentence (English or Hinglish) into editable filters.
// Pure rules, no AI: same sentence in, same filters out.
import { DESTINATIONS } from '../data/stays.js';

const NUM_WORDS = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  a: 1, an: 1, single: 1, couple: 2, pair: 2,
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, che: 6, saat: 7, aath: 8, nau: 9, das: 10,
};
const NUM = '(\\d+|one|two|three|four|five|six|seven|eight|nine|ten|ek|do|teen|chaar|char|paanch|panch|chhe|saat|aath|nau|das|a|an)';
const toNum = (s) => (/^\d+$/.test(s) ? parseInt(s, 10) : NUM_WORDS[s]);

const PLACE_ALIASES = {
  goa: ['goa', 'north goa', 'south goa', 'calangute', 'baga', 'anjuna', 'candolim', 'assagao', 'vagator', 'morjim'],
  bangalore: ['bangalore', 'bengaluru', 'blr', 'whitefield', 'indiranagar'],
  coorg: ['coorg', 'kodagu', 'madikeri', 'kushalnagar'],
};
// Places people often ask for that this dataset does not cover. We say so instead of guessing.
const KNOWN_UNCOVERED = ['ooty', 'kodaikanal', 'shimla', 'manali', 'kasol', 'udaipur', 'jaipur', 'kerala', 'munnar', 'alleppey', 'pondicherry', 'pondy', 'rishikesh', 'darjeeling', 'gangtok', 'mussoorie', 'nainital', 'varanasi', 'agra', 'mumbai', 'delhi', 'hyderabad', 'chennai', 'mysore', 'mysuru', 'chikmagalur', 'wayanad', 'pune', 'kolkata', 'leh', 'ladakh', 'andaman', 'lonavala', 'mahabaleshwar', 'hampi', 'gokarna', 'jaisalmer', 'jodhpur', 'dharamshala', 'mcleodganj', 'srinagar', 'gulmarg', 'kochi'];

const AMENITY_WORDS = {
  pool: ['pool', 'swimming'],
  beach: ['beach', 'sea side', 'seaside', 'samundar', 'samandar', 'beachside', 'beach side', 'sea view'],
  wifi: ['wifi', 'wi-fi', 'internet'],
  workspace: ['workspace', 'work desk', 'desk', 'laptop', 'wfh', 'work from', 'workation', 'office work', 'meetings'],
  kitchen: ['kitchen', 'cook', 'cooking', 'rasoi'],
  parking: ['parking', 'park the car', 'our car', 'driving down', 'road trip'],
  balcony: ['balcony'],
  garden: ['garden', 'lawn'],
  lakeview: ['lake view', 'lakeview', 'lake'],
  mountainview: ['mountain view', 'mountains', 'hill view', 'hills view', 'pahad'],
};
const UNSUPPORTED_WORDS = {
  breakfast: 'Breakfast', nashta: 'Breakfast', nasta: 'Breakfast', ac: 'AC', 'a/c': 'AC', 'air con': 'AC',
  gym: 'Gym', spa: 'Spa', jacuzzi: 'Jacuzzi', sauna: 'Sauna', bar: 'Bar', lift: 'Lift', elevator: 'Lift',
  wheelchair: 'Wheelchair access', 'airport pickup': 'Airport pickup', 'airport transfer': 'Airport pickup',
  jain: 'Jain food', 'pure veg': 'Pure veg kitchen', 'ev charging': 'EV charging', smoking: 'Smoking rooms',
  'room service': 'Room service', laundry: 'Laundry', 'free cancellation': 'Cancellation policy', refundable: 'Cancellation policy',
};
const MUST_CUES = /\b(need|needs|want|wants|must|chahiye|chaiye|zaroor|zaruri|required|require|essential|non negotiable|have to have|should have|compulsory)\b/;
const NICE_CUES = /\b(nice to have|would be nice|prefer|preferably|if possible|ho to accha|ho toh accha|bonus|ideally|maybe)\b/;

const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, sept: 8, oct: 9, nov: 10, dec: 11 };
const MON = '(jan|feb|mar|apr|may|jun|jul|aug|sept|sep|oct|nov|dec)[a-z]*'; // capturing
const MONN = '(?:jan|feb|mar|apr|may|jun|jul|aug|sept|sep|oct|nov|dec)[a-z]*'; // non-capturing
const NUMS = '(\\d+|one|two|three|four|five|six|seven|eight|nine|ten|ek|do|teen|chaar|char|paanch|panch|chhe|saat|aath|nau|das)'; // no "a"/"an"

function nextDate(day, month, today) {
  let d = new Date(Date.UTC(today.getUTCFullYear(), month, day));
  const t = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  if (d.getTime() < t) d = new Date(Date.UTC(today.getUTCFullYear() + 1, month, day));
  return d;
}
const iso = (d) => d.toISOString().slice(0, 10);

function parseMoney(raw) {
  const m = raw.replace(/[,₹\s]/g, '').toLowerCase().match(/^(\d+(?:\.\d+)?)(k|thousand|hazaar|hazar|lakh|lac|l)?$/);
  if (!m) return null;
  let n = parseFloat(m[1]);
  if (['k', 'thousand', 'hazaar', 'hazar'].includes(m[2])) n *= 1000;
  if (['lakh', 'lac', 'l'].includes(m[2])) n *= 100000;
  return Math.round(n);
}

export function emptyFilters() {
  return {
    destination: '', adults: 0, kids: 0, checkIn: '', nights: 0,
    budget: 0, budgetMode: 'night', // 'night' | 'total'
    must: [], nice: [], pets: false, mood: '', types: [], area: '',
  };
}

export function parseTrip(text, today = new Date()) {
  const f = emptyFilters();
  const notes = []; // what we assumed, shown to the user on the confirm screen
  const unsupported = [];
  let uncoveredPlace = '';
  const raw = ` ${String(text || '').toLowerCase().replace(/[’']/g, "'")} `;
  const s = raw.replace(/\s+/g, ' ');

  // 1. Destination
  for (const [id, words] of Object.entries(PLACE_ALIASES)) {
    if (words.some((w) => new RegExp(`\\b${w}\\b`).test(s))) { f.destination = id; break; }
  }
  if (!f.destination) {
    const hit = KNOWN_UNCOVERED.find((w) => new RegExp(`\\b${w}\\b`).test(s));
    if (hit) uncoveredPlace = hit[0].toUpperCase() + hit.slice(1);
  }

  // 2. People
  let adults = 0; let kids = 0;
  const kidM = s.match(new RegExp(`\\b${NUM}\\s+(kids?|children|child|bach+[ae]s?|bacc?h[ae]s?|bachch?[ae]|babies|baby|toddlers?)\\b`));
  if (kidM) kids = toNum(kidM[1]) || 1;
  else if (/\b(with (our |my )?(kids|children|child|baby|toddler|son|daughter)|bacch?[ae] ke saath|bachch?on ke saath)\b/.test(s)) { kids = 1; notes.push('You mentioned kids, so I set 1 child. Change it if there are more.'); }

  const friends = s.match(new RegExp(`\\b(me|i|myself) (and|\\+|with) (my )?${NUM} (friends|colleagues|cousins|others)\\b`)) || s.match(new RegExp(`\\bwith (my )?${NUM} (friends|colleagues|cousins)\\b`));
  const people = s.match(new RegExp(`\\b${NUM} (adults?|people|persons?|pax|guests|log|logon|jan|members|friends|of us|ladies|guys|girls|boys)\\b`));
  const humM = s.match(new RegExp(`\\b(hum|we are|we're|total) ${NUM}\\b`));
  const familyOf = s.match(new RegExp(`\\bfamily of ${NUM}\\b`));
  const groupOf = s.match(new RegExp(`\\b(group|gang|team|party) of ${NUM}\\b`));
  if (friends) adults = (toNum(friends[friends.length - 2]) || 0) + 1;
  else if (familyOf) { const total = toNum(familyOf[1]); adults = Math.max(1, total - kids); }
  else if (groupOf) adults = Math.max(1, (toNum(groupOf[2]) || 0) - kids);
  else if (people) adults = toNum(people[1]) || 0;
  else if (humM) adults = toNum(humM[2]) || 0;
  else if (/\b(couple|honeymoon|anniversary|wife and i|husband and i|me and my (wife|husband|partner|girlfriend|boyfriend)|two of us|hum dono|my partner and i)\b/.test(s)) adults = 2;
  else if (/\b(solo|alone|akela|akeli|just me|only me|by myself)\b/.test(s)) adults = 1;
  // "4 people including 1 kid" style: if the people count clearly includes kids, avoid double counting
  if (people && kids && /\b(including|incl|jisme|in which)\b/.test(s)) adults = Math.max(1, adults - kids);
  f.adults = adults; f.kids = kids;

  // 3. Dates and nights
  const range = s.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:${MONN})?\\s*(?:-|–|to|se|till|until)\\s*(\\d{1,2})(?:st|nd|rd|th)?\\s*${MON}`))
    || s.match(new RegExp(`\\b${MON}\\s*(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:-|–|to|se|till|until)\\s*(?:${MONN}\\s*)?(\\d{1,2})`));
  const nightsM = s.match(new RegExp(`\\b${NUMS} (nights?|raat|raatein|raaten)\\b`));
  const daysM = s.match(new RegExp(`\\b${NUMS} (days?|din)\\b`));
  if (range) {
    let d1; let d2; let mon;
    if (/^\d/.test(range[1])) { d1 = +range[1]; d2 = +range[2]; mon = range[3]; }
    else { mon = range[1]; d1 = +range[2]; d2 = +range[3]; }
    const m = MONTHS[mon.slice(0, 4) === 'sept' ? 'sept' : mon.slice(0, 3)];
    if (m !== undefined && d1 >= 1 && d1 <= 31 && d2 >= 1 && d2 <= 31) {
      const start = nextDate(d1, m, today);
      let end = new Date(Date.UTC(start.getUTCFullYear(), m, d2));
      if (d2 <= d1) end = new Date(Date.UTC(start.getUTCFullYear(), m + 1, d2));
      f.checkIn = iso(start);
      f.nights = Math.round((end - start) / 86400000);
    }
  }
  if (!f.nights && nightsM) f.nights = toNum(nightsM[1]) || 0;
  if (!f.nights && daysM) {
    const d = toNum(daysM[1]) || 0;
    if (d > 1) { f.nights = d - 1; notes.push(`You said ${d} days, so I set ${d - 1} nights. Change it if you meant ${d} nights.`); }
    else if (d === 1) f.nights = 1;
  }
  if (!f.nights && /\bweekend\b/.test(s)) { f.nights = 2; notes.push('A weekend usually means 2 nights (Friday and Saturday).'); }
  if (!f.checkIn) {
    const single = s.match(new RegExp(`\\b(?:from|on|starting|se)?\\s*(\\d{1,2})(?:st|nd|rd|th)?\\s+${MON}\\b`));
    if (single) {
      const m = MONTHS[single[2].slice(0, 3)];
      if (m !== undefined) f.checkIn = iso(nextDate(+single[1], m, today));
    }
  }

  // 4. Budget
  const money = [...s.matchAll(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?\s*(?:k|thousand|lakh|lac)?)|\b([\d,]+(?:\.\d+)?)\s*(k|thousand|hazaar|hazar|lakh|lac)\b|\b([\d,]{3,})\s*(?=(?:rs|rupees|inr)?\s*(?:per person|per head|per night|a night|\/night|per day|total|each|budget))|\b(?:budget|under|below|within|around|upto|up to|max|maximum|tak|less than)\s*(?:is|of|hai|around|about|ka|ki)?\s*(?:₹|rs\.?)?\s*([\d,]{3,})/g)];
  if (money.length) {
    const hit = money[0];
    const amount = parseMoney(hit[1] || (hit[2] ? hit[2] + hit[3] : '') || hit[4] || hit[5] || '');
    if (amount && amount >= 300) {
      f.budget = amount;
      const around = s.slice(Math.max(0, hit.index - 40), hit.index + hit[0].length + 40);
      if (/\b(total|overall|in all|whole trip|entire trip|poora|pura|puri trip|all inclusive|for the trip|full trip)\b/.test(around)) f.budgetMode = 'total';
      else if (/\b(per person|per head|each|har ek|ek aadmi)\b/.test(around)) {
        f.budgetMode = 'night';
        const ppl = Math.max(1, f.adults);
        f.budget = amount * ppl;
        notes.push(`You gave ₹${amount.toLocaleString('en-IN')} per person, so I set ₹${f.budget.toLocaleString('en-IN')} a night for ${ppl}.`);
      } else if (/(per night|a night|\/night|pernight|per day|a day|raat ka|raat ke|nightly)/.test(around)) f.budgetMode = 'night';
      else if (f.nights > 1 && amount >= 8000 * f.nights) { f.budgetMode = 'total'; notes.push('That amount looks like a whole-trip budget, so I read it as total. Switch to per night if not.'); }
      else notes.push('I read the budget as per night. Switch to "whole trip" if you meant the total.');
    }
  }

  // 5. Amenities, split by clause so "need" only applies to its own part
  const clauses = s.split(/[,.;!]|\band\b|\baur\b|\bbut\b|\bplus\b/);
  for (const [code, words] of Object.entries(AMENITY_WORDS)) {
    for (const c of clauses) {
      const cc = ` ${c} `;
      if (words.some((w) => cc.includes(w.startsWith(' ') ? w : ` ${w}`) || cc.includes(w))) {
        if (NICE_CUES.test(cc)) { if (!f.nice.includes(code)) f.nice.push(code); }
        else if (MUST_CUES.test(cc) || MUST_CUES.test(s) && !NICE_CUES.test(s)) { if (!f.must.includes(code)) f.must.push(code); }
        else if (!f.nice.includes(code)) f.nice.push(code);
        break;
      }
    }
  }
  f.nice = f.nice.filter((c) => !f.must.includes(c));
  for (const [w, label] of Object.entries(UNSUPPORTED_WORDS)) {
    if (new RegExp(`\\b${w}\\b`).test(s) && !unsupported.includes(label)) unsupported.push(label);
  }

  // 5b. Stay type and preferred area
  const TYPE_WORDS = { villa: ['villa'], apartment: ['apartment', 'flat'], studio: ['studio'], beachhouse: ['beach house', 'beachhouse'], cottage: ['cottage'], homestay: ['homestay', 'home stay'], bungalow: ['bungalow'] };
  for (const [t, words] of Object.entries(TYPE_WORDS)) if (words.some((w) => new RegExp(`\\b${w}s?\\b`).test(s))) f.types.push(t);
  const AREAS = ['North Goa', 'South Goa', 'Candolim', 'Anjuna', 'Calangute', 'Assagao', 'Vagator', 'Morjim', 'Whitefield', 'Indiranagar', 'Madikeri', 'Kushalnagar'];
  const areaHit = AREAS.find((a) => s.includes(a.toLowerCase()));
  if (areaHit) f.area = areaHit;

  // 6. Pets and mood
  if (/\b(dog|dogs|pet|pets|puppy|cat|kutta|kutte|doggo|pup)\b/.test(s)) f.pets = true;
  if (f.must.includes('workspace') || f.nice.includes('workspace') || /\bworkation\b/.test(s)) f.mood = 'workation';
  else if (kids) f.mood = 'family';
  else if (/\b(honeymoon|anniversary|romantic|couple|wife|husband|partner)\b/.test(s)) f.mood = 'couple';
  else if (f.adults >= 5) f.mood = 'group';
  else if (/\b(cheap|sasta|sasti|affordable|budget stay|low budget|kam budget)\b/.test(s)) f.mood = 'budget';

  return { filters: f, notes, unsupported, uncoveredPlace, destinationName: DESTINATIONS.find((d) => d.id === f.destination)?.name || '' };
}

export function guestsOf(f) { return (f.adults || 0) + (f.kids || 0); }
export function perNightBudget(f) {
  if (!f.budget) return 0;
  return f.budgetMode === 'total' && f.nights > 0 ? Math.round(f.budget / f.nights) : f.budget;
}
