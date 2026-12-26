/* Catalogue, cabinet layout, sample pricing and storage. No DOM in here. */
'use strict';
const TYPES = {
  kitchen:    { name: 'Kitchen cabinetry', lf: [8, 40], run: 'Wall run', runHint: 'Total wall length, with appliance openings', isl: 'Island', islMax: 12, tall: 'Tall pantries', tallW: 30, tallMax: 4, def: { lf: 18, isl: 7, tall: 1 } },
  vanity:     { name: 'Primary bath vanity', lf: [3, 12], run: 'Vanity run', runHint: 'Wall length, with any linen towers', tall: 'Linen towers', tallW: 18, tallMax: 2, def: { lf: 8, isl: 0, tall: 1 } },
  library:    { name: 'Built-in library or media wall', lf: [6, 24], run: 'Wall run', runHint: 'Total width of the built-in', isl: 'Media opening', islMax: 8, tall: 'Closed towers', tallW: 24, tallMax: 4, def: { lf: 15, isl: 6, tall: 0 } },
  mudroom:    { name: 'Mudroom lockers', lf: [4, 16], run: 'Locker run', runHint: 'Wall length, with any closets', tall: 'Tall closets', tallW: 27, tallMax: 3, def: { lf: 10, isl: 0, tall: 1 } },
  commercial: { name: 'Commercial millwork', lf: [8, 40], run: 'Casework run', runHint: 'Total wall length, with openings', isl: 'Reception desk', islMax: 16, tall: 'Tall storage', tallW: 30, tallMax: 4, def: { lf: 20, isl: 9, tall: 2 } },
};
const DOORS = { shaker: 'Shaker', slab: 'Modern slab', trad: 'Traditional inset', bead: 'Beadboard' };
const WOODS = { oak: 'Rift-cut white oak', walnut: 'American black walnut', paint: 'Painted maple', maple: 'Natural maple' };
const PAINTS = { chalk: ['Chalk', '#EFEDE6'], oat: ['Oat', '#D8CFBD'], clay: ['River clay', '#A98672'], sage: ['Dry sage', '#9BA38D'], fir: ['Douglas fir', '#34483C'], slate: ['Rain slate', '#5B6C78'], ink: ['Ink', '#232B36'], soot: ['Soot', '#35332F'] };
const TIERS = { frameless: 'Frameless', inset: 'Face-frame inset' };
const HW = { brass: 'Brushed brass', black: 'Matte black', nickel: 'Satin nickel', finger: 'Integrated finger pull' };
const ORGS = {
  kitchen:    { spice: 'Pull-out spice', trash: 'Trash and recycling', pots: 'Deep pot drawers', led: 'Under-cabinet LED routing' },
  vanity:     { spice: 'Narrow grooming pull-out', trash: 'Waste pull-out', pots: 'Deep drawers' },
  library:    { pots: 'Deep media drawers', led: 'Shelf LED routing' },
  mudroom:    { trash: 'Trash and recycling', led: 'Locker LED routing' },
  commercial: { trash: 'Trash and recycling', pots: 'Deep supply drawers', led: 'Under-cabinet LED routing' },
};
const KINDS = { dd: 'Drawer over doors', doors: 'Doors', dr3: 'Three drawers', dr2: 'Two deep drawers', open: 'Open shelves', glass: 'Glass doors', hooks: 'Open with hooks', sink: 'Sink base', spice: 'Pull-out', trash: 'Bin pull-out', drawer: 'One drawer', hood: 'Hood cover', panel: 'Finished panel', over: 'Doors' };
const CHOICES = { base: ['dd', 'doors', 'dr3', 'dr2', 'open'], low: ['doors', 'dr2', 'open'], upper: ['doors', 'glass', 'open'], tall: ['doors', 'open'], bay: ['open', 'glass', 'doors'], locker: ['hooks', 'doors'] };
const STAGES = ['New Brief', 'Site Measure Booked', 'Shop Drawing Sent', 'Deposit Paid', 'In Fabrication', 'Installed'];
const WINDOWS = ['9 to 11 am', '11 am to 1 pm', '1 to 3 pm', '3 to 5 pm'];   // inside the shop's posted Mon-Fri 9-5 hours

