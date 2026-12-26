import { OPENINGS, OPT_LABELS, SIDINGS, STYLES, op } from './data.js';
export const FLOOR = 0.75, TRIMW = 0.3;
export const dims = (c) => { const [W, L] = c.size.split('x').map(Number); return { W, L, area: W * L, per: 2 * (W + L) }; };
export const slope = (c) => (c.style === 'leanto' ? 0.25 : c.style === 'gable' && c.pitch === 9 ? 0.75 : 0.5);
export const over = (c) => (c.style === 'gable' ? { eave: 0.75, end: 1 } : c.style === 'saltbox' ? { eave: 0.75, end: 0.5 } : { eave: 0.5, end: 0.5 });
// Height of the roof line above the floor, z feet back from the front wall.
export function profile(c, z) {
  const { W } = dims(c), s = slope(c);
  if (c.style === 'gable') return 6.5 + s * Math.min(z, W - z);
  if (c.style === 'saltbox') return Math.min(7.5 + s * z, 6.5 + s * (W - z));
  return 6.5 + s * (W - z);
}
export const ridgeZ = (c) => { const { W } = dims(c); return c.style === 'gable' ? W / 2 : c.style === 'saltbox' ? W / 2 - 1 : 0; };
export function wall(c, w) {
  const { W, L } = dims(c);
  if (w === 'front') return { len: L, top: () => profile(c, 0) };
  if (w === 'back') return { len: L, top: () => profile(c, W) };
  return w === 'right' ? { len: W, top: (x) => profile(c, x) } : { len: W, top: (x) => profile(c, W - x) };
}
export function wallPts(c, w) {
  const q = wall(c, w), a = [[0, q.top(0)]];
  if (w === 'left' || w === 'right') { const r = w === 'right' ? ridgeZ(c) : q.len - ridgeZ(c); if (r > 0.01 && r < q.len - 0.01) a.push([r, q.top(r)]); }
  a.push([q.len, q.top(q.len)]); return a;
}
export const sill = (o) => { const t = OPENINGS[o.type]; return t.kind === 'door' ? 0 : 6 - t.h; };
export const trimSide = (o) => TRIMW + (o.shutters ? 0.85 : 0);
export function fits(c, o, x, others) {
  const t = OPENINGS[o.type], q = wall(c, o.wall), half = t.w / 2 + trimSide(o);
  if (x - half < 0.3 || x + half > q.len - 0.3) return false;
  const hi = sill(o) + t.h + TRIMW + 0.08, h2 = t.w / 2 + TRIMW;
  if (Math.min(q.top(x - h2), q.top(x + h2)) < hi) return false;
  return !others.some((p) => p.id !== o.id && p.wall === o.wall && Math.abs(p.pos - x) < half + OPENINGS[p.type].w / 2 + trimSide(p) + 0.02);
}
export function spots(c, o, others = c.openings) {
  const a = [], len = wall(c, o.wall).len;
  for (let i = 0; i <= len * 10; i++) if (fits(c, o, i / 10, others)) a.push(i / 10);
  return a;
}
export const nearest = (a, x) => a.reduce((b, v) => (b === null || Math.abs(v - x) < Math.abs(b - x) ? v : b), null);
// Re-seat every opening after a change. Returns plain-language notes on anything moved or removed.
export function settle(c) {
  const notes = [], done = [];
  if (c.style !== 'gable') { c.pitch = 6; c.ex.bracket = c.style === 'saltbox' ? c.ex.bracket : false; }
  if (c.style === 'leanto') c.ex.ridgeVent = false;
  if (c.siding !== 'lap') c.reveal = false;
  for (const o of c.openings) {
    const t = OPENINGS[o.type], label = t.name + (t.kind === 'window' ? ' window' : t.name.endsWith('doors') ? '' : ' door');
    let x = nearest(spots(c, o, done), o.pos);
    if (x === null) for (const w of ['front', 'right', 'left', 'back']) {
      const m = nearest(spots(c, { ...o, wall: w }, done), wall(c, w).len / 2);
      if (m !== null) { notes.push(label + ' moved to the ' + ({ front: 'front', back: 'back', left: 'left end', right: 'right end' })[w] + ', where it fits.'); o.wall = w; x = m; break; }
    }
    if (x === null) { notes.push(label + ' removed: it does not fit this shed.'); continue; }
    o.pos = x; done.push(o);
  }
  if (!done.some((o) => OPENINGS[o.type].kind === 'door')) {
    const d = op('craftSingle', 'front', 2);
    for (const w of ['front', 'right', 'left', 'back']) { d.wall = w; const x = nearest(spots(c, d, done), wall(c, w).len / 2); if (x !== null) { d.pos = x; done.unshift(d); break; } }
  }
  c.openings = done;
  const { W, L } = dims(c);
  for (const k of ['workbench', 'shelf12', 'shelf24']) c.ex[k] = Math.min(c.ex[k], 2 * (W + L));
  c.ex.loft = Math.min(c.ex.loft, W * L);
  return notes;
}
export function price(c, book) {
  const { area, L, per } = dims(c), o = book.opt, lines = [], add = (key, qty, label) => qty > 0 && lines.push({ key, label: label || OPT_LABELS[key][0], qty, unit: OPT_LABELS[key][1], rate: o[key], amount: qty * o[key] });
  lines.push({ key: 'base', label: STYLES[c.style].name + ' ' + c.size.replace('x', ' x ') + ' ft, ' + SIDINGS[c.siding].name + ' siding', qty: 1, unit: 'shed', rate: book.base[c.style][c.size] + book.siding[c.siding] * area, amount: book.base[c.style][c.size] + book.siding[c.siding] * area });
  const n = {}, inc = (k, q = 1) => (n[k] = (n[k] || 0) + q);
  let included = true;
  for (const x of c.openings) {
    const t = OPENINGS[x.type];
    if (t.kind === 'door') {
      if (x.type === 'craftSingle' && included) included = false; else if (x.type === 'french') inc(x.out ? 'frenchOut' : 'french'); else { inc(x.type); if (x.out && !t.craft) inc('outswing'); }
      if (t.craft && x.glass) inc('doorGlass', t.leaves);
      if (t.craft && x.drip) inc(t.leaves > 1 ? 'dripWide' : 'dripSmall');
      if (x.bronze) inc('bronze'); if (x.deadbolt) inc('deadbolt');
    } else { inc(x.type); if (x.shutters) inc('shutters'); if (x.box) inc(t.w > 3 ? 'boxLarge' : 'boxSmall'); }
  }
  const e = c.ex;
  if (c.style === 'gable' && c.pitch === 9) inc('pitch9', area);
  if (c.reveal) inc('reveal', area);
  if (e.ridgeVent) inc('ridgeVent', L);
  if (e.skirt) inc(e.skirt === 'stain' ? 'skirtStain' : 'skirt', per);
  if (e.floorIns) inc('floorIns', area);
  for (const k of ['bracket', 'ramp']) if (e[k]) inc(k);
  for (const k of ['roofVent', 'sky14', 'sky24', 'workbench', 'shelf12', 'shelf24', 'loft', 'pegboard']) if (e[k]) inc(k, e[k]);
  for (const k of Object.keys(OPT_LABELS)) add(k, n[k] || 0);
  return { lines, subtotal: lines.reduce((s, l) => s + l.amount, 0) };
}
export const cents = (n) => Math.round(n * 100) / 100;
export function totals(sub, pct, adj, depPct) {
  const discount = cents((sub * pct) / 100), total = Math.max(0, cents(sub - discount + adj)), deposit = cents((total * depPct) / 100);
  return { subtotal: sub, discount, adj, total, deposit, balance: cents(total - deposit) };
}
export function facts(c) {
  const { W, L, area, per } = dims(c), s = slope(c), o = over(c), pk = profile(c, ridgeZ(c)), ends = ['left', 'right'];
  const endArea = () => { const p = wallPts(c, 'right'); let a = 0; for (let i = 1; i < p.length; i++) a += ((p[i][0] - p[i - 1][0]) * (p[i][1] + p[i - 1][1])) / 2; return a; };
  const gross = L * (profile(c, 0) + profile(c, W)) + ends.length * endArea(), holes = c.openings.reduce((q, x) => q + OPENINGS[x.type].w * OPENINGS[x.type].h, 0);
  const roof = (W + 2 * o.eave) * Math.sqrt(1 + s * s) * (L + 2 * o.end), low = Math.min(profile(c, 0), profile(c, W));
  return { area, per, peak: pk + FLOOR + 0.28 * Math.sqrt(1 + s * s), avg: (pk + low) / 2, siding: gross - holes, roof, squares: roof / 100, footW: W + 2 * o.eave, footL: L + 2 * o.end, corners: 2 * (profile(c, 0) + profile(c, W)), openTrim: c.openings.reduce((q, x) => { const t = OPENINGS[x.type]; return q + 2 * t.h + t.w * (t.kind === 'door' ? 1 : 2); }, 0) };
}
export const ftin = (f) => { let i = Math.round(f * 12); return Math.floor(i / 12) + "'" + (i % 12 ? ' ' + (i % 12) + '"' : ''); };
