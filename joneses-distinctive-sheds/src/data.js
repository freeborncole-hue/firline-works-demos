// Prices transcribed from distinctivesheds.com/models-%26-pricing on Dec 22, 2026.
// Every published siding price equals the T1-11 price plus a flat rate per sq ft of floor (19 / 21 / 31).
const P = (s) => Object.fromEntries(s.trim().split(/\s+/).map((x) => { const [k, v] = x.split(':'); return [k, +v]; }));
export const PRICE_BOOK = {
  base: {
    gable: P('6x6:3325 6x8:3863 6x10:4274 6x12:5129 6x14:5984 6x16:6836 8x8:4544 8x10:5229 8x12:5888 8x14:6547 8x16:6983 10x10:6080 10x12:6843 10x14:7662 10x16:8030 10x20:9670 12x10:7047 12x12:7785 12x14:8691 12x16:9406'),
    saltbox: P('6x6:3719 6x8:4081 6x10:4648 6x12:5217 8x8:4804 8x10:5525 8x12:6221 8x14:6919 8x16:7379 8x18:7932 8x20:8486 10x10:6427 10x12:7232 10x14:8097 10x16:8486 10x20:10217 12x12:8228 12x14:9183 12x16:9939'),
    leanto: P('4x6:3500 4x8:3500 4x10:3704 4x12:4136 4x14:4415 4x16:5005 4x18:5438 6x6:3572 6x8:4039 6x10:4599 6x12:5138 6x14:5675 6x16:6215 8x8:4176 8x10:4723 8x12:5269 8x14:5815 8x16:6361 10x12:5963 10x14:6676 10x16:7390 10x18:8105 10x20:8810'),
  },
  siding: { t111: 0, bb: 19, lap: 21, craftsman: 31 },
  opt: {
    craftSingle: 399, craftDouble: 599, doorGlass: 150, dripSmall: 75, dripWide: 125, bronze: 35, deadbolt: 85,
    steel6: 609, steel9: 709, steelCraft: 819, fullLite: 869, outswing: 350, french: 1499, frenchOut: 2250,
    sl3x2: 269, sl3x3: 319, sl4x3: 359, sl6x3: 439, sh2x3: 269,
    ridgeVent: 16, roofVent: 75, sky14: 299, sky24: 325, pitch9: 7,
    workbench: 20, shelf12: 12, shelf24: 17, ramp: 375, pegboard: 3, loft: 5,
    shutters: 115, boxSmall: 125, boxLarge: 175, bracket: 175, floorIns: 6, reveal: 8, skirt: 16, skirtStain: 21,
  },
  depositPct: 50, leadDays: 21,
  promo: { active: false, name: 'Seasonal savings', pct: 10, by: '2026-12-31' },
};
export const OPT_LABELS = {
  craftSingle: ['Extra Craftsman single door, 42 x 72 in', 'each'], craftDouble: ['Craftsman double doors, 60 x 72 in', 'pair'], doorGlass: ['Glass in Craftsman door', 'door'],
  steel6: ['Prehung 36 in 6-panel steel door', 'each'], steel9: ['Prehung 36 in 9-pane steel door', 'each'], steelCraft: ['Prehung 36 in Craftsman-glass steel door', 'each'], fullLite: ['Prehung 36 in full-lite steel door', 'each'],
  outswing: ['Outswing, prehung door', 'door'], french: ['72 in French doors, inswing', 'each'], frenchOut: ['72 in French doors, outswing', 'each'],
  dripSmall: ['Cedar drip cap, single door', 'each'], dripWide: ['Cedar drip cap, double door', 'each'], bronze: ['Bronze door handle', 'each'], deadbolt: ['Deadbolt lock', 'each'],
  sl3x2: ['Sliding window, 3 x 2 ft', 'each'], sl3x3: ['Sliding window, 3 x 3 ft', 'each'], sl4x3: ['Sliding window, 4 x 3 ft', 'each'], sl6x3: ['Sliding window, 6 x 3 ft', 'each'], sh2x3: ['Single-hung window, 2 x 3 ft', 'each'],
  shutters: ['Shutters, 3-board', 'pair'], boxSmall: ['Window box, up to 36 in', 'each'], boxLarge: ['Window box, 48 to 72 in', 'each'],
  pitch9: ['9:12 roof pitch', 'sq ft'], ridgeVent: ['Ridge vent', 'ft'], roofVent: ['Surface roof vent', 'each'], sky14: ['Skylight, 14 in', 'each'], sky24: ['Skylight, 24 in', 'each'], bracket: ['Decorative roof bracket', 'each'],
  reveal: ['Narrow 4 or 5 in lap reveal', 'sq ft'], skirt: ['Cedar base skirting, unfinished', 'ft'], skirtStain: ['Cedar base skirting, stained', 'ft'], floorIns: ['Rigid foam floor insulation', 'sq ft'], ramp: ['Ramp, 42 x 24 in', 'each'],
  workbench: ['Workbench, 24 in deep', 'ft'], shelf12: ['Shelving, 12 in deep', 'ft'], shelf24: ['Shelving, 24 in deep', 'ft'], loft: ['Loft above walls', 'sq ft'], pegboard: ['Pegboard', 'sq ft'],
};
export const STYLES = {
  gable: { name: 'Gable', text: 'Even roof, steeper pitch available' },
  saltbox: { name: 'Saltbox', text: 'Tall front wall, long rear roof' },
  leanto: { name: 'Lean-to', text: 'Single slope, modern look' },
};
export const SIDINGS = {
  t111: { name: 'T1-11', text: 'Vertical grooved panel' }, bb: { name: 'Board & batten', text: 'Raised vertical battens' },
  lap: { name: 'Lap', text: 'HardiePlank horizontal boards' }, craftsman: { name: 'Craftsman', text: 'HardiePlank with trim band and panel gables' },
};
export const OPENINGS = {
  craftSingle: { kind: 'door', name: 'Craftsman single', size: '42 x 72 in', w: 3.5, h: 6, craft: 1, leaves: 1 },
  craftDouble: { kind: 'door', name: 'Craftsman double', size: '60 x 72 in', w: 5, h: 6, craft: 1, leaves: 2 },
  steel6: { kind: 'door', name: '6-panel steel', size: '36 in prehung', w: 3, h: 6.67, leaves: 1 },
  steel9: { kind: 'door', name: '9-pane steel', size: '36 in prehung', w: 3, h: 6.67, leaves: 1 },
  steelCraft: { kind: 'door', name: 'Craftsman glass', size: '36 in prehung', w: 3, h: 6.67, leaves: 1 },
  fullLite: { kind: 'door', name: 'Full-lite glass', size: '36 in prehung', w: 3, h: 6.67, leaves: 1 },
  french: { kind: 'door', name: 'French doors', size: '72 in pair', w: 6, h: 6.67, leaves: 2 },
  sh2x3: { kind: 'window', name: 'Single-hung', size: '2 x 3 ft', w: 2, h: 3 },
  sl3x2: { kind: 'window', name: 'Sliding', size: '3 x 2 ft', w: 3, h: 2 },
  sl3x3: { kind: 'window', name: 'Sliding', size: '3 x 3 ft', w: 3, h: 3 },
  sl4x3: { kind: 'window', name: 'Sliding', size: '4 x 3 ft', w: 4, h: 3 },
  sl6x3: { kind: 'window', name: 'Sliding', size: '6 x 3 ft', w: 6, h: 3 },
};
export const WALLS = { front: 'Front', right: 'Right end', back: 'Back', left: 'Left end' };
export const BODY = [['Barn red', '#7c2228'], ['Slate', '#4f5b63'], ['Fir green', '#3f5145'], ['Chalk white', '#eceeea'], ['Fog', '#a9b1b1'], ['Navy', '#2c3a4e'], ['Wheat', '#c4b083'], ['Charcoal', '#34383a']];
export const TRIM = [['White', '#f4f5f2'], ['Bone', '#ddd8c9'], ['Fog', '#a9b1b1'], ['Charcoal', '#34383a']];
export const DOORC = [['White', '#f4f5f2'], ['Sunflower', '#e2b93b'], ['Barn red', '#8a2329'], ['Teal', '#2f6468'], ['Black', '#1f2223'], ['Cedar', '#a0683c']];
export const ROOF = [['Onyx', '#34363a'], ['Estate gray', '#63676a'], ['Driftwood', '#74695d'], ['Brownwood', '#584739']];
export const SERVICE = ['Aloha', 'Beaverton', 'Bethany', 'Canby', 'Carlton', 'Cedar Mill', 'Charbonneau', 'Cornelius', 'Dayton', 'Dunthorpe', 'Estacada', 'Forest Grove', 'Gladstone', 'Gresham', 'Happy Valley', 'Hillsboro', 'King City', 'Lafayette', 'Lake Oswego', 'McMinnville', 'Milwaukie', 'Newberg', 'Oregon City', 'Portland', 'Sherwood', 'St. Paul', 'Stafford', 'Tigard', 'Troutdale', 'Tualatin', 'West Linn', 'Wilsonville', 'Woodburn', 'Yamhill'];
export const STATUSES = ['New', 'Quoted', 'Confirmed', 'In progress', 'Completed', 'Declined'];
let n = 0;
export const uid = () => 'o' + Date.now().toString(36) + (n++).toString(36);
export const op = (type, wall, pos, x = {}) => ({ id: uid(), type, wall, pos, ...x });
export const defaultConfig = () => ({
  style: 'saltbox', size: '8x12', pitch: 6, siding: 'lap', reveal: false, body: '#7c2228', trim: '#f4f5f2', door: '#f4f5f2', roof: '#34363a',
  openings: [op('craftSingle', 'front', 5, { glass: true }), op('sh2x3', 'front', 9.6), op('sl4x3', 'left', 4)],
  ex: { ridgeVent: true, roofVent: 0, sky14: 0, sky24: 0, bracket: false, skirt: '', floorIns: false, ramp: false, workbench: 0, shelf12: 0, shelf24: 0, loft: 0, pegboard: 0 },
});
