(() => {
const A = window.RV_DATA, KEY = 'reedville.v1.';
const clone = (o) => JSON.parse(JSON.stringify(o));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const money = (n) => (n < 0 ? '\u2212' : '') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const day = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
const today = () => iso(new Date());
const fmtDate = (s, o = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) => (s ? day(s).toLocaleDateString('en-US', o) : 'Date not set');
const fmtTime = (t) => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return (h % 12 || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' am' : ' pm'); };
const saturdayAfter = (n) => { let s = addDays(today(), n); while (day(s).getDay() !== 6) s = addDays(s, 1); return s; };
const load = (k, f) => { try { const v = JSON.parse(localStorage.getItem(KEY + k)); return v ?? f; } catch { return f; } };
const save = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); return true; } catch { return false; } };

const S = {};
const dish = (id) => S.rates.dishes.find((d) => d.id === id);
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);

// Spread total across keys in proportion to weights, exact to the guest.
function spread(total, ids, weights) {
  const w = ids.map((i) => weights[i] || 0), t = w.reduce((a, b) => a + b, 0), out = {};
  const raw = ids.map((_, i) => (t ? total * w[i] / t : total / ids.length));
  raw.forEach((v, i) => (out[ids[i]] = Math.floor(v)));
  let left = total - sum(out);
  raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, left).forEach(([, i]) => out[ids[i]]++);
  return out;
}
function fixSplit(e) {
  const ids = e.picks.entree, s = e.split || {};
  if (!ids.length) { e.split = {}; return; }
  const same = ids.length === Object.keys(s).length && ids.every((i) => i in s);
  if (same && sum(s) === e.guests) return;
  e.split = spread(e.guests, ids, same ? s : {});
}
function setSplit(e, id, v) {
  v = Math.max(0, Math.min(e.guests, Math.round(+v) || 0));
  const others = e.picks.entree.filter((i) => i !== id);
  if (!others.length) { e.split = { [id]: e.guests }; return; }
  e.split = { ...spread(e.guests - v, others, e.split), [id]: v };
}
const staffNeed = (e, R = S.rates) => { const s = R.styles[e.style]; return s.staff === 'no' || !s.ratio ? 0 : Math.ceil(e.guests / s.ratio); };
const chaferCount = (e) => { const hot = ['entree', 'side', 'app'].flatMap((c) => e.picks[c]).filter((i) => dish(i)?.hot).length; return hot * Math.ceil(e.guests / 75); };

function quote(e, R = S.rates) {
  const st = R.styles[e.style], g = e.guests, L = [], add = (k, label, detail, amt, grp) => { if (amt) L.push({ k, label, detail, amt: r2(amt), grp }); };
  add('base', st.name, g + ' × ' + money(st.base), g * st.base, 'food');
  for (const [c, , one] of A.courses) {
    const n = e.picks[c].length - st.inc[c];
    if (n > 0) {
      const rate = c === 'entree' && e.style === 'plated' ? R.extra.choice : R.extra[c];
      add('x-' + c, n + ' added ' + one + (c === 'entree' && e.style === 'plated' ? ' choice' : '') + (n > 1 ? 's' : ''), g + ' × ' + money(rate * n), g * rate * n, 'food');
    }
  }
  for (const id of A.courses.flatMap(([c]) => e.picks[c])) {
    const d = R.dishes.find((x) => x.id === id); if (!d || !d.sup) continue;
    const n = d.c === 'entree' && e.style === 'plated' ? e.split[id] || 0 : g;
    add('s-' + id, d.name + ' supplement', n + ' × ' + money(d.sup), n * d.sup, 'food');
  }
  const servers = st.staff !== 'no' && (e.servers || st.staff === 'req') ? staffNeed(e, R) + e.moreServers : 0;
  add('servers', 'Servers', servers + ' × ' + R.serverHours + ' hr × ' + money(R.serverRate), servers * R.serverHours * R.serverRate, 'staff');
  const bar = st.staff === 'no' ? 'none' : e.bar, tenders = bar === 'none' ? 0 : Math.ceil(g / R.barRatio);
  add('bar', tenders > 1 ? 'Bartenders' : 'Bartender', tenders + ' × ' + R.serverHours + ' hr × ' + money(R.barRate), tenders * R.serverHours * R.barRate, 'staff');
  if (bar === 'house') add('bev', 'Beverages from Reedville', g + ' × ' + money(R.bev), g * R.bev, 'food');
  if (e.china) add('china', 'China, flatware and glassware', g + ' × ' + money(R.china), g * R.china, 'rent');
  const tables = Math.ceil(g / 8);
  if (e.linen) add('linen', 'Table linens', tables + ' tables × ' + money(R.linen), tables * R.linen, 'rent');
  const ch = e.chafers ? chaferCount(e) : 0;
  if (e.chafers) { add('setup', 'Buffet setup', 'flat', R.setup, 'rent'); add('chafers', 'Chafing dishes', ch + ' × ' + money(R.chafer), ch * R.chafer, 'rent'); }
  add('delivery', 'Delivery and travel', 'flat sample rate', R.delivery, 'rent');
  const fb = L.filter((l) => l.grp === 'food').reduce((a, l) => a + l.amt, 0);
  add('fee', 'Service charge', R.fee + '% of food and beverage', fb * R.fee / 100, 'fee');
  const total = r2(L.reduce((a, l) => a + l.amt, 0)), deposit = r2(total * R.deposit / 100);
  return { lines: L, total, deposit, balance: r2(total - deposit), per: r2(total / g), servers, tenders, chafers: ch, depPct: R.deposit };
}
// Total after an owner adjustment
const final = (o) => { const total = Math.max(0, r2(o.q.total + (o.adj || 0))), deposit = r2(total * o.q.depPct / 100); return { total, deposit, balance: r2(total - deposit), per: r2(total / o.e.guests) }; };

