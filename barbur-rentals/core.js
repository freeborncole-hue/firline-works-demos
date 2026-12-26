/* Storage, dates, quantity rules, to-scale layout and pricing. All money is in cents. */
'use strict';
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const usd = (c) => (c < 0 ? '-' : '') + '$' + (Math.abs(c) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const toCents = (v) => { const n = parseFloat(String(v).replace(/[$,\s]/g, '')); return isFinite(n) && n >= 0 && n < 1e6 ? Math.round(n * 100) : null; };

// ---- dates as local YYYY-MM-DD
const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const day = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
const today = () => iso(new Date());
const fmtDay = (s, o) => day(s).toLocaleDateString('en-US', o || { weekday: 'short', month: 'short', day: 'numeric' });
const fmtLong = (s) => fmtDay(s, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
const isWknd = (s) => day(s).getDay() % 6 === 0;
const validDate = (s) => /^\d{4}-\d\d-\d\d$/.test(s) && iso(day(s)) === s && s > today() && s < addDays(today(), 1100);
const defaultDate = () => { const n = new Date(); let y = n.getFullYear(); if (new Date(y, 5, 8) - n < 6e9) y++; const d = new Date(y, 5, 8); while (d.getDay() !== 6) d.setDate(d.getDate() + 1); return iso(d); };
// Barbur's stated ideal: deliver the day before, collect the day after. Without weekend pickup, weekend returns move to Monday.
function windowFor(date, weekend) {
  const next = addDays(date, 1), falls = isWknd(next); let pickup = next;
  if (falls && !weekend) while (isWknd(pickup)) pickup = addDays(pickup, 1);
  return { deliver: addDays(date, -1), pickup, falls };
}

// ---- storage
const KEY = 'barbur-demo-v1', DRAFT = 'barbur-demo-draft';
const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const clone = (x) => JSON.parse(JSON.stringify(x));
let DB = null;
const price = (id) => (DB && DB.prices[id] != null ? DB.prices[id] : ITEMS[id].pub);
const stock = (id) => (DB && DB.stock[id] != null ? DB.stock[id] : ITEMS[id].stock);
const save = () => lsSet(KEY, DB);

// ---- layout: which tables fit in a footprint, to scale in feet
const danceDims = (n) => { let best = null; for (let a = 1; a <= n; a++) { const b = Math.ceil(n / a), waste = a * b - n, s = waste * 3 + Math.abs(a * 3 - b * 4); if (!best || s < best.s) best = { s, x: a * 3, y: b * 4, a, b }; } return best; };
function layout(W, L, n, seating, service, panels, tight) {
  const out = { W, L, tables: [], service: [], dance: null, ok: true }, perCol = Math.max(1, Math.floor((W - 1) / 8.5));
  const sCols = Math.ceil(service / perCol), sW = sCols * 6.5;
  for (let i = 0; i < service; i++) { const c = Math.floor(i / perCol), inCol = Math.min(perCol, service - c * perCol); out.service.push({ x: 2.6 + c * 6.5, y: W / 2 + ((i % perCol) - (inCol - 1) / 2) * 8.5 }); }
  let dW = 0;
  if (panels) { let d = danceDims(panels); let x = d.x, y = d.y, rot = false; if (y > W - 2 || (x <= W - 2 && x > y)) { [x, y] = [y, x]; rot = true; } if (y > W - 1) out.ok = false; dW = x + 3; out.dance = { x: L - x - 1.5, y: (W - y) / 2, w: x, h: y, panels, px: rot ? 4 : 3, py: rot ? 3 : 4 }; }
  const X = L - sW - dW - (sW ? 0.5 : 0); let pick = null;
  for (const [cx, cy] of tight ? SEATING[seating].cells.map((c) => c.map((v) => v * .95)) : SEATING[seating].cells) { const cols = Math.floor(X / cx + 1e-6), rows = Math.floor(W / cy + 1e-6), cap = Math.max(0, cols) * rows; if (cap && (!pick || Math.min(cap, n) > Math.min(pick.cap, n) || (cap >= n && pick.cap >= n && cap > pick.cap))) pick = { cx, cy, cols, rows, cap }; }
  const place = pick ? Math.min(n, pick.cap) : 0; if (place < n || X < 0) out.ok = false;
  if (place) { const used = Math.ceil(place / pick.rows), step = Math.min(X / used, pick.cx * 1.45), x0 = sW + (sW ? .5 : 0) + (X - step * used) / 2; for (let i = 0; i < place; i++) { const c = Math.floor(i / pick.rows), inCol = Math.min(pick.rows, place - c * pick.rows); out.tables.push({ x: x0 + step * (c + .5), y: W * ((i % pick.rows) + .5) / inCol, long: pick.cx > pick.cy ? 'x' : 'y' }); } }
  out.placed = place; return out;
}

// ---- quantity rules. ov = customer overrides by line key
const DEFAULTS = () => ({ event: 'wedding', guests: 80, seating: 'round', date: defaultDate(), linen: 'Ivory', chair: '', tent: '', ov: {}, zip: '97223', service: 'curbside', weekend: false, protect: 'waiver' });
function plan(c) {
  const ev = EVENTS[c.event], st = SEATING[c.seating], g = c.guests, ck = c.seating === 'cocktail', lines = [], q = {};
  const cold = validDate(c.date) && [10, 11, 12, 1, 2, 3, 4].includes(+c.date.slice(5, 7));
  const add = (key, id, rec, why, suffix) => { rec = Math.max(0, Math.ceil(rec)); const o = c.ov[key], qty = o == null ? rec : o; q[key] = qty; lines.push({ key, id, group: ITEMS[id].group, name: ITEMS[id].name + (suffix || ''), qty, rec, why, price: price(id), edited: o != null && o !== rec }); return qty; };
  const tables = add('tables', st.table, g / st.seats, '1 per ' + st.seats + ' guests');
  if (ck) add('stools', 'stool', g / 2, 'Seats for half the guests'); else add('chairs', c.chair || ev.chair, g, '1 per guest');
  const chaf = Math.max(2, Math.ceil(g / 25)), chQ = c.ov.chafers == null ? chaf : c.ov.chafers;
  const disp = 2 * Math.ceil(g / 80), dQ = c.ov.dispensers == null ? disp : c.ov.dispensers;
  const urnR = ev.coffee ? Math.ceil(g / 80) : 0, uQ = c.ov.urns == null ? urnR : c.ov.urns;
  const svc = add('service', 'table8', Math.ceil(chQ / 2) + Math.ceil((dQ + uQ) / 4), 'Buffet and drink stations');
  const rl = ck || c.seating === 'round';
  add('linens', rl ? (ev.formal ? 'linen102' : 'linen90') : 'linen108', tables, '1 per guest table', ', ' + c.linen);
  add('serviceLinens', 'linen120', svc, '1 per service table', ', ' + c.linen);
  add('napkins', 'napkin', g, '1 per guest', ', ' + c.linen);
  if (ck) { add('small', 'plate6', g * 2, '2 per guest'); add('forks', 'forkS', g, '1 per guest'); }
  else { ev.formal ? add('plates', 'plate10', g, '1 per guest') : add('plates', 'plate9', g, '1 per guest'); add('small', 'plate6', g, '1 per guest, for cake'); add('dinnerForks', 'fork', g, '1 per guest'); add('forks', 'forkS', ev.formal ? g : 0, 'Optional second fork'); add('knives', 'knife', g, '1 per guest'); }
  add('water', ev.formal || c.event === 'corporate' ? 'goblet' : 'highball', g, '1 per guest');
  add('wine', 'wine', ev.formal || ck ? g : 0, ev.formal || ck ? '1 per guest' : 'Optional'); add('flutes', 'flute', ev.formal ? g : 0, ev.formal ? '1 per guest, for the toast' : 'Optional');
  add('chafers', ev.formal ? 'chaferD' : 'chaferS', chaf, '1 per 25 guests, at least 2'); add('pans', 'pan', chQ, '1 per chafer');
  add('dispensers', 'dispenser', disp, 'Two drinks, each serving about 80'); add('urns', 'urn', urnR, ev.coffee ? 'About 80 cups each' : 'Optional');
  const panels = add('dance', 'dance', !ev.dance ? 0 : g <= 60 ? 9 : g <= 120 ? 12 : g <= 200 ? 20 : 30, ev.dance ? 'Sized to guest count' : 'Optional');
  // smallest-price canopy that both lists enough guests and holds this layout
  const tryAll = (tight) => TENTS.map((t) => { const lay = layout(t.w, t.l, tables, c.seating, svc, panels, tight); return { t, lay, ok: lay.ok && t.cap >= g }; });
  let fits = tryAll(false); if (!fits.some((f) => f.ok)) fits = tryAll(true); // very large groups: 5% closer spacing
  const rec = fits.filter((f) => f.ok).sort((a, b) => price(a.t.id) - price(b.t.id) || a.t.area - b.t.area)[0] || fits[fits.length - 1];
  const chosen = c.tent === 'none' ? null : fits.find((f) => f.t.id === c.tent) || rec;
  if (chosen) lines.unshift({ key: 'tent', id: chosen.t.id, group: 'Canopy', name: ITEMS[chosen.t.id].name, qty: 1, rec: 1, why: chosen === rec ? 'Smallest-price size that holds this layout' : 'Suggested: ' + rec.t.w + 'x' + rec.t.l, price: price(chosen.t.id), edited: chosen !== rec });
  const per = chosen ? 2 * (chosen.t.w + chosen.t.l) : 0, area = chosen ? chosen.t.area : 0;
  add('lights', 'lights', ev.lights ? per / 30 : 0, ev.lights && chosen ? 'Around the ' + per + ' ft perimeter' : 'Optional');
  add('highbay', 'highbay', ev.bright ? area / 1600 : 0, ev.bright && chosen ? '1 per 1,600 sq ft' : 'Optional');
  add('heaters', 'heater', cold && chosen ? area / 600 : 0, cold ? 'Cool-season date: 1 per 600 sq ft' : 'Optional in warm months');
  add('sidewalls', 'sidewall', cold && chosen ? per / 20 : 0, cold ? 'Cool-season date: full perimeter' : 'Optional in warm months');
  for (const id of ['bar', 'arch', 'pa', 'generator', 'margarita', 'cornhole']) add(id, id, 0, 'Optional');
  const lay = chosen ? chosen.lay : rec.lay;
  const seats = ck ? q.stools : q.chairs;
  return { lines, chosen, rec, lay, tables, seats, svc, open: !chosen, roomy: !chosen || chosen.ok, fits };
}
function quote(c) {
  const p = plan(c), R = DB.rates, lines = p.lines.filter((l) => l.qty > 0), items = lines.reduce((s, l) => s + l.qty * l.price, 0);
  const service = c.service === 'willcall' && p.chosen ? 'curbside' : c.service, zi = DB.zips[c.zip], zone = zi ? R.zones.find((z) => z.id === zi.zone) : null;
  const dv = validDate(c.date), w = dv ? windowFor(c.date, c.weekend && service !== 'willcall') : null;
  const pieces = lines.filter((l) => ['tables', 'chairs', 'stools', 'service'].includes(l.key)).reduce((s, l) => s + l.qty, 0);
  const will = service === 'willcall', delivery = will ? 0 : zone ? zone.rate : null;
  const glove = service === 'glove' ? R.gloveBase + R.glovePiece * pieces : 0, weekend = !will && w && w.falls && c.weekend ? R.weekend : 0;
  const waiver = c.protect === 'waiver' ? Math.round(items * R.waiverPct / 100) : 0, deposit = c.protect === 'deposit' ? Math.round(items * R.depositPct / 100) : 0;
  return { p, lines, items, service, zone, city: zi ? zi.city : '', w, pieces, delivery, glove, weekend, waiver, deposit, total: items + (delivery || 0) + glove + weekend + waiver };
}

// ---- orders and inventory
const COMMIT = [1, 2, 3];
const overlaps = (o, a, b) => o.deliver <= b && o.pickup >= a;
function committed(id, a, b, skip) { return DB.orders.filter((o) => COMMIT.includes(o.status) && o.ref !== skip && overlaps(o, a, b)).reduce((s, o) => s + o.lines.filter((l) => l.id === id).reduce((t, l) => t + l.qty, 0), 0); }
function shortages(lines, a, b, skip) { const need = {}; lines.forEach((l) => { need[l.id] = (need[l.id] || 0) + l.qty; }); return Object.keys(need).map((id) => ({ id, name: ITEMS[id].name, need: need[id], left: Math.max(0, stock(id) - committed(id, a, b, skip)) })).filter((s) => s.need > s.left); }
function makeOrder(c, who, extra) {
  const q = quote(c);
  return Object.assign({ ref: newRef(), created: new Date().toISOString(), status: 0, event: c.event, guests: c.guests, seating: c.seating, date: c.date, deliver: q.w.deliver, pickup: q.w.pickup, zip: q.service === 'willcall' ? '' : c.zip, city: q.service === 'willcall' ? '' : q.city, zone: q.service === 'willcall' ? null : q.zone && { id: q.zone.id, name: q.zone.name }, service: q.service,
    lines: q.lines.map((l) => ({ id: l.id, key: l.key, group: l.group, name: l.name, qty: l.qty, price: l.price })), items: q.items, delivery: q.delivery, glove: q.glove, weekend: q.weekend, waiver: q.waiver, deposit: q.deposit, total: q.total, adjust: 0, memo: '', who }, extra || {});
}
const newRef = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let r; do { r = 'BR-' + Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => A[b % A.length]).join(''); } while (DB.orders.some((o) => o.ref === r)); return r; };
const due = (o) => Math.max(0, o.total + o.adjust);
function seed() {
  DB = { v: 1, prices: {}, stock: {}, rates: clone(RATES0), zips: clone(ZIPS0), orders: [] };
  const D = DEFAULTS(), sat = D.date, lastSat = (() => { let d = addDays(today(), -4); while (day(d).getDay() !== 6) d = addDays(d, -1); return d; })();
  const ago = (n, h) => { const d = new Date(); d.setDate(d.getDate() - n); d.setHours(h, 20, 0, 0); return d.toISOString(); };
  const mk = (c, who, x) => { const real = c.date; const o = makeOrder(Object.assign({}, D, c, { date: validDate(real) ? real : addDays(real, 364) }), who, x); if (o.date !== real) { const sh = -364; o.date = real; o.deliver = addDays(o.deliver, sh); o.pickup = addDays(o.pickup, sh); } DB.orders.push(o); };
  mk({ event: 'party', guests: 60, seating: 'banquet', date: addDays(sat, 1), linen: 'Light Blue', zip: '97062', service: 'curbside', protect: 'deposit' }, { name: 'Marisol Reyes (sample)', email: 'marisol@example.com', phone: '503-555-0142', address: '100 Sample Ln', slot: '8 to 11 AM', notes: 'Graduation party. Side gate is 40 inches wide.' }, { ref: 'BR-SMPL4', created: ago(1, 16), status: 0 });
  mk({ event: 'wedding', guests: 120, date: sat, linen: 'Celadon', zip: '97132', service: 'glove', weekend: true }, { name: 'Hannah Whitlock (sample)', email: 'hannah@example.com', phone: '503-555-0118', address: '200 Sample Orchard Rd', slot: '8 to 11 AM', notes: 'Tent goes on the lower lawn. Gravel drive.' }, { ref: 'BR-SMPL3', created: ago(6, 10), status: 2 });
  mk({ event: 'corporate', guests: 45, date: addDays(today(), 1), linen: 'Grey', zip: '97201', service: 'glove' }, { name: 'Devon Park (sample)', email: 'devon@example.com', phone: '503-555-0173', address: '300 Sample Ave, courtyard', slot: '11 AM to 2 PM', notes: 'Check in at the front desk.' }, { ref: 'BR-SMPL2', created: ago(13, 9), status: 3 });
  mk({ event: 'party', guests: 40, seating: 'cocktail', tent: 'none', date: lastSat, linen: 'Burgundy', service: 'willcall', protect: 'deposit' }, { name: 'Priya Nair (sample)', email: 'priya@example.com', phone: '503-555-0109', address: '', slot: '', notes: 'Indoor 40th birthday.' }, { ref: 'BR-SMPL1', created: ago(24, 14), status: 4 });
  save();
}
function load() { const d = lsGet(KEY); if (d && d.v === 1 && Array.isArray(d.orders) && d.rates && d.zips && d.prices && d.stock) DB = d; else seed(); }
load();

