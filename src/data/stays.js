// Sample data: every stay, name and price here is invented for this demo.
// a = amenities. Codes: pool, beach, breakfast, wifi, workspace, kitchen, parking, ac, balcony, garden, view
// kids = family friendly, pets = pets allowed, bed = extra bed possible (+1 guest), fc = free cancellation
const S = (id, name, city, area, type, price, sleeps, a, o = {}) => ({
  id, name, city, area, type, price, sleeps,
  amenities: a.split(' '),
  kids: !!o.kids, pets: !!o.pets, extraBed: !!o.bed, freeCancel: o.fc !== false,
  centreKm: o.km ?? 3, highlights: o.hi || [], watchOuts: o.wo || [], vibe: o.vibe || [],
});

export const DESTINATIONS = [
  { id: 'goa', name: 'Goa', blurb: 'Beaches, cafes and long lazy lunches' },
  { id: 'pondicherry', name: 'Pondicherry', blurb: 'French Quarter lanes and quiet sea walks' },
  { id: 'rishikesh', name: 'Rishikesh', blurb: 'Ganga views, yoga and rafting' },
  { id: 'munnar', name: 'Munnar', blurb: 'Tea hills, mist and cool evenings' },
  { id: 'jaipur', name: 'Jaipur', blurb: 'Forts, bazaars and haveli stays' },
  { id: 'manali', name: 'Manali', blurb: 'Pine forests, snow views and cafes' },
];

