// One room description drives the 3D view, the plan drawing and the quantities used for pricing. Units are feet.
export const TYPES = {
  kitchen: { n: 'Kitchen', long: 'Kitchen remodel', min: 90, max: 400, step: 5, def: 180, ar: 1.25, on: ['layout', 'cab', 'ctr', 'tile', 'elec', 'plumb', 'appl'] },
  primary: { n: 'Primary bath', long: 'Primary bathroom', min: 80, max: 240, step: 5, def: 125, ar: 1.35, on: ['layout', 'cab', 'ctr', 'tile', 'elec', 'plumb'] },
  guest: { n: 'Guest bath', long: 'Guest bathroom', min: 40, max: 100, step: 2, def: 50, ar: 1.5, on: ['cab', 'ctr', 'tile', 'plumb'] },
  whole: { n: 'Open living', long: 'Whole-home / open-concept living', min: 500, max: 1800, step: 25, def: 850, ar: 1.45, on: ['layout', 'cab', 'ctr', 'tile', 'elec', 'plumb', 'appl'] },
  built: { n: 'Built-ins', long: 'Custom built-ins and finish carpentry', min: 130, max: 420, step: 5, def: 210, ar: 1.5, on: ['cab', 'tile', 'elec'] },
  adu: { n: 'Addition / ADU', long: 'Addition or ADU', min: 320, max: 1000, step: 20, def: 540, ar: 1.6, on: ['layout', 'cab', 'ctr', 'tile', 'elec', 'plumb', 'appl'] },
};
export const qty = (q, u) => q.toLocaleString('en-US') + ' ' + (q === 1 ? u.replace(/s$/, '') : u);
export const TIERS = { essential: 'Essential Refresh', mid: 'Mid-Range Custom', luxury: 'Luxury Architectural' };
export const PALS = { walnut: 'Walnut', forest: 'Forest paint', oak: 'White oak' };
export const TRADES = [
  { k: 'layout', n: 'Layout and wall relocation', u: 'ft of wall' },
  { k: 'cab', n: 'Custom cabinetry', u: 'lin ft' },
  { k: 'ctr', n: 'Quartz or stone countertops', u: 'sq ft' },
  { k: 'tile', n: 'Tile and flooring', u: 'sq ft' },
  { k: 'elec', n: 'Electrical and lighting', u: 'fixtures' },
  { k: 'plumb', n: 'Plumbing fixtures', u: 'fixtures' },
  { k: 'appl', n: 'Built-in appliance integration', u: 'appliances' },
];
export const usable = (type, k) => k !== 'appl' || !/primary|guest/.test(type);
export const T = Object.fromEntries(TRADES.map((t) => [t.k, t]));

const b = (u, y, v, w, h, d, m) => ['b', u, y, v, w, h, d, m]; // box from its min corner
const e = (u, y, v, w, h, d, m) => ['e', u, y, v, w, h, d, m]; // elliptical cylinder, centred in plan
const clamp = (x, a, z) => Math.max(a, Math.min(z, x));