function coverage(e) {
  const cs = A.courses.filter(([c]) => e.picks[c].length), out = [];
  for (const [k, label] of A.diets) {
    if (!e.diet[k]) continue;
    out.push({ k, label, n: e.diet[k], cells: cs.map(([c, name]) => {
      const v = e.picks[c].map((i) => dish(i)?.d[k] || 0), s = v.includes(1) ? 1 : v.includes(2) ? 2 : 0;
      const fix = s ? null : S.rates.dishes.find((d) => d.c === c && !d.off && d.d[k] === 1 && !e.picks[c].includes(d.id));
      return { c, name, s, fix };
    }) });
  }
  return out;
}
function platedGaps(e) {
  if (e.style !== 'plated') return [];
  const plates = (k) => e.picks.entree.reduce((a, i) => a + (dish(i)?.d[k] === 1 ? e.split[i] || 0 : 0), 0), m = [];
  if (e.diet.v + e.diet.vg > plates('v')) m.push(plates('v') + ' vegetarian plates for ' + (e.diet.v + e.diet.vg) + ' vegetarian and vegan guests.');
  if (e.diet.vg > plates('vg')) m.push(plates('vg') + ' vegan plates for ' + e.diet.vg + ' vegan guests.');
  return m;
}
function portions(o) {
  const { e, menu } = o, R = S.rates, n = {};
  menu.forEach((d) => (n[d.c] = (n[d.c] || 0) + 1));
  return menu.map((d) => {
    let q = e.guests, unit = 'portions';
    if (d.c === 'app') { q = e.guests * R.pcs; unit = 'pieces'; }
    else if (d.c === 'entree') q = e.style === 'plated' ? e.split[d.id] || 0 : n.entree > 1 ? Math.ceil(e.guests * (1 + R.buffer / 100) / n.entree) : e.guests;
    return { ...d, q, unit: e.style === 'plated' && d.c === 'entree' ? 'plates' : unit };
  });
}
const onDate = (s) => S.orders.filter((o) => o.e.date === s);
const booked = (s) => onDate(s).filter((o) => ['Booked', 'Completed'].includes(o.status));
const dateState = (s) => (s < addDays(today(), 14) ? 'soon' : S.blocks.includes(s) ? 'closed' : booked(s).length >= S.rates.cap ? 'full' : 'open');

