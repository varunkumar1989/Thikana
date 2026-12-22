// Writes one small page per stay (public/s/<ID>.html) so a shared link shows a photo, name and price
// in WhatsApp, LinkedIn and other link previews, then sends the visitor to that stay in the app.
// Run: node scripts/stay-pages.mjs (also runs before every build).
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { photosFor, photoUrl } from '../src/data/photos.js';

const raw = JSON.parse(readFileSync(new URL('../src/data/class-dataset.json', import.meta.url), 'utf8'));
const slug = (s) => s.toLowerCase().replace(/[^a-z]+/g, '');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inr = (n) => `₹${n.toLocaleString('en-IN')}`;
const out = new URL('../public/s/', import.meta.url);
mkdirSync(out, { recursive: true });

for (const p of raw.properties) {
  const stay = { id: p.id, city: slug(p.destination), type: slug(p.stay_type) };
  const photo = photosFor(stay)[0];
  const title = `${p.name} · ${p.area}, ${p.destination} | ThikanawithAI`;
  const desc = `${p.stay_type} · sleeps ${p.capacity} · ${inr(p.nightly_price_inr)}/night · ${p.amenities.slice(0, 3).join(', ')}. Fictional class-dataset stay; photo is representative.`;
  const to = `/?stay=${encodeURIComponent(p.id)}`;
  writeFileSync(new URL(`${p.id}.html`, out), `<!doctype html>
<html lang="en"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="ThikanawithAI" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(desc)}" />
<meta property="og:image" content="${esc(photoUrl(photo.id, 1200, 630))}" />
<meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
<meta http-equiv="refresh" content="0; url=${esc(to)}" />
<script>location.replace(${JSON.stringify(to)});</script>
</head><body style="font-family:system-ui;padding:24px"><p>Opening <a href="${esc(to)}">${esc(p.name)} on ThikanawithAI</a>…</p></body></html>
`);
}
console.log(`Wrote ${raw.properties.length} stay pages`);
