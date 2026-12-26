/* To-scale boat drawing. 1 ft = 30 units, transom at x = 0, keel at y = 0. */
(function () {
  const NM = window.NM, S = 30, GROUND = 2.25;
  const n = (v) => Math.round(v * S * 10) / 10;
  const P = (s) => s.replace(/-?\d*\.?\d+(e-?\d+)?/g, (v) => n(+v));
  const path = (d, c) => '<path d="' + P(d) + '"' + (c ? ' class="' + c + '"' : '') + '/>';
  const rect = (x, y, w, h, r, c) => '<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) + '" rx="' + n(r || 0) + '"' + (c ? ' class="' + c + '"' : '') + '/>';
  const circ = (x, y, r, c) => '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r) + '"' + (c ? ' class="' + c + '"' : '') + '/>';
  const line = (a, b, c, d, k) => path('M' + a + ',' + b + ' L' + c + ',' + d, k || 'ln');

  const impeller = (x, y, r) => {
    let s = circ(x, y, r);
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3, b = a + 0.55; s += path('M' + (x + Math.cos(a) * r * 0.28) + ',' + (y + Math.sin(a) * r * 0.28) + ' L' + (x + Math.cos(b) * r * 0.82) + ',' + (y + Math.sin(b) * r * 0.82), 'ln'); }
    return s + circ(x, y, r * 0.22, 'dk');
  };
  const prop = (x, y, r) => path('M' + x + ',' + y + ' C' + (x - 0.3) + ',' + (y - r * 0.5) + ' ' + (x - 0.2) + ',' + (y - r) + ' ' + x + ',' + (y - r) + ' C' + (x + 0.16) + ',' + (y - r * 0.9) + ' ' + (x + 0.1) + ',' + (y - r * 0.4) + ' ' + x + ',' + y + ' C' + (x - 0.3) + ',' + (y + r * 0.4) + ' ' + (x - 0.2) + ',' + (y + r) + ' ' + (x + 0.02) + ',' + (y + r) + ' C' + (x + 0.16) + ',' + (y + r * 0.9) + ' ' + (x + 0.1) + ',' + (y + r * 0.5) + ' ' + x + ',' + y + ' Z') + rect(x - 0.16, y - 0.12, 0.34, 0.24, 0.1);
  const gearcase = (dx) => path('M' + (dx - 1.42) + ',.06 L' + (dx - 0.72) + ',.06 L' + (dx - 0.66) + ',.52 C' + (dx - 0.18) + ',.52 ' + (dx - 0.18) + ',.92 ' + (dx - 0.62) + ',.94 L' + (dx - 0.98) + ',.96 L' + (dx - 1.28) + ',1.42 L' + (dx - 1.42) + ',.96 L' + (dx - 1.62) + ',.9 L' + (dx - 1.62) + ',.58 L' + (dx - 1.38) + ',.52 Z') + rect(dx - 1.95, 0, 1.5, 0.09, 0.04) + prop(dx - 1.76, 0.74, 0.5);

  const geom = (type, L) => {
    const k = 0.72 + ((L - 14) / 18) * 0.5;
    const base = { runabout: [3.7, 4.2], wake: [4.3, 4.6], aluminum: [3.2, 4.1], pontoon: [2.2, 2.2], cruiser: [4.4, 5.5] }[type];
    return { k, fb: base[0] * k, bh: base[1] * k };
  };

  /* c = configuration; o = { mode: 'stage' | 'fit' | 'mini' | 'icon' } */
  NM.boat = (c, o) => {
    const mode = (o && o.mode) || 'stage', L = c.length, t = c.type, g = geom(t, L), fb = g.fb, bh = g.bh, k = g.k, icon = mode === 'icon';
    const has = (s) => c.services.includes(s), faults = has('diag') ? NM.SYMPTOMS[c.symptom].parts : [];
    const sys = (id, body) => '<g class="sys' + (has(id) ? ' on' : '') + (faults.includes(id) ? ' fault' : '') + (o && o.just === id ? ' just' : '') + '" data-part="' + id + '">' + body + '</g>';
    const pon = t === 'pontoon', A = {}, floor = pon ? -2.05 * k - 0.35 : -0.38;
    const room = pon ? 2.2 : fb - 0.38 - 0.55, cutR = Math.max(6.4, Math.min(L * 0.52, 13)), cutTop = floor - room;
    let hull = '', deck = '', prof, top, helm;

    /* Hulls and decks */
    if (t === 'runabout' || t === 'wake' || t === 'cruiser') {
      const plumb = t === 'wake' ? 0.8 : t === 'cruiser' ? 0.66 : 0.6, c2 = t === 'wake' ? 0.95 : 0.93;
      const keel = 'L' + L * plumb + ',0 C' + L * (plumb + 0.17) + ',0 ' + L * c2 + ',' + -bh * 0.38 + ' ' + L + ',' + -bh;
      const sheer = 'C' + L * 0.82 + ',' + -bh * 1.02 + ' ' + L * 0.46 + ',' + -fb * 1.0 + ' 0,' + -fb;
      hull = path('M0,' + -fb + ' L.18,0 ' + keel + ' ' + sheer + ' Z', 'hull') +
        path('M.18,0 ' + 'L' + L * plumb + ',0 C' + L * (plumb + 0.15) + ',0 ' + L * (c2 - 0.03) + ',' + -bh * 0.3 + ' ' + L * 0.965 + ',' + -bh * 0.62 + ' C' + L * 0.86 + ',' + -fb * 0.34 + ' ' + L * 0.6 + ',' + -fb * 0.24 + ' .12,' + -fb * 0.24 + ' Z', 'bottom') +
        path('M.12,' + -fb * 0.24 + ' C' + L * 0.6 + ',' + -fb * 0.24 + ' ' + L * 0.86 + ',' + -fb * 0.34 + ' ' + L * 0.965 + ',' + -bh * 0.62, 'chine') +
        path('M-.05,' + -fb * 0.9 + ' C' + L * 0.46 + ',' + -fb * 0.9 + ' ' + L * 0.82 + ',' + -bh * 0.92 + ' ' + L * 0.985 + ',' + -bh * 0.9, 'teak') +
        path('M0,' + -fb + ' C' + L * 0.46 + ',' + -fb + ' ' + L * 0.82 + ',' + -bh * 1.02 + ' ' + L + ',' + -bh, 'cap');
      const h = 1.55 * k;
      if (t === 'runabout') {
        helm = [L * 0.5, -fb - 0.35];
        deck = path('M.15,' + -fb + ' L.3,' + (-fb - 0.38) + ' L' + L * 0.2 + ',' + (-fb - 0.42) + ' L' + L * 0.22 + ',' + -fb + ' Z', 'pad') +
          path('M' + L * 0.36 + ',' + -fb + ' L' + L * 0.35 + ',' + (-fb - 0.95 * k) + ' L' + L * 0.375 + ',' + (-fb - 1.0 * k) + ' L' + L * 0.41 + ',' + -fb + ' Z', 'pad') +
          path('M' + L * 0.47 + ',' + (-fb - 0.02) + ' L' + L * 0.5 + ',' + (-fb - h) + ' L' + L * 0.525 + ',' + (-fb - h) + ' L' + L * 0.64 + ',' + (-fb - 0.12 * k) + ' Z', 'glass') + line(L * 0.51, -fb - h, L * 0.57, -fb - 0.05, 'chrome') +
          path('M' + L * 0.7 + ',' + -bh * 0.96 + ' C' + L * 0.74 + ',' + (-bh - 0.65 * k) + ' ' + L * 0.9 + ',' + (-bh - 0.6 * k) + ' ' + L * 0.965 + ',' + -bh * 1.0, 'chrome');
        prof = [[-0.1, -fb - 0.5], [L * 0.2, -fb - 0.7], [L * 0.5, -fb - h - 0.12], [L * 0.8, -bh - 0.62 * k], [L + 0.12, -bh]];
      } else if (t === 'wake') {
        helm = [L * 0.47, -fb - 0.35]; const th = 3.5 * k;
        deck = path('M.15,' + -fb + ' L.25,' + (-fb - 0.4) + ' L' + L * 0.22 + ',' + (-fb - 0.45) + ' L' + L * 0.24 + ',' + -fb + ' Z', 'pad') +
          path('M' + L * 0.45 + ',' + -fb + ' L' + L * 0.48 + ',' + (-fb - h) + ' L' + L * 0.5 + ',' + (-fb - h) + ' L' + L * 0.62 + ',' + (-fb - 0.1 * k) + ' Z', 'glass') +
          path('M' + L * 0.53 + ',' + (-fb - 0.02) + ' C' + L * 0.5 + ',' + (-fb - th * 0.6) + ' ' + L * 0.44 + ',' + (-fb - th) + ' ' + L * 0.38 + ',' + (-fb - th) + ' L' + L * 0.25 + ',' + (-fb - th) + ' M' + L * 0.41 + ',' + -fb + ' C' + L * 0.4 + ',' + (-fb - th * 0.5) + ' ' + L * 0.38 + ',' + (-fb - th * 0.9) + ' ' + L * 0.33 + ',' + (-fb - th), 'tower') +
          path('M' + L * 0.23 + ',' + (-fb - th - 0.12) + ' L' + L * 0.45 + ',' + (-fb - th - 0.12) + ' L' + L * 0.42 + ',' + (-fb - th + 0.05) + ' L' + L * 0.25 + ',' + (-fb - th + 0.05) + ' Z', 'pad') + circ(L * 0.3, -fb - th + 0.42, 0.27 * k, 'dkfill') + rect(-1.7, -fb * 0.36, 1.75, 0.14, 0.05, 'teakfill');
        prof = [[-0.1, -fb - 0.5], [L * 0.22, -fb - th - 0.25], [L * 0.45, -fb - th - 0.25], [L * 0.63, -fb - 0.6 * k], [L + 0.12, -bh - 0.05]];
      } else {
        helm = [L * 0.37, -fb - 0.5]; const ch = 1.35 * k, rh = 3.05 * k;
        deck = path('M' + L * 0.4 + ',' + -fb + ' L' + L * 0.45 + ',' + (-fb - ch - 0.1) + ' L' + L * 0.6 + ',' + (-fb - ch - 0.25 * k) + ' C' + L * 0.72 + ',' + (-fb - ch - 0.1 * k) + ' ' + L * 0.78 + ',' + -bh * 1.03 + ' ' + L * 0.84 + ',' + -bh * 1.0 + ' L' + L * 0.6 + ',' + -fb + ' Z', 'cabin') +
          path('M' + L * 0.485 + ',' + (-fb - 0.62 * k) + ' L' + L * 0.5 + ',' + (-fb - ch) + ' L' + L * 0.595 + ',' + (-fb - ch - 0.02) + ' C' + L * 0.65 + ',' + (-fb - ch) + ' ' + L * 0.69 + ',' + (-fb - 0.98 * k) + ' ' + L * 0.71 + ',' + (-fb - 0.8 * k) + ' Z', 'glassdk') +
          path('M' + L * 0.4 + ',' + (-fb - 0.02) + ' L' + L * 0.36 + ',' + (-fb - rh) + ' M' + L * 0.18 + ',' + -fb + ' L' + L * 0.24 + ',' + (-fb - rh), 'tower') +
          path('M' + L * 0.4 + ',' + (-fb - ch * 0.8) + ' L' + L * 0.36 + ',' + (-fb - rh) + ' L' + L * 0.405 + ',' + (-fb - rh) + ' L' + L * 0.47 + ',' + (-fb - ch - 0.1) + ' Z', 'glass') +
          path('M' + L * 0.17 + ',' + (-fb - rh) + ' L' + L * 0.19 + ',' + (-fb - rh - 0.24) + ' L' + L * 0.41 + ',' + (-fb - rh - 0.24) + ' L' + L * 0.43 + ',' + (-fb - rh) + ' Z', 'cabin') + rect(L * 0.235, -fb - rh - 0.6, 0.95 * k, 0.36, 0.15, 'cabin') +
          path('M' + L * 0.7 + ',' + -bh * 0.98 + ' L' + L * 0.71 + ',' + (-bh - 0.8 * k) + ' L' + L * 0.97 + ',' + (-bh - 0.7 * k) + ' L' + L * 0.985 + ',' + -bh + ' M' + L * 0.8 + ',' + -bh + ' L' + L * 0.8 + ',' + (-bh - 0.76 * k) + ' M' + L * 0.89 + ',' + -bh + ' L' + L * 0.89 + ',' + (-bh - 0.73 * k), 'chrome') +
          rect(L * 0.6, -fb * 0.8, L * 0.07, 0.42 * k, 0.2, 'port') + rect(L * 0.71, -fb * 0.84, L * 0.06, 0.4 * k, 0.2, 'port') + rect(-1.5, -fb * 0.3, 1.6, 0.16, 0.05, 'teakfill');
        prof = [[-0.1, -fb - 0.3], [L * 0.17, -fb - rh - 0.4], [L * 0.235, -fb - rh - 0.75], [L * 0.42, -fb - rh - 0.35], [L * 0.7, -bh - 0.9 * k], [L * 0.97, -bh - 0.8 * k], [L + 0.12, -bh]];
      }
    } else if (t === 'aluminum') {
      helm = [L * 0.45, -fb - 0.3]; const h = 1.75 * k;
      hull = path('M0,' + -fb + ' L.05,0 L' + L * 0.7 + ',0 C' + L * 0.8 + ',-.05 ' + L * 0.88 + ',' + -bh * 0.35 + ' ' + L + ',' + -bh + ' L' + L * 0.6 + ',' + -fb * 1.05 + ' Z', 'alum') +
        path('M0,' + -fb + ' L.02,' + -fb * 0.6 + ' L' + L * 0.66 + ',' + -fb * 0.62 + ' L' + L * 0.95 + ',' + -bh * 0.76 + ' L' + L + ',' + -bh + ' L' + L * 0.6 + ',' + -fb * 1.05 + ' Z', 'paint') +
        path('M.05,' + -fb * 0.2 + ' L' + L * 0.7 + ',' + -fb * 0.2 + ' L' + L * 0.9 + ',' + -bh * 0.52, 'weld') + path('M0,' + -fb + ' L' + L * 0.6 + ',' + -fb * 1.05 + ' L' + L + ',' + -bh, 'cap');
      for (let i = 0.56; i < 0.72; i += 0.055) hull += line(L * i, -fb * 0.2, L * i, -fb * 0.58, 'weld');
      deck = path('M' + L * 0.43 + ',' + (-fb - 0.05) + ' L' + L * 0.45 + ',' + (-fb - h) + ' L' + L * 0.475 + ',' + (-fb - h) + ' L' + L * 0.56 + ',' + (-fb - 0.15) + ' Z', 'glass') + line(L * 0.46, -fb - h, L * 0.49, -fb - 0.1, 'chrome') +
        path('M' + L * 0.31 + ',' + -fb + ' L' + L * 0.3 + ',' + (-fb - 0.95 * k) + ' L' + L * 0.325 + ',' + (-fb - 0.98 * k) + ' L' + L * 0.36 + ',' + -fb + ' Z', 'pad') +
        path('M' + L * 0.66 + ',' + -fb * 1.09 + ' L' + L * 0.68 + ',' + (-bh - 0.45 * k) + ' L' + L * 0.93 + ',' + (-bh - 0.6 * k) + ' L' + L * 0.97 + ',' + -bh * 0.99 + ' M' + L * 0.81 + ',' + -bh * 0.93 + ' L' + L * 0.81 + ',' + (-bh - 0.53 * k), 'chrome') +
        path('M' + L * 0.16 + ',' + -fb + ' L' + L * 0.1 + ',' + (-fb - 2.5) + ' M' + L * 0.2 + ',' + -fb + ' L' + L * 0.15 + ',' + (-fb - 2.7), 'rod');
      prof = [[-0.1, -fb - 0.3], [L * 0.2, -fb - 0.8], [L * 0.46, -fb - h - 0.12], [L * 0.7, -bh - 0.55 * k], [L * 0.93, -bh - 0.65 * k], [L + 0.12, -bh]];
    } else {
      const r = 2.05 * k, dk = -r - 0.05, ft = dk - 0.27 - 2.35, bt = dk - 6.3; helm = [L * 0.55, dk - 2.9];
      hull = path('M.1,' + -r * 0.92 + ' C-.05,' + -r * 0.7 + ' -.05,' + -r * 0.2 + ' .15,0 L' + L * 0.86 + ',0 C' + L * 0.94 + ',0 ' + L * 0.985 + ',' + -r * 0.45 + ' ' + L + ',' + -r * 0.82 + ' L' + L * 0.97 + ',' + -r + ' L.1,' + -r + ' Z', 'alum') +
        path('M.4,' + -r * 0.52 + ' L' + L * 0.95 + ',' + -r * 0.52, 'weld') + [0.25, 0.5, 0.75].map((f) => line(L * f, 0, L * f, -r, 'weld')).join('') +
        rect(-0.05, dk - 0.22, L * 0.985, 0.25, 0.05, 'dkfill') + rect(L * 0.05, ft, L * 0.9, 2.35, 0.12, 'paint') + path('M' + L * 0.05 + ',' + (ft + 0.55) + ' L' + L * 0.95 + ',' + (ft + 0.55), 'teak') + [0.62, 0.8].map((f) => line(L * f, ft, L * f, ft + 2.35, 'weld')).join('');
      deck = path('M' + L * 0.05 + ',' + ft + ' L' + L * 0.95 + ',' + ft, 'cap') + path('M' + L * 0.54 + ',' + ft + ' L' + L * 0.56 + ',' + (ft - 1.0) + ' L' + L * 0.59 + ',' + (ft - 1.0) + ' L' + L * 0.61 + ',' + ft + ' Z', 'glass') +
        path('M' + L * 0.32 + ',' + ft + ' L' + L * 0.2 + ',' + bt + ' M' + L * 0.32 + ',' + ft + ' L' + L * 0.46 + ',' + bt, 'tower') + path('M' + L * 0.17 + ',' + (bt + 0.1) + ' C' + L * 0.2 + ',' + (bt - 0.35) + ' ' + L * 0.46 + ',' + (bt - 0.35) + ' ' + L * 0.49 + ',' + (bt + 0.1) + ' Z', 'pad');
      prof = [[-0.1, ft - 0.3], [L * 0.16, bt - 0.2], [L * 0.33, bt - 0.45], [L * 0.5, bt - 0.2], [L * 0.75, ft - 0.4], [L + 0.05, ft - 0.1]];
    }
    top = -Math.min.apply(null, prof.map((p) => p[1]).concat(t === 'aluminum' ? -fb - 2.7 : 0));

    /* Cutaway compartment and the systems inside it */
    const cx0 = pon ? L * 0.06 : 0.4, d = c.drive;
    let cut = rect(cx0, cutTop, cutR - cx0, room, 0.12, 'cut'), inside = '', drive = '', engEnd = cx0 + 0.15;
    if (d === 'outboard') {
      const s = 0.72 + 0.43 * Math.min(1, c.hp / 300), m = -Math.min(pon ? 9 : fb * 0.72, 1.85) - 0.05, X = (v) => v * s;
      drive = sys('winter', path('M' + X(-0.42) + ',' + m + ' L' + X(-1.55) + ',' + m + ' L-1.38,.02 L-.62,.02 Z') + path('M' + X(-0.95) + ',' + (m + 0.15) + ' L-.98,-.1', 'ln')) +
        rect(-0.42, m + 0.1, 0.56, 1.05, 0.08, 'dkfill') +
        sys('lower', gearcase(0) + impeller(-1.0, -0.33, 0.27)) +
        sys('engine', path('M' + X(-0.12) + ',' + m + ' L' + X(-1.95) + ',' + (m + 0.05) + ' C' + X(-2.4) + ',' + (m - X(0.4)) + ' ' + X(-2.35) + ',' + (m - X(1.5)) + ' ' + X(-1.75) + ',' + (m - X(1.95)) + ' L' + X(-0.75) + ',' + (m - X(2.1)) + ' C' + X(-0.15) + ',' + (m - X(2.0)) + ' ' + X(0.05) + ',' + (m - X(1)) + ' ' + X(-0.12) + ',' + m + ' Z') + path('M' + X(-2.18) + ',' + (m - X(0.45)) + ' L' + X(-0.08) + ',' + (m - X(0.5)), 'ln') + (icon ? '' : '<text x="' + n(X(-1.12)) + '" y="' + n(m - X(0.95)) + '" text-anchor="middle" font-size="' + (15 * s).toFixed(1) + '">' + c.hp + '</text>'));
      A.engine = [X(-1.1), m - X(1.75)]; A.lower = [-1.0, -0.33];
    } else {
      const s = Math.min(1.12, room / 2.3), ex = d === 'jet' ? 2.7 : d === 'inboard' ? 0.75 : 0.6, x0 = Math.max(cx0 + 0.15, ex), y = floor - 0.32 * s, X = (v) => x0 + v * s, Y = (v) => y + v * s;
      inside += sys('engine', path('M' + X(0.2) + ',' + Y(0) + ' L' + X(2.25) + ',' + Y(0) + ' L' + X(2.4) + ',' + Y(-0.35) + ' L' + X(2.4) + ',' + Y(-1.0) + ' L' + X(0.08) + ',' + Y(-1.0) + ' L' + X(0.08) + ',' + Y(-0.35) + ' Z') + path('M' + X(0.4) + ',' + Y(0) + ' L' + X(2.05) + ',' + Y(0) + ' L' + X(1.85) + ',' + Y(0.3) + ' L' + X(0.6) + ',' + Y(0.3) + ' Z') + rect(X(0.25), Y(-1.42), 2.0 * s, 0.42 * s, 0.08) + rect(X(0.75), Y(-1.88), 0.95 * s, 0.42 * s, 0.14) + [0.5, 0.97, 1.44, 1.91].map((v) => circ(X(v), Y(-1.2), 0.08 * s, 'dk')).join('') + rect(X(1.7), Y(-0.42), 0.36 * s, 0.42 * s, 0.05, 'dk') + circ(X(2.45), Y(-0.55), 0.3 * s)) +
        sys('winter', path('M' + X(0.3) + ',' + Y(-0.62) + ' L' + X(2.0) + ',' + Y(-0.62) + ' L' + X(2.0) + ',' + Y(-0.86) + ' L' + X(0.3) + ',' + Y(-0.86) + ' Z') + path('M' + X(0.3) + ',' + Y(-0.74) + ' C' + X(0.0) + ',' + Y(-0.74) + ' ' + X(-0.05) + ',' + Y(-1.1) + ' ' + X(0.02) + ',' + Y(-1.55) + ' L' + X(0.2) + ',' + Y(-1.55), 'hose'));
      engEnd = X(2.8); A.engine = [X(1.22), Y(-1.7)];
      if (d === 'sterndrive') {
        const by = pon ? floor + 0.4 : 0;
        drive = sys('lower', path('M.1,' + (-1.62 + by) + ' L-1.0,-1.5 L-1.4,-1.12 L-1.36,.02 L-.5,.02 L-.4,-.5 L.1,-.72 Z') + line(-0.12, -1.5, -0.12, -0.7) + line(-0.26, -1.48, -0.26, -0.64) + gearcase(0) + impeller(-0.88, -0.5, 0.28));
        A.lower = [-0.88, -0.5];
      } else if (d === 'inboard') {
        const gx = X(3.0); engEnd = gx + 0.55;
        inside += sys('lower', path('M' + X(2.5) + ',' + Y(-0.9) + ' L' + (gx + 0.35) + ',' + Y(-0.8) + ' L' + (gx + 0.4) + ',' + Y(0.15) + ' L' + X(2.6) + ',' + Y(0.12) + ' Z') + impeller(gx - 0.02, Y(-0.4), 0.26 * s));
        drive = sys('lower', path('M' + (gx + 0.1) + ',-.12 L' + (gx + 0.1) + ',0 L1.6,.62 L1.58,.5 Z') + path('M2.35,0 L2.55,0 L2.25,.42 L2.1,.46 Z') + prop(1.42, 0.56, 0.45) + path('M.25,0 L.95,0 L.85,.95 L.35,.95 Z'));
        A.lower = [1.42, 0.56];
      } else {
        inside += sys('lower', path('M.42,-.42 L2.0,-.42 L2.75,' + Y(-0.25) + ' L2.75,' + Y(0.02) + ' L2.6,-.3 L3.1,-.04 L.42,-.04 Z') + impeller(1.35, -0.48, 0.34));
        drive = sys('lower', path('M.42,-.86 L-.15,-.78 L-.7,-.7 L-.7,-.24 L-.15,-.16 L.42,-.1 Z') + path('M-.62,-.86 C-1.05,-.8 -1.1,-.2 -.72,-.08 L-.62,-.24 Z') + path('M2.0,.02 L3.1,.02 M2.2,-.04 L2.2,.07 M2.45,-.04 L2.45,.07 M2.7,-.04 L2.7,.07 M2.95,-.04 L2.95,.07', 'ln'));
        A.lower = [1.35, -0.48];
      }
    }
    const bats = NM.batteries(L), bx = Math.min(engEnd + 0.3, cutR - 1), bw = 0.72; let batt = '';
    for (let i = 0; i < bats; i++) { const x = bx + i * 0.86; batt += rect(x, floor - 0.6, bw, 0.6, 0.05) + rect(x + 0.1, floor - 0.72, 0.13, 0.12, 0) + rect(x + 0.48, floor - 0.72, 0.13, 0.12, 0) + line(x + 0.1, floor - 0.32, x + 0.62, floor - 0.32); }
    const wy = cutTop + 0.22;
    batt += path('M' + (bx + 0.16) + ',' + (floor - 0.72) + ' L' + (bx + 0.16) + ',' + wy + ' L' + (cutR - 0.15) + ',' + wy, 'wire') + (d === 'outboard' ? path('M' + (bx + 0.16) + ',' + wy + ' L' + (cx0 + 0.1) + ',' + wy, 'wire') : '');
    A.electrical = [bx + (bats > 1 ? 0.79 : 0.36), floor - 0.42];
    const tx = bx + bats * 0.86 + 0.25, tw = Math.min(3.4, cutR - tx - 0.2), showTank = tw > 0.5;
    const th = Math.min(0.85, room * 0.5);
    if (showTank) inside += sys('winter', rect(tx, floor - th, tw, th, 0.1) + line(tx + tw * 0.33, floor - th, tx + tw * 0.33, floor) + line(tx + tw * 0.66, floor - th, tx + tw * 0.66, floor) + circ(tx + tw * 0.5, floor - th - 0.06, 0.12));
    A.winter = showTank ? [tx + tw / 2, floor - th * 0.55] : [engEnd - 1.6, floor - 0.9];
    inside += sys('electrical', batt);
    const sy = cutTop + 0.42;
    const steer = sys('steering', path('M' + helm[0] + ',' + (helm[1] + 0.25) + ' L' + helm[0] + ',' + (pon ? sy : -fb * 0.86) + ' L' + (cutR - 0.05) + ',' + sy + ' L' + (cx0 + 0.05) + ',' + sy + (d === 'outboard' ? ' L-.3,' + sy : ''), 'wire') + path('M' + (helm[0] - 0.34) + ',' + (helm[1] - 0.42) + ' L' + (helm[0] + 0.14) + ',' + (helm[1] + 0.38), 'wheelbar'));

    /* Trailer */
    const ax = NM.axles(L), wc = L * 0.36, wx = ax > 1 ? [wc - 1.18, wc + 1.18] : [wc], wr = 0.93, ty = 0.78, te = L + 2.5;
    A.trailer = [wx[wx.length - 1], GROUND - wr];
    const frame = icon ? '' : path('M-.1,' + ty + ' L' + L * 0.74 + ',' + ty + ' L' + (te - 0.5) + ',1.12 L' + te + ',1.12 L' + te + ',1.34 L' + (te - 0.6) + ',1.34 L' + L * 0.74 + ',' + (ty + 0.26) + ' L-.1,' + (ty + 0.26) + ' Z', 'frame') + rect(0.35, 0.02, L * 0.6 - 0.35, 0.2, 0.05, 'bunk') + [0.1, 0.32, 0.55].map((f) => rect(L * f + 0.3, 0.2, 0.16, 0.6, 0, 'frame')).join('') +
      path('M' + (L + 0.55) + ',1.0 L' + (L + 0.95) + ',' + -bh * 0.5 + ' L' + (L + 1.12) + ',' + -bh * 0.5 + ' L' + (L + 0.95) + ',1.05 Z', 'frame') + circ(L + 0.98, -bh * 0.45, 0.2, 'frame') + path('M' + (L + 0.9) + ',' + -bh * 0.45 + ' L' + L * 0.968 + ',' + -bh * (pon ? 0.4 : 0.66), 'strap') +
      rect(te - 1.1, 1.0, 0.16, GROUND - 1.12, 0, 'frame') + circ(te - 1.02, GROUND - 0.14, 0.15, 'dkfill');
    let wheels = '';
    wx.forEach((x) => { wheels += circ(x, GROUND - wr, wr, 'tire') + circ(x, GROUND - wr, wr * 0.6, 'rim'); });
    const hubs = icon ? '' : wheels + path('M' + (wx[0] - 1.12) + ',' + (GROUND - wr) + ' C' + (wx[0] - 1.05) + ',' + (GROUND - 2.12) + ' ' + (wx[0] - 0.5) + ',' + (GROUND - 2.1) + ' ' + wx[0] + ',' + (GROUND - 2.1) + ' L' + wx[ax - 1] + ',' + (GROUND - 2.1) + ' C' + (wx[ax - 1] + 0.5) + ',' + (GROUND - 2.1) + ' ' + (wx[ax - 1] + 1.05) + ',' + (GROUND - 2.12) + ' ' + (wx[ax - 1] + 1.12) + ',' + (GROUND - wr), 'fender') +
      sys('trailer', wx.map((x) => circ(x, GROUND - wr, 0.32) + circ(x, GROUND - wr, 0.11, 'dk')).join('') + rect(-0.32, ty - 0.05, 0.24, 0.36, 0.04, 'lamp'));

    /* Shrink-wrap */
    let wrap = '';
    const ob = d === 'outboard', ax0 = ob ? -2.6 : -0.12, hem = pon ? -2.05 * k - 0.1 : -fb * 0.62, hemB = pon ? hem : -bh * 0.7;
    const wp = (ob ? [[-2.6, -1.9], [-2.3, -Math.max(4.1, fb + 0.6)]] : []).concat(prof);
    const peak = prof.reduce((a, b) => (b[1] < a[1] ? b : a));
    A.wrap = [L * 0.8, prof.length > 5 ? (-bh - 0.45 * k) : -bh - 0.3 * k];
    if (pon) A.wrap = [L * 0.8, cutTop - 0.15];
    if (has('wrap')) {
      wrap = sys('wrap', path('M' + ax0 + ',' + (ob ? -1.7 : hem) + ' L' + wp.map((p) => p.join(',')).join(' L') + ' L' + L * (pon ? 0.985 : 0.985) + ',' + hemB + ' Q' + L * 0.6 + ',' + hem * 1.02 + ' .05,' + hem + ' Z', 'film') + path(prof.slice(1, -1).map((p) => 'M' + p.join(',') + ' L' + (p[0] * 0.96 + L * 0.02) + ',' + (hem - 0.12)).join(' '), 'fold') + path('M' + (ob ? -2.5 : 0) + ',' + (hem - 0.28) + ' Q' + L * 0.6 + ',' + (hem * 1.02 - 0.28) + ' ' + L * 0.985 + ',' + (hemB - 0.3), 'fold') + circ(peak[0] + 0.7, peak[1] * 0.86, 0.18, 'vent') + circ(L * 0.78, pon ? cutTop + 0.6 : -bh * 0.92, 0.18, 'vent') + [0.16, 0.6].map((f) => path('M' + L * f + ',' + hem + ' L' + L * f + ',' + ty, 'strapw')).join(''));
    }

    const body = frame + drive + hull + (icon ? '' : cut + inside) + deck + (icon ? '' : steer) + hubs + wrap;
    const label = c.length + ' ft ' + NM.TYPES[t].name + ', ' + NM.DRIVES[d].name + (c.services.length ? '. Highlighted: ' + c.services.map((s) => NM.SERVICES[s].part).join(', ') : '');
    const attrs = ' data-length="' + L + '" data-type="' + t + '" data-drive="' + d + '" data-axles="' + ax + '"';
    if (icon) return '<svg class="boat icon" viewBox="' + [n(-2.8), n(-top - 0.2), n(L + 3.2), n(top + 1.8)].join(' ') + '" aria-hidden="true">' + body + '</svg>';

    const shop = (x0, x1, y0) => { let s = '<rect class="wall" x="' + n(x0) + '" y="' + n(y0) + '" width="' + n(x1 - x0) + '" height="' + n(GROUND - y0) + '"/>'; for (let i = 0; i < 3; i++) { const x = -4.1 + i * 13.9; s += rect(x, -8.4, 12.4, 8.4 + GROUND, 0.05, 'door'); for (let y = -6.35; y < 2; y += 2.1) s += line(x, y, x + 12.4, y, 'seam'); for (let j = 0; j < 4; j++) s += rect(x + 0.55 + j * 2.95, -7.95, 2.45, 1.1, 0.08, 'pane'); } return s; };
    const ruler = (ry, max, step) => { let s = path('M0,' + ry + ' L' + max + ',' + ry, 'rule'); for (let i = 0; i <= max; i++) s += path('M' + i + ',' + ry + ' L' + i + ',' + (ry + (i % step ? 0.18 : 0.36)), 'rule'); return s; };
    if (mode === 'mini') { const y0 = -top - 0.5; return '<svg class="boat mini" role="img" aria-label="' + NM.esc(label) + '"' + attrs + ' viewBox="' + [n(-3), n(y0), n(L + 6), n(GROUND + 0.5 - y0)].join(' ') + '">' + '<rect class="floor" x="' + n(-3) + '" y="' + n(GROUND) + '" width="' + n(L + 6) + '" height="' + n(0.5) + '"/>' + body + '</svg>'; }

    const keys = ['engine', 'lower', 'winter', 'electrical', 'wrap', 'trailer'];
    let calls = '';
    if (mode === 'fit') {
      const x0 = -3.2, w = L + 6.2, y0 = Math.min(-top - 0.9, -w * 0.3), h = GROUND + 0.6 + (27 * w) / 390 - y0, r = (w / 390) * 12.5, u = w / 390;
      keys.forEach((id, i) => { const p = A[id]; calls += '<g class="dot' + (has(id) ? ' on' : '') + '" data-call="' + id + '"><circle cx="' + n(p[0]) + '" cy="' + n(p[1]) + '" r="' + n(r) + '"/><text x="' + n(p[0]) + '" y="' + n(p[1] + 5 * u) + '" font-size="' + n(14 * u) + '" text-anchor="middle">' + (i + 1) + '</text></g>'; });
      let nums = ''; const st = 5; for (let i = 0; i <= L; i += st) nums += '<text class="num" x="' + n(i) + '" y="' + n(GROUND + 0.6 + 21 * u) + '" font-size="' + n(12 * u) + '" text-anchor="middle">' + i + (i ? '' : ' ft') + '</text>';
      return '<svg class="boat fit" role="img" aria-label="' + NM.esc(label) + '"' + attrs + ' viewBox="' + [n(x0), n(y0), n(w), n(h)].join(' ') + '">' + shop(x0, x0 + w, y0) + '<rect class="floor" x="' + n(x0) + '" y="' + n(GROUND) + '" width="' + n(w) + '" height="' + n(3) + '"/>' + body + ruler(GROUND + 0.55, L, 5) + nums + calls + '</svg>';
    }

    /* Stage: fixed scale, labels that toggle services, ruler lined up with the length slider */
    const ly = n(-top - 1.15) < -300 ? n(-top - 0.95) : n(-top - 1.3), by = n(GROUND + 0.75);
    const put = (ids, y, up) => {
      const items = ids.map((id) => ({ id, a: A[id], w: NM.SERVICES[id].call.length * 7.3 + 46 })).sort((a, b) => a.a[0] - b.a[0]);
      items.forEach((it) => { it.x = n(it.a[0]) - it.w / 2; });
      for (let pass = 0; pass < 30; pass++) for (let i = 1; i < items.length; i++) { const over = items[i - 1].x + items[i - 1].w + 12 - items[i].x; if (over > 0) { items[i - 1].x -= over / 2; items[i].x += over / 2; } }
      if (items[0].x < -146) { items[0].x = -146; for (let i = 1; i < items.length; i++) items[i].x = Math.max(items[i].x, items[i - 1].x + items[i - 1].w + 12); }
      return items.map((it) => {
        const on = has(it.id), cx = Math.max(it.x + 12, Math.min(it.x + it.w - 12, n(it.a[0]))), ax1 = n(it.a[0]), ay = n(it.a[1]), y1 = up ? y + 32 : y, elbow = up ? y + 46 : y - 8;
        const lead = '<path class="lead" d="M' + cx + ',' + y1 + ' L' + cx + ',' + elbow + ' L' + ax1 + ',' + (up ? Math.max(elbow, elbow + Math.abs(ax1 - cx) * 0.35) : elbow) + ' L' + ax1 + ',' + ay + '"/>';
        return '<g class="call' + (on ? ' on' : '') + (faults.includes(it.id) ? ' fault' : '') + '" data-call="' + it.id + '" role="button" tabindex="0" aria-pressed="' + on + '" aria-label="' + NM.esc(NM.SERVICES[it.id].name) + '">' + lead + '<circle class="pin" cx="' + ax1 + '" cy="' + ay + '" r="5"/><rect class="tag" x="' + it.x + '" y="' + y + '" width="' + it.w + '" height="32" rx="3"/><path class="mark" d="' + (on ? 'M' + (it.x + 12) + ',' + (y + 16) + ' l4,5 l8,-10' : 'M' + (it.x + 12) + ',' + (y + 16) + ' h12 m-6,-6 v12') + '"/><text x="' + (it.x + 33) + '" y="' + (y + 21) + '">' + NM.esc(NM.SERVICES[it.id].call) + '</text></g>';
      }).join('');
    };
    calls = put(['engine', 'winter', 'electrical', 'wrap'], ly - 16, true) + put(['lower', 'trailer'], by, false);
    const ry = GROUND + 2.62; let nums = '';
    for (let i = 0; i <= 32; i += 2) nums += '<text class="num" x="' + n(i) + '" y="' + n(ry + 0.86) + '" text-anchor="middle">' + i + '</text>';
    return '<svg class="boat stage" role="group" aria-label="' + NM.esc(label) + '"' + attrs + ' data-px-ft="30" viewBox="-156 ' + (t === 'runabout' || t === 'aluminum' ? '-265 1280 446' : '-345 1280 526') + '">' + shop(-20, 60, -20) + '<rect class="floor" x="-600" y="' + n(GROUND) + '" width="2400" height="400"/><g class="art">' + body + '</g>' +
      '<path class="drop" d="M' + n(L) + ',' + n(pon ? -1 : -bh) + ' V' + n(ry) + ' M0,' + n(0.2) + ' V' + n(ry) + '"/>' + ruler(ry, 32, 2) + '<path class="span" d="M0,' + n(ry) + ' H' + n(L) + '"/>' + nums + calls + '</svg>';
  };
})();