const blank = (type = 'wedding') => {
  const p = clone(A.presets[type]);
  const e = { type, style: p.style, guests: p.guests, picks: p.picks, split: {}, diet: { v: 0, vg: 0, gf: 0, df: 0 }, date: '', time: '17:00', servers: true, moreServers: 0, bar: 'none', china: false, linen: false, chafers: false, touched: false };
  for (const c in e.picks) e.picks[c] = e.picks[c].filter((i) => dish(i) && !dish(i).off);
  fixSplit(e); return e;
};
const newRef = () => { const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let r; do { r = 'RC-' + Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => a[b % a.length]).join(''); } while (S.orders?.some((o) => o.ref === r)); return r; };
const makeOrder = (e, contact, kind, x = {}) => ({
  ref: newRef(), created: new Date().toISOString(), status: 'New Inquiry', kind, contact, e: clone(e), q: quote(e), adj: 0, adjNote: '', paid: false, notes: '', fresh: true,
  menu: A.courses.flatMap(([c]) => e.picks[c].map((i) => ({ id: i, c, name: dish(i).name, d: { ...dish(i).d } }))), ...x
});
function seed() {
  const ago = (h) => new Date(Date.now() - h * 36e5).toISOString(), near = saturdayAfter(20);
  const mk = (type, o, contact, kind, x) => { const e = Object.assign(blank(type), o); fixSplit(e); return makeOrder(e, contact, kind, { fresh: false, ...x }); };
  const c = (name, n, venue, notes = '') => ({ name, email: name.split(' ')[0].toLowerCase() + '@example.com', phone: '(503) 555-01' + n, venue, notes });
  return [
    mk('wedding', { guests: 135, style: 'family', date: saturdayAfter(170), time: '16:30', bar: 'client', china: true, linen: true, diet: { v: 11, vg: 4, gf: 7, df: 5 } }, c('Marisol Tennant', 14, 'Private residence, Helvetia', 'Ceremony ends at 4. We have a walk-in cooler on site.'), 'Date request', { ref: 'RC-7KM2Q', created: ago(5), fresh: true }),
    mk('corporate', { guests: 48, date: addDays(saturdayAfter(45), 4), time: '11:45', diet: { v: 6, vg: 2, gf: 4, df: 3 } }, c('Devin Oakes', 27, 'Office, Tanasbourne', 'Loading dock is on the north side.'), 'Quote request', { ref: 'RC-4WTHX', created: ago(52), status: 'Tasting / Menu Review' }),
    mk('holiday', { guests: 36, date: near, time: '18:00', bar: 'house', china: true, linen: true, diet: { v: 3, vg: 2, gf: 4, df: 1 }, split: { steak: 28, portobello: 8 } }, c('Priya Lindqvist', 33, 'Private residence, Lake Oswego'), 'Date request', { ref: 'RC-9DPLC', created: ago(24 * 31), status: 'Booked', paid: true, notes: 'Host wants dessert served at 8.' }),
    mk('milestone', { guests: 80, date: near, time: '13:00', chafers: true, diet: { v: 8, vg: 1, gf: 5, df: 4 } }, c('Harold Beck', 41, 'Community hall, Aloha', 'Outlets on the back wall only.'), 'Date request', { ref: 'RC-3FZRB', created: ago(24 * 40), status: 'Booked', paid: true })
  ];
}
function boot() {
  S.rates = load('rates', null) || clone(A.rates); S.blocks = load('blocks', []);
  S.orders = load('orders', null); if (!Array.isArray(S.orders)) { S.orders = []; S.orders = seed(); save('orders', S.orders); }
  S.e = load('draft', null);
  if (!S.e || !S.rates.styles[S.e.style]) { S.e = blank(); let d = saturdayAfter(150); while (dateState(d) !== 'open') d = addDays(d, 7); S.e.date = d; }
  tidy();
}
// Drop dishes the owner has switched off and dates that are no longer free
function tidy() {
  for (const c in S.e.picks) S.e.picks[c] = S.e.picks[c].filter((i) => dish(i) && !dish(i).off);
  if (S.e.date && dateState(S.e.date) !== 'open') S.e.date = '';
  fixSplit(S.e);
}
const saveAll = () => ['rates', 'blocks', 'orders'].every((k) => save(k, S[k]));
const saveDraft = () => save('draft', S.e);
function reset() { ['rates', 'blocks', 'orders', 'draft'].forEach((k) => localStorage.removeItem(KEY + k)); boot(); }