const RATES0 = {
  run_kitchen: 620, run_vanity: 520, run_library: 560, run_mudroom: 540, run_commercial: 460,
  island: 640, tall: 780,
  door_shaker: 40, door_slab: 0, door_trad: 120, door_bead: 65,
  wood_oak: 140, wood_walnut: 230, wood_paint: 110, wood_maple: 60,
  tier_frameless: 0, tier_inset: 150,
  drawer: 95, hw_brass: 24, hw_black: 14, hw_nickel: 16, hw_finger: 28,
  org_spice: 340, org_trash: 390, org_pots: 260, org_led: 48,
  install: 95, low: 8, high: 14,
  lead_base: 5, lead_boxes: 10, lead_inset: 1, lead_paint: 1, lead_walnut: 1, lead_spread: 2,
};

/* ---------- configuration ---------- */
function defaults(type) { return { type, ...TYPES[type].def, door: 'shaker', wood: 'oak', paint: 'fir', tier: 'frameless', hw: 'black', org: { spice: type === 'kitchen', trash: type === 'kitchen', pots: false, led: type === 'kitchen' }, ov: {} }; }
const splits = (c) => c.type !== 'vanity' && c.type !== 'mudroom' && c.type !== 'library' && c.lf > 21;
function wallsOf(c) { const W = c.lf * 12; if (!splits(c)) return [W]; const a = Math.round(W * .55 / 6) * 6; return [a, W - a]; }
function tallMax(c) {
  const t = TYPES[c.type], w = wallsOf(c);
  for (let n = t.tallMax; n > 0; n--) {
    const a = Math.ceil(n / 2), b = n - a;
    if (w.length > 1) { if (w[0] - a * t.tallW >= 96 && w[1] - b * t.tallW >= 72) return n; } else if (w[0] - n * t.tallW >= ({ kitchen: 84, vanity: 30, library: 36, mudroom: 36, commercial: 60 })[c.type]) return n;
  }
  return 0;
}
function islMax(c) { const t = TYPES[c.type]; if (!t.isl) return 0; if (c.type !== 'library') return t.islMax; const m = Math.floor((c.lf * 12 - c.tall * 24 - 48) / 12); return m < 4 ? 0 : Math.min(8, m); }
function normalize(c) {
  const t = TYPES[c.type]; c.lf = Math.min(t.lf[1], Math.max(t.lf[0], Math.round((+c.lf || t.lf[0]) * 2) / 2));
  c.tall = Math.min(tallMax(c), Math.max(0, Math.round(+c.tall || 0)));
  c.isl = Math.min(islMax(c), Math.round(+c.isl || 0)); if (c.isl < 4) c.isl = 0;
  if (c.door === 'trad') c.tier = 'inset';
  for (const k of ['spice', 'trash', 'pots', 'led']) if (!ORGS[c.type][k]) c.org[k] = false;
  return c;
}

