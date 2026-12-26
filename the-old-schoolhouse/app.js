'use strict';
/* The Old Schoolhouse planner: static prototype. Data lives in localStorage only. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const KEY = 'osh1928-demo-v1';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const usd = (n) => '$' + Math.round(n).toLocaleString('en-US');
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const D = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const add = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return iso(d); };
const long = (s) => D(s).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
const med = (s) => D(s).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
const cap1 = (s) => s[0].toUpperCase() + s.slice(1);
const today = () => iso(new Date());
const LAST = () => { const a = '2028-12-31', b = add(today(), 730); return a > b ? a : b.slice(0, 7) + '-28'; }; // site: bookings accepted through December 2028

const EVENTS = { wedding: ['Wedding & Reception', 'rounds'], wine: ['Wine Country Dinner', 'harvest'], corporate: ['Corporate Retreat', 'classroom'], milestone: ['Milestone Celebration', 'rounds'] };
const SPACES = { ballroom: 'Historic Ballroom', garden: 'Grand Garden' };
const LAYOUTS = { rounds: 'Banquet Rounds', harvest: 'Long Harvest Tables', ceremony: 'Ceremony + Cocktail', classroom: 'Classroom / Retreat' };
const FLOW = ['New Inquiry', 'Tour Scheduled', 'Soft Hold', 'Deposit Paid', 'Confirmed'];
const TIMES = ['10:00 AM', '1:00 PM', '3:30 PM'];
const WANTS = { both: 'Tour and date hold', tour: 'Tour only', hold: 'Date hold only' };

/* a_ = rates through Dec 31, 2026. b_ = rates after. six_ = micro wedding and reception-only. All published on the venue's site except o_ options. */
const DEF = {
  a_peak_sat: 5800, a_peak_sun: 5000, a_peak_fri: 4800, a_peak_wk: 3800, a_off_sat: 4000, a_off_sun: 3500, a_off_fri: 3500, a_off_wk: 3000,
  b_peak_sat: 6200, b_peak_sun: 5000, b_peak_fri: 5000, b_peak_wk: 3800, b_off_sat: 4500, b_off_sun: 4000, b_off_fri: 4000, b_off_wk: 3000,
  six_sat: 3000, six_sun: 3000, six_fri: 2000, six_wk: 1500,
  retMode: 'flat', retFlat: 2000, retPct: 50, sec: 500, sixPct: 50, sixSec: 250,
  o_suites: 250, o_rehearsal: 900, o_vintage: 6, o_lights: 550, o_hour: 300, on_suites: 1, on_rehearsal: 1, on_vintage: 1, on_lights: 1, on_hour: 1,
};
const DAYS = { wk: 'Monday to Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };
const dow = (s) => ['sun', 'wk', 'wk', 'wk', 'wk', 'fri', 'sat'][D(s).getDay()];
const season = (s) => { const m = +s.slice(5, 7); return m >= 4 && m <= 10 ? 'peak' : 'off'; };
const rateKey = (s, pkg) => pkg === 'six' ? 'six_' + dow(s) : (s <= '2026-12-31' ? 'a_' : 'b_') + season(s) + '_' + dow(s);

/* ---------- state ---------- */
let S, mem = null;
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1 && Array.isArray(s.bookings) && s.over && s.rates) { s.rates = { ...DEF, ...s.rates }; return s; } } catch (e) { /* fall through to fresh data */ } return mem; }
function save() { mem = S; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('This browser is blocking storage, so changes last until you close the page.'); } }
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
function nth(ym, wd, n) { let d = D(ym + '-01'), c = 0; for (;;) { if (d.getDay() === wd && ++c === n) return iso(d); d.setDate(d.getDate() + 1); } }
function peakMonths() { const out = []; let d = D(add(today(), 75).slice(0, 7) + '-01'); while (out.length < 6) { const m = d.getMonth() + 1; if (m >= 5 && m <= 10) out.push(iso(d).slice(0, 7)); d.setMonth(d.getMonth() + 1); } return out; }
function seed() {
  const pm = peakMonths(), t = today(), over = {}, rates = { ...DEF };
  const mk = (o) => { const b = { per: 8, phone: '', notes: '', ownerNote: '', closed: false, sample: true, wait: false, tour: null, ...o }; b.est = estimate(b, rates, () => true); return b; };
  const A = (o) => ({ suites: false, rehearsal: false, vintage: false, lights: false, hours: 0, ...o });
  let t1 = add(t, 6); while ([0, 6].includes(D(t1).getDay())) t1 = add(t1, 1);
  const bookings = [
    mk({ id: 'OSH-7K2M', created: add(t, -1), type: 'wedding', space: 'ballroom', layout: 'rounds', guests: 112, date: nth(pm[1], 6, 2), pkg: 'full', adds: A({ lights: true, rehearsal: true }), want: 'both', tour: { date: add(t1, 1), time: TIMES[1] }, name: 'Tessa Lindqvist and Drew Amaro', email: 'tessa.drew@example.com', phone: '(503) 555-0142', notes: 'Ceremony in the garden if the weather holds. Two guests use wheelchairs.', status: 0 }),
    mk({ id: 'OSH-4HQX', created: add(t, -5), type: 'milestone', space: 'garden', layout: 'rounds', guests: 64, date: nth(pm[2], 0, 3), pkg: 'six', adds: A({ vintage: true }), want: 'tour', tour: { date: t1, time: TIMES[0] }, name: 'Marguerite Pell', email: 'mpell@example.com', phone: '(971) 555-0118', notes: 'A 60th birthday lunch with a string trio.', status: 1 }),
    mk({ id: 'OSH-9RT3', created: add(t, -12), type: 'wine', space: 'ballroom', layout: 'harvest', guests: 84, date: nth(pm[3], 5, 2), pkg: 'full', adds: A({ vintage: true, lights: true }), want: 'hold', name: 'Renn Castellano', email: 'renn@example.com', phone: '(503) 555-0167', notes: 'Six-course winemaker dinner. Caterer needs the kitchen from noon.', status: 2 }),
    mk({ id: 'OSH-2WDC', created: add(t, -30), type: 'corporate', space: 'ballroom', layout: 'classroom', guests: 48, date: nth(pm[0], 3, 2), pkg: 'full', adds: A({ lights: true, hours: 1 }), want: 'both', name: 'Hollis Accounting Group', email: 'events@example.com', phone: '(503) 555-0129', notes: 'Training day, then a garden social.', status: 3 }),
  ];
  const keep = new Set(bookings.flatMap((b) => [b.date, add(b.date, -1)])); keep.add(nth(pm[1], 6, 1)); keep.add(nth(pm[1], 5, 1)); keep.add(add(nth(pm[1], 6, 1), -1));
  for (let d = add(t, 1); d <= LAST(); d = add(d, 1)) {
    if (keep.has(d)) continue;
    const w = dow(d), pk = season(d) === 'peak', far = d > add(t, 420) ? .4 : 1, h = hash('osh' + d);
    const p = far * (w === 'sat' ? (pk ? .58 : .24) : w === 'wk' ? (pk ? .05 : .03) : (pk ? .27 : .1));
    if (h < p) over[d] = { s: 'booked', n: 'Booked' }; else if (h < p + (w === 'wk' ? .015 : .1) * far) over[d] = { s: 'held', n: 'Held' };
  }
  return { v: 1, over, rates, bookings };
}
const holdDates = (b) => b.adds.rehearsal ? [b.date, add(b.date, -1)] : [b.date];
function dateInfo(d, skip) {
  const b = S.bookings.find((x) => !x.closed && x.status >= 2 && x.id !== skip && holdDates(x).includes(d));
  if (b) return { s: b.status === 2 ? 'held' : 'booked', b };
  return S.over[d] ? { ...S.over[d] } : { s: 'open' };
}

