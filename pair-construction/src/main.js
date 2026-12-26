import { TYPES, TIERS, PALS, TRADES, T, buildRoom, planSVG, dims, usable, qty } from './model.js';
import { RATES0, estimate, schedule, STARTS } from './price.js';
import { Stage } from './stage.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const usd = (n) => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US'), rangeT = (a, z) => usd(a) + '–' + usd(z);
const clone = (o) => JSON.parse(JSON.stringify(o)), iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), day = (s) => new Date(s + 'T12:00'), plus = (n, d = new Date()) => { const x = new Date(d); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() + n); return x; };
const fd = (d, o = { month: 'short', day: 'numeric' }) => (typeof d === 'string' ? day(d) : d).toLocaleDateString('en-US', o), wk = { weekday: 'short', month: 'short', day: 'numeric' };
const CITIES = ['Sherwood', 'Tigard', 'Tualatin', 'Lake Oswego', 'West Linn', 'Wilsonville', 'Beaverton', 'Hillsboro', 'Newberg', 'Another nearby city'];
const STAGES = ['New Brief', 'Walkthrough Scheduled', 'Estimate Sent', 'Contract Signed', 'In Construction'];
const TIMES = ['8:00 AM', '9:30 AM', '11:00 AM', '1:00 PM', '2:30 PM', '4:00 PM'], WINDOWS = { am: 'Weekday morning', pm: 'Weekday afternoon', any: 'Any weekday time' };
const KEY = 'pairdemo.v1.';
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(KEY + k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); return true; } catch { return false; } };

const fresh = (type) => ({ type, sf: TYPES[type].def, tier: 'mid', pal: 'walnut', on: [...TYPES[type].on], start: 'q1', city: 'Sherwood' });
const okCfg = (c) => c && TYPES[c.type] && TIERS[c.tier] && PALS[c.pal] && STARTS[c.start] && Array.isArray(c.on) && CITIES.includes(c.city) && c.sf >= TYPES[c.type].min && c.sf <= TYPES[c.type].max;
const okRates = (r) => r && r.types && Object.keys(RATES0.types).every((k) => r.types[k]) && r.trades && r.tiers && isFinite(r.low);
let cfg = load('draft'), rates = load('rates'), leads = load('leads'); if (!okCfg(cfg)) cfg = fresh('kitchen'); cfg.on = cfg.on.filter((k) => T[k] && usable(cfg.type, k)); if (!okRates(rates)) rates = clone(RATES0);
let mode = '3d', photos = [], sent = null, room, est, stage, contact = {};

/* ---------- records ---------- */
function makeLead(c, who, extra = {}) {
  const e = estimate(c, rates), s = schedule(c, extra.created ? new Date(extra.created) : new Date());
  return { id: crypto.getRandomValues(new Uint32Array(2)).join(''), created: new Date().toISOString(), cfg: clone(c), ...who, stage: 0, lines: e.lines, low: e.low, high: e.high, weeks: s.weeks, edit: {}, extra: [], notes: '', visit: null, photos: [], log: [], ...extra };
}
function seed() {
  const ago = (n, h) => { const d = plus(-n); d.setHours(h, 12); return d.toISOString(); }, wkday = (n) => { let d = plus(n); while (d.getDay() % 6 === 0 || /-(12-2[45]|12-31|01-01)$/.test(iso(d))) d = plus(1, d); return iso(d); };
  const c = (type, sf, tier, pal, city, start, off = []) => ({ ...fresh(type), sf, tier, pal, city, start, on: TYPES[type].on.filter((k) => !off.includes(k)) });
  const L = (n, ref, conf, name, email, phone, msg, st, x) => makeLead(conf, { name, email, phone, address: '', msg, pref: { date: '', win: 'any' } }, { ref, created: ago(n, 8 + n % 7), stage: st, ...x });
  return [
    L(1, 'PAIR-7QK2', c('primary', 135, 'luxury', 'oak', 'Lake Oswego', 'q1'), 'Dana Whitlock (sample)', 'dana@example.com', '503-555-0142', 'Current shower is too small. We would like a separate tub if it fits.', 0, { log: [[ago(1, 9), 'Brief received']] }),
    L(4, 'PAIR-4MXD', c('kitchen', 210, 'mid', 'forest', 'Tigard', 'q1'), 'Marcus Oyelaran (sample)', 'marcus@example.com', '503-555-0117', 'Hoping to open the kitchen to the dining room.', 1, { visit: { date: wkday(3), time: '9:30 AM' }, notes: 'Ask about the attic access above the dining room wall.', log: [[ago(4, 10), 'Brief received'], [ago(3, 9), 'Walkthrough booked']] }),
    L(12, 'PAIR-9TCV', c('built', 240, 'mid', 'walnut', 'West Linn', 'asap', ['elec']), 'Priya Raman (sample)', 'priya@example.com', '503-555-0188', 'Shelving on both sides of the fireplace, plus a window seat.', 2, { visit: { date: iso(plus(-6)), time: '1:00 PM' }, notes: 'Fireplace is gas. Keep the existing insert.', log: [[ago(12, 11), 'Brief received'], [ago(5, 15), 'Marked as Estimate Sent']] }),
    L(34, 'PAIR-2HRB', c('guest', 54, 'essential', 'oak', 'Sherwood', 'asap'), 'Tom and Elise Varga (sample)', 'varga@example.com', '503-555-0163', 'Need the hall bath usable again before summer guests.', 4, { visit: { date: iso(plus(-27)), time: '11:00 AM' }, log: [[ago(34, 14), 'Brief received'], [ago(9, 8), 'Marked as In Construction']] }),
  ];
}
if (!Array.isArray(leads)) { leads = seed(); save('leads', leads); }
const total = (l) => l.lines.reduce((a, x) => a + (l.edit[x.k] ?? x.amt), 0) + l.extra.reduce((a, x) => a + (+x.amt || 0), 0);
const store = () => save('leads', leads) || (toast('This browser is out of storage. The last change was not saved.'), false);
const log = (l, t) => l.log.push([new Date().toISOString(), t]);

