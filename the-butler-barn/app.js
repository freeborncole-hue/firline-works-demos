(() => {
'use strict';
/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const usd = (n) => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const D = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const addD = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return iso(d); };
const dow = (s) => D(s).getDay();
const fmt = (s, o = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) => D(s).toLocaleDateString('en-US', o);
const short = (s) => fmt(s, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
const today = () => iso(new Date());
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
// Replace markup without losing keyboard focus
function swap(el, html) {
  const a = document.activeElement, k = a && el.contains(a) ? a.getAttribute('data-f') : null;
  el.innerHTML = html;
  if (k) { const n = el.querySelector('[data-f="' + CSS.escape(k) + '"]'); if (n) n.focus({ preventScroll: true }); }
}
let tt; const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 4200); };

/* ---------- data ---------- */
const TYPES = {
  weekend: { n: 'Full weekend wedding', d: 'Friday noon to Sunday noon', wed: 1 },
  single: { n: 'Single-day wedding', d: 'Sunday to Thursday, noon to midnight', wed: 1 },
  reception: { n: 'Reception or rehearsal', d: 'Dinner and dancing in the Butler Barn' },
  gathering: { n: 'Corporate or farm gathering', d: 'Company days, fundraisers and parties' } };
const SETTINGS = {
  butler: { n: 'In front of the Butler Barn', d: 'The historic brown barn, over 100 years old', img: 'butler-barn' },
  hoffman: { n: 'In front of the Hoffman Barn', d: 'The white 2015 barn and its front patio', img: 'hoffman-barn' },
  field: { n: 'Beside the berry fields', d: 'Pews and chairs facing the rows', img: 'field' },
  none: { n: 'No ceremony', d: 'Reception or gathering only' } };
const ADDS = {
  guesthouse: { n: 'Guesthouse suite', d: 'Getting-ready space in the farmhouse. Daytime use only.' },
  loft: { n: 'Butler Barn loft', d: 'A second getting-ready room for the groom’s party' },
  tent: { n: 'Courtyard tent', d: 'Covers tables that spill out of the barn' },
  sound: { n: 'String lights and acoustic sound', d: 'Barn lighting, two speakers and a microphone' },
  decor: { n: 'Decor collection', d: 'Pick from the farm’s rental decor' },
  photo: { n: 'Berry field photo session', d: 'One hour in the rows before sunset' } };
const CHAIRS = { own: 'Bring our own', white: 'White chairs', cross: 'Cross-back chairs' };
const LAYOUTS = { long: { n: 'Long farm tables', per: 8, max: 160, min: 112 }, round: { n: 'Round banquet', per: 8, max: 160, min: 112 }, cocktail: { n: 'Cocktail lounge', per: 6, max: 240, min: 120 } };
const DAYS = { sat: 'Saturday', fri: 'Friday', sun: 'Sunday', mid: 'Monday to Thursday' };
const STATUS = ['New Inquiry', 'Tour Scheduled', 'Proposal Sent', 'Booked', 'Archived'];
const SHEET = { base: { weekend: 7800, single: 5200, reception: 3400, gathering: 2800 }, adj: { off: -20, fri: -10, sun: -10, mid: -20 }, incl: 100, extra: 12, add: { field: 650, guesthouse: 350, loft: 250, tent: 1850, sound: 950, decor: 450, photo: 300, white: 5, cross: 11 }, dep: 50, balDays: 30, cap: { long: 144, round: 128, cocktail: 192 }, dayRule: true };
const isWed = (t) => !!TYPES[t].wed;
const seasonOf = (s) => { const m = +s.slice(5, 7); return m >= 5 && m <= 9 ? 'peak' : 'off'; };
const dayOf = (s) => ['sun', 'mid', 'mid', 'mid', 'mid', 'fri', 'sat'][dow(s)];
const daysFor = (t) => t === 'weekend' ? ['sat', 'fri'] : t === 'single' && S.sheet.dayRule ? ['sun', 'mid'] : ['sat', 'fri', 'sun', 'mid'];
const seasonYear = () => { const d = new Date(); return d.getMonth() >= 3 ? d.getFullYear() + 1 : d.getFullYear(); };
const nth = (y, m, wd, n) => { let d = new Date(y, m - 1, 1, 12), c = 0; for (;;) { if (d.getDay() === wd && ++c === n) return iso(d); d.setDate(d.getDate() + 1); } };

function newCfg(o = {}) { return { type: 'weekend', guests: 120, season: 'peak', day: 'sat', date: null, setting: 'butler', layout: 'long', chairs: 'white', add: { sound: true }, labels: {}, ...o }; }
function estimate(c, s) {
  const L = [], b = s.base[c.type], g = c.guests, put = (k, label, detail, amt) => L.push({ k, label, detail, amt });
  put('base', TYPES[c.type].n, 'Up to ' + s.incl + ' guests', b);
  if (c.season === 'off' && s.adj.off) put('off', 'October to April rate', s.adj.off + '% of base', Math.round(b * s.adj.off / 100));
  if (c.day !== 'sat' && s.adj[c.day]) put('day', DAYS[c.day] + ' rate', s.adj[c.day] + '% of base', Math.round(b * s.adj[c.day] / 100));
  if (g > s.incl) put('extra', 'Guests above ' + s.incl, (g - s.incl) + ' × ' + usd(s.extra), (g - s.incl) * s.extra);
  if (c.setting === 'field') put('field', 'Berry field ceremony setup', '', s.add.field);
  if (isWed(c.type)) put('guesthouse', 'Guesthouse suite', 'Included with weddings', 0);
  for (const k in ADDS) if (c.add[k] && !(k === 'guesthouse' && isWed(c.type))) put(k, ADDS[k].n, '', s.add[k]);
  if (c.chairs !== 'own') put('chairs', CHAIRS[c.chairs], g + ' × ' + usd(s.add[c.chairs]), g * s.add[c.chairs]);
  return L;
}
const sum = (L) => L.reduce((a, l) => a + (+l.amt || 0), 0);
const split = (total, pct) => { const d = Math.round(total * pct) / 100; return { dep: d, bal: Math.round((total - d) * 100) / 100 }; };

/* ---------- store ---------- */
const KEY = 'butler-barn-demo-v1', DKEY = 'butler-barn-draft-v1'; let S, memo = false;
function seed() {
  const y = seasonYear(), sheet = structuredClone(SHEET), ago = (h) => new Date(Date.now() - h * 36e5).toISOString();
  const mk = (o, cfg, extra) => { const c = newCfg(cfg); c.season = seasonOf(c.date); c.day = dayOf(c.date); const lines = estimate(c, sheet); return { sample: true, partner: '', phone: '', msg: '', kind: 'both', tour: null, notes: '', dep: 50, balDays: 30, cfg: c, lines, log: [{ t: o.at, m: 'Inquiry received' }], ...o, ...extra }; };
  const soon = (n) => { let d = addD(today(), n); while ([0, 5, 6].includes(dow(d))) d = addD(d, 1); return d; };
  const inq = [
    mk({ id: 'BB-SMP-101', at: ago(5), name: 'Maren Holloway', partner: 'Theo Brandt', email: 'maren@example.com', phone: '(503) 555-0142', status: 'New Inquiry', msg: 'We would love to use the church pews. Is there room for a small string trio?' }, { type: 'weekend', guests: 140, date: nth(y, 8, 6, 2), setting: 'butler', layout: 'long', chairs: 'cross', add: { sound: true, photo: true }, labels: { b10: 'Trio' } }),
    mk({ id: 'BB-SMP-102', at: ago(52), name: 'Priya Castellan', partner: 'Jonah Reyes', email: 'priya@example.com', phone: '(503) 555-0167', status: 'Tour Scheduled', tour: { date: soon(9), time: '1:00 PM' }, notes: 'Wants to compare both barns in afternoon light.' }, { type: 'single', guests: 85, date: nth(y, 6, 0, 3), setting: 'hoffman', layout: 'round', chairs: 'white', add: { photo: true } }),
    mk({ id: 'BB-SMP-103', at: ago(120), name: 'Dale Whitcombe', partner: 'Sample Nursery Co-op', email: 'dale@example.com', phone: '(503) 555-0119', status: 'Proposal Sent', kind: 'proposal', msg: 'Annual team supper for growers and families.' }, { type: 'gathering', guests: 60, date: nth(y, 9, 4, 3), setting: 'none', layout: 'cocktail', chairs: 'own', add: { sound: true, decor: true } }),
    mk({ id: 'BB-SMP-104', at: ago(400), name: 'Elise Nakamura', partner: 'Sam Porter', email: 'elise@example.com', phone: '(503) 555-0181', status: 'Booked', kind: 'proposal', notes: 'Caterer needs the Hoffman Barn cooler from Friday afternoon.' }, { type: 'weekend', guests: 180, date: nth(y, 7, 6, 3), setting: 'field', layout: 'round', chairs: 'white', add: { tent: true, sound: true, loft: true } }) ];
  const hold = nth(y, 6, 6, 2), close = nth(y, 7, 6, 1);
  return { v: 1, sheet, inq, blocks: { [hold]: { t: 'hold', note: 'Sample hold' }, [close]: { t: 'closed', note: 'Sample: U-Pick weekend' }, [addD(close, 1)]: { t: 'closed', note: 'Sample: U-Pick weekend' } } };
}
function load() { try { const r = JSON.parse(localStorage.getItem(KEY)); if (r && r.v === 1 && Array.isArray(r.inq) && r.sheet) return r; } catch (e) {} return null; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { if (!memo) toast('This browser is blocking storage, so changes will be lost when you close the page.'); memo = true; } }
S = load(); if (!S) { S = seed(); save(); }