/* ---------- layout, in inches, y measured up from the floor ---------- */
function layout(c) {
  const n = { B: 0, U: 0, T: 0, I: 0 }, elevs = [];
  const add = (E, z, x, y, w, h, d, kind, choices) => {
    const p = z === 'isl' ? 'I' : z === 'tall' ? 'T' : (z === 'upper' || z === 'bay' || z === 'locker') ? 'U' : 'B', id = p + (++n[p]);
    if (choices && c.ov[id] && CHOICES[choices].includes(c.ov[id])) kind = c.ov[id];
    const b = { id, z, x, y, w, h, d, kind, choices: choices || null }; E.boxes.push(b); return b;
  };
  const E = (name, w, h) => { const e = { name, w, h, boxes: [], tops: [], toes: [], opens: [], led: [] }; elevs.push(e); return e; };
  const fill = (w, max) => { const k = Math.max(1, Math.ceil(w / max - .01)); return Array(k).fill(w / k); };
  const T = TYPES[c.type], walls = wallsOf(c), tA = walls.length > 1 ? Math.ceil(c.tall / 2) : c.tall, tB = c.tall - tA;

  if (c.type === 'kitchen' || c.type === 'commercial') {
    const kit = c.type === 'kitchen';
    walls.forEach((W, wi) => {
      const e = E(walls.length > 1 ? 'Wall ' + 'AB'[wi] : (kit ? 'Cooking wall' : 'Casework wall'), W, 99), talls = wi ? tB : tA;
      let x0 = 0, x1 = W;
      const tall = (x) => { add(e, 'tall', x, 4.5, T.tallW, 91.5, 24, 'doors', 'tall'); e.toes.push([x, T.tallW]); };
      for (let i = 0; i < talls; i++) { if (wi) { x1 -= T.tallW; tall(x1); } else { tall(x0); x0 += T.tallW; } }
      if (kit && !wi && x1 - x0 >= 150) { e.opens.push({ k: 'fridge', x: x0, y: 0, w: 36, h: 72 }); add(e, 'upper', x0, 72, 36, 24, 24, 'doors', 'upper'); x0 += 36; }
      const R = x1 - x0, range = kit && !wi && R >= 84, sinkHere = kit ? (wi === 1 || (walls.length === 1 && !c.isl && R >= 132)) : wi === walls.length - 1;
      const cols = [];   // base columns, left to right
      const seg = (w, side) => {
        const parts = []; let left = w, tr = null, sp = null;
        if (c.org.spice && range && side === 'L' && left >= 33) { sp = { w: 9, kind: 'spice' }; left -= 9; }
        if (c.org.trash && !trashDone && (side !== 'L' || !range) && left >= 42) { tr = { w: 18, kind: 'trash' }; left -= 18; trashDone = true; }
        fill(left, 34).forEach((q, i, a) => {
          const byRange = range && (side === 'L' ? i === a.length - 1 : i === 0);
          parts.push({ w: q, kind: c.org.pots && (byRange || (!range && i === 0)) ? 'dr2' : (i === 0 && side === 'L' && a.length > 1 ? 'dr3' : 'dd'), ch: 'base' });
        });
        if (tr) parts.splice(side === 'S' ? 0 : parts.length, 0, tr); if (sp) parts.push(sp);
        return parts;
      };
      let trashDone = wi === 1 ? elevs[0].boxes.some((b) => b.kind === 'trash') : false;
      if (range) { const l = (R - 36) / 2; const L = seg(l, 'L'); cols.push(...L, { w: 36, kind: 'range' }); let r = l;
        if (sinkHere && l >= 48) { r -= 33; const S = seg(r, 'R'); cols.push(...S.slice(0, 1), { w: 33, kind: 'sink' }, ...S.slice(1)); } else cols.push(...seg(r, 'R')); }
      else if (sinkHere && R >= 66) { const dw = R >= 100 ? 24 : 0, l = (R - 33 - dw) / 2; cols.push(...seg(l, 'L'), { w: 33, kind: 'sink' }); if (dw) cols.push({ w: 24, kind: 'dw' }); cols.push(...seg(l, 'S')); }
      else cols.push(...seg(R, 'L'));
      let x = x0; const up = [];
      cols.forEach((q) => {
        q.x = x; x += q.w;
        if (q.kind === 'range') { e.opens.push({ k: 'range', x: q.x, y: 0, w: 36, h: 36 }); up.push({ x: q.x, w: q.w, hood: 1 }); return; }
        if (q.kind === 'dw') e.opens.push({ k: 'dw', x: q.x, y: 4.5, w: 24, h: 30 });
        else { add(e, 'base', q.x, 4.5, q.w, 30, 24, q.kind, q.ch); if (q.kind === 'sink') e.opens.push({ k: 'faucet', x: q.x + q.w / 2, y: 36, w: 0, h: 14 }); }
        if (q.kind === 'sink' && kit && wi) { e.opens.push({ k: 'window', x: q.x - 1, y: 44, w: q.w + 2, h: 46 }); up.push({ x: q.x, w: q.w, win: 1 }); return; }
        const last = up[up.length - 1];
        if (q.w < 15 && last && !last.hood && !last.win) last.w += q.w; else if (last && last.small && !last.hood) { last.w += q.w; last.small = 0; } else up.push({ x: q.x, w: q.w, small: q.w < 15 });
      });
      const parts = []; let s = x0; cols.forEach((q) => { if (q.kind === 'range') { if (q.x > s) parts.push([s, q.x - s]); s = q.x + 36; } }); if (x1 > s) parts.push([s, x1 - s]);
      parts.forEach((p) => { e.tops.push([p[0], 34.5, p[1], 1.5]); e.toes.push(p); });
      up.forEach((q) => {
        if (q.win) return;
        if (q.hood) { add(e, 'upper', q.x, 66, q.w, 30, 20, 'hood'); return; }
        add(e, 'upper', q.x, 54, q.w, 42, 13, 'doors', 'upper'); if (c.org.led) e.led.push([q.x, 54, q.w, 18]);
      });
      e.crown = [0, W];
    });
    if (c.isl) {
      const W = c.isl * 12;
      if (kit) {
        const e = E('Island, working side', W, 37), sink = walls.length === 1, cols = []; let left = W - (sink ? 33 : 0);
        let trash = c.org.trash && !elevs.some((q) => q.boxes.some((b) => b.kind === 'trash')) && left >= 36; if (trash) left -= 18;
        const f = left < 40 && !sink ? [left] : fill(left, 34), half = Math.ceil(f.length / 2);
        f.slice(0, half).forEach((w, i) => cols.push({ w, kind: i ? 'dd' : 'dr3', ch: 'base' })); if (sink) cols.push({ w: 33, kind: 'sink' }); if (trash) cols.push({ w: 18, kind: 'trash' });
        f.slice(half).forEach((w) => cols.push({ w, kind: 'dd', ch: 'base' }));
        let x = 0; cols.forEach((q) => { add(e, 'isl', x, 4.5, q.w, 30, 24, q.kind, q.ch); if (q.kind === 'sink') { e.opens.push({ k: 'faucet', x: x + q.w / 2, y: 36, w: 0, h: 14 }); e.h = 50; } x += q.w; });
        e.tops.push([-1, 34.5, W + 2, 1.5]); e.toes.push([0, W]);
      } else {
        const e = E('Reception desk, visitor side', W, 43); let x = 0; fill(W, 36).forEach((w) => { add(e, 'isl', x, 4.5, w, 36, 30, 'panel'); x += w; });
        e.tops.push([-1.5, 40.5, W + 3, 2]); e.toes.push([0, W]);
      }
    }
  } else if (c.type === 'vanity') {
    const W = walls[0], e = E('Vanity wall', W, 91); let x0 = 0, x1 = W;
    for (let i = 0; i < c.tall; i++) { const x = i ? (x1 -= 18) : x0; if (!i) x0 += 18; add(e, 'tall', x, 4.5, 18, 85.5, 21, 'doors', 'tall'); e.toes.push([x, 18]); }
    const R = x1 - x0, two = R >= 72, cols = []; let left = R - (two ? 60 : 30);
    if (left < 0) cols.push({ w: R, kind: 'sink' });
    else {
      const mid = [], ex = []; if (c.org.spice && left >= 9) { ex.push({ w: 9, kind: 'spice' }); left -= 9; } if (c.org.trash && left >= 15) { ex.push({ w: 15, kind: 'trash' }); left -= 15; }
      const f = left >= 9 ? fill(left, 30) : []; const pad = left < 9 ? left / (two ? 2 : 1) : 0;
      f.forEach((w) => mid.push({ w, kind: c.org.pots ? 'dr2' : 'dr3', ch: 'base' }));
      const S = { w: 30 + pad, kind: 'sink' };
      if (two) { const side = mid.length > 2 ? [mid.shift(), mid.pop()] : []; if (side.length) cols.push(side[0]); cols.push({ ...S }, ...ex, ...mid, { ...S }); if (side.length) cols.push(side[1]); } else { const h = mid.splice(0, Math.floor(mid.length / 2)); cols.push(...h, S, ...ex, ...mid); }
    }
    let x = x0; cols.forEach((q) => { add(e, 'base', x, 4.5, q.w, 28.25, 21, q.kind, q.ch); if (q.kind === 'sink') { const m = Math.min(q.w - 4, 30); e.opens.push({ k: 'mirror', x: x + q.w / 2 - m / 2, y: 42, w: m, h: 40 }, { k: 'faucet', x: x + q.w / 2, y: 34, w: 0, h: 8 }); } x += q.w; });
    e.tops.push([x0, 32.75, R, 1.25]); e.toes.push([x0, R]);
  } else if (c.type === 'library') {
    const W = walls[0], e = E(c.isl ? 'Media wall' : 'Library wall', W, 99); let x0 = 0, x1 = W;
    for (let i = 0; i < c.tall; i++) { const x = i % 2 ? (x1 -= 24) : x0; if (!(i % 2)) x0 += 24; add(e, 'tall', x, 4.5, 24, 91.5, 18, 'doors', 'tall'); e.toes.push([x, 24]); }
    const M = c.isl * 12, side = (x1 - x0 - M) / (M ? 2 : 1), bays = fill(side, 33), cols = [];
    let x = x0; const place = () => bays.forEach((w) => { cols.push([x, w, 0]); x += w; });
    place(); if (M) { fill(M, 36).forEach((w) => { cols.push([x, w, 1]); x += w; }); place(); }
    cols.forEach(([a, w, m], i) => { add(e, 'base', a, 4.5, w, 21.5, 18, c.org.pots && (m || i === 0 || i === cols.length - 1) ? 'dr2' : 'doors', 'low'); });
    cols.forEach(([a, w, m]) => { if (m) add(e, 'upper', a, 74, w, 22, 13, 'doors', 'upper'); else { add(e, 'bay', a, 27.5, w, 68.5, 13, 'open', 'bay'); if (c.org.led) e.led.push([a, 96, w, 20]); } });
    if (M) { e.opens.push({ k: 'tv', x: x0 + side, y: 27.5, w: M, h: 46.5 }); if (c.org.led) e.led.push([x0 + side, 74, M, 11]); }
    e.tops.push([x0, 26, x1 - x0, 1.5]); e.toes.push([x0, x1 - x0]); e.crown = [0, W]; e.wood = 1;
  } else {
    const W = walls[0], e = E('Locker wall', W, 99); let x0 = 0, x1 = W;
    for (let i = 0; i < c.tall; i++) { const x = i % 2 ? x0 : (x1 -= 27); if (i % 2) x0 += 27; add(e, 'tall', x, 4.5, 27, 91.5, 22, 'doors', 'tall'); e.toes.push([x, 27]); }
    const f = fill(x1 - x0, 24); let x = x0;
    f.forEach((w, i) => { const tr = c.org.trash && i === f.length - 1; add(e, 'base', x, 4.5, w, 13.5, 20, tr ? 'trash' : 'drawer'); add(e, 'locker', x, 19.5, w, 52.5, 16, 'hooks', 'locker'); add(e, 'upper', x, 72, w, 24, 16, 'doors', 'upper'); if (c.org.led) e.led.push([x, 72, w, 30]); x += w; });
    e.tops.push([x0, 18, x1 - x0, 1.5]); e.toes.push([x0, x1 - x0]); e.crown = [0, W]; e.wood = 1;
  }
  elevs.forEach((e) => e.boxes.forEach((b) => { b.fronts = fronts(b, c); }));
  return elevs;
}