export function buildRoom(cfg) {
  const { type, sf, tier } = cfg, on = (k) => cfg.on.includes(k), lux = tier === 'luxury', ess = tier === 'essential';
  const W = Math.sqrt(sf * TYPES[type].ar), D = sf / W, H = 8.6;
  const q = { layout: 0, cab: 0, ctr: 0, tile: sf, elec: 0, plumb: 0, appl: 0 };
  const items = [], keys = {};
  const add = (t, name, x, z, rot, w, d, sym, parts, key) => { items.push({ t, name, x, z, rot, w, d, sym, parts }); if (key || (t && !keys[t])) { const a = (-rot * Math.PI) / 180; keys[t] = [x + (w / 2) * Math.cos(a) - (d / 2) * Math.sin(a), z + (w / 2) * Math.sin(a) + (d / 2) * Math.cos(a)]; } };

  const fronts = (len, y, h, v, drawer) => {
    const n = Math.max(1, Math.round(len / 1.65)), w = len / n, out = [];
    for (let i = 0; i < n; i++) {
      const rows = drawer ? [[y, h - 0.62], [y + h - 0.58, 0.58]] : [[y, h]];
      rows.forEach(([yy, hh], r) => {
        const u = i * w + 0.03, ww = w - 0.06;
        out.push(b(u, yy, v, ww, hh, 0.06, 'cab'));
        if (!ess && !lux && hh > 0.7) { const s = 0.17; out.push(b(u, yy, v + 0.06, s, hh, 0.04, 'cab'), b(u + ww - s, yy, v + 0.06, s, hh, 0.04, 'cab'), b(u + s, yy, v + 0.06, ww - 2 * s, s, 0.04, 'cab'), b(u + s, yy + hh - s, v + 0.06, ww - 2 * s, s, 0.04, 'cab')); }
        const hv = v + (ess ? 0.06 : 0.1);
        if (r === 1) out.push(b(u + ww / 2 - 0.25, yy + hh / 2 - 0.02, hv, 0.5, 0.04, 0.07, 'pull'));
        else out.push(b(i % 2 ? u + 0.08 : u + ww - 0.12, drawer ? yy + hh - 0.75 : yy + 0.15, hv, 0.04, lux ? 0.9 : 0.5, 0.07, 'pull'));
      });
    }
    return out;
  };
  const base = (x, z, rot, len, dep = 2, key) => { if (len < 0.4) return; q.cab += len; add('cab', 'Base cabinets', x, z, rot, len, dep, 'cab', [b(0, 0, 0, len, 0.35, dep - 0.25, 'dark'), b(0, 0.35, 0, len, 2.5, dep - 0.08, 'cab'), ...fronts(len, 0.38, 2.43, dep - 0.08, true)], key); };
  const top = (x, z, rot, len, dep = 2.1, key) => { if (len < 0.4) return; q.ctr += len * dep; add('ctr', 'Countertop', x, z, rot, len, dep, 'ctr', [b(0, 2.85, 0, len, lux ? 0.18 : 0.12, dep, 'ctr')], key); };
  const upper = (x, z, rot, len) => { if (len < 0.6) return; const h = lux ? 3.6 : 2.6; q.cab += len; add('cab', 'Upper cabinets', x, z, rot, len, 1.1, 'upper', [b(0, 4.5, 0, len, h, 1.02, 'cab'), ...fronts(len, 4.52, h - 0.04, 1.02), b(0, 4.44, 0.1, len, 0.05, 0.85, on('elec') ? 'glow' : 'cab')]); };
  const splash = (x, z, rot, len, h = 1.5) => { q.tile += len * h; add('tile', 'Backsplash tile', x, z, rot, len, 0.06, null, [b(0, 2.97, 0, len, h, 0.05, 'tile')]); };
  const sink = (x, z, rot, w = 2.3, name = 'Sink and faucet', y = 2.9) => { q.plumb++; add('plumb', name, x, z, rot, w, 1.9, 'sink', [b(0, y, 0.45, w, 0.09, 1.15, 'steelrim'), b(0.09, y + 0.02, 0.54, w - 0.18, 0.08, 0.97, 'basin'), ['f', w / 2, y + 0.08, 0.3, 0.06, 1.15, 0.75, 'metal']]); };
  const range = (x, z, rot, w) => { q.appl++; add('appl', 'Range', x, z, rot, w, 2.1, 'range', [b(0, 0.25, 0, w, 2.7, 2.08, 'steel'), b(0.25, 0.8, 2.08, w - 0.5, 1.15, 0.03, 'dark'), b(0.2, 2.1, 2.1, w - 0.4, 0.08, 0.12, 'metal'), b(0.05, 2.95, 0.1, w - 0.1, 0.05, 1.9, 'dark'), ...[0.28, 0.72].flatMap((f) => [0.65, 1.5].map((v) => e(w * f, 3, v, 0.62, 0.05, 0.62, 'iron'))), ...[0.2, 0.4, 0.6, 0.8].map((f) => b(w * f - 0.07, 2.55, 2.08, 0.14, 0.14, 0.1, 'metal'))], true); };
  const hood = (x, z, rot, w) => { q.appl++; add('appl', 'Range hood', x, z, rot, w, 1.6, null, lux ? [b(0, 5.2, 0, w, 0.5, 1.7, 'plaster'), b(0.35, 5.7, 0, w - 0.7, H - 5.7, 1.25, 'plaster'), b(0, 5.12, 0, w, 0.09, 1.72, 'metal')] : [b(0, 5.3, 0, w, 0.3, 1.6, 'steel'), b(w / 2 - 0.5, 5.6, 0, 1, H - 5.6, 0.95, 'steel')]); };
  const fridge = (x, z, rot, w = 3) => { q.appl++; add('appl', 'Refrigerator', x, z, rot, w, 2.4, 'fridge', [b(0, 0.15, 0, w, 6, 2.25, 'steel'), b(w / 2 - 0.02, 2.2, 2.24, 0.04, 3.9, 0.03, 'dark'), b(0.03, 2.12, 2.24, w - 0.06, 0.05, 0.03, 'dark'), b(w / 2 - 0.2, 2.8, 2.27, 0.07, 2, 0.12, 'metal'), b(w / 2 + 0.13, 2.8, 2.27, 0.07, 2, 0.12, 'metal'), b(0.4, 1.85, 2.27, w - 0.8, 0.07, 0.12, 'metal')]); };
  const dishw = (x, z, rot) => { q.appl++; add('appl', 'Dishwasher', x, z, rot, 2, 2, 'dw', [b(0, 0.35, 0, 2, 2.5, 1.95, 'steel'), b(0.2, 2.5, 1.95, 1.6, 0.08, 0.1, 'metal'), b(0, 0, 0, 2, 0.35, 1.75, 'dark')]); };
  const pend = (x, z, y = 5.7) => { q.elec++; add('elec', 'Pendant light', x - 0.4, z - 0.4, 0, 0.8, 0.8, 'pendant', [e(0.4, y + 0.7, 0.4, 0.04, H - y - 0.7, 0.04, 'dark'), ess ? ['s', 0.4, y + 0.3, 0.4, 0.7, 0.7, 0.7, 'glow'] : ['k', 0.4, y, 0.4, 0.95, 0.7, 0.95, 'shade'], e(0.4, y - 0.02, 0.4, 0.5, 0.05, 0.5, 'glow')]); };
  const cans = (n, x0, z0, x1, z1) => { for (let i = 0; i < n; i++) { q.elec++; const c = Math.ceil(n / 2), row = i < c ? 0 : 1, k = row ? i - c : i, m = row ? n - c : c; add('elec', 'Recessed light', x0 + ((x1 - x0) * (k + 0.5)) / m - 0.25, row ? z1 : z0, 0, 0.5, 0.5, 'can', []); } };
  const sconce = (x, z, rot, y = 5.4) => { q.elec++; add('elec', 'Wall sconce', x, z, rot, 0.4, 0.4, 'sconce', [b(0.12, y + 0.1, 0, 0.16, 0.5, 0.12, 'metal'), e(0.2, y, 0.25, 0.26, 0.8, 0.26, 'glow')]); };
  const mirror = (x, z, rot, w) => add('cab', 'Mirror', x, z, rot, w, 0.1, null, [b(0, 3.7, 0, w, 3, 0.07, lux ? 'pull' : 'dark'), b(0.07, 3.77, 0.03, w - 0.14, 2.86, 0.06, 'mirror')]);
  const window_ = (x, z, rot, w, y = 3.7, h = 3) => add(null, 'Window', x, z, rot, w, 0.05, 'window', [b(0, y, 0, w, h, 0.1, 'trim'), b(0.14, y + 0.14, 0.05, w - 0.28, h - 0.28, 0.07, 'sky'), b(w / 2 - 0.04, y + 0.1, 0.06, 0.08, h - 0.2, 0.08, 'trim'), b(-0.1, y - 0.12, 0, w + 0.2, 0.12, 0.3, 'trim')]);
  const toilet = (x, z, rot) => { q.plumb++; add('plumb', 'Toilet', x, z, rot, 1.5, 2.4, 'toilet', [b(0.05, 1.2, 0.05, 1.4, 1.4, 0.65, 'china'), b(0, 2.6, 0, 1.5, 0.1, 0.75, 'china'), b(0.3, 0, 0.3, 0.9, 1.25, 1.3, 'china'), e(0.75, 0.75, 1.5, 1.25, 0.55, 1.7, 'china'), e(0.75, 1.3, 1.5, 1.3, 0.09, 1.75, 'china')]); };
  const vanity = (x, z, rot, len, key) => {
    base(x, z, rot, len, 1.8, key); top(x, z, rot, len, 1.85, key); splash(x, z, rot, len, 0.5);
    const two = len >= 4.7, a = (-rot * Math.PI) / 180, at = (u) => [x + u * Math.cos(a), z + u * Math.sin(a)];
    (two ? [len * 0.27, len * 0.73] : [len / 2]).forEach((c) => { const sw = Math.min(1.6, len - 0.5), mw = Math.min(two ? len * 0.36 : len - 0.7, 2.6), p = at(c - sw / 2), m = at(c - mw / 2); q.plumb++; add('plumb', 'Vanity sink and faucet', p[0], p[1], rot, sw, 1.7, 'sink', [b(0, 2.93, 0.45, sw, 0.08, 1, 'china'), b(0.1, 2.95, 0.53, sw - 0.2, 0.08, 0.84, 'basin'), ['f', sw / 2, 3, 0.28, 0.05, 0.6, 0.5, 'metal']]); mirror(m[0], m[1], rot, mw); const s = at(c + mw / 2 + 0.06); if (c + mw / 2 + 0.4 < len + 0.3) sconce(s[0], s[1], rot, 4.8); });
  };
  const wall = (x, z, w, d, name = 'Existing wall', h = H) => { q.layout += Math.max(w, d); add('layout', name, x, z, 0, w, d, 'demo', [b(0, 0, 0, w, h, d, 'wall')], true); items[items.length - 1].h = h; };
  const stools = (x, z, n, gap) => { for (let i = 0; i < n; i++) add(null, 'Stool', x + gap * (i + 0.5) - 0.65, z, 0, 1.3, 1.3, 'stool', [e(0.65, 2.05, 0.65, 1.25, 0.16, 1.2, 'leather'), ...[[0.25, 0.25], [1, 0.25], [0.25, 1], [1, 1]].map(([u, v]) => b(u, 0, v, 0.08, 2.05, 0.08, 'iron')), b(0.25, 0.7, 0.25, 0.83, 0.06, 0.06, 'iron'), b(0.25, 0.7, 1, 0.83, 0.06, 0.06, 'iron')]); };
  const island = (x, z, len, dep = 3.2) => { q.cab += len; q.ctr += (len + 0.4) * (dep + 0.4) + (lux ? 2 * dep * 2.8 : 0);
    add('cab', 'Island cabinets', x, z, 0, len, dep, 'cab', [b(0, 0, 0.2, len, 0.35, dep - 1.3, 'dark'), b(0, 0.35, 0.1, len, 2.5, dep - 1.1, 'cab'), ...Array.from({ length: Math.round(len / 1.7) }, (_, i, n = Math.round(len / 1.7)) => b((i * len) / n + 0.06, 0.45, dep - 1, len / n - 0.12, 2.3, 0.05, 'cab'))]);
    add('ctr', 'Island countertop', x - 0.2, z - 0.1, 0, len + 0.4, dep + 0.3, 'ctr', [b(0, 2.85, 0, len + 0.4, lux ? 0.2 : 0.13, dep + 0.3, 'ctr'), ...(lux ? [b(0, 0, 0, 0.2, 2.85, dep + 0.3, 'ctr'), b(len + 0.2, 0, 0, 0.2, 2.85, dep + 0.3, 'ctr')] : [])], true);
    const n = Math.max(2, Math.floor(len / 2.1)); stools(x, z + dep - 0.45, n, len / n);
    const pn = len > 6.5 ? 3 : 2; for (let i = 0; i < pn; i++) pend(x + (len * (i + 0.5)) / pn, z + dep / 2); };
  const sofa = (x, z, rot, w) => add(null, 'Sofa', x, z, rot, w, 3.1, 'sofa', [b(0, 0.35, 0, w, 1, 3.1, 'fabric'), b(0, 1.35, 0, w, 1.3, 0.85, 'fabric'), b(0, 1.35, 0, 0.65, 0.75, 3.1, 'fabric'), b(w - 0.65, 1.35, 0, 0.65, 0.75, 3.1, 'fabric'), ...[0, 1].map((i) => b(0.7 + (i * (w - 1.4)) / 2, 1.35, 0.85, (w - 1.4) / 2 - 0.05, 0.35, 2.2, 'fabric2')), b(0.2, 0, 0.2, w - 0.4, 0.35, 2.7, 'dark')]);
  const rug = (x, z, w, d) => add(null, 'Rug', x, z, 0, w, d, 'rug', [b(0, 0, 0, w, 0.05, d, 'rug')]);
  const table = (x, z, w, d, h = 1.35, name = 'Table') => add(null, name, x, z, 0, w, d, 'table', [b(0, h - 0.14, 0, w, 0.14, d, 'wood'), ...[[0.15, 0.15], [w - 0.35, 0.15], [0.15, d - 0.35], [w - 0.35, d - 0.35]].map(([u, v]) => b(u, 0, v, 0.2, h - 0.14, 0.2, 'wood'))]);
  const chair = (x, z, rot) => add(null, 'Chair', x, z, rot, 1.5, 1.5, 'stool', [b(0, 1.4, 0, 1.5, 0.15, 1.5, 'leather'), b(0, 1.55, 0, 1.5, 1.3, 0.12, 'wood'), ...[[0.05, 0.05], [1.35, 0.05], [0.05, 1.35], [1.35, 1.35]].map(([u, v]) => b(u, 0, v, 0.1, 1.4, 0.1, 'wood'))]);
  const dining = (x, z, w) => { table(x, z, w, 3.2, 2.5, 'Dining table'); const n = Math.floor(w / 2.1); for (let i = 0; i < n; i++) { const cx = x + (w * (i + 0.5)) / n; chair(cx - 0.75, z - 1.2, 0); chair(cx + 0.75, z + 4.4, 180); } };

  // L-shaped kitchen: back run from x=0 to X, left run down to Z.
  const lkit = (X, Z, rw) => {
    const fx = X - 3.05, rx = clamp((2.1 + fx) / 2 - rw / 2 + 0.3, 2.2, fx - rw - 0.3);
    base(0, 0, 0, rx, 2, true); base(rx + rw, 0, 0, fx - rx - rw); top(0, 0, 0, rx); top(rx + rw, 0, 0, fx - rx - rw);
    range(rx, 0, 0, rw); hood(rx, 0, 0, rw); fridge(fx, 0, 0);
    upper(0, 0, 0, rx - 0.05); upper(rx + rw + 0.05, 0, 0, fx - rx - rw - 0.1); splash(0, 0, 0, fx);
    const L = Z - 2.1, sc = 2.1 + L / 2, dw = L > 5.6;
    if (L > 2.2) { const s0 = sc - 1.2, s1 = sc + 1.2; if (dw) { base(0, s1, 90, s1 - 2.1); dishw(0, s1 + 2, 90); base(0, Z, 90, Z - s1 - 2); } else base(0, Z, 90, L); top(0, Z, 90, L); sink(0, sc + 1.15, 90); splash(0, Z, 90, L, 0.7); window_(0, sc + 1.8, 90, 3.6, 3.8, 2.9); if (!dw) q.appl += 0; }
  };

  const walls = { door: [W * ({ built: 0.4, adu: 0.42 }[type] || 0.6), Math.min(2.8, W * 0.35)] };
  if (type === 'kitchen') {
    const px = W * 0.74, open = on('layout'), X = open ? W - 0.4 : px - 0.15, Z = Math.min(D - 2.4, 12);
    wall(px, 0, 0.45, D * 0.55);
    lkit(Math.max(X, 9), Z, lux ? 4 : 2.5);
    const ix = 5.5, iz = 5.3, il = Math.min((open ? W - 3 : px - 2.6) - ix, 9);
    if (il >= 3.8 && D - iz - 2.7 >= 2.6) island(ix, iz, il, 2.9); else { pend(W * 0.45, D * 0.6); pend(W * 0.6, D * 0.6); }
    cans(clamp(Math.round(sf / 32), 4, 10), 2.5, 3.6, W - 1, D - 2);
    keys.tile = [W * 0.86, D * 0.8];
  } else if (type === 'primary') {
    const sw = clamp(W * 0.33, 3.5, 5.5), sx = W - sw, open = on('layout'), sd = open ? D * 0.66 : D * 0.5, vl = clamp(sx - 3.2, 3, 7.5);
    vanity(0.5, 0, 0, vl, true); toilet(sx - 2.1, 0.02, 0);
    wall(sx - 0.45, 0, 0.45, D * 0.6);
    q.plumb += 2; q.tile += (sw + sd) * 7.4;
    add('tile', 'Shower wall tile', sx, 0, 0, sw, 0.08, null, [b(0, 0.05, 0, sw, 7.6, 0.07, 'tile'), b(sw * 0.3, 3.6, 0.06, 1.3, 1.1, 0.02, 'dark')]);
    add('plumb', 'Walk-in shower', sx, 0.1, 0, sw, sd, 'shower', [b(0, 0, 0, sw, 0.12, sd, 'pan'), b(sw * 0.68, 3.4, 0, 0.35, 0.35, 0.12, 'metal'), b(sw * 0.72, 4, 0, 0.08, 2.9, 0.1, 'metal'), b(sw * 0.72, 6.85, 0, 0.08, 0.08, 1.2, 'metal'), e(sw * 0.73, 6.75, 1.2, 0.85, 0.08, 0.85, 'metal'), b(0, 0.1, sd - 0.06, sw * 0.55, 6.6, 0.05, 'glass'), b(0, 6.7, sd - 0.08, sw * 0.55, 0.07, 0.09, 'metal'), ...(open ? [b(0, 0.1, 0, 0.05, 6.6, sd, 'glass'), b(0, 6.7, 0, 0.07, 0.07, sd, 'metal')] : [])]);
    const tl = clamp(D - 3.4, 4.2, 5.8), tz = D - 0.5 - tl;
    q.plumb++; add('plumb', 'Soaking tub', 0.35, tz, 0, 2.7, tl, 'tub', [e(1.35, 0, tl / 2, 2.3, 1.95, tl - 0.4, 'china'), e(1.35, 1.7, tl / 2, 2.7, 0.27, tl, 'china'), e(1.35, 1.78, tl / 2, 2.25, 0.21, tl - 0.45, 'basin'), e(2.85, 0, tl / 2, 0.09, 3, 0.09, 'metal'), b(2.2, 2.95, tl / 2 - 0.04, 0.7, 0.08, 0.08, 'metal')]);
    window_(0, tz + tl / 2 + 1.7, 90, 3.4, 3.4, 3.4);
    rug(3.8, 2.3, Math.min(3.6, vl - 1), 1.9);
    cans(clamp(Math.round(sf / 30), 3, 7), 3.5, 3, W - 1, D - 1.5); keys.tile = [W * 0.5, D * 0.78]; keys.plumb = [1.7, tz + tl * 0.5];
  } else if (type === 'guest') {
    const open = on('layout'), tl = Math.min(D - 0.1, 5.6), tw = open ? 3.2 : 2.6;
    wall(tw, 0, 0.4, D * 0.42, 'Tub wing wall');
    q.tile += (tw + D) * (open ? 7.4 : 5.6);
    add('tile', 'Shower wall tile', 0, 0, 0, tw, 0.08, null, [b(0, 0.1, 0, tw, 7.5, 0.07, 'tile'), b(0, 0.1, 0, 0.07, 7.5, tl, 'tile')]);
    q.plumb += 2;
    const head = [b(tw * 0.5, 4, 0.06, 0.08, 2.7, 0.1, 'metal'), b(tw * 0.5, 6.6, 0.06, 0.08, 0.08, 1, 'metal'), e(tw * 0.51, 6.5, 1.1, 0.75, 0.08, 0.75, 'metal'), b(tw * 0.44, 3.2, 0.06, 0.32, 0.32, 0.12, 'metal')];
    if (open) add('plumb', 'Walk-in shower', 0, 0, 0, tw, tl, 'shower', [b(0, 0, 0, tw, 0.14, tl, 'pan'), b(tw - 0.05, 0.14, 0, 0.05, 6.5, tl * 0.6, 'glass'), b(tw - 0.07, 6.64, 0, 0.08, 0.07, tl * 0.6, 'metal'), ...head]);
    else add('plumb', 'Tub and shower', 0.07, 0.07, 0, tw - 0.07, tl - 0.07, 'tubsq', [b(0, 0, 0, tw - 0.07, 1.55, tl - 0.07, 'china'), b(0.28, 1.53, 0.3, tw - 0.63, 0.04, tl - 0.7, 'basin'), ...head]);
    toilet(tw + 0.75, 0.02, 0); vanity(tw + 2.7, 0, 0, clamp(W - tw - 2.9, 2, 6), true);
    cans(clamp(Math.round(sf / 25), 2, 4), tw + 0.6, 2.8, W - 0.4, D - 1.4); keys.tile = [tw + 1.2, D * 0.8];
  } else if (type === 'whole') {
    const px = W * 0.47, open = on('layout'), X = Math.min(px - 0.3, 18), Z = clamp(D * 0.5, 9, 14);
    wall(px, 0, 0.45, D * 0.58);
    lkit(X, Z, lux ? 4 : 3);
    const il = Math.min(X - 5.6 - (open ? 0 : 1.5), 10); island(5.7, 5.7, Math.max(4, il), 3.2);
    const dw = clamp(px - 6, 4.4, 9), dz = Math.max(D - 5.9, 12); dining(2.6, Math.min(dz, D - 5.6), dw); pend(2.6 + dw / 2, Math.min(dz, D - 5.6) + 1.6, 5.6);
    const lx = px + 1.6, lw = W - lx - 1, fw = clamp(lw * 0.42, 5, 8), fx = lx + lw / 2 - fw / 2;
    fire(fx, fw); shelf(fx - Math.min(4, fx - px - 0.7) - 0.05, Math.min(4, fx - px - 0.7)); shelf(fx + fw + 0.05, Math.min(4, W - fx - fw - 0.4));
    const sw = clamp(lw * 0.55, 6, 9), cx = fx + fw / 2; rug(cx - sw / 2 - 1, 4.6, sw + 2, 8.6); table(cx - 2, 7.3, 4, 2.2, 1.35, 'Coffee table'); sofa(cx + sw / 2, Math.min(D * 0.62, 14.5) - 0 , 180, sw);
    if (lw > 13) sofa(cx + sw / 2 + 4.2, 6.3, -90, 3.4);
    cans(clamp(Math.round(sf / 60), 8, 22), 2.6, 4, W - 2, D - 3); keys.tile = [W * 0.9, D * 0.82];
  } else if (type === 'built') {
    const fw = clamp(W * 0.32, 4.6, 7), fx = W / 2 - fw / 2 + 0.6;
    fire(fx, fw, true); const wetbar = on('plumb') || on('appl');
    wall(W * 0.74, D * 0.64, 0.45, D * 0.36, 'Existing half wall', 3.4);
    shelf(2.2, fx - 2.25, true); shelf(fx + fw + 0.05, W - fx - fw - 0.35);
    q.plumb = 1; q.appl = 1;
    const seat0 = wetbar ? 5.6 : 2.4, seat1 = D - 0.4, sl = seat1 - seat0;
    q.cab += sl; q.ctr += 9;
    add('cab', 'Window seat', 0, seat1, 90, sl, 1.9, 'cab', [b(0, 0, 0, sl, 1.45, 1.85, 'cab'), ...fronts(sl, 0.1, 1.25, 1.85), b(0, 1.45, 0, sl, 0.35, 1.9, 'cushion'), b(0.2, 1.8, 0.1, 1.3, 1.2, 0.4, 'fabric2')]);
    window_(0, seat1 - 0.3, 90, sl - 0.6, 2.5, 4.2);
    if (wetbar) { q.cab += 3; add('cab', 'Bar cabinets', 0, 5.4, 90, 3, 2, 'cab', [b(0, 0.35, 0, 3, 2.5, 1.9, 'cab'), ...fronts(3, 0.4, 2.4, 1.9, true)]); add('ctr', 'Bar countertop', 0, 5.4, 90, 3.2, 2.1, 'ctr', [b(0, 2.85, 0, 3.1, 0.13, 2.05, 'ctr')], true);
      if (on('plumb')) { q.plumb = 0; sink(0, 5.2, 90, 1.3, 'Bar sink'); } if (on('appl')) add('appl', 'Beverage fridge', 0, 3.9, 90, 1.5, 2.05, 'dw', [b(0, 0.35, 1.9, 1.45, 2.45, 0.15, 'dark'), b(0.1, 2.4, 2.05, 1.2, 0.07, 0.08, 'metal')]); }
    sconce(fx - 0.6, 1.25, 0, 6.6); sconce(fx + fw + 0.25, 1.25, 0, 6.6);
    rug(W / 2 - 3.6, 3.6, 8.4, Math.min(5.8, D - 4.6)); table(W / 2 - 1.2, 5, 3.6, 2, 1.35, 'Coffee table'); chair(4, D - 3.6, 120);
    cans(clamp(Math.round(sf / 40), 3, 8), 3, 4, W - 1.5, D - 2); keys.tile = [fx + fw / 2, 1.6]; keys.plumb = [0.9, 4.4]; keys.appl = [0.9, 3];
  } else {
    const bw = clamp(W * 0.27, 7, 10), bx = W - bw, bz = clamp(D * 0.42, 6, 8.5), X = clamp(W * 0.42, 9.5, 14), cut = 3.4;
    lkit2(X); 
    add(null, 'Bath wall', bx - 0.4, 0, 0, 0.4, bz + 0.4, 'wallnew', [b(0, 0, 0, 0.4, cut, bz + 0.4, 'wall'), b(0, cut, 0, 0.4, 0.05, bz + 0.4, 'cap')]);
    add(null, 'Bath wall', bx, bz, 0, bw - 2.8, 0.4, 'wallnew', [b(0, 0, 0, bw - 2.8, cut, 0.4, 'wall'), b(0, cut, 0, bw - 2.8, 0.05, 0.4, 'cap')]);
    vanity(bx + 0.2, 0, 0, bw - 5.6 > 2 ? bw - 5.4 : 2, false); toilet(W - 5.2, 0.02, 0); q.plumb++; q.tile += 60;
    add('plumb', 'Shower', W - 3.2, 0, 0, 3.2, Math.min(bz, 5), 'shower', [b(0, 0, 0, 3.2, 0.12, Math.min(bz, 5), 'pan'), b(0, 0.12, 0, 0.05, 6.4, 3, 'glass'), b(1.5, 6.4, 0, 0.08, 0.08, 1, 'metal'), e(1.54, 6.3, 1, 0.75, 0.08, 0.75, 'metal')]);
    add('tile', 'Shower wall tile', W - 3.2, 0, 0, 3.2, 0.06, null, [b(0, 0.1, 0, 3.2, 7.4, 0.05, 'tile')]);
    const wx = Math.max(bx - 3.4, X + 0.8), wl = D - bz - 3.4; q.layout = W - wx;
    if (on('layout')) add('layout', 'New bedroom wall', wx, bz + 2.8, 0, 0.4, D - bz - 2.8, 'wallnew', [b(0, 0, 0, 0.4, cut, D - bz - 2.8, 'wall'), b(0, cut, 0, 0.4, 0.05, D - bz - 2.8, 'cap')], true);
    else keys.layout = [wx, D * 0.8];
    add(null, 'Bed', W - 0.25, D - 0.6 - Math.min(5.2, wl), -90, Math.min(5.2, wl), 6.6, 'bed', [b(0, 0.4, 0, Math.min(5.2, wl), 0.7, 6.6, 'wood'), b(0.05, 1.1, 0.1, Math.min(5.1, wl - 0.1), 0.7, 6.4, 'linen'), b(0.02, 1.2, 2.4, Math.min(5.16, wl - 0.04), 0.66, 4.15, 'fabric'), b(0, 0.4, -0.2, Math.min(5.2, wl), 2.9, 0.2, 'wood'), b(0.4, 1.8, 0.3, 1.9, 0.35, 1.3, 'fabric2'), b(Math.min(5.2, wl) - 2.3, 1.8, 0.3, 1.9, 0.35, 1.3, 'fabric2')]);
    const sw = clamp(wx - 7, 5.4, 7.5); rug(1.6, D - 8.2, sw + 1.6, 6.2); sofa(2.4 + sw, D - 0.6, 180, sw); table(2.4 + sw / 2 - 1.8, D - 6.4, 3.6, 1.8, 1.35, 'Coffee table');
    window_(0, D - 2.4, 90, 5, 2.6, 4.2); cans(clamp(Math.round(sf / 55), 6, 16), 2, 4.6, W - 2, D - 2.6); pend(X * 0.5, 3.6); keys.tile = [wx * 0.62, D * 0.46]; keys.plumb = [W - 1.6, 3.6];
  }
  function lkit2(X) { const rw = 2.5, fx = X - 3.05, rx = 4.7; base(0, 0, 0, rx, 2, true); base(rx + rw, 0, 0, fx - rx - rw); top(0, 0, 0, rx, 2.1, true); top(rx + rw, 0, 0, fx - rx - rw); range(rx, 0, 0, rw); hood(rx, 0, 0, rw); fridge(fx, 0, 0); splash(0, 0, 0, fx); sink(1.6, 0, 0); upper(rx + rw + 0.05, 0, 0, fx - rx - rw - 0.1); window_(1, 0, 0, 3.4, 4.1, 2.8); }
  function fire(x, w, big) {
    const fd = 1.4; q.tile += w * 7; q.cab += w;
    add('tile', 'Stone fireplace surround', x, 0, 0, w, fd, 'fire', [b(0, 0, 0, w, 4.6, fd, 'ledge'), b(0, 4.6, 0, w, H - 4.6, fd - 0.35, lux ? 'ledge' : 'wall'), b(w / 2 - 1.6, 0.55, fd - 0.02, 3.2, 2.5, 0.05, 'dark'), b(w / 2 - 1.35, 0.8, fd, 2.7, 0.25, 0.06, 'ember')], true);
    add('ctr', 'Stone hearth', x - 0.3, fd, 0, w + 0.6, 1.3, 'ctr', [b(0, 0, 0, w + 0.6, 0.4, 1.3, 'ctr')], big); q.ctr += (w + 0.6) * 1.3;
    add('cab', 'Wood mantel', x - 0.25, 0, 0, w + 0.5, fd + 0.45, 'upper', [b(0, 4.6, 0, w + 0.5, 0.55, fd + 0.45, 'cab')]);
  }
  function shelf(x, w, key) {
    if (w < 1.3) return; const n = Math.max(1, Math.round(w / 2.6)), top_ = lux ? H - 0.1 : 7.4, ps = [b(0, 0, 0, w, 2.6, 1.5, 'cab'), ...fronts(w, 0.25, 2.25, 1.5), b(0, 2.6, 0, w, 0.12, 1.6, 'cab'), b(0, 2.72, 0, w, top_ - 2.72, 0.08, 'cab'), b(0, top_ - 0.15, 0, w, 0.18, 1.25, 'cab')];
    for (let i = 0; i <= n; i++) ps.push(b(clamp((i * w) / n - 0.05, 0, w - 0.1), 2.72, 0, 0.1, top_ - 2.72, 1.15, 'cab'));
    for (let y = 3.9; y < top_ - 0.8; y += 1.2) ps.push(b(0, y, 0, w, 0.09, 1.1, 'cab'));
    const cols = ['bk1', 'bk2', 'bk3', 'linen'];
    for (let i = 0; i < n; i++) for (let r = 0; r * 1.2 + 3.9 < top_; r++) { const y = 2.75 + r * 1.2; let u = (i * w) / n + 0.2; const lim = (i * w) / n + (w / n) * ((i + r) % 2 ? 0.55 : 0.8); for (let j = 0; u < lim; j++) { const bw = 0.1 + ((j * 7 + r * 3 + i) % 4) * 0.035; ps.push(b(u, y, 0.15, bw, 0.62 + ((j * 5 + r) % 3) * 0.09, 0.65, cols[(j + r * 2 + i) % 4])); u += bw + 0.01; } }
    q.cab += w * 2; add('cab', 'Built-in shelving', x, 0, 0, w, 1.5, 'shelf', ps, key);
  }
  for (const k in q) q[k] = Math.max(1, Math.round(q[k]));
  return { W, D, H, items, q, keys, walls };
}