/* ---------- availability ---------- */
const span = (t, d) => t === 'weekend' ? (dow(d) === 5 ? [d, addD(d, 1), addD(d, 2)] : [addD(d, -1), d, addD(d, 1)]) : [d];
function busy(d, except) {
  const q = S.inq.find((i) => i.status === 'Booked' && i.id !== except && span(i.cfg.type, i.cfg.date).includes(d));
  if (q) return { t: 'booked', q }; return S.blocks[d] || null;
}
function free(t, d) { return !!d && d > today() && daysFor(t).includes(dayOf(d)) && span(t, d).every((x) => x > today() && !busy(x)); }

// Sunset for Scholls, Oregon (NOAA almanac method)
function sunset(s) {
  const r = Math.PI / 180, d = D(s), N = Math.round((d - new Date(d.getFullYear(), 0, 0, 12)) / 864e5), lh = -122.93 / 15, t = N + (18 - lh) / 24, M = .9856 * t - 3.289;
  const L = (M + 1.916 * Math.sin(M * r) + .02 * Math.sin(2 * M * r) + 282.634 + 720) % 360; let RA = (Math.atan(.91764 * Math.tan(L * r)) / r + 360) % 360; RA = (RA + Math.floor(L / 90) * 90 - Math.floor(RA / 90) * 90) / 15;
  const sd = .39782 * Math.sin(L * r), cd = Math.cos(Math.asin(sd)), H = Math.acos((Math.cos(90.833 * r) - sd * Math.sin(45.4 * r)) / (cd * Math.cos(45.4 * r))) / r / 15;
  const y = d.getFullYear(), dst = s >= nth(y, 3, 0, 2) && s < nth(y, 11, 0, 1), T = ((H + RA - .06571 * t - 6.622 - lh - (dst ? 7 : 8)) % 24 + 24) % 24; return Math.round(T * 60);
}
const clock = (m) => { const h = Math.floor(m / 60) % 24; return (h % 12 || 12) + ':' + pad(m % 60) + (h < 12 ? ' AM' : ' PM'); };