/* door and drawer fronts for one box */
function fronts(b, c) {
  const ins = c.tier === 'inset', e = ins ? .8 : .1, g = ins ? 1.5 : .2, out = [];
  if (['open', 'hooks', 'hood', 'panel'].includes(b.kind)) return out;
  const X = b.x + e, W = b.w - 2 * e, Y0 = b.y + (ins ? .8 : .1), Y1 = b.y + b.h - (ins ? 1.5 : .1);
  const where = b.z === 'tall' ? 'tall' : (b.y > 40 || b.z === 'bay') ? 'upper' : b.z === 'locker' ? 'tall' : 'base';
  const F = (t, x, y, w, h, o) => out.push({ t, x, y, w, h, where, ...o });
  const pair = (y0, y1) => { if (b.w > 23.9) { const w = (W - .2) / 2; F('door', X, y0, w, y1 - y0, { hinge: 'l' }); F('door', X + w + .2, y0, w, y1 - y0, { hinge: 'r' }); } else F('door', X, y0, W, y1 - y0, { hinge: 'l' }); };
  const stack = (hs) => { const tot = hs.reduce((a, v) => a + v, 0), av = Y1 - Y0 - g * (hs.length - 1); let y = Y1; hs.forEach((h) => { const q = av * h / tot; y -= q; F('drawer', X, y, W, q); y -= g; }); };
  const H = Y1 - Y0;
  switch (b.kind) {
    case 'doors': case 'glass':
      if (b.z === 'tall') { const s = Math.min(Y1 - 14, 72); pair(Y0, s - g / 2); pair(s + g / 2, Y1); out.forEach((f) => { if (f.y > 60) f.where = 'upper'; }); } else pair(Y0, Y1); break;
    case 'dd': case 'sink': F('drawer', X, Y1 - 6, W, 6, b.kind === 'sink' ? { dummy: 1 } : {}); pair(Y0, Y1 - 6 - g); break;
    case 'dr3': stack([6, 11, 12]); break;
    case 'dr2': stack([1, 1]); break;
    case 'drawer': stack([1]); break;
    case 'spice': case 'trash': F('drawer', X, Y0, W, H, { pull: 1, hid: b.kind }); break;
  }
  if (b.kind === 'glass') out.forEach((f) => { f.glass = 1; });
  return out;
}

