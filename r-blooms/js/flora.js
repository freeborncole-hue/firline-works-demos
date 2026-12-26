/* Botanical illustration engine: draws every bloom, leaf and vessel as SVG paths. */
(function () {
  const RB = window.RB;
  let uid = 0;
  const f1 = n => Math.round(n * 10) / 10;
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (h, k, t) => { const a = rgb(h), b = rgb(k); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const lum = h => { const [r, g, b] = rgb(h); return (.3 * r + .59 * g + .11 * b) / 255; };
  /* shadows lean warm for pale flowers and wine for dark ones, so whites never go grey */
  const dark = (h, t) => mix(h, lum(h) > .8 ? '#a58a5c' : lum(h) > .5 ? '#8a3a3a' : '#1f0a16', t);
  const lite = (h, t) => mix(h, '#fffaf0', t);

  function Pen() {
    const p = 'f' + (++uid) + '-', defs = new Map();
    const grad = (key, stops, radial) => {
      const id = p + 'g' + key.replace(/[^\w]/g, '');
      if (!defs.has(id)) defs.set(id, (radial ? '<radialGradient id="' + id + '" ' + radial + '>' : '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">') + stops.map(s => '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] == null ? '' : ' stop-opacity="' + s[2] + '"') + '/>').join('') + (radial ? '</radialGradient>' : '</linearGradient>'));
      return 'url(#' + id + ')';
    };
    const petal = (L, W, notch, rot, fill, stroke, dy) => '<path transform="rotate(' + f1(rot) + ')' + (dy ? ' translate(0 ' + f1(dy) + ')' : '') + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width=".7" d="M0,0C' + f1(-W * .55) + ',' + f1(-L * .12) + ' ' + f1(-W) + ',' + f1(-L * .78) + ' ' + f1(-W * .4) + ',' + f1(-L * .97) + 'Q0,' + f1(-L * (1.05 - notch)) + ' ' + f1(W * .4) + ',' + f1(-L * .97) + 'C' + f1(W) + ',' + f1(-L * .78) + ' ' + f1(W * .55) + ',' + f1(-L * .12) + ' 0,0Z"/>';
    const point = (L, W, rot, fill, stroke) => '<path transform="rotate(' + f1(rot) + ')" fill="' + fill + '" stroke="' + stroke + '" stroke-width=".6" d="M0,0C' + f1(-W) + ',' + f1(-L * .3) + ' ' + f1(-W * .9) + ',' + f1(-L * .75) + ' 0,' + f1(-L) + 'C' + f1(W * .9) + ',' + f1(-L * .75) + ' ' + f1(W) + ',' + f1(-L * .3) + ' 0,0Z"/>';
    const ruffle = (L, W, rot, fill, stroke, r) => { const n = 5; let d = 'M0,0C' + f1(-W * .5) + ',' + f1(-L * .2) + ' ' + f1(-W * 1.1) + ',' + f1(-L * .6) + ' ' + f1(-W * .85) + ',' + f1(-L * .85); for (let i = 1; i <= n; i++) { const x = -W * .85 + 1.7 * W * i / n, y = -L * (.85 + .13 * Math.sin(Math.PI * i / n)); d += 'Q' + f1(x - W * .17) + ',' + f1(y - L * (.07 + r() * .1)) + ' ' + f1(x) + ',' + f1(i === n ? -L * .85 : y); } return '<path transform="rotate(' + f1(rot) + ')" fill="' + fill + '" stroke="' + stroke + '" stroke-width=".7" d="' + d + 'C' + f1(W * 1.1) + ',' + f1(-L * .6) + ' ' + f1(W * .5) + ',' + f1(-L * .2) + ' 0,0Z"/>'; };
    const curl = (r, a, fill, stroke) => { const k = .62; return '<path transform="rotate(' + f1(a) + ')" fill="' + fill + '" stroke="' + stroke + '" stroke-width=".8" d="M' + f1(-r) + ',0A' + f1(r) + ',' + f1(r) + ' 0 0 1 ' + f1(r) + ',0Q' + f1(r * .9) + ',' + f1(r * .5) + ' ' + f1(r * .55) + ',' + f1(r * .45) + 'A' + f1(r * k) + ',' + f1(r * k) + ' 0 0 0 ' + f1(-r * .6) + ',' + f1(r * .2) + 'Q' + f1(-r * .95) + ',' + f1(r * .4) + ' ' + f1(-r) + ',0Z"/>'; };

    const DRAW = {
      rose(h, r) {
        const o = grad('ro' + h, [[0, lite(h, .35)], [.55, h], [1, dark(h, .42)]]), i = grad('ri' + h, [[0, lite(h, .12)], [1, dark(h, .5)]]), st = dark(h, .4); let s = '';
        [[7, 50, 30], [6, 42, 27], [5, 33, 23]].forEach(([n, L, W], k) => { const off = r() * 90; for (let j = 0; j < n; j++) s += petal(L * (.94 + r() * .1), W, .05 + r() * .05, off + j * 360 / n + (r() - .5) * 14, o, st); });
        s += '<circle r="21" fill="' + dark(h, .3) + '"/>'; let a = r() * 360;
        for (let j = 0; j < 8; j++) { s += curl(21 - j * 2.3, a, i, st); a += 137; }
        return s + '<circle r="2.4" fill="' + dark(h, .55) + '"/>';
      },
      peony(h, r) {
        const o = grad('po' + h, [[0, lite(h, .5)], [.5, h], [1, dark(h, .38)]]), i = grad('pi' + h, [[0, lite(h, .28)], [1, dark(h, .42)]]), st = dark(h, .3); let s = '';
        [[8, 52, 25], [8, 44, 22]].forEach(([n, L, W]) => { const off = r() * 90; for (let j = 0; j < n; j++) s += ruffle(L * (.92 + r() * .14), W, off + j * 360 / n + (r() - .5) * 16, o, st, r); });
        [[8, 35, 15], [8, 27, 12], [7, 19, 10], [5, 12, 7]].forEach(([n, L, W]) => { const off = r() * 90; for (let j = 0; j < n; j++) s += ruffle(L * (.85 + r() * .3), W, off + j * 360 / n + (r() - .5) * 26, i, st, r); });
        for (let j = 0; j < 7; j++) { const a = r() * 6.28, q = r() * 6; s += '<circle cx="' + f1(Math.cos(a) * q) + '" cy="' + f1(Math.sin(a) * q) + '" r="1.5" fill="#dfae4e"/>'; }
        return s;
      },
      dahlia(h, r) {
        const o = grad('do' + h, [[0, lite(h, .42)], [.45, h], [1, dark(h, .5)]]), i = grad('di' + h, [[0, lite(h, .15)], [1, dark(h, .55)]]), st = dark(h, .45); let s = '';
        [[17, 51, 7.6], [17, 45, 7.2], [15, 37, 6.6], [13, 29, 5.8], [11, 21, 5], [8, 13, 3.8]].forEach(([n, L, W], k) => { for (let j = 0; j < n; j++) s += point(L * (.97 + r() * .06), W, (j + k * .5) * 360 / n + (r() - .5) * 4, k < 3 ? o : i, st); });
        return s + '<circle r="4.5" fill="' + dark(h, .5) + '"/><circle r="2.2" fill="' + dark(h, .2) + '"/>';
      },
      ranunculus(h, r) {
        const o = grad('ra' + h, [[0, lite(h, .4)], [.6, h], [1, dark(h, .32)]]), st = dark(h, .42); let s = '';
        for (let j = 0; j < 6; j++) s += petal(48, 28, .03, j * 60 + r() * 14, o, st);
        let x = 0, y = 0; for (let j = 0; j < 11; j++) { const q = 39 - j * 3.3, a = j * 2.4; x = Math.cos(a) * 1.7; y = Math.sin(a) * 1.7; s += '<ellipse cx="' + f1(x) + '" cy="' + f1(y) + '" rx="' + f1(q) + '" ry="' + f1(q * (.93 + r() * .08)) + '" transform="rotate(' + f1(j * 47) + ')" fill="' + (j > 8 ? mix(h, '#8c9a4c', .45) : mix(h, dark(h, .5), j * .035)) + '" stroke="' + st + '" stroke-width=".75" stroke-opacity=".75"/>'; }
        return s + '<circle r="3" fill="#5f6c36"/>';
      },
      anemone(h, r, eye) {
        const o = grad('an' + h, [[0, lite(h, .35)], [.6, h], [1, dark(h, .4)]]), st = dark(h, .38); let s = '';
        [[6, 49, 25], [6, 44, 23]].forEach(([n, L, W], k) => { for (let j = 0; j < n; j++) s += petal(L * (.95 + r() * .08), W, .03, j * 60 + k * 30 + (r() - .5) * 8, o, st); });
        const dk = eye || (lum(h) < .3 ? '#14090f' : '#27222f'); for (let j = 0; j < 26; j++) { const a = j * 13.85 * Math.PI / 180, q = 14 + (j % 3) * 1.8; s += '<path d="M0,0L' + f1(Math.cos(a) * q) + ',' + f1(Math.sin(a) * q) + '" stroke="' + dk + '" stroke-width=".6"/><circle cx="' + f1(Math.cos(a) * q) + '" cy="' + f1(Math.sin(a) * q) + '" r="1.5" fill="' + dk + '"/>'; }
        return s + '<circle r="8" fill="' + dk + '"/><circle cx="-2" cy="-2.4" r="3" fill="#fff" opacity=".18"/>';
      },
      cosmos(h, r) {
        const o = grad('co' + h, [[0, lite(h, .3)], [.6, h], [1, dark(h, .3)]]), st = dark(h, .32); let s = '';
        for (let j = 0; j < 8; j++) s += petal(49 * (.94 + r() * .1), 19, .12, j * 45 + (r() - .5) * 8, o, st);
        for (let j = 0; j < 18; j++) { const q = Math.sqrt(j / 18) * 8, a = j * 2.4; s += '<circle cx="' + f1(Math.cos(a) * q) + '" cy="' + f1(Math.sin(a) * q) + '" r="2" fill="' + (j % 2 ? '#d99b2b' : '#efc155') + '"/>'; }
        return s;
      },
      scabiosa(h, r) {
        const o = grad('sc' + h, [[0, lite(h, .4)], [.6, h], [1, dark(h, .4)]]), st = dark(h, .35); let s = '';
        [[11, 49, 13], [10, 38, 11]].forEach(([n, L, W]) => { const off = r() * 40; for (let j = 0; j < n; j++) s += ruffle(L * (.9 + r() * .16), W, off + j * 360 / n, o, st, r); });
        for (let j = 0; j < 46; j++) { const q = Math.sqrt(j / 46) * 23, a = j * 2.4; s += '<circle cx="' + f1(Math.cos(a) * q) + '" cy="' + f1(Math.sin(a) * q) + '" r="2.7" fill="' + (j % 3 ? lite(h, .22) : dark(h, .3)) + '" stroke="' + st + '" stroke-width=".4"/>'; }
        return s;
      },
      /* fillers and greens grow upward from 0,0 to roughly 0,-120 */
      waxflower(h, r) { let s = twig(120, '#7f8d5c', 1.6); for (let j = 0; j < 15; j++) { const y = -38 - r() * 82, x = (r() - .5) * 58 * (1 - Math.abs(y + 78) / 110); s += '<path d="M' + f1(x) + ',' + f1(y) + 'Q' + f1(x * .3) + ',' + f1(y + 16) + ' 0,' + f1(y + 34) + '" stroke="#8b9966" stroke-width=".9" fill="none"/><g transform="translate(' + f1(x) + ' ' + f1(y) + ')">'; for (let k = 0; k < 5; k++) s += '<circle cx="' + f1(Math.cos(k * 1.257) * 4.4) + '" cy="' + f1(Math.sin(k * 1.257) * 4.4) + '" r="3.5" fill="' + (k % 2 ? h : lite(h, .4)) + '" stroke="' + dark(h, .3) + '" stroke-width=".4"/>'; s += '<circle r="2.3" fill="' + dark(h, .45) + '"/></g>'; } return s; },
      astilbe(h, r) { let s = twig(122, '#7f8d5c', 1.6); for (let j = 0; j < 130; j++) { const t = r(), y = -34 - t * 90, w = 21 * (1 - t) + 2.5, x = (r() + r() - 1) * w; s += '<circle cx="' + f1(x) + '" cy="' + f1(y + Math.abs(x) * .4) + '" r="' + f1(1.5 + r() * 1.5) + '" fill="' + [h, lite(h, .4), dark(h, .22)][j % 3] + '"/>'; } return s; },
      berry(h, r) { let s = twig(112, '#6b5a3c', 1.8); const g = grad('be' + h, [[0, lite(h, .6)], [.4, h], [1, dark(h, .5)]], 'cx=".35" cy=".3" r=".75"'); for (let j = 0; j < 13; j++) { const y = -44 - r() * 72, x = (r() - .5) * 46; s += '<path d="M' + f1(x) + ',' + f1(y) + 'Q' + f1(x * .3) + ',' + f1(y + 14) + ' 0,' + f1(y + 28) + '" stroke="#6b5a3c" stroke-width="1" fill="none"/><ellipse cx="' + f1(x) + '" cy="' + f1(y) + '" rx="5.4" ry="6.4" fill="' + g + '"/><circle cx="' + f1(x) + '" cy="' + f1(y - 6) + '" r="1" fill="' + dark(h, .6) + '"/>'; } return s; },
      euc(h, r) { const a = grad('eu' + h, [[0, lite(h, .38)], [1, dk2(h, .22)]]), b = grad('ev' + h, [[0, lite(h, .15)], [1, dk2(h, .38)]]); let s = '<path d="M0,0Q7,-62 -3,-122" stroke="' + mix(h, '#7a5a48', .5) + '" stroke-width="1.8" fill="none"/>'; for (let j = 0; j < 9; j++) { const t = .1 + j * .105, y = -t * 122, x = 7 * 2 * t * (1 - t) - 3 * t * t, q = 13.5 - j * .95; [-1, 1].forEach(d => { const an = d * (58 - j * 2.5 + (r() - .5) * 26); s += '<g transform="translate(' + f1(x) + ' ' + f1(y) + ') rotate(' + f1(an) + ')"><ellipse cy="' + f1(-q * 1.05) + '" rx="' + f1(q * .92) + '" ry="' + f1(q) + '" fill="' + (r() > .45 ? a : b) + '" stroke="' + dk2(h, .35) + '" stroke-width=".5"/><path d="M0,0V' + f1(-q * 1.8) + '" stroke="' + lite(h, .5) + '" stroke-width=".6" opacity=".7"/></g>'; }); } return s; },
      olive(h, r) { return sprig(h, r, 11, 27, 4.6, 40); },
      ruscus(h, r) { return sprig(h, r, 9, 27, 7.5, 48); },
      copper(h, r) { return sprig(h, r, 7, 31, 12, 52); },
      leaf(h) { return leafAt(h, 46, 14, 0); }
    };
    const dk2 = (h, t) => mix(h, '#17231a', t);
    const twig = (L, col, w) => '<path d="M0,0Q4,' + (-L / 2) + ' 0,' + (-L) + '" stroke="' + col + '" stroke-width="' + w + '" fill="none"/>';
    const leafAt = (h, L, W, rot, alt) => '<g transform="rotate(' + f1(rot) + ')"><path fill="' + (alt ? grad('lb' + h, [[0, lite(h, .12)], [1, dk2(h, .42)]]) : grad('la' + h, [[0, lite(h, .3)], [1, dk2(h, .25)]])) + '" stroke="' + dk2(h, .4) + '" stroke-width=".5" d="M0,0C' + f1(-W) + ',' + f1(-L * .3) + ' ' + f1(-W * .75) + ',' + f1(-L * .75) + ' 0,' + -L + 'C' + f1(W * .75) + ',' + f1(-L * .75) + ' ' + f1(W) + ',' + f1(-L * .3) + ' 0,0Z"/><path d="M0,-2V' + f1(-L * .88) + '" stroke="' + lite(h, .45) + '" stroke-width=".7" opacity=".65"/></g>';
    const sprig = (h, r, n, L, W, spread) => { let s = '<path d="M0,0Q-6,-60 4,-112" stroke="' + dk2(h, .4) + '" stroke-width="1.7" fill="none"/>'; for (let j = 0; j < n; j++) { const t = .1 + j * .82 / (n - 1), y = -t * 112, x = -12 * t * (1 - t) + 4 * t * t, k = 1 - t * .35; [-1, 1].forEach(d => { s += '<g transform="translate(' + f1(x) + ' ' + f1(y) + ')">' + leafAt(h, f1(L * k), W * k, d * (spread + (r() - .5) * 24), r() > .5) + '</g>'; }); } return s + '<g transform="translate(4 -110)">' + leafAt(h, L * .75, W * .7, 5) + '</g>'; };
    DRAW.lisianthus = DRAW.rose; DRAW.sprayrose = DRAW.rose;

    const pen = {
      grad,
      sym(type, hex, v) { const id = p + type + hex.slice(1) + v; if (!defs.has(id)) { defs.set(id, ''); const body = DRAW[type](hex, rng(v * 991 + type.length * 77 + 5)); defs.set(id, '<g id="' + id + '">' + body + '</g>'); } return id; },
      use(type, hex, v, x, y, s, rot, cls) { return '<use href="#' + pen.sym(type, hex, v) + '" transform="translate(' + f1(x) + ' ' + f1(y) + ') rotate(' + f1(rot || 0) + ') scale(' + (Math.round(s * 1000) / 1000) + ')"' + (cls ? ' class="' + cls + '"' : '') + '/>'; },
      shadow(x, y, rx, ry, o) { return '<ellipse cx="' + f1(x) + '" cy="' + f1(y) + '" rx="' + f1(rx) + '" ry="' + f1(ry) + '" fill="' + grad('shadow', [[0, '#1c1712', .55], [.6, '#1c1712', .28], [1, '#1c1712', 0]], 'cx=".5" cy=".5" r=".5"') + '" opacity="' + o + '"/>'; },
      wrap(w, h, body, label, cls) { return '<svg class="' + (cls || '') + '" viewBox="' + (cls === 'svg-bouquet' ? '-40 -22 520 620' : '0 0 ' + w + ' ' + h) + '"' + (cls === 'svg-scene' ? ' preserveAspectRatio="xMidYMid slice"' : '') + ' role="img" aria-label="' + RB.esc(label) + '" xmlns="http://www.w3.org/2000/svg"><defs>' + [...defs.values()].join('') + '</defs>' + body + '</svg>'; }
    };
    return pen;
  }

  /* One arrangement: greens fan out from the back, fillers break the edge, blooms stack to the middle. */
  function arrange(pen, o) {
    const { cx, cy, rx, ry, R, rec, style, step } = o, r = rng(o.seed || 7), full = .55 + step * .15, T = rec.types; let s = '';
    const st = { organic: { k: 1.35, g: 15, reach: 1.62, fill: 7 }, romantic: { k: 2.15, g: 13, reach: 1.16, fill: 4 }, minimal: { k: .62, g: 4, reach: 1.9, fill: 2 } }[style];
    const span = o.span || (o.round ? 178 : 118), gl = o.g || 1;
    const ng = Math.max(3, Math.round(st.g * gl * (.6 + step * .13)));
    const lean = style === 'organic' ? 1 : 0;
    for (let i = 0; i < ng; i++) {
      const t = ng === 1 ? .5 : i / (ng - 1); let a = -span + 2 * span * t + (r() - .5) * 18;
      if (style === 'minimal') a = [-62, 24, 78, -24, 50, -95][i % 6] + (r() - .5) * 8;
      const rad = a * Math.PI / 180, dx = Math.sin(rad), dy = -Math.cos(rad), side = lean ? (dx > 0 ? 1.12 : .86) + (r() - .5) * .3 : 1 + (r() - .5) * .1;
      const edge = Math.hypot(dx * rx, dy * ry), start = .3, len = edge * (st.reach * side - start);
      s += pen.use(T_green(i), rec.greenHex[i % 2], i % 3, cx + dx * rx * start, cy + dy * ry * start, len / 118, a + (dx > 0 ? 6 : -6), 'leafy');
    }
    function T_green(i) { return rec.greens[i % 2]; }
    const nf = Math.round(st.fill * (.5 + step * .17) * gl);
    for (let i = 0; i < nf; i++) { const a = -span * .85 + 1.7 * span * ((i + .5) / nf) + (r() - .5) * 22, rad = a * Math.PI / 180, dx = Math.sin(rad), dy = -Math.cos(rad), len = Math.hypot(dx * rx, dy * ry) * (style === 'romantic' ? .92 : 1.12 + r() * .25); s += pen.use(T.filler, rec.filler.hex, i % 2, cx + dx * rx * .3, cy + dy * ry * .3, len / 122, a, 'fill'); }
    const nl = style === 'minimal' ? 4 : Math.round(18 * gl);
    for (let i = 0; i < nl; i++) { const q = Math.sqrt(r()) * .85, a = r() * 6.283; s += pen.use('leaf', rec.greenHex[i % 2], 0, cx + Math.cos(a) * rx * q * .8, cy + Math.sin(a) * ry * q * .8, R / 24, (Math.atan2(Math.sin(a), Math.cos(a)) * 57.3 + 90) + (r() - .5) * 40); }
    const n = Math.max(style === 'minimal' ? 3 : 5, Math.round(rx * ry / (R * R) * st.k * full)), pts = []; let bag = [];
    const seq = style === 'romantic' ? 'ffsfsa' : style === 'minimal' ? 'ffsf' : 'fsafsfas', off = (o.seed || 1) * .7;
    for (let i = 0; i < n; i++) {
      const q = Math.sqrt((i + .35) / n), a = i * 2.39996 + off, spread = style === 'minimal' ? .62 : .84; let x = Math.cos(a) * rx * q * spread, y = Math.sin(a) * ry * q * spread;
      if (style === 'organic') { x += (r() - .5) * R * .6; y += (r() - .5) * R * .5 - x * .12; }
      if (style === 'minimal') { x -= rx * .12; y += ry * .12; }
      if (!o.round && y > ry * .5) y = ry * .5 - r() * 4;
      if (!bag.length) bag = [...seq].map(x => [r(), x]).sort((m, k) => m[0] - k[0]).map(x => x[1]); const role = i === n - 1 && !pts.some(p => p.role === 'f') ? 'f' : bag.pop(); pts.push({ x: cx + x, y: cy + y, q, role, i });
    }
    pts.sort((a, b) => b.q - a.q);
    pts.forEach(b => { const role = { f: 'focal', s: 'second', a: 'accent' }[b.role], sz = R * { f: 1, s: .76, a: .64 }[b.role] * (.93 + r() * .16), sq = 1 - b.q * .1; s += pen.shadow(b.x + sz * .08, b.y + sz * .2, sz * 1.16, sz * 1.12, .75) + pen.use(T[role], rec[role].hex, b.i % 3, b.x, b.y, sz * sq / 50, r() * 360, 'bloom'); });
    return s;
  }
  const label = (sel, rec) => RB.STYLES[sel.style].name + ', ' + RB.FULLNESS[sel.fullness].toLowerCase() + ' arrangement in ' + RB.PALETTES[sel.palette].name + ': ' + rec.stems.map(s => s.label).join(', ');
  const metal = (pen, h, k) => pen.grad(k + h, [[0, lite(h, .5)], [.5, h], [1, mix(h, '#2a211a', .35)]]);

  RB.drawBouquet = function (sel) {
    const pen = Pen(), rec = RB.recipe(sel), r = rng(31), W = 440, H = 600, min = sel.style === 'minimal'; let s = '';
    const g = rec.greenHex[1]; 
    s += pen.shadow(222, 566, 104, 13, .5);
    for (let i = 0; i < (min ? 9 : 17); i++) { const n = min ? 9 : 17, t = i / (n - 1) - .5; s += '<path d="M' + f1(220 + t * 150) + ',300Q' + f1(220 + t * 26) + ',400 ' + f1(220 - t * 22) + ',432Q' + f1(220 - t * 60) + ',500 ' + f1(220 - t * 118 + (r() - .5) * 8) + ',' + f1(548 + r() * 18) + '" stroke="' + mix(i % 2 ? g : '#7d8f58', '#22301f', r() * .4) + '" stroke-width="' + f1(4.2 + r() * 1.6) + '" fill="none" stroke-linecap="round"/>'; }
    const big = sel.occasion === 'home' ? .9 : 1;
    s += arrange(pen, { cx: 220, cy: 218, rx: (min ? 104 : 134) * big, ry: (min ? 96 : 122) * big, R: min ? 42 : 40, rec, style: sel.style, step: sel.fullness, seed: 11, round: true });
    const rb = rec.ribbon, fold = pen.grad('rib' + rb, [[0, lite(rb, .35)], [.5, rb], [1, dark(rb, .35)]]);
    s += '<g class="ribbon"><path d="M214,440C190,480 176,520 186,574L200,566L208,578C200,530 208,486 226,446Z" fill="' + fold + '"/><path d="M228,440C246,478 268,508 262,562L250,556L240,566C246,520 232,484 218,446Z" fill="' + mix(rb, dark(rb, .5), .35) + '"/>';
    s += '<path d="M196,396Q220,406 244,396L240,446Q220,455 200,446Z" fill="' + rb + '"/>';
    for (let i = 0; i < 5; i++) s += '<path d="M' + (197 + i * .8) + ',' + (404 + i * 9) + 'Q220,' + (415 + i * 9) + ' ' + (243 - i * .8) + ',' + (401 + i * 9) + '" stroke="' + dark(rb, .4) + '" stroke-width=".9" fill="none" opacity=".6"/>';
    s += min ? '' : '<path d="M220,428C186,404 164,414 168,430C172,446 198,440 220,430C246,442 272,444 274,428C274,412 250,406 220,428Z" fill="' + fold + '" stroke="' + dark(rb, .4) + '" stroke-width=".7"/>';
    s += '<ellipse cx="220" cy="430" rx="8" ry="9" fill="' + lite(rb, .15) + '" stroke="' + dark(rb, .4) + '" stroke-width=".7"/></g>';
    return pen.wrap(W, H, s, RB.OCCASIONS[sel.occasion].hand + '. ' + label(sel, rec), 'svg-bouquet');
  };

  function vessel(pen, kind, x, y, h, k) {
    const m = metal(pen, h, 'v'), st = mix(h, '#2a211a', .4);
    if (kind === 'compote') return pen.shadow(x, y + 1, 58 * k, 9 * k, .7) + '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><path d="M-23,0Q-22,-5 -8,-9Q-4,-13 -6,-21L6,-21Q4,-13 8,-9Q22,-5 23,0Z" fill="' + m + '" stroke="' + st + '" stroke-width=".6"/><path d="M-50,-58Q-46,-22 -10,-20L10,-20Q46,-22 50,-58Z" fill="' + m + '" stroke="' + st + '" stroke-width=".6"/><path d="M-41,-52Q-37,-31 -20,-26" stroke="#fff" stroke-width="3" fill="none" opacity=".35" stroke-linecap="round"/></g>';
    if (kind === 'bowl') return pen.shadow(x, y + 1, 58 * k, 8 * k, .7) + '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><path d="M-46,-44H46V-4Q46,0 40,0H-40Q-46,0 -46,-4Z" fill="' + m + '" stroke="' + st + '" stroke-width=".6"/><path d="M-38,-38V-8" stroke="#fff" stroke-width="3" opacity=".35" stroke-linecap="round"/></g>';
    if (kind === 'tall') return pen.shadow(x, y + 1, 40, 7, .7) + '<g transform="translate(' + x + ' ' + y + ')"><path d="M-27,0Q-25,-6 -5,-8H5Q25,-6 27,0Z" fill="' + m + '" stroke="' + st + '" stroke-width=".6"/><path d="M-3.4,-7L-2.4,-168H2.4L3.4,-7Z" fill="' + m + '" stroke="' + st + '" stroke-width=".5"/><path d="M-30,-184Q-26,-168 -6,-166H6Q26,-168 30,-184Z" fill="' + m + '" stroke="' + st + '" stroke-width=".6"/></g>';
    return '';
  }
  function candle(pen, x, y, h) { return pen.shadow(x, y + 1, 15, 3.5, .6) + '<path d="M' + (x - 10) + ',' + y + 'q10,-6 20,0z" fill="#b1905b"/><rect x="' + (x - 2) + '" y="' + (y - 14) + '" width="4" height="12" fill="#b1905b"/><rect x="' + (x - 3.4) + '" y="' + (y - 14 - h) + '" width="6.8" height="' + h + '" rx="1.2" fill="#fbf3e2" stroke="#d9c9a6" stroke-width=".5"/><circle cx="' + x + '" cy="' + (y - 24 - h) + '" r="24" fill="' + pen.grad('glow', [[0, '#ffdf9a', .75], [1, '#ffdf9a', 0]], 'cx=".5" cy=".5" r=".5"') + '"/><path d="M' + x + ',' + (y - 32 - h) + 'q5,9 0,16q-5,-7 0,-16z" fill="#f7b84b"/>'; }
  function room(pen, rec, W, H, floor) {
    const w = rec.wall; let s = '<rect width="' + W + '" height="' + H + '" fill="' + pen.grad('wall' + w, [[0, lite(w, .28)], [1, w]]) + '"/>';
    const ln = mix(w, '#3b3a30', .2), hi = lite(w, .55);
    /* tall arched windows, after the shop's Italianate storefront */
    [[110, 1], [360, 1], [610, 1]].forEach(([x]) => { s += '<g transform="translate(' + x + ' 0)"><path d="M-66,' + floor + 'V120A66,72 0 0 1 66,120V' + floor + 'Z" fill="' + hi + '" stroke="' + ln + '" stroke-width="1.5"/><path d="M-55,' + floor + 'V122A55,62 0 0 1 55,122V' + floor + 'Z" fill="' + pen.grad('sky' + w, [[0, '#fffdf6'], [1, lite(w, .62)]]) + '" stroke="' + ln + '" stroke-width="1"/><path d="M0,60V' + floor + 'M-55,122H55M-55,210H55" stroke="' + ln + '" stroke-width="1.6" fill="none"/></g>'; });
    return s;
  }
  RB.drawTable = function (sel) {
    const pen = Pen(), rec = RB.recipe(sel), W = 720, H = 600, c = sel.counts, min = sel.style === 'minimal'; let s = room(pen, rec, W, H, 420);
    const L = rec.linen, ln = mix(L, '#6d5f4c', .28);
    s += '<path d="M46,404H674L720,474V600H0V474Z" fill="' + pen.grad('lin' + L, [[0, L], [1, mix(L, '#8d7c66', .28)]]) + '"/><path d="M0,474H720" stroke="' + ln + '" stroke-width="1.2"/>';
    for (let i = 0; i < 13; i++) { const x = 18 + i * 57; s += '<path d="M' + x + ',478Q' + (x + (i % 2 ? 7 : -7)) + ',540 ' + (x + (i % 2 ? 2 : -3)) + ',600" stroke="' + ln + '" stroke-width="' + (i % 3 ? 5 : 9) + '" opacity=".16" fill="none"/>'; }
    s += '<path class="runner" d="M300,404H420L446,474V600H274V474Z" fill="' + rec.runner + '" opacity=".72"/><path d="M274,474H446" stroke="' + mix(rec.runner, '#2d2a22', .3) + '" stroke-width="1" opacity=".5"/>';
    /* place settings */
    [[110, 446], [610, 446]].forEach(([x, y]) => { s += pen.shadow(x, y + 5, 68, 14, .5) + '<ellipse cx="' + x + '" cy="' + y + '" rx="60" ry="14.5" fill="#fffdf8" stroke="' + mix(rec.vessel, '#6d5f4c', .3) + '" stroke-width="1.4"/><ellipse cx="' + x + '" cy="' + (y - 2) + '" rx="42" ry="9" fill="#fdf9f0" stroke="' + ln + '" stroke-width=".8"/><path d="M' + (x - 14) + ',' + (y - 9) + 'L' + (x + 13) + ',' + (y - 9) + 'L' + (x + 19) + ',' + (y + 13) + 'Q' + (x + 21) + ',' + (y + 40) + ' ' + (x + 16) + ',' + (y + 58) + 'L' + (x - 16) + ',' + (y + 58) + 'Q' + (x - 21) + ',' + (y + 40) + ' ' + (x - 19) + ',' + (y + 13) + 'Z" fill="' + rec.ribbon + '"/><path d="M' + (x - 4) + ',' + (y - 8) + 'L' + (x - 6) + ',' + (y + 56) + 'M' + (x + 6) + ',' + (y - 8) + 'L' + (x + 9) + ',' + (y + 56) + '" stroke="' + dark(rec.ribbon, .4) + '" stroke-width=".8" opacity=".5"/>'; s += pen.use(rec.greens[0], rec.greenHex[0], 1, x - 8, y + 8, .34, 60); });
    [[196, 418], [524, 418]].forEach(([x, y]) => { s += '<g stroke="' + mix(rec.wall, '#4b4a40', .35) + '" stroke-width="1.1" fill="#fff" fill-opacity=".34"><path d="M' + (x - 13) + ',' + (y - 66) + 'Q' + (x - 17) + ',' + (y - 34) + ' ' + x + ',' + (y - 30) + 'Q' + (x + 17) + ',' + (y - 34) + ' ' + (x + 13) + ',' + (y - 66) + 'Z"/><path d="M' + x + ',' + (y - 30) + 'V' + (y - 2) + '"/><ellipse cx="' + x + '" cy="' + y + '" rx="11" ry="2.6"/></g>'; });
    const seedy = 5, lowX = c.tall > 0 && c.low > 0 ? 488 : 360, tallX = c.low > 0 ? 214 : 360;
    s += candle(pen, c.tall > 0 && c.low > 0 ? 330 : 258, 430, 74) + candle(pen, c.tall > 0 && c.low > 0 ? 356 : 466, 440, 50);
    if (c.tall > 0) s += '<g data-piece="tall">' + vessel(pen, 'tall', tallX, 430, mix(rec.vessel, '#a58252', .65), 1) + arrange(pen, { cx: tallX, cy: 192, rx: min ? 78 : 106, ry: min ? 66 : 82, R: 29, rec, style: sel.style, step: sel.fullness, seed: 23, span: 132, round: sel.style !== 'minimal' }) + '</g>';
    if (c.low > 0) s += '<g data-piece="low">' + vessel(pen, min ? 'bowl' : 'compote', lowX, 446, rec.vessel, 1.05) + arrange(pen, { cx: lowX, cy: min ? 362 : 352, rx: min ? 68 : 100, ry: min ? 54 : 62, R: 29, rec, style: sel.style, step: sel.fullness, seed: seedy }) + '</g>';
    if (c.bud > 0) { const n = Math.min(5, Math.ceil(c.bud / 5)), xs = [360, 296, 424, 238, 482]; s += '<g data-piece="bud">'; for (let i = n - 1; i >= 0; i--) { const x = xs[i], y = 484 + (i % 2) * 8, gl = pen.grad('bv' + rec.ribbon, [[0, lite(rec.ribbon, .55), .85], [1, rec.ribbon, .8]]); const role = ['focal', 'second', 'accent', 'second', 'focal'][i];
      s += pen.shadow(x, y + 1, 17, 4.5, .7) + pen.use(rec.greens[i % 2], rec.greenHex[i % 2], i % 3, x + 1, y - 26, .4, i % 2 ? 24 : -26) + '<path d="M' + x + ',' + (y - 22) + 'Q' + (x + 3) + ',' + (y - 44) + ' ' + (x + (i % 2 ? 4 : -4)) + ',' + (y - 60) + 'M' + x + ',' + (y - 22) + 'L' + (x + (i % 2 ? -13 : 13)) + ',' + (y - 46) + '" stroke="#6d7f4c" stroke-width="1.6" fill="none"/>' + pen.use(rec.types[role], rec[role].hex, i % 3, x + (i % 2 ? 4 : -4), y - 62, .34, i * 50, 'bloom') + (sel.fullness > 1 ? pen.use(rec.types.accent, rec.accent.hex, 1, x + (i % 2 ? -14 : 14), y - 47, .23, i * 80, 'bloom') : '') + '<path d="M' + (x - 4.5) + ',' + (y - 30) + 'H' + (x + 4.5) + 'L' + (x + 4) + ',' + (y - 21) + 'Q' + (x + 14) + ',' + (y - 13) + ' ' + (x + 10) + ',' + y + 'H' + (x - 10) + 'Q' + (x - 14) + ',' + (y - 13) + ' ' + (x - 4) + ',' + (y - 21) + 'Z" fill="' + gl + '" stroke="' + dark(rec.ribbon, .35) + '" stroke-width=".6"/>'; } s += '</g>'; }
    return pen.wrap(W, H, s, 'Reception table. ' + label(sel, rec), 'svg-scene');
  };
  RB.drawArch = function (sel) {
    const pen = Pen(), rec = RB.recipe(sel), W = 720, H = 600, c = sel.counts, w = rec.wall, min = sel.style === 'minimal'; let s = '';
    s += '<rect width="720" height="600" fill="' + pen.grad('sk' + w, [[0, '#f7f4ea'], [1, lite(w, .35)]]) + '"/><path d="M0,372Q90,318 190,350T390,336T590,346T720,322V470H0Z" fill="' + mix(w, '#6f8573', .45) + '" opacity=".55"/><path d="M0,410Q130,372 280,396T560,386T720,398V480H0Z" fill="' + mix(w, '#58705c', .55) + '" opacity=".6"/><path d="M0,452H720V600H0Z" fill="' + pen.grad('lawn' + w, [[0, mix(w, '#7e9270', .55)], [1, mix(w, '#55694c', .6)]]) + '"/><path d="M306,470H414L520,600H200Z" fill="' + rec.linen + '" opacity=".85"/>';
    const fr = '#a58252', P = t => { /* t 0..1 along the arch from left foot over the top to right foot */ const legs = 210, arc = Math.PI * 128, tot = legs * 2 + arc; let d = t * tot; if (d < legs) return [232, 478 - d, -90]; d -= legs; if (d < arc) { const a = Math.PI - d / 128; return [360 + 128 * Math.cos(a), 268 - 128 * Math.sin(a), 90 - a * 57.3]; } d -= arc; return [488, 268 + d, 90]; };
    s += pen.shadow(360, 482, 170, 12, .4) + '<g data-piece="arch">';
    if (c.arch > 0) {
      s += '<path d="M232,480V268A128,128 0 0 1 488,268V480M246,480V268A114,114 0 0 1 474,268V480" fill="none" stroke="' + fr + '" stroke-width="4"/>';
      const ranges = { organic: [[.02, .66], [.88, .98]], romantic: [[.03, .97]], minimal: [[.3, .46], [.84, .95]] }[sel.style], k = .6 + sel.fullness * .13; const r = rng(3); let back = '', front = '';
      ranges.forEach(([a, b], ri) => { const n = Math.max(2, Math.round((b - a) * (min ? 13 : 19) * k)); for (let i = 0; i < n; i++) { const [x, y] = P(a + (b - a) * (i + .5) / n); const taper = sel.style === 'organic' ? .72 + .5 * Math.sin(Math.PI * (i + .5) / n) : 1, q = 35 * taper * (.86 + r() * .28); front += arrange(pen, { cx: x + (r() - .5) * 8, cy: y, rx: q, ry: q, R: 17.5, rec, style: sel.style, step: sel.fullness, seed: 40 + ri * 20 + i, round: true, g: .5 }); } });
      s += back + front;
    } else s += '<path d="M232,480V268A128,128 0 0 1 488,268V480" fill="none" stroke="' + fr + '" stroke-width="2" stroke-dasharray="5 7" opacity=".7"/>';
    s += '</g>';
    if (c.meadow > 0) { s += '<g data-piece="meadow">'; const n = 5 + Math.min(4, c.meadow) * 2; [0, 1].forEach(side => { for (let i = 0; i < n; i++) { const t = i / (n - 1), x = side ? 432 + t * 128 + 14 : 288 - t * 128 - 14, y = 492 + t * 92, q = 22 + t * 13; s += arrange(pen, { cx: x, cy: y - q * .5, rx: q * 1.25, ry: q * 1.15, R: 11 + t * 5, rec, style: sel.style === 'romantic' ? 'romantic' : 'organic', step: sel.fullness, seed: 80 + i + side * 30, g: .55 }); } }); s += '</g>'; }
    return pen.wrap(W, H, s, RB.OCCASIONS[sel.occasion].arch + (c.arch ? '' : ' (not added)') + '. ' + label(sel, rec), 'svg-scene');
  };
  RB.drawStem = function (st) { const pen = Pen(), up = ['filler', 'green'].includes(st.role); return pen.wrap(110, 110, up ? pen.use(st.type, st.hex, 1, 50, 104, .78, 8) : pen.use(st.type, st.hex, 1, 55, 55, .98, 20), st.label, 'svg-stem'); };
})();