/* ---------- floor plan ---------- */
function planData(c, s) {
  const L = LAYOUTS[c.layout], cap = Math.min(L.max, Math.max(L.min, +s.cap[c.layout] || L.min)), g = c.guests, inG = Math.min(g, cap), outG = g - inG;
  return { per: L.per, cap, inG, outG, inT: Math.ceil(inG / L.per), outT: Math.ceil(outG / L.per) };
}
function slots(lay, w, h, area) {
  const o = [], yard = area === 'c';
  const P = lay === 'long' ? { px: 112, xs: 5, x0: 71, ys: [50, 124, 396, 470] } : lay === 'round' ? { px: 116, xs: 5, x0: 63, ys: [54, 144, 376, 466] } : { px: 70, xs: 8, x0: 50, ys: [40, 98, 156, 364, 422, 480] };
  if (yard) { const [px, py] = lay === 'long' ? [110, 72] : lay === 'round' ? [108, 82] : [72, 62], n = Math.floor(w / px), m = Math.floor((h - 20) / py); P.px = px; P.xs = n; P.x0 = (w - (n - 1) * px) / 2; P.ys = Array.from({ length: m }, (_, i) => 20 + py / 2 + i * py); }
  P.ys.forEach((y) => { for (let i = 0; i < P.xs; i++) o.push({ k: area + o.length, x: P.x0 + i * P.px, y }); });
  return o;
}
function pick(all, n, cx, cy) { return all.map((s) => ({ ...s, r: Math.abs(s.y - cy) * 3 + Math.abs(s.x - cx) })).sort((a, b) => a.r - b.r).slice(0, n).sort((a, b) => a.y - b.y || a.x - b.x); }
const dot = (x, y, r = 5) => '<circle class="seat" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r + '"/>';
function table(lay, sl, n, num, label, live, sel) {
  let g = '', seats = '';
  if (lay === 'long') { const up = Math.ceil(n / 2); for (let i = 0; i < n; i++) { const r = i < up, m = r ? up : n - up, j = r ? i : i - up; seats += dot((j - (m - 1) / 2) * 23, r ? -22 : 22); } g = '<rect class="tab" x="-48" y="-14" width="96" height="28" rx="2"/>'; }
  else if (lay === 'round') { for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI - Math.PI / 2; seats += dot(Math.cos(a) * 34, Math.sin(a) * 34); } g = '<circle class="tab" r="25"/>'; }
  else { for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI; seats += dot(Math.cos(a) * 21, Math.sin(a) * 21, 4.5); } g = '<circle class="tab" r="13"/>'; }
  const t = label ? esc(label.length > 9 ? label.slice(0, 8) + '…' : label) : num;
  return '<g class="tb' + (sel ? ' sel' : '') + (label ? ' named' : '') + '" transform="translate(' + sl.x + ' ' + sl.y + ')"' + (live ? ' role="button" tabindex="0" data-a="table" data-v="' + sl.k + '" data-num="' + num + '" data-f="t-' + sl.k + '" aria-label="Table ' + num + (label ? ', ' + esc(label) : '') + ', ' + plural(n, 'seat') + '"' : '') + '>' + seats + g + '<text class="' + (label ? 'nm' : '') + (lay === 'cocktail' ? ' sm' : '') + '" y="' + (lay === 'cocktail' ? 5 : 6) + '">' + t + '</text></g>';
}
const share = (g, t, i) => Math.floor(g / t) + (i < g % t ? 1 : 0);
function planSVG(c, s, o = {}) {
  const p = planData(c, s), tall = o.tall, W = tall ? 630 : 1000, cx = tall ? 20 : 650, cy = tall ? 620 : 50, cw = tall ? 590 : 330, ch = tall ? 380 : 520, H = tall ? 1020 : 620, live = o.live;
  let n = 0, b = '', y = '';
  pick(slots(c.layout, 590, 520, 'b'), p.inT, 295, 260).forEach((sl, i) => { n++; b += table(c.layout, sl, share(p.inG, p.inT, i), n, c.labels[sl.k], live, o.sel === sl.k); });
  pick(slots(c.layout, cw, ch, 'c'), p.outT, cw / 2, 0).forEach((sl, i) => { n++; y += table(c.layout, sl, share(p.outG, p.outT, i), n, c.labels[sl.k], live, o.sel === sl.k); });
  let bulbs = ''; if (c.add.sound) for (const [a, z] of [[10, 10], [510, 510]]) for (let x = 14; x <= 580; x += 27) bulbs += '<circle class="bulb" cx="' + x + '" cy="' + (a + Math.abs(Math.sin(x / 60)) * (a < 100 ? 2 : -2)).toFixed(1) + '" r="3.4"/>';
  const fac = '<g transform="translate(20 50)"><rect class="barn" width="590" height="520"/><rect class="dance" x="215" y="198" width="160" height="124"/><text class="zone" x="295" y="266">Dance floor</text>' + (isWed(c.type) ? '<rect class="fix" x="46" y="228" width="32" height="64" rx="3"/><text class="zone s" x="92" y="265" text-anchor="start">Couple</text>' : '') + '<rect class="fix" x="534" y="206" width="30" height="108" rx="3"/><text class="zone s" x="524" y="265" text-anchor="end">Bar</text><rect class="door" x="584" y="215" width="12" height="90"/>' + (c.add.sound ? '<g class="snd"><rect x="196" y="198" width="12" height="16"/><rect x="196" y="306" width="12" height="16"/></g>' : '') + bulbs + b + '</g>';
  const tent = c.add.tent;
  const yard = '<g transform="translate(' + cx + ' ' + cy + ')"><rect class="yard' + (tent ? ' tent' : '') + '" width="' + cw + '" height="' + ch + '" rx="' + (tent ? 0 : 14) + '"/>' + (tent ? '<path class="ridge" d="M0 0 ' + cw / 2 + ' ' + ch / 2 + ' 0 ' + ch + 'M' + cw + ' 0 ' + cw / 2 + ' ' + ch / 2 + ' ' + cw + ' ' + ch + '"/>' : '') + (p.outT ? y : '<text class="zone" x="' + cw / 2 + '" y="' + ch / 2 + '">' + (tent ? 'Tent open for lounge or buffet' : 'Open for lawn games') + '</text>') + '</g>';
  return '<svg class="fp" viewBox="0 0 ' + W + ' ' + H + '" ' + (live ? 'role="group"' : 'role="img"') + ' aria-label="Reception floor plan: ' + plural(n, 'table') + ', ' + c.guests + ' seats"><text class="cap" x="20" y="34">Butler Barn</text><text class="cap" x="' + cx + '" y="' + (cy - 16) + '">Courtyard' + (tent ? ', tented' : '') + '</text>' + fac + yard + '</svg>';
}
function ceremonySVG(c, tall) {
  const W = tall ? 630 : 1000, m = W / 2, rows = Math.ceil(c.guests / 24); let g = '', left = c.guests;
  for (let r = 0; r < rows; r++) { const y = 236 + r * 34, n = Math.min(24, left), pew = r < 5; left -= n;
    if (pew) for (let b = 0; b < Math.ceil(n / 6); b++) { const x = [m - 146, m + 36, m - 256, m + 146][b]; g += '<rect class="pew" x="' + x + '" y="' + (y + 5) + '" width="104" height="9" rx="1"/>'; }
    for (let i = 0; i < n; i++) { const b = Math.floor(i / 6), x = [m - 146, m + 36, m - 256, m + 146][b] + 12 + (i % 6) * 16; g += dot(x, y, 5) + (pew ? '' : '<path class="chb" d="M' + (x - 5) + ' ' + (y + 9) + 'h10"/>'); } }
  const bg = c.setting === 'hoffman' ? '<path class="hof" d="M' + (m - 170) + ' 176V96l36-46L' + m + ' 14l134 36 36 46v80z"/><rect class="hdoor" x="' + (m - 38) + '" y="104" width="76" height="72"/><path class="hx" d="M' + (m - 38) + ' 176l38-72 38 72M' + m + ' 104v72"/>' : c.setting === 'butler' ? '<path class="but" d="M' + (m - 210) + ' 176v-46L' + m + ' 12l210 118v46z"/>' + Array.from({ length: 11 }, (_, i) => '<path class="bd" d="M' + (m - 75 + i * 15) + ' ' + (18 + Math.abs(i - 5) * 8.6) + 'V176"/>').join('') + '<path class="bay" d="M' + (m - 196) + ' 176v-46l106-60v106zM' + (m + 196) + ' 176v-46l-106-60v106z"/><path class="drape" d="M' + (m - 90) + ' 72c-4 40-14 74-34 104h34zM' + (m + 90) + ' 72c4 40 14 74 34 104h-34z"/>' : Array.from({ length: 5 }, (_, r) => Array.from({ length: Math.floor((W - 60) / 24) }, (_, i) => '<circle class="bush" cx="' + (42 + i * 24) + '" cy="' + (40 + r * 30) + '" r="' + (9 + (i * 7 + r * 3) % 4) + '"/>').join('')).join('');
  return '<svg class="fp" viewBox="0 0 ' + W + ' 620" role="img" aria-label="Ceremony plan: ' + c.guests + ' seats in ' + plural(rows, 'row') + '">' + (tall || c.setting === 'field' ? '' : [34, 78, 122].map((x) => Array.from({ length: 24 }, (_, i) => '<circle class="bush" cx="' + x + '" cy="' + (24 + i * 25) + '" r="' + (9 + (i * 7 + x) % 4) + '"/>').join('')).join('')) + '<path class="aisle" d="M' + m + ' 214V' + (246 + rows * 34) + '"/>' + bg + '<circle class="cpl" cx="' + (m - 10) + '" cy="200" r="7"/><circle class="cpl" cx="' + (m + 10) + '" cy="200" r="7"/>' + g + '</svg>';
}

/* ---------- customer view ---------- */
let C, view = 'reception', month, sel = null, lastRef = null; const mq = matchMedia('(max-width:640px)');
const Y = $('#v-plan');
function firstMonth(season) { let d = new Date(); d = new Date(d.getFullYear(), d.getMonth(), 1, 12); for (let i = 0; i < 13; i++) { if (seasonOf(iso(d)) === season && (i || d.getDate() < 20)) return iso(d).slice(0, 7); d.setMonth(d.getMonth() + 1); } return iso(new Date()).slice(0, 7); }
try { const d = JSON.parse(localStorage.getItem(DKEY)); if (d && TYPES[d.type] && LAYOUTS[d.layout] && SETTINGS[d.setting]) C = newCfg(d); } catch (e) {}
C = C || newCfg(); month = C.date ? C.date.slice(0, 7) : firstMonth(C.season);
const radio = (name, v, on, body, cls = '') => '<label class="opt ' + cls + '"><input type="radio" name="' + name + '" value="' + v + '" data-c="' + name + '" data-f="' + name + '-' + v + '"' + (on ? ' checked' : '') + '>' + body + '</label>';
const names = (n, d, p) => '<span class="ob"><b>' + esc(n) + '</b>' + (d ? '<small>' + esc(d) + '</small>' : '') + '</span>' + (p ? '<span class="pr">' + p + '</span>' : '');

