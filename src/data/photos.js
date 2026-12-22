// Free photos from Unsplash (Unsplash License: free to use, no permission needed; credit is a courtesy).
// The class dataset has no photos, so these are REPRESENTATIVE pictures chosen by stay type and place,
// not photos of the listed property. The app says so on every gallery.
const P = (id, by, alt) => ({ id, by, alt });

export const PHOTO_POOL = {
  hero: [P('1720975658810-3d82b928474d', 'Aayush Shah', 'Pool overlooking the sea in Goa')],
  goa: [P('1720975658810-3d82b928474d', 'Aayush Shah', 'Pool overlooking the sea in Goa'), P('1535262412227-85541e910204', 'dharmendra sahu', 'Blue sea and island')],
  bangalore: [P('1687158267365-3584c7966bc4', 'Mahadev Ittina', 'Bangalore skyline under a cloudy sky'), P('1596176530529-78163a4f7af2', 'satyaprakash kumawat', 'City lights at night'), P('1687158266872-fd2773fa76c6', 'Mahadev Ittina', 'Bangalore city buildings')],
  coorg: [P('1711192702535-eac61a78ecb0', 'zablanca_clicks', 'Green hills in the Western Ghats'), P('1663597675816-9b5d68952f42', 'Nandhu Kumar', 'Hills and trees'), P('1766671965039-8bc8687390ad', 'Anjith Paul', 'Misty hills and a calm lake at sunrise')],
  villa: [P('1613977257365-aaae5a9817ff', 'John Fornander', 'White villa with a swimming pool'), P('1564013799919-ab600027ffc6', 'Wes Fischer', 'House with a pool in a garden'), P('1613490493576-7fde63acd811', 'Avi Werde', 'Modern villa exterior'), P('1536745511564-a5fa6e596e7b', 'Adheesha Paranagama', 'Lounge chairs by the pool'), P('1522708323590-d24dbb6b0267', 'deborah cortelazzi', 'Bright living room')],
  apartment: [P('1522708323590-d24dbb6b0267', 'deborah cortelazzi', 'Bright living room'), P('1502672260266-1c1ef2d93688', 'Patrick Perkins', 'Sofa and wooden table'), P('1583847268964-b28dc8f51f92', 'Minh Pham', 'Living room with a large window'), P('1524549207884-e7d1130ae2f3', 'Roberto Nickson', 'Balcony with cushions')],
  studio: [P('1560448204-e02f11c3d0e2', 'Francesca Tosolini', 'Beige sofa and armchair'), P('1586023492125-27b2c045efd7', 'Kam Idris', 'Reading corner'), P('1600776216872-b39b2a3dd995', 'Daniel Lerman', 'Table by the window'), P('1524549207884-e7d1130ae2f3', 'Roberto Nickson', 'Balcony with cushions')],
  beachhouse: [P('1720975658810-3d82b928474d', 'Aayush Shah', 'Pool overlooking the sea'), P('1758448511320-05d7d28f4298', 'Aalo Lens', 'Living room with an ocean view'), P('1536745511564-a5fa6e596e7b', 'Adheesha Paranagama', 'Lounge chairs by the pool'), P('1535262412227-85541e910204', 'dharmendra sahu', 'Blue sea and island')],
  bungalow: [P('1580202313707-46a966af5c6f', 'Annie Spratt', 'House among green plants and trees'), P('1580202313710-1b1bb375fcda', 'Annie Spratt', 'House near green trees'), P('1758448511320-05d7d28f4298', 'Aalo Lens', 'Living room with an ocean view'), P('1502672260266-1c1ef2d93688', 'Patrick Perkins', 'Sofa and wooden table')],
  cottage: [P('1580202313710-1b1bb375fcda', 'Annie Spratt', 'Cottage near green trees'), P('1573086870839-701980ff9845', 'Christine Caswell', 'Wooden dock on a calm lake'), P('1766671965039-8bc8687390ad', 'Anjith Paul', 'Misty hills and a calm lake at sunrise'), P('1586023492125-27b2c045efd7', 'Kam Idris', 'Reading corner')],
  homestay: [P('1580202313707-46a966af5c6f', 'Annie Spratt', 'Home among green plants'), P('1650612157176-b9e3b50c24b6', 'Navi', 'Hills and trees'), P('1711192702535-eac61a78ecb0', 'zablanca_clicks', 'Green hills'), P('1583847268964-b28dc8f51f92', 'Minh Pham', 'Living room with a large window')],
};

export const photoUrl = (id, w = 1200, h) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}${h ? `&h=${h}` : ''}&q=70`;

// A stable gallery for each stay: its type's photos, rotated by the stay id so neighbours differ.
export function photosFor(stay) {
  const pool = PHOTO_POOL[stay.type] || PHOTO_POOL[stay.city] || PHOTO_POOL.apartment;
  const n = [...stay.id].reduce((a, c) => a + c.charCodeAt(0), 0) % pool.length;
  return [...pool.slice(n), ...pool.slice(0, n)];
}

export const PHOTO_CREDITS = [...new Map(Object.values(PHOTO_POOL).flat().map((p) => [p.by, p])).keys()].sort((a, b) => a.localeCompare(b));

// Approximate centre of each area in the dataset (the data has no exact addresses).
export const AREA_COORDS = {
  'North Goa': [15.6, 73.81], Candolim: [15.518, 73.762], Anjuna: [15.586, 73.741], Calangute: [15.544, 73.755],
  Assagao: [15.597, 73.776], Vagator: [15.6, 73.736], 'South Goa': [15.21, 73.95], Morjim: [15.63, 73.735],
  Whitefield: [12.97, 77.75], Indiranagar: [12.978, 77.64], Madikeri: [12.424, 75.738], Kushalnagar: [12.458, 75.959],
};
export const CITY_CENTRE = { goa: [15.45, 73.85], bangalore: [12.97, 77.62], coorg: [12.44, 75.85] };
