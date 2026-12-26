/* Draws the floor plan from the customer's room counts, square footage and add-ons. */
(function () {
  const n = (v) => Math.round(v * 10) / 10;
  const R = (x, y, w, h, r, c) => `<rect x="${n(x)}" y="${n(y)}" width="${n(Math.max(0, w))}" height="${n(Math.max(0, h))}" rx="${r || 0}" class="${c || 'f'}"/>`;
  const L = (x1, y1, x2, y2, c) => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" class="${c || 'f'}"/>`;
  const C = (x, y, r, c) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" class="${c || 'f'}"/>`;

  function furnish(q, b, on) {
    const { x, y, w, h } = b; if (w < 26 || h < 22) return '';
    const hot = (k) => (on.includes(k) ? 'f hot' : 'f'), side = w > h * 1.15; let s = '';
    if (q === 'bed') {
      if (side) { const bw = Math.min(w, 74), bh = Math.min(h, 56), X = x + w - bw, Y = y + (h - bh) / 2; s = R(X, Y, bw, bh, 4, hot('pet')) + R(X + bw - 17, Y + 5, 12, bh / 2 - 7, 3) + R(X + bw - 17, Y + bh / 2 + 2, 12, bh / 2 - 7, 3) + L(X + bw - 25, Y, X + bw - 25, Y + bh); }
      else { const bw = Math.min(w, 58), bh = Math.min(h, 78), X = x + w - bw, Y = y + h - bh; s = R(X, Y, bw, bh, 4, hot('pet')) + R(X + 5, Y + bh - 17, bw / 2 - 7, 12, 3) + R(X + bw / 2 + 2, Y + bh - 17, bw / 2 - 7, 12, 3) + L(X, Y + bh - 25, X + bw, Y + bh - 25); }
    } else if (q === 'desk') { const bw = Math.min(w, 66), bh = Math.min(h * .5, 28), X = x + w - bw, Y = y + h - bh; s = R(X, Y, bw, bh, 2) + C(X + bw / 2, Y - 9, 7, hot('pet')) + R(X + bw / 2 - 11, Y + bh - 9, 22, 5, 1); }
    else if (q === 'bath') {
      if (side) { const bw = Math.min(w * .58, 56), bh = Math.min(h, 32), X = x + w - bw, Y = y + (h - bh) / 2; s = R(X, Y, bw, bh, 5) + R(X + 4, Y + 4, bw - 8, bh - 8, 9) + (w - bw > 24 ? R(X - 23, Y + bh / 2 - 8, 6, 16, 1) + C(X - 11, Y + bh / 2, 6.5) : ''); }
      else { const bw = Math.min(w, 32), bh = Math.min(h, 62), X = x + w - bw, Y = y + h - bh; s = R(X, Y, bw, bh, 5) + R(X + 4, Y + 4, bw - 8, bh - 8, 9) + (w - bw > 24 ? R(X - 23, y + h - 7, 16, 6, 1) + C(X - 15, y + h - 15, 6.5) : ''); }
    } else if (q === 'kitchen') {
      const d = Math.min(26, h * .4), Y = y + h - d; s = R(x, Y, w, d, 2) + R(x + 3, Y + 3, 24, d - 6, 2, hot('fridge')) + L(x + 3, Y + d / 2, x + 27, Y + d / 2, hot('fridge'));
      const ox = x + w * .4; s += R(ox, Y + 3, 28, d - 6, 2, hot('oven')) + C(ox + 8, Y + d / 2 - 4, 2.6, hot('oven')) + C(ox + 20, Y + d / 2 - 4, 2.6, hot('oven')) + C(ox + 8, Y + d / 2 + 5, 2.6, hot('oven')) + C(ox + 20, Y + d / 2 + 5, 2.6, hot('oven')) + R(x + w - 34, Y + 5, 26, d - 10, 4);
      if (h > 74) s += R(x + w * .28, y + h * .3, w * .44, 18, 3);
    } else if (q === 'living') {
      const rw = Math.min(w * .72, 170), rh = Math.min(h * .72, 104), X = x + (w - rw) / 2, Y = y + (h - rh) / 2; s = R(X, Y, rw, rh, 3, hot('pet') + ' rug') + R(X + rw * .16, Y + rh - 25, rw * .68, 25, 6) + L(X + rw * .5, Y + rh - 25, X + rw * .5, Y + rh - 8) + R(X + rw * .3, Y + rh * .3, rw * .4, 17, 8) + (rh > 70 ? R(X - 5, Y + 6, 24, 27, 6) : '');
    } else if (q === 'work') { const cols = w > 170 ? 3 : 2, rows = h > 90 ? 2 : 1, cw = w / cols, ch = h / rows; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const X = x + i * cw + 6, Y = y + j * ch + ch / 2 - 6; s += R(X, Y, cw - 12, 20, 2) + C(X + cw / 2 - 6, Y - 8, 6, hot('pet')); } }
    else if (q === 'dining') { const r = Math.min(w, h) * .26, X = x + w / 2, Y = y + h / 2; s = C(X, Y, r) + [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([a, b2]) => C(X + a * (r + 7), Y + b2 * (r + 7), 5)).join(''); }
    else if (q === 'reception') { const bw = Math.min(w, 70), X = x + w - bw, Y = y + h - 22; s = R(X, Y, bw, 20, 9) + C(X + bw / 2, Y - 9, 6); }
    else if (q === 'laundry') { const z = Math.min(25, h, (w - 4) / 2), X = x + w - z * 2 - 3, Y = y + h - z; s = R(X, Y, z, z, 3, hot('laundry')) + C(X + z / 2, Y + z / 2, z * .3, hot('laundry')) + R(X + z + 3, Y, z, z, 3, hot('laundry')) + C(X + z * 1.5 + 3, Y + z / 2, z * .3, hot('laundry')); }
    else if (q === 'supply') { const Y = y + h - 14; s = R(x, Y, w, 14, 1) + L(x + w / 3, Y, x + w / 3, Y + 14) + L(x + w * 2 / 3, Y, x + w * 2 / 3, Y + 14); }
    return s;
  }

  window.drawPlan = function (c, sel, narrow) {
    const B = window.BGC, all = B.rooms(c), VW = narrow ? 344 : 780, VH = narrow ? 470 : 372, k = .84 + .16 * (c.sqft - 600) / 4400;
    const W = (VW - 12) * k, H = (VH - 12) * k, X0 = (VW - W) / 2, Y0 = (VH - H) / 2, hall = narrow ? 26 : 32;
    const wt = { bed: 1.5, desk: 1.35, bath: 1, laundry: 1.1, supply: 1.1, dining: 1.4, reception: 1.4 };
    const rest = all.slice(2), rows = [[], []], sum = [0, 0];
    const seq = []; const bd = rest.filter((r) => /bed/.test(r.id)), ba = rest.filter((r) => /bath/.test(r.id)); while (bd.length || ba.length) { if (bd.length) seq.push(bd.shift()); if (ba.length) seq.push(ba.shift()); }
    seq.concat(rest.filter((r) => !/bed|bath/.test(r.id))).forEach((r) => { const i = sum[0] <= sum[1] ? 0 : 1; rows[i].push(r); sum[i] += wt[r.kind]; });
    const P = []; let hallR;
    if (narrow) {
      const top = Math.max(118, H * .3), lw = W * .57; P.push({ ...all[0], x: X0, y: Y0, w: lw, h: top, win: 't' }, { ...all[1], x: X0 + lw, y: Y0, w: W - lw, h: top, win: 't' });
      const cw = (W - hall) / 2, bh = H - top; hallR = [X0 + cw, Y0 + top, hall, bh];
      rows.forEach((rw, i) => { let y = Y0 + top; rw.forEach((r) => { const h = bh * wt[r.kind] / sum[i]; P.push({ ...r, x: i ? X0 + cw + hall : X0, y, w: cw, h, win: i ? 'r' : 'l', door: i ? 'l' : 'r' }); y += h; }); });
    } else {
      const lw = W * .33, lh = H * .57; P.push({ ...all[0], x: X0, y: Y0, w: lw, h: lh, win: 't' }, { ...all[1], x: X0, y: Y0 + lh, w: lw, h: H - lh, win: 'b' });
      const rh = (H - hall) / 2; hallR = [X0 + lw, Y0 + rh, W - lw, hall];
      rows.forEach((rw, i) => { let x = X0 + lw; rw.forEach((r) => { const w = (W - lw) * wt[r.kind] / sum[i]; P.push({ ...r, x, y: i ? Y0 + rh + hall : Y0, w, h: rh, win: i ? 'b' : 't', door: i ? 't' : 'b' }); x += w; }); });
    }
    const on = c.addons; let s = R(...hallR, 0, 'hall');
    s += P.map((r) => {
      const wide = r.w > r.h * 1.5 && !/living|kitchen/.test(r.id); let box = wide ? { x: r.x + r.w * .4, y: r.y + 7, w: r.w * .6 - (r.door === 'r' ? 24 : 9), h: r.h - 14 } : { x: r.x + 9, y: r.y + 27, w: r.w - 18, h: r.h - (r.door === 'b' ? 38 : 36) };
      return `<g class="room${r.id === sel ? ' sel' : ''}" data-room="${r.id}" role="button" tabindex="0" aria-pressed="${r.id === sel}" aria-label="${r.name}: show checklist">${R(r.x, r.y, r.w, r.h, 0, 'floor')}${on.includes('base') ? R(r.x + 5, r.y + 5, r.w - 10, r.h - 10, 1, 'trim') : ''}${furnish(r.kind, box, on)}<text x="${n(r.x + 8)}" y="${n(r.y + 19)}" style="font-size:${n(Math.min(12.5, (r.w - 13) / r.short.length * 1.9))}px">${r.short}</text></g>`;
    }).join('');
    s += P.map((r) => R(r.x, r.y, r.w, r.h, 0, 'wall')).join('') + R(X0, Y0, W, H, 0, 'outer');
    /* openings: living to kitchen, living to hall, front door, then one door per room */
    const lv = P[0];
    if (narrow) s += L(lv.x + lv.w, lv.y + lv.h * .4, lv.x + lv.w, lv.y + lv.h * .8, 'gap') + L(hallR[0] + 3, hallR[1], Math.min(hallR[0] + hall, lv.x + lv.w) - 3, hallR[1], 'gap') + L(X0, Y0 + lv.h * .55, X0, Y0 + lv.h * .55 + 26, 'gap out');
    else s += L(lv.x + lv.w * .35, lv.y + lv.h, lv.x + lv.w * .72, lv.y + lv.h, 'gap') + L(hallR[0], hallR[1] + 3, hallR[0], Math.min(hallR[1] + hall, lv.y + lv.h) - 3, 'gap') + L(X0, Y0 + lv.h * .5, X0, Y0 + lv.h * .5 + 30, 'gap out');
    P.forEach((r) => {
      const d = 19; if (r.door === 'b') s += L(r.x + 8, r.y + r.h, r.x + 8 + d, r.y + r.h, 'gap'); if (r.door === 't') s += L(r.x + r.w - 8 - d, r.y, r.x + r.w - 8, r.y, 'gap');
      if (r.door === 'r') s += L(r.x + r.w, r.y + r.h / 2 - 9, r.x + r.w, r.y + r.h / 2 + 9, 'gap'); if (r.door === 'l') s += L(r.x, r.y + r.h / 2 - 9, r.x, r.y + r.h / 2 + 9, 'gap');
      const wc = 'win' + (on.includes('windows') ? ' hot' : ''), m = .27;
      if (r.win === 't') s += L(r.x + r.w * m, r.y, r.x + r.w * (1 - m), r.y, wc); if (r.win === 'b') s += L(r.x + r.w * m, r.y + r.h, r.x + r.w * (1 - m), r.y + r.h, wc);
      if (r.win === 'l') s += L(r.x, r.y + r.h * m, r.x, r.y + r.h * (1 - m), wc); if (r.win === 'r') s += L(r.x + r.w, r.y + r.h * m, r.x + r.w, r.y + r.h * (1 - m), wc);
    });
    const q = P.find((r) => r.id === sel); if (q) s += R(q.x, q.y, q.w, q.h, 0, 'ring');
    return `<svg viewBox="0 0 ${VW} ${VH}" role="group" aria-label="Floor plan. Choose a room to see its checklist.">${s}</svg>`;
  };
})();
