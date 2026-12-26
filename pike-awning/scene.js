/* Pike Awning demo: vector scene. Units are feet. x = right, y = up, z = out from the wall. */
(function () {
'use strict';
const D = Math.PI / 180, V = 0.75; // V = valance drop (9 in)
const FABRICS = [
  { id: 'natural', name: 'Natural', c: '#e8dfca' }, { id: 'wheat', name: 'Wheat', c: '#c9a15a' }, { id: 'terracotta', name: 'Terracotta', c: '#b1603f' }, { id: 'burgundy', name: 'Burgundy', c: '#6d2834' },
  { id: 'forest', name: 'Forest', c: '#2b4c3e' }, { id: 'navy', name: 'Navy', c: '#24364f' }, { id: 'slate', name: 'Slate', c: '#66727a' }, { id: 'charcoal', name: 'Charcoal', c: '#383d41' },
  { id: 'forest-block', name: 'Forest block', c: '#2b4c3e', s: [['#2b4c3e', 7.5], ['#ece4d2', 7.5]] }, { id: 'navy-block', name: 'Navy block', c: '#24364f', s: [['#24364f', 7.5], ['#ece9e0', 7.5]] },
  { id: 'charcoal-block', name: 'Charcoal block', c: '#383d41', s: [['#383d41', 7.5], ['#d9d5ca', 7.5]] }, { id: 'burgundy-block', name: 'Burgundy block', c: '#6d2834', s: [['#6d2834', 7.5], ['#e8dfca', 7.5]] },
  { id: 'wheat-club', name: 'Wheat club', c: '#c9a15a', s: [['#c9a15a', 9], ['#efe8d8', 2], ['#5a4a34', 1.5], ['#efe8d8', 2]] }, { id: 'slate-pin', name: 'Slate pinstripe', c: '#66727a', s: [['#66727a', 8], ['#e4e2da', 1.5]] },
  { id: 'terra-club', name: 'Terracotta club', c: '#b1603f', s: [['#b1603f', 8], ['#ecdfc8', 3], ['#34454b', 2], ['#ecdfc8', 3]] }, { id: 'navy-club', name: 'Navy club', c: '#24364f', s: [['#24364f', 9], ['#e8e2d2', 1.5], ['#b98f45', 2], ['#e8e2d2', 1.5]] },
];
const MESH = [{ id: 'm-char', name: 'Charcoal mesh', c: '#3a3f42' }, { id: 'm-bronze', name: 'Bronze mesh', c: '#5a4c3e' }, { id: 'm-grey', name: 'Pewter mesh', c: '#878d8e' }, { id: 'm-sand', name: 'Sand mesh', c: '#c2b498' }, { id: 'm-white', name: 'White mesh', c: '#e6e5df' }];
const FRAMES = [{ id: 'white', name: 'White', c: '#eeeeea' }, { id: 'sand', name: 'Sand', c: '#c4b79f' }, { id: 'bronze', name: 'Bronze', c: '#54453a' }, { id: 'black', name: 'Black', c: '#282b2d' }];
const by = (a, id) => a.find((x) => x.id === id) || a[0];
const fabricOf = (c) => c.type === 'screen' ? by(MESH, c.mesh) : by(FABRICS, c.fabric);

const hx = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function tone(h, f) { const t = f < 1 ? [24, 32, 42] : [255, 253, 246], k = f < 1 ? (1 - f) : Math.min(1, f - 1); return '#' + hx(h).map((v, i) => Math.round(v + (t[i] - v) * k).toString(16).padStart(2, '0')).join(''); }
const n1 = (v) => Math.round(v * 10) / 10;

/* Key geometry shared by the picture, the section drawing and the spec sheet. */
function geo(c, ext = 1) {
  const w = c.w, P = c.p, scr = c.type === 'screen', fix = c.type === 'fixed', shop = c.app === 'shop';
  const drop = scr ? 0 : fix ? Math.min(4.5, Math.max(3, P * 0.55)) : P * 0.25;
  const want = shop ? 8.5 : 7.5, min = shop ? 11 : c.app === 'window' ? 8.6 : 9.6;
  const M = scr ? Math.max(shop ? 9.6 : 8.6, P + 1) : Math.max(min, want + V + drop);
  const e = fix ? 1 : ext, z0 = fix ? 0.05 : 0.5;
  const zf = scr ? 0.5 : z0 + (P - z0) * (fix ? 1 : 0.05 + 0.95 * e), yf = scr ? M - 0.35 - P * Math.max(0.03, e) : M - drop * (fix ? 1 : 0.05 + 0.95 * e);
  const roof = c.mount === 'roof' && !shop, Hw = roof ? M - 1.05 : shop ? M + 3.4 : M + 1.7;
  return { w, P, scr, fix, shop, drop, M, e, z0, zf, yf, y0: fix ? M : M - 0.02, roof, Hw, clear: scr ? yf : yf - V, pitch: scr ? 0 : Math.atan2(drop, P - z0) / D, bw: w / 2 + (shop ? 4 : 6.5) };
}
/* Portland sun, 45.42 N 122.75 W, Pacific Daylight Time. f = compass bearing the wall faces. */
function sun(hour, f, day) {
  const B = 2 * Math.PI * (day - 81) / 364, eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  const dec = 23.44 * Math.sin(2 * Math.PI * (284 + day) / 365) * D, L = 45.42 * D, h = (hour - (122.75 - 105) / 15 + eot / 60 - 12) * 15 * D;
  const sa = Math.sin(L) * Math.sin(dec) + Math.cos(L) * Math.cos(dec) * Math.cos(h), alt = Math.asin(sa);
  const az = Math.atan2(-Math.cos(dec) * Math.sin(h), Math.sin(dec) * Math.cos(L) - Math.cos(dec) * Math.sin(L) * Math.cos(h)), a = az - f * D;
  return { alt: alt / D, az: (az / D + 360) % 360, v: [-Math.cos(alt) * Math.sin(a), sa, Math.cos(alt) * Math.cos(a)] };
}
function clip(pts, fn) { const out = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], da = fn(a), db = fn(b); if (da >= 0) out.push(a); if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push(a.map((v, k) => v + (b[k] - v) * t)); } } return out; }
const area = (p, i, j) => { let s = 0; for (let k = 0; k < p.length; k++) { const a = p[k], b = p[(k + 1) % p.length]; s += a[i] * b[j] - b[i] * a[j]; } return s / 2; };
function occluders(g) {
  const x = g.w / 2, L = [];
  if (g.scr) { L.push([[-x, g.M, g.zf], [x, g.M, g.zf], [x, g.yf, g.zf], [-x, g.yf, g.zf]]); return L; }
  L.push([[-x, g.y0, g.z0], [x, g.y0, g.z0], [x, g.yf, g.zf], [-x, g.yf, g.zf]], [[-x, g.yf, g.zf], [x, g.yf, g.zf], [x, g.yf - V, g.zf], [-x, g.yf - V, g.zf]]);
  if (g.fix) for (const s of [-x, x]) L.push([[s, g.M, 0], [s, g.yf, g.P], [s, g.yf - V, g.P], [s, g.yf - V, 0]]);
  return L;
}
function shadows(g, S) {
  const ground = [], wall = []; if (S[1] < 0.03 || S[2] <= 0.01) return { ground, wall };
  for (const q of occluders(g)) {
    let a = clip(q.map((p) => { const t = p[1] / S[1]; return [p[0] - S[0] * t, 0, p[2] - S[2] * t]; }), (p) => p[2]);
    let b = clip(q.map((p) => { const t = p[2] / S[2]; return [p[0] - S[0] * t, p[1] - S[1] * t, 0]; }), (p) => p[1]);
    if (a.length > 2) { if (area(a, 0, 2) < 0) a.reverse(); ground.push(a); } if (b.length > 2) { if (area(b, 0, 1) < 0) b.reverse(); wall.push(b); }
  }
  return { ground, wall };
}
/* Shaded share of the outdoor floor directly in front of the awning (w x projection), sampled. */
function shade(c, ext, S) {
  if (S[1] < 0.03) return { state: 'down', pct: 0 }; if (S[2] <= 0.01) return { state: 'wall', pct: 100 };
  const g = geo(c, ext), polys = shadows(g, S).ground, P = g.scr ? 8 : g.P; let hit = 0, n = 0;
  const inside = (x, z, p) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][2] > z) !== (p[j][2] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][2]) / (p[j][2] - p[i][2]) + p[i][0]) r = !r; return r; };
  for (let i = 0; i < 24; i++) for (let j = 0; j < 16; j++) { n++; const x = -g.w / 2 + g.w * (i + .5) / 24, z = P * (j + .5) / 16; if (polys.some((p) => inside(x, z, p))) hit++; }
  return { state: 'sun', pct: Math.round(100 * hit / n), sqft: Math.round(g.w * P * hit / n) };
}
const dim = (v) => { let i = Math.round(v * 12), f = Math.floor(i / 12); i -= f * 12; return f + "'" + (i ? ' ' + i + '"' : ' 0"'); };
let uid = 0, mctx = null;
const FONT = { serif: "'Libre Caslon Text',Georgia,serif", sans: "'Barlow Semi Condensed','Arial Narrow',sans-serif" };
function measure(ch, font) { mctx = mctx || document.createElement('canvas').getContext('2d'); mctx.font = (font === 'serif' ? '400 ' : '600 ') + '100px ' + FONT[font]; return mctx.measureText(ch).width / 100; }