/* ---------- shared pieces ---------- */
let tt; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 3600); }
function ask(h, p, y, fn) { const d = $('#ask'); $('h2', d).textContent = h; $('p', d).textContent = p; $('.btn:not(.ghost)', d).textContent = y; d.returnValue = ''; d.onclose = () => d.returnValue === 'yes' && fn(); d.showModal(); }
const phasesHTML = (s) => '<ol class="phases" style="grid-template-columns:' + s.phases.map((p) => 'minmax(0,' + Math.max(p.w, s.weeks * 0.27).toFixed(1) + 'fr)').join(' ') + '">' + s.phases.map((p) => '<li><b>' + p.n + '</b><span>' + p.w + (p.w === 1 ? ' week' : ' weeks') + '</span><em>' + fd(p.a) + ' – ' + fd(p.z) + '</em><small>' + p.t + '</small></li>').join('') + '</ol>';
const permit = (c) => c === 'Another nearby city' ? 'Permit office confirmed from your address' : 'Permit office: City of ' + c + ', confirmed from your address';
function sheet(c, L, m = {}) {
  const s = schedule(c, m.created ? new Date(m.created) : new Date()), off = TRADES.filter((t) => !c.on.includes(t.k));
  return '<article class="sheet"><header><div><h2>' + TYPES[c.type].long + '</h2><p>' + c.sf.toLocaleString() + ' sq ft (' + dims(c) + '), ' + esc(c.city) + '</p></div><img src="assets/pair-logo.png" alt="PAIR Construction"></header>' +
    '<div class="sh2"><div class="dwg">' + planSVG(c, { z: 1.6 }) + '</div><div><p class="big">' + rangeT(L.low, L.high) + '</p><p class="mut">Sample ballpark range. Final pricing follows an in-home scope review.</p><dl><dt>Finish level</dt><dd>' + TIERS[c.tier] + '</dd><dt>Cabinet finish</dt><dd>' + PALS[c.pal] + '</dd><dt>Start</dt><dd>' + STARTS[c.start][0] + '</dd><dt>Length</dt><dd>About ' + s.weeks + ' weeks, planning included</dd></dl></div></div>' +
    '<table class="lines"><thead><tr><th>Work included</th><th>Quantity</th><th>Range</th></tr></thead><tbody>' + L.lines.map((l) => { const i = TRADES.findIndex((t) => t.k === l.k); return '<tr><td>' + (i < 0 ? '<i class="hx o"></i>' : '<i class="hx">' + (i + 1) + '</i>') + l.n + '</td><td>' + (l.k === 'permit' ? 'Allowance' : qty(l.q, l.u)) + '</td><td>' + rangeT(l.lo, l.hi) + '</td></tr>'; }).join('') + '</tbody></table>' +
    (off.length ? '<p class="mut">Not included: ' + off.map((t) => t.n.toLowerCase()).join(', ') + '.</p>' : '') + '<h3>Expected phases</h3>' + phasesHTML(s) + '<p class="mut">' + esc(permit(c.city)) + '. Dates are estimates and depend on permit review and materials.</p>' +
    '<footer><span>' + (m.ref ? 'Reference ' + esc(m.ref) + (m.name ? ', ' + esc(m.name) : '') : 'Draft brief, ' + fd(new Date(), { month: 'long', day: 'numeric', year: 'numeric' })) + '</span><span>503-804-9180 &nbsp; support@paircompany.com &nbsp; CCB# 206007</span></footer></article>';
}
function printIt(html) { $('#print').innerHTML = html; const im = $('#print img'); const go = () => window.print(); im.complete ? go() : (im.onload = go); }

