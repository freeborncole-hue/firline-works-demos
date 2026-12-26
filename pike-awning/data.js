/* Pricing, storage and sample records. All rates are sample figures, not Pike Awning Co. prices. */
(function () {
'use strict';
const S = window.Scene;
const RATE_DEF = [
  ['Awning by type', [['armBase', 'Retractable arm: base unit', 'each', 980], ['armSq', 'Retractable arm: fabric and frame', 'sq ft', 24], ['fixedBase', 'Welded frame: base unit', 'each', 650], ['fixedSq', 'Welded frame: fabric and frame', 'sq ft', 36], ['screenBase', 'Drop-roll screen: base unit', 'each', 420], ['screenSq', 'Drop-roll screen: mesh and housing', 'sq ft', 19]]],
  ['Fabric and finish', [['stripe', 'Striped fabric', 'sq ft', 2], ['scallop', 'Scalloped valance', 'lin ft', 6], ['wave', 'Wave valance', 'lin ft', 8], ['finish', 'Bronze, black or sand frame', 'lin ft', 7], ['letter', 'Applied lettering', 'letter', 38]]],
  ['Operation', [['motor', 'Motor and handheld remote', 'each', 1150], ['sensor', 'Wind and sun sensor', 'each', 420], ['led', 'LED lighting', 'lin ft', 34]]],
  ['Installation', [['install', 'Delivery and crew', 'each', 780], ['installFt', 'Mounting hardware and labor', 'lin ft', 22], ['mStucco', 'Stucco anchoring', 'each', 180], ['mBrick', 'Brick anchoring', 'each', 240], ['mRoof', 'Roof brackets and flashing', 'each', 560]]],
];
const DEFAULT_RATES = Object.fromEntries(RATE_DEF.flatMap((g) => g[1].map((r) => [r[0], r[3]])));
const STATUS = ['New Lead', 'Site Measure Scheduled', 'Quote Sent', 'Approved', 'In Fabrication'];
const APP = { patio: 'Residential patio', window: 'Residential window', shop: 'Commercial storefront' };
const TYPE = { arm: 'Retractable lateral arm', fixed: 'Stationary welded frame', screen: 'Drop-roll solar screen' };
const TYPES = { arm: 'Retractable', fixed: 'Welded frame', screen: 'Solar screen' };
const MOUNT = { wood: 'Wood siding', stucco: 'Stucco', brick: 'Brick', roof: 'Roof mount' };
const VAL = { straight: 'Straight', scallop: 'Scalloped', wave: 'Wave' };
const FACE = { 135: 'Southeast', 180: 'South', 225: 'Southwest', 270: 'West', 90: 'East', 0: 'North' };
const TIMES = ['8:00 AM', '10:00 AM', '1:00 PM', '2:30 PM'];
const DEF = { app: 'patio', type: 'arm', w: 16, p: 10, fabric: 'forest-block', mesh: 'm-char', openness: 5, valance: 'scallop', frame: 'white', motor: true, sensor: true, led: false, mount: 'wood', face: 225, text: '', font: 'serif', ink: 'cream', place2: 'slope', place: { x: .5, y: .38, s: .6, yaw: 18, pitch: 6 } };

const money = (n) => (n < 0 ? '-' : '') + '$' + Math.abs(Math.round(n)).toLocaleString('en-US');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const letters = (c) => c.app === 'shop' ? (c.text || '').replace(/\s/g, '').length : 0;
const has = (c) => ({ motor: c.type !== 'fixed' && c.motor, sensor: c.type !== 'fixed' && c.motor && c.sensor, led: c.led && (c.type === 'fixed' || c.motor), stripe: c.type !== 'screen' && !!S.fabricOf(c).s });
function price(c, r) {
  const sq = c.w * c.p, h = has(c), L = [], add = (label, amt, note) => { if (amt) L.push({ label, note: note || '', amt: Math.round(amt) }); };
  add(TYPE[c.type], r[c.type + 'Base'] + sq * r[c.type + 'Sq'], sq + ' sq ft at ' + '$' + r[c.type + 'Sq'] + ', plus base unit');
  if (h.stripe) add('Striped fabric', sq * r.stripe, S.fabricOf(c).name);
  if (c.type !== 'screen' && c.valance !== 'straight') add(VAL[c.valance] + ' valance', c.w * r[c.valance], c.w + ' ft');
  if (c.frame !== 'white') add(S.by(S.FRAMES, c.frame).name + ' frame finish', c.w * r.finish, c.w + ' ft');
  if (h.motor) add('Motor and remote', r.motor); if (h.sensor) add('Wind and sun sensor', r.sensor); if (h.led) add('LED lighting', c.w * r.led, c.w + ' ft');
  if (letters(c)) add('Lettering', letters(c) * r.letter, letters(c) + (letters(c) === 1 ? ' letter' : ' letters'));
  add('Installation', r.install + c.w * r.installFt, 'Crew, hardware and delivery'); add({ stucco: 'Stucco anchoring', brick: 'Brick anchoring', roof: 'Roof brackets and flashing' }[c.mount], { stucco: r.mStucco, brick: r.mBrick, roof: r.mRoof }[c.mount] || 0);
  const total = L.reduce((a, b) => a + b.amt, 0), deposit = Math.round(total / 2); return { lines: L, total, deposit, balance: total - deposit };
}
function specs(c) {
  const f = S.fabricOf(c), g = S.geo(c, 1), h = has(c), scr = c.type === 'screen';
  const L = [['Location', APP[c.app]], ['Type', TYPE[c.type]], ['Width', S.dim(c.w)], [scr ? 'Drop' : 'Projection', S.dim(c.p)], ['Coverage', c.w * c.p + ' sq ft'], [scr ? 'Mesh' : 'Fabric', f.name + (scr ? ', ' + c.openness + '% open' : f.s ? ' stripe' : ' solid')]];
  if (!scr) L.push(['Valance', VAL[c.valance] + ', 9 in']); L.push(['Frame finish', S.by(S.FRAMES, c.frame).name], ['Operation', c.type === 'fixed' ? 'Fixed' : h.motor ? 'Motorized with remote' : 'Manual crank']);
  if (c.type !== 'fixed') L.push(['Wind and sun sensor', h.sensor ? 'Yes' : 'No']); L.push(['LED lighting', h.led ? 'Yes' : 'No'], ['Mount surface', MOUNT[c.mount]]);
  L.push(['Mounting height', S.dim(g.M) + ' (to confirm)']); if (letters(c)) L.push(['Lettering', c.text.trim() + ', ' + (scr ? 'on screen' : c.place2 === 'valance' ? 'on valance' : 'on slope')]); return L;
}
const get = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const K = { leads: 'pike-demo-leads', rates: 'pike-demo-rates', draft: 'pike-demo-draft' };
const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const day = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const closed = (d) => [0, 6].includes(d.getDay()) || ['12-25', '01-01', '07-04'].includes(iso(d).slice(5));
function workdays(n, from = 1) { const L = [], d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + from); while (L.length < n) { if (!closed(d)) L.push(iso(d)); d.setDate(d.getDate() + 1); } return L; }
const fmt = (s, o) => day(s).toLocaleDateString('en-US', o || { weekday: 'short', month: 'short', day: 'numeric' });
function sample() {
  const wd = workdays(8), ago = (d, h) => { const t = new Date(); t.setDate(t.getDate() - d); t.setHours(h, 20, 0, 0); return t.toISOString(); };
  const mk = (ref, name, city, zip, addr, cfg, status, received, pref, measure, notes, custNote, adj) => { const c = Object.assign({}, DEF, cfg), q = price(c, DEFAULT_RATES), i = name.toLowerCase().split(' ')[0]; return { ref, name, email: i + '@example.com', phone: '(503) 555-01' + ref.slice(-2), addr, city, zip, cfg: c, lines: q.lines, adj: adj || 0, adjWhy: adj ? 'Two openings, one crew visit' : '', status, received, pref, measure, notes, custNote, photo: null, sample: true }; };
  return [
    mk('PA-2641', 'Marisol Vance', 'Tigard', '97223', '14 Sample Ct', { w: 18, p: 11, fabric: 'navy-block', face: 270, led: true, mount: 'wood' }, 'New Lead', ago(1, 9), { date: wd[2], time: TIMES[1] }, null, '', 'West-facing deck, unusable after 3 PM in summer.'),
    mk('PA-2638', 'Owen Tran', 'Portland', '97214', '220 Example Ave', { app: 'shop', type: 'fixed', w: 24, p: 5, fabric: 'charcoal', valance: 'straight', frame: 'black', mount: 'brick', text: 'Alder & Rye', led: true, motor: false, sensor: false, face: 180 }, 'Site Measure Scheduled', ago(4, 13), { date: wd[1], time: TIMES[2] }, { date: wd[1], time: TIMES[2] }, 'Check for conduit above the door before drilling.', 'Opening in spring. Lettering should match our menu.'),
    mk('PA-2629', 'Judith Sorensen', 'Lake Oswego', '97034', '8 Sample Ln', { app: 'window', type: 'fixed', w: 12, p: 5, fabric: 'wheat-club', valance: 'wave', mount: 'stucco', motor: false, sensor: false, face: 180 }, 'Quote Sent', ago(9, 10), { date: wd[0], time: TIMES[0] }, null, 'Measured at 12 ft 0 in. Fabric sample left with customer.', '', -150),
    mk('PA-2617', 'Calvin Ibarra', 'Beaverton', '97005', '51 Example St', { type: 'screen', w: 14, p: 8, mesh: 'm-bronze', frame: 'bronze', mount: 'wood', openness: 5, face: 270 }, 'In Fabrication', ago(21, 15), { date: wd[0], time: TIMES[0] }, null, 'Housing powder coated. Mesh on the cutting table.', 'Need to block low evening sun on the porch.'),
  ];
}
const total = (l) => l.lines.reduce((a, b) => a + b.amt, 0) + (Number(l.adj) || 0);
const Store = {
  leads() { let L = get(K.leads); if (!Array.isArray(L)) { L = sample(); set(K.leads, L); } return L; }, saveLeads: (L) => set(K.leads, L),
  rates: () => Object.assign({}, DEFAULT_RATES, get(K.rates, {})), saveRates: (r) => set(K.rates, r),
  draft: () => { const c = Object.assign({}, DEF, get(K.draft, {})); c.place = Object.assign({}, DEF.place, c.place); return c; }, saveDraft: (c) => set(K.draft, c),
  reset() { localStorage.removeItem(K.leads); localStorage.removeItem(K.rates); },
  booked(date, time, ref) { return Store.leads().find((l) => l.ref !== ref && l.measure && l.measure.date === date && l.measure.time === time); },
};
window.Pike = { RATE_DEF, DEFAULT_RATES, STATUS, APP, TYPE, TYPES, MOUNT, VAL, FACE, TIMES, DEF, K, money, esc, price, specs, has, letters, Store, total, workdays, fmt, iso, day, closed };
})();
