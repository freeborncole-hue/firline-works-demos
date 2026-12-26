import { BODY, DOORC, OPENINGS, OPT_LABELS, ROOF, SERVICE, SIDINGS, STYLES, TRIM, WALLS, defaultConfig, op } from './data.js';
import { dims, facts, ftin, nearest, price, settle, spots, totals, wall } from './model.js';
import { elevation } from './elevation.js';
import { Stage } from './scene.js';
import { openPacket } from './packet.js';
import { S, booked, log, plus, save } from './store.js';
import { $, DOW, copy, day, decode, encode, esc, money, month, toast } from './util.js';

const STEPS = [['style', 'Style'], ['siding', 'Siding'], ['openings', 'Openings'], ['extras', 'Extras'], ['site', 'Site'], ['request', 'Request']];
const DKEY = 'joneses-demo-draft';
const blankForm = () => ({ name: '', email: '', phone: '', address: '', city: '', message: '', pref: '' });
const blankSite = () => ({ hoa: '', hoaName: '', gate: '', slope: '', power: '', base: '' });
export const C = { cfg: defaultConfig(), step: 'style', sel: null, form: blankForm(), site: blankSite(), errors: {}, sent: null, hist: [], cal: null, open: false, stage: null };
try { const d = JSON.parse(localStorage.getItem(DKEY)); if (d) Object.assign(C, d); } catch { /* start fresh */ }
settle(C.cfg);
const keep = () => { try { localStorage.setItem(DKEY, JSON.stringify({ cfg: C.cfg, form: C.form, site: C.site })); } catch { /* memory only */ } };
const book = () => S.db.book;
export const promoPct = () => { const p = book().promo; return p.active && C.form.pref && C.form.pref <= p.by ? +p.pct : 0; };
const calc = () => { const p = price(C.cfg, book()); return { ...p, ...totals(p.subtotal, promoPct(), 0, book().depositPct) }; };
const snap = () => { const s = JSON.stringify(C.cfg); if (C.hist[C.hist.length - 1] !== s) C.hist.push(s); if (C.hist.length > 60) C.hist.shift(); };

export function edit(fn, { panel = true } = {}) { snap(); fn(C.cfg); const n = settle(C.cfg); if (n.length) toast(n.join(' ')); if (C.sel && !C.cfg.openings.some((o) => o.id === C.sel)) C.sel = null; refresh(panel); }
function refresh(panel = true) { C.stage?.build(C.cfg); keep(); if (panel) drawPanel(); drawBar(); const u = $('[data-a=undo]'); if (u) u.disabled = !C.hist.length; const f = $('#fallback'); if (f && !C.stage) f.innerHTML = elevation(C.cfg, C.fview || 'front', { dims: true }); }

const swatches = (key, list, label) => '<fieldset class="sw"><legend>' + label + ' <em>' + esc((list.find((x) => x[1] === C.cfg[key]) || [''])[0]) + '</em></legend>' + list.map(([n, v]) => '<button type="button" data-a="color" data-k="' + key + '" data-v="' + v + '" style="--c:' + v + '" aria-pressed="' + (C.cfg[key] === v) + '" aria-label="' + label + ': ' + n + '" title="' + n + '"></button>').join('') + '</fieldset>';
const toggle = (a, on, label, cost, extra = '') => '<label class="row"><input type="checkbox" data-a="' + a + '" ' + extra + (on ? ' checked' : '') + '><span>' + label + '</span><b>' + cost + '</b></label>';
const stepper = (k, step, label, max) => { const v = C.cfg.ex[k], r = book().opt[k], u = OPT_LABELS[k][1]; return '<div class="row"><span>' + label + '<small>' + money(r) + (u === 'each' ? ' each' : ' per ' + u) + '</small></span><b>' + (v ? money(v * r) : '') + '</b><span class="stp"><button type="button" data-a="step" data-k="' + k + '" data-d="' + -step + '" aria-label="Less ' + label + '"' + (v <= 0 ? ' disabled' : '') + '>&minus;</button><output>' + v + (u === 'each' ? '' : ' ' + u) + '</output><button type="button" data-a="step" data-k="' + k + '" data-d="' + step + '" data-max="' + max + '" aria-label="More ' + label + '"' + (v >= max ? ' disabled' : '') + '>+</button></span></div>'; };
const seg = (a, k, val, opts) => '<div class="seg">' + opts.map(([v, t]) => '<button type="button" data-a="' + a + '" data-k="' + k + '" data-v="' + v + '" aria-pressed="' + (String(val) === String(v)) + '">' + t + '</button>').join('') + '</div>';