/* ---------- pricing ---------- */
const sixName = (o) => o.type !== 'wedding' ? 'Six-hour private event' : o.guests <= 40 ? 'Micro wedding, six hours' : 'Reception only, six hours';
const pkgName = (o) => o.pkg === 'six' ? sixName(o) : 'Full day, 8 am to 11 pm';
const suitesIncluded = (o) => o.pkg === 'full' || o.type !== 'wedding' || o.guests <= 40;
const maxHours = (o) => o.pkg === 'full' ? 2 : 3;
function estimate(o, R, prevOpen = (d) => dateInfo(d).s === 'open' && d > today()) {
  const k = rateKey(o.date, o.pkg), base = R[k], L = [];
  L.push({ k: 'base', t: pkgName(o), n: o.type !== 'wedding' ? 'Sample, uses the wedding rate' : base === DEF[k] ? 'Published rate' : 'Venue rate', a: base });
  if (o.adds.suites && !suitesIncluded(o) && R.on_suites) L.push({ k: 'suites', t: 'Getting-ready suites', n: 'Sample price', a: R.o_suites });
  if (o.adds.rehearsal && R.on_rehearsal && prevOpen(add(o.date, -1))) L.push({ k: 'rehearsal', t: o.type === 'wedding' ? 'Rehearsal dinner block' : 'Evening-before dinner block', n: 'Sample price', a: R.o_rehearsal });
  if (o.adds.vintage && R.on_vintage) L.push({ k: 'vintage', t: 'Vintage tables and chairs', n: o.guests + ' guests at $' + R.o_vintage + ', sample', a: R.o_vintage * o.guests });
  if (o.adds.lights && R.on_lights) L.push({ k: 'lights', t: 'String lighting and A/V', n: 'Sample price', a: R.o_lights });
  const h = Math.min(o.adds.hours, maxHours(o));
  if (h && R.on_hour) L.push({ k: 'hours', t: o.pkg === 'full' ? 'Early arrival' : 'Extra time', n: h + (h > 1 ? ' hours' : ' hour') + ' at $' + R.o_hour + ', sample', a: h * R.o_hour });
  const total = L.reduce((s, x) => s + x.a, 0), six = o.pkg === 'six', pct = six ? R.sixPct : R.retMode === 'pct' ? R.retPct : null;
  let retainer = Math.min(total, pct == null ? R.retFlat : Math.round(base * pct) / 100);
  const sec = six ? R.sixSec : R.sec, due = add(o.date, -60), late = due <= today();
  if (late) retainer = total;
  return { lines: L, total, retainer, retNote: late ? 'full payment, event is within 60 days' : pct == null ? 'nonrefundable' : pct + '% of rental fee', sec, balance: total - retainer, due: late ? null : due };
}
const estRows = (e) => e.lines.map((l) => `<tr data-line="${l.k}"><th scope="row">${esc(l.t)}<small>${esc(l.n)}</small></th><td>${usd(l.a)}</td></tr>`).join('') + `<tr class="tot"><th scope="row">Estimate</th><td data-total>${usd(e.total)}</td></tr>`;
const payRows = (e) => `<tr data-pay="retainer"><th scope="row">Retainer at signing<small>${esc(cap1(e.retNote))}</small></th><td>${usd(e.retainer)}</td></tr><tr data-pay="sec"><th scope="row">Security deposit<small>Refundable, paid at signing</small></th><td>${usd(e.sec)}</td></tr>` + (e.due ? `<tr data-pay="balance"><th scope="row">Balance<small>Due ${med(e.due)}</small></th><td>${usd(e.balance)}</td></tr>` : '');

