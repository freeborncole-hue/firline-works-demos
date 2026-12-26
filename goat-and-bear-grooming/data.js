/* Goat & Bear demo data.
   PUBLISHED = copied from goatnbeargrooming.com/services-pricing-2, /contact, /team and /serviceagreement on Dec 22, 2026.
   SAMPLE = made up for this demo: weight brackets, durations, staff shifts, puppy price, facial and paw balm prices, appointments. */
'use strict';
const SIZES = [
  { id: 's', name: 'Small', wt: 'Under 20 lbs' },
  { id: 'm', name: 'Medium', wt: '20–45 lbs' },
  { id: 'l', name: 'Large', wt: '45–80 lbs' },
  { id: 'xl', name: 'Extra large', wt: '80+ lbs' },
];
const COATS = [
  { id: 'short', name: 'Short & smooth', eg: 'Lab, Boxer, Beagle', f: 0 },
  { id: 'double', name: 'Double coat', eg: 'Aussie, Husky, Corgi', f: 0.35 },
  { id: 'curly', name: 'Curly or doodle', eg: 'Poodle, Goldendoodle', f: 0.35 },
  { id: 'long', name: 'Long & silky', eg: 'Shih Tzu, Setter, Yorkie', f: 0.5 },
];
const CONDITIONS = [
  { id: 'ok', name: 'Maintained', eg: 'A comb slides through to the skin', f: 0 },
  { id: 'light', name: 'Light tangles', eg: 'A few snags behind ears or legs', f: 0.25 },
  { id: 'heavy', name: 'Heavy matting', eg: 'Tight clumps close to the skin', f: 0.5 },
];
const SERVICES = [
  { id: 'groom', name: 'Full Spa Groom', what: 'Haircut, luxury bath, blow dry, nail trim and ear cleaning' },
  { id: 'bath', name: 'Bath & Brush', what: 'Premium shampoo and conditioner, blow dry, brushing, nails and ears' },
  { id: 'puppy', name: 'Puppy’s First Groom', what: 'A gentle intro to the table, bath, dryer and nail trim', sample: true },
  { id: 'express', name: 'Express Nail & Sanitary', what: 'Nail trim and sanitary trim, no bath' },
];
/* rows of the price sheet: [low, high] per size, minutes per size */
const DEFAULT_SHEET = {
  rows: {
    groom:  { name: 'Full Spa Groom', src: 'Published: full service groom', lo: { s: 90, m: 110, l: 140, xl: 160 }, hi: { s: 120, m: 140, l: 210, xl: 260 }, min: { s: 90, m: 90, l: 120, xl: 120 } },
    doodle: { name: 'Full Spa Groom, curly or doodle', src: 'Published: doodles & poodles', lo: { s: 120, m: 140, l: 170, xl: 200 }, hi: { s: 150, m: 170, l: 230, xl: 280 }, min: { s: 90, m: 120, l: 120, xl: 150 } },
    bath:   { name: 'Bath & Brush', src: 'Published: full service bath', lo: { s: 60, m: 80, l: 100, xl: 120 }, hi: { s: 90, m: 130, l: 170, xl: 230 }, min: { s: 60, m: 60, l: 90, xl: 120 } },
    puppy:  { name: 'Puppy’s First Groom', src: 'Sample price', sample: true, lo: { s: 55, m: 65, l: 80, xl: 95 }, hi: { s: 75, m: 90, l: 110, xl: 130 }, min: { s: 60, m: 60, l: 60, xl: 60 } },
    express:{ name: 'Express Nail & Sanitary', src: 'Published: $15 nail trim + $5 sanitary trim', lo: { s: 20, m: 20, l: 20, xl: 20 }, hi: { s: 20, m: 20, l: 20, xl: 20 }, min: { s: 30, m: 30, l: 30, xl: 30 } },
  },
  addons: {
    deshed: { name: 'De-shedding treatment', src: 'Published: $15–$40+', by: { s: 15, m: 25, l: 35, xl: 40 }, min: 30 },
    facial: { name: 'Blueberry facial', src: 'Sample price', sample: true, by: { s: 12, m: 12, l: 12, xl: 12 }, min: 0 },
    teeth:  { name: 'Teeth brushing', src: 'Published: $5', by: { s: 5, m: 5, l: 5, xl: 5 }, min: 0 },
    balm:   { name: 'Paw pad balm', src: 'Sample price', sample: true, by: { s: 8, m: 8, l: 8, xl: 8 }, min: 0 },
    dremel: { name: 'Nail grinding (Dremel)', src: 'Published: $5', by: { s: 5, m: 5, l: 5, xl: 5 }, min: 0 },
    demat:  { name: 'De-matting', src: 'Published: $20–$50+', auto: true, by: { s: 20, m: 30, l: 40, xl: 50 }, min: 30 },
  },
};
const ADDON_PICK = ['deshed', 'facial', 'teeth', 'balm', 'dremel'];
/* names and notes: PUBLISHED staff page. Shifts: SAMPLE. */
const GROOMERS = {
  kristin:   { name: 'Kristin', note: 'Owner. Her staff page says no new clients, with limited exceptions.' },
  aaron:     { name: 'Aaron', note: 'High-quality grooms and creative cuts, one-on-one sessions.' },
  bel:       { name: 'Bel', note: 'Hand scissoring, and dogs who are nervous about grooming.' },
  anne:      { name: 'Anne', note: 'Enjoys working with elderly and special needs dogs.' },
  marinda:   { name: 'Marinda', note: 'Gentle and patient.' },
  meg:       { name: 'Meg', note: 'Calm, stress-free approach.' },
  naomi:     { name: 'Naomi', note: 'Show-quality grooms, sporting breeds like Springers and Setters.' },
  stephanie: { name: 'Stephanie', note: 'Stylish, creative haircuts.' },
  rivky:     { name: 'Rivky', note: 'Builds trust and comfort with each pet.' },
};
const ROTA = [
  ['marinda', 'meg', 'rivky', 'aaron'],
  ['bel', 'naomi', 'kristin', 'aaron'],
  ['bel', 'anne', 'stephanie', 'meg'],
  ['kristin', 'naomi', 'marinda', 'rivky'],
  ['bel', 'anne', 'aaron', 'stephanie'],
  ['kristin', 'naomi', 'meg', 'rivky'],
  ['bel', 'marinda', 'stephanie', 'aaron'],
];
const BREEDS = {
  'Australian Shepherd': 'm double', 'Beagle': 'm short', 'Bernedoodle': 'l curly', 'Bernese Mountain Dog': 'xl double', 'Bichon Frise': 's curly', 'Border Collie': 'm double', 'Boston Terrier': 's short', 'Boxer': 'l short', 'Cavalier King Charles Spaniel': 's long', 'Chihuahua': 's short', 'Cocker Spaniel': 'm long', 'Corgi': 'm double', 'Dachshund': 's short', 'English Setter': 'l long', 'French Bulldog': 'm short', 'German Shepherd': 'l double', 'Golden Retriever': 'l double', 'Goldendoodle': 'l curly', 'Great Dane': 'xl short', 'Great Pyrenees': 'xl double', 'Havanese': 's long', 'Husky': 'l double', 'Labradoodle': 'l curly', 'Labrador Retriever': 'l short', 'Maltese': 's long', 'Mini Goldendoodle': 'm curly', 'Miniature Poodle': 's curly', 'Newfoundland': 'xl double', 'Pit Bull': 'l short', 'Pomeranian': 's double', 'Shih Tzu': 's long', 'Springer Spaniel': 'm long', 'Standard Poodle': 'l curly', 'Yorkshire Terrier': 's long',
};
const FURS = [
  { id: 'cream', name: 'Cream', c: '#EADBC0' }, { id: 'apricot', name: 'Apricot', c: '#CF9159' }, { id: 'brown', name: 'Brown', c: '#8A5A3C' }, { id: 'grey', name: 'Grey', c: '#A5A39D' }, { id: 'black', name: 'Black', c: '#4B4846' }, { id: 'white', name: 'White', c: '#FBF9F4' },
];
const STATUSES = ['Requested', 'Confirmed', 'Checked In', 'On Table', 'Ready for Pickup', 'Picked Up'];
const SALON = { name: 'Goat & Bear Grooming Salon', addr: '10115 SW Nimbus Ave, Suite 400, Tigard, OR 97223', phone: '(503) 747-7825', email: 'goatnbearsalon@gmail.com' };