export const STAYS = [
  // Goa
  S('goa-1', 'Kokum House', 'goa', 'Assagao', 'villa', 6200, 6, 'pool breakfast wifi kitchen parking ac garden', { kids: 1, pets: 1, bed: 1, km: 4, vibe: ['family', 'group'], hi: ['Private pool with a shallow end', 'Cook can make breakfast on request'], wo: ['12 min drive to the nearest beach'] }),
  S('goa-2', 'Salt and Shutters', 'goa', 'Candolim', 'hotel', 3400, 3, 'beach breakfast wifi ac pool', { kids: 1, bed: 1, km: 2, vibe: ['couple', 'family'], hi: ['4 min walk to Candolim beach', 'Breakfast included'], wo: ['Rooms face a busy road; ask for the garden side'] }),
  S('goa-3', 'Tidewater Shack', 'goa', 'Morjim', 'cottage', 2600, 2, 'beach wifi balcony', { pets: 1, km: 9, vibe: ['couple', 'budget'], hi: ['Steps from a quiet turtle-nesting beach'], wo: ['No AC, fans only', 'Patchy mobile signal'] }),
  S('goa-4', 'Feni and Fig Homestay', 'goa', 'Siolim', 'homestay', 2200, 4, 'breakfast wifi garden kitchen parking', { kids: 1, pets: 1, km: 6, vibe: ['family', 'budget'], hi: ['Host family cooks Goan breakfast', 'Large garden for kids'], wo: ['15 min drive to the beach'] }),
  S('goa-5', 'Laptop and Lagoon', 'goa', 'Anjuna', 'apartment', 3000, 2, 'wifi workspace ac kitchen balcony', { km: 3, vibe: ['workation'], hi: ['100 Mbps fibre with power backup', 'Proper desk and chair'], wo: ['Party noise on Wednesday nights'] }),
  S('goa-6', 'Coral Court Residency', 'goa', 'Colva', 'hotel', 4800, 4, 'beach pool breakfast wifi ac parking', { kids: 1, bed: 1, km: 1, vibe: ['family'], hi: ['Kids pool and play area', '2 min walk to Colva beach'], wo: ['Beach is crowded on weekends'] }),
  S('goa-7', 'Banyan Bay Villa', 'goa', 'Palolem', 'villa', 9500, 8, 'beach pool breakfast wifi kitchen parking ac garden view', { kids: 1, pets: 1, bed: 1, km: 2, vibe: ['group', 'family'], hi: ['Sea-view pool deck', 'Sleeps 8 across 4 bedrooms'], wo: ['Minimum 2 nights'] }),
  S('goa-8', 'Panjim Courtyard Rooms', 'goa', 'Panjim', 'hotel', 2400, 2, 'breakfast wifi workspace ac', { fc: false, km: 0.5, vibe: ['budget', 'workation'], hi: ['Heritage Fontainhas quarter, walk to cafes'], wo: ['No beach nearby (25 min drive)', 'Non-refundable rate'] }),
  // Pondicherry
  S('pon-1', 'Rue Romain Maison', 'pondicherry', 'White Town', 'boutique', 5200, 2, 'breakfast wifi ac garden', { km: 0.5, vibe: ['couple'], hi: ['Restored French villa', '3 min walk to the promenade'], wo: ['No kids under 10'] }),
  S('pon-2', 'Auroville Earth Cottage', 'pondicherry', 'Auroville', 'cottage', 2800, 3, 'garden wifi breakfast parking', { kids: 1, pets: 1, km: 12, vibe: ['family', 'budget'], hi: ['Mud-brick cottage in a forest'], wo: ['Need a scooter or cab to reach town'] }),
  S('pon-3', 'Serenity Shore Stay', 'pondicherry', 'Serenity Beach', 'hotel', 3900, 4, 'beach pool breakfast wifi ac parking', { kids: 1, bed: 1, km: 7, vibe: ['family'], hi: ['Surf school next door', 'Pool for kids'], wo: ['Sea not safe for swimming in monsoon'] }),
  S('pon-4', 'Tamil Quarter Homestay', 'pondicherry', 'Tamil Quarter', 'homestay', 1800, 3, 'breakfast wifi kitchen', { kids: 1, km: 1, vibe: ['budget'], hi: ['Home-cooked idli and dosa breakfast'], wo: ['Shared terrace, no lift'] }),
  S('pon-5', 'Cafe Desk Studio', 'pondicherry', 'White Town', 'apartment', 3200, 2, 'wifi workspace ac kitchen balcony', { km: 0.7, vibe: ['workation'], hi: ['Desk by the window, 150 Mbps'], wo: ['Street parking only'] }),
  S('pon-6', 'Paradise Lagoon Villa', 'pondicherry', 'Chunnambar', 'villa', 8800, 8, 'pool beach wifi kitchen parking ac garden view', { kids: 1, pets: 1, bed: 1, km: 8, vibe: ['group', 'family'], hi: ['Backwater views and private pool'], wo: ['Mosquitoes in the evening; nets provided'] }),
  S('pon-7', 'Promenade Pearl', 'pondicherry', 'Beach Road', 'hotel', 6400, 3, 'beach breakfast wifi ac view', { kids: 1, bed: 1, km: 0.3, vibe: ['couple', 'family'], hi: ['Sea-facing rooms on the promenade'], wo: ['Beach road closes to cars in the evening'] }),
  S('pon-8', 'Lotus Lane Guesthouse', 'pondicherry', 'Muthialpet', 'homestay', 1500, 2, 'wifi ac', { fc: false, km: 2, vibe: ['budget'], hi: ['Cheapest clean room near town'], wo: ['Non-refundable rate', 'Basic room, no breakfast'] }),
  // Rishikesh
  S('rsk-1', 'Ganga Ghat Retreat', 'rishikesh', 'Tapovan', 'hotel', 4200, 3, 'breakfast wifi ac view workspace', { kids: 1, km: 2, vibe: ['couple', 'workation'], hi: ['River-view balcony rooms', 'Morning yoga included'], wo: ['Steep steps from the road'] }),
  S('rsk-2', 'Rapids Camp Shivpuri', 'rishikesh', 'Shivpuri', 'camp', 2300, 4, 'breakfast parking view', { pets: 1, km: 16, vibe: ['group', 'budget'], hi: ['Rafting pickup from the camp', 'All meals available'], wo: ['Tents, shared washrooms', 'No AC'] }),
  S('rsk-3', 'Laxman Jhula Homestay', 'rishikesh', 'Laxman Jhula', 'homestay', 1600, 2, 'wifi breakfast workspace', { km: 1, vibe: ['budget', 'workation'], hi: ['Walk to cafes and the bridge'], wo: ['Monkeys on the terrace; keep windows shut'] }),
  S('rsk-4', 'Neem Valley Cottages', 'rishikesh', 'Neer Garh', 'cottage', 3600, 4, 'breakfast wifi garden parking view', { kids: 1, pets: 1, bed: 1, km: 5, vibe: ['family'], hi: ['Waterfall trail starts at the gate'], wo: ['Last 1 km is a rough road'] }),
  S('rsk-5', 'Sattva Riverside Villa', 'rishikesh', 'Tapovan', 'villa', 7800, 7, 'pool breakfast wifi kitchen parking ac garden view', { kids: 1, pets: 1, bed: 1, km: 3, vibe: ['group', 'family'], hi: ['Only riverside villa with a pool here'], wo: ['Pool is not heated in winter'] }),
  S('rsk-6', 'Nomad Desk Hostel', 'rishikesh', 'Tapovan', 'hostel', 900, 1, 'wifi workspace breakfast', { km: 2, vibe: ['budget', 'workation'], hi: ['Co-working room open 24 hours'], wo: ['Private room sleeps 1 only'] }),
  S('rsk-7', 'Aarti View Hotel', 'rishikesh', 'Swarg Ashram', 'hotel', 2900, 3, 'breakfast wifi ac view', { kids: 1, bed: 1, km: 1, vibe: ['family', 'couple'], hi: ['Watch the evening aarti from the roof'], wo: ['No car access; 5 min walk from parking'] }),
  S('rsk-8', 'Himalayan Hush Resort', 'rishikesh', 'Mohan Chatti', 'resort', 9200, 4, 'pool breakfast wifi parking ac garden view', { kids: 1, bed: 1, km: 18, vibe: ['couple', 'family'], hi: ['Spa and infinity pool over the valley'], wo: ['35 min drive to Rishikesh town'] }),
  // Munnar
  S('mun-1', 'Tea Estate Bungalow', 'munnar', 'Chithirapuram', 'villa', 7200, 6, 'breakfast wifi kitchen parking garden view', { kids: 1, pets: 1, bed: 1, km: 10, vibe: ['family', 'group'], hi: ['Colonial bungalow inside a tea estate', 'Bonfire on request'], wo: ['Cold at night; carry warm clothes'] }),
  S('mun-2', 'Mist Valley Homestay', 'munnar', 'Pothamedu', 'homestay', 2100, 4, 'breakfast wifi parking view', { kids: 1, km: 3, vibe: ['family', 'budget'], hi: ['Kerala breakfast by the host family'], wo: ['Hairpin road; not great for motion sickness'] }),
  S('mun-3', 'Cardamom Clouds Resort', 'munnar', 'Chinnakanal', 'resort', 8600, 4, 'pool breakfast wifi parking garden view', { kids: 1, bed: 1, km: 18, vibe: ['couple', 'family'], hi: ['Heated pool facing the lake'], wo: ['40 min from Munnar town'] }),
  S('mun-4', 'Blue Hill Treehouse', 'munnar', 'Suryanelli', 'cottage', 4500, 2, 'breakfast view', { km: 30, vibe: ['couple'], hi: ['Real treehouse 20 ft up'], wo: ['Ladder access; not for toddlers', 'Weak Wi-Fi'] }),
  S('mun-5', 'Town Square Inn', 'munnar', 'Munnar Town', 'hotel', 1900, 3, 'wifi parking breakfast', { kids: 1, km: 0.4, vibe: ['budget'], hi: ['Walk to the market and bus stand'], wo: ['Town noise till 10 pm'] }),
  S('mun-6', 'Silent Slope Workcabin', 'munnar', 'Pallivasal', 'cottage', 3300, 2, 'wifi workspace kitchen view parking', { km: 5, vibe: ['workation'], hi: ['Desk with a valley view, power backup'], wo: ['Grocery run needs a car'] }),
  S('mun-7', 'Spice Garden Villa', 'munnar', 'Anachal', 'villa', 6000, 8, 'pool wifi kitchen parking garden view', { kids: 1, pets: 1, bed: 1, km: 12, vibe: ['group'], hi: ['Spice plantation walk included'], wo: ['Breakfast not included'] }),
  S('mun-8', 'Eravikulam Gate Lodge', 'munnar', 'Rajamala', 'hotel', 2600, 4, 'breakfast parking view', { kids: 1, bed: 1, km: 14, vibe: ['family', 'budget'], hi: ['Closest stay to the national park gate'], wo: ['No Wi-Fi'] }),
  // Jaipur
  S('jai-1', 'Haveli Neelkanth', 'jaipur', 'Old City', 'boutique', 4600, 3, 'breakfast wifi ac garden', { kids: 1, bed: 1, km: 1, vibe: ['couple', 'family'], hi: ['200-year-old haveli with a courtyard'], wo: ['Narrow lanes; cars stop 200 m away'] }),
  S('jai-2', 'Amer View Rooftop Hotel', 'jaipur', 'Amer', 'hotel', 3800, 4, 'breakfast wifi ac view parking', { kids: 1, bed: 1, km: 11, vibe: ['family'], hi: ['Rooftop facing Amer Fort'], wo: ['Far from the city centre'] }),
  S('jai-3', 'Bapu Bazaar Budget Inn', 'jaipur', 'MI Road', 'hotel', 1700, 2, 'wifi ac', { fc: false, km: 0.8, vibe: ['budget'], hi: ['Walk to the bazaars'], wo: ['Non-refundable rate', 'Small rooms'] }),
  S('jai-4', 'Pink Desk Apartments', 'jaipur', 'C-Scheme', 'apartment', 3100, 3, 'wifi workspace ac kitchen parking', { kids: 1, km: 3, vibe: ['workation'], hi: ['Two desks and a meeting nook'], wo: ['Ground floor, little view'] }),
  S('jai-5', 'Rajputana Palace Suites', 'jaipur', 'Civil Lines', 'resort', 9800, 4, 'pool breakfast wifi ac parking garden', { kids: 1, pets: 1, bed: 1, km: 4, vibe: ['couple', 'family'], hi: ['Heritage palace wing with a large pool'], wo: ['Pricey in-house dining'] }),
  S('jai-6', 'Nahargarh Farmstay', 'jaipur', 'Nahargarh Road', 'homestay', 2500, 6, 'breakfast parking garden view kitchen', { kids: 1, pets: 1, bed: 1, km: 9, vibe: ['group', 'family', 'budget'], hi: ['Camel cart rides and farm breakfast'], wo: ['Dusty in summer, no AC'] }),
  S('jai-7', 'Jal Mahal Lakeside Rooms', 'jaipur', 'Amer Road', 'hotel', 5400, 3, 'pool breakfast wifi ac view', { kids: 1, bed: 1, km: 6, vibe: ['couple', 'family'], hi: ['Lake-facing rooms at sunrise'], wo: ['Busy main road in front'] }),
  S('jai-8', 'Blue Pottery Guesthouse', 'jaipur', 'Bani Park', 'homestay', 2000, 4, 'breakfast wifi ac garden', { kids: 1, pets: 1, km: 3, vibe: ['family', 'budget'], hi: ['Pottery class with the host'], wo: ['Shared dining room'] }),
  // Manali
  S('man-1', 'Old Manali Pine Hostel', 'manali', 'Old Manali', 'hostel', 1100, 2, 'wifi workspace breakfast', { km: 2, vibe: ['budget', 'workation'], hi: ['Cafe street outside the door'], wo: ['Loud music on weekends'] }),
  S('man-2', 'Solang Snow Chalet', 'manali', 'Solang', 'cottage', 6800, 6, 'breakfast wifi kitchen parking view', { kids: 1, pets: 1, bed: 1, km: 13, vibe: ['family', 'group'], hi: ['Snow play area 10 min away', 'Room heaters in every room'], wo: ['Road can close after heavy snow'] }),
  S('man-3', 'Apple Orchard Homestay', 'manali', 'Naggar Road', 'homestay', 2400, 4, 'breakfast wifi garden parking view', { kids: 1, pets: 1, km: 6, vibe: ['family', 'budget'], hi: ['Pick apples in season (Aug to Oct)'], wo: ['Steep path, 80 steps from parking'] }),
  S('man-4', 'Beas Riverside Hotel', 'manali', 'Mall Road', 'hotel', 3500, 3, 'breakfast wifi parking view', { kids: 1, bed: 1, km: 0.5, vibe: ['family', 'couple'], hi: ['Walk to Mall Road'], wo: ['Traffic jams in peak season'] }),
  S('man-5', 'Hidimba Woods Resort', 'manali', 'Hidimba', 'resort', 8900, 4, 'pool breakfast wifi parking garden view', { kids: 1, bed: 1, km: 2, vibe: ['couple', 'family'], hi: ['Heated indoor pool in the cedar forest'], wo: ['Pool closes at 7 pm'] }),
  S('man-6', 'Vashisht Work Loft', 'manali', 'Vashisht', 'apartment', 2900, 2, 'wifi workspace kitchen view balcony', { pets: 1, km: 3, vibe: ['workation'], hi: ['Fibre Wi-Fi plus a backup dongle'], wo: ['Hot water is solar; can run low on cloudy days'] }),
  S('man-7', 'Kullu Valley Villa', 'manali', 'Prini', 'villa', 9900, 9, 'breakfast wifi kitchen parking garden view', { kids: 1, pets: 1, bed: 1, km: 5, vibe: ['group'], hi: ['Sleeps 9, bonfire deck'], wo: ['No pool'] }),
  S('man-8', 'Rohtang Base Camp Stay', 'manali', 'Palchan', 'camp', 1900, 4, 'breakfast parking view', { km: 10, vibe: ['group', 'budget'], hi: ['Starting point for Atal Tunnel trips'], wo: ['Very cold in winter', 'Shared washrooms'] }),
];

