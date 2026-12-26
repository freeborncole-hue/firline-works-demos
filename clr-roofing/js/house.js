/* Draws the building from the plan. Each surface is a flat panel in 3D feet, projected to the page with one SVG matrix,
   so pitch, footprint and stories are to scale and the texture stays glued to the roof. */
(function () {
  'use strict';
  const C = window.CLR;
  let uid = 0;
  const f1 = (n) => Math.round(n * 100) / 100;
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mul = (h, k) => 'rgb(' + rgb(h).map((c) => Math.round(Math.max(0, Math.min(255, k > 1 ? c + (255 - c) * (k - 1) : c * k)))).join(',') + ')';
  function rng(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
  const poly = (pts) => 'M' + pts.map((p) => f1(p[0]) + ' ' + f1(p[1])).join('L') + 'Z';
  const box = (pts) => { const x = pts.map((p) => p[0]), y = pts.map((p) => p[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };

  /* Texture in panel feet: u runs along the eave, v runs up the slope from the eave. */
  const texCache = new Map();
  function texture(mat, hex, b, shade) {
    const key = [mat, hex, shade, b.map((n) => Math.round(n * 10)).join()].join('|');
    if (texCache.has(key)) return texCache.get(key);
    const [u0, v0, u1, v1] = b, r = rng(77), base = (k) => mul(hex, k * shade);
    let s = '';
    if (mat === 'arch' || mat === 'impact') {
      const h = mat === 'arch' ? 1.05 : 1.5, tones = mat === 'arch' ? [.8, .9, 1.09, 1.17] : [.82, .92, 1.07, 1.14], d = ['', '', '', '']; let courses = '', cuts = '';
      let row = 0;
      for (let v = v0; v < v1; v += h, row++) {
        courses += 'M' + f1(u0) + ' ' + f1(v) + 'H' + f1(u1);
        let u = u0 - r() * 2;
        while (u < u1) {
          const w = mat === 'arch' ? .9 + r() * 2.1 : 1.1 + r() * .5, t = Math.floor(r() * 6);
          if (t < 4) d[t] += 'M' + f1(u) + ' ' + f1(v) + 'h' + f1(w) + 'v' + f1(h) + 'h' + f1(-w) + 'z';
          if (mat === 'impact') cuts += 'M' + f1(u) + ' ' + f1(v) + 'v' + f1(h);
          u += w;
        }
      }
      d.forEach((p, i) => { s += '<path d="' + p + '" fill="' + base(tones[i]) + '"/>'; });
      if (cuts) s += '<path d="' + cuts + '" stroke="' + base(.6) + '" stroke-width=".09"/>';
      s += '<path d="' + courses + '" stroke="' + base(mat === 'arch' ? .66 : .52) + '" stroke-width="' + (mat === 'arch' ? .13 : .2) + '"/>';
    } else if (mat === 'metal') {
      let a = '', c = '', w = '';
      for (let u = u0 + .75; u < u1; u += 1.5) { a += 'M' + f1(u) + ' ' + f1(v0) + 'V' + f1(v1); c += 'M' + f1(u + .17) + ' ' + f1(v0) + 'V' + f1(v1); }
      for (let u = u0; u < u1; u += 1.5) if (r() > .5) w += 'M' + f1(u + .75) + ' ' + f1(v0) + 'h1.5V' + f1(v1) + 'h-1.5z';
      s = '<path d="' + w + '" fill="' + base(1.05) + '"/><path d="' + c + '" stroke="' + base(.6) + '" stroke-width=".2"/><path d="' + a + '" stroke="' + base(1.34) + '" stroke-width=".14"/>';
    } else if (mat === 'tpo') {
      let a = '', c = '';
      for (let v = v0 + 6; v < v1; v += 8) { a += 'M' + f1(u0) + ' ' + f1(v) + 'H' + f1(u1); c += 'M' + f1(u0) + ' ' + f1(v + .4) + 'H' + f1(u1); }
      s = '<path d="' + c + '" stroke="' + base(.93) + '" stroke-width=".7"/><path d="' + a + '" stroke="' + base(.74) + '" stroke-width=".12"/>';
    }
    if (texCache.size > 80) texCache.clear();
    texCache.set(key, s); return s;
  }

  function scene(p, opt) {
    opt = opt || {};
    const flat = C.isFlat(p), W = Math.sqrt(p.footprint * 1.5), D = W / 1.5, st = +p.stories, s = +p.pitch / 12, L = Math.hypot(1, s);
    const VW = opt.w || 960, VH = opt.h || 600, yaw = (opt.yaw == null ? 34 : opt.yaw) * Math.PI / 180, tilt = (flat ? 30 : 13) * Math.PI / 180;
    const R = [Math.cos(yaw), Math.sin(yaw), 0], U = [-Math.sin(yaw) * Math.sin(tilt), Math.cos(yaw) * Math.sin(tilt), Math.cos(tilt)], N = [Math.sin(yaw) * Math.cos(tilt), -Math.cos(yaw) * Math.cos(tilt), Math.sin(tilt)];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const hex = C.colorOf(p).hex, mat = p.material, id = 'h' + (++uid) + '-';
    const H = flat ? ({ 1: 14, 1.5: 18, 2: 24, 3: 35 })[p.stories] : ({ 1: 9.5, 1.5: 14, 2: 19, 3: 28.5 })[p.stories];
    const o = 1.6, T = .75;
    const items = [], all = [], tags = [];
    const see = (q) => all.push([dot(q, R), dot(q, U)]);

    /* A panel: origin O, unit vectors A (u) and B (v), outline in feet. Hidden when it faces away. */
    function panel(O, A, B, pts, fill, inner, cls) {
      const n = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]];
      if (dot(n, N) <= .004) return;
      pts.forEach((q) => see([0, 1, 2].map((i) => O[i] + A[i] * q[0] + B[i] * q[1])));
      items.push((X) => {
        const o2 = X(O), k = X.k, m = [dot(A, R) * k, -dot(A, U) * k, dot(B, R) * k, -dot(B, U) * k, o2[0], o2[1]].map((v) => Math.round(v * 1e4) / 1e4).join(' ');
        const d = poly(pts); let g = '<g transform="matrix(' + m + ')"' + (cls ? ' class="' + cls + '"' : '') + '>';
        if (inner) { const cid = id + items.indexOf(fnRef) + 'c'; g += '<clipPath id="' + cid + '"><path d="' + d + '"/></clipPath><path d="' + d + '" fill="' + fill + '"/><g clip-path="url(#' + cid + ')" fill="none">' + inner + '</g>'; }
        else g += '<path d="' + d + '" fill="' + fill + '"/>';
        return g + '</g>';
      });
      const fnRef = items[items.length - 1];
    }
    const X1 = [1, 0, 0], Y1 = [0, 1, 0], Z1 = [0, 0, 1], up = [0, 1 / L, s / L];
    const rect = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
    const front = (y, pts, fill, inner, cls) => panel([0, y, 0], X1, Z1, pts, fill, inner, cls);
    const side = (x, pts, fill, inner, cls) => panel([x, 0, 0], Y1, Z1, pts, fill, inner, cls);

    /* House finishes */
    const WALL = '#e4e2dc', WALLS = '#c3c3bf', TRIM = '#f7f6f2', GLASS = '#33434f', CEDAR = '#a8683f';
    const lap = (pts, dark) => { const b = box(pts); let d = ''; for (let v = b[1] + .7; v < b[3]; v += .75) d += 'M' + f1(b[0]) + ' ' + f1(v) + 'H' + f1(b[2]); return '<path d="' + d + '" stroke="' + (dark ? '#a9aaa7' : '#cbc9c2') + '" stroke-width=".1"/>'; };
    const shingle = (b, side) => { let d = ''; for (let v = b[1], i = 0; v < b[3]; v += .8, i++) { d += 'M' + f1(b[0]) + ' ' + f1(v) + 'H' + f1(b[2]); for (let u = b[0] + (i % 2) * .5; u < b[2]; u += 1) d += 'M' + f1(u) + ' ' + f1(v) + 'v.8'; } return '<path d="' + d + '" stroke="' + (side ? '#6a3f25' : '#87502e') + '" stroke-width=".09"/>'; };
    const win = (u, v, w, h, dark) => '<path d="' + poly(rect(u - .35, v - .4, u + w + .35, v + h + .35)) + '" fill="' + (dark ? '#dcdcd8' : TRIM) + '"/><path d="' + poly(rect(u, v, u + w, v + h)) + '" fill="' + (dark ? '#26333d' : GLASS) + '"/><path d="' + poly([[u, v + h], [u, v + h * .45], [u + w * .55, v + h]]) + '" fill="#5b7180" opacity=".55"/><path d="M' + f1(u + w / 2) + ' ' + f1(v) + 'V' + f1(v + h) + (h > 3.4 ? 'M' + f1(u) + ' ' + f1(v + h * .62) + 'H' + f1(u + w) : '') + '" stroke="' + (dark ? '#dcdcd8' : TRIM) + '" stroke-width=".18"/>';

    /* Ground */
    const G = (pts, fill, op) => { items.push((X) => '<path d="' + poly(pts.map((q) => X([q[0], q[1], 0]))) + '" fill="' + fill + '"' + (op ? ' opacity="' + op + '"' : '') + '/>'); };

    const hip2 = p.shape !== 'simple'; let marks = {};
    if (flat) {
      const P = 2.6, t = 1, top = H + P, w1 = '#cfcac0', w2 = '#a9a69e', cap = '#4a5057';
      G([[-8, -14], [W + 12, -14], [W + 12, D + 4], [-8, D + 4]], '#c9cdca');
      G([[W, 0], [W + 7, 3], [W + 7, D + 3], [W, D]], '#5d666b', .35);
      const deck = rect(t, t, W - t, D - t);
      panel([0, 0, H], X1, Y1, deck, hex, texture('tpo', hex, box(deck), 1), 'roof');
      panel([0, D - t, 0], X1, Z1, rect(t, H, W - t, top), mul(hex, .9));
      panel([t, D, 0], [0, -1, 0], Z1, rect(t, H, D - t, top), mul(hex, .8));
      if (p.service === 'repair') patch([W * .14, D * .1, H], X1, Y1);
      const cube = (x, y, w, d, h, a, b, c, extra) => { panel([x, y, H], X1, Z1, rect(0, 0, w, h), a, extra); panel([x + w, y, H], Y1, Z1, rect(0, 0, d, h), b); panel([x, y, H + h], X1, Y1, rect(0, 0, w, d), c); };
      const lou = (w, h) => { let d = ''; for (let v = .6; v < h - .3; v += .45) d += 'M.4 ' + f1(v) + 'H' + f1(w - .4); return '<path d="' + d + '" stroke="#7b858b" stroke-width=".12"/>'; };
      cube(W * .14, D * .56, 8, 5, 3.6, '#c2c8ca', '#8e979c', '#dfe3e4', lou(8, 3.6));
      cube(W * .36, D * .56, 8, 5, 3.6, '#c2c8ca', '#8e979c', '#dfe3e4', lou(8, 3.6));
      if (p.cricket) {
        cube(W * .84, D * .5, 4, 3, 5, '#96604a', '#734635', '#b98a74');
        panel([W * .84, D * .5, H], X1, Y1, [[-2.6, 3], [6.6, 3], [2, 7]], mul(hex, .8));
        marks.cricket = [W * .84 + 2, D * .5, H + 5];
      }
      for (let i = 0; i < p.skylights; i++) { const x = W * .56 + (i % 2) * 6.5, y = D * .3 + (i > 1 ? 7 : 0); cube(x, y, 4, 4, .9, '#e3e6e6', '#aab1b4', '#7fa0b3'); marks.sky = marks.sky || [x + 2, y + 2, H + 1]; }
      panel([0, 0, top], X1, Y1, rect(0, D - t, W, D), mul(cap, 1.15)); panel([0, 0, top], X1, Y1, rect(0, 0, t, D), mul(cap, 1.15));
      panel([0, 0, top], X1, Y1, rect(W - t, 0, W, D), mul(cap, 1.15)); panel([0, 0, top], X1, Y1, rect(0, 0, W, t), mul(cap, 1.15));
      const floors = Math.max(1, Math.round(st)), fh = H / floors; let fi = '', si = '';
      const block = (u, h2, c) => { let d = ''; for (let v = 0, i = 0; v < h2; v += 1.33, i++) { d += 'M0 ' + f1(v) + 'H' + f1(u); for (let x = (i % 2) * 1.33; x < u; x += 2.66) d += 'M' + f1(x) + ' ' + f1(v) + 'v1.33'; } return '<path d="' + d + '" stroke="' + c + '" stroke-width=".07"/>'; };
      fi += block(W, top, '#b8b3a8'); si += block(D, top, '#94918a');
      for (let f = 0; f < floors; f++) for (let x = W * .06; x + 6 < W * .97; x += 9) if (f || x + 6.5 < W * .47 || x > W * .61) fi += win(x, f * fh + 3.2, 6, 5);
      for (let f = 0; f < floors; f++) for (let y = D * .12; y + 5 < D * .95; y += 11) si += win(y, f * fh + 4, 5, 4, 1);
      fi += '<path d="' + poly(rect(W * .47, 0, W * .6, 10)) + '" fill="#5a646b"/>'; let gd = ''; for (let v = 1.4; v < 10; v += 1.4) gd += 'M' + f1(W * .47) + ' ' + f1(v) + 'H' + f1(W * .6); fi += '<path d="' + gd + '" stroke="#6f7b83" stroke-width=".16"/>';
      front(0, rect(0, 0, W, top), w1, fi); side(W, rect(0, 0, D, top), w2, si);
      front(-.15, rect(-.15, top - .9, W + .15, top), cap); side(W + .15, rect(-.15, top - .9, D, top), mul(cap, .75));
      if (p.gutters) { for (const u of [W * .04, W * .64]) { front(-.6, rect(u, .4, u + .7, top - .9), '#b8683a'); front(-.8, rect(u - .7, top - 2.2, u + 1.4, top - .7), '#b8683a'); } marks.gutters = [W * .64, -.8, top - 1.5]; }
      marks.roof = [W * .5, D * .5, H];
    } else {
      const hip = p.shape === 'hip', wing = p.shape !== 'simple', ww = wing ? Math.min(D * .56, W * .36) : 0, wx = W * .05, P = wing ? Math.max(5, D * .2) : 0;
      const zR = H + D / 2 * s, y0 = -o, vMax = (D / 2 + o) * L, z0 = H - o * s;
      const gut = p.gutters ? '#b8683a' : '#d9d2c4', gutS = p.gutters ? '#8d4c28' : '#b4ab9b';
      G([[-14, -20], [W + 18, -20], [W + 18, D + 8], [-14, D + 8]], '#b9c4b2');
      if (wing) G([[wx + 1, -20], [wx + ww - 1, -20], [wx + ww - 1, -P], [wx + 1, -P]], '#d3d2cb');
      G([[W, 0], [W + 9, 4], [W + 9, D + 4], [W, D]], '#3d4b40', .3);
      if (wing) G([[wx + ww, -P], [wx + ww + 5, -P + 3], [wx + ww + 5, 0], [wx + ww, 0]], '#3d4b40', .3);
      const roofPanel = (O, A, B, pts, shade) => panel(O, A, B, pts, mul(hex, shade), texture(mat, hex, box(pts), shade), 'roof');

      /* Main walls */
      const wallF = rect(0, 0, W, H); let fw = lap(wallF);
      const fx = wing ? wx + ww + 2 : W * .06, room = W - fx - 2, floors = st >= 3 ? 3 : st >= 2 ? 2 : 1, cols = Math.max(2, Math.min(4, Math.floor(room / 10))), step = room / cols;
      const door = wing ? 0 : Math.floor(cols / 2);
      for (let f = 0; f < floors; f++) for (let i = 0; i < cols; i++) {
        const cx = fx + step * (i + .5), v = f * 9.5;
        if (!f && i === door) fw += '<path d="' + poly(rect(cx - 2.2, 0, cx + 2.2, 7.7)) + '" fill="' + TRIM + '"/><path d="' + poly(rect(cx - 1.7, 0, cx + 1.7, 7.2)) + '" fill="' + CEDAR + '"/><path d="' + poly(rect(cx - .9, 4, cx + .9, 6.5)) + '" fill="' + GLASS + '"/>';
        else fw += win(cx - 2.2, v + 2.8, 4.4, 4.4);
      }
      fw += '<path d="' + poly(rect(0, H - 1.3 - o * s * .2, W, H)) + '" fill="#4b5257" opacity=".3"/>';
      front(0, wallF, WALL, fw);
      const gable = hip ? rect(0, 0, D, H) : [[0, 0], [D, 0], [D, H], [D / 2, zR], [0, H]];
      let sw = lap(gable, 1);
      if (!hip) { const gb = [0, H, D, zR]; sw += '<path d="' + poly([[0, H], [D, H], [D / 2, zR]]) + '" fill="#8a5432"/><clipPath id="' + id + 'gs"><path d="' + poly([[0, H], [D, H], [D / 2, zR]]) + '"/></clipPath><g clip-path="url(#' + id + 'gs)">' + shingle(gb, 1) + '</g><path d="M0 ' + f1(H) + 'H' + f1(D) + '" stroke="#dcdcd8" stroke-width=".7"/>'; if (zR - H > 7) sw += win(D / 2 - 1.7, H + (zR - H) * .24, 3.4, Math.min(4, (zR - H) * .34), 1); }
      for (let f = 0; f < floors; f++) for (const y of [.2, .62]) sw += win(D * y, f * 9.5 + 2.8, 4.2, 4.4, 1);
      if (st === 1.5) { for (const y of [.42]) sw += win(D * y, 9.6, 5, 2.6, 1); }
      side(W, gable, WALLS, sw);

      /* Main roof. The far slope shows only when the pitch is low enough to see over the ridge. */
      const hx = D / 2; // hip run
      if (hip) {
        roofPanel([-o, D + o, z0], [1, 0, 0], [0, -1 / L, s / L], [[0, 0], [W + 2 * o, 0], [W + o - hx, vMax], [hx + o, vMax]].map((q) => q), .8);
        roofPanel([0, y0, z0], X1, up, [[-o, 0], [W + o, 0], [W - hx, vMax], [hx, vMax]], 1);
        roofPanel([W + o, 0, z0], Y1, [-1 / L, 0, s / L], [[-o, 0], [D + o, 0], [D / 2, vMax]], .74);
      } else {
        roofPanel([W + o, D + o, z0], [-1, 0, 0], [0, -1 / L, s / L], rect(0, 0, W + 2 * o, vMax), .8);
        roofPanel([0, y0, z0], X1, up, rect(-o, 0, W + o, vMax), 1);
      }
      const roofAt = (x, y) => [x, y, H + y * s];
      /* Edges: fascia or gutter on the eaves, barge boards on the gable. */
      front(y0, rect(-o, z0 - T, W + o, z0 + .1), gut);
      if (p.gutters) front(y0 - .05, rect(-o, z0 - .12, W + o, z0 + .12), '#d59366');
      if (hip) { side(W + o, rect(-o, z0 - T, D + o, z0 + .1), gutS); }
      else {
        const b = 1.05; side(W + o, [[-o, z0], [D / 2, zR], [D + o, z0], [D + o, z0 - b], [D / 2, zR - b], [-o, z0 - b]], '#d4d2cb');
        side(W + o + .02, [[-o, z0 + .12], [D / 2, zR + .12], [D + o, z0 + .12], [D + o, z0 - .2], [D / 2, zR - .2], [-o, z0 - .2]], mul(hex, .6));
      }
      const cap3 = (a, b, w, col) => { see(a); see(b); items.push((X) => { const q = X(a), e = X(b); return '<path d="M' + f1(q[0]) + ' ' + f1(q[1]) + 'L' + f1(e[0]) + ' ' + f1(e[1]) + '" stroke="' + col + '" stroke-width="' + f1(w * X.k) + '" stroke-linecap="round" fill="none"/>'; }); };
      const rx0 = hip ? hx : -o, rx1 = hip ? W - hx : W + o;
      if (hip) { cap3([W + o, -o, z0], [W - hx, D / 2, zR], .5, mul(hex, .62)); cap3([-o, -o, z0], [hx, D / 2, zR], .5, mul(hex, .62)); cap3([W + o, D + o, z0], [W - hx, D / 2, zR], .45, mul(hex, .5)); }
      if (p.ridge) { cap3([rx0, D / 2, zR + .1], [rx1, D / 2, zR + .1], 1.5, '#191c1e'); cap3([rx0, D / 2, zR + .55], [rx1, D / 2, zR + .55], .8, mul(hex, 1.22)); marks.ridge = [rx0 + (rx1 - rx0) * .2, D / 2, zR + .9]; }
      else cap3([rx0, D / 2, zR], [rx1, D / 2, zR], .55, mul(hex, .7));

      /* Dormers, skylights and chimney sit on the front slope between the wing and the right edge. */
      const fA = wing ? wx + ww + o : 0, fB = W, span = fB - fA;
      const dormer = (cx, w) => {
        const yd = D * .09, dy = D / 2, hd = Math.min(4.6, Math.max(1.5, (dy - yd - w / 2 - 1.2) * s)), a = cx - w / 2, b = cx + w / 2, zb = H + yd * s, zt = zb + hd, zr = zt + w / 2 * s, od = .7, e = .7;
        side(b, [[yd, zb], [yd + hd / s, zt], [yd, zt]], WALLS);
        const face = [[a, zb], [b, zb], [b, zt], [cx, zr], [a, zt]]; front(yd, face, '#eceae4', lap(face) + (hd > 2 ? win(cx - 1.5, zb + .75, 3, hd - 1.3) : win(cx - 1.5, zb + .3, 3, hd - .4)));
        const back = (z) => (z - H) / s, ze = zt - od * s;
        roofPanel([a - od, 0, ze], [0, -1, 0], [1 / L, 0, s / L], [[-back(ze), 0], [-(yd - e), 0], [-(yd - e), (w / 2 + od) * L], [-back(zr), (w / 2 + od) * L]], .86);
        roofPanel([b + od, 0, ze], Y1, [-1 / L, 0, s / L], [[yd - e, 0], [back(ze), 0], [back(zr), (w / 2 + od) * L], [yd - e, (w / 2 + od) * L]], .78);
        front(yd - e, [[a - od, ze], [cx, zr], [b + od, ze], [b + od, ze - .6], [cx, zr - .6], [a - od, ze - .6]], TRIM);
      };
      const sky = (x, y, w = 2.6) => { const v = (y + o) * L, h = 4; panel([0, y0, z0], X1, up, rect(x - w / 2 - .5, v - .5, x + w / 2 + .5, v + h + .5), '#20262a'); panel([0, y0, z0], X1, up, rect(x - w / 2, v, x + w / 2, v + h), '#86a9bd', '<path d="' + poly([[x - w / 2, v + h], [x - w / 2, v + h * .3], [x + w / 2, v + h]]) + '" fill="#c4d9e3"/>'); };
      const cxs = p.shape === 'complex';
      if (cxs) dormer(fA + span * .1, Math.min(6.4, span * .27));
      if (p.skylights && cxs) { const n = p.skylights, sp = Math.min(3.7, (span * .68 - Math.min(6.4, span * .27) - 1.6) / n), cc = fA + span * .43; for (let i = 0; i < n; i++) sky(cc + (i - (n - 1) / 2) * sp, D * .12, Math.min(2.6, sp - .7)); marks.sky = roofAt(cc, D * .2); }
      else if (p.skylights) { const n = p.skylights, two = n > 2, c = Math.ceil(n / 2), cc = hip ? fA + span * .2 : W * .4, perRow = two ? c : n; for (let i = 0; i < n; i++) { const row = two && i >= c ? 1 : 0, inRow = row ? n - c : perRow, x = cc + ((row ? i - c : i) - (inRow - 1) / 2) * 5; sky(x, two ? D * (row ? .1 : .28) : D * .2); } marks.sky = roofAt(cc, D * .24); }
      if (p.service === 'repair') { patch([wing ? fA + .5 : W * .12, y0 + 1.5 / L, z0 + 1.5 / L * s], X1, up); }
      if (cxs) dormer(fA + span * .78, Math.min(6.4, span * .27));
      const chim = () => {
        const w = 4.6, d = 2.8, x = cxs ? W * .93 - w : hip ? W * .66 : W * .74, y = D * .33, zb = H + y * s, zt = zR + 3, br = (u, h2, c) => { let q = ''; for (let v = 0, i = 0; v < h2; v += .55, i++) { q += 'M0 ' + f1(v) + 'H' + f1(u); for (let k = (i % 2) * .55; k < u; k += 1.1) q += 'M' + f1(k) + ' ' + f1(v) + 'v.55'; } return '<path d="' + q + '" stroke="' + c + '" stroke-width=".07"/>'; };
        const yb = y + d, cr = 3.4;
        panel([0, y0, z0], X1, up, [[x - 1.6, (yb + o) * L - .4], [x + w + 1.6, (yb + o) * L - .4], [x + w / 2, (yb + cr + o) * L]], '#d59366');
        panel([0, y0, z0], X1, up, rect(x - .7, (y + o) * L - .8, x + w + .7, (yb + o) * L + .3), '#b8683a');
        panel([x, y, zb], X1, Z1, rect(0, 0, w, zt - zb), '#96604a', br(w, zt - zb, '#7b4a37'));
        panel([x + w, y, 0], Y1, Z1, [[0, zb], [d, zb + d * s], [d, zt], [0, zt]], '#6f4434');
        panel([x - .4, y - .4, zt], X1, Z1, rect(0, 0, w + .8, .6), '#d5d3cc'); panel([x + w + .4, y - .4, zt], Y1, Z1, rect(0, 0, d + .8, .6), '#aeaca6'); panel([x - .4, y - .4, zt + .6], X1, Y1, rect(0, 0, w + .8, d + .8), '#e6e4de');
        marks.cricket = [x + w + 1, yb + .4, H + (yb + .4) * s];
      };
      if (p.cricket) chim();
      if (p.gutters) { front(-.35, rect(W - 1.4, .4, W - .8, H - 1), '#b8683a'); marks.gutters = [W * .8, y0, z0 - T / 2]; }

      if (wing) {
        const a = wx, b = wx + ww, c = (a + b) / 2, zr = H + ww / 2 * s;
        side(b, rect(-P, 0, 0, H), WALLS, lap(rect(-P, 0, 0, H), 1));
        const face = [[a, 0], [b, 0], [b, H], [c, zr], [a, H]], tri = [[a, H], [b, H], [c, zr]]; let gw = lap(face);
        gw += '<path d="' + poly(tri) + '" fill="' + CEDAR + '"/><clipPath id="' + id + 'gw"><path d="' + poly(tri) + '"/></clipPath><g clip-path="url(#' + id + 'gw)">' + shingle([a, H, b, zr]) + '</g><path d="M' + f1(a) + ' ' + f1(H) + 'H' + f1(b) + '" stroke="' + TRIM + '" stroke-width=".7"/>';
        const gwid = Math.min(ww - 3, ww > 18 ? 16 : 9), ga = c - gwid / 2;
        gw += '<path d="' + poly(rect(ga - .5, 0, ga + gwid + .5, 7.8)) + '" fill="' + TRIM + '"/><path d="' + poly(rect(ga, 0, ga + gwid, 7.3)) + '" fill="#5b646a"/>'; let gl = ''; for (let v = 1.8; v < 7; v += 1.8) gl += 'M' + f1(ga) + ' ' + f1(v) + 'h' + f1(gwid); gw += '<path d="' + gl + '" stroke="#475057" stroke-width=".14"/>'; for (let k = 0; k < Math.round(gwid / 3); k++) gw += '<path d="' + poly(rect(ga + .6 + k * 3, 5.7, ga + 2.7 + k * 3, 6.9)) + '" fill="#a8bcc6"/>';
        for (let f = 1; f < floors; f++) gw += win(c - 3, f * 9.5 + 2.6, 6, 4.4);
        if (zr - H > 6) gw += win(c - 1.4, H + (zr - H) * .22, 2.8, Math.min(3.4, (zr - H) * .34));
        front(-P, face, WALL, gw);
        const vw = (ww / 2 + o) * L;
        roofPanel([a - o, 0, z0], [0, -1, 0], [1 / L, 0, s / L], [[o, 0], [P + o, 0], [P + o, vw], [-ww / 2, vw]], .86);
        roofPanel([b + o, 0, z0], Y1, [-1 / L, 0, s / L], [[-P - o, 0], [-o, 0], [ww / 2, vw], [-P - o, vw]], .76);
        cap3([b + o, -o, z0], [c, ww / 2, zr], .4, mul(hex, .5));
        side(b + o, rect(-P - o, z0 - T, -o, z0 + .1), gutS);
        front(-P - o, [[a - o, z0], [c, zr], [b + o, z0], [b + o, z0 - 1.05], [c, zr - 1.05], [a - o, z0 - 1.05]], TRIM);
        front(-P - o - .02, [[a - o, z0 + .14], [c, zr + .14], [b + o, z0 + .14], [b + o, z0 - .2], [c, zr - .2], [a - o, z0 - .2]], mul(hex, .62));
        if (p.gutters) side(b + .3, rect(-P + .4, .4, -P + 1, H - 1), '#b8683a');
      }
    }

    function patch(O, A, B) {
      const maxH = flat ? D * .74 : (D / 2) * L - 2, maxW = flat ? W * .7 : W * (hip2 ? .42 : .62), h = Math.min(Math.sqrt(p.repairArea / 1.4), maxH), w = Math.min(p.repairArea / h, maxW), r = rng(9); let d = '';
      for (let v = 0; v < h - .2; v += 1.05) for (let u = 0; u < w - .2; u += 1.6) if (r() > .42) d += 'M' + f1(u) + ' ' + f1(v) + 'h1.5v1h-1.5z';
      if (p.tarp) {
        let t = ''; for (let u = 2; u < w; u += 2.6) t += 'M' + f1(u) + ' 0V' + f1(h);
        panel(O, A, B, rect(-.6, -.6, w + .6, h + .6), '#2f6f9f', '<path d="' + t + '" stroke="#3f86b8" stroke-width=".3"/><path d="M-.6 ' + f1(h * .5) + 'H' + f1(w + .6) + '" stroke="#275f89" stroke-width=".35"/><path d="' + poly(rect(-.6, -.6, w + .6, .3)) + poly(rect(-.6, h - .3, w + .6, h + .6)) + '" fill="#c69a6b"/>', 'patch');
      } else panel(O, A, B, rect(0, 0, w, h), 'transparent', '<path d="' + (flat ? poly(rect(0, 0, w, h)) : d) + '" fill="' + (flat ? '#d9b98f' : '#cda777') + '"/><path d="' + poly(rect(.15, .15, w - .15, h - .15)) + '" stroke="#e58a4e" stroke-width=".35" stroke-dasharray="1.2 .7"/>', 'patch');
      marks.patch = [0, 1, 2].map((i) => O[i] + A[i] * w * .5 + B[i] * h);
    }

    /* Fit: bigger footprints fill more of the frame, but never leave it. */
    const xs = all.map((q) => q[0]), ys = all.map((q) => q[1]), bx = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const pad = opt.pad || [46, 70, 40, 34]; // top right bottom left
    const fit = Math.min((VW - pad[1] - pad[3]) / (bx[1] - bx[0]), (VH - pad[0] - pad[2]) / (bx[3] - bx[2]));
    const k = Math.min(fit, fit * (.8 + .2 * (p.footprint - 800) / 4200) + .0001);
    const ox = pad[3] + (VW - pad[1] - pad[3]) / 2 - k * (bx[0] + bx[1]) / 2, oy = VH - pad[2] + k * bx[2];
    const X = (q) => [ox + k * dot(q, R), oy - k * dot(q, U)]; X.k = k;

    const horizon = X([W / 2, D + (flat ? 4 : 8), 0])[1];
    let bg = '<rect width="' + VW + '" height="' + VH + '" fill="url(#' + id + 'sky)"/>';
    if (!opt.plain) {
      const r = rng(31); let far = '', near = '';
      const fir = (x, y, h) => { let d = 'M' + f1(x) + ' ' + f1(y - h); const n = 9, w = h * .19; for (let i = 1; i <= n; i++) d += 'L' + f1(x + w * i / n) + ' ' + f1(y - h + h * i / n) + 'l' + f1(-w / n * 1.3) + ' ' + f1(-h * .012); d += 'L' + f1(x) + ' ' + f1(y); for (let i = n; i >= 1; i--) d += 'L' + f1(x - w * i / n) + ' ' + f1(y - h + h * i / n) + (i > 1 ? 'L' + f1(x - w * (i - 1) / n - w / n * .3 + w / n * 1.0) + ' ' + f1(y - h + h * (i - .35) / n) : ''); return d + 'Z'; };
      for (let x = -20; x < VW + 40; x += 24 + r() * 30) far += fir(x, horizon + 14, VH * (.2 + r() * .22));
      for (let x = -10; x < VW + 60; x += 60 + r() * 120) near += fir(x, horizon + 20, VH * (.3 + r() * .3));
      bg += '<path d="' + far + '" fill="#bccbcd"/><path d="' + near + '" fill="#a3b7b6"/><rect y="' + f1(horizon) + '" width="' + VW + '" height="' + f1(VH - horizon) + '" fill="' + (flat ? '#c3cac5' : '#b9c4b2') + '"/>';
    }
    let out = bg + items.map((fn) => fn(X)).join('');

    /* Leader labels for the add-ons that are switched on. */
    if (!opt.nolabels) {
      const L2 = { ridge: 'Ridge vent', sky: p.skyMode === 'replace' ? 'New skylights' : 'Reflashed skylights', cricket: 'Chimney cricket', gutters: 'Seamless gutters', patch: p.tarp ? 'Tarp over the damage' : 'Repair area' };
      const top = Object.keys(L2).filter((m) => marks[m] && m !== 'gutters').map((m) => ({ m, q: X(marks[m]) })).sort((a, b) => a.q[0] - b.q[0]);
      const fs = opt.fs || 15, lab = (x, y, t, a, qx, qy) => '<g class="tag"><path d="M' + f1(qx) + ' ' + f1(qy) + 'L' + f1(x) + ' ' + f1(y) + '" stroke="#1f262b" stroke-width="1.5"/><circle cx="' + f1(qx) + '" cy="' + f1(qy) + '" r="4" fill="#b8683a" stroke="#fff" stroke-width="1.5"/><text x="' + f1(x) + '" y="' + f1(y - 7) + '" text-anchor="' + a + '" font-size="' + fs + '" font-weight="650" fill="#1f262b" paint-order="stroke" stroke="#e6edef" stroke-width="5" stroke-linejoin="round">' + t + '</text></g>';
      let edge = 12;
      top.forEach((t) => { t.w = L2[t.m].length * fs * .56; t.x = Math.max(t.q[0], edge + t.w / 2); edge = t.x + t.w / 2 + 14; });
      edge = VW - 12; for (let i = top.length - 1; i >= 0; i--) { const t = top[i]; t.x = Math.min(t.x, edge - t.w / 2); edge = t.x - t.w / 2 - 14; }
      top.forEach((t) => { out += lab(t.x, Math.max(fs + 14, Math.min(...top.map((z) => z.q[1])) - 34), L2[t.m], 'middle', t.q[0], t.q[1]); });
      if (marks.gutters) { const q = X(marks.gutters); const gy = Math.min(q[1] + H * k + 34, VH - 10); out += '<g class="tag"><path d="M' + f1(q[0]) + ' ' + f1(q[1]) + 'V' + f1(gy - fs) + '" stroke="#1f262b" stroke-width="1.5"/><circle cx="' + f1(q[0]) + '" cy="' + f1(q[1]) + '" r="4" fill="#b8683a" stroke="#fff" stroke-width="1.5"/><text x="' + f1(q[0]) + '" y="' + f1(gy) + '" text-anchor="middle" font-size="' + fs + '" font-weight="650" fill="#1f262b" paint-order="stroke" stroke="#dfe6df" stroke-width="5" stroke-linejoin="round">' + L2.gutters + '</text></g>'; }
    }
    const desc = flat ? 'Low-slope commercial building with a ' + C.colorOf(p).name.toLowerCase() + ' TPO roof' : p.stories + '-story house, ' + C.SHAPES[p.shape].toLowerCase() + ' roof at ' + p.pitch + ' in 12, ' + C.colorOf(p).name + ' ' + C.MATERIALS[mat].name.toLowerCase();
    return '<svg class="house" viewBox="0 0 ' + VW + ' ' + VH + '" role="img" aria-label="' + desc + '" data-pitch="' + (flat ? '0.25' : p.pitch) + '" data-color="' + hex + '" data-material="' + mat + '" data-scale="' + f1(k) + '" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="' + id + 'sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d3dee2"/><stop offset="1" stop-color="#eef1ef"/></linearGradient></defs>' + out + '</svg>';
  }

  /* Gable-end section at the true roof angle, with the layers that come off and the pitch triangle. */
  function section(p) {
    const flat = C.isFlat(p), rise = flat ? .25 : +p.pitch, a = Math.atan(rise / 12), hex = C.colorOf(p).hex, n = +p.layers;
    const W = 250, H = 170, run = 176, x0 = 18, y0 = 142, c = Math.cos(a), s = Math.sin(a), len = Math.min(run / c, 118 / Math.max(s, .001));
    const strip = (off, th, fill, x) => { const q = (t, o) => [x0 + t * c - o * s, y0 - t * s - o * c]; return '<path d="' + poly([q(0, off), q(len, off), q(len, off + th), q(0, off + th)]) + '" fill="' + fill + '"' + (x || '') + '/>'; };
    let g = strip(-13, 9, '#c79a6a') + strip(-4, 4, '#e3cda8') + strip(0, 1.6, '#30383d'), off = 2.4;
    for (let i = 0; i < n; i++) { g += strip(off, 4, '#f6e4d6', ' stroke="#b05a2b" stroke-width="1.3" stroke-dasharray="5 3" class="old"'); off += 5.6; }
    g += strip(off, p.material === 'tpo' ? 3 : 5, hex, ' stroke="#1f262b" stroke-width=".8"');
    const tx = W - 86, ty = 148, r = 56, h2 = Math.max(1, r * rise / 12);
    g += '<path d="M' + tx + ' ' + ty + 'h' + r + 'v' + f1(-h2) + 'z" fill="#fff" stroke="#1f262b" stroke-width="1.5" stroke-linejoin="round" class="tri"/><text x="' + (tx + r / 2) + '" y="' + (ty + 18) + '" font-size="18" text-anchor="middle">12</text><text x="' + (tx + r + 5) + '" y="' + f1(ty - h2 / 2 + 6) + '" font-size="18">' + (flat ? '¼' : rise) + '</text>';
    return '<svg class="section" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Roof section at ' + (a * 180 / Math.PI).toFixed(1) + ' degrees, ' + n + ' old layers removed" data-angle="' + (a * 180 / Math.PI).toFixed(1) + '" fill="#1f262b">' + g + '</svg>';
  }
  window.CLRHouse = { scene, section };
})();
