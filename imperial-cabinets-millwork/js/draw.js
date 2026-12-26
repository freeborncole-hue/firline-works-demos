/* Wood textures and the to-scale SVG elevation. */
'use strict';
const HWC = { brass: ['#B4904F', '#E2C88F', '#6F5526'], black: ['#1E1E1E', '#55534F', '#000'], nickel: ['#A9A69F', '#E6E4DE', '#6B6963'] };
const LINE = '#26282A';

/* tileable value noise */
function noise(seed) {
  const T = new Float32Array(65536); let s = seed * 7919 + 17; for (let i = 0; i < 65536; i++) { s = (s * 1664525 + 1013904223) >>> 0; T[i] = s / 4294967296; }
  const sm = (t) => t * t * (3 - 2 * t);
  return (u, v, pu, pv) => { u *= pu; v *= pv; const x = Math.floor(u), y = Math.floor(v), fx = sm(u - x), fy = sm(v - y), h = (a, b) => T[(((a % pu + pu) % pu) * 257 + ((b % pv + pv) % pv) * 7 + pu * 31) & 65535]; const a = h(x, y), b = h(x + 1, y), c = h(x, y + 1), d = h(x + 1, y + 1); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
}
function texture(wood) {
  const W = 384, H = 768, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const cx = cv.getContext('2d'), im = cx.createImageData(W, H), n = noise({ oak: 3, walnut: 11, maple: 23 }[wood]);
  const C = { oak: [[216, 188, 148], [176, 140, 96]], walnut: [[142, 101, 71], [70, 44, 30]], maple: [[234, 214, 178], [211, 182, 138]] }[wood];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = i / W, v = j / H; let t;
    if (wood === 'oak') { const w = u + .012 * (n(u, v, 6, 3) - .5); t = .34 * n(w, v, 58, 2) + .3 * n(w, v, 130, 5) + .2 * n(w, v, 14, 2); const p = n(w, v, 190, 26); if (p > .8) t += (p - .8) * 1.5; }
    else if (wood === 'walnut') { const q = 1.5 * Math.cos(6.2832 * u) + 2 * n(u, v, 4, 2) + .3 * n(u, v, 10, 4), r = q * 3.6, f = r - Math.floor(r); t = .17 + .2 * Math.pow(f, 2) * (f < .93 ? 1 : (1 - f) / .07) + .34 * n(u, v, 5, 2) + .22 * n(u, v, 120, 8); const p = n(u, v, 180, 40); if (p > .84) t += (p - .84) * 1.6; }
    else { const q = 1.2 * Math.cos(6.2832 * u) + 2.4 * n(u, v, 3, 2), r = q * 2.4, f = r - Math.floor(r); t = .12 + .14 * f * (f < .9 ? 1 : (1 - f) * 10) + .3 * n(u, v, 6, 3) + .22 * n(u, v, 90, 6); }
    t = Math.min(1, Math.max(0, t)); const k = (j * W + i) * 4; for (let m = 0; m < 3; m++) im.data[k + m] = C[0][m] + (C[1][m] - C[0][m]) * t; im.data[k + 3] = 255;
  }
  cx.putImageData(im, 0, 0); return cv.toDataURL('image/jpeg', .86);
}
const TEX = {};
function initTextures() {
  let d = '';
  for (const w of ['oak', 'walnut', 'maple']) {
    TEX[w] = texture(w); document.documentElement.style.setProperty('--tex-' + w, 'url(' + TEX[w] + ')');
    d += '<image id="im-' + w + '" href="' + TEX[w] + '" width="48" height="96" preserveAspectRatio="none"/>';
    for (let v = 0; v < 6; v++) { const x = (v * 17.3) % 48, y = (v * 37.7) % 96;
      d += '<pattern id="' + w + 'v' + v + '" patternUnits="userSpaceOnUse" width="48" height="96" patternTransform="translate(' + x + ' ' + y + ')"><use href="#im-' + w + '"/></pattern>';
      if (v < 2) d += '<pattern id="' + w + 'h' + v + '" patternUnits="userSpaceOnUse" width="48" height="96" patternTransform="rotate(90) translate(' + (x + 9) + ' ' + y + ')"><use href="#im-' + w + '"/></pattern>'; }
  }
  d += '<linearGradient id="ledg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE2A6" stop-opacity=".95"/><stop offset=".35" stop-color="#FFDFA0" stop-opacity=".4"/><stop offset="1" stop-color="#FFDFA0" stop-opacity="0"/></linearGradient>';
  d += '<linearGradient id="glassg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#DDE5E4" stop-opacity=".62"/><stop offset=".5" stop-color="#B9C6C6" stop-opacity=".34"/><stop offset="1" stop-color="#DDE5E4" stop-opacity=".5"/></linearGradient>';
  d += '<linearGradient id="mirg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F2F4F2"/><stop offset=".48" stop-color="#D3D9D8"/><stop offset=".5" stop-color="#E6EAE8"/><stop offset="1" stop-color="#C9D0CF"/></linearGradient>';
  document.getElementById('defs').innerHTML = '<defs>' + d + '</defs>';
}

