// Shared math, storage and scale drawings. Drawing units are inches.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const money = (n) => (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const num = (n, d = 1) => (+n.toFixed(d)).toLocaleString('en-US');
const day = (t) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- storage ---------- */
const DB = {
  mem: {},
  get(k, d) { try { const v = localStorage.getItem('ttt.v1.' + k); return v ? JSON.parse(v) : typeof d === 'function' ? d() : d; } catch { return this.mem[k] ?? (typeof d === 'function' ? d() : d); } },
  set(k, v) { this.mem[k] = v; try { localStorage.setItem('ttt.v1.' + k, JSON.stringify(v)); } catch {} },
};
const prices = () => ({ ...PRICE_DEFAULTS, ...DB.get('prices', {}) });
function seedAll() {
  const slabs = seedSlabs(), P = prices();
  const builds = SEED_BUILDS.map((s) => {
    const cfg = { ...DEFAULT_CFG, ...s.cfg }, at = Date.now() - s.days * 864e5;
    (s.slabs || []).forEach((id) => { slabs.find((x) => x.id === id).hold = s.ref; });
    return { ref: s.ref, at, stage: s.stage, name: s.name, email: s.email, phone: s.phone, city: s.city, notes: s.notes, needBy: '', cfg, est: estimate(cfg, P), adj: 0, adjNote: '', shopNote: '', balancePaid: false };
  });
  DB.set('slabs', slabs); DB.set('builds', builds);
}
const builds = () => DB.get('builds', []), slabs = () => DB.get('slabs', []);
const saveBuild = (ref, patch) => DB.set('builds', builds().map((b) => (b.ref === ref ? { ...b, ...patch } : b)));
function newRef() { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', used = new Set(builds().map((b) => b.ref)); let r; do r = 'TTT-' + Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join(''); while (used.has(r)); return r; }

/* ---------- table math ---------- */
function normalize(c) {
  const t = TYPES[c.type] || TYPES.dining, n = { ...DEFAULT_CFG, ...c };
  n.L = clamp(Math.round(+n.L) || t.L, t.min, t.max); n.W = clamp(Math.round(+n.W) || t.W, t.wmin, t.wmax);
  if (!t.bench) n.bench = false; if (!t.leaf) n.leaves = 0;
  return n;
}
const benchLen = (c) => c.L - 18;
const riverW = (c) => Math.max(4, Math.round(c.W * 0.13));
const pedestals = (c) => (c.L > 78 ? 2 : 1);
// Seats: 24 in per diner (30 in for conference). End seats need a 36 in wide top (42 in for conference).
function seating(c) {
  const L = c.L + 18 * c.leaves;
  if (c.type === 'coffee') return { side: 0, ends: 0, bench: 0, total: 0 };
  const per = c.type === 'conference' ? 30 : 24, clear = c.base === 'pedestal' ? 6 : 12, side = Math.floor((L - clear) / per);
  if (c.type === 'island') return { side, ends: 0, bench: 0, total: side };
  const ends = c.W >= (c.type === 'conference' ? 42 : 36) ? 2 : 0, bench = c.bench ? Math.floor(benchLen(c) / 22) : 0;
  return { side, ends, bench, total: c.bench ? side + bench + ends : side * 2 + ends };
}
function wood(c, P) {
  const top = (c.L * c.W * c.T) / 144, trestle = c.base === 'trestle' ? 24 * TYPES[c.type].baseF : 0;
  const bench = c.bench ? (benchLen(c) * 14 * c.T) / 144 : 0, leaves = (c.leaves * 18 * c.W * c.T) / 144, net = top + trestle + bench + leaves;
  return { top, trestle, bench, leaves, net, gross: net * (1 + P.waste / 100), lbs: top * SPECIES[c.species].lb };
}
function estimate(c, P) {
  const w = wood(c, P), rate = P[c.species], g = (bf) => bf * (1 + P.waste / 100) * rate, sq = (c.L * c.W) / 144, ft = c.L / 12, t = TYPES[c.type], f = [];
  const add = (k, label, detail, amt) => f.push({ k, label, detail, amt: Math.round(amt) });
  const q = w.top * (1 + P.waste / 100);
  add('wood', SPECIES[c.species].name, num(q) + ' bd ft at ' + money(rate) + ', milling waste included', g(w.top));
  add('build', t.name + ' build', num(sq) + ' sq ft flattened, sanded and assembled', P['fee_' + c.type] + sq * P.labor);
  if (c.species === 'claro') add('bookmatch', 'Bookmatch glue-up', 'Two sister slabs', P.bookmatch);
  add('edge', EDGES[c.edge].name, num(ft * 2) + ' ft of long edge', ft * 2 * P[c.edge]);
  const n = c.base === 'pedestal' ? pedestals(c) : 1;
  add('base', BASES[c.base].name, c.base === 'pedestal' ? (n === 2 ? 'Two pedestals over 78 in long' : 'One pedestal') : c.base === 'trestle' ? 'Matching timber, ' + num(w.trestle) + ' bd ft' : c.base === 'hairpin' ? 'Set of 4' : 'Pair of frames', P[c.base] * n * t.baseF + g(w.trestle));
  add('finish', FINISHES[c.finish].name, num(sq) + ' sq ft', sq * P[c.finish]);
  if (c.river) add('river', 'Epoxy river, ' + RIVERS[c.riverColor].name.toLowerCase(), 'About ' + riverW(c) + ' in wide', ft * P.river);
  if (c.bench) add('bench', 'Matching bench', benchLen(c) + ' × 14 in', g(w.bench) + (benchLen(c) / 12) * P.bench + P.benchLegs);
  if (c.leaves) add('leaf', c.leaves + (c.leaves > 1 ? ' extension leaves' : ' extension leaf'), '18 in each', g(w.leaves) + c.leaves * P.leaf);
  add('delivery', c.delivery === 'pickup' ? 'Pickup in NE Portland' : c.delivery === 'far' ? 'Delivery outside Portland' : 'Portland area delivery', c.delivery === 'far' ? 'Quoted separately' : c.delivery === 'pickup' ? 'No charge' : '', c.delivery === 'local' ? P.local : 0);
  const total = f.reduce((a, x) => a + x.amt, 0), r = (v) => Math.round(v / 50) * 50;
  return { lines: f, total, deposit: total / 2, low: r(total * (1 - P.range / 100)), high: r(total * (1 + P.range / 100)), net: w.net, gross: w.gross, lbs: w.lbs, lead: lead(c) };
}
// Published norm is 2 to 4 weeks for most custom orders; the added weeks are sample rules.
function lead(c) { const x = (c.L > 96) + (c.river ? 2 : 0) + (c.species === 'claro') + (c.base === 'trestle') + (c.bench || c.leaves > 0); return [2 + x, 4 + x]; }
const owed = (b) => { const total = b.est.total + (b.adj || 0), deposit = total / 2, paid = b.stage >= 2 ? deposit : 0, bal = b.balancePaid && b.stage === 5; return { total, deposit, balance: total - deposit, paid: bal ? total : paid, due: bal ? 0 : total - paid }; };
// One slab wide enough, or two from the same log for bookmatches, rivers and wide glue-ups.
function matches(c, all, ref) {
  const ok = all.filter((s) => s.sp === c.species && (!s.hold || s.hold === ref) && s.L >= c.L + 2 && s.T >= c.T + 0.25), out = [];
  const split = c.river || c.species === 'claro', half = (c.river ? (c.W - riverW(c)) / 2 : c.W / 2) + 1;
  if (!split) ok.filter((s) => s.W >= c.W + 1).forEach((s) => out.push([s]));
  ok.forEach((a, i) => ok.slice(i + 1).forEach((b) => { if (a.log === b.log && a.W >= half && b.W >= half) out.push([a, b]); }));
  return out.sort((a, b) => a.reduce((x, s) => x + s.L * s.W, 0) - b.reduce((x, s) => x + s.L * s.W, 0));
}
const sizeText = (c) => c.L + ' × ' + c.W + ' × ' + c.T + ' in';

/* ---------- drawings ---------- */
let uid = 0;
const rnd = (s) => { const x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };
// Offsets between 0 and amp along a length, repeatable for a seed.
function wave(len, amp, seed) {
  const n = Math.max(6, Math.round(len / 5)), p = [];
  for (let i = 0; i <= n; i++) { const x = (len * i) / n, v = 0.5 + 0.28 * Math.sin(x / 11 + seed) + 0.16 * Math.sin(x / 4.7 + seed * 2.3) + 0.12 * (rnd(i + seed) - 0.5); p.push([x, clamp(v, 0, 1) * amp]); }
  return p;
}
const smooth = (p) => { let d = ''; for (let i = 1; i < p.length - 1; i++) { const m = i === p.length - 2 ? p[i + 1] : [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2]; d += 'Q' + f2(p[i]) + ' ' + f2(m); } return d; };
const f2 = (p) => p[0].toFixed(2) + ',' + p[1].toFixed(2);
// Closed board outline from a top edge and a bottom edge
const board = (t, b) => 'M' + f2(t[0]) + smooth(t) + 'L' + f2(b[b.length - 1]) + smooth([...b].reverse()) + 'Z';
const flat = (x0, x1, y) => [[x0, y], [(x0 + x1) / 2, y], [x1, y]];
const TW = 156, TH = 88;
const tex = (sp, x, y, extra = '') => '<image href="assets/' + sp + '.webp" x="' + x + '" y="' + y + '" width="' + TW + '" height="' + TH + '" preserveAspectRatio="none" ' + extra + '/>';

function topArt(c, id) {
  const { L, W } = c, live = c.edge === 'live', amp = 2.2;
  const T = live ? wave(L, amp, L * 0.01 + 2).map(([x, y]) => [x, y]) : flat(0, L, 0), B = live ? wave(L, amp, 7.3).map(([x, y]) => [x, W - y]) : flat(0, L, W);
  const outer = board(T, B), split = c.river || c.species === 'claro', x = (L - TW) / 2;
  let defs = '<clipPath id="' + id + 'o"><path d="' + outer + '"/></clipPath>', art = '';
  if (split) {
    const rw = c.river ? riverW(c) : 0, m = W / 2;
    const I1 = c.river ? wave(L, 3, 4.1).map(([a, y]) => [a, m - rw / 2 - 1.5 + y]) : flat(0, L, m), I2 = c.river ? wave(L, 3, 9.2).map(([a, y]) => [a, m + rw / 2 + 1.5 - y]) : flat(0, L, m);
    const h1 = board(T, I1), h2 = board(I2, B), r = RIVERS[c.riverColor];
    defs += '<clipPath id="' + id + 'a"><path d="' + h1 + '"/></clipPath><clipPath id="' + id + 'b"><path d="' + h2 + '"/></clipPath>';
    if (c.river) { defs += '<linearGradient id="' + id + 'r"><stop offset="0" stop-color="' + r.a + '"/><stop offset=".45" stop-color="' + r.b + '"/><stop offset="1" stop-color="' + r.a + '"/></linearGradient>'; art += '<path class="river" d="' + board(I1, I2) + '" fill="url(#' + id + 'r)" stroke="' + r.a + '" stroke-width=".5"/>'; }
    const im = tex(c.species, x, m - TH * 0.72);
    art += '<g clip-path="url(#' + id + 'a)">' + im + '</g><g clip-path="url(#' + id + 'b)"><g transform="translate(0 ' + W + ') scale(1 -1)">' + (c.species === 'claro' ? im : tex(c.species, x + 6, m - TH * 0.5)) + '</g></g>';
    if (c.river) art += '<path d="' + h1 + h2 + '" fill="none" stroke="#000" stroke-opacity=".35" stroke-width=".4"/>'; else art += '<path d="M0 ' + m + 'H' + L + '" stroke="#1d0f07" stroke-opacity=".6" stroke-width=".25"/>';
  } else art = '<g clip-path="url(#' + id + 'o)">' + tex(c.species, x, (W - TH) / 2) + '</g>';
  if (c.finish !== 'rubio') { const o = c.finish === 'satin' ? 0.16 : 0.26; defs += '<linearGradient id="' + id + 'g" x1="0" y1="0" x2="1" y2=".6"><stop offset=".2" stop-color="#fff" stop-opacity="0"/><stop offset=".42" stop-color="#fff" stop-opacity="' + o + '"/><stop offset=".5" stop-color="#fff" stop-opacity="' + o / 3 + '"/><stop offset=".56" stop-color="#fff" stop-opacity="' + o + '"/><stop offset=".78" stop-color="#fff" stop-opacity="0"/></linearGradient>'; art += '<path d="' + outer + '" fill="url(#' + id + 'g)"/>'; }
  if (live) { defs += '<filter id="' + id + 's" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation=".7"/></filter>'; art += '<g clip-path="url(#' + id + 'o)"><path d="M' + f2(T[0]) + smooth(T) + 'M' + f2(B[0]) + smooth(B) + '" fill="none" stroke="' + SPECIES[c.species].sap + '" stroke-width="4.2" stroke-opacity=".75" filter="url(#' + id + 's)"/><path d="M' + f2(T[0]) + smooth(T) + 'M' + f2(B[0]) + smooth(B) + '" fill="none" stroke="#2b190e" stroke-width="1"/></g>'; }
  if (c.edge === 'bevel') art += '<path d="M0 1.6H' + L + 'M0 ' + (W - 1.6) + 'H' + L + '" stroke="#fff" stroke-opacity=".45" stroke-width=".35"/>';
  art += '<path class="outline" d="' + outer + '" fill="none" stroke="#1f1712" stroke-opacity=".8" stroke-width=".35"/>';
  return { defs, art, outer };
}
const chair = (x, y, r, k = 'chair') => '<g class="' + k + '" transform="translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ') rotate(' + r + ')"><rect x="-8.5" y="-15" width="17" height="17" rx="3.2"/><path d="M-8.2-14.6Q0-18.4 8.2-14.6" class="cb"/></g>';
const stool = (x, y) => '<circle class="chair" cx="' + x.toFixed(2) + '" cy="' + y + '" r="7"/>';
const dimH = (x0, x1, y, t, fs) => '<g class="dim"><path d="M' + x0 + ' ' + y + 'H' + x1 + 'M' + x0 + ' ' + (y - fs * 0.45) + 'v' + fs * 0.9 + 'M' + x1 + ' ' + (y - fs * 0.45) + 'v' + fs * 0.9 + '"/><text x="' + (x0 + x1) / 2 + '" y="' + (y + fs * 1.25) + '" font-size="' + fs + '" text-anchor="middle">' + t + '</text></g>';
const dimV = (y0, y1, x, t, fs) => '<g class="dim"><path d="M' + x + ' ' + y0 + 'V' + y1 + 'M' + (x - fs * 0.45) + ' ' + y0 + 'h' + fs * 0.9 + 'M' + (x - fs * 0.45) + ' ' + y1 + 'h' + fs * 0.9 + '"/><text transform="translate(' + (x - fs * 0.6) + ' ' + (y0 + y1) / 2 + ') rotate(-90)" font-size="' + fs + '" text-anchor="middle">' + t + '</text></g>';
const frame = (b, pw, ph, inner, label, cls) => '<svg class="' + cls + '" viewBox="' + [b.x, b.y, b.w, b.h].map((v) => v.toFixed(2)).join(' ') + '" width="' + pw + '" height="' + ph + '" role="img" aria-label="' + esc(label) + '">' + inner + '</svg>';
// Fit a drawing (inches) into a pixel box; margins that hold text are given in px.
function fit(x0, x1, y0, y1, pw, ph, m) {
  const s = Math.max((x1 - x0) / (pw - m.l - m.r), (y1 - y0) / (ph - m.t - m.b)), w = pw * s, h = ph * s;
  return { s, x: (x0 - m.l * s + x1 + m.r * s) / 2 - w / 2, y: (y0 - m.t * s + y1 + m.b * s) / 2 - h / 2, w, h };
}