const panels = {
  style() {
    const c = C.cfg, sizes = Object.keys(book().base[c.style]), { W, area } = dims(c), ws = [...new Set(sizes.map((s) => +s.split('x')[0]))];
    return '<h2>Choose a roof style</h2><div class="styles">' + Object.entries(STYLES).map(([k, s]) => '<button type="button" data-a="style" data-v="' + k + '" aria-pressed="' + (c.style === k) + '">' + elevation({ ...c, style: k, size: '8x10', openings: [], ex: { ...c.ex, bracket: false, skirt: '' } }, 'right', { label: s.name }) + '<strong>' + s.name + '</strong><small>' + s.text + '</small></button>').join('') + '</div>' +
      '<h3>Depth</h3><div class="chips">' + ws.map((w) => '<button type="button" data-a="depth" data-v="' + w + '" aria-pressed="' + (W === w) + '">' + w + ' ft</button>').join('') + '</div><h3>Length along the front</h3><div class="chips">' + sizes.filter((s) => +s.split('x')[0] === W).map((s) => '<button type="button" data-a="size" data-v="' + s + '" aria-pressed="' + (c.size === s) + '">' + s.split('x')[1] + ' ft</button>').join('') + '</div><p class="note">' + area + ' sq ft of floor. Door, floor, shingles, delivery and on-site build are included in the base price.</p>' +
      (c.style === 'gable' ? '<h3>Roof pitch</h3>' + seg('pitch', 'pitch', c.pitch, [[6, '6:12 standard'], [9, '9:12 steeper, +' + money(book().opt.pitch9 * area)]]) : '');
  },
  siding() {
    const c = C.cfg, { area } = dims(c);
    return '<h2>Siding and colors</h2><div class="opts">' + Object.entries(SIDINGS).map(([k, s]) => '<button type="button" data-a="siding" data-v="' + k + '" aria-pressed="' + (c.siding === k) + '"><i class="tx ' + k + '" style="--c:' + c.body + '"></i><span><strong>' + s.name + '</strong><small>' + s.text + '</small></span><b>' + (k === 't111' ? 'Included' : '+' + money(book().siding[k] * area)) + '</b></button>').join('') + '</div>' + (c.siding === 'lap' ? toggle('reveal', c.reveal, 'Narrow 4 or 5 in reveal', '+' + money(book().opt.reveal * area)) : '') +
      swatches('body', BODY, 'Body') + swatches('trim', TRIM, 'Trim') + swatches('door', DOORC, 'Door') + swatches('roof', ROOF, 'Shingles') + '<p class="note">Your shed arrives primed. Colors here help you plan the paint and match your home; painting is not included.</p>';
  },
  openings() {
    const c = C.cfg;
    return '<h2>Doors and windows</h2><p class="note">Drag any door or window on the model, or pick one below to edit it.</p><div class="ops">' + c.openings.map((o, i) => {
      const t = OPENINGS[o.type], sel = o.id === C.sel, a = spots(c, o), kind = t.kind;
      let h = '<div class="op' + (sel ? ' on' : '') + '"><button type="button" class="ophead" data-a="sel" data-id="' + o.id + '" aria-expanded="' + sel + '"><span><strong>' + t.name + (kind === 'window' ? ' window' : '') + '</strong><small>' + t.size + ', ' + WALLS[o.wall].toLowerCase() + '</small></span></button>';
      if (sel) {
        h += '<div class="opbody"><label>Type<select data-a="otype">' + Object.entries(OPENINGS).filter(([, x]) => x.kind === kind).map(([k, x]) => '<option value="' + k + '"' + (k === o.type ? ' selected' : '') + '>' + x.name + ', ' + x.size + '</option>').join('') + '</select></label><label>Wall<select data-a="owall">' + Object.entries(WALLS).map(([k, n]) => '<option value="' + k + '"' + (k === o.wall ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label><label class="wide">Position <output id="posout">' + ftin(o.pos) + ' from left corner</output><input type="range" data-a="opos" min="' + a[0] + '" max="' + a[a.length - 1] + '" step="0.1" value="' + o.pos + '"' + (a.length < 2 ? ' disabled' : '') + '></label><div class="wide">';
        const T = (k, l, r) => toggle('oflag', o[k], l, '+' + money(r), 'data-k="' + k + '" ');
        if (kind === 'door') h += (t.craft ? T('glass', 'Glass lites', book().opt.doorGlass * t.leaves) + T('drip', 'Cedar drip cap', book().opt[t.leaves > 1 ? 'dripWide' : 'dripSmall']) : T('out', 'Outswing', o.type === 'french' ? book().opt.frenchOut - book().opt.french : book().opt.outswing)) + T('deadbolt', 'Deadbolt', book().opt.deadbolt) + T('bronze', 'Bronze handle', book().opt.bronze);
        else h += T('shutters', 'Shutters', book().opt.shutters) + T('box', 'Window box', book().opt[t.w > 3 ? 'boxLarge' : 'boxSmall']);
        h += '</div><button type="button" class="link wide" data-a="del">Remove</button></div>';
      }
      return h + '</div>';
    }).join('') + '</div><div class="adds"><button type="button" class="btn ghost" data-a="add" data-v="window">Add window</button><button type="button" class="btn ghost" data-a="add" data-v="door">Add door</button></div><p class="note">One Craftsman single door is included in the base price. Prehung doors are taller, so they only fit where the wall is high enough.</p>';
  },
  extras() {
    const c = C.cfg, e = c.ex, o = book().opt, { L, per, area, W } = dims(c), lean = c.style === 'leanto';
    return '<h2>Extras</h2><h3>Roof and venting</h3>' + (lean ? '' : toggle('ex', e.ridgeVent, 'Ridge vent<small>Recommended to finish the vent system</small>', '+' + money(o.ridgeVent * L), 'data-k="ridgeVent" ')) + stepper('roofVent', 1, 'Surface roof vent', 4) + stepper('sky24', 1, '24 in skylight', 3) + stepper('sky14', 1, '14 in skylight', 3) + (lean ? '' : toggle('ex', e.bracket, 'Decorative roof bracket<small>Right gable end</small>', '+' + money(o.bracket), 'data-k="bracket" ')) +
      '<h3>Outside</h3><div class="row"><span>Cedar base skirting</span>' + seg('skirt', 'skirt', e.skirt, [['', 'None'], ['raw', 'Natural +' + money(o.skirt * per)], ['stain', 'Stained +' + money(o.skirtStain * per)]]) + '</div>' + toggle('ex', e.ramp, 'Pressure-treated ramp', '+' + money(o.ramp), 'data-k="ramp" ') +
      '<h3>Inside</h3>' + toggle('ex', e.floorIns, 'Rigid foam floor insulation', '+' + money(o.floorIns * area), 'data-k="floorIns" ') + stepper('workbench', 2, 'Workbench, 24 in deep', 2 * (L + W)) + stepper('shelf12', 2, 'Shelving, 12 in deep', 2 * (L + W)) + stepper('shelf24', 2, 'Shelving, 24 in deep', 2 * (L + W)) + stepper('loft', 8, 'Loft above walls', Math.floor(area / 8) * 8) + stepper('pegboard', 16, 'Pegboard', 128);
  },
  site() {
    const s = C.site, f = facts(C.cfg);
    return '<h2>Is your site ready?</h2><label class="fld">City<input list="cities" data-a="f" data-k="city" value="' + esc(C.form.city) + '" autocomplete="address-level2"></label><datalist id="cities">' + SERVICE.map((x) => '<option value="' + x + '">').join('') + '</datalist>' +
      [['hoa', 'Is there an HOA?', [['yes', 'Yes'], ['no', 'No'], ['unsure', 'Not sure']]], ['gate', 'Narrowest point on the way in', [['36', '3 ft or more'], ['30', '30 to 35 in'], ['under', 'Under 30 in']]], ['slope', 'How level is the spot?', [['level', 'Level'], ['slight', 'Up to 6 in off'], ['over', 'More than 6 in']]], ['power', 'Outlet within 100 ft?', [['yes', 'Yes'], ['no', 'No']]], ['base', 'What will it sit on?', [['gravel', 'Compacted gravel'], ['pavers', 'Pavers or slab'], ['ground', 'Bare ground']]]].map(([k, l, o]) => '<h3>' + l + '</h3>' + seg('site', k, s[k], o)).join('') +
      '<div id="checks">' + checks() + '</div><p class="note">Clear space needed: at least 3 ft on every side, or about ' + ftin(f.footL + 6) + ' x ' + ftin(f.footW + 6) + ' including the roof.</p>';
  },
  request() {
    if (C.sent) { const r = S.db.records.find((x) => x.ref === C.sent); if (r) { const t = totals(r.lines.reduce((s, l) => s + l.amount, 0), r.discountPct, 0, r.depPct); return '<div class="done"><p class="ref">' + r.ref + '</p><h2>Request sent</h2><p>' + esc(r.name) + ', your ' + STYLES[r.config.style].name.toLowerCase() + ' design is with the owner view of this demo. Nothing was emailed.</p><dl><dt>Estimate</dt><dd>' + money(t.total) + '</dd><dt>Deposit at order</dt><dd>' + money(t.deposit) + '</dd><dt>Preferred install</dt><dd>' + day(r.pref) + '</dd></dl><button type="button" class="btn" data-a="owner">See it in the owner view</button><button type="button" class="btn ghost" data-a="packet">Print HOA packet</button><button type="button" class="link" data-a="again">Start another design</button></div>'; } C.sent = null; }
    const q = calc(), f = C.form, er = C.errors, F = (k, l, type, ac, req = true) => '<label class="fld">' + l + (req ? '' : ' <small>optional</small>') + '<input type="' + type + '" data-a="f" data-k="' + k + '" id="f-' + k + '" value="' + esc(f[k]) + '" autocomplete="' + ac + '"' + (er[k] ? ' aria-invalid="true" aria-describedby="e-' + k + '"' : '') + '>' + (er[k] ? '<span class="err" id="e-' + k + '">' + er[k] + '</span>' : '') + '</label>';
    return '<h2>Review and send</h2>' + lines(q) + '<h3>Preferred install date</h3>' + calendar() + (er.pref ? '<span class="err">' + er.pref + '</span>' : '') + '<h3>Your details</h3><form id="req" novalidate>' + F('name', 'Name', 'text', 'name') + F('email', 'Email', 'email', 'email') + F('phone', 'Phone', 'tel', 'tel', false) + F('address', 'Site address', 'text', 'street-address') + F('city', 'City', 'text', 'address-level2') + '<label class="fld">Anything else? <small>optional</small><textarea data-a="f" data-k="message" rows="3">' + esc(f.message) + '</textarea></label><button class="btn big" type="submit">Send request</button><p class="note">This demo saves the request in this browser only. A quote is confirmed by JONESES before any deposit.</p></form>';
  },
};
const lines = (q) => '<table class="lines"><tbody>' + q.lines.map((l) => '<tr><td>' + esc(l.label) + (l.qty > 1 ? '<small>' + l.qty + ' ' + l.unit + ' at ' + money(l.rate) + '</small>' : '') + '</td><td>' + money(l.amount) + '</td></tr>').join('') + (q.discount ? '<tr><td>' + esc(book().promo.name) + ', ' + promoPct() + '%</td><td>' + money(-q.discount) + '</td></tr>' : '') + '</tbody><tfoot><tr><td>Estimate</td><td>' + money(q.total) + '</td></tr><tr><td>Deposit at order, ' + book().depositPct + '%</td><td>' + money(q.deposit) + '</td></tr><tr><td>Balance on delivery</td><td>' + money(q.balance) + '</td></tr></tfoot></table>';
export function checks(site = C.site, city = C.form.city, cfg = C.cfg) {
  const a = [], f = facts(cfg), ok = (t) => a.push([1, t]), no = (t) => a.push([0, t]);
  if (city.trim()) SERVICE.some((x) => x.toLowerCase() === city.trim().toLowerCase()) ? ok(esc(city.trim()) + ' is on the published service list.') : no(esc(city.trim()) + ' is not on the published service list. A small travel fee may apply.');
  if (site.hoa === 'yes') no('Get HOA approval before ordering. The HOA packet has drawings, materials and colors.'); if (site.hoa === 'unsure') no('Check your CC&amp;Rs. Many newer neighborhoods review sheds.');
  if (site.gate === '36') ok('Access is wide enough for materials.'); if (site.gate === '30') no('Tight access. Send a photo so the crew can confirm.'); if (site.gate === 'under') no('The crew needs a clear path at least 30 in wide.');
  if (site.slope === 'level' || site.slope === 'slight') ok('Blocks and shims can level up to 6 in.'); if (site.slope === 'over') no('The site must be leveled before the crew arrives.');
  if (site.power === 'yes') ok('Power is close enough.'); if (site.power === 'no') no('A generator can be arranged for an extra fee.');
  if (site.base === 'ground') no('A compacted gravel base is highly recommended to prevent settling.'); if (site.base === 'gravel' || site.base === 'pavers') ok('Good base for wet winters.');
  ok(f.area + ' sq ft and about ' + ftin(f.avg) + ' average roof height: within Oregon\'s 200 sq ft and 15 ft no-permit limits. Confirm local rules.');
  return '<ul class="checks">' + a.map(([k, t]) => '<li class="' + (k ? 'ok' : 'warn') + '">' + t + '</li>').join('') + '</ul>';
}
function calendar() {
  const min = plus(+book().leadDays), taken = booked(), base = C.cal || (C.form.pref || min).slice(0, 7), [y, m] = base.split('-').map(Number), first = min.slice(0, 7); C.cal = base;
  return '<div class="cal"><div class="calh"><button type="button" data-a="cal" data-d="-1" aria-label="Previous month"' + (base <= first ? ' disabled' : '') + '>&lsaquo;</button><strong>' + new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) + '</strong><button type="button" data-a="cal" data-d="1" aria-label="Next month">&rsaquo;</button></div><div class="calg">' + DOW.map((d) => '<b>' + d + '</b>').join('') + month(y, m - 1, (s, d, w) => { const off = w % 6 === 0 || s < min || taken.includes(s); return '<button type="button" data-a="date" data-v="' + s + '"' + (off ? ' disabled' : '') + ' aria-pressed="' + (C.form.pref === s) + '" aria-label="' + day(s) + (taken.includes(s) ? ', booked' : '') + '">' + d + '</button>'; }) + '</div></div>';
}
export function drawPanel() {
  const p = $('#panel'), y = p.scrollTop, act = document.activeElement, key = act?.dataset?.a && p.contains(act) ? '[data-a="' + act.dataset.a + '"]' + ['k', 'v', 'd', 'id'].map((k) => (act.dataset[k] !== undefined ? '[data-' + k + '="' + CSS.escape(act.dataset[k]) + '"]' : '')).join('') : null;
  $('#steps').innerHTML = STEPS.map(([k, n]) => '<button type="button" role="tab" data-a="go" data-v="' + k + '" aria-selected="' + (C.step === k) + '">' + n + '</button>').join('');
  p.innerHTML = panels[C.step](); p.scrollTop = C.last === C.step ? y : 0; if (key) $(key, p)?.focus({ preventScroll: true });
  if (C.last !== C.step) { const s = $('#steps'), t = $('[aria-selected=true]', s); s.scrollLeft = t.offsetLeft - 60; } C.last = C.step;
}
export function drawBar() {
  const q = calc(), i = STEPS.findIndex((x) => x[0] === C.step), sum = $('#bar');
  sum.innerHTML = (C.open ? '<div class="pop">' + lines(q) + '</div>' : '') + '<button type="button" class="tot" data-a="lines" aria-expanded="' + C.open + '"><small>Estimate' + (q.discount ? ' with ' + promoPct() + '% off' : '') + '</small><strong id="total">' + money(q.total) + '</strong><span>' + (C.open ? 'Hide' : 'See') + ' line items</span></button>' + (C.step === 'request' ? '' : '<button type="button" class="btn" data-a="next">Next: ' + STEPS[i + 1][1] + '</button>');
}
function submit() {
  const f = C.form, e = {}; for (const k of ['name', 'address', 'city']) if (!f[k].trim()) e[k] = { name: 'Enter your name.', address: 'Enter the site address.', city: 'Enter your city.' }[k];
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = 'Enter an email like name@example.com.'; if (f.phone.trim() && f.phone.replace(/\D/g, '').length < 10) e.phone = 'Enter a 10-digit phone number.';
  if (!f.pref || booked().includes(f.pref)) e.pref = f.pref ? 'That day was just booked. Pick another.' : 'Pick a preferred date.';
  C.errors = e; const k = Object.keys(e); if (k.length) { drawPanel(); (k[0] === 'pref' && k.length === 1 ? $('.cal') : $('#f-' + k.find((x) => x !== 'pref')))?.scrollIntoView({ block: 'center' }); $('#f-' + k.find((x) => x !== 'pref'))?.focus({ preventScroll: true }); return; }
  const p = price(C.cfg, book()), pct = promoPct(), r = { ref: 'JDS-' + S.db.seq++, created: new Date().toISOString(), status: 'New', name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), address: f.address.trim(), city: f.city.trim(), message: f.message.trim(), site: { ...C.site }, config: JSON.parse(JSON.stringify(C.cfg)), lines: p.lines, depPct: +book().depositPct, discountPct: pct, discountName: pct ? book().promo.name : '', adjustments: [], pref: f.pref, install: '', deposit: false, balance: false, notes: '', log: [] };
  log(r, 'Request received from the online designer'); S.db.records.unshift(r); C.sent = r.ref; C.open = false; save(); drawPanel(); drawBar(); $('#panel').scrollTop = 0;
}
const cur = () => C.cfg.openings.find((o) => o.id === C.sel);
const place = (cfg, o) => { for (const w of [o.wall, 'front', 'right', 'left', 'back']) { const x = nearest(spots(cfg, { ...o, wall: w }), wall(cfg, w).len / 2); if (x !== null) { o.wall = w; o.pos = x; return true; } } return false; };
const near = (style, size) => { const [w, l] = size.split('x').map(Number); return Object.keys(book().base[style]).reduce((b, s) => { const [a, c] = s.split('x').map(Number), d = Math.abs(a - w) * 1.5 + Math.abs(c - l); return d < b[1] ? [s, d] : b; }, ['', 1e9])[0]; };
const ACT = {
  go: (d) => { C.step = d.v; if (d.v !== 'request') C.sent = null; drawPanel(); drawBar(); }, next: () => { C.step = STEPS[STEPS.findIndex((x) => x[0] === C.step) + 1][0]; C.open = false; drawPanel(); drawBar(); if (innerWidth < 900) $('#panel').scrollIntoView({ block: 'nearest' }); },
  lines: () => { C.open = !C.open; drawBar(); },
  style: (d) => { const s = near(d.v, C.cfg.size); if (s !== C.cfg.size) toast('Size changed to ' + s.replace('x', ' x ') + ' ft, the closest offered in this style.'); edit((c) => { c.style = d.v; c.size = s; }); C.stage?.view(C.stage.viewName); },
  depth: (d) => { const l = C.cfg.size.split('x')[1], a = Object.keys(book().base[C.cfg.style]).filter((s) => s.startsWith(d.v + 'x')); edit((c) => (c.size = a.reduce((b, s) => (Math.abs(s.split('x')[1] - l) < Math.abs(b.split('x')[1] - l) ? s : b)))); C.stage?.view(C.stage.viewName); },
  size: (d) => { edit((c) => (c.size = d.v)); C.stage?.view(C.stage.viewName); }, pitch: (d) => { edit((c) => (c.pitch = +d.v)); C.stage?.view(C.stage.viewName); },
  siding: (d) => edit((c) => (c.siding = d.v)), color: (d) => edit((c) => (c[d.k] = d.v)), skirt: (d) => edit((c) => (c.ex.skirt = d.v)),
  step: (d) => edit((c) => (c.ex[d.k] = Math.max(0, Math.min(d.max ? +d.max : 999, c.ex[d.k] + +d.d)))),
  sel: (d) => { C.sel = C.sel === d.id ? null : d.id; const o = cur(); if (o && C.stage) C.stage.view(o.wall === 'front' ? 'corner' : o.wall === 'left' ? 'cornerL' : o.wall); drawPanel(); },
  add: (d) => { const o = op(d.v === 'door' ? 'craftSingle' : 'sh2x3', 'front', 3); if (!place(C.cfg, o)) return toast('No wall has room for another ' + d.v + '. Try a smaller one or a longer shed.'); edit((c) => c.openings.push(o), { panel: false }); C.sel = o.id; if (C.stage && o.wall !== 'front') C.stage.view(o.wall); drawPanel(); },
  del: () => { const doors = C.cfg.openings.filter((o) => OPENINGS[o.type].kind === 'door'); if (doors.length === 1 && doors[0].id === C.sel) return toast('A shed needs at least one door.'); edit((c) => (c.openings = c.openings.filter((o) => o.id !== C.sel))); },
  site: (d) => { C.site[d.k] = C.site[d.k] === d.v ? '' : d.v; keep(); drawPanel(); }, date: (d) => { C.form.pref = d.v; delete C.errors.pref; keep(); drawPanel(); drawBar(); },
  cal: (d) => { const [y, m] = C.cal.split('-').map(Number), n = new Date(y, m - 1 + +d.d, 1); C.cal = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0'); drawPanel(); },
  view: (d) => { if (C.stage) C.stage.view(d.v); else { C.fview = d.v === 'corner' ? 'front' : d.v; refresh(false); } }, undo: () => { const h = C.hist.pop(); if (h) { C.cfg = JSON.parse(h); C.sel = null; refresh(); C.stage?.view(C.stage.viewName); } },
  packet: () => openPacket(C.cfg, C.sent ? S.db.records.find((r) => r.ref === C.sent) : C.form), share: () => copy(location.href.split('#')[0] + '#d=' + encode(C.cfg), 'Design link copied.'),
  owner: () => { location.hash = '#owner'; }, again: () => { C.sent = null; C.cfg = defaultConfig(); C.form.pref = ''; C.form.message = ''; C.site = blankSite(); C.hist = []; C.step = 'style'; refresh(); C.stage?.view('corner'); },
};
const CHG = {
  otype: (t) => { const o = { ...cur(), type: t.value }; if (OPENINGS[o.type].kind === 'door') { if (!OPENINGS[o.type].craft) { delete o.glass; delete o.drip; } else delete o.out; } if (nearest(spots(C.cfg, o), o.pos) === null && !place(C.cfg, o)) { toast('That size does not fit any wall on this shed.'); return drawPanel(); } edit((c) => (c.openings = c.openings.map((x) => (x.id === o.id ? o : x)))); },
  owall: (t) => { const o = cur(), x = nearest(spots(C.cfg, { ...o, wall: t.value }), wall(C.cfg, t.value).len / 2); if (x === null) { toast('It does not fit on that wall.'); return drawPanel(); } edit(() => { o.wall = t.value; o.pos = x; }); C.stage?.view(t.value === 'front' ? 'corner' : t.value); },
  oflag: (t) => { const o = cur(), k = t.dataset.k, was = JSON.stringify(C.cfg); if (k === 'shutters' && t.checked && nearest(spots(C.cfg, { ...o, shutters: true }), o.pos) === null) { toast('There is no room for shutters on this wall.'); return drawPanel(); } void was; edit(() => (o[k] = t.checked)); },
  reveal: (t) => edit((c) => (c.reveal = t.checked)), ex: (t) => edit((c) => (c.ex[t.dataset.k] = t.checked)), opos: () => {}, f: () => {},
};
let dragStart = false;
function moveTo(id, x) { const o = C.cfg.openings.find((q) => q.id === id), v = nearest(spots(C.cfg, o), x); if (v === null || v === o.pos) return; if (!dragStart) { snap(); dragStart = true; } o.pos = v; C.stage?.build(C.cfg); const u = $('#posout'); if (u && C.sel === id) { u.textContent = ftin(v) + ' from left corner'; const r = $('[data-a=opos]'); if (r && r !== document.activeElement) r.value = v; } }
export function init() {
  const root = $('#v-design'), cv = $('#stage');
  try { C.stage = new Stage(cv); C.stage.onPick = (id) => { dragStart = false; C.sel = id; C.step = 'openings'; C.sent = null; drawPanel(); drawBar(); }; C.stage.onMove = moveTo; C.stage.onDrop = () => { dragStart = false; keep(); $('[data-a=undo]').disabled = !C.hist.length; }; }
  catch (e) { C.stage = null; cv.hidden = true; $('#fallback').hidden = false; }
  root.addEventListener('click', (e) => { if (C.open && !e.target.closest('#bar')) { C.open = false; drawBar(); } const b = e.target.closest('button[data-a]'); if (b && ACT[b.dataset.a]) ACT[b.dataset.a](b.dataset); });
  root.addEventListener('change', (e) => { const t = e.target; if (CHG[t.dataset.a]) CHG[t.dataset.a](t); if (t.dataset.a === 'opos') { dragStart = false; keep(); $('[data-a=undo]').disabled = !C.hist.length; } if (t.dataset.k === 'city' && C.step === 'site') $('#checks').innerHTML = checks(); });
  root.addEventListener('input', (e) => { const t = e.target; if (t.dataset.a === 'f') { C.form[t.dataset.k] = t.value; keep(); if (C.errors[t.dataset.k]) { delete C.errors[t.dataset.k]; t.removeAttribute('aria-invalid'); $('#e-' + t.dataset.k)?.remove(); } } if (t.dataset.a === 'opos') moveTo(C.sel, +t.value); });
  root.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
  refresh();
}
export function loadLink(s) { try { const c = decode(s); const d = defaultConfig(); if (!STYLES[c.style] || !book().base[c.style][c.size] || !SIDINGS[c.siding]) throw 0; const hex = (v, f) => (/^#[0-9a-f]{6}$/i.test(v) ? v : f); const ex = {}; for (const k in d.ex) ex[k] = typeof d.ex[k] === 'number' ? Math.max(0, +c.ex?.[k] || 0) : k === 'skirt' ? (['raw', 'stain'].includes(c.ex?.skirt) ? c.ex.skirt : '') : !!c.ex?.[k]; C.cfg = { style: c.style, size: c.size, pitch: c.pitch === 9 ? 9 : 6, siding: c.siding, reveal: !!c.reveal, body: hex(c.body, d.body), trim: hex(c.trim, d.trim), door: hex(c.door, d.door), roof: hex(c.roof, d.roof), openings: (c.openings || []).filter((o) => OPENINGS[o.type] && WALLS[o.wall] && isFinite(o.pos)).slice(0, 12).map((o) => op(o.type, o.wall, +o.pos, Object.fromEntries(['glass', 'drip', 'out', 'bronze', 'deadbolt', 'shutters', 'box'].filter((k) => o[k]).map((k) => [k, true])))), ex }; settle(C.cfg); C.sent = null; C.sel = null; C.hist = []; C.step = 'style'; refresh(); C.stage?.view('corner'); toast('Design loaded.'); } catch { toast('That design link could not be read.'); } }
export const redraw = () => { if (!book().base[C.cfg.style][C.cfg.size]) C.cfg.size = near(C.cfg.style, C.cfg.size); drawPanel(); drawBar(); };
