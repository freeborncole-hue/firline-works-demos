/* SVG drawing: the unrolled fence line, and the tilted yard plan. */
(function () {
  'use strict';
  const T = window.TFC, f1 = (n) => Math.round(n * 10) / 10;
  const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  const TONES = {
    natural: ['#C58652', '#BD7C49', '#CC9060', '#B57342', '#C78A58'],
    cedar: ['#A8602F', '#9F582A', '#B06836', '#985326', '#AA6432'],
    walnut: ['#6E4A33', '#66432E', '#76513A', '#5F3E2A', '#70492F'],
    drift: ['#A39A8B', '#9A9182', '#ADA495', '#91897B', '#A69C8C'],
  };
  const GAP = { natural: '#6E4122', cedar: '#54290F', walnut: '#321E12', drift: '#5F594E' };
  T.tone = (cfg) => (cfg.stain && T.STYLES[cfg.style].wood ? cfg.stainTone : 'natural');

  function Pen() {
    const m = new Map();
    return {
      rect(c, x, y, w, h) { m.set(c, (m.get(c) || '') + 'M' + f1(x) + ' ' + f1(y) + 'h' + f1(w) + 'v' + f1(h) + 'h' + f1(-w) + 'z'); },
      poly(c, p) { m.set(c, (m.get(c) || '') + 'M' + p.map((q) => f1(q[0]) + ' ' + f1(q[1])).join('L') + 'z'); },
      out() { let s = ''; m.forEach((d, c) => { s += '<path fill="' + c + '" d="' + d + '"/>'; }); return s; },
    };
  }

  /* one panel, or one gate leaf. xa,xb px; ya,yb px of the bottom edge at each end; h px; k px per ft */
  function infill(P, cfg, xa, xb, ya, yb, h, k, seed, arch) {
    const w = xb - xa, tn = T.tone(cfg), C = TONES[tn], dark = GAP[tn];
    const at = (x) => ya + ((yb - ya) * (x - xa)) / (w || 1);
    const rise = (x) => (arch ? arch(x) : 0);
    if (cfg.style === 'cedar') {
      const y = Math.min(ya, yb), kick = 0.42 * k, cap = 0.14 * k;
      P.b.rect(dark, xa, y - h, w, h);
      const n = Math.max(1, Math.round(w / (0.458 * k))), bw = w / n;
      for (let i = 0; i < n; i++) {
        const c = C[Math.floor(rnd(seed * 31 + i) * 5)], x = xa + i * bw;
        P.b.rect(c, x + 0.35, y - h + cap, bw - 0.7, h - kick - cap);
        if (k > 10) {
          const g = rnd(seed * 17 + i * 3);
          P.c.rect(C[3], x + bw * (0.25 + g * 0.3), y - h + cap + h * g * 0.3, 0.6, h * (0.25 + g * 0.35));
          if (g > 0.8) P.c.rect(dark, x + bw * 0.55, y - h * (0.25 + (g - 0.8) * 2.5), 1.6, 2.2);
        }
      }
      P.b.rect(tn === 'natural' ? '#93805C' : C[3], xa, y - kick, w, kick - 1);
      P.d.rect('rgba(30,18,8,.28)', xa, y - h + cap, w, 0.13 * k);
      P.d.rect(C[2], xa - 0.05 * k, y - h, w + 0.1 * k, cap);
    } else if (cfg.style === 'horizontal') {
      const y = Math.min(ya, yb), n = Math.max(4, Math.floor(h / (0.5 * k))), bh = h / n;
      P.b.rect('rgba(48,30,16,.62)', xa, y - h, w, h);
      for (let i = 0; i < n; i++) {
        P.b.rect(C[Math.floor(rnd(seed * 13 + i) * 5)], xa, y - h + i * bh, w, bh - Math.max(0.9, 0.05 * k));
        if (k > 10) { const g = rnd(seed * 7 + i); P.c.rect(C[3], xa + w * g * 0.5, y - h + i * bh + bh * (0.3 + g * 0.3), w * (0.2 + g * 0.3), 0.6); }
      }
    } else if (cfg.style === 'chain') {
      P.b.poly('url(#mesh)', [[xa, ya - h], [xb, yb - h], [xb, yb], [xa, ya]]);
      const r = Math.max(1.4, 0.13 * k);
      P.c.poly('#1D2422', [[xa, ya - h], [xb, yb - h], [xb, yb - h + r], [xa, ya - h + r]]);
      P.c.poly('#1D2422', [[xa, ya - 2], [xb, yb - 2], [xb, yb - 1], [xa, ya - 1]]);
    } else if (cfg.style === 'vinyl') {
      const y = Math.min(ya, yb), r = 0.45 * k;
      P.b.rect('#F1F3EF', xa, y - h, w, h);
      const n = Math.max(2, Math.round(w / (0.55 * k)));
      for (let i = 1; i < n; i++) P.c.rect('#CDD4CE', xa + (w * i) / n, y - h + r, 0.8, h - 2 * r);
      P.c.rect('#FCFDFB', xa, y - h, w, r); P.c.rect('#FCFDFB', xa, y - r, w, r);
      P.d.rect('#BAC4BD', xa, y - h + r, w, 1); P.d.rect('#BAC4BD', xa, y - r, w, 1); P.d.rect('#D3DAD4', xa, y - h, w, 0.8);
    } else if (cfg.style === 'iron') {
      const y = Math.min(ya, yb), n = Math.max(2, Math.round(w / (0.375 * k))), pw = Math.max(1.2, 0.07 * k), r = Math.max(1.4, 0.11 * k);
      for (let i = 1; i < n; i++) {
        const x = xa + (w * i) / n, up = rise(x), top = y - h - up;
        P.b.rect('#1D2422', x - pw / 2, top + 0.2 * k, pw, h + up - 0.2 * k - 0.15 * k);
        P.b.poly('#1D2422', [[x, top], [x + pw * 1.05, top + 0.24 * k], [x - pw * 1.05, top + 0.24 * k]]);
      }
      if (arch) {
        const N = 12, a = [], b = [];
        for (let i = 0; i <= N; i++) { const x = xa + (w * i) / N; a.push([x, y - h - rise(x) + 0.42 * k]); b.unshift([x, y - h - rise(x) + 0.42 * k + r]); }
        P.c.poly('#1D2422', a.concat(b));
      } else P.c.rect('#1D2422', xa, y - h + 0.42 * k, w, r);
      P.c.rect('#1D2422', xa, y - h + 0.95 * k, w, r);
      P.c.rect('#1D2422', xa, y - 0.5 * k, w, r);
    } else {
      const n = cfg.height >= 5 ? 4 : 3, R = 0.36 * k;
      for (let i = 0; i < n; i++) {
        const z = h * (0.2 + (0.7 * i) / (n - 1)), a = (rnd(seed * 9 + i) - 0.5) * 0.12 * k, b = (rnd(seed * 5 + i * 2) - 0.5) * 0.12 * k;
        const m = (xa + xb) / 2, ym = at(m);
        P.b.poly(C[Math.floor(rnd(seed * 3 + i) * 5)], [[xa, ya - z + a - R * 0.32], [m, ym - z - R / 2 + a], [xb, yb - z + b - R * 0.3], [xb, yb - z + b + R * 0.3], [m, ym - z + R / 2 + b], [xa, ya - z + a + R * 0.34]]);
        P.c.poly(C[3], [[xa, ya - z + a + R * 0.1], [m, ym - z + R * 0.22 + b], [xb, yb - z + b + R * 0.12], [xb, yb - z + b + R * 0.3], [m, ym - z + R / 2 + b], [xa, ya - z + a + R * 0.34]]);
      }
    }
  }

  function leaf(P, cfg, xa, xb, y, h, k, seed, hingeLeft, arch) {
    const st = cfg.style, C = TONES[T.tone(cfg)], w = xb - xa;
    infill(P, cfg, xa, xb, y, y, h, k, seed, arch);
    const brace = (c, t) => {
      const x1 = hingeLeft ? xa : xb, x2 = hingeLeft ? xb : xa, d = hingeLeft ? 1 : -1;
      const top = y - h + 0.6 * k, bot = y - 0.6 * k;
      P.d.poly(c, [[x1, bot], [x1 + t * d, bot], [x2, top + t * 0.6], [x2, top], [x2 - t * d, top], [x1, bot - t * 0.6]]);
    };
    if (st === 'cedar' || st === 'horizontal') {
      const t = 0.3 * k;
      brace(C[2], t * 1.2);
      P.d.rect(C[2], xa, y - h + 0.35 * k, w, t); P.d.rect(C[2], xa, y - 0.65 * k, w, t);
      if (st === 'horizontal') { P.d.rect(C[2], xa, y - h, t, h); P.d.rect(C[2], xb - t, y - h, t, h); }
    } else {
      const c = st === 'vinyl' ? '#DDE3DD' : st === 'rail' ? C[3] : '#1D2422', t = st === 'vinyl' ? 0.3 * k : st === 'rail' ? 0.25 * k : Math.max(1.8, 0.15 * k);
      const ua = arch ? arch(xa) : 0, ub = arch ? arch(xb) : 0;
      P.d.rect(c, xa, y - h - ua + (st === 'iron' ? 0.3 * k : 0), t, h + ua - (st === 'iron' ? 0.4 * k : 0));
      P.d.rect(c, xb - t, y - h - ub + (st === 'iron' ? 0.3 * k : 0), t, h + ub - (st === 'iron' ? 0.4 * k : 0));
      if (st === 'chain' || st === 'rail') brace(c, t);
    }
    const hx = hingeLeft ? xa - 0.12 * k : xb - 0.42 * k, metal = st === 'vinyl' || st === 'rail' ? '#2A3230' : '#0F1413';
    [0.5, h / k - 0.75].forEach((z) => P.e.rect(metal, hx, y - z * k - 0.1 * k, 0.54 * k, 0.14 * k));
    P.e.rect(metal, hingeLeft ? xb - 0.42 * k : xa + 0.12 * k, y - Math.min(3.4 * k, h * 0.62), 0.3 * k, 0.2 * k);
  }

  function post(P, cfg, x, yTop, yBot, k, kind) {
    const st = cfg.style, C = TONES[T.tone(cfg)], big = kind === 'gate' || kind === 'corner' || kind === 'end';
    if (st === 'cedar' || st === 'horizontal') {
      const w = (big ? 0.4 : 0.3) * k;
      P.p.rect(C[1], x - w / 2, yTop - 0.18 * k, w, yBot - yTop + 0.18 * k);
      P.p.rect('rgba(40,22,8,.22)', x + w * 0.2, yTop - 0.18 * k, w * 0.3, yBot - yTop + 0.18 * k);
      P.p.rect(C[2], x - w / 2 - 0.05 * k, yTop - 0.28 * k, w + 0.1 * k, 0.12 * k);
    } else if (st === 'vinyl') {
      const w = 0.46 * k;
      P.p.rect('#FFFFFF', x - w / 2, yTop - 0.1 * k, w, yBot - yTop + 0.1 * k);
      P.p.rect('#CBD3CC', x + w * 0.22, yTop - 0.1 * k, w * 0.28, yBot - yTop + 0.1 * k);
      P.p.poly('#E4E9E4', [[x - w * 0.66, yTop - 0.1 * k], [x, yTop - 0.36 * k], [x + w * 0.66, yTop - 0.1 * k]]);
    } else if (st === 'rail') {
      const w = 0.5 * k, t = yTop - 0.15 * k;
      P.p.poly(C[1], [[x - w / 2, yBot], [x - w / 2, t + 0.16 * k], [x - w * 0.2, t], [x + w * 0.35, t + 0.04 * k], [x + w / 2, t + 0.2 * k], [x + w / 2, yBot]]);
      P.p.rect('rgba(40,22,8,.2)', x + w * 0.15, t + 0.18 * k, w * 0.35, yBot - t - 0.18 * k);
    } else {
      const w = Math.max(2.4, (big ? 0.28 : 0.2) * k);
      P.p.rect('#141A18', x - w / 2, yTop - 0.05 * k, w, yBot - yTop + 0.05 * k);
      P.p.rect('#4B5653', x - w * 0.22, yTop, Math.max(0.6, w * 0.16), yBot - yTop);
      P.p.poly('#141A18', [[x - w * 0.7, yTop - 0.05 * k], [x - w * 0.35, yTop - 0.24 * k], [x + w * 0.35, yTop - 0.24 * k], [x + w * 0.7, yTop - 0.05 * k]]);
    }
  }

  function fir(x, base, h, seed) {
    let l = '', r = '', n = 7;
    for (let i = 0; i < n; i++) {
      const t0 = i / n, w = h * 0.2 * ((i + 1) / n) * (0.85 + rnd(seed + i) * 0.3), y = base - h + h * (t0 + 1.05 / n);
      l = 'L' + f1(x - w * 0.42) + ' ' + f1(y - h * 0.02) + 'L' + f1(x - w) + ' ' + f1(y + h * 0.015) + l;
      r += 'L' + f1(x + w) + ' ' + f1(y + h * 0.015) + 'L' + f1(x + w * 0.42) + ' ' + f1(y - h * 0.02);
    }
    return 'M' + f1(x) + ' ' + f1(base - h) + r + l + 'z';
  }

  T.grade = (cfg, s) => (cfg.slope ? 0.85 * Math.sin((2 * Math.PI * s) / 54 + 0.5) : 0);

  function build(cfg, calc, k, H, X, Y) {
    const P = { b: Pen(), c: Pen(), d: Pen(), e: Pen(), p: Pen(), u: Pen() };
    const st = T.STYLES[cfg.style], g = (s) => T.grade(cfg, s), tops = calc.posts.map(() => -99);
    const near = (s) => calc.posts.findIndex((p) => Math.abs(p.s - s) < 0.02);
    calc.els.forEach((e, i) => {
      const flat = st.stepped || e.t === 'gate', hi = Math.max(g(e.a), g(e.b));
      const ga = flat ? hi : g(e.a), gb = flat ? hi : g(e.b);
      const ia = near(e.a), ib = near(e.b);
      if (ia >= 0) tops[ia] = Math.max(tops[ia], ga + H); if (ib >= 0) tops[ib] = Math.max(tops[ib], gb + H);
      const lift = 0.12;
      if (e.t === 'sec') { infill(P, cfg, X(e.a), X(e.b), Y(ga + lift), Y(gb + lift), (H - lift) * k, k, i + 1); return; }
      const c = 0.22 * k, xa = X(e.a) + c, xb = X(e.b) - c, y = Y(hi + 0.2), h = (H - 0.2) * k, two = e.gate.width > 6;
      if (two) {
        const m = (xa + xb) / 2, ar = cfg.style === 'iron' ? (x) => 0.75 * k * Math.sin((Math.PI * (x - xa)) / (xb - xa)) : null;
        leaf(P, cfg, xa, m - 1, y, h, k, i + 1, true, ar); leaf(P, cfg, m + 1, xb, y, h, k, i + 2, false, ar);
      } else leaf(P, cfg, xa, xb, y, h, k, i + 1, true, null);
    });
    calc.posts.forEach((p, i) => {
      const ft = p.kind === 'gate' ? calc.footG : calc.footL, gy = g(p.s), x = X(p.s), w = (ft.dia * k) / 2;
      const top = Y(gy - 0.12), bot = Y(gy - ft.depth);
      P.u.poly(cfg.concrete ? '#C9CCC7' : '#A9977F', [[x - w, top], [x + w, top], [x + w * 0.92, bot], [x - w * 0.92, bot]]);
      post(P, cfg, x, Y(tops[i]), Y(gy - ft.depth + 0.25), k, p.kind);
    });
    return P;
  }

  /* The whole fence, laid out straight. o: {k, H, height, width, sel} */
  T.elevation = (cfg, calc, o) => {
    const k = o.k, H = o.H || cfg.height, band = o.band, pad = 3.2 * k;
    const need = calc.total * k + pad * 2, W = Math.max(need, o.width), x0 = (W - calc.total * k) / 2;
    const gY = o.height - band - 3.35 * k, X = (s) => x0 + s * k, Y = (ft) => gY - ft * k;
    let far = '', near = '';
    for (let i = 0, x = -20; x < W + 40; i++) {
      const h = k * (5 + rnd(i + 3) * 5.4); far += fir(x, gY + 4, h * 1.04, i * 3);
      if (rnd(i + 90) > 0.6) near += fir(x + 14, gY + 6, h * 0.78, i * 5 + 1);
      x += k * (1.2 + rnd(i + 50) * 2.6);
    }
    let gd = 'M0 ' + f1(Y(T.grade(cfg, -x0 / k)));
    if (cfg.slope) for (let s = -x0 / k; s <= (W - x0) / k + 1; s += 1.5) gd += 'L' + f1(X(s)) + ' ' + f1(Y(T.grade(cfg, s)));
    else gd += 'L' + W + ' ' + f1(gY);
    const last = cfg.slope ? 'L' + (W + 60) + ' ' + f1(Y(T.grade(cfg, (W - x0) / k + 1))) : '';
    const P = build(cfg, calc, k, H, X, Y), bY = o.height - band;
    let dims = '', s = 0;
    cfg.runs.forEach((r, i) => {
      const a = X(s), b = X(s + r.ft), on = r.id === o.sel, lbl = T.esc(r.name || 'Run ' + (i + 1));
      const room = b - a > (lbl.length + 7) * 7.4;
      dims += '<g class="dim' + (on ? ' on' : '') + '" data-run="' + r.id + '"><rect x="' + f1(a + 1) + '" y="' + bY + '" width="' + f1(b - a - 2) + '" height="' + band + '"/>' +
        '<text x="' + f1((a + b) / 2) + '" y="' + f1(bY + band / 2 + 5) + '" text-anchor="middle">' + (room ? lbl + ' ' : '') + '<tspan class="n">' + r.ft + ' ft</tspan></text></g>';
      s += r.ft;
    });
    let gt = '';
    calc.els.filter((e) => e.t === 'gate').forEach((e) => {
      gt += '<text class="gate-l" x="' + f1((X(e.a) + X(e.b)) / 2) + '" y="' + f1(Y(Math.min(T.grade(cfg, e.a), T.grade(cfg, e.b))) + 0.95 * k + 6) + '" text-anchor="middle">' + e.gate.width + ' ft gate</text>';
    });
    const hx = X(0) - 1.55 * k, g0 = T.grade(cfg, 0), hy1 = Y(g0 + cfg.height), hy2 = Y(g0);
    const hd = '<g class="hdim"><path d="M' + f1(hx) + ' ' + f1(hy1) + 'V' + f1(hy2) + 'M' + f1(hx - 5) + ' ' + f1(hy1) + 'h10M' + f1(hx - 5) + ' ' + f1(hy2) + 'h10"/><text x="' + f1(hx) + '" y="' + f1(hy1 - 7) + '" text-anchor="middle">' + cfg.height + ' ft</text></g>';
    return { w: W, x0, svg:
      '<svg class="elev" xmlns="http://www.w3.org/2000/svg" width="' + f1(W) + '" height="' + o.height + '" viewBox="0 0 ' + f1(W) + ' ' + o.height + '" role="img" aria-label="' + T.esc(cfg.height + ' ft ' + T.STYLES[cfg.style].name + ' fence, ' + calc.total + ' ft long, ' + cfg.gates.length + ' gates') + '" data-style="' + cfg.style + '" data-height="' + cfg.height + '" data-posts="' + calc.posts.length + '" data-gates="' + cfg.gates.length + '" data-tone="' + T.tone(cfg) + '">' +
      '<path fill="#C3D3CE" d="' + far + '"/><path fill="#A9BFB7" d="' + near + '"/>' +
      '<path fill="#7C6A5A" d="' + gd + last + 'V' + bY + 'H0z"/>' + P.u.out() + 
      '<g class="fence">' + P.b.out() + P.c.out() + P.d.out() + P.e.out() + P.p.out() + '</g>' +
      '<path fill="none" stroke="#6C8A52" stroke-width="' + f1(Math.max(3, 0.22 * k)) + '" d="' + gd + last + '"/>' + gt + hd +
      '<rect class="band" x="0" y="' + bY + '" width="' + f1(W) + '" height="' + band + '"/>' + dims + '</svg>' };
  };

  /* Small crop used on the style cards and the printed sheet */
  T.swatch = (style, w, h, o) => {
    o = o || {};
    const cfg = Object.assign(T.defaultConfig(), { style, height: o.height || 4, stain: !!o.stain, stainTone: o.tone || 'cedar', gates: [], runs: [{ id: 'x', name: '', ft: o.ft || 12, turn: 'R' }] });
    if (o.gate) cfg.gates = [{ id: 'g', type: 'custom', width: o.gate, run: 'x', pos: 0.5 }];
    const c = T.calc(cfg, T.DEFAULT_RATES), k = o.k || (h * 0.76) / cfg.height, X = (s) => w / 2 + (s - cfg.runs[0].ft / 2) * k, Y = (ft) => h * 0.92 - ft * k;
    const P = build(cfg, c, k, cfg.height, X, Y);
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><rect width="' + w + '" height="' + h + '" fill="#DDE7E4"/><g>' + P.b.out() + P.c.out() + P.d.out() + P.e.out() + P.p.out() + '</g><rect y="' + f1(h * 0.92) + '" width="' + w + '" height="' + f1(h * 0.08 + 1) + '" fill="#6C8A52"/></svg>';
  };

  /* ---- yard: orthographic view from above the street ---- */
  T.yard = (cfg, calc, o) => {
    const th = (o.theta * Math.PI) / 180, ph = (44 * Math.PI) / 180;
    const cs = Math.cos(th), sn = Math.sin(th), sp = Math.sin(ph), cp = Math.cos(ph);
    const path = T.path(cfg.runs), pts = path.pts;
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys);
    const gz = (x, y) => (cfg.slope ? -0.07 * (y - by0) : 0);
    const raw = (x, y, z) => { const u = x * cs + y * sn, v = -x * sn + y * cs; return [u, -v * sp - (z + gz(x, y)) * cp, v]; };
    const hw = Math.min(56, Math.max(24, (bx1 - bx0) - 14)), hd = Math.min(28, hw * 0.62), hcx = (bx0 + bx1) / 2, hy1 = by0 + 3, hy0 = hy1 - hd;
    const lot = [[bx0 - 5, hy0 - 7], [bx1 + 5, hy0 - 7], [bx1 + 5, by1 + 5], [bx0 - 5, by1 + 5]];
    const all = lot.map((p) => raw(p[0], p[1], 0)).concat([raw(hcx, hy0, 17), raw(hcx - hw / 2, hy1, 15)]);
    const mx0 = Math.min(...all.map((p) => p[0])), mx1 = Math.max(...all.map((p) => p[0])), my0 = Math.min(...all.map((p) => p[1])), my1 = Math.max(...all.map((p) => p[1]));
    const fit = o.fit || (() => { const k = Math.min((o.w - 44) / (mx1 - mx0), (o.h - 52) / (my1 - my0)); return { k, x: o.w / 2 - (k * (mx0 + mx1)) / 2, y: o.h / 2 + 2 - (k * (my0 + my1)) / 2 }; })();
    const p3 = (x, y, z) => { const r = raw(x, y, z); return [fit.x + r[0] * fit.k, fit.y + r[1] * fit.k]; };
    const pl = (a) => a.map((q) => f1(q[0]) + ',' + f1(q[1])).join(' ');
    const items = [], tn = T.tone(cfg), C = TONES[tn];
    const face = { cedar: C[0], horizontal: C[2], chain: '#1D2422', vinyl: '#FBFCFA', iron: '#1D2422', rail: C[1] }[cfg.style];
    const open = { chain: 0.34, iron: 0.3, rail: 0.16 }[cfg.style] || 1, edge = cfg.style === 'vinyl' ? '#AEB9B1' : cfg.style === 'chain' || cfg.style === 'iron' ? '#1D2422' : GAP[tn];
    const starts = []; let acc = 0; cfg.runs.forEach((r) => { starts.push(acc); acc += r.ft; });
    const at = (ri, s) => { const d = path.dirs[ri], q = pts[ri]; return [q[0] + d[0] * (s - starts[ri]), q[1] + d[1] * (s - starts[ri])]; };
    const H = cfg.height;
    calc.els.forEach((e) => {
      const a = at(e.run, e.a), b = at(e.run, e.b), mid = raw((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0)[2];
      const q = [p3(a[0], a[1], H), p3(b[0], b[1], H), p3(b[0], b[1], 0), p3(a[0], a[1], 0)], side = path.dirs[e.run][0] !== 0;
      let s = '';
      if (e.t === 'sec') {
        s = '<polygon points="' + pl(q) + '" fill="' + face + '" fill-opacity="' + open + '" stroke="' + edge + '" stroke-width=".7"/>';
        if (!side && open === 1) s += '<polygon points="' + pl(q) + '" fill="#1B120A" fill-opacity=".14"/>';
        if (cfg.style === 'rail') [0.35, 0.65, 0.95].forEach((z) => { const m = p3(a[0], a[1], H * z), n = p3(b[0], b[1], H * z); s += '<line x1="' + f1(m[0]) + '" y1="' + f1(m[1]) + '" x2="' + f1(n[0]) + '" y2="' + f1(n[1]) + '" stroke="' + face + '" stroke-width="1.6"/>'; });
        if (cfg.style === 'horizontal') [0.25, 0.5, 0.75].forEach((z) => { const m = p3(a[0], a[1], H * z), n = p3(b[0], b[1], H * z); s += '<line x1="' + f1(m[0]) + '" y1="' + f1(m[1]) + '" x2="' + f1(n[0]) + '" y2="' + f1(n[1]) + '" stroke="' + edge + '" stroke-width=".6"/>'; });
      } else {
        s = '<polygon class="yg" points="' + pl(q) + '" fill="#F2DF3F" stroke="#14352B" stroke-width="1.3"/>';
        if (e.gate.width > 6) { const m = at(e.run, (e.a + e.b) / 2), t = p3(m[0], m[1], H), u = p3(m[0], m[1], 0); s += '<line x1="' + f1(t[0]) + '" y1="' + f1(t[1]) + '" x2="' + f1(u[0]) + '" y2="' + f1(u[1]) + '" stroke="#14352B" stroke-width="1.3"/>'; }
      }
      items.push([mid, s]);
    });
    /* house */
    const x0 = hcx - hw / 2, x1 = hcx + hw / 2, wz = 9, rz = 15, ym = (hy0 + hy1) / 2, F = [];
    const cam = [sn * cp, -cs * cp, sp], fc = (n, c, p) => { if (n[0] * cam[0] + n[1] * cam[1] + n[2] * cam[2] > 0.01) F.push('<polygon points="' + pl(p.map((q) => p3(q[0], q[1], q[2]))) + '" fill="' + c + '" stroke="#8D9A95" stroke-width=".8" stroke-linejoin="round"/>'); };
    fc([0, 1, 0], '#D5DCD8', [[x0, hy1, -3], [x1, hy1, -3], [x1, hy1, wz], [x0, hy1, wz]]);
    fc([0, -1, 0], '#EDF0ED', [[x0, hy0, -3], [x1, hy0, -3], [x1, hy0, wz], [x0, hy0, wz]]);
    fc([-1, 0, 0], '#DFE5E1', [[x0, hy0, -3], [x0, hy1, -3], [x0, hy1, wz], [x0, ym, rz], [x0, hy0, wz]]);
    fc([1, 0, 0], '#DFE5E1', [[x1, hy0, -3], [x1, hy1, -3], [x1, hy1, wz], [x1, ym, rz], [x1, hy0, wz]]);
    const rn = Math.atan2(rz - wz, hd / 2);
    fc([0, Math.sin(rn), Math.cos(rn)], '#8A9995', [[x0, hy1, wz], [x1, hy1, wz], [x1, ym, rz], [x0, ym, rz]]);
    fc([0, -Math.sin(rn), Math.cos(rn)], '#9BA9A5', [[x0, hy0, wz], [x1, hy0, wz], [x1, ym, rz], [x0, ym, rz]]);
    items.push([raw(hcx, ym, 0)[2], '<g class="house">' + F.join('') + '</g>']);
    items.sort((a, b) => b[0] - a[0]);

    let base = '', labels = '', handles = '';
    const cen = p3((bx0 + bx1) / 2, (by0 + by1) / 2, 0);
    cfg.runs.forEach((r, i) => {
      const a = p3(pts[i][0], pts[i][1], 0), b = p3(pts[i + 1][0], pts[i + 1][1], 0), on = r.id === o.sel;
      if (cfg.tearout) { const d = path.dirs[i], n = [d[1] * -2.4, d[0] * 2.4], c = p3(pts[i][0] + n[0], pts[i][1] + n[1], 0), e = p3(pts[i + 1][0] + n[0], pts[i + 1][1] + n[1], 0); base += '<line class="old" x1="' + f1(c[0]) + '" y1="' + f1(c[1]) + '" x2="' + f1(e[0]) + '" y2="' + f1(e[1]) + '"/>'; }
      base += '<line class="base' + (on ? ' on' : '') + '" data-run="' + r.id + '" x1="' + f1(a[0]) + '" y1="' + f1(a[1]) + '" x2="' + f1(b[0]) + '" y2="' + f1(b[1]) + '"/>';
      let mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; const dx = mx - cen[0], dy = my - cen[1], dl = Math.hypot(dx, dy) || 1;
      const far = dy < 0 && Math.abs(dy) > Math.abs(dx) * 0.4, off = far ? H * fit.k * cp + 13 : 17;
      const txt = T.esc((r.name || 'Run ' + (i + 1)).slice(0, 16)), tw = (txt.length + String(r.ft).length + 4) * 3.4;
      mx += (dx / dl) * (far ? 6 : off + 6); my += far ? -off : (dy / dl) * off + 4;
      mx = Math.max(tw + 6, Math.min(o.w - tw - 6, mx)); my = Math.max(14, Math.min(o.h - 8, my));
      labels += '<text class="yl' + (on ? ' on' : '') + '" data-run="' + r.id + '" x="' + f1(mx) + '" y="' + f1(my) + '" text-anchor="middle">' + txt + ' <tspan class="n">' + r.ft + ' ft</tspan></text>';
      if (o.handles) handles += '<g class="hd" data-h="' + i + '" transform="translate(' + f1(b[0]) + ' ' + f1(b[1]) + ')"><circle r="19" fill="transparent"/><circle class="kn" r="6.5"/></g>';
    });
    const svg = '<svg class="yard" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + o.w + ' ' + o.h + '" width="' + o.w + '" height="' + o.h + '" role="img" aria-label="Yard plan, ' + cfg.runs.map((r) => T.esc(r.name) + ' ' + r.ft + ' ft').join(', ') + '" data-runs="' + cfg.runs.length + '">' +
      '<polygon class="lot" points="' + pl(lot.map((p) => p3(p[0], p[1], 0))) + '"/>' + base + items.map((i) => i[1]).join('') + labels + handles + '</svg>';
    const axes = path.dirs.map((d) => { const a = p3(0, 0, 0), b = p3(d[0], d[1], d[1] ? 0 : 0); return [b[0] - a[0], b[1] - a[1]]; });
    return { svg, fit, axes };
  };
})();
