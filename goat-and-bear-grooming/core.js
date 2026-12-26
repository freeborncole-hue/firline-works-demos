'use strict';
const KEY = 'goat-bear-demo-v1';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = (o) => JSON.parse(JSON.stringify(o));
const money = (n) => '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
const by = (list, id) => list.find((x) => x.id === id);

/* ---------- dates and times ---------- */
const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const dt = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = dt(s); d.setDate(d.getDate() + n); return iso(d); };
const today = () => iso(new Date());
const dayDiff = (a, b) => Math.round((dt(b) - dt(a)) / 864e5);
const fmtDate = (s, o = { weekday: 'long', month: 'long', day: 'numeric' }) => dt(s).toLocaleDateString('en-US', o);
const fmtShort = (s) => fmtDate(s, { weekday: 'short', month: 'short', day: 'numeric' });
const fmtT = (m) => { const h = Math.floor(m / 60); return (h % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (h < 12 ? ' AM' : ' PM'); };
const fmtDur = (m) => m < 60 ? m + ' min' : Math.floor(m / 60) + ' hr' + (m % 60 ? ' ' + (m % 60) + ' min' : '');
const STEP = 30, OPEN = 420, CLOSE = 1020;
const hours = (date) => dt(date).getDay() === 0 ? [480, 960] : [420, 1020];

/* ---------- state ---------- */
let S;
function seeds(t) {
  const a = (o) => Object.assign({ seed: true, created: dt(t).getTime() - 864e5, pets: 1, no: 1, vax: 'Current', temper: 'Easygoing', health: '', addons: [], existing: true, finalPrice: null, ownerNotes: '', condition: 'ok', note: '' }, o);
  const g = ROTA[dt(t).getDay()], n = [1, 2, 3].map((i) => addDays(t, i)).find((x) => !/-(12-25|01-01)$/.test(x)), g2 = ROTA[dt(n).getDay()];
  const list = [
    a({ id: 'GB-2041', ref: 'GB-2041', date: t, start: 480, groomer: g[1], status: 'Ready for Pickup', pet: 'Biscuit', breed: 'Cavalier King Charles Spaniel', size: 's', coat: 'long', fur: 'apricot', service: 'groom', addons: ['teeth'], owner: 'Dana Whitlock', phone: '(503) 555-0142', email: 'dana@example.com', ownerNotes: 'Likes the towel over his head for the dryer.' }),
    a({ id: 'GB-2044', ref: 'GB-2044', date: t, start: 540, groomer: g[0], status: 'On Table', pet: 'Juniper', breed: 'Standard Poodle', size: 'l', coat: 'curly', fur: 'black', service: 'groom', addons: ['dremel'], temper: 'Nervous', owner: 'Marcus Oyelaran', phone: '(503) 555-0117', email: 'marcus@example.com', ownerNotes: 'Startles at clippers near the ears. Scissor instead.' }),
    a({ id: 'GB-2046', ref: 'GB-2046', date: t, start: 810, groomer: g[3], status: 'Confirmed', pet: 'Moose', breed: 'Bernese Mountain Dog', size: 'xl', coat: 'double', fur: 'brown', service: 'bath', addons: ['deshed'], condition: 'light', owner: 'Priya Raman', phone: '(971) 555-0163', email: 'priya@example.com', health: 'Arthritis in back hips' }),
    a({ id: 'GB-2049', ref: 'GB-2049', date: n, start: 600, groomer: g2[1], status: 'Requested', pet: 'Pickle', breed: 'Mini Goldendoodle', size: 'm', coat: 'curly', fur: 'cream', service: 'puppy', existing: false, vax: 'Due soon', owner: 'Elena Sorto', phone: '(503) 555-0188', email: 'elena@example.com', note: 'First visit. She is 16 weeks old.' }),
  ];
  list.forEach((x) => { const q = quote(x, DEFAULT_SHEET); x.est = q.est; x.dur = q.dur; x.lines = q.lines; });
  return list;
}
function fresh() {
  const t = today(), y = dt(t).getFullYear();
  const s = { v: 1, seedDate: t, sheet: clone(DEFAULT_SHEET), appts: [], blocks: [], breaksOff: {}, closed: {}, newClients: { kristin: false } };
  [y, y + 1].forEach((k) => { s.closed[k + '-12-25'] = 'Christmas Day (sample closure)'; s.closed[k + '-01-01'] = 'New Year’s Day (sample closure)'; });
  s.appts = seeds(t);
  return s;
}
function load() {
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  if (!S || S.v !== 1) { S = fresh(); save(); return; }
  /* keep the untouched sample dogs on "today" when the demo is reopened on a later day */
  if (S.seedDate !== today()) {
    const real = S.appts.filter((a) => !a.seed);
    const kept = seeds(today()).filter((s) => S.appts.some((a) => a.seed && a.id === s.id) && !real.some((r) => r.date === s.date && r.groomer === s.groomer && r.start < s.start + s.dur && s.start < r.start + r.dur));
    S.appts = [...real, ...kept]; S.seedDate = today(); save();
  }
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('This browser is blocking storage, so changes will not be saved.'); } }