const N = (v) => Math.round(v * 1000) / 1000;
/* Draws in inches inside a scaled group. o: k px per inch, line mode, flags. y is up in the model, so it is flipped here. */
function painter(c, k, line) {
  const sw = (p) => N(p / k), s = [], painted = c.wood === 'paint', col = painted ? PAINTS[c.paint][1] : null;
  const lum = painted ? parseInt(col.slice(1, 3), 16) * .3 + parseInt(col.slice(3, 5), 16) * .59 + parseInt(col.slice(5, 7), 16) * .11 : 150, dark = lum < 90 || c.wood === 'walnut';
  const edge = line ? LINE : dark ? 'rgba(0,0,0,.72)' : 'rgba(52,38,24,.62)', hi = dark ? 'rgba(255,255,255,.17)' : 'rgba(255,255,255,.5)', sh = dark ? 'rgba(0,0,0,.42)' : 'rgba(50,34,18,.3)';
  const R = (x, y, w, h, f, st, p, more) => s.push('<rect x="' + N(x) + '" y="' + N(-y - h) + '" width="' + N(Math.max(0, w)) + '" height="' + N(Math.max(0, h)) + '" fill="' + f + '"' + (st ? ' stroke="' + st + '" stroke-width="' + sw(p || .8) + '"' : '') + (more || '') + '/>');
  const L = (x1, y1, x2, y2, st, p, more) => s.push('<line x1="' + N(x1) + '" y1="' + N(-y1) + '" x2="' + N(x2) + '" y2="' + N(-y2) + '" stroke="' + st + '" stroke-width="' + sw(p || .8) + '"' + (more || '') + '/>');
  const P = (pts, f, st, p, more) => s.push('<path d="' + pts + '" fill="' + f + '"' + (st ? ' stroke="' + st + '" stroke-width="' + sw(p || .8) + '"' : '') + (more || '') + '/>');
  const V = (i) => line ? '#FAF8F3' : painted ? col : 'url(#' + c.wood + 'v' + (((i % 6) + 6) % 6) + ')', H = (i) => line ? '#FAF8F3' : painted ? col : 'url(#' + c.wood + 'h' + (i % 2) + ')';
  const rail = (w, h) => Math.min(2.5, w * .2, h * .3);

  function front(f, i) {
    const { x, y, w, h } = f, style = c.door;
    R(x, y, w, h, V(i), edge, .9);
    const five = style !== 'slab' && !(f.t === 'drawer' && h < 8), r = rail(w, h);
    if (f.glass) { inside(x + r, y + r, w - 2 * r, h - 2 * r, 2); R(x + r, y + r, w - 2 * r, h - 2 * r, line ? 'none' : 'url(#glassg)', edge, .8); if (!line) L(x + r, y + r, x + w - r, y + r, hi, .8); }
    else if (five) {
      if (!line && !painted) { R(x + r, y, w - 2 * r, r, H(i)); R(x + r, y + h - r, w - 2 * r, r, H(i + 1)); }
      const px = x + r, py = y + r, pw = w - 2 * r, ph = h - 2 * r;
      R(px, py, pw, ph, V(i + 1), edge, .6);
      if (!line) R(px, py, pw, ph, dark ? 'rgba(0,0,0,.14)' : 'rgba(60,40,20,.07)');
      if (style === 'bead') { const m = Math.max(2, Math.round(pw / 1.9)), g = pw / m; for (let q = 1; q < m; q++) { L(px + q * g, py, px + q * g, py + ph, line ? 'rgba(38,40,42,.5)' : sh, line ? .5 : .9); if (!line) L(px + q * g + 1 / k, py, px + q * g + 1 / k, py + ph, hi, .5); } }
      if (style === 'trad') {
        const a = .55, q = Math.min(2, pw * .16, ph * .2); R(px + a, py + a, pw - 2 * a, ph - 2 * a, 'none', line ? LINE : sh, .7);
        const X0 = px + a, X1 = px + pw - a, Y0 = -(py + a), Y1 = -(py + ph - a), M = (z) => z.map(N).join(' ');
        if (!line) { P('M' + M([X0, Y1]) + 'L' + M([X1, Y1]) + 'L' + M([X1 - q, Y1 + q]) + 'L' + M([X0 + q, Y1 + q]) + 'Z', hi); P('M' + M([X0, Y0]) + 'L' + M([X1, Y0]) + 'L' + M([X1 - q, Y0 - q]) + 'L' + M([X0 + q, Y0 - q]) + 'Z', sh); P('M' + M([X1, Y1]) + 'L' + M([X1, Y0]) + 'L' + M([X1 - q, Y0 - q]) + 'L' + M([X1 - q, Y1 + q]) + 'Z', dark ? 'rgba(0,0,0,.22)' : 'rgba(50,34,18,.14)'); }
        R(px + a + q, py + a + q, pw - 2 * (a + q), ph - 2 * (a + q), 'none', line ? LINE : sh, .7);
      }
      if (!line) { L(px, py + ph - .5 / k, px + pw, py + ph - .5 / k, sh, 1.6); L(px + .5 / k, py, px + .5 / k, py + ph, sh, 1.1); L(px, py, px + pw, py, hi, .9); }
    }
    if (!line) { L(x + .6 / k, y + h - .9 / k, x + w - .6 / k, y + h - .9 / k, hi, .7); }
    if (f.hid) hidden(f);
    if (line && f.t === 'door' && !f.dummy) { const hx = f.hinge === 'l' ? x : x + w, ox = f.hinge === 'l' ? x + w : x; P('M' + N(ox) + ' ' + N(-y) + 'L' + N(hx) + ' ' + N(-y - h / 2) + 'L' + N(ox) + ' ' + N(-y - h), 'none', LINE, .5, ' stroke-dasharray="' + sw(4) + ' ' + sw(3) + '" opacity=".55"'); }
    if (c.tier === 'inset' && f.t === 'door' && !f.dummy && !line && c.hw !== 'finger') { const q = HWC[c.hw][0], hx = f.hinge === 'l' ? x - .35 : x + w - .15; R(hx, y + h * .84, .5, 2, q); R(hx, y + h * .16 - 2, .5, 2, q); }
    if (!f.dummy) pull(f);
  }
  function hidden(f) {
    const { x, y, w, h } = f, st = line ? LINE : dark ? 'rgba(255,255,255,.62)' : 'rgba(30,24,18,.62)', d = ' stroke-dasharray="' + sw(3) + ' ' + sw(2.2) + '"', m = 1.6 + rail(w, h) * .4;
    if (f.hid === 'spice') { for (let i = 0; i < 3; i++) { const yy = y + m + i * (h - 2 * m - 3) / 3; L(x + 1.6, yy, x + w - 1.6, yy, st, .8, d); R(x + 2.1, yy, 1.8, 4.6, 'none', st, .7, d); R(x + 4.7, yy, 1.8, 3.6, 'none', st, .7, d); } }
    else { const bw = (w - 2 * m - 1) / 2, bh = Math.min(17, h - 5); for (let i = 0; i < 2; i++) { const bx = x + m + i * (bw + 1); P('M' + N(bx) + ' ' + N(-(y + 1.5 + bh)) + 'h' + N(bw) + 'l' + N(-bw * .12) + ' ' + N(bh) + 'h' + N(-bw * .76) + 'Z', 'none', st, .8, d); } }
  }
  function pull(f) {
    const { x, y, w, h } = f, top = f.where !== 'upper';
    if (c.hw === 'finger') { const g = Math.min(1, h * .16), yy = top ? y + h - g : y; R(x, yy, w, g, line ? 'none' : 'rgba(0,0,0,.5)', line ? LINE : 0, .6); if (!line) L(x, top ? yy : yy + g, x + w, top ? yy : yy + g, hi, .8); return; }
    const q = HWC[c.hw], t = Math.max(.55, 1.7 / k), rx = ' rx="' + N(t / 2) + '"';
    const bar = (bx, by, bw, bh) => { if (line) { R(bx, by, bw, bh, '#FAF8F3', LINE, .8, rx); return; } R(bx + .25, by - .35, bw, bh, 'rgba(0,0,0,.35)', 0, 0, rx); R(bx, by, bw, bh, q[0], q[2], .4, rx); if (bw > bh) L(bx + t * .6, by + bh * .72, bx + bw - t * .6, by + bh * .72, q[1], .6); else L(bx + bw * .3, by + t * .6, bx + bw * .3, by + bh - t * .6, q[1], .6); };
    if (f.t === 'drawer') { const l = Math.min(12, Math.max(3.5, w * .36)), cy = f.pull ? y + h - 3 : (h < 8 || c.door === 'slab') ? y + h - Math.min(h / 2, 3) : y + h - rail(w, h) / 2 - t / 2; bar(x + (w - l) / 2, cy, l, t); }
    else { const l = Math.min(h * .3, f.where === 'tall' ? 12 : 6), in_ = Math.max(.9, rail(w, h) / 2), bx = f.hinge === 'l' ? x + w - in_ - t / 2 : x + in_ - t / 2; const by = f.where === 'tall' ? Math.min(y + h - l - 2, Math.max(y + 2, 40 - l / 2)) : f.where === 'upper' ? y + 2 : y + h - 2 - l; bar(bx, by, t, l); }
  }
  /* open interiors, with shelves and a few objects */
  function inside(x, y, w, h, shelves, props, seed) {
    if (line) { R(x, y, w, h, '#FAF8F3', LINE, .7); } else { R(x, y, w, h, V(seed || 2)); R(x, y, w, h, dark ? 'rgba(0,0,0,.36)' : 'rgba(50,34,18,.3)'); }
    const g = h / (shelves + 1);
    for (let i = 0; i <= shelves; i++) { const yy = y + i * g; if (props) things(x, yy + (i ? .5 : 0), w, g - 1.2, (seed || 1) * 7 + i); if (i) { R(x, yy - .4, w, .9, H(i), edge, .5); if (!line) R(x, yy - 1.5, w, 1.1, 'rgba(0,0,0,.2)'); } }
    if (!line) { R(x, y + h - 1.3, w, 1.3, 'rgba(0,0,0,.26)'); R(x, y, .7, h, 'rgba(0,0,0,.18)'); }
  }
  function things(x, y, w, h, sd) {
    let s0 = sd * 9301 + 49297; const rnd = () => (s0 = (s0 * 9301 + 49297) % 233280) / 233280, B = ['#5B564C', '#8C8372', '#A4553A', '#D9D2C2', '#44525A', '#B79B6B', '#2F3532', '#C7BDA8'];
    const op = line ? ' opacity=".55"' : ''; let q = rnd() < .5 ? x + 1.4 : x + w * (.3 + rnd() * .2); const end = Math.min(x + w - 2, q + w * (.35 + rnd() * .3));
    while (q < end) { const bw = .8 + rnd() * 1.1, bh = Math.min(h * .86, 7 + rnd() * 4); R(q, y, bw, bh, line ? 'none' : B[Math.floor(rnd() * 8)], line ? LINE : 'rgba(0,0,0,.35)', .4, op); q += bw + .08; }
    if (rnd() > .45 && x + w - q > 8) { const vx = q + 3 + rnd() * (x + w - q - 8), vh = Math.min(h * .7, 5 + rnd() * 3); P('M' + N(vx) + ' ' + N(-y) + 'h3.4c1.5 ' + N(-vh * .4) + ' .8 ' + N(-vh * .7) + ' -.9 ' + N(-vh) + 'h-1.6c-1.7 ' + N(vh * .3) + ' -2.4 ' + N(vh * .6) + ' -.9 ' + N(vh) + 'Z', line ? 'none' : '#E4DED2', line ? LINE : 'rgba(0,0,0,.35)', .5, op); }
  }
  function box(b, i) {
    if (b.kind === 'open' || b.kind === 'glass') { if (b.kind === 'open') { R(b.x, b.y, b.w, b.h, V(i), edge, .9); const m = .75; inside(b.x + m, b.y + m, b.w - 2 * m, b.h - 2 * m, b.h > 60 ? 4 : b.h > 35 ? 2 : 1, b.y > 25 || b.z === 'tall', i + 2); } }
    else if (b.kind === 'hooks') {
      R(b.x, b.y, b.w, b.h, V(i), edge, .9); const x = b.x + .75, w = b.w - 1.5; if (line) R(x, b.y, w, b.h, '#FAF8F3', LINE, .6); else { R(x, b.y, w, b.h, V(i + 1)); R(x, b.y, w, b.h, dark ? 'rgba(0,0,0,.26)' : 'rgba(50,34,18,.16)'); }
      const m = Math.round(w / 3.6); for (let q = 1; q < m; q++) L(x + q * w / m, b.y, x + q * w / m, b.y + b.h, line ? 'rgba(38,40,42,.35)' : sh, .7);
      R(x, b.y + b.h - 10, w, 4, H(i), edge, .6); const hc = c.hw === 'finger' ? '#2A2A2A' : HWC[c.hw][0]; for (const q of [.27, .73]) P('M' + N(x + w * q) + ' ' + N(-(b.y + b.h - 7)) + 'v2.4a1.1 1.1 0 0 0 2.2 0v-.7', 'none', line ? LINE : hc, Math.max(1.2, k * .55), ' stroke-linecap="round"');
      if (!line) R(x, b.y + b.h - 2, w, 2, 'rgba(0,0,0,.28)');
    } else if (b.kind === 'hood') {
      const x = b.x, y = -b.y, w = b.w; R(x, b.y + 21, w, 9, V(i), edge, .9); P('M' + (x + 2.5) + ' ' + N(y - 21) + 'L' + N(x + w - 2.5) + ' ' + N(y - 21) + 'L' + N(x + w - .2) + ' ' + N(y - 4.5) + 'L' + N(x + .2) + ' ' + N(y - 4.5) + 'Z', V(i + 1), edge, .9); R(x, b.y, w, 4.5, H(i), edge, .9); if (!line) { R(x, b.y + 19.7, w, 1.2, 'rgba(0,0,0,.16)'); R(x, b.y + 3.4, w, 1.1, 'rgba(0,0,0,.14)'); }
    } else if (b.kind === 'panel') { front({ x: b.x + .1, y: b.y, w: b.w - .2, h: b.h, t: 'door', dummy: 1, hinge: 'l' }, i); return; }
    else { R(b.x, b.y, b.w, b.h, c.tier === 'inset' ? V(i + 3) : line ? '#FAF8F3' : dark ? '#17120E' : '#4A3A2A', edge, .9); if (c.tier === 'inset' && !line) R(b.x, b.y, b.w, b.h, 'rgba(255,255,255,.05)'); }
    if (b.kind === 'glass') R(b.x, b.y, b.w, b.h, V(i), edge, .9);
    b.fronts.forEach((f, j) => front(f, i * 2 + (c.door === 'slab' ? 0 : j)));
  }
  function opening(o) {
    const st = line ? LINE : 'rgba(30,30,30,.6)', F = (a) => line ? '#FAF8F3' : a;
    if (o.k === 'range') { R(o.x + .2, 3, 35.6, 33, F('#C9C9C5'), st, .9); R(o.x + 1, 0, 34, 3, F('#2B2C2D'), st, .5); R(o.x + 3, 9, 30, 15, F('#2A2D2F'), st, .8, ' rx=".6"'); if (!line) P('M' + (o.x + 5) + ' -22L' + (o.x + 13) + ' -22L' + (o.x + 8) + ' -11L' + (o.x + 5) + ' -11Z', 'rgba(255,255,255,.08)'); R(o.x + 4, 25.6, 28, 1, F('#8E8E8A'), st, .5); for (let i = 0; i < 6; i++) s.push('<circle cx="' + N(o.x + 5 + i * 5.2) + '" cy="-31" r="1.25" fill="' + F('#3A3B3C') + '" stroke="' + st + '" stroke-width="' + sw(.5) + '"/>'); for (let i = 0; i < 3; i++) R(o.x + 3 + i * 10.6, 36, 9, 1.3, F('#232425'), st, .4); }
    if (o.k === 'fridge') { R(o.x, 0, 36, 72, F('#3A3B3B'), st, .9); R(o.x + .7, 3.5, 17.2, 41, F('#CFCFCB'), st, .7); R(o.x + 18.1, 3.5, 17.2, 41, F('#C8C8C4'), st, .7); R(o.x + .7, 45, 17.2, 26.3, F('#CFCFCB'), st, .7); R(o.x + 18.1, 45, 17.2, 26.3, F('#C8C8C4'), st, .7); for (const q of [15.8, 19.4]) { R(o.x + q, 47, .8, 14, F('#8A8A86'), st, .3); R(o.x + q, 27, .8, 14, F('#8A8A86'), st, .3); } }
    if (o.k === 'dw') { R(o.x + .1, 4.5, 23.8, 30, F('#CBCBC7'), st, .9); R(o.x + .1, 30, 23.8, 4.5, F('#B9B9B5'), st, .6); R(o.x + 4, 27.6, 16, .9, F('#8A8A86'), st, .3); }
    if (o.k === 'faucet') { const q = o.h; P('M' + N(o.x) + ' ' + (-o.y) + 'v' + (-q * .62) + 'a' + q * .24 + ' ' + q * .24 + ' 0 0 1 ' + q * .48 + ' 0v' + q * .16, 'none', line ? LINE : c.hw === 'finger' ? '#8E8C86' : HWC[c.hw][0], Math.max(1.4, k * .75), ' stroke-linecap="round"'); }
    if (o.k === 'window') { R(o.x, o.y, o.w, o.h, F('#F7F5EF'), st, .9); const m = 2.2, w = (o.w - 3 * m) / 2; for (let i = 0; i < 2; i++) { R(o.x + m + i * (w + m), o.y + m, w, o.h - 2 * m, F('#C6D3D4'), st, .7); if (!line) P('M' + N(o.x + m + i * (w + m)) + ' ' + N(-(o.y + o.h * .4)) + 'L' + N(o.x + m + i * (w + m) + w) + ' ' + N(-(o.y + o.h * .72)) + 'V' + N(-(o.y + o.h - m)) + 'H' + N(o.x + m + i * (w + m)) + 'Z', 'rgba(255,255,255,.34)'); } R(o.x - 1.2, o.y - 1.6, o.w + 2.4, 1.6, F('#F1EEE6'), st, .8); }
    if (o.k === 'mirror') { R(o.x, o.y, o.w, o.h, line ? '#FAF8F3' : 'url(#mirg)', line ? LINE : c.hw === 'finger' ? '#6B6963' : HWC[c.hw][0], 1.6, ' rx="1"'); if (line) { L(o.x + 6, o.y + 8, o.x + 14, o.y + 20, LINE, .5); L(o.x + 9, o.y + 8, o.x + 17, o.y + 20, LINE, .5); } }
    if (o.k === 'tv') { R(o.x, o.y, o.w, o.h, line ? '#FAF8F3' : V(4), edge, .8); if (!line) R(o.x, o.y, o.w, o.h, dark ? 'rgba(0,0,0,.4)' : 'rgba(50,34,18,.36)'); const tw = Math.min(o.w - 6, 64), th = tw * .565, ty = o.y + (o.h - th) / 2; R(o.x + (o.w - tw) / 2, ty, tw, th, F('#17191B'), st, .9, ' rx=".5"'); if (!line) P('M' + N(o.x + (o.w - tw) / 2 + 2) + ' ' + N(-ty - th + 1) + 'h' + N(tw * .4) + 'l' + N(-tw * .22) + ' ' + N(th - 2) + 'h' + N(-tw * .18) + 'Z', 'rgba(255,255,255,.045)'); }
  }
  function elev(e, sel, hits, offs) {
    const back = ['window', 'mirror', 'tv'];
    e.opens.filter((o) => back.includes(o.k)).forEach(opening);
    e.toes.forEach((t) => R(t[0], 0, t[1], 4.5, line ? '#FAF8F3' : '#211D19', line ? LINE : 0, .7));
    e.boxes.forEach((b, i) => { s.push('<g class="bx' + (b.choices ? ' can' : '') + (sel === b.id ? ' sel' : '') + '" data-box="' + b.id + '"' + (hits ? ' tabindex="' + (b.choices ? 0 : -1) + '" role="button" aria-label="' + b.id + ', ' + KINDS[b.kind] + ', ' + inch(b.w) + ' wide"' : '') + '>'); box(b, i + offs); s.push('</g>'); });
    e.opens.filter((o) => !back.includes(o.k)).forEach(opening);
    e.tops.forEach((t) => { const over = e.wood ? 0 : 0; R(t[0] - over, t[1], t[2] + 2 * over, t[3], line ? '#FAF8F3' : e.wood ? H(1) : '#F0EDE6', line ? LINE : 'rgba(40,36,30,.65)', .9); if (!line) R(t[0], t[1] - 1, t[2], 1, 'rgba(0,0,0,.24)'); });
    if (e.crown) { R(e.crown[0], 96, e.crown[1], 3, H(0), edge, .9); if (!line) { L(e.crown[0], 97.2, e.crown[0] + e.crown[1], 97.2, sh, .8); R(e.crown[0], 95.2, e.crown[1], .8, 'rgba(0,0,0,.2)'); } }
    e.led.forEach((q) => { if (line) L(q[0] + 1, q[1] - .7, q[0] + q[2] - 1, q[1] - .7, '#B4702A', 1.6); else { R(q[0], q[1] - q[3], q[2], q[3], 'url(#ledg)', 0, 0, ' style="mix-blend-mode:screen" pointer-events="none"'); R(q[0], q[1] - q[3], q[2], q[3], 'url(#ledg)', 0, 0, ' opacity=".4" pointer-events="none"'); R(q[0] + 1, q[1] - .5, q[2] - 2, .5, '#FFF3D0'); } });
    if (sel) { const b = e.boxes.find((q) => q.id === sel); if (b) R(b.x, b.y, b.w, b.h, 'none', '#C2571A', 2.4, ' pointer-events="none"'); }
  }
  return { s, elev };
}

