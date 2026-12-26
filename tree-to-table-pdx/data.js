// Everything an owner would edit lives here. All rates, slabs and builds are SAMPLE values.
const TYPES = {
  dining: { name: 'Dining table', min: 48, max: 144, wmin: 30, wmax: 48, h: 30, L: 84, W: 40, baseF: 1, bench: true, leaf: true },
  conference: { name: 'Conference table', min: 72, max: 144, wmin: 36, wmax: 48, h: 30, L: 120, W: 46, baseF: 1.15, bench: false, leaf: true },
  island: { name: 'Kitchen island', min: 48, max: 120, wmin: 30, wmax: 48, h: 36, L: 72, W: 36, baseF: 1.1, bench: false, leaf: false },
  coffee: { name: 'Coffee table', min: 48, max: 84, wmin: 30, wmax: 42, h: 17, L: 54, W: 30, baseF: 0.6, bench: false, leaf: false },
};
const SPECIES = {
  walnut: { name: 'Oregon Black Walnut', short: 'Black walnut', note: 'Chocolate brown, pale edges', color: '#5a3a28', sap: '#c49c6c', lb: 3.2 },
  oak: { name: 'White Oak', short: 'White oak', note: 'Pale and even, hard wearing', color: '#c2a478', sap: '#e4cfa6', lb: 3.9 },
  maple: { name: 'Bigleaf Maple', short: 'Bigleaf maple', note: 'Honey blonde with rippled figure', color: '#dcb479', sap: '#f3e0b8', lb: 2.8 },
  fir: { name: 'Old-Growth Douglas Fir', short: 'Old-growth fir', note: 'Tight amber grain, softer surface', color: '#c08547', sap: '#e2b67c', lb: 2.8 },
  claro: { name: 'Claro Walnut Bookmatch', short: 'Claro bookmatch', note: 'Two mirrored sister slabs', color: '#5b3420', sap: '#b98550', lb: 3.3 },
};
const EDGES = { live: { name: 'Natural Live Edge', note: 'Follows the tree' }, straight: { name: 'Straight Modern', note: 'Square cut' }, bevel: { name: 'Chamfered Bevel', note: 'Angled underside' } };
const BASES = {
  trapezoid: { name: 'Matte Black Steel Trapezoid', short: 'Steel trapezoid' },
  hairpin: { name: 'Hairpin', short: 'Hairpin' },
  trestle: { name: 'Trestle Timber', short: 'Timber trestle' },
  pedestal: { name: 'Pedestal', short: 'Pedestal' },
};
const FINISHES = { rubio: { name: 'Rubio Monocoat Matte', note: 'Oil finish, easy to spot repair' }, satin: { name: 'Satin Conversion Varnish', note: 'Soft sheen, resists spills' }, ceramic: { name: 'Ceramic Top Coat', note: 'Upgrade for heavy use' } };
const RIVERS = { smoke: { name: 'Smoky black', a: '#15181a', b: '#363d40' }, water: { name: 'River blue', a: '#12404d', b: '#2f7f8c' } };
const THICK = [1.5, 2, 2.5];
const DELIVERY = { local: 'Deliver in or near Portland', far: 'Deliver outside the Portland area', pickup: 'Pick up in NE Portland' };
const STAGES = ['New Inquiry', 'Slab Selection', 'Deposit Paid', 'In Mill / Glue-Up', 'Finishing', 'Ready for Delivery'];

const PRICE_DEFAULTS = {
  walnut: 24, oak: 16, maple: 15, fir: 14, claro: 42, waste: 25,
  fee_dining: 450, fee_conference: 700, fee_island: 550, fee_coffee: 160, labor: 60, bookmatch: 380,
  trapezoid: 540, hairpin: 180, trestle: 680, pedestal: 460,
  live: 14, straight: 0, bevel: 9,
  rubio: 9, satin: 12, ceramic: 18, river: 165,
  bench: 60, benchLegs: 140, leaf: 220, local: 150, range: 12,
};
// [group, [key, label, unit]]
const PRICE_SHEET = [
  ['Wood, per board foot', [['walnut', 'Oregon Black Walnut', '$ / bd ft'], ['oak', 'White Oak', '$ / bd ft'], ['maple', 'Bigleaf Maple', '$ / bd ft'], ['fir', 'Old-Growth Douglas Fir', '$ / bd ft'], ['claro', 'Claro Walnut Bookmatch', '$ / bd ft'], ['waste', 'Milling waste added', '%']]],
  ['Bases', [['trapezoid', 'Matte Black Steel Trapezoid, pair', '$'], ['hairpin', 'Hairpin, set of 4', '$'], ['trestle', 'Trestle Timber', '$'], ['pedestal', 'Pedestal, each', '$']]],
  ['Shop time', [['fee_dining', 'Dining table build', '$'], ['fee_conference', 'Conference table build', '$'], ['fee_island', 'Kitchen island build', '$'], ['fee_coffee', 'Coffee table build', '$'], ['labor', 'Flatten, sand and assemble', '$ / sq ft'], ['bookmatch', 'Bookmatch glue-up', '$']]],
  ['Edges and finish', [['live', 'Natural Live Edge', '$ / ft'], ['straight', 'Straight Modern', '$ / ft'], ['bevel', 'Chamfered Bevel', '$ / ft'], ['rubio', 'Rubio Monocoat Matte', '$ / sq ft'], ['satin', 'Satin Conversion Varnish', '$ / sq ft'], ['ceramic', 'Ceramic Top Coat', '$ / sq ft'], ['river', 'Epoxy river', '$ / ft of length']]],
  ['Add-ons and delivery', [['bench', 'Bench build', '$ / ft'], ['benchLegs', 'Bench legs', '$'], ['leaf', 'Extension leaf build, each', '$'], ['local', 'Portland area delivery', '$'], ['range', 'Slab price range shown', '± %']]],
];
const DEFAULT_CFG = { type: 'dining', L: 84, W: 40, species: 'walnut', edge: 'live', T: 2, base: 'trapezoid', finish: 'rubio', river: false, riverColor: 'smoke', bench: false, leaves: 0, delivery: 'local' };