export const AMENITIES = {
  pool: 'Pool', beach: 'Walk to beach', breakfast: 'Breakfast', wifi: 'Wi-Fi', workspace: 'Work desk',
  kitchen: 'Kitchen', parking: 'Parking', ac: 'AC', balcony: 'Balcony', garden: 'Garden', view: 'Great view',
};

export const TYPES = {
  villa: 'Villa', hotel: 'Hotel', cottage: 'Cottage', homestay: 'Homestay', apartment: 'Apartment',
  boutique: 'Boutique stay', hostel: 'Hostel', camp: 'Camp', resort: 'Resort',
};

// How each amenity reads in a sentence: "Has ___" and "___" when missing.
export const HAS = {
  pool: 'a pool', beach: 'the beach within walking distance', breakfast: 'breakfast', wifi: 'Wi-Fi',
  workspace: 'a proper work desk', kitchen: 'a kitchen', parking: 'parking', ac: 'AC', balcony: 'a balcony',
  garden: 'a garden', view: 'a great view',
};
export const MISSING = {
  pool: 'No pool', beach: 'Beach is not walkable', breakfast: 'No breakfast', wifi: 'No Wi-Fi',
  workspace: 'No work desk', kitchen: 'No kitchen', parking: 'No parking', ac: 'No AC', balcony: 'No balcony',
  garden: 'No garden', view: 'No special view',
};