function planSvg(c, pw, ph) {
  const id = 'p' + ++uid, { L, W } = c, S = seating(c), lx = c.leaves ? 18.8 : 0, x0 = c.leaves === 2 ? -lx : 0, x1 = L + lx, a = topArt(c, id), seated = S.total > 0;
  const gl = S.ends ? 18 : 1, gy = seated ? 18 : 2, small = pw < 480, fp = small ? 12 : 14;
  const b = fit(x0 - gl, x1 + gl, seated ? -gy : 0, W + (c.type === 'island' ? 0 : gy), pw, ph, { l: fp * 2.2, r: small ? 6 : 16, t: small ? 6 : 14, b: fp * 2.4 }), fs = fp * b.s;
  let seats = '', leaf = '';
  const row = (n, y, r, k) => { for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / n; seats += k ? stool(x, y) : chair(x, y, r); } };
  if (c.type === 'island') row(S.side, -7, 0, true);
  else if (seated) {
    row(S.side, 0, 0); if (!c.bench) row(S.side, W, 180);
    if (S.ends) seats += chair(x0, W / 2, -90) + chair(x1, W / 2, 90);
  }
  let defs = a.defs;
  if (c.bench) { const bl = benchLen(c), bx = 9; defs += '<clipPath id="' + id + 'n"><rect x="' + bx + '" y="' + (W - 3) + '" width="' + bl + '" height="14" rx=".6"/></clipPath>'; seats += '<g class="bench"><rect x="' + (bx + 0.6) + '" y="' + (W - 2) + '" width="' + bl + '" height="14.4" fill="#000" opacity=".16"/><g clip-path="url(#' + id + 'n)">' + tex(c.species, bx - 14, W - 40) + '</g><rect x="' + bx + '" y="' + (W - 3) + '" width="' + bl + '" height="14" rx=".6" fill="none" stroke="#1f1712" stroke-width=".35"/></g>'; }
  if (c.leaves) { const one = (x, i) => { defs += '<clipPath id="' + id + 'l' + i + '"><rect x="' + x + '" y="0" width="18" height="' + W + '"/></clipPath>'; leaf += '<g class="leaf"><g clip-path="url(#' + id + 'l' + i + ')">' + tex(c.species, x - 30, (W - TH) / 2 + 9) + '</g><rect x="' + x + '" y="0" width="18" height="' + W + '" fill="none" stroke="#1f1712" stroke-width=".35"/></g>'; }; one(L + 0.8, 1); if (c.leaves === 2) one(-18.8, 2); }
  const shadow = '<path d="' + a.outer + '" transform="translate(1.4 2)" fill="#241a12" opacity=".2"/>';
  const yb = c.type === 'island' ? W : W + (seated ? gy : 2);
  return frame(b, pw, ph, '<defs>' + defs + '</defs>' + seats + shadow + leaf + '<g class="top" data-species="' + c.species + '" data-edge="' + c.edge + '">' + a.art + '</g>' + dimH(0, L, yb + fs * 0.7, L + ' in', fs) + (c.leaves ? dimH(L + 0.8, L + 18.8, yb + fs * 0.7, '18 in', fs) + (c.leaves === 2 ? dimH(-18.8, -0.8, yb + fs * 0.7, '18 in', fs) : '') : '') + dimV(0, W, x0 - gl - fs * 0.6, W + ' in', fs), 'Top view, ' + L + ' by ' + W + ' inches, ' + SPECIES[c.species].name + (S.total ? ', ' + S.total + ' seats' : ''), 'plan');
}