const f1 = (n) => +n.toFixed(1), ftin = (n) => { let f = Math.floor(n), i = Math.round((n - f) * 12); if (i === 12) { f++; i = 0; } return f + "'-" + i + '"'; };
export const dims = (cfg) => { const w = Math.sqrt(cfg.sf * TYPES[cfg.type].ar); return ftin(w) + ' × ' + ftin(cfg.sf / w); };
let uid = 0;
export function planSVG(cfg, opt = {}) {
  const r = opt.room || buildRoom(cfg), { W, D } = r, mini = opt.mini, z = opt.z || 1, S = mini ? 90 / Math.max(W, D * 1.3) : 560 / Math.max(W, D * 1.45), w = W * S, d = D * S, wt = mini ? 3 : Math.max(6, 0.42 * S), m = mini ? 5 : wt + 32 + 18 * z, id = 'p' + ++uid, on = (k) => cfg.on.includes(k), bath = /primary|guest/.test(cfg.type);
  const L = (x1, y1, x2, y2, c = '') => '<line x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '" class="' + c + '"/>', RR = (x, y, a, c, k = '', rx = 0) => '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(Math.max(0, a)) + '" height="' + f1(Math.max(0, c)) + '" class="' + k + '" rx="' + rx + '"/>', C = (x, y, a, k = '') => '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(a) + '" class="' + k + '"/>', EL = (x, y, a, c) => '<ellipse cx="' + f1(x) + '" cy="' + f1(y) + '" rx="' + f1(a) + '" ry="' + f1(c) + '"/>';
  const sym = (s, a, c) => ({
    cab: () => RR(0, 0, a, c), ctr: () => RR(0, 0, a, c), upper: () => RR(0, 0, a, c, 'dash'), dw: () => RR(0, 0, a, c) + L(0, c * 0.85, a, c * 0.85), rug: () => RR(0, 0, a, c, 'thin'),
    sink: () => RR(0, c * 0.25, a, c * 0.6, '', 3) + C(a / 2, c * 0.2, 0.09 * S), range: () => RR(0, 0, a, c) + [0.28, 0.72].map((x) => [0.3, 0.7].map((y) => C(a * x, c * y, 0.33 * S)).join('')).join(''),
    fridge: () => RR(0, 0, a, c) + L(0, 0, a, c) + L(a, 0, 0, c), toilet: () => RR(0, 0, a, c * 0.3, '', 2) + EL(a / 2, c * 0.63, a * 0.42, c * 0.35), tub: () => EL(a / 2, c / 2, a / 2, c / 2) + EL(a / 2, c / 2, a * 0.4, c * 0.43), tubsq: () => RR(0, 0, a, c) + RR(a * 0.13, c * 0.07, a * 0.74, c * 0.86, '', a * 0.3),
    shower: () => RR(0, 0, a, c) + L(0, 0, a, c) + L(a, 0, 0, c) + C(a / 2, c / 2, 0.16 * S), pendant: () => C(a / 2, c / 2, a / 2) + L(0, c / 2, a, c / 2) + L(a / 2, 0, a / 2, c), can: () => C(a / 2, c / 2, a / 2), sconce: () => C(a / 2, c / 2, a / 2) + L(0, 0, a, 0),
    demo: () => RR(0, 0, a, c), wallnew: () => RR(0, 0, a, c, 'wl'), sofa: () => RR(0, 0, a, c, '', 4) + L(0, c * 0.27, a, c * 0.27) + L(a / 2, c * 0.27, a / 2, c), bed: () => RR(0, 0, a, c, '', 3) + L(0, c * 0.36, a, c * 0.36) + RR(a * 0.08, c * 0.05, a * 0.37, c * 0.2, '', 3) + RR(a * 0.55, c * 0.05, a * 0.37, c * 0.2, '', 3), table: () => RR(0, 0, a, c), stool: () => RR(0, 0, a, c, '', a * 0.3), shelf: () => RR(0, 0, a, c) + Array.from({ length: Math.max(0, Math.round(a / S / 2.6) - 1) }, (_, i, n = Math.round(a / S / 2.6)) => L((a * (i + 1)) / n, 0, (a * (i + 1)) / n, c)).join(''),
    fire: () => RR(0, 0, a, c) + RR(a / 2 - 1.6 * S, c * 0.35, 3.2 * S, c * 0.65), window: () => '',
  })[s]();
  let o = '';
  if (on('tile') && !mini) o += '<defs><pattern id="' + id + '" width="' + (bath ? S : S * 4) + '" height="' + (bath ? S : S) + '" patternUnits="userSpaceOnUse"><path d="M0 0H' + 4 * S + (bath ? 'M0 0V' + S : 'M0 0V' + S / 2 + 'M' + 2 * S + ' ' + S / 2 + 'V' + S + 'M0 ' + S / 2 + 'H' + 4 * S) + '" class="hatch"/></pattern></defs>' + RR(0, 0, w, d, 'floor') + '<rect width="' + f1(w) + '" height="' + f1(d) + '" style="fill:url(#' + id + ')"/>';
  else o += RR(0, 0, w, d, 'floor');
  const dx = r.walls.door[0] * S, dw = r.walls.door[1] * S;
  o += '<g class="wl">' + RR(-wt, -wt, w + 2 * wt, wt) + RR(-wt, 0, wt, d) + RR(w, 0, wt, d) + RR(-wt, d, dx + wt, wt) + RR(dx + dw, d, w - dx - dw + wt, wt) + '</g>';
  if (!mini) o += '<path class="door" d="M' + f1(dx) + ' ' + f1(d) + 'V' + f1(d - dw) + 'A' + f1(dw) + ' ' + f1(dw) + ' 0 0 1 ' + f1(dx + dw) + ' ' + f1(d) + '"/>';
  const order = (i) => (i.sym === 'rug' ? 0 : !i.t ? 1 : i.t === 'elec' ? 4 : i.t === 'ctr' ? 2.5 : i.t === 'plumb' || i.t === 'appl' ? 3 : 2);
  for (const i of [...r.items].sort((a, z) => order(a) - order(z))) {
    if (!i.sym || (mini && /can|sconce|rug|stool|upper/.test(i.sym))) continue;
    if (i.t === 'elec' && !on('elec')) continue;
    if (i.sym === 'window') { o += '<g transform="translate(' + f1(i.x * S) + ' ' + f1(i.z * S) + ') rotate(' + -i.rot + ')">' + RR(0, -wt, i.w * S, wt, 'win') + L(0, -wt / 2, i.w * S, -wt / 2, 'winl') + '</g>'; continue; }
    const c = i.sym === 'demo' ? (on('layout') ? 'gone' : 'wl') : i.sym === 'wallnew' ? 'wl' : !i.t ? 'fn' : on(i.t) ? 'nw' : 'ex';
    o += '<g class="' + c + '"' + (i.t && !mini ? ' data-t="' + i.t + '"' : '') + ' transform="translate(' + f1(i.x * S) + ' ' + f1(i.z * S) + ') rotate(' + -i.rot + ')">' + (mini ? '' : '<title>' + i.name + '</title>') + sym(i.sym, i.w * S, i.d * S) + '</g>';
  }
  if (!mini) {
    const y = -wt - 24, x = -wt - 24, tick = (a, c) => L(a - 4, c + 4, a + 4, c - 4, 'tick');
    o += L(0, y, w, y, 'dim') + L(0, y - 6, 0, -wt - 5, 'dim') + L(w, y - 6, w, -wt - 5, 'dim') + tick(0, y) + tick(w, y) + '<text class="dt" x="' + f1(w / 2) + '" y="' + f1(y - 7) + '">' + ftin(W) + '</text>';
    o += L(x, 0, x, d, 'dim') + L(x - 6, 0, -wt - 5, 0, 'dim') + L(x - 6, d, -wt - 5, d, 'dim') + tick(x, 0) + tick(x, d) + '<text class="dt" transform="translate(' + f1(x - 7) + ' ' + f1(d / 2) + ') rotate(-90)">' + ftin(D) + '</text>';
    const ks = TRADES.map((t, i) => ({ n: i + 1, k: t.k, p: r.keys[t.k] })).filter((k) => k.p && on(k.k)).map((k, i) => ({ ...k, x: k.p[0] * S + i * 0.3, y: k.p[1] * S }));
    for (let n = 0; n < 60; n++) for (const a of ks) for (const c of ks) if (a !== c) { const ex = a.x - c.x, ey = a.y - c.y, q = Math.hypot(ex, ey) || 0.1; if (q < 27 * z) { const s = (27 * z - q) / 2 / q; a.x += ex * s + 0.02; a.y += ey * s; c.x -= ex * s; c.y -= ey * s; for (const g of [a, c]) { g.x = clamp(g.x, 13 * z, w - 13 * z); g.y = clamp(g.y, 13 * z, d - 13 * z); } } }
    for (const k of ks) { const X = k.x, Y = k.y; o += '<g class="key" data-t="' + k.k + '" transform="translate(' + f1(X) + ' ' + f1(Y) + ') scale(' + z + ')"><title>' + T[k.k].n + '</title><path d="M-6.500 -11H6.500L13 0L6.500 11H-6.500L-13 0Z"/><text y="4.500">' + k.n + '</text></g>'; }
    const bar = W > 26 ? 10 : W > 13 ? 5 : 2; o += '<g transform="translate(0 ' + f1(d + wt + 17) + ')">' + RR(0, 0, (bar * S) / 2, 4, 'sb') + RR((bar * S) / 2, 0, (bar * S) / 2, 4, 'sb2') + '<text class="dt l" x="' + f1(bar * S + 8) + '" y="' + (3 + 4 * z) + '">' + bar + ' ft</text></g>';
  }
  const vb = [-m, -m, w + m + (mini ? m : wt + 4), d + m + (mini ? m : wt + 18 + 9 * z)].map(f1);
  return '<svg style="--z:' + z + '" class="plan' + (mini ? ' mini' : '') + '" viewBox="' + vb.join(' ') + '" role="img" aria-label="' + (mini ? '' : 'Plan drawing, ' + dims(cfg)) + '"' + (mini ? ' aria-hidden="true"' : '') + '>' + o + '</svg>';
}