function calHTML(m, cell) {
  const [y, mo] = m.split('-').map(Number), first = new Date(y, mo - 1, 1, 12), n = new Date(y, mo, 0).getDate(); let h = '';
  for (let i = 0; i < first.getDay(); i++) h += '<span></span>';
  for (let d = 1; d <= n; d++) h += cell(y + '-' + pad(mo) + '-' + pad(d), d);
  return '<div class="grid7 dh">' + ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((x) => '<span>' + x + '</span>').join('') + '</div><div class="grid7">' + h + '</div>';
}
const mName = (m) => D(m + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
const shift = (m, n) => { const d = D(m + '-01'); d.setMonth(d.getMonth() + n); return iso(d).slice(0, 7); };
const calNav = (m, a, min) => '<div class="cnav"><button type="button" data-a="' + a + '" data-v="-1" data-f="' + a + '-prev" aria-label="Previous month"' + (m <= min ? ' disabled' : '') + '>‹</button><h3 aria-live="polite">' + mName(m) + '</h3><button type="button" data-a="' + a + '" data-v="1" data-f="' + a + '-next" aria-label="Next month"' + (m >= shift(min, 30) ? ' disabled' : '') + '>›</button></div>';

function render() {
  const s = S.sheet, A = daysFor(C.type), wed = isWed(C.type);
  if (!A.includes(C.day)) { C.day = A[0]; C.date = null; }
  if (C.date && !free(C.type, C.date)) { C.date = null; toast('That date is no longer open for this event. Please choose another.'); }
  try { localStorage.setItem(DKEY, JSON.stringify(C)); } catch (e) {}
  $('#guests').value = C.guests; $('#gout').textContent = C.guests; $('#guests').style.setProperty('--p', (C.guests - 25) / 225 * 100 + '%');
  swap($('#types'), '<fieldset class="types"><legend class="vh">Event type</legend>' + Object.entries(TYPES).map(([k, t]) => radio('type', k, C.type === k, names(t.n, k === 'single' && !s.dayRule ? 'Any day, noon to midnight' : t.d, 'from ' + usd(s.base[k])), 'bar')).join('') + '</fieldset>');
  swap($('#when'), '<div class="when"><fieldset class="pills"><legend>Season</legend>' + radio('season', 'peak', C.season === 'peak', '<span>May to September</span>') + radio('season', 'off', C.season === 'off', '<span>October to April <em>' + s.adj.off + '%</em></span>') + '</fieldset><fieldset class="pills"><legend>' + (C.type === 'weekend' ? 'Ceremony day' : 'Day') + '</legend>' + A.map((d) => radio('day', d, C.day === d, '<span>' + DAYS[d] + (d !== 'sat' && s.adj[d] ? ' <em>' + s.adj[d] + '%</em>' : '') + '</span>')).join('') + '</fieldset></div>');
  renderCal();
  swap($('#opts'), '<fieldset class="set"><legend>Ceremony setting</legend>' + Object.entries(SETTINGS).map(([k, t]) => radio('setting', k, C.setting === k, (t.img ? '<img src="assets/' + t.img + '.jpg" alt="" width="200" height="133" loading="lazy">' : '<span class="noimg"></span>') + names(t.n, t.d, k === 'field' ? usd(s.add.field) : k === 'none' ? '' : 'Included'), 'pic')).join('') + '</fieldset>' +
    '<h3>Included</h3><p class="inc">Butler Barn reception space, restored church pews, whiskey barrels with buffet toppers, and round and square tables' + (wed ? ', plus the Guesthouse as a bridal suite' : '') + '. Outside vendors are welcome.</p>' +
    '<fieldset class="adds"><legend>Extras</legend>' + Object.entries(ADDS).filter(([k]) => !(k === 'guesthouse' && wed)).map(([k, t]) => '<label class="opt chk"><input type="checkbox" value="' + k + '" data-c="add" data-f="add-' + k + '"' + (C.add[k] ? ' checked' : '') + '>' + names(t.n, t.d, usd(s.add[k])) + '</label>').join('') + '</fieldset>' +
    '<fieldset class="pills chairs"><legend>Chairs</legend>' + Object.entries(CHAIRS).map(([k, n]) => radio('chairs', k, C.chairs === k, '<span>' + n + (k !== 'own' ? ' <em>' + usd(s.add[k]) + ' each</em>' : '') + '</span>')).join('') + '</fieldset><p class="sub">The farm has 300 white chairs to rent. Cross-back chairs would come from an outside rental company.</p>');
  renderPlan(); renderEst(); renderTourMin();
}
function renderCal() {
  const sp = C.date ? span(C.type, C.date) : [];
  let info = '<p class="picked">' + (C.type === 'weekend' ? 'Choose a Friday or Saturday ceremony date. Your booking covers Friday to Sunday.' : 'Choose an open date.') + '</p>';
  if (C.date) { const sn = sunset(C.date), u = +C.date.slice(5, 7); info = '<p class="picked"><b>' + fmt(C.date) + '</b>' + (C.type === 'weekend' ? 'Barn access from ' + fmt(sp[0], { weekday: 'long', month: 'long', day: 'numeric' }) + ' at noon to ' + fmt(sp[2], { weekday: 'long', month: 'long', day: 'numeric' }) + ' at noon. ' : '') + 'Sunset is about ' + clock(sn) + ', so plan field photos around ' + clock(sn - 60) + '.' + (u >= 6 && u <= 8 ? ' U-Pick berries are open to the public in summer.' : u === 10 ? ' The farm’s pumpkin patch runs in fall.' : '') + '</p>'; }
  swap($('#cal'), calNav(month, 'cmonth', today().slice(0, 7)) + calHTML(month, (d, n) => {
    const ok = free(C.type, d), b = busy(d), past = d <= today(), cls = sp.includes(d) ? (d === C.date ? 'on' : 'in') : b && !past ? 'x ' + b.t : !ok ? 'na' : (seasonOf(d) === C.season && dayOf(d) === C.day ? 'match' : 'ok');
    const why = d === C.date ? 'selected' : b && !past ? ({ booked: 'booked', hold: 'on hold', closed: 'closed' })[b.t] : ok ? 'available' : 'not available for this event';
    return '<button type="button" class="d ' + cls + '" data-a="date" data-v="' + d + '" data-f="d-' + d + '" aria-label="' + fmt(d) + ', ' + why + '"' + (d === C.date ? ' aria-pressed="true"' : '') + (ok ? '' : ' disabled') + '>' + n + '</button>'; }) + '<ul class="key"><li><i class="k match"></i>Fits your season and day</li><li><i class="k ok"></i>Open</li><li><i class="k x"></i>Booked, held or closed</li></ul>' + info);
}
function renderPlan() {
  const p = planData(C, S.sheet), cer = view === 'ceremony' && C.setting !== 'none'; if (C.setting === 'none') view = 'reception';
  swap($('#planctl'), '<div class="pc"><fieldset class="pills"><legend>Table style</legend>' + Object.entries(LAYOUTS).map(([k, l]) => radio('layout', k, C.layout === k, '<span>' + l.n + '</span>')).join('') + '</fieldset><div class="tog" role="group" aria-label="Plan shown"><button type="button" data-a="view" data-v="reception" data-f="vw-r" aria-pressed="' + !cer + '">Reception</button><button type="button" data-a="view" data-v="ceremony" data-f="vw-c" aria-pressed="' + cer + '"' + (C.setting === 'none' ? ' disabled' : '') + '>Ceremony</button></div></div>');
  let t;
  if (cer) { const rows = Math.ceil(C.guests / 24), pews = Math.min(20, Math.ceil(C.guests / 6)); t = '<p class="cap2"><b>' + C.guests + ' ceremony seats</b> in ' + plural(rows, 'row') + ': ' + pews + ' pews' + (C.guests > 120 ? ' and ' + (C.guests - 120) + ' chairs behind' : '') + '.</p>'; }
  else { t = '<p class="cap2"><b>' + plural(p.inT + p.outT, 'table') + ', ' + C.guests + ' seats</b>. ' + p.inG + ' in the barn' + (p.outG ? ' and ' + p.outG + ' in the courtyard' : '') + '.' + (isWed(C.type) ? ' The couple’s table is extra.' : '') + '</p>'; if (p.outG && !C.add.tent) t += '<p class="warn">' + plural(p.outG, 'guest') + ' would sit in the open air. <button type="button" data-a="addtent" data-f="addtent">Add the tent for ' + usd(S.sheet.add.tent) + '</button></p>'; }
  swap($('#plan'), (cer ? ceremonySVG(C, mq.matches) : planSVG(C, S.sheet, { live: true, sel, tall: mq.matches })) + t);
  renderLabel(cer);
}
function renderLabel(hide) {
  const el = $('#tlabel'), g = !hide && sel && $('#plan [data-v="' + sel + '"]'); if (!g) { sel = null; el.innerHTML = ''; return; }
  el.innerHTML = '<div class="tl"><label for="tname">Name for table ' + g.dataset.num + '</label><div class="row"><input id="tname" maxlength="24" placeholder="Family, band, kids" value="' + esc(C.labels[sel]) + '"><button type="button" class="btn small" data-a="tsave">Save name</button></div></div>';
}
function linesHTML(L) { return '<table class="lines"><tbody>' + L.map((l) => '<tr data-k="' + esc(l.k) + '"><th scope="row">' + esc(l.label) + (l.detail ? '<small>' + esc(l.detail) + '</small>' : '') + '</th><td>' + (l.amt === 0 ? 'Included' : usd(l.amt)) + '</td></tr>').join('') + '</tbody></table>'; }
function balText(date, days, status) { if (!date) return 'Due ' + days + ' days before the event'; const d = addD(date, -days); return d > today() ? 'Due ' + short(d) : 'Due with the deposit'; }
function totals(L, dep, date, days, id = '') { const t = sum(L), x = split(t, dep); return '<dl class="tot"><div class="big"><dt>Sample total</dt><dd' + (id ? ' id="' + id + 'total"' : '') + '>' + usd(t) + '</dd></div><div><dt>' + dep + '% booking deposit<small>Due at booking</small></dt><dd' + (id ? ' id="' + id + 'dep"' : '') + '>' + usd(x.dep) + '</dd></div><div><dt>Balance<small>' + balText(date, days) + '</small></dt><dd' + (id ? ' id="' + id + 'bal"' : '') + '>' + usd(x.bal) + '</dd></div></dl>'; }
function renderEst() {
  const L = estimate(C, S.sheet);
  swap($('#est'), '<h2>Sample estimate</h2><p class="when2">' + (C.date ? short(C.date) : 'No date chosen yet') + ', ' + C.guests + ' guests</p>' + linesHTML(L) + totals(L, S.sheet.dep, C.date, S.sheet.balDays, 'e-') + '<button type="button" class="btn full" data-a="toform" data-f="toform">' + (C.date ? 'Request this date' : 'Choose a date') + '</button><button type="button" class="btn ghost full" data-a="proposal" data-f="proposal">View proposal summary</button><p class="note">Sample rates and terms. The Butler Barn confirms final pricing.</p>');
  swap($('#mbar'), '<div><small>Sample total</small><b>' + usd(sum(L)) + '</b></div><button type="button" class="btn small" data-a="toform" data-f="mb">' + (C.date ? 'Request this date' : 'Choose a date') + '</button>');
}
function renderTourMin() { $('#f-tdate').min = addD(today(), 1); $('#v-plan .req').classList.toggle('notour', $('#form').kind.value === 'proposal'); }

function proposal(q) {
  const c = q.cfg, x = [['Event', TYPES[c.type].n], ['Date', c.date ? fmt(c.date) : 'To be chosen'], ['Guests', c.guests], ['Ceremony', SETTINGS[c.setting].n], ['Tables', LAYOUTS[c.layout].n], ['Chairs', CHAIRS[c.chairs]]];
  if (q.name) x.unshift(['Prepared for', q.name + (q.partner ? ' and ' + q.partner : '')]); if (q.id) x.push(['Reference', q.id]);
  const lab = Object.keys(c.labels).length;
  $('#proposal').innerHTML = '<div class="pbar"><button type="button" class="btn small" data-a="print">Print or save as PDF</button><button type="button" class="btn ghost small" data-a="pclose">Close</button></div><article><div class="ph"><div><p class="word">The Butler Barn</p><p>22242 SW Scholls Ferry Road<br>Beaverton, Oregon<br>events@butlerbarn.com</p></div><h2>Event proposal summary</h2></div><p class="sampleflag">Prototype proposal with sample pricing. This is not a contract or an offer. The Butler Barn confirms final pricing and availability.</p><dl class="facts">' + x.map(([a, b]) => '<div><dt>' + a + '</dt><dd>' + esc(b) + '</dd></div>').join('') + '</dl><div class="pcols"><div>' + linesHTML(q.lines) + totals(q.lines, q.dep, c.date, q.balDays) + '</div><div>' + planSVG(c, S.sheet, {}) + '<p class="note">' + plural(planData(c, S.sheet).inT + planData(c, S.sheet).outT, 'table') + ', ' + c.guests + ' seats. Illustrative layout.</p></div></div></article>';
  $('#proposal').showModal(); $('#proposal').scrollTop = 0;
}

/* ---------- owner view ---------- */
let tab = 'inq', open = null, omonth = null, oday = null, q = '', fs = '', ft = ''; const O = $('#v-owner');
const list = () => S.inq.filter((i) => (!fs || i.status === fs) && (!ft || i.cfg.type === ft) && (!q || [i.name, i.partner, i.email, i.id, i.phone, i.notes, TYPES[i.cfg.type].n, i.cfg.date ? fmt(i.cfg.date) : ''].join(' ').toLowerCase().includes(q.toLowerCase()))).sort((a, b) => b.at.localeCompare(a.at));
const cur = () => S.inq.find((i) => i.id === open);
const cls = (s) => 'st st' + STATUS.indexOf(s);
const log = (i, m) => i.log.unshift({ t: new Date().toISOString(), m });
function renderOwner() {
  const n = S.inq.filter((i) => i.status === 'New Inquiry').length, live = S.inq.filter((i) => ['New Inquiry', 'Tour Scheduled', 'Proposal Sent'].includes(i.status)), bk = S.inq.filter((i) => i.status === 'Booked');
  swap(O, '<div class="ohead"><div><h1>Owner dashboard</h1><p>' + plural(n, 'new inquiry').replace('inquirys', 'inquiries') + '. Open quotes total ' + usd(live.reduce((a, i) => a + sum(i.lines), 0)) + ' and booked events total ' + usd(bk.reduce((a, i) => a + sum(i.lines), 0)) + ', at sample prices.</p></div><div class="row"><button type="button" class="btn ghost small" data-a="csv" data-f="csv">Export CSV</button><button type="button" class="btn ghost small" data-a="reset" data-f="reset">Reset demo data</button></div></div><div class="tabs" role="tablist" aria-label="Dashboard sections">' + [['inq', 'Inquiries'], ['cal', 'Calendar'], ['price', 'Price sheet']].map(([k, l]) => '<button type="button" role="tab" id="tab-' + k + '" aria-controls="obody" aria-selected="' + (tab === k) + '" tabindex="' + (tab === k ? 0 : -1) + '" data-a="tab" data-v="' + k + '" data-f="tab-' + k + '">' + l + '</button>').join('') + '</div><div id="obody" role="tabpanel" aria-labelledby="tab-' + tab + '"></div>');
  ({ inq: renderInq, cal: renderOcal, price: renderPrice })[tab]();
}
function renderInq() {
  const opt = (v, l, c) => '<option value="' + esc(v) + '"' + (v === c ? ' selected' : '') + '>' + esc(l) + '</option>';
  $('#obody').innerHTML = '<div class="inq"><div class="left"><div class="filt"><label class="vh" for="oq">Search inquiries</label><input id="oq" type="search" placeholder="Search name, email or date" value="' + esc(q) + '"><label class="vh" for="ofs">Status</label><select id="ofs">' + opt('', 'All statuses', fs) + STATUS.map((s) => opt(s, s, fs)).join('') + '</select><label class="vh" for="oft">Event type</label><select id="oft">' + opt('', 'All event types', ft) + Object.entries(TYPES).map(([k, t]) => opt(k, t.n, ft)).join('') + '</select></div><div id="olist"></div></div><div id="odet"></div></div>';
  if (!cur() && !mq.matches) open = (list()[0] || {}).id || null;
  renderList(); renderDet();
}
function renderList() {
  const L = list();
  swap($('#olist'), L.length ? '<ul>' + L.map((i) => '<li><button type="button" data-a="open" data-v="' + i.id + '" data-f="o-' + i.id + '"' + (i.id === open ? ' aria-current="true"' : '') + '><span class="nm2">' + esc(i.name) + (i.sample ? ' <i>Sample</i>' : '') + '</span><span class="am">' + usd(sum(i.lines)) + '</span><span class="de">' + esc(TYPES[i.cfg.type].n) + ', ' + i.cfg.guests + ' guests</span><span class="da">' + short(i.cfg.date) + '</span><span class="' + cls(i.status) + '">' + i.status + '</span></button></li>').join('') + '</ul>' : '<p class="empty">No inquiries match. <button type="button" class="link" data-a="clearf">Clear filters</button></p>');
}
function reply(i) {
  const c = i.cfg, f = i.name.split(' ')[0], x = split(sum(i.lines), i.dep), d = fmt(c.date);
  const b = { 'New Inquiry': 'Thank you for asking about ' + d + ' for ' + c.guests + ' guests. The date is open right now. ' + (i.tour ? 'Would ' + short(i.tour.date) + ' at ' + i.tour.time + ' still work for a tour of the farm?' : 'Would you like to come and see the farm first, or shall we send a full proposal?'),
    'Tour Scheduled': i.tour ? 'We look forward to showing you both barns on ' + fmt(i.tour.date) + ' at ' + i.tour.time + '. We are at 22242 SW Scholls Ferry Road in Beaverton.' : 'We would love to show you both barns. Which day suits you for a tour?',
    'Proposal Sent': 'Here is your proposal for ' + d + '. The total is ' + usd(sum(i.lines)) + '. A ' + i.dep + '% deposit of ' + usd(x.dep) + ' holds the date, and the balance is ' + usd(x.bal) + '.',
    'Booked': 'Your date is booked: ' + d + '. The remaining balance is ' + usd(x.bal) + '. Send us your vendor list when it is ready.',
    'Archived': 'Thank you for considering us for ' + d + '. We have closed this inquiry, and you are welcome to write any time if your plans change.' }[i.status];
  return 'Hi ' + f + ',\n\n' + b + '\n\nThe Butler Barn\nevents@butlerbarn.com';
}
function renderDet() {
  const i = cur(), el = $('#odet'); O.classList.toggle('showdet', !!i); if (!i) { el.innerHTML = '<p class="empty">Choose an inquiry to see the details.</p>'; return; }
  const c = i.cfg, clash = i.status !== 'Booked' && i.status !== 'Archived' && span(c.type, c.date).some((d) => busy(d, i.id));
  const facts = [['Event', TYPES[c.type].n], ['Date', fmt(c.date)], ['Guests', c.guests], ['Ceremony', SETTINGS[c.setting].n], ['Tables', LAYOUTS[c.layout].n], ['Chairs', CHAIRS[c.chairs]], ['Extras', Object.keys(ADDS).filter((k) => c.add[k]).map((k) => ADDS[k].n).join(', ') || 'None'], ['Asked for', { both: 'Proposal and tour', proposal: 'Proposal', tour: 'Tour' }[i.kind]]];
  swap(el, '<button type="button" class="link back" data-a="back">Back to inquiries</button><div class="dh1"><div><h2>' + esc(i.name) + (i.partner ? ' and ' + esc(i.partner) : '') + '</h2><p><span id="dref">' + i.id + '</span>, received ' + new Date(i.at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + '<br>' + esc(i.email) + (i.phone ? ', ' + esc(i.phone) : '') + '</p></div><button type="button" class="btn ghost small" data-a="oprop" data-f="oprop">View proposal</button></div>' +
    '<div class="flow" role="group" aria-label="Status">' + STATUS.map((s) => '<button type="button" data-a="status" data-v="' + s + '" data-f="s-' + s + '" aria-pressed="' + (s === i.status) + '">' + s + '</button>').join('') + '</div>' + (clash ? '<p class="warn">These dates are already booked, held or closed. Check the calendar before replying.</p>' : '') + (i.msg ? '<blockquote>' + esc(i.msg) + '</blockquote>' : '') +
    '<dl class="facts">' + facts.map(([a, b]) => '<div><dt>' + a + '</dt><dd>' + esc(b) + '</dd></div>').join('') + '</dl>' +
    '<h3>Quote</h3><table class="qt"><thead><tr><th scope="col">Item</th><th scope="col">Amount</th><th><span class="vh">Remove</span></th></tr></thead><tbody>' + i.lines.map((l, n) => '<tr><td><input aria-label="Item ' + (n + 1) + '" data-q="label" data-n="' + n + '" value="' + esc(l.label) + '">' + (l.detail ? '<small>' + esc(l.detail) + '</small>' : '') + '</td><td><input type="number" step="1" aria-label="Amount for ' + esc(l.label) + '" data-q="amt" data-n="' + n + '" value="' + l.amt + '"></td><td><button type="button" class="link" data-a="rmline" data-v="' + n + '" aria-label="Remove ' + esc(l.label) + '">Remove</button></td></tr>').join('') + '</tbody></table><div class="qf"><button type="button" class="btn ghost small" data-a="addline">Add a line</button><label>Deposit % <input type="number" min="0" max="100" data-q="dep" value="' + i.dep + '"></label></div><div id="qtot">' + totals(i.lines, i.dep, c.date, i.balDays, 'q-') + '</div>' +
    '<div class="dcols"><div><h3>Tour</h3><div class="two"><div class="f"><label for="q-td">Date</label><input type="date" id="q-td" data-q="tdate" value="' + (i.tour ? i.tour.date : '') + '"></div><div class="f"><label for="q-tt">Time</label><select id="q-tt" data-q="ttime">' + ['10:00 AM', '1:00 PM', '4:00 PM'].map((t) => '<option' + (i.tour && i.tour.time === t ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></div></div><div class="f"><label for="q-notes">Private notes</label><textarea id="q-notes" rows="4" data-q="notes">' + esc(i.notes) + '</textarea></div></div><div><h3><label for="q-reply">Reply draft</label></h3><textarea id="q-reply" rows="9">' + esc(reply(i)) + '</textarea><button type="button" class="btn ghost small" data-a="copy" data-f="copy">Copy reply</button></div></div>' +
    '<h3>Floor plan</h3>' + planSVG(c, S.sheet, { tall: mq.matches }) + '<h3>History</h3><ul class="log">' + i.log.map((l) => '<li><time>' + new Date(l.t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + '</time>' + esc(l.m) + '</li>').join('') + '</ul>');
}
function renderOcal() {
  omonth = omonth || (S.inq.filter((i) => i.status === 'Booked').map((i) => i.cfg.date.slice(0, 7)).sort().find((m) => m >= today().slice(0, 7))) || today().slice(0, 7);
  const ev = (d) => S.inq.filter((i) => i.status !== 'Archived' && span(i.cfg.type, i.cfg.date).includes(d)), tr = (d) => S.inq.filter((i) => i.status === 'Tour Scheduled' && i.tour && i.tour.date === d), bl = { hold: 'On hold', closed: 'Closed' };
  let side = '<p class="empty">Choose a day to hold it, close it or see what is on.</p>';
  if (oday) { const b = busy(oday), v = S.blocks[oday], E = ev(oday), T = tr(oday); side = '<h3>' + fmt(oday) + '</h3>' + (b && b.t === 'booked' ? '<p>Booked by ' + esc(b.q.name) + '. To reopen it, change that inquiry’s status.</p>' : '<fieldset class="pills vert"><legend>Customers see this day as</legend>' + [['', 'Open'], ['hold', 'On hold'], ['closed', 'Closed']].map(([k, l]) => radio('block', k, (v ? v.t : '') === k, '<span>' + l + '</span>')).join('') + '</fieldset><div class="f"><label for="bnote">Note</label><input id="bnote" data-c="bnote" value="' + esc(v ? v.note : '') + '"' + (v ? '' : ' disabled') + '></div>') + (E.length || T.length ? '<ul class="dl">' + E.map((i) => '<li><button type="button" class="link" data-a="goto" data-v="' + i.id + '">' + esc(i.name) + '</button> ' + i.status + '</li>').join('') + T.map((i) => '<li><button type="button" class="link" data-a="goto" data-v="' + i.id + '">' + esc(i.name) + '</button> tour at ' + i.tour.time + '</li>').join('') + '</ul>' : '<p class="note">No inquiries for this day.</p>'); }
  swap($('#obody'), '<div class="ocal"><div>' + calNav(omonth, 'omonth', today().slice(0, 7)) + calHTML(omonth, (d, n) => { const b = busy(d), E = ev(d).filter((i) => i.status !== 'Booked'), T = tr(d); return '<button type="button" class="od ' + (b ? b.t : '') + (d === oday ? ' cur' : '') + (d < today() ? ' past' : '') + '" data-a="oday" data-v="' + d + '" data-f="od-' + d + '" aria-label="' + fmt(d) + (b ? ', ' + (b.t === 'booked' ? 'booked by ' + esc(b.q.name) : bl[b.t]) : ', open') + (E.length ? ', ' + plural(E.length, 'pending request') : '') + (T.length ? ', tour' : '') + '"><b>' + n + '</b>' + (b ? '<span>' + (b.t === 'booked' ? esc(b.q.name) : bl[b.t]) + '</span>' : '') + E.slice(0, 2).map((i) => '<span class="pend">' + esc(i.name) + '</span>').join('') + T.map((i) => '<span class="tour">Tour, ' + esc(i.name) + '</span>').join('') + '</button>'; }) + '<ul class="key"><li><i class="k kb"></i>Booked</li><li><i class="k kh"></i>On hold</li><li><i class="k kc"></i>Closed</li><li><i class="k kp"></i>Pending request</li><li><i class="k kt"></i>Tour</li></ul></div><div class="oside">' + side + '</div></div>');
}
function renderPrice() {
  const s = S.sheet, r = (l, path, suf, v, o = '') => '<div class="pr2"><label for="p-' + path + '">' + l + '</label><span class="inp">' + (suf === '$' ? '<i>$</i>' : '') + '<input type="number" id="p-' + path + '" data-p="' + path + '" value="' + v + '" ' + (o || 'min="0" step="1"') + '>' + (suf !== '$' ? '<i>' + suf + '</i>' : '') + '</span></div>';
  $('#obody').innerHTML = '<p class="sub">Every figure here is a sample. Changes apply to new estimates straight away. Quotes already sent keep their own prices.</p><div class="sheet"><section><h3>Packages</h3>' + Object.entries(TYPES).map(([k, t]) => r(t.n, 'base.' + k, '$', s.base[k])).join('') + r('Guests included', 'incl', 'guests', s.incl, 'min="25" max="250" step="1"') + r('Each extra guest', 'extra', '$', s.extra) + '</section><section><h3>Season and day</h3>' + r('October to April', 'adj.off', '%', s.adj.off, 'min="-90" max="100"') + r('Friday', 'adj.fri', '%', s.adj.fri, 'min="-90" max="100"') + r('Sunday', 'adj.sun', '%', s.adj.sun, 'min="-90" max="100"') + r('Monday to Thursday', 'adj.mid', '%', s.adj.mid, 'min="-90" max="100"') + '<label class="ck"><input type="checkbox" id="p-dayRule"' + (s.dayRule ? ' checked' : '') + '>Single-day weddings Sunday to Thursday only</label><h3>Terms</h3>' + r('Booking deposit', 'dep', '%', s.dep, 'min="0" max="100"') + r('Balance due before event', 'balDays', 'days', s.balDays, 'min="0" max="365"') + '</section><section><h3>Extras</h3>' + r('Berry field ceremony setup', 'add.field', '$', s.add.field) + Object.entries(ADDS).map(([k, t]) => r(t.n, 'add.' + k, '$', s.add[k])).join('') + r('White chair, each', 'add.white', '$', s.add.white) + r('Cross-back chair, each', 'add.cross', '$', s.add.cross) + '</section><section><h3>Seats inside the barn</h3>' + Object.entries(LAYOUTS).map(([k, l]) => r(l.n, 'cap.' + k, 'seats', s.cap[k], 'min="' + l.min + '" max="' + l.max + '"')).join('') + '<p class="note">Guests above the limit move to the courtyard on the floor plan.</p></section></div>';
}
function setStatus(i, s) {
  if (s === i.status) return;
  if (s === 'Booked') { const bad = span(i.cfg.type, i.cfg.date).find((d) => busy(d, i.id)); if (bad) { toast(fmt(bad) + ' is already booked, held or closed. Free it on the calendar first.'); return; } }
  i.status = s; log(i, 'Status changed to ' + s); save(); renderOwner(); toast(s === 'Booked' ? 'Booked. Customers can no longer choose these dates.' : 'Status changed to ' + s + '.');
}
function csv() {
  const cell = (v) => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v) && isNaN(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  const rows = [['Reference', 'Received', 'Status', 'Name', 'Partner or company', 'Email', 'Phone', 'Event', 'Event date', 'Guests', 'Ceremony', 'Tables', 'Chairs', 'Extras', 'Total', 'Deposit', 'Balance', 'Tour', 'Message', 'Notes', 'Sample record']].concat(list().map((i) => { const x = split(sum(i.lines), i.dep), c = i.cfg; return [i.id, i.at, i.status, i.name, i.partner, i.email, i.phone, TYPES[c.type].n, c.date, c.guests, SETTINGS[c.setting].n, LAYOUTS[c.layout].n, CHAIRS[c.chairs], Object.keys(ADDS).filter((k) => c.add[k]).map((k) => ADDS[k].n).join('; '), sum(i.lines), x.dep, x.bal, i.tour ? i.tour.date + ' ' + i.tour.time : '', i.msg, i.notes, i.sample ? 'Yes' : 'No']; }));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = 'butler-barn-inquiries.csv'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast(plural(rows.length - 1, 'record') + ' exported.');
}

/* ---------- events ---------- */
const go = (el) => el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' });
const act = {
  start: () => go($('#builder')), date: (v) => { C.date = C.date === v ? null : v; if (C.date) { C.season = seasonOf(v); C.day = dayOf(v); } render(); },
  cmonth: (v) => { month = shift(month, +v); renderCal(); }, view: (v) => { view = v; renderPlan(); }, addtent: () => { C.add.tent = true; render(); $('#planctl input:checked').focus({ preventScroll: true }); },
  table: (v) => { sel = v; renderPlan(); const t = $('#tname'); if (t) { t.focus({ preventScroll: true }); t.scrollIntoView({ block: 'nearest' }); } },
  tsave: () => { const v = $('#tname').value.trim(), k = sel; if (v) C.labels[k] = v; else delete C.labels[k]; sel = null; render(); const g = $('#plan [data-v="' + k + '"]'); if (g) g.focus({ preventScroll: true }); },
  toform: () => { if (!C.date) { go($('#s2')); toast('Choose an open date first.'); return; } if (!$('#done').hidden) { $('#done').hidden = true; $('#reqbody').hidden = false; } go($('#request')); setTimeout(() => $('#f-name').focus({ preventScroll: true }), 350); },
  proposal: () => proposal({ cfg: C, lines: estimate(C, S.sheet), dep: S.sheet.dep, balDays: S.sheet.balDays }), print: () => window.print(), pclose: () => $('#proposal').close(),
  again: () => { $('#done').hidden = true; $('#reqbody').hidden = false; $('#form').reset(); renderTourMin(); C = newCfg(); month = firstMonth('peak'); render(); go($('#builder')); },
  subprop: () => proposal(S.inq.find((i) => i.id === lastRef)),
  tab: (v) => { tab = v; renderOwner(); }, open: (v) => { open = v; renderList(); renderDet(); if (mq.matches) scrollTo(0, 0); }, back: () => { const k = open; open = null; renderList(); renderDet(); const b = $('[data-f="o-' + k + '"]'); if (b) b.focus(); },
  clearf: () => { q = fs = ft = ''; renderInq(); }, status: (v) => setStatus(cur(), v), oprop: () => proposal(cur()),
  rmline: (v) => { const i = cur(), l = i.lines.splice(+v, 1)[0]; log(i, 'Removed from quote: ' + l.label); save(); renderOwner(); }, addline: () => { const i = cur(); i.lines.push({ k: 'x' + Date.now(), label: 'New item', detail: '', amt: 0 }); save(); renderDet(); const a = document.querySelectorAll('[data-q=label]'); a[a.length - 1].focus(); a[a.length - 1].select(); },
  copy: async () => { const t = $('#q-reply'); try { await navigator.clipboard.writeText(t.value); } catch (e) { t.select(); document.execCommand('copy'); } toast('Reply copied.'); },
  omonth: (v) => { omonth = shift(omonth, +v); oday = null; renderOcal(); }, oday: (v) => { oday = v; renderOcal(); }, goto: (v) => { open = v; tab = 'inq'; q = fs = ft = ''; renderOwner(); },
  csv, reset: () => $('#ask').showModal() };
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; if (b.tagName === 'A') e.preventDefault(); act[b.dataset.a](b.dataset.v); });
document.addEventListener('keydown', (e) => {
  const t = e.target; if ((e.key === 'Enter' || e.key === ' ') && t.matches && t.matches('g[data-a]')) { e.preventDefault(); act[t.dataset.a](t.dataset.v); }
  if (e.key === 'Enter' && t.id === 'tname') { e.preventDefault(); act.tsave(); }
  if (t.matches && t.matches('[role=tab]') && /^Arrow(Left|Right)$/.test(e.key)) { const k = ['inq', 'cal', 'price']; act.tab(k[(k.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : 2)) % 3]); $('#tab-' + tab).focus(); }
});
$('#guests').addEventListener('input', (e) => { C.guests = +e.target.value; $('#gout').textContent = C.guests; e.target.style.setProperty('--p', (C.guests - 25) / 225 * 100 + '%'); renderPlan(); renderEst(); try { localStorage.setItem(DKEY, JSON.stringify(C)); } catch (x) {} });
document.addEventListener('change', (e) => {
  const t = e.target, c = t.dataset.c, i = cur();
  if (c === 'type') { const was = isWed(C.type); C.type = t.value; if (was && !isWed(C.type)) C.setting = 'none'; if (!was && isWed(C.type) && C.setting === 'none') C.setting = 'butler'; if (!daysFor(C.type).includes(C.day)) { C.day = daysFor(C.type)[0]; C.date = null; } if (C.date && !free(C.type, C.date)) { C.date = null; toast('Choose a new date for this event type.'); } render(); }
  else if (c === 'season' || c === 'day') { C[c] = t.value; if (C.date && (seasonOf(C.date) !== C.season || dayOf(C.date) !== C.day)) C.date = null; if (c === 'season' && seasonOf(month + '-01') !== C.season) month = firstMonth(C.season); render(); }
  else if (c === 'setting') { C.setting = t.value; view = t.value === 'none' ? 'reception' : view; render(); }
  else if (c === 'layout') { C.layout = t.value; C.labels = {}; sel = null; render(); }
  else if (c === 'chairs') { C.chairs = t.value; render(); }
  else if (c === 'add') { if (t.checked) C.add[t.value] = true; else delete C.add[t.value]; render(); }
  else if (c === 'block') { if (t.value) S.blocks[oday] = { t: t.value, note: (S.blocks[oday] || {}).note || '' }; else delete S.blocks[oday]; save(); renderOcal(); }
  else if (c === 'bnote') { if (S.blocks[oday]) { S.blocks[oday].note = t.value; save(); toast('Note saved.'); } }
  else if (t.name === 'kind') renderTourMin();
  else if (t.id === 'ofs') { fs = t.value; renderList(); } else if (t.id === 'oft') { ft = t.value; renderList(); }
  else if (t.id === 'p-dayRule') { S.sheet.dayRule = t.checked; save(); toast('Price sheet saved.'); }
  else if (t.dataset.p) { const [a, b] = t.dataset.p.split('.'), was = b ? S.sheet[a][b] : S.sheet[a]; let v = Math.round(parseFloat(t.value) * 100) / 100; if (t.value === '' || isNaN(v)) { t.value = was; toast('Enter a number. The old price was kept.'); return; } if (t.min !== '') v = Math.max(+t.min, v); if (t.max !== '') v = Math.min(+t.max, v); if (/^(incl|balDays|dep|cap)/.test(a)) v = Math.round(v); t.value = v; if (b) S.sheet[a][b] = v; else S.sheet[a] = v; save(); toast('Price sheet saved.'); }
  else if (t.dataset.q && i) { const k = t.dataset.q, n = +t.dataset.n;
    if (k === 'amt') { const v = parseFloat(t.value) || 0; if (v !== i.lines[n].amt) { log(i, i.lines[n].label + ' changed from ' + usd(i.lines[n].amt) + ' to ' + usd(v)); i.lines[n].amt = v; i.lines[n].detail = ''; } }
    else if (k === 'label') i.lines[n].label = t.value.trim() || 'Item';
    else if (k === 'dep') { i.dep = Math.min(100, Math.max(0, Math.round(parseFloat(t.value) || 0))); t.value = i.dep; }
    else if (k === 'notes') { i.notes = t.value; } else if (k === 'tdate' || k === 'ttime') { const d = $('#q-td').value; i.tour = d ? { date: d, time: $('#q-tt').value } : null; log(i, d ? 'Tour set for ' + short(d) + ' at ' + i.tour.time : 'Tour removed'); }
    save(); $('#qtot').innerHTML = totals(i.lines, i.dep, i.cfg.date, i.balDays, 'q-'); $('#q-reply').value = reply(i); $('.log').innerHTML = i.log.map((l) => '<li><time>' + new Date(l.t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + '</time>' + esc(l.m) + '</li>').join(''); renderList(); }
});
document.addEventListener('input', (e) => { if (e.target.id === 'oq') { q = e.target.value; renderList(); } });
$('#form').addEventListener('submit', (e) => {
  e.preventDefault(); const f = e.target, v = (n) => f[n].value.trim(), er = {}, needT = f.kind.value !== 'proposal';
  if (!v('name')) er.name = 'Enter your name.'; if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email'))) er.email = 'Enter an email like name@example.com.';
  if (needT) { if (!v('tdate')) er.tdate = 'Choose a tour date.'; else if (v('tdate') <= today()) er.tdate = 'Choose a date after today.'; else if (busy(v('tdate'))) er.tdate = 'The farm is not open for tours that day. Choose another.'; }
  for (const k of ['name', 'email', 'tdate']) { $('#e-' + k).textContent = er[k] || ''; const n = $('#f-' + k); n.setAttribute('aria-invalid', !!er[k]); n.setAttribute('aria-describedby', 'e-' + k); }
  $('#e-form').textContent = !C.date ? 'Choose an open event date in the calendar above.' : '';
  const first = ['name', 'email', 'tdate'].find((k) => er[k]); if (first) { $('#f-' + first).focus(); return; } if (!C.date) return;
  if (!free(C.type, C.date)) { render(); $('#e-form').textContent = 'That date was just taken. Choose another in the calendar above.'; return; }
  let id; do { id = 'BB-' + C.date.slice(2, 4) + '-' + Array.from(crypto.getRandomValues(new Uint8Array(5)), (x) => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[x % 31]).join(''); } while (S.inq.some((i) => i.id === id));
  const at = new Date().toISOString(), p = planData(C, S.sheet);
  const labels = {}; document.querySelectorAll('#plan [data-a=table]').forEach((g) => { if (C.labels[g.dataset.v]) labels[g.dataset.v] = C.labels[g.dataset.v]; });
  const rec = { id, at, status: 'New Inquiry', name: v('name'), partner: v('partner'), email: v('email'), phone: v('phone'), msg: v('msg'), kind: f.kind.value, tour: needT ? { date: v('tdate'), time: v('ttime') } : null, notes: '', dep: S.sheet.dep, balDays: S.sheet.balDays, cfg: { ...structuredClone(C), labels: view === 'ceremony' ? { ...C.labels } : labels }, lines: estimate(C, S.sheet), log: [{ t: at, m: 'Inquiry received' }] };
  S.inq.unshift(rec); save(); open = id; lastRef = id; tab = 'inq'; q = fs = ft = '';
  const d = $('#done'), x = split(sum(rec.lines), rec.dep); $('#reqbody').hidden = true; d.hidden = false;
  d.innerHTML = '<p class="ref">Your reference is <b id="ref">' + id + '</b></p><p>' + esc(TYPES[C.type].n) + ' on ' + fmt(C.date) + ' for ' + C.guests + ' guests. The sample total is ' + usd(sum(rec.lines)) + ', with a ' + usd(x.dep) + ' deposit.</p>' + (rec.tour ? '<p>You asked for a tour on ' + fmt(rec.tour.date) + ' at ' + rec.tour.time + '.</p>' : '') + '<p>In this prototype the request is saved in your browser. The date is not reserved until the venue books it.</p><div class="row"><a class="btn" href="#owner">See it in the owner dashboard</a><button type="button" class="btn ghost" data-a="subprop">View proposal summary</button><button type="button" class="link" data-a="again">Plan another event</button></div>';
  d.focus({ preventScroll: true }); d.scrollIntoView({ block: 'center' });
});
$('#ask').addEventListener('close', () => { if ($('#ask').returnValue === 'yes') { localStorage.removeItem(DKEY); S = seed(); save(); C = newCfg(); month = firstMonth('peak'); open = omonth = oday = null; q = fs = ft = ''; $('#done').hidden = true; $('#reqbody').hidden = false; $('#form').reset(); route(); toast('Demo data restored.'); } $('#ask').returnValue = ''; });
addEventListener('storage', (e) => { if (e.key === KEY) { const n = load(); if (n) { S = n; route(true); } } });
mq.addEventListener('change', () => route(true));
let last; function route(keep) {
  const ow = location.hash === '#owner'; $('#v-owner').hidden = !ow; Y.hidden = ow; document.body.classList.toggle('own', ow);
  $('#n-owner')[ow ? 'setAttribute' : 'removeAttribute']('aria-current', 'page'); $('#n-plan')[ow ? 'removeAttribute' : 'setAttribute']('aria-current', 'page'); document.title = (ow ? 'Owner dashboard' : 'Plan an event') + ' at The Butler Barn (prototype)';
  if (ow) { if (mq.matches && last !== ow && !keep) open = null; renderOwner(); } else { render(); } if (last !== undefined && last !== ow) scrollTo(0, 0); last = ow;
}
addEventListener('hashchange', () => route()); route();
window.__bb = { get S() { return S; }, get C() { return C; }, sunset, estimate, SHEET };
})();