/* ---------- capacity and floor plan ---------- */
function capacity(o) {
  const g = o.guests, gar = o.space === 'garden', off = gar && o.date && season(o.date) === 'off' ? ' From November to March, plan an indoor backup.' : '';
  if (o.layout === 'classroom') return g > 120 ? { max: 120, l: 'bad', m: 'Classroom tables stop at 120 in this sample plan. Theater rows hold up to 180.', fix: ['layout', 'ceremony', 'Switch to rows'] } : { max: 120, l: off ? 'warn' : 'ok', m: 'Fits. ' + g + ' of 120 at classroom tables (sample limit).' + off };
  if (o.layout === 'ceremony') return { max: 180, l: off ? 'warn' : 'ok', m: 'Fits. ' + g + ' of 180 ' + (gar ? 'in the garden.' : 'for an indoor ceremony.') + off };
  if (gar) return { max: 200, l: off ? 'warn' : 'ok', m: 'Fits. ' + g + ' of 200 outdoors. A tent is a separate rental.' + off };
  if (g > 160) return { max: 160, l: 'bad', m: 'The ballroom seats up to 160 for dinner.', fix: ['space', 'garden', 'Move dinner to the garden'] };
  if (g === 160) return { max: 160, l: 'warn', m: 'This is the ballroom’s seated limit, with no room left for dancing.' };
  if (g >= 120) return { max: 160, l: 'warn', m: 'Fits. ' + g + ' of 160 seated. From 120 guests, dance space is limited.' };
  return { max: 160, l: 'ok', m: 'Fits. ' + g + ' of 160 seated, with a full dance floor.' };
}
function model(o) {
  const gar = o.space === 'garden', W = gar ? 98 : 76, H = 44, cp = capacity(o), n = Math.min(o.guests, cp.max), T = [], C = [], K = [];
  let dance = null;
  const share = (i, k) => Math.floor(n / k) + (i < n % k ? 1 : 0);
  if (o.layout === 'rounds') {
    const k = Math.ceil(n / o.per), cols = Math.ceil(k / 4), sx = gar || cols <= 4 ? 36 : 26.5;
    for (let c = 0, i = 0; c < cols; c++) { const m = Math.min(4, k - c * 4); for (let r = 0; r < m; r++, i++) { const x = sx + c * 9.5, y = 22 + (r - (m - 1) / 2) * 10.2, s = share(i, k); T.push({ r: 2.5, x, y, n: i + 1 }); for (let j = 0; j < s; j++) { const a = j / s * 2 * Math.PI; C.push([x + 3.65 * Math.cos(a), y + 3.65 * Math.sin(a), a * 180 / Math.PI]); } } }
    if (gar || n < 120) dance = [12, 18, 18]; else if (n < 160) dance = cols > 4 ? [10.6, 10, 16] : [13, 14, 14];
  } else if (o.layout === 'harvest') {
    const k = Math.ceil(n / 6), rows = k <= 4 ? 2 : k <= 9 ? 3 : k <= 16 ? 4 : 5, gap = rows > 4 ? 8 : 9.4; let i = 0;
    for (let r = 0; r < rows; r++) { const m = Math.floor(k / rows) + (r < k % rows ? 1 : 0), y = 22 + (r - (rows - 1) / 2) * gap; for (let c = 0; c < m; c++, i++) { const x = 34 + c * 6; T.push({ x, y: y - 1.25, w: 6, h: 2.5, n: i + 1 }); const s = share(i, k), top = Math.ceil(s / 2); for (let j = 0; j < s; j++) { const up = j < top, q = up ? top : s - top, p = up ? j : j - top; C.push([x + 6 * (p + .5) / q, y + (up ? -2.25 : 2.25), 90]); } } }
    if (gar || n < 120) dance = [12, 18, 18]; else if (n < 160) dance = [13, 14, 14];
  } else if (o.layout === 'ceremony') {
    const per = n <= 60 ? 10 : 14;
    for (let i = 0; i < n; i++) { const r = Math.floor(i / per), j = i % per, side = j % 2 ? 1 : -1; C.push([17 + r * 3, 22 + side * (3.5 + Math.floor(j / 2) * 2.3), 0]); }
    const m = Math.min(8, Math.max(2, Math.ceil(n / 24))), cols = m > 4 ? 2 : 1;
    for (let c = 0, i = 0; c < cols; c++) { const q = cols === 1 ? m : c ? Math.floor(m / 2) : Math.ceil(m / 2); for (let r = 0; r < q; r++, i++) K.push([gar ? 68 + c * 9 : 60 + c * 6, 22 + (r - (q - 1) / 2) * 9.6]); }
  } else {
    const k = Math.ceil(n / 3), ord = [1, 2, 0, 3], ys = [8, 14.2, 23.8, 30];
    for (let i = 0; i < k; i++) { const x = 15 + Math.floor(i / 4) * 5.4, y = ys[ord[i % 4]], s = share(i, k); T.push({ x, y, w: 2.2, h: 6, n: i + 1 }); for (let j = 0; j < s; j++) C.push([x + 3.3, y + 6 * (j + .5) / s, 0]); }
  }
  return { W, H, T, C, K, dance, cp, gar };
}
let uid = 0;
function draw(o, tall, fs) {
  const M = model(o), { W, H } = M, id = 'p' + ++uid, p = 2.4, f = (n) => +n.toFixed(2);
  const pt = (x, y) => tall ? [f(y), f(x)] : [f(x), f(y)];
  const R = (x, y, w, h, a) => { const q = pt(x, y); return `<rect x="${q[0]}" y="${q[1]}" width="${f(tall ? h : w)}" height="${f(tall ? w : h)}" ${a}/>`; };
  const O = (x, y, r, a) => { const q = pt(x, y); return `<circle cx="${q[0]}" cy="${q[1]}" r="${f(r)}" ${a}/>`; };
  const t = (x, y, s, rot, a = '') => { const q = pt(x, y); return `<text x="${q[0]}" y="${q[1]}" ${rot && !tall ? `transform="rotate(-90 ${q[0]} ${q[1]})"` : ''} text-anchor="middle" dominant-baseline="central" font-size="${fs}" fill="#27302e" ${a}>${s}</text>`; };
  let s = '';
  if (M.gar) {
    s += R(0, 0, W, H, 'fill="#dfe2c4"');
    const L = 2 * (W + H), g = ['#6f7c52', '#8a9466', '#56643f', '#a3a878'];
    for (let q = 0, i = 0; q < L; i++) { const h = hash('hedge' + i), r = 1.1 + h * 1.1; let x, y; if (q < W) { x = q; y = 0; } else if (q < W + H) { x = W; y = q - W; } else if (q < 2 * W + H) { x = 2 * W + H - q; y = H; } else { x = 0; y = L - q; } if (!(x === W && y > 16 && y < 28)) s += O(x, y, r, `fill="${g[i % 4]}"`); q += r * 1.5; }
    s += R(W - 2, 19, 4, 6, 'fill="#e9dfc8"');
  } else {
    s += `<defs><pattern id="${id}" width="${tall ? 1.6 : 9}" height="${tall ? 9 : 1.6}" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#f0e2c6"/><path d="${tall ? 'M0 0V9M0 4H1.6' : 'M0 0H9M4 0V1.6'}" stroke="#e0cda8" stroke-width=".14"/></pattern></defs>`;
    s += R(0, 0, W, H, `fill="url(#${id})" stroke="#27302e" stroke-width="1"`);
    for (let i = 0; i < 6; i++) for (const y of [-.5, H - .5]) s += R(12 + i * 10.4, y, 5, 1, 'fill="#fff" stroke="#27302e" stroke-width=".22"');
    s += R(W - .6, 19, 1.2, 6, 'fill="#fbf8f0"'); { const a = pt(W, 19), b = pt(W - 3, 19), c = pt(W, 25), d = pt(W - 3, 25), e = pt(W, 22); s += `<path d="M${a}L${b}A3 3 0 0 ${tall ? 1 : 0} ${e}M${c}L${d}A3 3 0 0 ${tall ? 0 : 1} ${e}" fill="none" stroke="#27302e" stroke-width=".2"/>`; }
  }
  // stage or arbor
  if (M.gar) { s += R(2.6, 14, 5.4, 16, 'fill="#fbf8f0" stroke="#27302e" stroke-width=".22"'); for (const y of [14, 30]) for (const x of [2.6, 8]) s += R(x - .5, y - .5, 1, 1, 'fill="#27302e"'); s += t(5.3, 22, 'Arbor', 1); }
  else { s += R(.5, 12, 8.5, 20, 'fill="#fbf8f0" stroke="#27302e" stroke-width=".25"'); for (const y of [12.6, 17, 27, 31.4]) s += O(9, y, .62, 'fill="#fff" stroke="#27302e" stroke-width=".22"'); s += R(1.6, 17, 2.6, 10, 'fill="#27302e"') + t(6.5, 22, 'DJ and stage', 1); }
  if (M.dance) { const [x, w, h] = M.dance, y = 22 - h / 2; s += '<g class="dance">' + R(x, y, w, h, 'fill="#e2b79d" stroke="#96432d" stroke-width=".35"'); for (let i = 0; i < w / 2; i++) for (let j = 0; j < h / 2; j++) if ((i + j) % 2) s += R(x + i * 2, y + j * 2, 2, 2, 'fill="#d8a487"'); s += t(x + w / 2, 22, w < 12 ? 'Dance' : 'Dance floor', 0, 'font-weight="600"') + '</g>'; }
  for (const [x, y, a] of M.C) { const q = pt(x, y), r = tall ? 90 - a : a; s += `<rect class="chair" x="${f(q[0] - .72)}" y="${f(q[1] - .72)}" width="1.44" height="1.44" rx=".35" fill="#fff" stroke="#4b554f" stroke-width=".2" transform="rotate(${f(r)} ${q[0]} ${q[1]})"/>`; }
  const tf = o.layout === 'classroom' ? 'fill="#c9b48d" stroke="#5a4a2c" stroke-width=".2"' : o.layout === 'harvest' ? 'fill="#b98a5c" stroke="#5f4022" stroke-width=".2"' : 'fill="#3b4530" stroke="#232a1c" stroke-width=".2"';
  for (const T of M.T) s += T.r ? '<g class="tbl">' + O(T.x, T.y, T.r, tf) + t(T.x, T.y, T.n, 0, 'style="fill:#fff"') + '</g>' : R(T.x, T.y, T.w, T.h, 'class="tbl" ' + tf);
  for (const [x, y] of M.K) s += O(x, y, 1.25, 'class="cock" fill="#3b4530" stroke="#232a1c" stroke-width=".2"');
  s += '<g class="barr">' + R(W - 5.6, 3.4, 2.6, 11, 'fill="#96432d"') + t(W - 4.3, 8.9, o.layout === 'classroom' ? 'Coffee' : 'Bar', 1, 'style="fill:#fff"') + '</g>';
  const vb = tall ? [H, W] : [W, H];
  return `<svg viewBox="${-p} ${-p} ${vb[0] + 2 * p} ${vb[1] + 2 * p}" role="img" aria-label="${esc(SPACES[o.space])}, ${esc(LAYOUTS[o.layout])}, ${M.C.length} chairs" font-family="Franklin, Arial, sans-serif">${s}</svg>`;
}
function tableText(o) { const M = model(o), n = M.T.length; return o.layout === 'ceremony' ? M.K.length + ' cocktail' : n + (o.layout === 'rounds' ? ' round' : ' six-foot') + (n > 1 && o.layout === 'rounds' ? 's' : ''); }
const danceText = (o) => { const d = model(o).dance; return d ? d[1] + ' × ' + d[2] + ' ft' : o.layout === 'rounds' || o.layout === 'harvest' ? 'No room' : 'Not in this layout'; };