/* ---------- price and time ---------- */
const rowFor = (dog) => dog.service === 'groom' && dog.coat === 'curly' ? 'doodle' : dog.service;
const allowsAddon = (service, a) => !(service === 'express' && a !== 'dremel' && a !== 'teeth' && a !== 'balm');
function quote(dog, sheet = S.sheet) {
  const row = sheet.rows[rowFor(dog)], z = dog.size, lo = +row.lo[z], hi = Math.max(+row.hi[z], lo);
  const f = Math.min(1, by(COATS, dog.coat).f + by(CONDITIONS, dog.condition).f);
  const base = lo === hi ? lo : Math.min(hi, Math.max(lo, Math.round((lo + (hi - lo) * f) / 5) * 5));
  const lines = [{ name: by(SERVICES, dog.service).name, amt: base, sample: !!row.sample }];
  let dur = +row.min[z];
  const add = (id) => { const a = sheet.addons[id]; lines.push({ name: a.name, amt: +a.by[z], sample: !!a.sample, id }); dur += +a.min; };
  ADDON_PICK.filter((id) => dog.addons.includes(id) && allowsAddon(dog.service, id)).forEach(add);
  if (dog.condition === 'heavy' && dog.service !== 'express') add('demat');
  return { lines, base, lo, hi, est: lines.reduce((s, l) => s + l.amt, 0), dur, published: !row.sample };
}

/* ---------- calendar ---------- */
const active = (a) => a.status !== 'Cancelled';
const accepts = (g, existing) => existing || S.newClients[g] !== false;
function busy(date, g, skip) {
  const out = [];
  if (S.closed[date]) return [{ start: OPEN, end: CLOSE, type: 'closed', label: S.closed[date] }];
  S.appts.forEach((a) => { if (active(a) && a.date === date && a.groomer === g && a.id !== skip) out.push({ start: a.start, end: a.start + a.dur, type: 'appt', id: a.id, label: a.pet }); });
  S.blocks.forEach((b) => { if (b.date === date && b.groomer === g) out.push({ start: b.start, end: b.end, type: 'block', id: b.id, label: b.reason }); });
  const i = ROTA[dt(date).getDay()].indexOf(g);
  if (i >= 0 && !S.breaksOff[date + '|' + g]) { const s = 690 + i * 30; if (!out.some((o) => o.start < s + 30 && s < o.end)) out.push({ start: s, end: s + 30, type: 'break', label: 'Break' }); }
  return out;
}
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
function isFree(date, g, start, dur, skip) {
  const [o, c] = hours(date);
  if (start < o || start + dur > c || date < today() || (date === today() && start < nowMin() + 30)) return false;
  if (!ROTA[dt(date).getDay()].includes(g)) return false;
  return !busy(date, g, skip).some((b) => b.start < start + dur && start < b.end);
}
/* where each dog goes if the visit starts at this groomer and time, or null */
function plan(date, g, start, durs, mode, existing) {
  if (!accepts(g, existing)) return null;
  if (mode === 'back') {
    const total = durs.reduce((a, b) => a + b, 0);
    if (!isFree(date, g, start, total)) return null;
    let t = start; return durs.map((dur) => { const p = { g, start: t, dur }; t += dur; return p; });
  }
  const used = [], out = [];
  for (let i = 0; i < durs.length; i++) {
    const pick = i === 0 ? (isFree(date, g, start, durs[0]) ? g : null)
      : ROTA[dt(date).getDay()].find((x) => !used.includes(x) && accepts(x, existing) && isFree(date, x, start, durs[i]));
    if (!pick) return null;
    used.push(pick); out.push({ g: pick, start, dur: durs[i] });
  }
  return out;
}
function openings(date, durs, mode, existing, only) {
  const out = [], [o, c] = hours(date);
  for (let t = o; t < c; t += STEP) for (const g of ROTA[dt(date).getDay()]) if ((!only || only === g) && plan(date, g, t, durs, mode, existing)) out.push({ g, t });
  return out;
}
const newRef = () => { let r; do { r = 'GB-' + (3000 + Math.floor(Math.random() * 6999)); } while (S.appts.some((a) => a.ref === r)); return r; };

/* ---------- small ui helpers ---------- */
function paint(el, html) {
  const a = document.activeElement, id = a && el.contains(a) ? a.id : '', sel = id && a.type === 'text' ? [a.selectionStart, a.selectionEnd] : null, sc = el.scrollLeft;
  el.innerHTML = html;
  if (sc) el.scrollLeft = sc;
  if (id) { const n = document.getElementById(id); if (n) { n.focus({ preventScroll: true }); if (sel) try { n.setSelectionRange(...sel); } catch (e) { /* not a text field */ } } }
}
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3600); }
function laneHead(date, groomers, existing = true) {
  const [o, c] = hours(date); let h = '';
  for (let t = OPEN; t < CLOSE; t += STEP) h += '<span class="tick' + (t % 60 ? ' half' : '') + '" style="--c:' + ((t - OPEN) / STEP + 2) + ';--s:1;--r:1">' + (t % 60 ? '' : fmtT(t).replace(':00 ', ' ')) + '</span>';
  groomers.forEach((g, i) => { h += '<span class="who" style="--c:1;--s:1;--r:' + (i + 2) + '">' + GROOMERS[g].name + (accepts(g, existing) ? '' : '<small>No new clients</small>') + '</span>'; });
  return h;
}
const lanePos = (start, end, i) => '--c:' + ((start - OPEN) / STEP + 2) + ';--s:' + ((end - start) / STEP) + ';--r:' + (i + 2);
