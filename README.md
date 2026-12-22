# ThikanawithAI

**Bas trip batao. Sahi thikana hum dhoondhenge.**
Describe a trip in one sentence, in English or Hinglish, and get a short, honest list of stays with the full trip cost.

Example: *"Hum 2 log aur ek bacha, Goa jaana hai 10 Jan se 13 Jan, total budget 15k, beach ke paas, breakfast chahiye"*
ThikanawithAI reads: Goa, 2 adults + 1 child, 10 to 13 Jan (3 nights), ₹15,000 for the whole trip (₹5,000 a night), beach and breakfast as must-haves.

## What it does
1. **Tell:** type or speak the trip (voice in Chrome and Edge).
2. **Check:** see every filter and every assumption; fix anything in one tap. Amenities: tap once for nice-to-have, twice for must-have.
3. **Choose:** stays that pass every hard rule, ranked by a score out of 100 you can open, with nightly price, whole-trip cost and cost per adult, plus trade-offs from the data.

Data: the shared classroom dataset `src/data/class-dataset.json` (12 fictional stays in Goa, Bangalore and Coorg), used exactly as given. Fields it lacks (breakfast, AC, cancellation, address, ratings, photos) are never invented; the app says they are not in the data.

Also: close calls with the exact gap and a one-tap "Relax this rule", side-by-side compare (up to 3), saved stays on your device, and a share link that opens the same shortlist.

## How it ranks
Rules rank, never AI. Hard rules first (place, group size incl. extra bed, nightly budget, must-haves, pets, kids), then a score:
budget fit 40, nice-to-haves 40, right size for the group 20. Only parts you asked for count, so a perfect fit is 100. Same trip in, same list out.

## Run it
```
npm install
npm run dev      # http://localhost:5173
npm test         # 19 tests: the reader, the ranking engine and a check that the dataset is used exactly
npm run build
```

## Stack
Vite + React, plain CSS, Vitest. No backend, no API keys, no tracking. Deployed on Vercel.

## Honest limits
12 fictional stays from the class dataset. Prices are not live. Pictures are illustrations, not photos.

To use a bigger dataset, replace `src/data/class-dataset.json` with a file in the same format; amenity labels are mapped in `src/data/stays.js`.

Built by Varun Kumar with Claude Code. See `docs/PRD.md`.