const slab = (id, sp, L, W, T, log) => ({ id, sp, L, W, T, log, hold: null });
const seedSlabs = () => [
  slab('W-07', 'walnut', 98, 44, 2.75, 'Walnut 1'), slab('W-11', 'walnut', 128, 27, 2.75, 'Walnut 2'), slab('W-12', 'walnut', 128, 26, 2.75, 'Walnut 2'), slab('W-15', 'walnut', 76, 41, 2.25, 'Walnut 3'), slab('W-18', 'walnut', 152, 50, 3, 'Walnut 4'),
  slab('O-03', 'oak', 110, 43, 2.5, 'Oak 1'), slab('O-06', 'oak', 150, 28, 2.75, 'Oak 2'), slab('O-07', 'oak', 150, 27, 2.75, 'Oak 2'),
  slab('M-02', 'maple', 90, 46, 2.5, 'Maple 1'), slab('M-04', 'maple', 74, 38, 2, 'Maple 2'), slab('M-09', 'maple', 122, 25, 2.75, 'Maple 3'), slab('M-10', 'maple', 122, 26, 2.75, 'Maple 3'),
  slab('F-01', 'fir', 148, 50, 3, 'Fir 1'), slab('F-05', 'fir', 100, 36, 2.25, 'Fir 2'),
  slab('C-01', 'claro', 100, 25, 2.75, 'Claro 1'), slab('C-02', 'claro', 100, 25, 2.75, 'Claro 1'), slab('C-05', 'claro', 148, 26, 3, 'Claro 2'), slab('C-06', 'claro', 148, 26, 3, 'Claro 2'), slab('C-09', 'claro', 68, 22, 2.25, 'Claro 3'), slab('C-10', 'claro', 68, 22, 2.25, 'Claro 3'),
];
// Fictional people. example.com addresses and 555-01xx numbers cannot reach anyone.
const SEED_BUILDS = [
  { ref: 'TTT-4KD7', days: 1, stage: 0, name: 'Maren Oyelaran', email: 'maren@example.com', phone: '503-555-0142', city: 'Portland, OR', notes: 'Two kids, so a finish we can touch up ourselves would be great.', cfg: { type: 'dining', L: 96, W: 42, species: 'oak', edge: 'live', T: 2, base: 'trestle', finish: 'rubio', bench: true, delivery: 'local' } },
  { ref: 'TTT-9RWB', days: 4, stage: 1, name: 'Theo Brandt, Fernhill Design', email: 'theo@example.com', phone: '503-555-0117', city: 'Beaverton, OR', notes: 'Main meeting room. Needs a cable pass-through near the center.', cfg: { type: 'conference', L: 120, W: 46, species: 'walnut', edge: 'bevel', T: 2.5, base: 'pedestal', finish: 'satin', river: true, riverColor: 'smoke', delivery: 'local' } },
  { ref: 'TTT-2MHX', days: 12, stage: 3, name: 'Priya Raman', email: 'priya@example.com', phone: '', city: 'Lake Oswego, OR', notes: '', slabs: ['C-09', 'C-10'], cfg: { type: 'coffee', L: 60, W: 34, species: 'claro', edge: 'live', T: 1.5, base: 'trapezoid', finish: 'rubio', delivery: 'pickup' } },
  { ref: 'TTT-7VQE', days: 24, stage: 5, name: 'Sam Kowalczyk', email: 'sam@example.com', phone: '503-555-0188', city: 'Milwaukie, OR', notes: 'Three steps up to the front door.', slabs: ['M-04'], cfg: { type: 'island', L: 66, W: 36, species: 'maple', edge: 'straight', T: 1.5, base: 'trapezoid', finish: 'ceramic', delivery: 'local' } },
];
