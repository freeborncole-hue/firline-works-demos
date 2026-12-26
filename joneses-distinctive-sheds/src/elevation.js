import { FLOOR, dims, ftin, over, profile, ridgeZ, sill, slope, wall, wallPts } from './model.js';
import { OPENINGS } from './data.js';
const f = (n) => (+n).toFixed(3), S = 'stroke="#23282a" stroke-width=".035"';
export function openingSvg(o, c, y0) {
  const t = OPENINGS[o.type], x = o.pos - t.w / 2, top = y0 - sill(o) - t.h, G = '#5f7480', T = c.trim;
  let s = '<rect x="' + f(x - 0.3) + '" y="' + f(top - 0.3) + '" width="' + f(t.w + 0.6) + '" height="' + f(t.h + (t.kind === 'door' ? 0.3 : 0.6)) + '" fill="' + T + '" ' + S + '/>';
  const R = (a, b, w, h, fill) => '<rect x="' + f(a) + '" y="' + f(b) + '" width="' + f(w) + '" height="' + f(h) + '" fill="' + fill + '" ' + S + '/>';
  if (t.kind === 'door') {
    const lw = t.w / t.leaves;
    for (let i = 0; i < t.leaves; i++) {
      const a = x + i * lw; s += R(a, top, lw, t.h, c.door);
      if (t.craft || o.type === 'steelCraft') { const g = (lw - 0.6) / 3; for (let k = 0; k < 3; k++) s += R(a + 0.3 + k * g, top + 0.4, g - 0.06, 1, o.glass || !t.craft ? G : c.door); const m = (lw - 0.75) / 2; s += R(a + 0.3, top + 1.75, m, t.h - 2.2, c.door) + R(a + 0.45 + m, top + 1.75, m, t.h - 2.2, c.door); }
      else if (o.type === 'fullLite' || o.type === 'french') s += R(a + 0.4, top + 0.45, lw - 0.8, t.h - 1.1, G);
      else if (o.type === 'steel9') { const g = (lw - 0.8) / 3; for (let k = 0; k < 9; k++) s += R(a + 0.4 + (k % 3) * g, top + 0.5 + Math.floor(k / 3) * 0.95, g, 0.95, G); s += R(a + 0.4, top + 3.8, lw - 0.8, 2.3, c.door); }
      else for (let k = 0; k < 6; k++) s += R(a + 0.4 + (k % 2) * 1.15, top + [0.45, 1.75, 4.2][k >> 1], 1.02, [1, 2.1, 2][k >> 1], c.door);
    }
  } else {
    s += R(x, top, t.w, t.h, G); const v = o.type === 'sh2x3' ? 2 : Math.round(t.w * 1.34), h = t.h > 2 ? 4 : 2;
    for (let k = 1; k < v; k++) s += '<path d="M' + f(x + (k * t.w) / v) + ' ' + f(top) + 'v' + t.h + '" stroke="#fff" stroke-width=".05"/>';
    for (let k = 1; k < h; k++) s += '<path d="M' + f(x) + ' ' + f(top + (k * t.h) / h) + 'h' + t.w + '" stroke="#fff" stroke-width="' + (k === h / 2 ? 0.1 : 0.05) + '"/>';
    if (o.shutters) s += R(x - 1.12, top - 0.2, 0.78, t.h + 0.4, c.door) + R(x + t.w + 0.34, top - 0.2, 0.78, t.h + 0.4, c.door);
    if (o.box) s += R(x - 0.1, top + t.h + 0.3, t.w + 0.2, 0.6, c.door);
  }
  return s;
}
export function elevation(c, w, opt = {}) {
  const { W, L } = dims(c), q = wall(c, w), o = over(c), s = slope(c), end = w === 'left' || w === 'right', th = 0.28 * Math.sqrt(1 + s * s);
  const pk = profile(c, ridgeZ(c)), H = pk + FLOOR + th, hang = end ? o.eave : o.end, pad = opt.dims ? 1.9 : 0.5, y0 = H + 0.3, base = y0 + FLOOR;
  const pts = wallPts(c, w), id = 'e' + Math.random().toString(36).slice(2, 8), poly = '0,' + f(y0) + ' ' + pts.map((p) => f(p[0]) + ',' + f(y0 - p[1])).join(' ') + ' ' + f(q.len) + ',' + f(y0);
  let g = '<defs><clipPath id="' + id + '"><polygon points="' + poly + '"/></clipPath></defs>';
  g += '<path d="M' + f(-hang - 0.8) + ' ' + f(base) + 'H' + f(q.len + hang + 0.8) + '" stroke="#23282a" stroke-width=".06"/>';
  g += '<rect x="0" y="' + f(y0) + '" width="' + q.len + '" height=".45" fill="#9b7a4e" ' + S + '/>';
  for (const x of end ? [0.15, q.len / 2 - 0.15, q.len - 0.45] : [0.2, q.len / 2 - 0.3, q.len - 0.8]) g += '<rect x="' + f(x) + '" y="' + f(y0 + 0.45) + '" width="' + (end ? 0.3 : 0.6) + '" height=".3" fill="#a7aaa6" ' + S + '/>';
  if (c.ex.skirt) g += '<rect x="-.05" y="' + f(y0 + 0.05) + '" width="' + f(q.len + 0.1) + '" height=".64" fill="' + (c.ex.skirt === 'stain' ? '#7b4a2d' : '#b98a58') + '" ' + S + '/>';
  g += '<polygon points="' + poly + '" fill="' + c.body + '" ' + S + '/><g clip-path="url(#' + id + ')" stroke="#000" stroke-opacity=".28" stroke-width=".03">';
  if (c.siding === 't111' || c.siding === 'bb') { const st = c.siding === 'bb' ? 1.333 : 0.667; for (let x = st; x < q.len; x += st) g += '<path d="M' + f(x) + ' 0V' + f(y0) + '"' + (c.siding === 'bb' ? ' stroke-width=".16" stroke-opacity=".18"' : '') + '/>'; }
  else { const r = c.siding === 'craftsman' ? 0.62 : c.reveal ? 0.36 : 0.55, lim = c.siding === 'craftsman' && end ? 6.5 : 20; for (let y = r; y < Math.min(lim, pk); y += r) g += '<path d="M0 ' + f(y0 - y) + 'H' + q.len + '"/>'; }
  g += '</g>';
  if (c.siding === 'craftsman' && end) g += '<g clip-path="url(#' + id + ')"><rect x="0" y="' + f(y0 - 6.85) + '" width="' + q.len + '" height=".45" fill="' + c.trim + '" ' + S + '/></g>';
  g += '<g clip-path="url(#' + id + ')"><rect x="0" y="0" width=".32" height="' + f(y0) + '" fill="' + c.trim + '" ' + S + '/><rect x="' + f(q.len - 0.32) + '" y="0" width=".32" height="' + f(y0) + '" fill="' + c.trim + '" ' + S + '/></g>';
  for (const x of c.openings) if (x.wall === w) g += openingSvg(x, c, y0);
  if (end) {
    const a = pts[0], b = pts[pts.length - 1], sa = (pts[1][1] - a[1]) / (pts[1][0] - a[0]), pb = pts[pts.length - 2], sb = (b[1] - pb[1]) / (b[0] - pb[0]);
    const line = [[-hang, a[1] - sa * hang], ...pts.slice(1, -1), [q.len + hang, b[1] + sb * hang]];
    if (pts.length === 2) line.splice(1, line.length - 2);
    const up = line.map((p) => f(p[0]) + ',' + f(y0 - p[1] - th)), dn = line.map((p) => f(p[0]) + ',' + f(y0 - p[1] + 0.35)).reverse();
    g += '<polygon points="' + up.join(' ') + ' ' + dn.join(' ') + '" fill="' + c.trim + '" ' + S + '/><polyline points="' + up.join(' ') + '" fill="none" stroke="' + c.roof + '" stroke-width=".2"/>';
    if (c.ex.bracket && pts.length === 3) { const [m, y] = pts[1]; g += '<path d="M' + f(m) + ' ' + f(y0 - y + 0.2) + 'v1.1M' + f(m - 0.55) + ' ' + f(y0 - y + 0.75) + 'h1.1" stroke="' + c.trim + '" stroke-width=".28"/><path d="M' + f(m) + ' ' + f(y0 - y + 0.2) + 'v1.1" stroke="#23282a" stroke-width=".03"/>'; }
  } else {
    const ey = q.top(0) - s * o.eave * (c.style === 'leanto' && w === 'front' ? -1 : 1), top = c.style === 'leanto' && w === 'front' ? ey : pk;
    if (top > ey) g += '<rect x="' + f(-hang) + '" y="' + f(y0 - top - th) + '" width="' + f(q.len + 2 * hang) + '" height="' + f(top - ey + 0.05) + '" fill="' + c.roof + '" ' + S + '/>';
    g += '<rect x="' + f(-hang) + '" y="' + f(y0 - ey - th) + '" width="' + f(q.len + 2 * hang) + '" height=".6" fill="' + c.trim + '" ' + S + '/>';
  }
  const x0 = -hang - pad, wd = q.len + 2 * hang + 2 * pad + (opt.dims ? 1.1 : 0), ht = base + 0.4 + (opt.dims ? 1.7 : 0);
  if (opt.dims) {
    const D = (a, b, y, t) => '<path d="M' + f(a) + ' ' + f(y) + 'H' + f(b) + 'M' + f(a) + ' ' + f(y - 0.2) + 'v.4M' + f(b) + ' ' + f(y - 0.2) + 'v.4" stroke="#23282a" stroke-width=".04"/><text x="' + f((a + b) / 2) + '" y="' + f(y + 0.95) + '" font-size=".85" text-anchor="middle" fill="#23282a" font-family="Public Sans,Arial,sans-serif">' + t + '</text>';
    const V = (a, b, x, t) => '<path d="M' + f(x) + ' ' + f(a) + 'V' + f(b) + 'M' + f(x - 0.2) + ' ' + f(a) + 'h.4M' + f(x - 0.2) + ' ' + f(b) + 'h.4" stroke="#23282a" stroke-width=".04"/><text transform="translate(' + f(x + 0.95) + ' ' + f((a + b) / 2) + ') rotate(-90)" font-size=".85" text-anchor="middle" fill="#23282a" font-family="Public Sans,Arial,sans-serif">' + t + '</text>';
    g += D(0, q.len, base + 0.65, ftin(q.len)) + V(y0 - (end ? pk : c.style === 'leanto' && w === 'front' ? profile(c, 0) : pk) - th, base, q.len + hang + 0.5, ftin((end || !(c.style === 'leanto' && w === 'front') ? pk : profile(c, 0)) + FLOOR + th));
  }
  return '<svg viewBox="' + [f(x0), 0, f(wd), f(ht)].join(' ') + '" role="img" aria-label="' + (opt.label || w + ' elevation') + '" xmlns="http://www.w3.org/2000/svg">' + g + '</svg>';
}