function baseArt(c, span, h, end) {
  const st = c.base, steel = '#23221f', tim = SPECIES[c.species].color, u = h - c.T, ln = (d, w, col = steel) => '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linejoin="miter"/>', box = (x, y, w, hh, col = steel) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + hh + '" fill="' + col + '"/>';
  if (st === 'trapezoid') {
    if (!end) return [12, span - 15].map((x) => box(x, -u, 3, u)).join('');
    const m = span / 2, a = span * 0.42, b = span * 0.3; return ln('M' + (m - a) + ' ' + (-u + 1) + 'H' + (m + a) + 'L' + (m + b) + ' -1H' + (m - b) + 'Z', 2);
  }
  if (st === 'hairpin') return [5, span - 5].map((x, i) => { const d = i ? -1 : 1; return box(x - 1 - (i ? 4 : 0), -u, 6, 0.6) + ln('M' + x + ' ' + -u + 'L' + (x - d * 1.6) + ' -.3L' + (x + d * 4.4) + ' ' + -u, 0.7); }).join('');
  if (st === 'trestle') {
    if (!end) { const i = Math.min(18, span * 0.17); return box(i + 2, -u * 0.44, span - 2 * i - 4, 4.5, tim) + [i, span - i - 5].map((x) => box(x, -u, 5, u, tim)).join('') + ln('M' + (i + 5) + ' ' + -u * 0.44 + 'v4.5M' + (span - i - 5) + ' ' + -u * 0.44 + 'v4.5', 0.3, '#2b190e'); }
    const m = span / 2, w = span * 0.36; return '<path d="M' + (m - w) + ' 0L' + (m - w) + ' -2L' + (m - w * 0.6) + ' -4H' + (m + w * 0.6) + 'L' + (m + w) + ' -2V0Z" fill="' + tim + '"/>' + box(m - 3, -u, 6, u - 3, tim) + box(m - w * 0.9, -u, w * 1.8, 3.4, tim) + box(m - 2, -u * 0.44, 4, 4.5, '#2b190e');
  }
  const cols = end || pedestals(c) === 1 ? [span / 2] : [span * 0.25, span * 0.75], pw = end ? span * 0.31 : Math.min(12, span * 0.2);
  return cols.map((x) => box(x - pw, -1, pw * 2, 1) + '<path d="M' + (x - 4) + ' -1L' + (x - 2.6) + ' ' + -u * 0.35 + 'V' + -u + 'H' + (x + 2.6) + 'V' + -u * 0.35 + 'L' + (x + 4) + ' -1Z" fill="' + steel + '"/>' + box(x - pw * 0.8, -u, pw * 1.6, 0.8)).join('');
}
function topSide(c, span, h, id, end) {
  const bev = c.edge === 'bevel', live = c.edge === 'live', T = c.T;
  let d;
  if (end) d = bev ? 'M0 ' + -h + 'H' + span + 'V' + (-h + T * 0.35) + 'L' + (span - 1.6) + ' ' + (-h + T) + 'H1.6L0 ' + (-h + T * 0.35) + 'Z' : live ? 'M.9 ' + -h + 'H' + (span - 0.9) + 'Q' + (span + 0.5) + ' ' + (-h + T * 0.55) + ' ' + (span - 0.5) + ' ' + (-h + T) + 'H.5Q-.5 ' + (-h + T * 0.55) + ' .9 ' + -h + 'Z' : 'M0 ' + -h + 'H' + span + 'v' + T + 'H0Z';
  else d = live ? board(flat(0, span, -h), wave(span, T * 0.16, 5.5).map(([x, y]) => [x, -h + T - y])) : 'M0 ' + -h + 'H' + span + 'v' + T + 'H0Z';
  return '<clipPath id="' + id + '"><path d="' + d + '"/></clipPath><g clip-path="url(#' + id + ')"><image href="assets/' + c.species + '.webp" x="' + (span - TW) / 2 + '" y="' + (-h - 14) + '" width="' + TW + '" height="40" preserveAspectRatio="none"/>' + (bev && !end ? '<rect x="0" y="' + (-h + T * 0.35) + '" width="' + span + '" height="' + T + '" fill="#000" opacity=".28"/>' : '') + '</g><path d="' + d + '" fill="none" stroke="#1f1712" stroke-width=".3"/>' + (c.river && end ? '<rect x="' + (span - riverW(c)) / 2 + '" y="' + -h + '" width="' + riverW(c) + '" height="' + T + '" fill="' + RIVERS[c.riverColor].b + '"/>' : '');
}
function elevationSvg(c, pw, ph) {
  const id = 'e' + ++uid, h = TYPES[c.type].h, { L, W } = c, small = pw < 480, fp = small ? 12 : 14, lx = c.leaves ? 18.4 : 0, x0 = c.leaves === 2 ? -lx : 0, gap = (small ? 16 : 26) + lx, X = L + gap;
  const b = fit(x0, X + W, -h, 0, pw, ph, { l: fp * 2.2, r: small ? 8 : 20, t: small ? 6 : 10, b: fp * 2.5 }), fs = fp * b.s;
  const leaf = (x) => '<rect class="ghost" x="' + x + '" y="' + -h + '" width="18" height="' + c.T + '"/>';
  return frame(b, pw, ph, '<path d="M' + (x0 - 3) + ' 0H' + (L + lx + 3) + 'M' + (X - 3) + ' 0H' + (X + W + 3) + '" stroke="#8b8173" stroke-width=".35"/>' + baseArt(c, L, h, false) + topSide(c, L, h, id + 's', false) + (c.leaves ? leaf(L + 0.4) + (c.leaves === 2 ? leaf(-18.4) : '') : '') + '<g transform="translate(' + X + ' 0)">' + baseArt(c, W, h, true) + topSide(c, W, h, id + 'n', true) + '</g>' + dimV(-h, 0, x0 - fs * 0.7, h + ' in', fs) + dimH(0, L, fs * 0.8, small ? L + ' in' : 'Side, ' + L + ' in', fs) + dimH(X, X + W, fs * 0.8, small ? W + ' in' : 'End, ' + W + ' in', fs), 'Side and end views on ' + BASES[c.base].name + ' base, ' + h + ' inches tall, ' + c.T + ' inch top', 'elev');
}
function baseIcon(k) { const c = { ...DEFAULT_CFG, base: k, W: 40, species: 'walnut', T: 2 }; return '<svg viewBox="-1 -31 42 32" width="50" height="38" aria-hidden="true">' + baseArt(c, 40, 30, true) + '<rect y="-30" width="40" height="2" fill="#7a5236"/></svg>'; }
const edgeIcon = (k) => '<svg viewBox="0 0 48 14" width="58" height="17" aria-hidden="true"><path d="' + { live: 'M0 2H40Q46 3 43 7T41 12H0Z', straight: 'M0 2H46V12H0Z', bevel: 'M0 2H46V5L37 12H0Z' }[k] + '" fill="#8a6244"/></svg>';
function thumb(c) { const id = 't' + ++uid, a = topArt(c, id), s = 150; return '<svg class="thumb" viewBox="' + (c.L - s) / 2 + ' ' + (c.W - 56) / 2 + ' ' + s + ' 56" aria-hidden="true"><defs>' + a.defs + '</defs>' + a.art + '</svg>'; }
// Rough slabs with the finished table laid over them
function slabSvg(set, c) {
  const id = 's' + ++uid, gap = 3, w = Math.max(...set.map((s) => s.L)), h = set.reduce((a, s) => a + s.W, 0) + gap * (set.length - 1); let y = 0, o = '';
  set.forEach((s, i) => {
    const seed = s.id.charCodeAt(3) + s.L, t = wave(s.L, 3.4, seed), b = wave(s.L, 3.4, seed + 5).map(([x, v]) => [x, s.W - v]), d = board(t, b), hw = c && (set.length === 1 ? c.W : c.river ? (c.W - riverW(c)) / 2 : c.W / 2);
    o += '<g transform="translate(0 ' + y + ')"><clipPath id="' + id + i + '"><path d="' + d + '"/></clipPath><g clip-path="url(#' + id + i + ')">' + (i && s.sp === 'claro' ? '<g transform="translate(0 ' + s.W + ') scale(1 -1)">' : '<g>') + tex(s.sp, (s.L - TW) / 2, (s.W - TH) / 2) + '</g><path d="' + d + '" fill="none" stroke="#3a2517" stroke-width="3.4"/></g>' + (c ? '<rect class="cut" x="' + (s.L - c.L) / 2 + '" y="' + (s.W - hw) / 2 + '" width="' + c.L + '" height="' + hw + '"/>' : '') + '</g>'; y += s.W + gap;
  });
  return '<svg class="slab" viewBox="-1 -1 ' + (w + 2) + ' ' + (h + 2) + '" role="img" aria-label="Slab ' + set.map((s) => s.id).join(' and ') + (c ? ' with the table outline' : '') + '">' + o + '</svg>';
}