/* ---------- counts, sample price, lead time ---------- */
const LED_FT = (els) => els.reduce((s, e) => s + e.led.reduce((a, q) => a + q[2], 0), 0) / 12;
function counts(els) {
  const bx = els.flatMap((e) => e.boxes), fr = bx.flatMap((b) => b.fronts);
  return { boxes: bx.length, drawers: fr.filter((f) => f.t === 'drawer' && !f.dummy && !f.pull).length, doors: fr.filter((f) => f.t === 'door').length, pulls: fr.filter((f) => !f.dummy).length, spice: bx.filter((b) => b.kind === 'spice').length, trash: bx.filter((b) => b.kind === 'trash').length, pots: bx.filter((b) => b.kind === 'dr2').length, led: Math.round(LED_FT(els) * 10) / 10 };
}
function estimate(c, R) {
  const els = layout(c), n = counts(els), T = TYPES[c.type], isl = c.type === 'library' ? 0 : c.isl, ft = c.lf + isl, L = [];
  const add = (k, label, qty, unit, rate) => { if (qty > 0 && rate > 0) L.push({ k, label, qty, unit, rate, amt: Math.round(qty * rate) }); };
  add('run', T.name, c.lf, 'ft', R['run_' + c.type]);
  add('island', T.isl, isl, 'ft', R.island);
  add('tall', T.tall, c.tall, 'ea', R.tall);
  add('door', DOORS[c.door] + ' doors', ft, 'ft', R['door_' + c.door]);
  add('wood', c.wood === 'paint' ? 'Painted maple, ' + PAINTS[c.paint][0] : WOODS[c.wood], ft, 'ft', R['wood_' + c.wood]);
  add('tier', TIERS[c.tier] + ' construction', ft, 'ft', R['tier_' + c.tier]);
  add('drawer', 'Drawer boxes', n.drawers, 'ea', R.drawer);
  add('hw', HW[c.hw] + (c.hw === 'finger' ? 's' : ' pulls'), n.pulls, 'ea', R['hw_' + c.hw]);
  const O = ORGS[c.type];
  if (c.org.spice) add('spice', O.spice, n.spice, 'ea', R.org_spice);
  if (c.org.trash) add('trash', O.trash, n.trash, 'ea', R.org_trash);
  if (c.org.pots) add('pots', O.pots, n.pots, 'ea', R.org_pots);
  if (c.org.led) add('led', O.led, n.led, 'ft', R.org_led);
  add('install', 'Shop drawings, delivery, install', ft, 'ft', R.install);
  const sub = L.reduce((s, l) => s + l.amt, 0), r100 = (v) => Math.round(v / 100) * 100;
  const wk = Math.max(1, Math.round(R.lead_base + Math.ceil(n.boxes / Math.max(1, R.lead_boxes)) + (c.tier === 'inset' ? R.lead_inset : 0) + (c.wood === 'paint' ? R.lead_paint : 0) + (c.wood === 'walnut' ? R.lead_walnut : 0)));
  return { lines: L, sub, low: r100(sub * (1 - R.low / 100)), high: r100(sub * (1 + R.high / 100)), n, ft, weeks: [wk, wk + Math.round(R.lead_spread)], els };
}