/* ---------- customer view ---------- */
let c, month, doneId = null;
const mq = matchMedia('(max-width:700px)');
function freshCfg() { const d = nth(peakMonths()[1], 6, 1); c = { type: 'wedding', space: 'ballroom', layout: 'rounds', guests: 96, per: 8, date: d, pkg: 'full', adds: { suites: false, rehearsal: false, vintage: false, lights: true, hours: 0 }, want: 'both' }; month = d.slice(0, 7); }
const opt = (g, v, h) => `<button type="button" class="opt" data-g="${g}" data-v="${v}" id="${g}-${v}">${h}</button>`;
function keepFocus(fn) { const id = document.activeElement && document.activeElement.id; fn(); if (id) { const e = document.getElementById(id); if (e && e !== document.activeElement) e.focus({ preventScroll: true }); } }
function buildCustomer() {
  $('#events').innerHTML = Object.entries(EVENTS).map(([k, v]) => opt('type', k, esc(v[0]))).join('');
  $('#spaces').innerHTML = Object.entries(SPACES).map(([k, v]) => opt('space', k, `<img src="assets/${k}.jpg" alt="" width="640" height="430"><span>${v}</span>`)).join('');
  $('#layouts').innerHTML = Object.entries(LAYOUTS).map(([k, v]) => opt('layout', k, v)).join('');
  $('#pers').innerHTML = opt('per', 8, '8 guests') + opt('per', 10, '10 guests');
  $('#wants').innerHTML = Object.entries(WANTS).map(([k, v]) => opt('want', k, v)).join('');
  $('#packs').innerHTML = opt('pkg', 'full', '') + opt('pkg', 'six', '');
}
const ym = (m, n) => { const d = D(m + '-01'); d.setMonth(d.getMonth() + n); return iso(d).slice(0, 7); };
function calHTML(m, sel, cell, px) {
  const first = D(m + '-01'), n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), lo = today().slice(0, 7), hi = LAST().slice(0, 7);
  let h = `<div class="calhead"><b>${first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</b><div><button type="button" id="${px}prev" data-mon="-1" aria-label="Previous month" ${m <= lo ? 'disabled' : ''}>&larr;</button><button type="button" id="${px}next" data-mon="1" aria-label="Next month" ${m >= hi ? 'disabled' : ''}>&rarr;</button></div></div><table class="cal"><thead><tr>${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => '<th scope="col">' + d + '</th>').join('')}</tr></thead><tbody><tr>` + '<td></td>'.repeat(first.getDay());
  for (let i = 1; i <= n; i++) { const d = m + '-' + pad(i), past = d <= today() || d > LAST(), x = cell(d, past); if (i > 1 && D(d).getDay() === 0) h += '</tr><tr>'; h += `<td><button type="button" class="day ${past ? 'past' : x.s} ${d === sel ? 'sel' : ''}" id="${px}${d}" data-day="${d}" ${x.dis ? 'disabled' : ''} ${d === sel ? 'aria-current="date"' : ''} aria-label="${esc(long(d) + ', ' + x.l)}"><b>${i}</b><span>${esc(x.t)}</span></button></td>`; }
  return h + '</tr></tbody></table>';
}
function rateCard() {
  const y = c.date <= '2026-12-31' ? 'a_' : 'b_', six = c.pkg === 'six', on = rateKey(c.date, c.pkg), R = S.rates, td = (k) => `<td class="${k === on ? 'on' : ''}">${usd(R[k])}</td>`;
  const cap = (six ? 'Six-hour rates' : 'Full-day rates, events ' + (y === 'a_' ? 'through December 31, 2026' : 'after December 31, 2026')) + (c.type === 'wedding' ? '' : ' (wedding rates shown as samples)');
  return `<table class="rc"><caption>${cap}</caption><thead><tr><th scope="col">Day</th>${six ? '<th scope="col">All year</th>' : '<th scope="col">April to October</th><th scope="col">November to March</th>'}</tr></thead><tbody>${Object.keys(DAYS).map((d) => `<tr><th scope="row">${DAYS[d]}</th>${six ? td('six_' + d) : td(y + 'peak_' + d) + td(y + 'off_' + d)}</tr>`).join('')}</tbody></table>`;
}
function included() {
  const full = c.pkg === 'full', L = full ? ['ballroom, garden and orchard', 'two getting-ready suites', 'one-hour rehearsal before the day', 'standard tables and chairs, set up and taken down', 'on-site staff'] : ['ballroom, garden and orchard', ...(suitesIncluded(c) ? ['two getting-ready suites'] : []), 'catering kitchen', 'parking'];
  let h = '<p>Included: ' + L.join(', ') + '.</p>';
  if (!full && c.type === 'wedding' && c.guests > 40 && c.layout === 'ceremony') h += '<p class="cap warn" id="sixWarn">Above 40 guests, the six-hour package covers the reception only. Choose the full day to hold the ceremony here.</p>';
  return h;
}
function addsHTML() {
  const R = S.rates, prev = add(c.date, -1), pOpen = dateInfo(prev).s === 'open' && prev > today(), out = [];
  const row = (k, t, d, price, off) => out.push(`<div class="add ${off ? 'off' : ''}"><input type="checkbox" id="add-${k}" data-add="${k}" ${c.adds[k] && !off ? 'checked' : ''} ${off ? 'disabled' : ''}><label for="add-${k}"><b>${t}</b><small>${off || d}</small></label><span>${price}</span></div>`);
  if (suitesIncluded(c)) out.push('<div class="add"><span class="tick" aria-hidden="true">&#10003;</span><label><b>Getting-ready suites</b><small>Two private suites with bathrooms</small></label><span>Included</span></div>'); else if (R.on_suites) row('suites', 'Getting-ready suites', 'Two private suites with bathrooms', usd(R.o_suites));
  if (R.on_rehearsal) row('rehearsal', c.type === 'wedding' ? 'Rehearsal dinner block' : 'Evening-before dinner block', 'The evening before, ' + med(prev), usd(R.o_rehearsal), pOpen ? '' : 'Not available: ' + med(prev) + ' is taken');
  if (R.on_vintage) row('vintage', 'Vintage tables and chairs', 'In place of the standard set', '$' + R.o_vintage + ' a guest');
  if (R.on_lights) row('lights', 'String lighting and A/V', 'Lights, speaker and microphone', usd(R.o_lights));
  if (R.on_hour) { const h = Math.min(c.adds.hours, maxHours(c)); out.push(`<div class="add"><span></span><label><b>${c.pkg === 'full' ? 'Early arrival hours' : 'Extra hours'}</b><small>${c.pkg === 'full' ? 'Before 8 am' : 'Ends by 11 pm'}, $${R.o_hour} an hour</small></label><div class="step"><button type="button" id="hrDown" data-hr="-1" aria-label="Fewer hours" ${h ? '' : 'disabled'}>&minus;</button><output id="hrs">${h}</output><button type="button" id="hrUp" data-hr="1" aria-label="More hours" ${h < maxHours(c) ? '' : 'disabled'}>+</button></div></div>`); }
  return out.join('');
}
function tourDays(skip) { const out = []; for (let i = 1; i <= 28 && out.length < 12; i++) { const d = add(today(), i); if (dateInfo(d).s !== 'booked' && tourTimes(d, skip).length) out.push(d); } return out; }
const tourTimes = (d, skip) => TIMES.filter((t) => !S.bookings.some((b) => !b.closed && b.id !== skip && b.tour && b.tour.date === d && b.tour.time === t));
function fillTour() { const s = $('#tourDate'), v = s.value, ds = tourDays(); s.innerHTML = ds.map((d) => `<option value="${d}">${med(d)}</option>`).join(''); if (ds.includes(v)) s.value = v; const q = $('#tourTime'), w = q.value, ts = s.value ? tourTimes(s.value) : []; q.innerHTML = ts.map((t) => '<option>' + t + '</option>').join(''); if (ts.includes(w)) q.value = w; }
function render() { keepFocus(renderC); }
function renderC() {
  for (const b of $$('#customer [data-g]')) b.setAttribute('aria-pressed', String(c[b.dataset.g]) === b.dataset.v);
  $('#guests').value = c.guests; $('#gOut').textContent = c.guests; $('#perWrap').hidden = c.layout !== 'rounds';
  $('#planSvg').innerHTML = draw(c, mq.matches, mq.matches ? 2.4 : 1.5);
  const M = model(c), cp = M.cp, chairs = M.C.length;
  $('#facts').innerHTML = [['Tables', tableText(c)], ['Chairs', chairs], ['Dance floor', danceText(c)], [c.layout === 'classroom' ? 'Coffee and bar' : 'Bar', 'By the entrance'], ['Capacity', c.guests + ' of ' + cp.max]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('#cap').className = 'cap ' + cp.l; $('#cap').innerHTML = esc(cp.m) + (cp.fix ? ` <button type="button" id="fix">${cp.fix[2]}</button>` : '');
  const R = S.rates;
  $('#cal').innerHTML = calHTML(month, c.date, (d, past) => { const i = past ? { s: 'open' } : dateInfo(d), r = usd(R[rateKey(d, c.pkg)]); return past ? { s: 'past', t: '', l: 'not available', dis: 1 } : { s: i.s, t: i.s === 'booked' ? 'Booked' : i.s === 'held' ? 'Held' : r, l: i.s === 'open' ? 'open, ' + r : i.s, dis: i.s === 'booked' }; }, 'c');
  const st = dateInfo(c.date).s, e = estimate(c, R);
  $('#dateNote').innerHTML = `<b>${long(c.date)}</b> ` + (st === 'open' ? 'is open. ' + (c.pkg === 'six' ? 'Six hours' : 'The full day') + ' is ' + usd(R[rateKey(c.date, c.pkg)]) + '.' : st === 'held' ? 'is on hold for another party. You can still ask to be next in line.' : 'is booked. Choose another date.') + ' <button type="button" class="lnk" id="nextSat">Next open Saturday</button>';
  $('#rateCard').innerHTML = rateCard();
  $('#pkg-full').innerHTML = `<b>Full day</b><i>${usd(R[rateKey(c.date, 'full')])}</i><small>8 am to 11 pm, music off at 10 pm</small>`; $('#pkg-six').innerHTML = `<b>${sixName(c)}</b><i>${usd(R[rateKey(c.date, 'six')])}</i><small>${c.type === 'wedding' && c.guests <= 40 ? '40 guests or fewer' : 'Your choice of hours, 8 am to 11 pm'}</small>`;
  $('#included').innerHTML = included(); $('#adds').innerHTML = addsHTML();
  $('#estimate').innerHTML = `<h2 id="h-est">Sample estimate</h2><p>${esc(EVENTS[c.type][0])}, ${c.guests} guests<br>${med(c.date)}</p><table>${estRows(e)}</table><table class="pay">${payRows(e)}</table><a class="btn" href="#request">Request this date</a><button type="button" class="btn ghost" id="printC">Print event brief</button><p class="fine">The Old Schoolhouse confirms final terms and availability. The venue lists a 3% card fee, waived for check, cash or ACH.</p>`;
  $('#barLabel').textContent = med(c.date); $('#barTotal').textContent = usd(e.total);
  $('#tourRow').hidden = c.want === 'hold'; fillTour();
  $('#form').hidden = !!doneId; $('#done').hidden = !doneId;
}
function setErr(id, m) { $('#e-' + id).textContent = m; const i = $('#' + id); if (i) { m ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid'); i.setAttribute('aria-describedby', 'e-' + id); } }
function submit(ev) {
  ev.preventDefault(); S = load() || S;
  const v = (i) => $('#' + i).value.trim(), nm = v('name'), em = v('email'), ph = v('phone'), dg = ph.replace(/\D/g, '');
  setErr('name', nm ? '' : 'Enter your name.'); setErr('email', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em) ? '' : 'Enter an email address like name@example.com.'); setErr('phone', !ph || dg.length === 10 || (dg.length === 11 && dg[0] === '1') ? '' : 'Enter a 10-digit phone number.');
  const bad = $('#form [aria-invalid]'), st = dateInfo(c.date).s, cp = capacity(c), slot = c.want === 'hold' ? null : { date: v('tourDate'), time: v('tourTime') };
  let m = st === 'booked' ? 'That date is now booked. Choose another date above.' : cp.l === 'bad' ? cp.m + ' Change the layout, space or guest count first.' : slot && (!slot.date || !tourTimes(slot.date).includes(slot.time) || dateInfo(slot.date).s === 'booked') ? 'That tour time was just taken. Choose another.' : '';
  $('#e-form').textContent = m;
  if (bad) return bad.focus(); if (m) return render();
  const A = '23456789ABCDEFGHJKMNPQRSTVWXYZ'; let id; do { id = 'OSH-' + Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join(''); } while (S.bookings.some((b) => b.id === id));
  const e = estimate(c, S.rates), has = (k) => e.lines.some((l) => l.k === k);
  const adds = { suites: has('suites'), rehearsal: has('rehearsal'), vintage: has('vintage'), lights: has('lights'), hours: has('hours') ? Math.min(c.adds.hours, maxHours(c)) : 0 };
  const b = { id, created: today(), type: c.type, space: c.space, layout: c.layout, guests: c.guests, per: c.per, date: c.date, pkg: c.pkg, adds, want: c.want, tour: slot, name: nm, email: em, phone: ph, notes: v('notes'), ownerNote: '', status: 0, closed: false, wait: st === 'held', est: e };
  S.bookings.unshift(b); save(); doneId = id; oSel = id; resetFilters();
  $('#done').innerHTML = `<h3>Request saved</h3><p>Your reference</p><p class="ref" id="refId">${id}</p><p>${long(b.date)}, ${b.guests} guests. Estimate ${usd(e.total)}.${slot ? ' Tour asked for ' + med(slot.date) + ' at ' + slot.time + '.' : ''}</p><p>${b.wait ? 'This date is already on hold, so you are asking to be next in line.' : 'The date is not held until the venue confirms it.'}</p><button type="button" class="btn" id="printDone">Print event brief</button><a class="btn ghost" href="#owner">See it in the owner dashboard</a><button type="button" class="btn ghost" id="again">Start another</button>`;
  render(); $('#done').focus({ preventScroll: true }); $('#done').scrollIntoView({ block: 'center' });
}

/* ---------- printable brief ---------- */
function brief(b) {
  const e = b.est, own = !!b.id;
  $('#brief').innerHTML = `<header><div><h1>The Old Schoolhouse</h1><span>Event and tour brief</span></div><div>${own ? 'Reference <b>' + esc(b.id) + '</b>' : 'Draft, not yet requested'}<br>Printed ${med(today())}</div></header>` + draw(b, false, 1.7) +
    `<div class="g"><div><h2>Event</h2><dl><dt>Type</dt><dd>${esc(EVENTS[b.type][0])}</dd><dt>Date</dt><dd>${long(b.date)}</dd><dt>Guests</dt><dd>${b.guests}</dd><dt>Space</dt><dd>${SPACES[b.space]}</dd><dt>Layout</dt><dd>${LAYOUTS[b.layout]}: ${tableText(b)}, ${model(b).C.length} chairs</dd><dt>Dance floor</dt><dd>${danceText(b)}</dd>${b.tour ? `<dt>Tour</dt><dd>${med(b.tour.date)}, ${b.tour.time}</dd>` : ''}${b.name ? `<dt>Contact</dt><dd>${esc(b.name)}<br>${esc(b.email)}${b.phone ? '<br>' + esc(b.phone) : ''}</dd>` : ''}${b.notes ? `<dt>Notes</dt><dd>${esc(b.notes.slice(0, 400))}</dd>` : ''}</dl></div><div><h2>Sample estimate</h2><table>${estRows(e)}</table><h2>Payments</h2><table>${payRows(e)}</table></div></div><p class="fine">Sample estimate from a concept demo. Final rental terms and availability are confirmed by The Old Schoolhouse, 23945 NE North Valley Rd, Newberg, OR 97132, info@oldschoolhouse1928.com, (503) 369-0502.</p>`;
}
const draft = () => ({ ...c, est: estimate(c, S.rates), tour: null });
const printB = (b) => { brief(b); window.print(); };

/* ---------- owner view ---------- */
let tab = 'inq', oSel = null, oMonth, oDay = null, flt;
function resetFilters() { flt = { q: '', st: '', ty: '' }; } resetFilters();
const shown = () => S.bookings.filter((b) => (!flt.ty || b.type === flt.ty) && (flt.st === '' ? !b.closed : flt.st === 'x' ? b.closed : !b.closed && b.status === +flt.st) && [b.id, b.name, b.email, b.phone, EVENTS[b.type][0], b.notes, long(b.date), b.date].join(' ').toLowerCase().includes(flt.q.toLowerCase().trim()));
const stTag = (b) => `<span class="st s${b.closed ? 'x' : b.status}">${b.closed ? 'Closed' : FLOW[b.status]}</span>`;
function listHTML() { const L = shown(); return L.length ? L.map((b) => `<button type="button" class="inq" id="i-${b.id}" data-inq="${b.id}" aria-pressed="${b.id === oSel}"><b>${esc(b.name)}</b>${stTag(b)}<span>${esc(EVENTS[b.type][0])}, ${b.guests} guests<br>${med(b.date)}, ${LAYOUTS[b.layout]}<br>${b.id}${b.sample ? ', sample' : ''}</span><span class="amt">${usd(b.est.total)}</span></button>`).join('') : '<p class="empty">No inquiries match. <button type="button" class="lnk" id="clearF">Clear filters</button></p>'; }
function detHTML() {
  const b = S.bookings.find((x) => x.id === oSel); if (!b) return '<div class="det"><p>Choose an inquiry to see its plan and estimate.</p></div>';
  const tTimes = b.tour ? [...new Set([...tourTimes(b.tour.date, b.id), b.tour.time])].sort((x, y) => TIMES.indexOf(x) - TIMES.indexOf(y)) : TIMES;
  return `<div class="det" id="det"><h2>${esc(b.name)}</h2><p>${esc(EVENTS[b.type][0])} on ${long(b.date)}</p>
  <div class="flow" role="group" aria-label="Status">${FLOW.map((f, i) => `<button type="button" id="fl${i}" data-flow="${i}" class="${!b.closed && i < b.status ? 'past' : ''}" aria-pressed="${!b.closed && i === b.status}">${f}</button>`).join('')}</div>
  <p class="fine" id="calEffect">${b.closed ? 'Closed. The date is free. Choose a status to reopen.' : b.status < 2 ? 'The date stays open to customers until you place a hold.' : 'Customers see this date as ' + (b.status === 2 ? 'held' : 'booked') + '.'}${b.wait && b.status < 2 ? ' It was already on hold when they asked.' : ''}</p>
  <dl><dt>Reference</dt><dd>${b.id}, received ${med(b.created)}</dd><dt>Asked for</dt><dd>${WANTS[b.want]}</dd><dt>Email</dt><dd>${esc(b.email)}</dd>${b.phone ? '<dt>Phone</dt><dd>' + esc(b.phone) + '</dd>' : ''}<dt>Guests</dt><dd>${b.guests}, ${SPACES[b.space]}</dd><dt>Layout</dt><dd>${LAYOUTS[b.layout]}: ${tableText(b)}, ${model(b).C.length} chairs</dd>${b.notes ? '<dt>Notes</dt><dd>' + esc(b.notes) + '</dd>' : ''}</dl>
  <div class="row"><div class="f"><label for="tD">Tour day</label><input type="date" id="tD" min="${today()}" value="${b.tour ? b.tour.date : ''}"></div><div class="f"><label for="tT">Tour time</label><select id="tT">${tTimes.map((t) => `<option ${b.tour && b.tour.time === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>
  <div id="planO">${draw(b, false, 2.2)}</div>
  <table class="est-t">${estRows(b.est)}</table><h3>Payments</h3><table class="est-t">${payRows(b.est)}</table>
  <div class="f" style="margin-top:18px"><label for="oNote">Private note</label><textarea id="oNote" rows="2" maxlength="800">${esc(b.ownerNote)}</textarea></div>
  <div class="acts"><button type="button" class="btn sm" id="printO">Print event brief</button>${b.closed ? '' : '<button type="button" class="btn ghost sm" id="closeB">Close inquiry</button>'}</div></div>`;
}
function oCalHTML() {
  const tours = (d) => S.bookings.filter((b) => !b.closed && b.tour && b.tour.date === d), asks = (d) => S.bookings.filter((b) => !b.closed && b.status < 2 && b.date === d);
  const cal = calHTML(oMonth, oDay, (d, past) => { const i = dateInfo(d), t = i.b ? i.b.name : i.s !== 'open' ? (i.n || (i.s === 'held' ? 'Held' : 'Blocked')) : asks(d).length ? asks(d).length + (mq.matches ? ' new' : asks(d).length > 1 ? ' inquiries' : ' inquiry') : tours(d).length ? tours(d).length + (tours(d).length > 1 ? ' tours' : ' tour') : ''; return { s: i.s, t: past ? '' : t, l: past ? 'past' : i.s + (t ? ', ' + t : ''), dis: past }; }, 'o');
  let p = '<p>Choose a day to open, hold or block it.</p>';
  if (oDay) { const i = dateInfo(oDay), ask = asks(oDay), to = tours(oDay), lk = (b) => `<button type="button" class="lnk" data-go="${b.id}">${esc(b.name)}</button>`;
    p = `<h2>${long(oDay)}</h2><p id="dayState">${i.s === 'open' ? 'Open to customers at ' + usd(S.rates[rateKey(oDay, 'full')]) + ' for the full day.' : i.s === 'held' ? 'Held. Customers can ask to be next in line.' : 'Booked. Customers cannot choose it.'}</p>`;
    p += i.b ? `<p style="margin-top:14px">${i.s === 'held' ? 'Hold' : 'Booking'} for ${lk(i.b)}${i.b.date !== oDay ? ' (rehearsal dinner block)' : ''}. Change the status there to release the date.</p>` : `<div class="opts three">${[['open', 'Open'], ['held', 'Hold'], ['booked', 'Block']].map(([k, l]) => `<button type="button" class="opt" id="set-${k}" data-set="${k}" aria-pressed="${i.s === k}">${l}</button>`).join('')}</div>${i.s === 'open' ? '' : `<div class="f"><label for="dayN">Private label</label><input id="dayN" maxlength="60" value="${esc(i.n)}"></div>`}`;
    if (ask.length) p += '<h3>Asking for this date</h3><p>' + ask.map(lk).join('<br>') + '</p>'; if (to.length) p += '<h3>Tours</h3><p>' + to.map((b) => b.tour.time + ', ' + lk(b)).join('<br>') + '</p>'; }
  return `<div class="ocal"><div><div id="ocal">${cal}</div><div class="legend"><span><i class="k open"></i>Open</span><span><i class="k held"></i>Held</span><span><i class="k booked"></i>Booked or blocked</span></div></div><div class="dp" id="dp">${p}</div></div>`;
}
function ratesHTML() {
  const R = S.rates, inp = (k, l, pct) => `<span class="money ${pct ? 'pct' : ''}"><i>${pct ? '%' : '$'}</i><input inputmode="decimal" id="r-${k}" data-rate="${k}" aria-label="${esc(l)}" value="${R[k]}"></span>`;
  const full = (y, cap) => `<table><caption>${cap}</caption><thead><tr><th scope="col">Day</th><th scope="col">Apr to Oct</th><th scope="col">Nov to Mar</th></tr></thead>${Object.keys(DAYS).map((d) => `<tr><th scope="row">${DAYS[d]}</th><td>${inp(y + 'peak_' + d, cap + ', ' + DAYS[d] + ', April to October')}</td><td>${inp(y + 'off_' + d, cap + ', ' + DAYS[d] + ', November to March')}</td></tr>`).join('')}</table>`;
  const ad = [['suites', 'Getting-ready suites, reception-only package'], ['rehearsal', 'Rehearsal dinner block'], ['vintage', 'Vintage tables and chairs, per guest'], ['lights', 'String lighting and A/V'], ['hour', 'Extra or early hour']];
  return `<div class="rates">${full('b_', 'Full day, after Dec 31, 2026')}
  <table><caption>Options (sample prices)</caption><thead><tr><th scope="col">Offer</th><th scope="col">Option</th><th scope="col">Price</th></tr></thead>${ad.map(([k, l]) => `<tr><td style="padding-left:0"><input type="checkbox" id="on-${k}" data-on="${k}" aria-label="Offer ${l}" ${R['on_' + k] ? 'checked' : ''}></td><th scope="row">${l}</th><td style="width:130px">${inp('o_' + k, l)}</td></tr>`).join('')}</table>
  <table><caption>Six hours: micro wedding or reception</caption>${Object.keys(DAYS).map((d) => `<tr><th scope="row">${DAYS[d]}</th><td>${inp('six_' + d, 'Six hours, ' + DAYS[d])}</td></tr>`).join('')}</table>
  <table><caption>Payments at signing</caption><tr><th scope="row"><label for="retMode">Full-day retainer</label></th><td><select id="retMode"><option value="flat">Fixed amount</option><option value="pct" ${R.retMode === 'pct' ? 'selected' : ''}>Percent of rental fee</option></select></td></tr><tr><th scope="row">${R.retMode === 'pct' ? 'Retainer percent' : 'Retainer amount'}</th><td>${R.retMode === 'pct' ? inp('retPct', 'Retainer percent', 1) : inp('retFlat', 'Retainer amount')}</td></tr><tr><th scope="row">Full-day security deposit</th><td>${inp('sec', 'Full-day security deposit')}</td></tr><tr><th scope="row">Six-hour retainer</th><td>${inp('sixPct', 'Six-hour retainer percent', 1)}</td></tr><tr><th scope="row">Six-hour security deposit</th><td>${inp('sixSec', 'Six-hour security deposit')}</td></tr></table>
  ${today() <= '2026-12-31' ? full('a_', 'Full day, through Dec 31, 2026') : ''}
  <div><h3 style="margin-top:0">How changes apply</h3><p>New prices reach the customer page as soon as you leave a field. Inquiries you already have keep the estimate they were given.</p><button type="button" class="btn ghost sm" id="defRates" style="margin-top:14px">Restore starting rates</button></div></div>`;
}
function renderOwner() { keepFocus(() => {
  const act = S.bookings.filter((b) => !b.closed), sum = [['New inquiries', act.filter((b) => b.status === 0).length], ['Tours ahead', act.filter((b) => b.tour && b.tour.date >= today()).length], ['Dates on hold', act.filter((b) => b.status === 2).length], ['Signed estimates', usd(act.filter((b) => b.status >= 3).reduce((s, b) => s + b.est.total, 0))]];
  if (!oSel || !S.bookings.some((b) => b.id === oSel)) oSel = mq.matches ? null : S.bookings[0] && S.bookings[0].id;
  $('#owner').innerHTML = `<div class="ohead"><div><h1>${{ inq: 'Inquiries', cal: 'Venue calendar', rates: 'Rates and options' }[tab]}</h1><p>Owner view. The real version would sit behind a login.</p></div><div><button type="button" class="btn ghost sm" id="csv">Export CSV</button><button type="button" class="btn ghost sm" id="reset">Reset demo data</button></div></div>` +
    (tab === 'inq' ? `<dl class="sums">${sum.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><div class="pipe"><div><div class="filters"><input type="search" id="q" aria-label="Search inquiries" placeholder="Name, date or reference" value="${esc(flt.q)}"><select id="fSt" aria-label="Status"><option value="">All open</option>${FLOW.map((f, i) => `<option value="${i}" ${flt.st === String(i) ? 'selected' : ''}>${f}</option>`).join('')}<option value="x" ${flt.st === 'x' ? 'selected' : ''}>Closed</option></select><select id="fTy" aria-label="Event type"><option value="">All events</option>${Object.entries(EVENTS).map(([k, v]) => `<option value="${k}" ${flt.ty === k ? 'selected' : ''}>${esc(v[0])}</option>`).join('')}</select></div><div id="list">${listHTML()}</div></div><div id="detWrap">${detHTML()}</div></div>` : tab === 'cal' ? oCalHTML() : ratesHTML());
  nav();
}); }
function setStatus(b, i) {
  if (i === 1 && !b.tour) return toast('Set a tour day first.');
  if (i >= 2) for (const d of holdDates(b)) { const x = dateInfo(d, b.id); if (x.b) return toast(med(d) + ' is already taken by ' + x.b.name + '.'); if (x.s === 'booked') return toast(med(d) + ' is blocked on the calendar. Open it first.'); }
  if (i >= 2) for (const d of holdDates(b)) delete S.over[d];
  b.status = i; b.closed = false; save(); renderOwner(); toast(b.name + ': ' + FLOW[i]);
}
function csv() {
  const q = (v) => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  const rows = [['Reference', 'Status', 'Received', 'Name', 'Email', 'Phone', 'Event', 'Event date', 'Guests', 'Space', 'Layout', 'Rental', 'Options', 'Tour', 'Estimate', 'Retainer', 'Security deposit', 'Balance', 'Balance due', 'Notes']].concat((tab === 'inq' ? shown() : S.bookings).map((b) => [b.id, b.closed ? 'Closed' : FLOW[b.status], b.created, b.name, b.email, b.phone, EVENTS[b.type][0], b.date, b.guests, SPACES[b.space], LAYOUTS[b.layout], b.est.lines[0].t, b.est.lines.slice(1).map((l) => l.t).join('; '), b.tour ? b.tour.date + ' ' + b.tour.time : '', b.est.total, b.est.retainer, b.est.sec, b.est.balance, b.est.due || '', b.notes]));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = 'old-schoolhouse-inquiries-' + today() + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3200); }

/* ---------- routing and events ---------- */
const isOwner = () => location.hash === '#owner';
function nav() { $('#nav').innerHTML = isOwner() ? [['inq', 'Inquiries'], ['cal', 'Calendar'], ['rates', 'Rates']].map(([k, l]) => `<button type="button" id="tab-${k}" data-tab="${k}" ${tab === k ? 'aria-current="page"' : ''}>${l}</button>`).join('') + '<a class="sw" href="#plan" id="toCust">Customer view</a>' : '<a href="#plan">Layout</a><a href="#dates">Dates</a><a href="#request">Tour</a><a class="sw" href="#owner" id="toOwner">Owner dashboard</a>'; }
let was = null;
function route() { const o = isOwner(); $('#owner').hidden = !o; $('#customer').hidden = o; if (o) { renderOwner(); if (was !== o) window.scrollTo(0, 0); } else { nav(); render(); const h = location.hash.slice(1), e = h && document.getElementById(h); if (e && was !== o) e.scrollIntoView(); } was = o; }
$('#customer').addEventListener('click', (ev) => {
  const t = ev.target.closest('button'); if (!t) return; const d = t.dataset;
  if (d.g) { c[d.g] = d.g === 'per' ? +d.v : d.v; if (d.g === 'type') c.layout = EVENTS[d.v][1]; }
  else if (d.mon) month = ym(month, +d.mon); else if (d.day) c.date = d.day;
  else if (d.hr) c.adds.hours = Math.max(0, Math.min(maxHours(c), Math.min(c.adds.hours, maxHours(c)) + +d.hr));
  else if (t.id === 'fix') { const f = capacity(c).fix; c[f[0]] = f[1]; }
  else if (t.id === 'nextSat') { let x = add(c.date, 1); while (x <= LAST() && !(dow(x) === 'sat' && dateInfo(x).s === 'open')) x = add(x, 1); if (x > LAST()) return toast('No later Saturdays are open.'); c.date = x; month = x.slice(0, 7); }
  else if (t.id === 'printC') return printB(draft()); else if (t.id === 'printDone') return printB(S.bookings.find((b) => b.id === doneId) || draft());
  else if (t.id === 'again') { doneId = null; $('#form').reset(); render(); return $('#h-plan').scrollIntoView(); } else return;
  $('#e-form').textContent = ''; render();
});
$('#guests').addEventListener('input', (e) => { c.guests = +e.target.value; render(); });
$('#customer').addEventListener('change', (e) => { if (e.target.dataset.add) { c.adds[e.target.dataset.add] = e.target.checked; render(); } else if (e.target.id === 'tourDate') fillTour(); });
$('#form').addEventListener('submit', submit);
$('#nav').addEventListener('click', (e) => { const t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; renderOwner(); window.scrollTo(0, 0); } });
$('#owner').addEventListener('click', (ev) => {
  const t = ev.target.closest('button'); if (!t) return; const d = t.dataset, b = S.bookings.find((x) => x.id === oSel);
  if (d.inq) { oSel = d.inq; renderOwner(); if (matchMedia('(max-width:980px)').matches) $('#det').scrollIntoView(); }
  else if (d.flow) setStatus(b, +d.flow); else if (d.mon) { oMonth = ym(oMonth, +d.mon); renderOwner(); } else if (d.day) { oDay = d.day; renderOwner(); }
  else if (d.go) { oSel = d.go; tab = 'inq'; resetFilters(); renderOwner(); window.scrollTo(0, 0); }
  else if (d.set) { if (d.set === 'open') delete S.over[oDay]; else S.over[oDay] = { s: d.set, n: (S.over[oDay] || {}).n && !/^(Booked|Held)$/.test(S.over[oDay].n) ? S.over[oDay].n : '' }; save(); renderOwner(); toast(med(oDay) + ' is now ' + { open: 'open', held: 'on hold', booked: 'blocked' }[d.set] + '.'); }
  else if (t.id === 'closeB') { b.closed = true; save(); renderOwner(); toast('Closed. The date is free again.'); } else if (t.id === 'printO') printB(b);
  else if (t.id === 'csv') csv(); else if (t.id === 'clearF') { resetFilters(); renderOwner(); }
  else if (t.id === 'defRates') { S.rates = { ...DEF }; save(); renderOwner(); toast('Starting rates restored.'); }
  else if (t.id === 'reset') { if (!confirm('Replace everything in this demo with the four sample inquiries and starting rates?')) return; S = seed(); save(); freshCfg(); doneId = null; $('#form').reset(); oSel = null; oDay = null; oMonth = c.date.slice(0, 7); resetFilters(); renderOwner(); toast('Demo data reset.'); }
});
$('#owner').addEventListener('input', (e) => { if (e.target.id === 'q') { flt.q = e.target.value; $('#list').innerHTML = listHTML(); } else if (e.target.id === 'oNote') { const b = S.bookings.find((x) => x.id === oSel); b.ownerNote = e.target.value; save(); } });
$('#owner').addEventListener('change', (e) => {
  const t = e.target, b = S.bookings.find((x) => x.id === oSel);
  if (t.dataset.rate) { const k = t.dataset.rate, n = Number(t.value.replace(/[$,%\s]/g, '')), max = /Pct$/.test(k) ? 100 : 99999; if (t.value.trim() === '' || !isFinite(n) || n < 0 || n > max) { t.value = S.rates[k]; return toast('Enter a number from 0 to ' + max.toLocaleString('en-US') + '.'); } S.rates[k] = Math.round(n * 100) / 100; t.value = S.rates[k]; save(); toast('Saved. The customer page now uses it.'); }
  else if (t.dataset.on) { S.rates['on_' + t.dataset.on] = t.checked ? 1 : 0; save(); toast(t.checked ? 'Option shown to customers.' : 'Option hidden from customers.'); }
  else if (t.id === 'retMode') { S.rates.retMode = t.value; save(); renderOwner(); }
  else if (t.id === 'fSt') { flt.st = t.value; $('#list').innerHTML = listHTML(); } else if (t.id === 'fTy') { flt.ty = t.value; $('#list').innerHTML = listHTML(); }
  else if (t.id === 'dayN') { S.over[oDay].n = t.value.trim(); save(); renderOwner(); }
  else if (t.id === 'tD' || t.id === 'tT') { const d = $('#tD').value; if (!d) { b.tour = null; save(); return renderOwner(); } const free = tourTimes(d, b.id), w = $('#tT').value; if (d < today()) { toast('Choose a tour day from today on.'); return renderOwner(); } if (dateInfo(d).s === 'booked') { toast('An event has the property that day. Choose another tour day.'); return renderOwner(); } if (!free.length) { toast('Every tour time that day is taken.'); return renderOwner(); } b.tour = { date: d, time: free.includes(w) ? w : free[0] }; save(); renderOwner(); toast('Tour set for ' + med(d) + ' at ' + b.tour.time + '.'); }
});
window.addEventListener('hashchange', route);
window.addEventListener('storage', (e) => { if (e.key !== KEY && e.key !== null) return; S = load() || seed(); isOwner() ? renderOwner() : render(); });
window.addEventListener('beforeprint', () => { if (!$('#brief').innerHTML) brief(isOwner() ? S.bookings.find((b) => b.id === oSel) || S.bookings[0] || draft() : draft()); });
window.addEventListener('afterprint', () => { $('#brief').innerHTML = ''; });
mq.addEventListener('change', () => { if (!isOwner()) render(); });

S = load(); if (!S) { S = seed(); save(); }
freshCfg(); while (dateInfo(c.date).s !== 'open') c.date = add(c.date, 7); month = oMonth = c.date.slice(0, 7);
oDay = S.bookings[0] ? S.bookings[0].date : null; if (oDay) oMonth = oDay.slice(0, 7);
buildCustomer(); route();