/* ---------- planner ---------- */
function drawForm() {
  $('#form').innerHTML = '<h1>Plan your remodel</h1><fieldset><legend>Project</legend><div class="types">' + Object.keys(TYPES).map((k) => '<button type="button" data-a="type" data-v="' + k + '">' + planSVG({ ...fresh(k), on: TYPES[k].on.filter((x) => x !== 'tile') }, { mini: 1 }) + '<span>' + TYPES[k].n + '</span></button>').join('') + '</div></fieldset>' +
    '<fieldset><legend>Room size</legend><div class="size"><output id="sfo" for="sf"></output><span id="dim"></span></div><input type="range" id="sf" aria-label="Room size in square feet"><div class="ends"><span id="smin"></span><span id="smax"></span></div></fieldset>' +
    '<fieldset><legend>Finish level</legend><div class="tiers">' + Object.entries({ essential: 'Flat fronts, simple fixtures, durable surfaces', mid: 'Shaker fronts, quartz, tile chosen for the room', luxury: 'Full-height cabinets, veined stone, brass details' }).map(([k, d]) => '<button type="button" data-a="tier" data-v="' + k + '"><b>' + TIERS[k] + '</b><span>' + d + '</span></button>').join('') + '</div><div class="pals"><span>Cabinet finish</span>' + Object.keys(PALS).map((k) => '<button type="button" data-a="pal" data-v="' + k + '"><i class="sw ' + k + '"></i>' + PALS[k] + '</button>').join('') + '</div></fieldset>' +
    '<fieldset><legend>What changes</legend><div class="scope">' + TRADES.map((t, i) => '<label><i class="hx">' + (i + 1) + '</i><span><b>' + t.n + '</b><small data-q="' + t.k + '"></small></span><input type="checkbox" role="switch" data-t="' + t.k + '"></label>').join('') + '</div></fieldset>' +
    '<fieldset><legend>When and where</legend><div class="two"><label>Ideal start<select id="start">' + Object.entries(STARTS).map(([k, v]) => '<option value="' + k + '">' + v[0] + '</option>').join('') + '</select></label><label>City<select id="city">' + CITIES.map((c) => '<option>' + c + '</option>').join('') + '</select></label></div><div id="ph"></div></fieldset>';
  $('#bar').innerHTML = '<div><span>Sample ballpark range</span><strong id="rng"></strong></div><button type="button" class="btn" data-a="brief">Review brief</button>';
}
function sync() {
  room = buildRoom(cfg); est = estimate(cfg, rates, room); save('draft', cfg); const ty = TYPES[cfg.type];
  for (const a of ['type', 'tier', 'pal']) $$('#form [data-a=' + a + ']').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === cfg[a]));
  Object.assign($('#sf'), { min: ty.min, max: ty.max, step: ty.step }); $('#sf').value = cfg.sf; $('#sf').style.setProperty('--p', ((cfg.sf - ty.min) / (ty.max - ty.min)) * 100 + '%');
  $('#sfo').textContent = cfg.sf.toLocaleString() + ' sq ft'; $('#dim').textContent = 'about ' + dims(cfg); $('#smin').textContent = ty.min.toLocaleString(); $('#smax').textContent = ty.max.toLocaleString() + ' sq ft';
  for (const t of TRADES) { const on = cfg.on.includes(t.k), l = est.lines.find((x) => x.k === t.k); $('#form input[data-t=' + t.k + ']').checked = on; $('[data-q=' + t.k + ']').textContent = on ? qty(l.q, t.u) + ', ' + rangeT(l.lo, l.hi) : usable(cfg.type, t.k) ? 'Stays as is' : 'Not used in this room'; $('#form input[data-t=' + t.k + ']').disabled = !usable(cfg.type, t.k); }
  $('#start').value = cfg.start; $('#city').value = cfg.city; $('#rng').textContent = rangeT(est.low, est.high);
  const s = schedule(cfg); $('#ph').innerHTML = phasesHTML(s) + '<p class="mut">About ' + s.weeks + ' weeks from first measurements to final walkthrough.</p>';
  if (stage) stage.set(room, cfg); if (mode === '2d') $('#sheet2d').innerHTML = planSVG(cfg, { room, z: innerWidth < 900 ? 2 : 1 });
}
let raf; const later = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; sync(); }); };
function toggle(k, name) { if (!usable(cfg.type, k)) return; const on = cfg.on.includes(k); cfg.on = TRADES.map((t) => t.k).filter((x) => (x === k ? !on : cfg.on.includes(x))); sync(); if (name) toast(T[k].n + (on ? ' removed from the scope' : ' added to the scope')); }
function setMode(m) { mode = m; $('#gl').hidden = m !== '3d'; $('#sheet2d').hidden = m === '3d'; $$('[data-a=mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === m)); if (m === '2d') $('#sheet2d').innerHTML = planSVG(cfg, { room, z: innerWidth < 900 ? 2 : 1 }); else if (stage) stage.draw(); }

/* ---------- brief ---------- */
function drawBrief() {
  est = estimate(cfg, rates); const el = $('#v-brief');
  if (sent) { const l = leads.find((x) => x.id === sent); if (l) { el.innerHTML = '<div class="bl">' + sheet(l.cfg, l, l) + '</div><div class="br done"><h1>Brief ' + esc(l.ref) + ' is saved</h1><p>In the live version, PAIR Construction would get this brief and reply to ' + esc(l.email) + '. This is a demo, so nothing was sent.</p><p>Open the owner view to see how it arrives.</p><a class="btn" href="#owner">See it in the owner view</a><button type="button" class="btn ghost" data-a="printlead">Print or save PDF</button><button type="button" class="lnk" data-a="again">Plan another project</button></div>'; return; } sent = null; }
  const f = (k, l, t, x = '') => '<label>' + l + '<input name="' + k + '" type="' + t + '" value="' + esc(contact[k]) + '" ' + x + '><em class="er" id="er-' + k + '"></em></label>';
  el.innerHTML = '<div class="bl"><div class="bact"><a href="#plan">Back to planner</a><button type="button" class="btn ghost" data-a="print">Print or save PDF</button></div>' + sheet(cfg, est) + '</div><form class="br" id="req" novalidate><h1>Request a walkthrough</h1><p class="mut">PAIR reviews the brief with you at your home before giving a real estimate.</p>' +
    f('name', 'Name', 'text', 'autocomplete="name" maxlength="80"') + '<div class="two">' + f('email', 'Email', 'email', 'autocomplete="email" maxlength="120"') + f('phone', 'Phone (optional)', 'tel', 'autocomplete="tel" maxlength="24"') + '</div>' + f('address', 'Street address (optional)', 'text', 'autocomplete="street-address" maxlength="120"') +
    '<div class="two">' + f('date', 'Preferred date (optional)', 'date', 'min="' + iso(plus(1)) + '"') + '<label>Best time<select name="win">' + Object.entries(WINDOWS).map(([k, v]) => '<option value="' + k + '"' + (contact.win === k ? ' selected' : '') + '>' + v + '</option>').join('') + '</select></label></div>' +
    '<label>What should PAIR know?<textarea name="msg" rows="3" maxlength="800">' + esc(contact.msg) + '</textarea></label><div class="ph"><span>Photos of the space (optional)</span><div id="pics"></div><em class="er" id="er-photos"></em></div><button class="btn wide">Submit brief</button></form>';
  drawPics();
}
function drawPics() { $('#pics').innerHTML = photos.map((p, i) => '<figure><img src="' + p + '" alt="Photo ' + (i + 1) + '"><button type="button" data-a="rmpic" data-v="' + i + '" aria-label="Remove photo ' + (i + 1) + '">×</button></figure>').join('') + (photos.length < 6 ? '<label class="addp"><input type="file" id="file" accept="image/*" multiple>Add photos</label>' : ''); }
const shrink = (file) => new Promise((ok, no) => { const u = URL.createObjectURL(file), i = new Image(); i.onload = () => { const k = Math.min(1, 900 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', 0.72)); }; i.onerror = () => { URL.revokeObjectURL(u); no(); }; i.src = u; });
async function addPics(files) { let bad = 0, over = 0; for (const f of files) { if (photos.length >= 6) { over++; continue; } try { photos.push(await shrink(f)); } catch { bad++; } } drawPics(); $('#er-photos').textContent = [bad && bad + (bad > 1 ? ' files' : ' file') + ' could not be opened. Use JPG or PNG photos.', over && 'Up to 6 photos can be added.'].filter(Boolean).join(' '); }
function submit(f) {
  const v = Object.fromEntries(['name', 'email', 'phone', 'address', 'date', 'win', 'msg'].map((k) => [k, f.elements[k].value.trim()])), er = {};
  if (!v.name) er.name = 'Enter your name.'; if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) er.email = 'Enter an email like name@example.com.'; if (v.phone && v.phone.replace(/\D/g, '').length < 10) er.phone = 'Enter 10 digits, or leave it blank.';
  if (v.date && v.date <= iso(new Date())) er.date = 'Pick a date after today.'; else if (v.date && day(v.date).getDay() % 6 === 0) er.date = 'Pick a weekday.';
  for (const k of ['name', 'email', 'phone', 'date']) { $('#er-' + k).textContent = er[k] || ''; f.elements[k].setAttribute('aria-invalid', !!er[k]); f.elements[k].setAttribute('aria-describedby', 'er-' + k); }
  const first = Object.keys(er)[0]; if (first) { f.elements[first].focus(); return; }
  const A = 'ABCDEFGHJKMNPQRTVWXY2346789'; let ref; do ref = 'PAIR-' + [...crypto.getRandomValues(new Uint8Array(4))].map((x) => A[x % A.length]).join(''); while (leads.some((l) => l.ref === ref));
  const l = makeLead(cfg, { name: v.name, email: v.email, phone: v.phone, address: v.address, msg: v.msg, pref: { date: v.date, win: v.win } }, { ref, photos: [...photos] }); log(l, 'Brief received'); leads.unshift(l);
  if (!save('leads', leads)) { l.photos = []; if (!save('leads', leads)) { leads.shift(); toast('This browser is out of storage, so the brief was not saved.'); return; } toast('The photos were too large to keep. The brief was saved without them.'); }
  sent = l.id; sel = l.id; filt = -1; query = ''; tab = 'briefs'; photos = []; contact = {}; drawBrief(); scrollTo(0, 0); $('.done h1').tabIndex = -1; $('.done h1').focus();
}

/* ---------- owner ---------- */
let tab = 'briefs', sel = null, filt = -1, query = '', city = '', month = null, openM = false;
const byNew = () => [...leads].sort((a, b) => (a.created < b.created ? 1 : -1));
const shown = () => byNew().filter((l) => (filt < 0 || l.stage === filt) && (!city || l.cfg.city === city) && (!query || [l.name, l.ref, l.email, l.phone, l.cfg.city, TYPES[l.cfg.type].long, l.notes, l.msg].join(' ').toLowerCase().includes(query.toLowerCase())));
function drawOwner() {
  const val = (n) => leads.filter((l) => l.stage === n);
  $('#v-owner').innerHTML = '<div class="oh"><div class="seg" role="group" aria-label="Owner sections">' + [['briefs', 'Briefs'], ['cal', 'Walkthroughs'], ['rates', 'Rates']].map(([k, n]) => '<button type="button" data-o="tab" data-v="' + k + '" aria-pressed="' + (tab === k) + '">' + n + '</button>').join('') + '</div><div><button type="button" class="btn ghost" data-o="csv">Export CSV</button><button type="button" class="btn ghost" data-o="reset">Reset Demo Data</button></div></div>' +
    (tab === 'briefs' ? '<div class="pipe" role="group" aria-label="Filter by stage">' + STAGES.map((s, i) => '<button type="button" data-o="filt" data-v="' + i + '" aria-pressed="' + (filt === i) + '"><b>' + val(i).length + '</b><span>' + s + '</span><em>' + usd(val(i).reduce((a, l) => a + total(l), 0)) + '</em></button>').join('') + '</div><div class="ob' + (openM ? ' open' : '') + '"><div class="ol"><div class="find"><input type="search" id="q" placeholder="Search name, city, project" aria-label="Search briefs" value="' + esc(query) + '"><select id="fc" aria-label="Filter by city"><option value="">All cities</option>' + CITIES.map((c) => '<option' + (c === city ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></div><ul id="list"></ul></div><div id="det"></div></div>' : tab === 'cal' ? '<div id="cal"></div>' : '<div id="rt"></div>');
  if (tab === 'briefs') { drawList(); drawDet(); } else if (tab === 'cal') drawCal(); else drawRates();
}
function drawList() {
  const L = shown(); if (!L.some((l) => l.id === sel)) sel = L[0]?.id ?? null;
  $('#list').innerHTML = L.map((l) => '<li><button type="button" data-o="open" data-v="' + l.id + '" aria-current="' + (l.id === sel) + '">' + planSVG(l.cfg, { mini: 1 }) + '<span><b>' + esc(l.name) + '</b><span>' + TYPES[l.cfg.type].n + ', ' + l.cfg.sf.toLocaleString() + ' sq ft, ' + esc(l.cfg.city) + '</span><span class="st s' + l.stage + '">' + STAGES[l.stage] + '</span></span><em>' + usd(total(l)) + '<small>' + fd(new Date(l.created)) + '</small></em></button></li>').join('') || '<li class="none">No briefs match. <button type="button" class="lnk" data-o="clear">Clear filters</button></li>';
}
const slotOpts = (l, d) => TIMES.map((t) => { const x = leads.find((o) => o !== l && o.visit && o.visit.date === d && o.visit.time === t); return '<option' + (l.visit?.time === t ? ' selected' : '') + (x ? ' disabled' : '') + ' value="' + t + '">' + t + (x ? ' (booked)' : '') + '</option>'; }).join('');
function drawDet() {
  const l = leads.find((x) => x.id === sel), el = $('#det'); if (!el) return; if (!l) { el.innerHTML = '<p class="none">Select a brief to see its scope.</p>'; return; }
  const c = l.cfg, off = TRADES.filter((t) => !c.on.includes(t.k)), vd = l.visit?.date || l.pref?.date || '';
  el.innerHTML = '<button type="button" class="lnk back" data-o="back">All briefs</button><header class="dh"><div><h1>' + esc(l.name) + '</h1><p><a href="mailto:' + esc(l.email) + '">' + esc(l.email) + '</a>' + (l.phone ? ' <a href="tel:' + esc(l.phone.replace(/[^\d+]/g, '')) + '">' + esc(l.phone) + '</a>' : '') + ' <span>' + esc(l.ref) + '</span></p></div><label>Stage<select id="stg">' + STAGES.map((s, i) => '<option value="' + i + '"' + (i === l.stage ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></label></header>' +
    '<div class="d2"><div class="dwg">' + planSVG(c, { z: 1.5 }) + '</div><div><dl><dt>Project</dt><dd>' + TYPES[c.type].long + '</dd><dt>Size</dt><dd>' + c.sf.toLocaleString() + ' sq ft (' + dims(c) + ')</dd><dt>Finish</dt><dd>' + TIERS[c.tier] + ', ' + PALS[c.pal].toLowerCase() + '</dd><dt>City</dt><dd>' + esc(c.city) + (l.address ? ', ' + esc(l.address) : '') + '</dd><dt>Start</dt><dd>' + STARTS[c.start][0] + ', about ' + l.weeks + ' weeks</dd><dt>Budget range</dt><dd><b id="drange">' + rangeT(l.low, l.high) + '</b></dd>' + (off.length ? '<dt>Not included</dt><dd>' + off.map((t) => t.n).join(', ') + '</dd>' : '') + '</dl>' + (l.msg ? '<blockquote>' + esc(l.msg) + '</blockquote>' : '') + '</div></div>' +
    (l.photos.length ? '<div class="pics">' + l.photos.map((p, i) => '<a href="' + p + '" download="' + esc(l.ref) + '-' + (i + 1) + '.jpg" title="Download photo ' + (i + 1) + '"><img src="' + p + '" alt="Client photo ' + (i + 1) + '"></a>').join('') + '</div>' : '') +
    '<div class="d3"><section><h2>Estimate</h2><table class="edit"><tbody>' + l.lines.map((x) => '<tr><td>' + x.n + '<small>' + (x.k === 'permit' ? 'Allowance' : qty(x.q, x.u)) + '</small></td><td><span class="mon"><input type="number" min="0" step="50" data-line="' + x.k + '" aria-label="' + x.n + ' amount" value="' + (l.edit[x.k] ?? x.amt) + '"></span></td><td></td></tr>').join('') + l.extra.map((x, i) => '<tr><td><input type="text" data-xn="' + i + '" aria-label="Added line name" value="' + esc(x.n) + '" maxlength="60"></td><td><span class="mon"><input type="number" step="50" data-xa="' + i + '" aria-label="Added line amount" value="' + x.amt + '"></span></td><td><button type="button" class="x" data-o="xrm" data-v="' + i + '" aria-label="Remove line">×</button></td></tr>').join('') + '</tbody><tfoot><tr><td>Estimate total</td><td id="etot">' + usd(total(l)) + '</td><td></td></tr></tfoot></table><p class="acts"><button type="button" class="lnk" data-o="xadd">Add line</button><button type="button" class="lnk" data-o="reprice">Reprice with current rates</button></p></section>' +
    '<section><h2>Walkthrough</h2>' + (l.pref?.date || l.pref?.win ? '<p class="mut">Client asked for ' + (l.pref.date ? fd(l.pref.date, wk) + ', ' : '') + WINDOWS[l.pref.win || 'any'].toLowerCase() + '.</p>' : '') + '<div class="vis"><input type="date" id="vd" aria-label="Walkthrough date" value="' + vd + '"><select id="vt" aria-label="Walkthrough time">' + slotOpts(l, vd) + '</select><button type="button" class="btn" data-o="book">' + (l.visit ? 'Move' : 'Book') + '</button></div><em class="er" id="ver"></em>' + (l.visit ? '<p>Booked for <b>' + fd(l.visit.date, wk) + ' at ' + l.visit.time + '</b> <button type="button" class="lnk" data-o="unbook">Cancel</button></p>' : '') + '<h2>Notes</h2><textarea id="notes" rows="4" aria-label="Owner notes" placeholder="Site conditions, access, selections">' + esc(l.notes) + '</textarea><h2>Activity</h2><ul class="log">' + [...l.log].reverse().map(([d, t]) => '<li><span>' + fd(new Date(d)) + '</span>' + esc(t) + '</li>').join('') + '</ul></section></div>' +
    '<p class="acts"><button type="button" class="btn ghost" data-o="print">Print brief</button><button type="button" class="lnk dang" data-o="del">Delete brief</button></p>';
}
function drawPipe() { STAGES.forEach((s, i) => { const b = $('.pipe [data-v="' + i + '"]'), v = leads.filter((l) => l.stage === i); $('b', b).textContent = v.length; $('em', b).textContent = usd(v.reduce((a, l) => a + total(l), 0)); }); }
function drawCal() {
  const n = new Date(); month ||= new Date(n.getFullYear(), n.getMonth(), 1, 12); const y = month.getFullYear(), m = month.getMonth(), first = new Date(y, m, 1, 12), st = plus(-first.getDay(), first), cells = Math.ceil((first.getDay() + new Date(y, m + 1, 0).getDate()) / 7) * 7, open = leads.filter((l) => !l.visit && l.stage < 3);
  const V = leads.filter((l) => l.visit).sort((a, b) => (a.visit.date + String(TIMES.indexOf(a.visit.time)) < b.visit.date + String(TIMES.indexOf(b.visit.time)) ? -1 : 1));
  $('#cal').innerHTML = '<div class="cm"><div class="ch"><h1>' + fd(month, { month: 'long', year: 'numeric' }) + '</h1><div><button type="button" class="btn ghost" data-o="mon" data-v="-1" aria-label="Previous month">←</button><button type="button" class="btn ghost" data-o="mon" data-v="0">Today</button><button type="button" class="btn ghost" data-o="mon" data-v="1" aria-label="Next month">→</button></div></div><div class="grid">' + ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => '<span class="wd">' + d + '</span>').join('') + Array.from({ length: cells }, (_, i) => { const d = plus(i, st), k = iso(d); return '<div class="' + (d.getMonth() !== m ? 'out ' : '') + (k === iso(n) ? 'today' : '') + '"><time datetime="' + k + '">' + d.getDate() + '</time>' + V.filter((l) => l.visit.date === k).map((l) => '<button type="button" data-o="goto" data-v="' + l.id + '" title="' + esc(l.name) + '"><b>' + l.visit.time.replace(':00', '') + '</b> <span>' + esc(l.name.replace(' (sample)', '')) + '</span></button>').join('') + '</div>'; }).join('') + '</div></div>' +
    '<aside><h2>Upcoming</h2><ul>' + (V.filter((l) => l.visit.date >= iso(n)).map((l) => '<li><button type="button" data-o="goto" data-v="' + l.id + '"><b>' + fd(l.visit.date, wk) + ', ' + l.visit.time + '</b><span>' + esc(l.name) + '</span><span>' + TYPES[l.cfg.type].n + ', ' + esc(l.cfg.city) + '</span></button></li>').join('') || '<li class="none">Nothing booked yet.</li>') + '</ul><h2>Needs a date</h2><ul>' + (open.map((l) => '<li><button type="button" data-o="goto" data-v="' + l.id + '"><b>' + esc(l.name) + '</b><span>' + TYPES[l.cfg.type].n + ', ' + esc(l.cfg.city) + (l.pref?.date ? ', asked for ' + fd(l.pref.date) : '') + '</span></button></li>').join('') || '<li class="none">Every open brief has a date.</li>') + '</ul></aside>';
}
const inp = (p, v, lab, x = '') => '<input type="number" data-r="' + p + '" value="' + v + '" aria-label="' + lab + '" min="0" ' + x + '>';
function drawRates() {
  $('#rt').innerHTML = '<div class="rl"><h1>Rates</h1><p class="mut">Changes apply to the customer planner right away. Saved briefs keep the price they came in with until you reprice them.</p><table><thead><tr><th>Trade</th><th>Setup</th><th>Rate</th><th></th></tr></thead><tbody>' + TRADES.map((t) => '<tr><td>' + t.n + '</td><td><span class="mon">' + inp('trades.' + t.k + '.setup', rates.trades[t.k].setup, t.n + ' setup') + '</span></td><td><span class="mon">' + inp('trades.' + t.k + '.rate', rates.trades[t.k].rate, t.n + ' rate') + '</span></td><td>per ' + { 'lin ft': 'lin ft', 'sq ft': 'sq ft', 'ft of wall': 'ft of wall', fixtures: 'fixture', appliances: 'appliance' }[t.u] + '</td></tr>').join('') + '</tbody></table>' +
    '<table><thead><tr><th>Project base</th><th>Fixed</th><th>Per sq ft</th><th>Design and permit</th></tr></thead><tbody>' + Object.keys(TYPES).map((k) => '<tr><td>' + TYPES[k].n + '</td>' + ['base', 'sf', 'permit'].map((f) => '<td><span class="mon">' + inp('types.' + k + '.' + f, rates.types[k][f], TYPES[k].n + ' ' + f) + '</span></td>').join('') + '</tr>').join('') + '</tbody></table></div>' +
    '<aside class="rr"><h2>Finish multipliers</h2>' + Object.keys(TIERS).map((k) => '<label class="ml">' + TIERS[k] + inp('tiers.' + k, rates.tiers[k], TIERS[k] + ' multiplier', 'step="0.05"') + '</label>').join('') + '<p class="mut">Applied to every trade except layout and wall work.</p><h2>Range shown to customers</h2><label class="ml">Percent below' + inp('low', rates.low, 'Percent below', 'max="60"') + '</label><label class="ml">Percent above' + inp('high', rates.high, 'Percent above', 'max="100"') + '</label><div class="pv"><span>Plan open in the planner now</span><b id="pvr"></b><span id="pvn"></span></div><button type="button" class="lnk" data-o="rreset">Restore sample rates</button></aside>'; pv();
}
function pv() { const e = estimate(cfg, rates); $('#pvr').textContent = rangeT(e.low, e.high); $('#pvn').textContent = TYPES[cfg.type].long + ', ' + cfg.sf + ' sq ft, ' + TIERS[cfg.tier]; }
function csv() {
  const q = (v) => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v) && isNaN(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  const H = ['Reference', 'Received', 'Stage', 'Name', 'Email', 'Phone', 'Address', 'City', 'Project', 'Sq ft', 'Finish level', 'Cabinet finish', 'Start', 'Included work', 'Range low', 'Range high', 'Estimate', 'Walkthrough', 'Photos', 'Client message', 'Notes'];
  const R = (tab === 'briefs' ? shown() : byNew()).map((l) => [l.ref, iso(new Date(l.created)), STAGES[l.stage], l.name, l.email, l.phone, l.address, l.cfg.city, TYPES[l.cfg.type].long, l.cfg.sf, TIERS[l.cfg.tier], PALS[l.cfg.pal], STARTS[l.cfg.start][0], l.cfg.on.map((k) => T[k].n).join('; '), l.low, l.high, total(l), l.visit ? l.visit.date + ' ' + l.visit.time : '', l.photos.length, l.msg, l.notes]);
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + [H, ...R].map((r) => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = 'pair-briefs-' + iso(new Date()) + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast(R.length + (R.length === 1 ? ' brief' : ' briefs') + ' exported');
}
const O = {
  tab(v) { tab = v; openM = false; drawOwner(); }, filt(v) { filt = filt === +v ? -1 : +v; openM = false; drawOwner(); $('.pipe [data-v="' + v + '"]').focus(); }, clear() { filt = -1; query = city = ''; drawOwner(); },
  open(v) { sel = v; openM = true; $('.ob').classList.add('open'); drawList(); drawDet(); if (innerWidth < 900) scrollTo(0, 0); else $('#list [aria-current=true]').focus(); }, back() { openM = false; $('.ob').classList.remove('open'); }, goto(v) { tab = 'briefs'; filt = -1; query = city = ''; sel = v; openM = true; drawOwner(); scrollTo(0, 0); }, csv,
  reset() { ask('Reset demo data?', 'This removes briefs you submitted and restores the four sample briefs, sample rates and starting plan.', 'Reset', () => { rates = clone(RATES0); save('rates', rates); leads = seed(); store(); cfg = fresh('kitchen'); sent = sel = null; filt = -1; query = city = ''; photos = []; contact = {}; month = null; openM = false; sync(); drawOwner(); toast('Demo data reset'); }); },
  book() { const l = leads.find((x) => x.id === sel), d = $('#vd').value, t = $('#vt').value, er = !d ? 'Pick a date.' : d < iso(new Date()) ? 'Pick today or a later date.' : day(d).getDay() % 6 === 0 ? 'Pick a weekday.' : !t || leads.some((o) => o !== l && o.visit?.date === d && o.visit.time === t) ? 'That time is booked. Pick another.' : ''; if (er) { $('#ver').textContent = er; return; } const moved = !!l.visit; l.visit = { date: d, time: t }; if (!l.stage) l.stage = 1; log(l, (moved ? 'Walkthrough moved to ' : 'Walkthrough booked for ') + fd(d) + ', ' + t); store(); drawOwner(); toast('Walkthrough ' + (moved ? 'moved' : 'booked')); },
  unbook() { const l = leads.find((x) => x.id === sel); l.visit = null; if (l.stage === 1) l.stage = 0; log(l, 'Walkthrough canceled'); store(); drawOwner(); },
  xadd() { const l = leads.find((x) => x.id === sel); l.extra.push({ n: 'Added item', amt: 0 }); store(); drawDet(); const i = $$('[data-xn]').pop(); i.focus(); i.select(); }, xrm(v) { const l = leads.find((x) => x.id === sel); l.extra.splice(+v, 1); store(); drawDet(); drawList(); drawPipe(); },
  reprice() { const l = leads.find((x) => x.id === sel), go = () => { const e = estimate(l.cfg, rates); Object.assign(l, { lines: e.lines, low: e.low, high: e.high, edit: {} }); log(l, 'Repriced with current rates'); store(); drawOwner(); toast('Repriced'); }; Object.keys(l.edit).length ? ask('Reprice this brief?', 'Your edited amounts will be replaced with current rates. Lines you added stay.', 'Reprice', go) : go(); },
  print() { const l = leads.find((x) => x.id === sel); printIt(sheet(l.cfg, l, l)); }, del() { const l = leads.find((x) => x.id === sel); ask('Delete this brief?', esc(l.ref) + ' will be removed from this browser.', 'Delete', () => { leads = leads.filter((x) => x !== l); sel = null; openM = false; store(); drawOwner(); }); },
  mon(v) { const n = new Date(); month = +v ? new Date(month.getFullYear(), month.getMonth() + +v, 1, 12) : new Date(n.getFullYear(), n.getMonth(), 1, 12); drawCal(); }, rreset() { rates = clone(RATES0); save('rates', rates); sync(); drawRates(); toast('Sample rates restored'); },
};

/* ---------- events ---------- */
const A = {
  type(v) { if (v !== cfg.type) { cfg = { ...cfg, type: v, sf: TYPES[v].def, on: [...TYPES[v].on] }; sync(); } }, tier(v) { cfg.tier = v; sync(); }, pal(v) { cfg.pal = v; sync(); }, mode: setMode, brief() { sent = null; location.hash = 'brief'; },
  print() { printIt(sheet(cfg, est)); }, printlead() { const l = leads.find((x) => x.id === sent); printIt(sheet(l.cfg, l, l)); }, again() { sent = null; location.hash = 'plan'; }, rmpic(v) { photos.splice(+v, 1); drawPics(); },
};
document.addEventListener('click', (e) => { const a = e.target.closest('[data-a]'), o = e.target.closest('[data-o]'), k = e.target.closest('#sheet2d [data-t]'); if (a) A[a.dataset.a](a.dataset.v); else if (o) O[o.dataset.o](o.dataset.v); else if (k) toggle(k.dataset.t, 1); });
document.addEventListener('submit', (e) => { if (e.target.id === 'req') { e.preventDefault(); submit(e.target); } });
document.addEventListener('input', (e) => {
  const t = e.target, l = leads.find((x) => x.id === sel);
  if (t.id === 'sf') { cfg.sf = +t.value; later(); } else if (t.id === 'q') { query = t.value; drawList(); drawDet(); } else if (t.closest('#req') && t.name) contact[t.name] = t.value;
  else if (t.id === 'notes') { l.notes = t.value; store(); }
  else if (t.dataset.line || t.dataset.xa) { const v = parseFloat(t.value); if (!isFinite(v) || (t.dataset.line && v < 0)) { t.setAttribute('aria-invalid', true); return; } t.removeAttribute('aria-invalid'); if (t.dataset.line) l.edit[t.dataset.line] = v; else l.extra[t.dataset.xa].amt = v; store(); $('#etot').textContent = usd(total(l)); drawList(); drawPipe(); }
  else if (t.dataset.xn) { l.extra[t.dataset.xn].n = t.value; store(); }
  else if (t.dataset.r) { const v = parseFloat(t.value), p = t.dataset.r.split('.'), last = p.pop(), bad = !isFinite(v) || v < 0 || (p[0] === 'tiers' && v <= 0) || (t.max && v > +t.max); t.setAttribute('aria-invalid', bad); if (!bad) { p.reduce((o, k) => o[k], rates)[last] = v; save('rates', rates); pv(); } }
});
document.addEventListener('change', (e) => {
  const t = e.target, l = leads.find((x) => x.id === sel);
  if (t.matches('#form input[data-t]')) toggle(t.dataset.t); else if (t.id === 'start' || t.id === 'city') { cfg[t.id] = t.value; sync(); } else if (t.id === 'file') addPics([...t.files]);
  else if (t.id === 'fc') { city = t.value; drawList(); drawDet(); } else if (t.id === 'stg') { l.stage = +t.value; log(l, 'Marked as ' + STAGES[l.stage]); store(); if (filt >= 0) filt = l.stage; drawOwner(); $('#stg').focus(); } else if (t.id === 'vd') { $('#vt').innerHTML = slotOpts(l, t.value); $('#ver').textContent = ''; }
  else if (t.dataset.line || t.dataset.xa) { if (t.getAttribute('aria-invalid')) { t.removeAttribute('aria-invalid'); t.value = t.dataset.line ? l.edit[t.dataset.line] ?? l.lines.find((x) => x.k === t.dataset.line).amt : l.extra[t.dataset.xa].amt; } }
  else if (t.dataset.r && t.getAttribute('aria-invalid') === 'true') { t.value = t.dataset.r.split('.').reduce((o, k) => o[k], rates); t.setAttribute('aria-invalid', false); toast('That rate is out of range, so the last value was kept.'); }
});
addEventListener('storage', (e) => { if (e.key === KEY + 'leads') { leads = load('leads', leads); if (!$('#v-owner').hidden && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) drawOwner(); } if (e.key === KEY + 'rates') { rates = load('rates', rates); sync(); } });
function route() {
  const h = location.hash.slice(1), v = h === 'owner' ? 'owner' : h === 'brief' ? 'brief' : 'plan'; document.body.dataset.view = v; for (const s of ['plan', 'brief', 'owner']) $('#v-' + s).hidden = s !== v;
  $$('.top nav a').forEach((a) => a.toggleAttribute('aria-current', a.hash === '#' + (v === 'owner' ? 'owner' : 'plan'))); scrollTo(0, 0);
  if (v === 'plan') { sync(); stage?.size(); } else if (v === 'brief') drawBrief(); else { leads = load('leads', leads); openM = false; drawOwner(); }
}
drawForm();
try { stage = new Stage($('#gl'), (u) => toggle(u.t, 1), (u, ev) => { const t = $('#tip'); t.hidden = !u; if (u) { const b = $('#stage').getBoundingClientRect(); t.textContent = u.name + ': ' + (cfg.on.includes(u.t) ? 'click to leave out' : 'click to include'); t.style.left = Math.min(ev.clientX - b.left + 14, b.width - 250) + 'px'; t.style.top = ev.clientY - b.top + 16 + 'px'; } }); } catch (e) { stage = null; mode = '2d'; $('[data-v="3d"]').hidden = true; }
sync(); setMode(mode); addEventListener('hashchange', route); route();
window.__demo = { get cfg() { return cfg; }, get est() { return est; }, get leads() { return leads; }, get rates() { return rates; }, get room() { return room; }, stage, buildRoom, estimate, TYPES, RATES0 };