/* Full sheet. o: { w, h, line, sel, hits, dims, small } */
function drawSheet(c, o) {
  const all = layout(c), els = o.only != null && all.length > 1 ? [all[Math.min(o.only, all.length - 1)]] : all, small = o.small, dims = o.dims !== false, padB = !dims ? 6 : small ? 36 : 68, padR = dims ? (small ? 34 : 50) : 2, padL = dims ? 6 : 2, gap = dims ? 34 : 14, rowGap = dims ? (small ? 6 : 12) : 6, bar = dims && !small ? 12 : 0;
  const opts = els.length === 1 ? [[0]] : els.length === 2 ? [[0, 1], [0, 0]] : [[0, 1, 2], [0, 0, 1], [0, 1, 1]];
  let best = null;
  for (const op of opts) {
    const rows = []; els.forEach((e, i) => { (rows[op[i]] = rows[op[i]] || []).push(e); });
    const kw = Math.min(...rows.map((r) => (o.w - padL - padR - gap * (r.length - 1)) / r.reduce((s, e) => s + e.w + 3, 0))), kh = (o.h - rows.length * padB - (rows.length - 1) * rowGap - 6 - bar) / rows.reduce((s, r) => s + Math.max(...r.map((e) => e.h)), 0);
    const k = Math.min(kw, kh, 7); if (!best || k > best.k) best = { k, rows };
  }
  const { k, rows } = best, tot = rows.reduce((s, r) => s + Math.max(...r.map((e) => e.h)) * k + padB, 0) + (rows.length - 1) * rowGap + bar, out = []; let y = Math.max(4, (o.h - tot) / 2), offs = 0; const place = [];
  const tx = (x, yy, t, a, cls) => out.push('<text x="' + N(x) + '" y="' + N(yy) + '" text-anchor="' + (a || 'middle') + '" class="' + (cls || 'dm') + '">' + t + '</text>');
  const ln = (x1, y1, x2, y2, w) => out.push('<line x1="' + N(x1) + '" y1="' + N(y1) + '" x2="' + N(x2) + '" y2="' + N(y2) + '" stroke="' + LINE + '" stroke-width="' + (w || .8) + '"/>');
  const tick = (x, yy) => ln(x - 3, yy + 3, x + 3, yy - 3, 1.3);
  rows.forEach((r, ri) => {
    const rw = r.reduce((s, e) => s + e.w * k, 0) + gap * (r.length - 1) + (r.some((e) => e.h > 60) ? padR : 0); let x = Math.max(padL, (o.w - rw) / 2); const fl = y + Math.max(...r.map((e) => e.h)) * k;
    r.forEach((e) => {
      const p = painter(c, k, o.line); p.elev(e, o.sel, o.hits, offs); offs += e.boxes.length;
      out.push('<g transform="translate(' + N(x) + ' ' + N(fl) + ') scale(' + N(k * 1) + ')" data-elev="' + esc(e.name) + '">' + p.s.join('') + '</g>');
      place.push({ e, x, fl }); const x2 = x + e.w * k;
      ln(x - (dims ? 5 : 0), fl, x2 + (dims ? 5 : 0), fl, dims ? 2 : 1.4);
      if (dims) {
        let yy = fl;
        if (!small) { const low = e.boxes.filter((b) => b.y < 10).map((b) => [b.x, b.w]).concat(e.opens.filter((q) => ['range', 'fridge', 'dw'].includes(q.k)).map((q) => [q.x, q.w])).sort((a, b) => a[0] - b[0]); yy += 15; ln(x, yy, x2, yy); tick(x, yy); low.forEach((q) => { const b = x + (q[0] + q[1]) * k; tick(b, yy); if (q[1] * k > inch(q[1]).length * 6.2 + 4) tx(x + (q[0] + q[1] / 2) * k, yy + 12.5, inch(q[1])); }); yy += 8; }
        yy += small ? 11 : 20; const t = feet(e.w), half = t.length * (small ? 3.1 : 3.8) + 6, m = (x + x2) / 2; ln(x, yy, m - half, yy); ln(m + half, yy, x2, yy); tick(x, yy); tick(x2, yy); tx(m, yy + 4, t, 'middle', 'dm big'); 
        if (e.w * k > (small ? 190 : 260)) tx(x, yy + (small ? 17 : 21), esc(e.name), 'start', 'nm'); else tx(m, yy + (small ? 17 : 21), esc(e.name), 'middle', 'nm');
        if (e.h > 60 && e === r[r.length - 1]) { const hs = [0, ...new Set([Math.max(...e.tops.map((q) => q[1] + q[3])), e.crown ? 99 : 90, ...e.boxes.filter((b) => b.z === 'upper' && b.h > 40).map((b) => b.y)])].sort((a, b) => a - b), xx = x2 + 12; ln(xx, fl, xx, fl - hs[hs.length - 1] * k); hs.forEach((h, i) => { tick(xx, fl - h * k); if (i) tx(xx + 6, fl - (h + hs[i - 1]) / 2 * k + 3.5, inch(h - hs[i - 1]), 'start'); }); }
        if (o.line) e.boxes.forEach((b) => { if (b.w * k > 17 && b.h * k > 14) out.push('<text x="' + N(x + (b.x + b.w / 2) * k) + '" y="' + N(fl - (b.y + b.h * (b.y < 10 && b.h < 40 ? (/^dr/.test(b.kind) ? .19 : .34) : .5)) * k + 3.5) + '" text-anchor="middle" class="tg">' + b.id + '</text>'); });
      }
      x = x2 + gap;
    });
    y = fl + padB + rowGap;
  });
  if (dims && !small) { const ft = k > 3.6 ? 1 : 2, u = 12 * ft * k, x = o.w - 40 - u * 2, yy = y - padB - rowGap + 78; out.push('<g class="sb"><rect x="' + N(x) + '" y="' + (yy - 4) + '" width="' + N(u) + '" height="4" fill="' + LINE + '"/><rect x="' + N(x + u) + '" y="' + (yy - 4) + '" width="' + N(u) + '" height="4" fill="#FAF8F3" stroke="' + LINE + '" stroke-width=".8"/>'); tx(x + 2 * u + 7, yy + 2, ft * 2 + ' ft', 'start'); out.push('</g>'); }
  return '<svg class="sheet" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + o.w + ' ' + o.h + '" width="' + o.w + '" height="' + o.h + '" data-scale="' + N(k) + '" ' + (o.hits ? 'role="group"' : 'role="img"') + ' aria-label="Cabinet elevation drawn to scale">' + out.join('') + '</svg>';
}
/* one sample door for the option buttons */
function drawDoor(c, w, h) { const k = h / 26, p = painter(c, k, false), W = w / k; const b = { id: '', z: 'base', x: 0, y: 0, w: W, h: 26, kind: 'doors', choices: null }; b.w = W; b.fronts = fronts(b, c); p.elev({ boxes: [b], opens: [], toes: [], tops: [], led: [] }, null, false, 1); return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" aria-hidden="true"><g transform="translate(0 ' + h + ') scale(' + N(k) + ')">' + p.s.join('') + '</g></svg>'; }
