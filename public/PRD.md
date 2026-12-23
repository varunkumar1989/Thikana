# ThikanawithAI PRD (v1)

**Problem.** Hotel search makes Indian travellers translate a simple sentence ("2 of us and a kid, Goa, 10 to 13 Jan, 15k total") into a dozen filters, hides why a stay ranks first, and shows prices per night when people budget per trip.

**User.** Indian leisure traveller, 25 to 40, planning a 2 to 5 night trip with family, partner, friends or for a workation. Writes in English or Hinglish.

**Job to be done.** "When I plan a short trip, I want to say it once and get 3 to 5 stays I trust, with the total cost, so I can decide in minutes."

**What v1 fixes compared with a typical AI stay finder**
| Gap seen | ThikanawithAI v1 |
|---|---|
| Hinglish people count ("2 log aur ek bacha") left blank | Reads adults and kids separately; kids make "family friendly" a rule |
| Date range ("10 Jan se 13 Jan") ignored | Reads dates and nights; "3 days" becomes 2 nights with a visible note |
| "Total budget 15k" read as ₹15,000 a night | Per night vs whole trip switch; shows the nightly figure it uses |
| Unknown asks (breakfast, lift, gym) silently dropped | Anything not in the dataset is listed as "not in our data", never ranked on |
| Empty guest count still lists stays too small | Group size is a hard rule |
| Generic AI text ("confirm fees with the host") | Reasons and trade-offs written only from data and your filters |
| Flat match % (71 to 73% for everything) | Score out of 100 with a visible breakdown |
| Per-night price only | Whole-trip total and cost per adult on every card |
| Stock photos shown as if real | Free Unsplash photos, labelled "representative", with photographer credits |

**Data.** Shared classroom dataset v1.0: 12 fictional stays (Goa 8, Bangalore 2, Coorg 2) with price, type, capacity, amenities, pet and family flags.

**MVP scope.** Tell, Check, Choose; close calls with one-tap relax; compare 3; saved list; share link.
**Also in v1.** Map with price pins by area, flight/car/bike time estimates, a 30-second narrated replay.

**Out of scope.** Live prices and availability, booking, exact addresses, log-in.

**Success metrics.** North Star: shortlist-to-save rate (searches where the user saves or shares at least one stay). Supporting: confirm-screen edit rate (lower = better reading), zero-result rate, time from first word to first save.
**Guardrails.** Ranking is deterministic; any AI added later may only write explanations, checked against the data.
