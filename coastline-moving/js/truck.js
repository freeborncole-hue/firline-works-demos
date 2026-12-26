/* Draws the cutaway truck, the packed load and the coast behind it. */
(function () {
  'use strict';
  const M = window.CM, S = 20, DX = 6.4, DY = 5.6, VW = 850, GY = 292, FH = 3.3;
  const f = (n) => Math.round(n * 10) / 10;
  const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const poly = (pts, fill, x = '') => '<path d="M' + pts.map((p) => f(p[0]) + ' ' + f(p[1])).join('L') + 'Z" fill="' + fill + '" ' + x + '/>';
  const R = (x, y, w, h, fill, x2 = '') => '<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(Math.max(0, w)) + '" height="' + f(Math.max(0, h)) + '" fill="' + fill + '" ' + x2 + '/>';
  const Ln = (x1, y1, x2, y2, c, w = 1) => '<path d="M' + f(x1) + ' ' + f(y1) + 'L' + f(x2) + ' ' + f(y2) + '" stroke="' + c + '" stroke-width="' + w + '" fill="none"/>';
  const Ci = (x, y, r, fill, x2 = '') => '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" fill="' + fill + '" ' + x2 + '/>';

  const KRAFT = '#cfa871';
  function face(it, x, y, w, h, c) {
    const d = mix(c, '#10222d', 0.34), l = mix(c, '#ffffff', 0.32), tape = M.ROOMS[it.room].color; let o = '';
    const turned = Math.abs(it.dl - Math.ceil(it.l * 2) / 2) > 0.01 || Math.abs(it.dh - it.h) > 0.01;
    const quilt = () => { let q = ''; for (let i = 8; i < w + h; i += 10) { const a = Math.min(i, w), b = Math.max(0, i - h); q += 'M' + f(x + a) + ' ' + f(y + i - a) + 'L' + f(x + b) + ' ' + f(y + i - b) + 'M' + f(x + w - a) + ' ' + f(y + i - a) + 'L' + f(x + w - b) + ' ' + f(y + i - b); } return '<path d="' + q + '" stroke="' + l + '" stroke-width=".7" opacity=".55" fill="none"/>'; };
    switch (it.art) {
      case 'box': o += R(x, y + h * 0.36, w, Math.max(2.4, h * 0.15), tape); if (h > 24) o += R(x + w - 11, y + h - 10, 7, 5, '#f4ecdd'); return o;
      case 'wardrobe': return R(x, y + 9, w, 3.4, tape) + R(x + w / 2 - 5, y + h * 0.42, 10, 4, mix(KRAFT, '#10222d', 0.45), 'rx="2"') + R(x + 4, y + h - 12, 9, 7, '#f4ecdd');
      case 'tote': return R(x - 0.5, y, w + 1, 5, d, 'rx="1"') + R(x + w / 2 - 6, y + 9, 12, 3, d, 'rx="1.5"');
    }
    if (turned) return quilt() + Ln(x, y + h * 0.5, x + w, y + h * 0.5, d, 1.6);
    switch (it.art) {
      case 'sofa': { const a = Math.min(12, w * 0.14), n = it.l > 6 ? 3 : it.l > 4 ? 2 : 1, cw = (w - a * 2) / n; o += R(x + a, y, w - 2 * a, h * 0.16, l); for (let i = 0; i < n; i++) o += R(x + a + i * cw + 1, y + h * 0.18, cw - 2, h * 0.36, l, 'rx="3" opacity=".75"') + R(x + a + i * cw + 1, y + h * 0.56, cw - 2, h * 0.2, l, 'rx="3"'); o += R(x, y + h * 0.3, a, h * 0.7, d, 'rx="3"') + R(x + w - a, y + h * 0.3, a, h * 0.7, d, 'rx="3"') + R(x + a, y + h * 0.8, w - 2 * a, h * 0.2, d, 'opacity=".6"'); break; }
      case 'bed': o += R(x, y, 7, h, d); for (let i = 0; i < 3; i++) o += Ln(x + 7, y + (h * (i + 1)) / 4, x + w, y + (h * (i + 1)) / 4, l, 0.8); for (let a = x + 20; a < x + w - 4; a += 18) for (let i = 0; i < 4; i++) o += Ci(a, y + (h * (i + 0.5)) / 4, 1.1, d); o += R(x + w - 3, y, 3, h, l); break;
      case 'drawers': { const n = Math.max(2, Math.round(it.dh / 1.05)), rh = (h - 4) / n, two = it.l > 4; for (let i = 0; i < n; i++) { const yy = y + 3 + i * rh; (two ? [0, 1] : [0]).forEach((j) => { const ww = two ? (w - 7) / 2 : w - 5, xx = x + 2.5 + j * (ww + 2); o += R(xx, yy, ww, rh - 2, l, 'opacity=".55"') + R(xx + ww / 2 - 4, yy + rh / 2 - 2, 8, 1.8, d); }); } break; }
      case 'table': case 'desk': o += quilt() + Ln(x + w * 0.25, y, x + w * 0.25, y + h, d, 1.8) + Ln(x + w * 0.75, y, x + w * 0.75, y + h, d, 1.8); if (it.art === 'desk') o += R(x, y, w, 4, d); break;
      case 'tv': o += R(x + 2, y + 2, w - 4, h - 7, '#1c2b34') + poly([[x + 6, y + h - 9], [x + w * 0.4, y + 4], [x + w * 0.55, y + 4], [x + w * 0.2, y + h - 9]], '#48606d', 'opacity=".5"'); break;
      case 'shelf': { const n = Math.max(2, Math.round(it.dh / 1.2)); o += R(x + 3, y + 3, w - 6, h - 6, d, 'opacity=".55"'); for (let i = 1; i < n; i++) o += R(x + 3, y + (h * i) / n - 1, w - 6, 2.4, l); break; }
      case 'glass': for (let j = 0; j < 2; j++) o += R(x + 4 + (j * (w - 6)) / 2, y + 5, (w - 10) / 2, h * 0.56, '#d9e8e6', 'opacity=".75"') + R(x + 4 + (j * (w - 6)) / 2, y + h * 0.68, (w - 10) / 2, h * 0.26, l, 'opacity=".5"'); break;
      case 'chair': o += R(x + 3, y + 2, w - 6, h * 0.42, l, 'rx="2"') + R(x + 1, y + h * 0.52, w - 2, 4, d) + R(x + 2, y + h * 0.6, 2.5, h * 0.4, d) + R(x + w - 4.5, y + h * 0.6, 2.5, h * 0.4, d); break;
      case 'fridge': o += Ln(x, y + h * 0.34, x + w, y + h * 0.34, d, 1.4) + R(x + 5, y + h * 0.15, 2.4, h * 0.14, d) + R(x + 5, y + h * 0.4, 2.4, h * 0.26, d); break;
      case 'range': o += R(x + 4, y + h * 0.34, w - 8, h * 0.4, '#2a3a43', 'rx="2" opacity=".8"') + R(x, y + h * 0.18, w, 1.6, d); for (let i = 0; i < 4; i++) o += Ci(x + (w * (i + 1)) / 5, y + h * 0.09, 1.5, d); break;
      case 'washer': o += Ln(x, y + h * 0.17, x + w, y + h * 0.17, d) + Ci(x + w / 2, y + h * 0.56, w * 0.3, d) + Ci(x + w / 2, y + h * 0.56, w * 0.21, '#dcebea'); break;
      case 'panel': for (let i = 1; i < 4; i++) o += Ln(x + (w * i) / 4, y, x + (w * i) / 4, y + h, d, 1.4); o += R(x, y + h * 0.3, w, 2.6, l) + R(x, y + h * 0.7, w, 2.6, l); break;
      case 'copier': o += R(x, y, w, h * 0.12, d) + R(x + 4, y + h * 0.18, w * 0.4, h * 0.12, '#dcebea'); for (let i = 0; i < 3; i++) o += R(x + 3, y + h * (0.44 + i * 0.18), w - 6, h * 0.13, l, 'opacity=".6"'); break;
      case 'mower': o += R(x + w * 0.2, y + h * 0.2, w * 0.45, h * 0.3, l, 'rx="3"') + Ci(x + w * 0.22, y + h - 6, 6, '#22333c') + Ci(x + w * 0.8, y + h - 6, 6, '#22333c'); break;
      case 'piano': o += R(x, y, w, 4, l) + R(x, y + h * 0.5, w, h * 0.1, '#f6f1e6'); for (let a = x + 3; a < x + w - 3; a += 4.4) o += R(a, y + h * 0.5, 2, h * 0.06, '#1b2830'); o += R(x, y + h * 0.6, w, 3, d) + R(x + 8, y + h * 0.12, w - 16, h * 0.3, l, 'opacity=".25"'); break;
      case 'safe': o += R(x + 4, y + 4, w - 8, h - 8, 'none', 'stroke="' + l + '" stroke-width="1.4"') + Ci(x + w * 0.58, y + h * 0.46, 7, 'none', 'stroke="' + l + '" stroke-width="2"') + Ln(x + w * 0.58 - 9, y + h * 0.46, x + w * 0.58 + 9, y + h * 0.46, l, 1.6) + Ln(x + w * 0.58, y + h * 0.46 - 9, x + w * 0.58, y + h * 0.46 + 9, l, 1.6) + R(x + 1, y + 12, 3, 9, l) + R(x + 1, y + h - 21, 3, 9, l); break;
      case 'treadmill': o += R(x, y + h * 0.74, w, h * 0.2, '#22333c') + R(x + w * 0.76, y + 3, 5, h * 0.72, d) + R(x + w * 0.62, y + 3, w * 0.3, 7, l, 'rx="2"'); break;
      case 'tub': for (let a = x + 9; a < x + w; a += 11) o += Ln(a, y, a, y + h, d, 1.2); o += R(x, y, w, 7, l); break;
      default: o += quilt();
    }
    return o;
  }

  function item(it, P, fresh) {
    const x1 = P(it.x + it.dl, it.y, 0)[0], x0 = P(it.x, it.y, 0)[0], yb = P(0, it.y, it.z)[1], yt = P(0, it.y, it.z + it.dh)[1], room = M.ROOMS[it.room].color;
    const ox = -it.dw * DX, oy = -it.dw * DY, w = x0 - x1, h = yb - yt, soft = { fridge: 0.62, washer: 0.62, range: 0.5, copier: 0.55, bed: 0.4 }[it.art] || 0.1;
    const c = it.art === 'box' || it.art === 'wardrobe' ? KRAFT : mix(room, '#ffffff', soft), ink = mix(c, '#10222d', 0.5);
    const attrs = '<g class="it' + (fresh ? ' in' : '') + '" data-k="' + it.k + '">';
    if (it.art === 'bike' && it.dl > 3) { const r = h * 0.36, wy = yb - r, a = x1 + r, b = x0 - r, s = 'stroke="' + room + '" stroke-width="2.6" fill="none" stroke-linejoin="round"'; return attrs + Ci(a, wy, r - 1, 'rgba(255,255,255,.18)', 'stroke="#22333c" stroke-width="2.4"') + Ci(b, wy, r - 1, 'rgba(255,255,255,.18)', 'stroke="#22333c" stroke-width="2.4"') + '<path d="M' + f(a) + ' ' + f(wy) + 'L' + f(a + (b - a) * 0.28) + ' ' + f(yt + h * 0.24) + 'L' + f(b - 7) + ' ' + f(yt + h * 0.2) + 'L' + f(b) + ' ' + f(wy) + 'M' + f(a) + ' ' + f(wy) + 'L' + f(a + (b - a) * 0.46) + ' ' + f(wy) + 'L' + f(b - 7) + ' ' + f(yt + h * 0.24) + 'M' + f(a + (b - a) * 0.46) + ' ' + f(wy) + 'L' + f(a + (b - a) * 0.26) + ' ' + f(yt + h * 0.1) + 'm-5 0h11M' + f(b - 8) + ' ' + f(yt + h * 0.2) + 'l-2 -9h9" ' + s + '/></g>'; }
    const st = 'stroke="' + ink + '" stroke-width=".8" stroke-linejoin="round"';
    return attrs + poly([[x1, yt], [x0, yt], [x0 + ox, yt + oy], [x1 + ox, yt + oy]], mix(c, '#ffffff', 0.38), st) + poly([[x1, yt], [x1, yb], [x1 + ox, yb + oy], [x1 + ox, yt + oy]], mix(c, '#10222d', 0.24), st) + R(x1, yt, w, h, c, st) + face(it, x1, yt, w, h, c) + R(x1, yt, w, h, 'none', st) + '</g>';
  }

  /* Back to front: a box is behind another when it is farther in, lower, or closer to the cab. */
  function order(items) {
    const n = items.length, behind = (a, b) => a.y >= b.y + b.dw - 0.01 || a.z + a.dh <= b.z + 0.01 || a.x + a.dl <= b.x + 0.01, deg = new Array(n).fill(0), out = items.map(() => []);
    const box = items.map((i) => ({ l: -(i.x + i.dl) * S - (i.y + i.dw) * DX, r: -i.x * S - i.y * DX, t: -(i.z + i.dh) * S - (i.y + i.dw) * DY, b: -i.z * S - i.y * DY }));
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { const A = box[a], B = box[b]; if (A.l >= B.r || B.l >= A.r || A.t >= B.b || B.t >= A.b) continue; const ab = behind(items[a], items[b]), ba = behind(items[b], items[a]); if (ab && !ba) { out[a].push(b); deg[b]++; } else if (ba && !ab) { out[b].push(a); deg[a]++; } }
    const done = [], used = new Array(n).fill(false);
    while (done.length < n) { let i = -1; for (let k = 0; k < n; k++) if (!used[k] && deg[k] <= 0) { i = k; break; } if (i < 0) for (let k = 0; k < n; k++) if (!used[k] && (i < 0 || items[k].y > items[i].y)) i = k; used[i] = true; done.push(items[i]); out[i].forEach((j) => deg[j]--); }
    return done;
  }

  const wheel = (x, r) => Ci(x, GY - r, r, '#1b2830') + Ci(x, GY - r, r * 0.6, '#c9d2d2') + Ci(x, GY - r, r * 0.44, '#8fa0a5') + Ci(x, GY - r, r * 0.16, '#33474f') + [0, 1, 2, 3, 4, 5].map((i) => Ci(x + Math.cos(i * 1.047) * r * 0.3, GY - r + Math.sin(i * 1.047) * r * 0.3, 1.3, '#33474f')).join('');

  function truck(load, o = {}) {
    const t = load.t, L = t.l, span = (L + 9.2 + 5.6) * S, x0 = (VW - span) / 2 + 5.6 * S, fy = GY - FH * S, P = (x, y, z) => [x0 + (L - x) * S - y * DX, fy - z * S - y * DY], seen = o.seen, fill = load.cf / t.cf;
    const navy = '#17303f', xr = x0 + L * S; let s = '';
    s += '<ellipse cx="' + f(x0 + span / 2 - 5.6 * S) + '" cy="' + (GY - 1) + '" rx="' + f(span / 2 - 24) + '" ry="7" fill="#10222d" opacity=".28"/>';
    /* interior shell */
    s += poly([P(L, t.w, 0), P(0, t.w, 0), P(0, t.w, t.h), P(L, t.w, t.h)], '#eee7d8');
    for (let i = 1; i < t.h; i += 1.5) s += Ln(...P(L, t.w, i), ...P(0, t.w, i), '#d3c7b0', 2);
    for (let i = 2; i < L; i += 2) s += Ln(...P(i, t.w, 0), ...P(i, t.w, t.h), '#ddd3bf', 1);
    s += poly([P(0, 0, 0), P(0, t.w, 0), P(0, t.w, t.h), P(0, 0, t.h)], '#dccfb7');
    s += poly([P(L, 0, 0), P(0, 0, 0), P(0, t.w, 0), P(L, t.w, 0)], '#b98f5d'); for (let y = 1; y < t.w; y++) s += Ln(...P(L, y, 0), ...P(0, y, 0), '#9c7547', 0.8);
    /* far door post, ramp */
    s += poly([P(L, t.w, 0), P(L, t.w, t.h), [P(L, t.w, t.h)[0] - 4, P(L, t.w, t.h)[1]], [P(L, t.w, 0)[0] - 4, P(L, t.w, 0)[1]]], '#c9d2d2');
    const r1 = P(L, t.w * 0.3, -0.1), r2 = P(L, t.w * 0.75, -0.1), rx = -4.1 * S, ry = FH * S - 4; s += poly([r1, r2, [r2[0] + rx, r2[1] + ry], [r1[0] + rx, r1[1] + ry]], '#a9b6b9', 'stroke="#5d7078" stroke-width="1"'); for (let i = 1; i < 9; i++) s += Ln(r1[0] + (rx * i) / 9, r1[1] + (ry * i) / 9, r2[0] + (rx * i) / 9, r2[1] + (ry * i) / 9, '#7d8f96', 1.3);
    /* load */
    s += '<g class="load">' + order(load.items).map((i) => item(i, P, seen && !seen.has(i.id))).join('') + '</g>';
    /* cutaway frame */
    s += '<path d="M' + [P(L, t.w, t.h), P(L, 0, t.h), P(0, 0, t.h), P(0, t.w, t.h)].map((p) => p.map(f).join(' ')).join('L') + 'Z" fill="#ffffff" fill-opacity=".14" stroke="' + navy + '" stroke-width="1.6" stroke-dasharray="6 4"/>';
    s += R(x0 - 3, fy - t.h * S, 4, t.h * S, '#c9d2d2', 'stroke="' + navy + '" stroke-width=".7"') + R(xr - 2, fy - t.h * S - 1, 5, t.h * S + 1, navy);
    /* chassis rail doubles as the load gauge */
    s += R(x0 - 3, fy, L * S + 6, 13, navy) + '<g class="gauge">' + R(x0 + 1, fy + 3.5, L * S - 2, 6, '#3b5462', 'rx="3"') + '<rect class="gfill" x="' + f(xr - 1 - (L * S - 2) * Math.min(1, fill)) + '" y="' + f(fy + 3.5) + '" width="' + f((L * S - 2) * Math.min(1, fill)) + '" height="6" rx="3" fill="#4fc3bd"/>' + R(xr - L * S * M.LIMIT - 1, fy + 0.5, 2.4, 12, '#f0a93c') + '</g>';
    s += R(x0 + 6, fy + 13, xr - x0 + 40, 5, '#2a3a43') + R(x0 + 2, fy + 13, 8, 18, '#2a3a43') + R(x0 - 5, fy + 26, 22, 4, '#f0a93c');
    /* cab */
    const cy = GY - 9 * S, c = xr + 7;
    s += '<path d="M' + c + ' ' + (GY - 28) + 'V' + (cy + 14) + 'q0 -11 11 -11H' + (c + 62) + 'q10 0 14 9L' + (c + 100) + ' ' + (cy + 74) + 'L' + (c + 152) + ' ' + (cy + 84) + 'q12 3 13 15V' + (GY - 28) + 'Z" fill="' + navy + '"/>';
    s += '<path d="M' + (c + 2) + ' ' + (cy + 6) + 'q3 -9 14 -10H' + (c + 54) + 'q9 1 14 8Z" fill="#26485a"/>';
    s += '<path d="M' + (c + 28) + ' ' + (cy + 18) + 'H' + (c + 60) + 'q6 0 9 7L' + (c + 88) + ' ' + (cy + 70) + 'H' + (c + 28) + 'Z" fill="#bcd8da"/><path d="M' + (c + 34) + ' ' + (cy + 70) + 'L' + (c + 52) + ' ' + (cy + 18) + 'h9L' + (c + 45) + ' ' + (cy + 70) + 'Z" fill="#e6f2f0" opacity=".8"/>';
    s += '<path d="M' + (c + 22) + ' ' + (cy + 14) + 'V' + (GY - 34) + 'M' + (c + 98) + ' ' + (cy + 76) + 'V' + (GY - 62) + '" stroke="#0e2230" stroke-width="1.4" fill="none"/>';
    s += R(c, cy + 92, 165, 5, '#2f9a9a') + R(c + 30, cy + 82, 12, 3.4, '#c9d2d2', 'rx="1.5"') + R(c + 93, cy + 46, 7, 22, '#0e2230', 'rx="2"') + R(c + 154, cy + 100, 11, 14, '#f7e3ad', 'rx="3"') + R(c + 118, GY - 38, 52, 12, '#c9d2d2', 'rx="3"') + R(c + 4, GY - 30, 70, 6, '#2a3a43');
    s += '<text x="' + (c + 27) + '" y="' + (cy + 112) + '" font-family="Barlow, sans-serif" font-weight="700" font-size="13.5" fill="#fff">Coastline</text><text x="' + (c + 27) + '" y="' + (cy + 125) + '" font-family="Barlow, sans-serif" font-weight="500" font-size="11" fill="#bcd8da">Moving</text>';
    const arch = (x, r) => '<path d="M' + f(x - r - 5) + ' ' + (GY - 24) + 'a' + (r + 5) + ' ' + (r + 5) + ' 0 0 1 ' + 2 * (r + 5) + ' 0Z" fill="#0e2230"/>';
    s += arch(c + 118, 20) + wheel(c + 118, 20) + (L > 20 ? wheel(x0 + 4.4 * S, 20) + wheel(x0 + 6.7 * S, 20) : wheel(x0 + 4.2 * S, 20));
    /* length marker */
    const yy = P(0, t.w, t.h)[1] - 13, a = P(L, t.w, 0)[0], b = P(0, t.w, 0)[0];
    s += '<g class="dim"><path d="M' + f(a) + ' ' + f(yy) + 'H' + f(b) + 'M' + f(a) + ' ' + f(yy - 5) + 'v10M' + f(b) + ' ' + f(yy - 5) + 'v10" stroke="' + navy + '" stroke-width="1.2" fill="none"/><text x="' + f((a + b) / 2) + '" y="' + f(yy - 6) + '" text-anchor="middle" font-family="Barlow, sans-serif" font-weight="600" font-size="14" fill="' + navy + '">' + L + ' ft</text></g>';
    const vy = o.crop ? yy - 28 : -8, crop = o.crop ? Math.max(0, (VW - span) / 2 - 14) : 0;
    return '<svg class="truck" role="img" aria-label="' + load.ft + ' foot truck, ' + Math.round(fill * 100) + ' percent full, ' + load.items.length + ' pieces" data-ft="' + load.ft + '" data-fill="' + Math.round(fill * 100) + '" data-items="' + load.items.length + '" viewBox="' + f(crop) + ' ' + f(vy) + ' ' + f(VW - crop * 2) + ' ' + f(GY + 4 - vy) + '" preserveAspectRatio="xMidYMax meet">' + s + '</svg>';
  }

  /* Oregon coast: headland with firs, sea stacks, surf, sand, highway */
  function scene() {
    let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647; let s = '';
    s += '<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfdcdd"/><stop offset=".62" stop-color="#e6eee6"/><stop offset="1" stop-color="#f6ead2"/></linearGradient><linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fa9ae"/><stop offset="1" stop-color="#a9cfcb"/></linearGradient></defs>';
    s += '<rect width="1200" height="600" fill="url(#sky)"/>';
    s += '<path d="M640 372L700 352L742 356L800 322L858 316L905 286L968 278L1040 246L1110 240L1200 214V380H640Z" fill="#9dbfbf"/>';
    s += '<rect y="370" width="1200" height="80" fill="url(#sea)"/>'; for (let i = 0; i < 26; i++) { const x = rnd() * 1180, y = 376 + rnd() * 58; s += '<path d="M' + f(x) + ' ' + f(y) + 'h' + f(18 + rnd() * 60) + '" stroke="#dceeea" stroke-width="' + f(0.8 + (y - 370) / 45) + '" opacity=".7"/>'; }
    s += '<path d="M150 398L158 366L170 340L178 312L192 288L206 278L222 284L236 304L250 318L262 346L276 366L284 398Z" fill="#54757c"/><path d="M206 278L222 284L236 304L250 318L262 346L276 366L284 398H232L226 352L214 316Z" fill="#446269"/><path d="M178 312L192 288L206 278L222 284L230 296L214 294L200 302L190 316Z" fill="#7d9a76"/><path d="M96 398L102 376L110 356L117 352L124 372L130 398Z" fill="#54757c"/><path d="M306 398L312 380L320 370L328 384L334 398Z" fill="#446269"/>';
    s += '<path d="M88 399q30 -6 60 0t60 0t60 0t74 0" stroke="#f3faf6" stroke-width="4" fill="none"/>';
    let firs = ''; for (let i = 0; i < 46; i++) { const x = 884 + i * 7.2 + rnd() * 5, g = 352 - (x - 880) * 0.27 - rnd() * 5, h = 30 + rnd() * 36, w = h * 0.2; firs += 'M' + f(x) + ' ' + f(g - h); for (let k = 1; k <= 4; k++) firs += 'L' + f(x + (w * k) / 4 + 1) + ' ' + f(g - h + (h * k) / 4) + 'L' + f(x + (w * k) / 8) + ' ' + f(g - h + (h * k) / 4 - 1); firs += 'L' + f(x) + ' ' + f(g + 12); for (let k = 4; k >= 1; k--) firs += 'L' + f(x - (w * k) / 8) + ' ' + f(g - h + (h * k) / 4 - 1) + 'L' + f(x - (w * k) / 4 - 1) + ' ' + f(g - h + (h * k) / 4); firs += 'Z'; }
    s += '<path d="' + firs + '" fill="#2f5555"/><path d="M836 424L858 392L884 378L900 352L960 334L1040 312L1110 292L1200 268V460H820Z" fill="#3f6863"/><path d="M836 424L858 392L884 378L900 352L914 372L908 396L930 412L920 440H824Z" fill="#6d7f74"/>';
    s += '<path d="M0 446C120 436 220 446 330 440C470 432 560 444 700 438C800 434 860 428 960 432C1060 434 1130 426 1200 430V600H0Z" fill="#ecdcb9"/><path d="M0 446C120 436 220 446 330 440C470 432 560 444 700 438C800 434 860 428 960 432" stroke="#f8fcf8" stroke-width="7" fill="none"/>';
    s += '<path d="M0 484C160 466 300 492 460 480C640 466 800 490 960 474C1060 466 1130 474 1200 468V600H0Z" fill="#d9c391"/>';
    let gr = ''; for (let i = 0; i < 230; i++) { const x = rnd() * 1200, y = 498 + rnd() * 12, h = 10 + rnd() * 16; gr += 'M' + f(x) + ' ' + f(y) + 'q' + f(rnd() * 4) + ' ' + f(-h * 0.6) + ' ' + f(3 + rnd() * 8) + ' ' + f(-h); } s += '<path d="' + gr + '" stroke="#8d9360" stroke-width="1.8" fill="none" stroke-linecap="round"/>';
    s += '<rect y="506" width="1200" height="94" fill="#5b6b71"/><rect y="506" width="1200" height="5" fill="#8b979a"/>'; for (let x = 20; x < 1200; x += 92) s += '<rect x="' + x + '" y="582" width="50" height="4.5" fill="#f0c25e"/>';
    return '<svg class="scene" viewBox="0 0 1200 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + s + '</svg>';
  }
  function thumb(k) {
    const c = M.CATALOG[k], it = { ...c, x: 0, y: 0, z: 0, dl: c.l, dw: Math.min(c.w, 2), dh: c.h }; if (k === 'tub') { it.dh = 3; it.h = 3; }
    const w = it.dl * S + it.dw * DX, h = it.dh * S + it.dw * DY, m = Math.max(w, h * 1.12, 62), pad = 3;
    return '<svg class="thumb" aria-hidden="true" viewBox="' + f((it.dl * S - it.dw * DX - m) / 2 - pad) + ' ' + f(-h - pad) + ' ' + f(m + pad * 2) + ' ' + f(h + pad * 2) + '" preserveAspectRatio="xMidYMax meet">' + item(it, (x, y, z) => [(it.dl - x) * S - y * DX, -z * S - y * DY]) + '</svg>';
  }
  window.CMTruck = { truck, scene, thumb };
})();