/* ---------- formatting ---------- */
const usd = (v) => '$' + Math.round(v).toLocaleString('en-US');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]);
const FR = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞'];
function inch(v) { const e = Math.round(v * 8), w = Math.floor(e / 8), f = FR[e % 8]; return (w || !f ? w : '') + f + '″'; }
function feet(v) { const t = Math.round(v * 8) / 8, f = Math.floor(t / 12), i = t - f * 12; return f + '′-' + inch(i); }
const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const day = (s) => new Date(s + 'T12:00:00');
const plus = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
const fdate = (s, o) => day(s).toLocaleDateString('en-US', o || { weekday: 'short', month: 'short', day: 'numeric' });
const today = () => iso(new Date());
const monday = (s) => { const g = (day(s).getDay() + 6) % 7; return plus(s, -g); };
const nextWorkday = (s, n) => { while (n > 0) { s = plus(s, 1); const g = day(s).getDay(); if (g && g < 6) n--; } return s; };
const closed = (s) => { const g = day(s).getDay(); return !g || g === 6 || ['12-25', '01-01', '07-04'].includes(s.slice(5)); };
const finishName = (c) => c.wood === 'paint' ? 'Painted maple in ' + PAINTS[c.paint][0] : WOODS[c.wood];
const lower = (s) => s.startsWith('American') ? s : s[0].toLowerCase() + s.slice(1);
const orgList = (c) => Object.keys(ORGS[c.type]).filter((k) => c.org[k]).map((k) => ORGS[c.type][k]);

