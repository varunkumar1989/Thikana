// Thikana reads the shared classroom dataset (12 fictional stays) exactly as given,
// and maps its fields to the app's own names. Nothing is added that the data does not say.
import raw from './class-dataset.json';

// Dataset amenity label -> app code
const AMENITY_CODE = {
  'Swimming Pool': 'pool', 'Beach Nearby': 'beach', WiFi: 'wifi', Kitchen: 'kitchen', Parking: 'parking',
  Garden: 'garden', Balcony: 'balcony', Workspace: 'workspace', 'Lake View': 'lakeview', 'Mountain View': 'mountainview',
};

export const DATASET = { name: raw.dataset_name, version: raw.version, fictional: raw.fictional_data, priceUnit: raw.price_unit };

const slug = (s) => s.toLowerCase().replace(/[^a-z]+/g, '');

export const STAYS = raw.properties.map((p) => ({
  id: p.id,
  name: p.name,
  city: slug(p.destination),
  area: p.area,
  type: slug(p.stay_type),
  typeLabel: p.stay_type,
  price: p.nightly_price_inr,
  sleeps: p.capacity,
  amenities: p.amenities.map((a) => AMENITY_CODE[a]).filter(Boolean),
  unknownAmenities: p.amenities.filter((a) => !AMENITY_CODE[a]),
  pets: !!p.pet_friendly,
  kids: !!p.family_friendly,
}));

const BLURBS = {
  goa: 'Beaches, villas and slow sunsets',
  bangalore: 'City stays for work trips and weekends',
  coorg: 'Coffee hills, lakes and misty mornings',
};
export const DESTINATIONS = [...new Set(STAYS.map((s) => s.city))].map((id) => ({
  id, name: raw.properties.find((p) => slug(p.destination) === id).destination, blurb: BLURBS[id] || '',
}));

export const AMENITIES = {
  pool: 'Pool', beach: 'Beach nearby', wifi: 'Wi-Fi', kitchen: 'Kitchen', parking: 'Parking',
  garden: 'Garden', balcony: 'Balcony', workspace: 'Workspace', lakeview: 'Lake view', mountainview: 'Mountain view',
};
// How each amenity reads in a sentence: "Has ___" and "___" when missing.
export const HAS = {
  pool: 'a pool', beach: 'the beach nearby', wifi: 'Wi-Fi', kitchen: 'a kitchen', parking: 'parking', garden: 'a garden',
  balcony: 'a balcony', workspace: 'a workspace', lakeview: 'a lake view', mountainview: 'a mountain view',
};
export const MISSING = {
  pool: 'No pool', beach: 'Beach not nearby', wifi: 'No Wi-Fi', kitchen: 'No kitchen', parking: 'No parking', garden: 'No garden',
  balcony: 'No balcony', workspace: 'No workspace', lakeview: 'No lake view', mountainview: 'No mountain view',
};
export const TYPES = Object.fromEntries(STAYS.map((s) => [s.type, s.typeLabel]));
// What the dataset does not cover, said plainly on the results page.
export const NOT_IN_DATA = ['breakfast', 'AC', 'cancellation policy', 'exact address', 'ratings or reviews', 'photos'];