/* ---------- printable spec sheet ---------- */
function specRows(c, e) {
  const t = TYPES[c.type], S = seating(c), r = [['Table', t.name], ['Size', c.L + ' in long × ' + c.W + ' in wide × ' + t.h + ' in tall'], ['Wood', SPECIES[c.species].name], ['Top thickness', c.T + ' in'], ['Edge', EDGES[c.edge].name], ['Base', BASES[c.base].name], ['Finish', FINISHES[c.finish].name]];
  if (c.river) r.push(['River inlay', RIVERS[c.riverColor].name + ', about ' + riverW(c) + ' in wide']);
  if (c.bench) r.push(['Matching bench', benchLen(c) + ' × 14 in, seats ' + S.bench]);
  if (c.leaves) r.push(['Extension leaves', c.leaves + ' × 18 in (' + (c.L + 18 * c.leaves) + ' in extended)']);
  if (S.total) r.push(['Seats', S.total + (c.leaves ? ' with leaves on' : '')]);
  r.push(['Board feet', num(e.net) + ' finished, ' + num(e.gross) + ' with milling waste'], ['Top weight', 'About ' + Math.round(e.lbs) + ' lb without base'], ['Shop lead time', e.lead.join(' to ') + ' weeks (sample)']);
  return r;
}
function printSheet(c, e, who) {
  const total = who ? owed(who).total : e.total;
  $('#sheet').innerHTML = '<header><img src="assets/logo.png" alt="Tree to Table, Portland Oregon" width="92"><div><h1>Table spec sheet</h1><p>' + (who ? esc(who.ref) + ', ' + esc(who.name) : 'Draft') + ', ' + new Date().toLocaleDateString('en-US', { dateStyle: 'long' }) + '</p></div></header>' + planSvg(c, 690, 300) + elevationSvg(c, 690, 170) + '<div class="cols"><table>' + specRows(c, e).map(([a, b]) => '<tr><th>' + a + '</th><td>' + b + '</td></tr>').join('') + '</table><table class="amts">' + e.lines.map((l) => '<tr><th>' + l.label + '</th><td>' + money(l.amt) + '</td></tr>').join('') + (who && who.adj ? '<tr><th>Quote adjustment</th><td>' + money(who.adj) + '</td></tr>' : '') + '<tr class="tot"><th>Sample estimate</th><td>' + money(total) + '</td></tr><tr><th>50% deposit</th><td>' + money(total / 2) + '</td></tr><tr><th>Balance before delivery or pickup</th><td>' + money(total - total / 2) + '</td></tr></table></div>' + (who && who.notes ? '<p><b>Notes:</b> ' + esc(who.notes) + '</p>' : '') + '<p class="fine">Sample estimate from a concept demo. Final price depends on the exact slab selected. Live edges vary with the tree.</p>';
  window.print();
}