const tags = (d) => A.diets.filter(([k]) => d[k] === 1).map((x) => x[2]).join(' ');
function sheet(e, q, x = {}) {
  const menu = x.menu || A.courses.flatMap(([c]) => e.picks[c].map((i) => ({ ...dish(i) }))), f = x.fin || q, dl = e.date;
  const course = A.courses.map(([c, n]) => { const m = menu.filter((d) => d.c === c); return m.length ? '<section><h3>' + n + '</h3>' + m.map((d) => '<p>' + esc(d.name) + (c === 'entree' && e.style === 'plated' ? ' <span>(' + (e.split[d.id] || 0) + ' plates)</span>' : '') + (tags(d.d) ? ' <small>' + tags(d.d) + '</small>' : '') + '</p>').join('') + '</section>' : ''; }).join('');
  const diet = A.diets.filter(([k]) => e.diet[k]).map(([k, n]) => e.diet[k] + ' ' + n.toLowerCase()).join(', ') || 'None noted';
  return '<article class="sheet"><header><img src="assets/logo.png" alt="Reedville Catering" width="62" height="71"><div><h2>Event menu and quote summary</h2><p>' + (x.ref ? 'Reference ' + esc(x.ref) + '. ' : '') + 'Prepared ' + fmtDate(today()) + '.</p></div></header>' +
  '<dl><div><dt>Event</dt><dd>' + A.types[e.type] + '</dd></div><div><dt>Service</dt><dd>' + esc(S.rates.styles[e.style].name) + '</dd></div><div><dt>Guests</dt><dd>' + e.guests + '</dd></div><div><dt>Date</dt><dd>' + fmtDate(e.date) + (e.time ? ', ' + fmtTime(e.time) : '') + '</dd></div>' + (x.contact ? '<div><dt>Contact</dt><dd>' + esc(x.contact.name) + '</dd></div><div><dt>Location</dt><dd>' + esc(x.contact.venue || 'Not given') + '</dd></div>' : '') + '<div class="wide"><dt>Dietary needs</dt><dd>' + diet + '</dd></div></dl>' +
  '<div class="cols"><div class="smenu">' + (course || '<p>No dishes chosen yet.</p>') + '<p class="key">V vegetarian, VG vegan, GF gluten-free, DF dairy-free as described. The kitchen confirms every dietary need.</p></div>' +
  '<div><table><tbody>' + q.lines.map((l) => '<tr><th>' + esc(l.label) + '<small>' + esc(l.detail) + '</small></th><td>' + money(l.amt) + '</td></tr>').join('') + (x.adj ? '<tr><th>' + esc(x.adjNote || 'Adjustment') + '</th><td>' + money(x.adj) + '</td></tr>' : '') +
  '</tbody><tfoot><tr><th>Sample total</th><td>' + money(f.total) + '</td></tr><tr><th>Per guest</th><td>' + money(f.per) + '</td></tr><tr><th>' + q.depPct + '% booking deposit</th><td>' + money(f.deposit) + '</td></tr><tr><th>Balance</th><td>' + money(f.balance) + '</td></tr></tfoot></table>' +
  (dl ? '<p class="key">Menu and service decisions due ' + fmtDate(addDays(dl, -30)) + '. Final guest count due ' + fmtDate(addDays(dl, -14)) + '.</p>' : '') + '</div></div>' +
  '<footer><strong>Sample estimate, not a contract.</strong> All rates are placeholders. Reedville Catering confirms the final menu and quote. 2975 SE Cornelius Pass Rd, Suite D, Hillsboro, OR 97123. 503-642-9898. events@reedvillecatering.com</footer></article>';
}
// Replace markup and keep keyboard focus where it was
function paint(el, html) {
  const a = document.activeElement, id = el.contains(a) ? a.id : ''; const st = el.scrollTop; el.innerHTML = html; el.scrollTop = st;
  if (id) document.getElementById(id)?.focus({ preventScroll: true });
}
let tt; const toast = (m) => { const t = document.getElementById('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3200); };
const printHTML = (h) => { document.getElementById('print').innerHTML = h; const im = [...document.querySelectorAll('#print img')]; Promise.all(im.map((i) => i.decode().catch(() => {}))).then(() => window.print()); };
window.RV = { A, S, KEY, esc, money, r2, iso, day, addDays, today, fmtDate, fmtTime, dish, sum, fixSplit, setSplit, staffNeed, quote, final, coverage, platedGaps, portions, onDate, booked, dateState, blank, makeOrder, boot, tidy, save, saveAll, saveDraft, reset, sheet, paint, toast, printHTML, tags, clone };
boot();
})();