// Repaint by patching the existing nodes, so focus, open menus and in-progress clicks survive
function paint(el, html) { const t = document.createElement('template'); t.innerHTML = html; const a = document.activeElement, k = a && el.contains(a) && a.dataset.fk; morph(el, t.content); if (k && document.activeElement.dataset.fk !== k) { const n = $$('[data-fk]', el).find((x) => x.dataset.fk === k); if (n && !n.disabled) n.focus({ preventScroll: true }); } }
const idOf = (n) => n.nodeType === 1 ? n.nodeName + '|' + (n.dataset.fk || n.dataset.ref || n.dataset.line || n.dataset.week || n.className.toString().split(' ')[0] || '') : '#';
function morph(from, to) {
  const A = [...from.childNodes], B = [...to.childNodes];
  B.forEach((b, i) => {
    const a = A[i]; if (!a) return from.append(b); if (idOf(a) !== idOf(b)) return a.replaceWith(b);
    if (b.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
    for (const at of [...a.attributes]) if (!b.hasAttribute(at.name) && !(at.name === 'open' && a.nodeName === 'DETAILS')) a.removeAttribute(at.name);
    for (const at of b.attributes) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
    morph(a, b);
    if (a.nodeName === 'INPUT') { if (/radio|checkbox/.test(a.type)) a.checked = b.hasAttribute('checked'); else if (a.value !== b.getAttribute('value')) { if (b.hasAttribute('value')) a.value = b.getAttribute('value'); } }
    if (a.nodeName === 'TEXTAREA' && document.activeElement !== a) a.value = b.textContent;
    if (a.nodeName === 'SELECT') { const i = [...b.options].findIndex((o) => o.hasAttribute('selected')); if (i >= 0) a.selectedIndex = i; }
  });
  A.slice(B.length).forEach((n) => n.remove());
}
let toastT; const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200); };

