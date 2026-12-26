'use strict';
/* One-line dog in the spirit of the salon's logo. The outline is resampled and pushed outward by a coat function. */
const DOG = (() => {
  const body = [[96,138],[124,128],[165,127],[210,126],[244,118],[262,98],[272,74],[284,54],[300,44],[318,46],[329,58],[345,65],[363,69],[369,77],[364,88],[345,95],[325,99],[312,110],[307,130],[303,152],[297,176],[294,205],[292,240],[293,262],[304,271],[303,279],[276,279],[272,262],[270,230],[264,200],[250,184],[222,182],[190,177],[164,172],[152,190],[142,212],[138,238],[138,262],[149,271],[148,279],[121,279],[115,262],[112,240],[104,226],[96,206],[86,184],[82,160]];
  const farFront = [[262,176],[282,176],[281,210],[276,244],[277,264],[287,272],[286,279],[261,279],[257,262],[256,230]];
  const farHind = [[112,168],[150,170],[134,204],[121,230],[119,262],[129,272],[128,279],[102,279],[97,260],[94,238],[86,222],[92,196]];
  const ear = [[290,52],[279,60],[272,80],[272,100],[280,108],[291,100],[298,82],[301,62]];
  const tails = { short: [[92,140],[70,128],[50,104],[42,84],[48,84],[60,102],[78,118],[98,130]], double: [[94,146],[66,138],[46,112],[44,82],[58,62],[78,60],[76,80],[82,106],[100,128]], curly: [[94,142],[78,124],[66,104],[50,96],[46,76],[60,62],[78,66],[84,84],[78,100],[90,116],[104,130]], long: [[94,142],[62,132],[36,136],[22,154],[20,126],[34,100],[58,96],[80,108],[100,128]] };
  function spline(p, step = 3) {
    const out = [], n = p.length;
    for (let i = 0; i < n; i++) {
      const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n], k = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
      for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t, f = (q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3); out.push([f(0), f(1)]); }
    }
    return out;
  }
  function furry(p, coat, amt = 1) {
    const s = spline(p, 2.4), n = s.length; let len = 0; const L = s.map((q, i) => (len += i ? Math.hypot(q[0] - s[i - 1][0], q[1] - s[i - 1][1]) : 0));
    const waves = Math.max(4, Math.round(len / (coat === 'curly' ? 15 : coat === 'double' ? 9 : 11)));
    return 'M' + s.map((q, i) => {
      const a = s[(i - 2 + n) % n], b = s[(i + 2) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / d, ny = -(b[0] - a[0]) / d, ph = L[i] / len * waves;
      let m = amt; if (q[0] > 322 && q[1] < 104) m *= 0.12; if (q[1] > 258) m *= 0.2;
      let o = 0;
      if (coat === 'curly') o = 5 + 8 * Math.abs(Math.sin(ph * Math.PI));
      else if (coat === 'double') o = 4 + 5 * (1 - (ph % 1));
      else if (coat === 'long') o = 2 + (ny > 0.25 ? 22 * ny : 2) * (0.35 + 0.65 * (1 - (ph % 1)));
      return (q[0] + nx * o * m).toFixed(1) + ' ' + (q[1] + ny * o * m).toFixed(1);
    }).join('L') + 'Z';
  }
  const curl = (x, y, r = 6) => 'M' + x + ' ' + y + 'a' + r + ' ' + r + ' 0 1 1 ' + r + ' ' + r;
  const knot = (x, y) => '<path d="M' + x + ' ' + y + 'c8 -9 16 1 7 6s-15 -4 -4 -9 14 8 4 11 -13 -6 -2 -10 10 4 5 9" />';
  const cache = {};
  function draw(d) {
    const key = [d.coat, d.condition, d.fur].join(); if (cache[key]) return cache[key];
    const c = by(FURS, d.fur).c, dark = d.fur === 'black', ink = '#2E2C2A', inner = dark ? '#8d8883' : ink;
    let tex = '';
    if (d.coat === 'curly') tex = [[130,150],[160,142],[192,150],[222,142],[250,150],[272,128],[178,164],[236,166],[286,160],[106,176],[128,196]].map((q) => curl(...q)).join('');
    if (d.coat === 'double') tex = [[120,146],[150,142],[182,148],[214,142],[244,146],[266,130],[140,164],[200,166],[232,164],[276,158],[108,178]].map(([x, y]) => 'M' + x + ' ' + y + 'l7 6 5 -7').join('');
    if (d.coat === 'long') tex = [[116,142],[142,140],[168,142],[194,142],[220,140],[244,136],[266,120],[284,132]].map(([x, y]) => 'M' + x + ' ' + y + 'c6 12 4 24 -3 36').join('');
    const mats = d.condition === 'ok' ? '' : (d.condition === 'light' ? [[286,112],[128,190]] : [[286,112],[128,190],[180,150],[222,166],[268,170],[108,160],[246,132],[156,168]]).map((q) => knot(...q)).join('');
    const amt = 1;
    return (cache[key] = '<g stroke="' + ink + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="' + c + '">'
      + '<g><path d="' + furry(farHind, d.coat, .7) + '"/><path d="' + furry(farFront, d.coat, .7) + '"/><path fill="rgba(30,25,20,.2)" stroke="none" d="' + furry(farHind, d.coat, .7) + furry(farFront, d.coat, .7) + '"/></g>'
      + '<path d="' + furry(tails[d.coat], d.coat, d.coat === 'short' ? 0 : .8) + '"/><path d="' + furry(body, d.coat, amt) + '"/>'
      + '<path fill="none" stroke="' + inner + '" stroke-width="2" opacity=".55" d="' + tex + '"/>'
      + '<path fill="#B4532F" d="M262 100C274 114 296 122 314 115L311 130C304 131 300 134 296 150 288 138 270 126 256 114Z"/>'
      + '<path d="' + furry(ear, d.coat, d.coat === 'short' ? 0 : .8) + '"/><circle cx="322" cy="64" r="4.2" fill="' + ink + '" stroke="none"/><circle cx="323.4" cy="62.6" r="1.3" fill="#fff" stroke="none"/><path d="M357 68c8 -3 15 1 14 8s-9 7 -13 1z" fill="' + ink + '"/><path d="M346 88c-7 2 -13 1 -18 -3" fill="none" stroke="' + inner + '"/>'
      + (mats ? '<g class="mats" fill="none" stroke="#B4532F" stroke-width="2.6">' + mats + '</g>' : '') + '</g>');
  }
  const scale = { s: .56, m: .74, l: .92, xl: 1.08 };
  function stage(d) {
    const k = scale[d.size];
    return '<svg viewBox="0 0 460 392" role="img" aria-label="' + esc(by(SIZES, d.size).name + ' dog with a ' + by(COATS, d.coat).name.toLowerCase() + ' coat, ' + by(CONDITIONS, d.condition).name.toLowerCase()) + '">'
      + '<g fill="none" stroke="#F1E9DB" stroke-width="3" stroke-linecap="round" opacity=".6"><path d="M428 322V22q0 -10 -10 -10H' + (230 + 72 * k).toFixed(0) + 'V' + (322 - 190 * k).toFixed(0) + '"/><path d="M150 344l-34 40M310 344l34 40M60 386h340"/></g>'
      + '<g transform="translate(' + (230 - 205 * k) + ' ' + (322 - 280 * k) + ') scale(' + k + ')">' + draw(d) + '</g>'
      + '<rect x="20" y="322" width="420" height="16" rx="8" fill="#F1E9DB"/><rect x="34" y="338" width="392" height="7" rx="3" fill="#B4532F"/></svg>';
  }
  const mini = (d) => '<svg class="mini" viewBox="0 20 400 270" aria-hidden="true">' + draw(d) + '</svg>';
  return { stage, mini };
})();