function render(c, o) {
  o = Object.assign({ W: 800, H: 560, yaw: 30, pitch: 9, ext: 1, dims: true, S: sun(14, 200, 202).v, alt: 55, only: false, photo: null }, o);
  const W = o.W, H = o.H, g = geo(c, o.ext), gFull = geo(c, 1), id = 'r' + (++uid), out = [], x = g.w / 2, S = o.S;
  const night = o.only ? 0 : Math.max(0, Math.min(1, (8 - o.alt) / 12)), lit = Math.max(0, Math.min(1, (o.alt + 2) / 10));
  const fab = fabricOf(c), fr = by(FRAMES, c.frame).c, alu = tone(fr, 0.86);
  const dist = o.dist || Math.max(40, g.w * 2 + 8), tgt = [0, 5, 0], cy = Math.cos(o.yaw * D), sy = Math.sin(o.yaw * D), cp = Math.cos(o.pitch * D), sp = Math.sin(o.pitch * D);
  const eye = [tgt[0] + dist * sy * cp, tgt[1] + dist * sp, tgt[2] + dist * cy * cp];
  const cam = (p) => { const a = p[0] - eye[0], b = p[1] - eye[1], d = p[2] - eye[2]; return [a * cy - d * sy, -a * sy * sp + b * cp - d * cy * sp, -(a * sy * cp + b * sp + d * cy * cp)]; };
  let k = 1, tx = 0, ty = 0; const flat = (q) => [q[0] / q[2] * k + tx, -q[1] / q[2] * k + ty];
  const pr = (p) => flat(cam(p)), px = (p) => k / cam(p)[2];
  // Fit
  const F = []; const top = o.only ? gFull.M + .3 : gFull.M + (g.shop ? 2.6 : 1.9);
  for (const X of o.only ? [-x, x] : [-x - 1.6, x + 1.6]) { F.push([X, top, 0], [X, o.only ? gFull.clear : 0, 0], [X, o.only ? gFull.clear : (o.dims ? -.9 : 0), gFull.zf + (o.only ? 0 : 1)], [X, gFull.yf, gFull.zf]); }
  const Q = F.map(pr), bx = [Math.min(...Q.map((q) => q[0])), Math.max(...Q.map((q) => q[0]))], byy = [Math.min(...Q.map((q) => q[1])), Math.max(...Q.map((q) => q[1]))];
  let img = null;
  if (o.photo) { const s = Math.min(W / o.photo.w, H / o.photo.h), iw = o.photo.w * s, ih = o.photo.h * s, pl = c.place || { x: .5, y: .4, s: .6 }; img = [(W - iw) / 2, (H - ih) / 2, iw, ih]; k = pl.s * iw / (bx[1] - bx[0]); tx = img[0] + pl.x * iw - k * (bx[0] + bx[1]) / 2; ty = img[1] + pl.y * ih - k * (byy[0] + byy[1]) / 2; }
  else { const pad = o.pad == null ? 14 : o.pad; k = Math.min((W - pad * 2) / (bx[1] - bx[0]), (H - pad * 2 - (o.padTop || 0)) / (byy[1] - byy[0])); tx = W / 2 - k * (bx[0] + bx[1]) / 2; ty = (H + (o.padTop || 0)) / 2 - k * (byy[0] + byy[1]) / 2; if (!o.only && !o.dist) ty = Math.min(ty, H - pad - k * byy[1]) + 0; }
  const d2 = (pts) => { const q = clip(pts.map(cam), (p) => p[2] - 3); return q.length > 1 ? 'M' + q.map((p) => { const f = flat(p); return n1(f[0]) + ' ' + n1(f[1]); }).join('L') : ''; };
  const poly = (pts, fill, a) => { const d = d2(pts); if (d) out.push('<path d="' + d + 'Z" fill="' + fill + '"' + (a || '') + '/>'); };
  const seg = (L, st, sw, a) => { let d = ''; for (const [p, q] of L) { let A = cam(p), B = cam(q); if (A[2] < 3 && B[2] < 3) continue; if (A[2] < 3 || B[2] < 3) { const t = (3 - A[2]) / (B[2] - A[2]), m = A.map((v, i) => v + (B[i] - v) * t); if (A[2] < 3) A = m; else B = m; } const f = flat(A), h = flat(B); d += 'M' + n1(f[0]) + ' ' + n1(f[1]) + 'L' + n1(h[0]) + ' ' + n1(h[1]); } if (d) out.push('<path d="' + d + '" fill="none" stroke="' + st + '" stroke-width="' + n1(sw) + '"' + (a || '') + '/>'); };
  const rx = (x0, x1, y0, y1, z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
  const rg = (x0, x1, z0, z1, y = 0) => [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]];
  const lw = 1 - .0 , fw = .80 + .22 * lw * Math.max(0, S[2]), fg = .84 + .2 * lw * Math.max(0, S[1]), fs = .72 + .25 * Math.max(0, S[0] * Math.sign(sy || 1));
  function box(x0, x1, y0, y1, z0, z1, col, f = 1) { // visible faces only
    const X = sy >= 0 ? x1 : x0; if (eye[0] > x1 || eye[0] < x0) poly([[X, y0, z0], [X, y0, z1], [X, y1, z1], [X, y1, z0]], tone(col, .74 * f));
    if (eye[1] > y1) poly(rg(x0, x1, z0, z1, y1), tone(col, 1.06 * f)); else if (eye[1] < y0) poly(rg(x0, x1, z0, z1, y0), tone(col, .66 * f)); poly(rx(x0, x1, y0, y1, z1), tone(col, .92 * f)); }

  const open = [], glassTop = g.scr ? g.M - 1.1 : Math.min(g.M - 1.2, g.shop ? 9.6 : 7);
  out.push('<defs><linearGradient id="' + id + 'g" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#93a9b1"/><stop offset=".45" stop-color="#5d747e"/><stop offset="1" stop-color="#34474f"/></linearGradient><linearGradient id="' + id + 'n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6cf86"/><stop offset="1" stop-color="#c98d48"/></linearGradient><linearGradient id="' + id + 's" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (night > .5 ? '#5d6f86' : '#cfdadf') + '"/><stop offset="1" stop-color="' + (night > .5 ? '#c49a86' : '#eef0ec') + '"/></linearGradient><filter id="' + id + 'b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="' + n1(k / dist * .5) + '"/></filter></defs>');
  const glass = 'url(#' + id + (night > .35 ? 'n' : 'g') + ')';

  if (o.photo) out.push('<image href="' + o.photo.src + '" x="' + n1(img[0]) + '" y="' + n1(img[1]) + '" width="' + n1(img[2]) + '" height="' + n1(img[3]) + '" preserveAspectRatio="none"/>');
  if (!o.only) {
    out.push('<rect width="' + W + '" height="' + H + '" fill="url(#' + id + 's)"/>');
    // Conifers behind the building
    const tree = (X, Z, h, col) => { const b = cam([X, 0, Z]); if (b[2] < 6) return; const p = flat(b), s = k / b[2] * h; let d = 'M' + n1(p[0]) + ' ' + n1(p[1] - s); const T = 9; for (let i = 1; i <= T; i++) { const yy = p[1] - s + s * .93 * i / T, r = s * .19 * (i / T) ** .85; d += 'L' + n1(p[0] + r) + ' ' + n1(yy) + 'L' + n1(p[0] + r * .62) + ' ' + n1(yy - s * .012); } for (let i = T; i >= 1; i--) { const yy = p[1] - s + s * .93 * i / T, r = s * .19 * (i / T) ** .85; d += 'L' + n1(p[0] - r * .62) + ' ' + n1(yy - s * .012) + 'L' + n1(p[0] - r) + ' ' + n1(yy); } out.push('<path d="' + d + 'Z" fill="' + col + '"/>'); };
    if (o.dist) poly(rx(-400, 400, -400, 0, -90), '#d8d9d1'); else { poly(rg(-900, 900, -900, dist), g.shop ? '#c4c6c1' : '#b3bd9f');
    if (!g.shop) [-74, -58, -40, -24, -9, 8, 23, 37, 52, 70, 88].forEach((t, i) => tree(t, -46 - (i * 37 % 19), 27 + (i * 53 % 13), i % 2 ? '#8fa39a' : '#9fb0a8'));
    else [-96, -66, -40, 44, 70, 104].forEach((t, i) => { const h = 15 + (i * 29 % 12); box(t - 13, t + 13, 0, h, -80, -50, i % 2 ? '#c2c8c8' : '#b5bcbd'); }); }
    // Ground
    const patio = c.app === 'patio', gz = Math.max(gFull.P, g.scr ? 8 : 0) + 3.5;
    if (!o.dist) {
      if (patio) { const a = x + 3.5; poly(rg(-a, a, 0, gz), tone('#c9c3b5', fg)); const L = []; for (let X = Math.ceil(-a / 2) * 2; X <= a; X += 2) L.push([[X, 0, 0], [X, 0, gz]]); for (let Z = 2; Z < gz; Z += 2) L.push([[-a, 0, Z], [a, 0, Z]]); seg(L, '#a39c8c', 1, ' opacity=".7"'); poly(rg(-a, a, gz, gz + .01, 0), '#9d968a'); }
      else if (g.shop) { const cz = Math.max(gz + 2, 11); poly(rg(-400, 400, 0, cz), tone('#cfccc3', fg)); const L = []; for (let X = -60; X <= 60; X += 5) L.push([[X, 0, 0], [X, 0, cz]]); L.push([[-400, 0, 5], [400, 0, 5]]); seg(L, '#aeaba2', 1); poly(rg(-400, 400, cz, cz + .6), '#dedbd2'); poly(rg(-400, 400, cz + .6, dist), '#8b8f90'); }
      else { poly(rg(-g.bw, g.bw, 0, 3), '#7a6a58'); }
    }
    // Building
    const wc = c.mount === 'brick' ? '#a4705a' : c.mount === 'stucco' ? '#d8cfbe' : g.shop ? '#4d5a5e' : '#aebabb', bw = g.bw, dep = 24, Y = g.Hw, rise = 5.4;
    if (!o.dist && Math.abs(eye[0]) > bw) { const X = sy >= 0 ? bw : -bw; poly(g.shop ? [[X, 0, 0], [X, 0, -dep], [X, Y, -dep], [X, Y, 0]] : [[X, 0, 0], [X, 0, -dep], [X, Y, -dep], [X, Y + rise, -dep / 2], [X, Y, 0]], tone(wc, fs)); }
    if (!g.shop) { const e2 = bw + .8, zr = -dep / 2; poly([[-e2, Y - .05, .6], [e2, Y - .05, .6], [e2, Y + rise + .3, zr], [-e2, Y + rise + .3, zr]], tone('#5e6568', .86 + .2 * Math.max(0, S[1]))); const L = []; for (let t = .06; t < 1; t += .06) { const y = Y - .05 + (rise + .35) * t, z = .6 + (zr - .6) * t; L.push([[-e2, y, z], [e2, y, z]]); } seg(L, '#4a5154', .8, ' opacity=".7"'); }
    poly(rx(-bw, bw, 0, Y, 0), tone(wc, fw));
    { const L = [], s = px([0, 5, 0]); if (c.mount === 'brick') { const st = s > 14 ? .25 : .5; let r = 0; for (let y = st; y < Y; y += st, r++) { L.push([[-bw, y, 0], [bw, y, 0]]); for (let X = -bw + (r % 2 ? st * 1.5 : st * 3); X < bw; X += st * 3) L.push([[X, y - st, 0], [X, y, 0]]); } seg(L, '#d3b9a6', Math.min(1, s * .035), ' opacity=".5"'); }
      else if (c.mount === 'stucco') { for (const X of [-bw * .5, 0, bw * .5]) L.push([[X, 0, 0], [X, Y, 0]]); seg(L, '#b7ad9b', 1); }
      else if (g.shop) { for (let X = -bw; X <= bw; X += 1) L.push([[X, 0, 0], [X, Y, 0]]); seg(L, '#38444a', 1, ' opacity=".6"'); }
      else { for (let y = .58; y < Y; y += .58) L.push([[-bw, y, 0], [bw, y, 0]]); seg(L, '#7f8d90', 1.1, ' opacity=".75"'); for (const X of [-bw, bw - .4]) poly(rx(X, X + .4, 0, Y, .03), tone('#f1f0ea', fw)); } }
    // Openings
    const pane = (a, b, y0, y1, t, tc, sash) => { poly(rx(a - t, b + t, y0 - t, y1 + t, .06), tone(tc, fw * 1.02)); poly(rx(a, b, y0, y1, .06), glass); if (night < .35) { const m = (b - a) * .3; poly([[a + m, y0, .07], [a + m * 1.9, y0, .07], [a + m * 2.8, y1, .07], [a + m * 1.9, y1, .07]], '#fff', ' opacity=".13"'); } if (sash) seg([[[a, (y0 + y1) / 2, .07], [b, (y0 + y1) / 2, .07]]], tc, Math.max(1, px([a, 4, 0]) * .14)); };
    const tr = '#f3f2ec';
    if (patio) { const dw = Math.min(g.w * .6, 12), n = dw > 9 ? 4 : 2; for (let i = 0; i < n; i++) pane(-dw / 2 + dw * i / n + .12, -dw / 2 + dw * (i + 1) / n - .12, .35, glassTop, .16, tr); if (g.w > 17) for (const s of [-1, 1]) { const cx = s * (dw / 2 + (x - dw / 2) / 2); pane(cx - 1.5, cx + 1.5, 3, glassTop, .3, tr, 1); } }
    else if (g.shop) { const gw = g.w * .94, n = Math.max(3, Math.round(gw / 4.4)), bw2 = gw / n, dr = Math.floor(n / 2), dk = '#2b3236'; poly(rx(-gw / 2 - .25, gw / 2 + .25, 0, glassTop + .3, .05), dk); for (let i = 0; i < n; i++) { const a = -gw / 2 + i * bw2 + .14, b = a + bw2 - .28; if (i === dr) { poly(rx(a, b, .25, 7, .06), glass); poly(rx(a, b, 7.3, glassTop, .06), glass); seg([[[b - .45, 3, .1], [b - .45, 4.4, .1]]], '#c49a52', 2.4); } else { poly(rx(a, b, 1.9, glassTop, .06), glass); poly(rx(a + .2, b - .2, .35, 1.6, .06), tone(dk, 1.12)); } if (night < .35) poly([[a + .5, i === dr ? .25 : 1.9, .07], [a + 1.3, i === dr ? .25 : 1.9, .07], [a + 2.4, glassTop, .07], [a + 1.6, glassTop, .07]].map((p) => [Math.min(p[0], b), p[1], p[2]]), '#fff', ' opacity=".12"'); }
      box(-bw - .25, bw + .25, Y, Y + .55, -1, .35, '#d5d1c5'); poly(rx(-bw, bw, Y - .75, Y - .55, .05), tone(wc, .8)); }
    else { const n = Math.max(2, Math.round(g.w / 5)), sw = g.w * .9 / n; for (let i = 0; i < n; i++) { const cx = -g.w * .45 + sw * (i + .5); pane(cx - Math.min(1.7, sw / 2 - .45), cx + Math.min(1.7, sw / 2 - .45), 2.9, Math.min(glassTop, 7), .28, tr, 1); } }
    // Cast shadows
    const sh = shadows(g, S), sp2 = (L, op) => { const d = L.map((p) => d2(p) + 'Z').join(''); if (d.length > 2) out.push('<path class="shadow" d="' + d + '" fill="#1b2833" fill-rule="nonzero" opacity="' + op + '"/>'); };
    if (lit > 0) { const cl = (L) => L.map((p) => clip(clip(clip(p, (q) => bw - q[0]), (q) => q[0] + bw), (q) => Y - q[1])).filter((p) => p.length > 2); if (sh.wall.length) sp2(cl(sh.wall), n1(.42 * lit * 10) / 10); if (!o.dist) { if (sh.ground.length) sp2(sh.ground, n1(.38 * lit * 10) / 10); if (S[2] <= 0.01 && S[1] > .03) { const r = Math.min(60, -S[2] * Y / S[1]); if (r > .1) sp2([rg(-bw, bw, 0, r)], .25); } } }
    if (!g.shop && !g.roof) { box(-bw - .8, bw + .8, Y - .35, Y + .05, -.02, .6, '#eceae3'); }
    if (g.roof) { box(-bw - .8, bw + .8, Y - .4, Y, -.02, .6, '#eceae3'); for (const X of [-x + .6, 0, x - .6]) box(X - .12, X + .12, Y, g.M - .2, .05, .4, fr); }
    // Planting and furniture
    const bush = (X, Z, r, seed, f) => { const cols = f ? ['#5d7360', '#6d846c', '#4f6455', '#8b9c78'] : ['#5b6f5a', '#728765', '#4c6151', '#86976f']; let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; const L = []; for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, q = Math.sqrt(rnd()) * r * .8; L.push([X + Math.cos(a) * q, r * .75 + Math.sin(a) * q * .8, r * (.16 + rnd() * .2), cols[i % 4]]); } L.sort((a, b) => b[1] - a[1]); for (const q of L) { const p = pr([q[0], q[1] + (f || 0), Z]); out.push('<circle cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="' + n1(q[2] * px([X, 1, Z])) + '" fill="' + q[3] + '"/>'); } };
    if (!o.dist) {
      const disc = (X, y, Z, r, col) => { const L = []; for (let i = 0; i < 28; i++) L.push([X + r * Math.cos(i * Math.PI / 14), y, Z + r * Math.sin(i * Math.PI / 14)]); poly(L, col); };
      const pot = (X, Z, s) => { box(X - .7 * s, X + .7 * s, 0, 1.4 * s, Z - .7 * s, Z + .7 * s, '#4b5257'); bush(X, Z, 1.05 * s, Math.abs(Math.round(X * 91)) + 700, 1.4 * s - .2); };
      if (patio) { const Z = Math.max(3.4, Math.min(gFull.P * .55, 6)), sets = g.w > 21 ? [-x * .45, x * .45] : [0]; const chair = (X, Zc, b) => { const col = '#6f5b45'; const back = () => box(X - .75, X + .75, 1.5, 2.9, b > 0 ? Zc + .62 : Zc - .75, b > 0 ? Zc + .75 : Zc - .62, col); if (b < 0) back(); box(X - .7, X - .58, 0, 1.4, Zc + .5, Zc + .62, col); box(X + .58, X + .7, 0, 1.4, Zc + .5, Zc + .62, col); box(X - .75, X + .75, 1.36, 1.55, Zc - .7, Zc + .7, '#d9d2c2'); if (b > 0) back(); };
        for (const X of sets) { chair(X - .95, Z - 1.75, -1); chair(X + .95, Z - 1.75, -1); disc(X, .02, Z, 1.1, 'rgba(27,40,51,.25)'); box(X - .13, X + .13, 0, 2.3, Z - .13, Z + .13, '#3c4347'); disc(X, 2.32, Z, 2.05, '#5e4c39'); disc(X, 2.42, Z, 2.05, '#9a7a56'); chair(X - 2.85, Z + .1, sy > 0 ? 1 : -1); chair(X + 2.85, Z + .1, 1); }
        pot(-x - 1.6, 1.3, 1); pot(x + 1.6, 1.3, 1); }
      else if (g.shop) { pot(-x - 1.4, 1.2, .95); pot(x + 1.4, 1.2, .95); }
      else for (let X = -g.bw + 1.4, i = 0; X < g.bw - .8; X += 2.3, i++) bush(X, 1.6, 1.05 + (i * 7 % 5) * .09, 300 + i * 77, 0);
    }
  }

  // ---------- Awning ----------
  const under = g.scr ? false : (() => { const m = (g.yf - g.y0) / (g.zf - g.z0); return eye[1] < g.y0 + m * (eye[2] - g.z0); })();
  const N = g.scr ? [0, 0, 1] : (() => { const a = g.y0 - g.yf, b = g.zf - g.z0, l = Math.hypot(a, b); return [0, b / l, a / l]; })();
  const ff = Math.max(.7, Math.min(1.08, .74 + .34 * Math.max(0, N[0] * S[0] + N[1] * S[1] + N[2] * S[2]))), fv = Math.max(.7, .78 + .24 * Math.max(0, S[2]));
  const bands = () => { const L = []; if (!fab.s) return L; const T = fab.s.reduce((a, b) => a + b[1], 0) / 12; let X = -fab.s[0][1] / 24 - Math.ceil(x / T + 1) * T; while (X < x) for (const [col, inch] of fab.s) { const a = Math.max(-x, X), b = Math.min(x, X + inch / 12); X += inch / 12; if (b > a && col !== fab.c) L.push([a, b, col]); } return L; };
  const B = bands(), sm = (col) => ' stroke="' + col + '" stroke-width=".3"';
  const arms = () => { if (c.type !== 'arm') return; const L = (gFull.P - .5) / 2 * 1.03, zz = (g.zf - .15 - g.z0), half = zz / 2, off = Math.sqrt(Math.max(0, L * L - half * half)), at = (z) => g.y0 - .32 + (g.yf - g.y0) * (z - g.z0) / (g.zf - g.z0), list = g.w > 20 && gFull.P <= g.w / 2 - 2 ? [[-x + .7, 1], [-.7, -1], [.7, 1], [x - .7, -1]] : [[-x + .7, 1], [x - .7, -1]];
    for (const [X, s] of list) { const a = [X, at(g.z0), g.z0], m = [X + s * off, at(g.z0 + half), g.z0 + half], b = [X, at(g.zf - .15), g.zf - .15]; for (const [p, q] of [[a, m], [m, b]]) { seg([[p, q]], tone(alu, .7), px(p) * .3, ' stroke-linecap="round"'); seg([[p, q]], alu, px(p) * .2, ' stroke-linecap="round"'); if (c.led && c.motor) seg([[p, q]], night > .3 ? '#fff0c4' : '#f7ecd0', Math.max(1, px(p) * .07), ' class="led" stroke-linecap="round"'); } } };
  const frame = () => { const n = Math.max(3, Math.round(g.w / 4) + 1), L = []; for (let i = 0; i < n; i++) { const X = -x + .08 + (g.w - .16) * i / (n - 1); L.push([[X, g.M - .1, .1], [X, g.yf - .08, g.P - .05]], [[X, g.yf - .08, g.P - .05], [X, g.yf - .08, .1]]); } L.push([[-x, g.yf - .08, .1], [x, g.yf - .08, .1]], [[-x, (g.M + g.yf) / 2 - .1, g.P / 2], [x, (g.M + g.yf) / 2 - .1, g.P / 2]]); seg(L, tone(fr, .85), Math.max(1, px([0, 8, 2]) * .11)); if (c.led) seg([[[-x + .4, g.yf - .2, g.P - .5], [x - .4, g.yf - .2, g.P - .5]]], '#fff0c4', Math.max(1.2, px([0, 8, 2]) * .08), ' class="led"'); };
  const wing = (s) => { if (!g.fix) return; const X = s * x, seen = (eye[0] - X) * s > 0; poly([[X, g.M, 0], [X, g.yf, g.P], [X, g.yf - V, g.P], [X, g.yf - V, 0]], tone(fab.c, (seen ? .8 : .58) + .16 * Math.max(0, S[0] * s)), ' class="wing"'); seg([[[X, g.yf, 0], [X, g.yf, g.P]]], tone(fab.c, .62), 1); };
  const edge = (u) => { const n = Math.max(1, Math.round(g.w / .75)), q = ((u + x) / g.w * n) % 1; if (c.valance === 'scallop') return -.48 - .27 * Math.sqrt(Math.max(0, 1 - (2 * q - 1) ** 2)); if (c.valance === 'wave') { const m = Math.max(1, Math.round(g.w / 1.6)); return -.6 + .15 * Math.cos((u + x) / g.w * m * 2 * Math.PI); } return -.72; };
  const strip = (a, b, off) => { const n = Math.max(1, Math.ceil((b - a) / .09)), L = [[b, g.yf, g.zf], [a, g.yf, g.zf]].reverse(), R = []; for (let i = n; i >= 0; i--) { const u = a + (b - a) * i / n; R.push([u, g.yf + edge(Math.min(x - 1e-6, u)) + (off || 0), g.zf]); } return L.concat(R); };
  const letter = () => { const t = c.app === 'shop' ? (c.text || '').trim() : ''; if (!t || g.e < .35) return; const slope = c.place2 !== 'valance' && !g.scr; const vlen = g.scr ? g.M - g.yf : slope ? Math.hypot(g.y0 - g.yf, g.zf - g.z0) : V; const ws = [...t].map((ch) => measure(ch, c.font) + (c.font === 'sans' ? .06 : .03)), tot = ws.reduce((a, b) => a + b, 0);
    const size = Math.min(slope || g.scr ? 2.4 : .52, vlen * (slope ? .42 : g.scr ? .3 : .7), g.w * .84 / tot), mid = slope ? .5 : g.scr ? .5 : .56, base = vlen * (1 - mid) - size * .34;
    const at = (u, v) => slope ? [u, g.yf + (g.y0 - g.yf) * v / vlen, g.zf + (g.z0 - g.zf) * v / vlen] : [u, (g.scr ? g.yf : g.yf - V) + v, g.zf + .01]; let u = -tot * size / 2; const ink = { cream: '#f4eedf', dark: '#22292d', brass: '#c79a4b' }[c.ink];
    out.push('<g class="lettering" fill="' + ink + '" font-family="' + FONT[c.font].replace(/"/g, '') + '" font-weight="' + (c.font === 'serif' ? 400 : 600) + '" font-size="100">'); [...t].forEach((ch, i) => { const p = pr(at(u, base)), a = pr(at(u + size, base)), b = pr(at(u, base + size)); if (ch !== ' ') out.push('<text transform="matrix(' + [(a[0] - p[0]) / 100, (a[1] - p[1]) / 100, -(b[0] - p[0]) / 100, -(b[1] - p[1]) / 100].map((v) => v.toFixed(5)).join(' ') + ' ' + n1(p[0]) + ' ' + n1(p[1]) + ')">' + ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch] || ch) + '</text>'); u += ws[i] * size; }); out.push('</g>'); };
  const cover = () => { const q = [[-x, g.y0, g.z0], [x, g.y0, g.z0], [x, g.yf, g.zf], [-x, g.yf, g.zf]], f = under ? ff * .72 : ff; poly(q, tone(fab.c, f), ' class="fabric"'); for (const [a, b, col] of B) { const cc = tone(col, f); poly([[a, g.y0, g.z0], [b, g.y0, g.z0], [b, g.yf, g.zf], [a, g.yf, g.zf]], cc, sm(cc) + ' class="stripe"'); }
    const n = Math.round(g.w / 3.8), L = []; for (let i = 1; i < n; i++) { const X = -x + g.w * i / n; L.push([[X, g.y0, g.z0], [X, g.yf, g.zf]]); } seg(L, '#101820', .7, ' opacity=".18"'); const m = (t) => [g.y0 + (g.yf - g.y0) * t, g.z0 + (g.zf - g.z0) * t]; for (const [a, b, op] of [[0, .16, .12], [0, .07, .12]]) { const A = m(a), Bb = m(b); poly([[-x, A[0], A[1]], [x, A[0], A[1]], [x, Bb[0], Bb[1]], [-x, Bb[0], Bb[1]]], '#101820', ' opacity="' + op + '"'); } if (!under) letterSlope(); };
  const letterSlope = () => { if (c.place2 !== 'valance') letter(); };
  const val = () => { poly(strip(-x, x), tone(fab.c, fv), ' class="valance"'); for (const [a, b, col] of B) { const cc = tone(col, fv); poly(strip(a, b), cc, sm(cc)); } const L = [], n = Math.ceil(g.w / .09); for (let i = 0; i < n; i++) { const a = -x + g.w * i / n, b = -x + g.w * (i + 1) / n; L.push([[a, g.yf + edge(Math.min(x - 1e-6, a)) + .035, g.zf + .01], [b, g.yf + edge(Math.min(x - 1e-6, b)) + .035, g.zf + .01]]); } const br = fab.s ? fab.s[1][0] : tone(fab.c, hx(fab.c)[0] > 170 ? .72 : 1.55); seg(L, tone(br, fv), Math.max(1, px([0, 8, g.zf]) * .055), ' stroke-linejoin="round" stroke-linecap="round"'); if (c.place2 === 'valance') letter(); };
  const roll = () => { if (!g.fix) box(-x - .12, x + .12, g.M - .34, g.M + .26, .05, .62, fr); else seg([[[-x, g.M, .06], [x, g.M, .06]]], tone(fr, .9), Math.max(1.5, px([0, g.M, 0]) * .14)); };
  const bar = () => { if (g.fix) seg([[[-x, g.yf, g.zf], [x, g.yf, g.zf]]], tone(fab.c, 1.12), 1.2); else box(-x - .06, x + .06, g.yf - .1, g.yf + .14, g.zf - .22, g.zf, fr); };

  out.push('<g class="awning">');
  if (g.scr) {
    const q = rx(-x, x, g.yf, g.M - .3, g.zf), open = { 3: .9, 5: .82, 10: .7 }[c.openness] || .82; seg([[[-x + .05, g.M, g.zf], [-x + .05, .15, g.zf]], [[x - .05, g.M, g.zf], [x - .05, .15, g.zf]]], tone(fr, .8), Math.max(1, px([0, 5, 0]) * .06));
    poly(q, tone(fab.c, fv), ' class="fabric" fill-opacity="' + open + '"'); const L = []; const st = .5; for (let y = g.yf + st; y < g.M - .3; y += st) L.push([[-x, y, g.zf], [x, y, g.zf]]); seg(L, '#fff', .6, ' opacity=".09"'); letter(); box(-x - .02, x + .02, g.yf - .16, g.yf + .04, g.zf - .08, g.zf + .08, fr); roll(); if (c.motor === false && c.type !== 'fixed') crank();
    if (c.led && c.motor) seg([[[-x, g.M - .4, .7], [x, g.M - .4, .7]]], '#fff0c4', Math.max(1.2, px([0, 8, 0]) * .08), ' class="led"');
  } else {
    const near = sy >= 0 ? 1 : -1; wing(-near); if (under) { cover(); g.fix ? frame() : arms(); } else { g.fix ? frame() : arms(); cover(); } roll(); wing(near); val(); bar(); if (c.type === 'arm' && !c.motor) crank();
  }
  function crank() { const X = x - .3; seg([[[X, g.M - .3, .7], [X, g.M - 5, .9]]], tone(fr, .8), Math.max(1, px([X, 7, .7]) * .07)); seg([[[X, g.M - 5, .9], [X + .35, g.M - 5.1, 1.1]], [[X + .35, g.M - 5.1, 1.1], [X + .35, g.M - 5.6, 1.1]]], tone(fr, .7), Math.max(1.2, px([X, 7, .7]) * .1), ' class="crank"'); }
  if (c.sensor && c.motor && c.type !== 'fixed') { const p = [x + .7, g.M + .5, .15]; seg([[[x + .7, g.M - .1, .1], p]], '#d9dbd8', 2); const q = pr(p), r = px(p); out.push('<g class="sensor"><circle cx="' + n1(q[0]) + '" cy="' + n1(q[1]) + '" r="' + n1(r * .16) + '" fill="#f3f3ef" stroke="#6b7376" stroke-width=".8"/>'); for (const a of [20, 140, 260]) out.push('<circle cx="' + n1(q[0] + Math.cos(a * D) * r * .32) + '" cy="' + n1(q[1] + Math.sin(a * D) * r * .16) + '" r="' + n1(r * .11) + '" fill="#3a4246"/>'); out.push('</g>'); }
  out.push('</g>');

  if (!o.only && night > 0) {
    out.push('<rect class="dusk" width="' + W + '" height="' + H + '" fill="#1d2b44" opacity="' + n1(night * .62 * 10) / 10 + '" style="mix-blend-mode:multiply"/>');
    if (c.led && (c.motor || g.fix) && g.e > .3) { const G = ' filter="url(#' + id + 'b)" style="mix-blend-mode:screen" class="glow"'; if (!o.dist) poly(rg(-x * .95, x * .95, .3, Math.max(g.zf, 4) + .6), '#d99a4c', ' opacity="' + n1(night * .5 * 10) / 10 + '"' + G); poly(rx(-x * .97, x * .97, .3, Math.min(g.M - .6, g.yf), .1), '#d99a4c', ' opacity="' + n1(night * .4 * 10) / 10 + '"' + G); if (!g.scr) poly([[-x, g.y0, g.z0], [x, g.y0, g.z0], [x, g.yf - .5, g.zf], [-x, g.yf - .5, g.zf]], '#b9793a', ' opacity="' + n1(night * .16 * 10) / 10 + '" style="mix-blend-mode:screen"'); }
  }
  if (o.dims && !o.photo) {
    const fs2 = o.fs || 13, mark = (a, b, label, nrm) => { const p = pr(a), q = pr(b), l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 34) return; const ux = (q[0] - p[0]) / l, uy = (q[1] - p[1]) / l, t = 5; let d = 'M' + n1(p[0]) + ' ' + n1(p[1]) + 'L' + n1(q[0]) + ' ' + n1(q[1]); for (const e of [p, q]) d += 'M' + n1(e[0] - (ux - uy) * t) + ' ' + n1(e[1] - (uy + ux) * t) + 'L' + n1(e[0] + (ux - uy) * t) + ' ' + n1(e[1] + (uy + ux) * t); const w = label.length * fs2 * .5 + 12, m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; m[0] = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, m[0])); out.push('<path d="' + d + '" stroke="' + (night > .5 ? '#f4eedf' : '#22292d') + '" stroke-width="1.1" fill="none"/><rect x="' + n1(m[0] - w / 2) + '" y="' + n1(m[1] - fs2 * .75) + '" width="' + n1(w) + '" height="' + n1(fs2 * 1.5) + '" fill="#fff" rx="2"/><text x="' + n1(m[0]) + '" y="' + n1(m[1] + fs2 * .36) + '" text-anchor="middle" font-size="' + fs2 + '" font-family="' + FONT.sans + '" font-weight="600" fill="#22292d">' + label.replace(/"/g, '&quot;') + '</text>'); };
    out.push('<g class="dims">'); const zz = g.scr ? 2.2 : gFull.zf + .9, s = sy >= 0 ? 1 : -1;
    if (o.dist) { mark([-x, -.7, 0], [x, -.7, 0], dim(c.w)); mark([-x - 1, 0, 0], [-x - 1, g.clear, 0], dim(g.clear)); }
    else { mark([-x, 0, zz], [x, 0, zz], dim(c.w)); if (!g.scr && Math.abs(o.yaw) > 12) mark([s * (x + .8), 0, 0], [s * (x + .8), 0, gFull.zf], dim(c.p)); if (g.scr) mark([s * (x + .9), g.M - .35 - c.p, .5], [s * (x + .9), g.M - .35, .5], dim(c.p)); }
    out.push('</g>');
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + (o.label || 'Drawing of the configured awning') + '">' + out.join('') + '</svg>';
}

/* Side section, drawn to scale. */
function section(c, o) {
  o = Object.assign({ W: 800, H: 560, fs: 13 }, o); const g = geo(c, 1), W = o.W, H = o.H, out = [], fr = by(FRAMES, c.frame).c, fab = fabricOf(c), ink = '#22292d';
  const zmax = Math.max(g.zf, 5) + 1.2, wt = g.shop ? g.M + 1.3 : g.Hw, ytop = wt + (g.shop ? .3 : 1.6), k = Math.min((W - 130) / (zmax + 2), (H - 76) / ytop), ox = (W - k * (zmax + 2) + 60) / 2 + k * 1.2, oy = H - 48; const X = (z) => n1(ox + z * k), Y = (y) => n1(oy - y * k);
  const path = (L, a) => out.push('<path d="M' + L.map((p) => X(p[0]) + ' ' + Y(p[1])).join('L') + '" ' + a + '/>'); const id = 'h' + (++uid);
  out.push('<defs><pattern id="' + id + '" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V7" stroke="#7d888c" stroke-width="1"/></pattern></defs><rect width="' + W + '" height="' + H + '" fill="#f6f7f5"/>');
  path([[-.55, 0], [0, 0], [0, wt], [-.55, wt], [-.55, 0]], 'fill="url(#' + id + ')" stroke="' + ink + '" stroke-width="1.4"'); path([[-1.1, 0], [zmax, 0]], 'stroke="' + ink + '" stroke-width="2.2" fill="none"');
  if (!g.shop) path([[-1, g.Hw + .8], [.6, g.Hw + .05], [.6, g.Hw - .3], [-.55, g.Hw - .3]], 'fill="none" stroke="' + ink + '" stroke-width="1.3"');
  if (g.roof) path([[.2, g.Hw + .2], [.2, g.M - .2]], 'stroke="' + ink + '" stroke-width="3.5" fill="none"');
  if (g.scr) { path([[.5, g.M - .3], [.5, g.yf]], 'stroke="' + tone(fab.c, .9) + '" stroke-width="3.5" fill="none"'); }
  else { path([[g.z0, g.y0], [g.zf, g.yf], [g.zf, g.yf - .72]], 'stroke="' + tone(fab.c, .92) + '" stroke-width="4" fill="none" stroke-linejoin="round"'); if (g.fix) path([[g.z0, g.M - .15], [g.zf - .1, g.yf - .15], [.05, g.yf - .15]], 'stroke="' + ink + '" stroke-width="1.6" fill="none"'); else path([[g.z0, g.y0 - .35], [g.zf - .15, g.yf - .2]], 'stroke="' + ink + '" stroke-width="2.6" fill="none" stroke-dasharray="' + n1(k * .9) + ' 3"'); }
  if (!g.fix) out.push('<rect x="' + X(.05) + '" y="' + Y(g.M + .26) + '" width="' + n1(.6 * k) + '" height="' + n1(.6 * k) + '" fill="' + fr + '" stroke="' + ink + '" stroke-width="1.2"/>');
  const T = (x, y, t, a) => { const w = t.length * o.fs * .5 + 10; const L = a === 's' ? x : a === 'e' ? x - w : x - w / 2; out.push('<rect x="' + n1(L) + '" y="' + n1(y - o.fs * .75) + '" width="' + n1(w) + '" height="' + n1(o.fs * 1.5) + '" fill="#f6f7f5"/><text x="' + n1(L + w / 2) + '" y="' + n1(y + o.fs * .36) + '" text-anchor="middle" font-size="' + o.fs + '" font-weight="600" font-family="' + FONT.sans + '" fill="' + ink + '">' + t.replace(/"/g, '&quot;') + '</text>'); };
  const tick = (x, y) => 'M' + n1(x - 4) + ' ' + n1(y + 4) + 'L' + n1(x + 4) + ' ' + n1(y - 4), line = (a, b, c2, d) => out.push('<path d="M' + a + ' ' + b + 'L' + c2 + ' ' + d + tick(a, b) + tick(c2, d) + '" stroke="' + ink + '" fill="none"/>');
  if (!g.scr) { line(X(0), oy + 22, X(c.p), oy + 22); T(X(c.p / 2), oy + 22, dim(c.p)); line(X(g.zf), Y(0), X(g.zf), Y(g.clear)); T(X(g.zf), Y(g.clear / 2), dim(g.clear)); T(X(g.zf * .5), Y((g.y0 + g.yf) / 2) - k * .55 - 12, Math.round(g.pitch) + '° pitch'); } else { line(X(1.6), Y(g.yf), X(1.6), Y(g.M - .35)); T(X(1.6), Y((g.yf + g.M) / 2), dim(c.p)); }
  line(X(-.55) - 26, Y(0), X(-.55) - 26, Y(g.M)); T(X(-.55) - 26, Y(g.M / 2), dim(g.M));
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Side section with projection, mounting height and clearance">' + out.join('') + '</svg>';
}
window.Scene = { FABRICS, MESH, FRAMES, by, fabricOf, geo, sun, shade, render, section, tone, dim };
})();