// Printable packing and quote list, used by both views
function sheet(o) {
  const row = (a, b) => b === '' ? '' : '<tr><td colspan="4">' + a + '</td><td>' + b + '</td></tr>';
  $('#sheet').innerHTML = '<div class="sheetbar"><button type="button" class="btn" data-sheet="print">Print or save PDF</button><button type="button" class="btn line" data-sheet="close">Close</button></div><article class="paper"><header><div><b class="wm">Barbur Rentals</b><p>9820 SW Tigard St, Tigard, OR 97223<br>503-246-4268, info@barburrentals.com</p></div><div class="r"><h2>Packing and quote list</h2><p>' + (o.ref ? 'Reference ' + esc(o.ref) : 'Draft, not submitted') + '</p></div></header>' +
  '<dl><div><dt>Event</dt><dd>' + EVENTS[o.event].name + ', ' + o.guests + ' guests</dd></div><div><dt>Event date</dt><dd>' + fmtLong(o.date) + '</dd></div><div><dt>' + (o.service === 'willcall' ? 'Collect from store' : 'Deliver') + '</dt><dd>' + fmtDay(o.deliver) + (o.who && o.who.slot ? ', ' + esc(o.who.slot) : '') + '</dd></div><div><dt>' + (o.service === 'willcall' ? 'Return to store' : 'Pick up') + '</dt><dd>' + fmtDay(o.pickup) + '</dd></div><div><dt>Service</dt><dd>' + SERVICES[o.service] + (o.zip ? ', ' + esc(o.zip + ' ' + o.city) : '') + '</dd></div>' + (o.who ? '<div><dt>Customer</dt><dd>' + esc(o.who.name) + (o.who.address ? '<br>' + esc(o.who.address) : '') + '</dd></div>' : '') + '</dl>' +
  '<table><thead><tr><th>Out</th><th>Back</th><th>Item</th><th>Qty</th><th>Amount</th></tr></thead><tbody>' + GROUPS.map((g) => { const L = o.lines.filter((l) => l.group === g); return L.length ? '<tr class="g"><td colspan="5">' + esc(g) + '</td></tr>' + L.map((l) => '<tr><td><i></i></td><td><i></i></td><td>' + esc(l.name) + ' <small>at ' + usd(l.price) + '</small></td><td>' + l.qty + '</td><td>' + usd(l.qty * l.price) + '</td></tr>').join('') : ''; }).join('') +
  '</tbody><tbody class="sum">' + row('Rental items', usd(o.items)) + row('Delivery and pickup', o.service === 'willcall' ? 'Free' : o.delivery == null ? 'To be quoted' : usd(o.delivery)) + row('White-glove setup and teardown', o.glove ? usd(o.glove) : '') + row('Weekend pickup', o.weekend ? usd(o.weekend) : '') + row('Damage waiver', o.waiver ? usd(o.waiver) : '') + row('Quote adjustment', o.adjust ? usd(o.adjust) : '') + '<tr class="t"><td colspan="4">Estimated total</td><td>' + usd(Math.max(0, o.total + (o.adjust || 0))) + '</td></tr>' + row('Refundable deposit, held separately', o.deposit ? usd(o.deposit) : '') + '</tbody></table>' + (o.who && o.who.notes ? '<p><b>Notes:</b> ' + esc(o.who.notes) + '</p>' : '') + '<p class="fine">Sample estimate from a concept demo. Barbur Rentals confirms final availability and rates. Delivery, setup, waiver and deposit figures are samples.</p></article>';
  $('#sheet').showModal();
}