/* ---------- storage ---------- */
const KEY = 'icm-demo-v1', DRAFT = 'icm-draft-v1';
const Store = {
  db: null, subs: [],
  load() { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.projects && d.rates) { d.rates = { ...RATES0, ...d.rates }; this.db = d; return; } } catch (e) { /* corrupt data falls through to a fresh seed */ } this.db = seed(); this.write(); },
  write() { try { localStorage.setItem(KEY, JSON.stringify(this.db)); } catch (e) { /* storage full or blocked: demo keeps working in memory */ } },
  save() { this.write(); this.emit(); },
  emit() { this.subs.forEach((f) => f()); },
  reset() { this.db = seed(); this.save(); },
};
const slotTaken = (d, w, skip) => Store.db.projects.find((p) => p.id !== skip && p.measure && p.measure.date === d && p.measure.win === w);
const slotOpen = (d, w, skip) => !closed(d) && !Store.db.blocked.includes(d + '|' + w) && !slotTaken(d, w, skip);

function seed() {
  const t = today(), mk = (type, o) => normalize({ ...defaults(type), ...o, org: { ...defaults(type).org, ...(o.org || {}) } });
  const P = (id, name, who, city, ago, status, cfg, measure, start, notes) => {
    const e = estimate(cfg, RATES0);
    return { id, name, role: who, email: name.toLowerCase().replace(/[^a-z]+/g, '.') + '@example.com', phone: '503-555-01' + id.slice(-2), city, created: plus(t, -ago) + 'T10:20:00', status, cfg, est: { low: e.low, high: e.high, sub: e.sub, boxes: e.n.boxes, weeks: e.weeks, lines: e.lines }, measure, start, files: [], message: notes, notes: '' };
  };
  const a = nextWorkday(t, 3); let b = nextWorkday(t, 5); while (closed(b)) b = plus(b, 1);
  return {
    seq: 1045, rates: { ...RATES0 }, blocked: [nextWorkday(t, 7) + '|0'],
    projects: [
      P('ICM-1044', 'Priya Raman', 'Homeowner', 'Lake Oswego', 1, 'New Brief', mk('library', { lf: 14, isl: 6, tall: 0, wood: 'walnut', door: 'slab', hw: 'finger', org: { led: true } }), { date: closed(a) ? plus(a, 3) : a, win: 1 }, null, 'TV is 65 inches. There is an outlet centered on the wall.'),
      P('ICM-1042', 'Dana Whitlock', 'Designer or architect', 'West Linn', 6, 'Site Measure Booked', mk('kitchen', { lf: 26, isl: 8, tall: 2, wood: 'paint', paint: 'fir', door: 'shaker', tier: 'inset', hw: 'brass', org: { pots: true } }), { date: b, win: 0 }, null, 'Client wants the hood cover painted to match.'),
      P('ICM-1039', 'Marcus Oyelaran', 'Builder', 'Hillsboro', 24, 'Deposit Paid', mk('mudroom', { lf: 9, tall: 1, wood: 'maple', door: 'bead', hw: 'black', org: {} }), { date: nextWorkday(plus(t, -20), 1), win: 2 }, monday(plus(t, 7)), 'Baseboard heater on the left return wall.'),
      P('ICM-1033', 'Theo Lindqvist', 'Homeowner', 'Tigard', 52, 'In Fabrication', mk('vanity', { lf: 9, tall: 1, wood: 'oak', door: 'slab', hw: 'nickel', org: { pots: true } }), { date: nextWorkday(plus(t, -45), 1), win: 3 }, monday(plus(t, -21)), 'Wall-mounted faucets, so no deck holes.'),
    ],
  };
}
if (typeof module !== 'undefined') module.exports = { estimate, layout, defaults, normalize, RATES0, TYPES, tallMax, islMax };
