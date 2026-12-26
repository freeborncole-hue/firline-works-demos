/* Customer planner: inventory, route, packing, dates, request, printed sheet. */
(function () {
  'use strict';
  const M = window.CM, T = window.CMTruck, $ = (s) => document.querySelector(s);
  const esc = (M.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'));
  let q = M.blank({ inv: { ...M.PRESETS.two.inv } }), preset = 'two', room = 'living', undo = null, seen = new Set(), rig = 0, est, packed, month = null, st = M.load(), lastJob = null;
  const WAYS = { ground: 'Ground floor', stairs: 'Stairs', elevator: 'Elevator' }, SCOPES = { load: 'Load only', unload: 'Unload only', both: 'Load and unload' }, WINS = { Morning: 'Morning', Midday: 'Midday', Afternoon: 'Afternoon' };
  const PACKS = { self: ['I\'ll pack', 'Boxes are ready when the crew arrives.'], kitchen: ['Crew packs the kitchen', 'Dishes and glass wrapped and boxed.'], full: ['Crew packs everything', 'Every box in your inventory.'] };
  const EXTRAS = { takeApart: 'Take apart beds and tables, put back together', supplies: 'Bring boxes, tape and paper', unpack: 'Unpack at the new place', mbags: 'Mattress bags', junk: 'Haul away junk (quoted separately)' };
  const radio = (name, o, v) => Object.entries(o).map(([k, n]) => '<label><input type="radio" name="' + name + '" value="' + k + '"' + (k === v ? ' checked' : '') + '><span>' + n + '</span></label>').join('');
  const wayText = (x) => (x.way === 'stairs' ? x.flights + (x.flights > 1 ? ' flights' : ' flight') + ' of stairs' : WAYS[x.way]) + (x.carry ? ', long carry' : '');
  M.wayText = wayText;

  $('#scene').innerHTML = T.scene();
  $('#types').innerHTML = radio('type', M.TYPES, q.type); $('#scopes').innerHTML = radio('scope', SCOPES, q.scope); $('#windows').innerHTML = radio('window', WINS, q.window);
  $('#presets').innerHTML = Object.entries(M.PRESETS).map(([k, p]) => '<button type="button" data-preset="' + k + '">' + p.name + '</button>').join('');
  $('#packs').innerHTML = Object.entries(PACKS).map(([k, [a, b]]) => '<label><input type="radio" name="pack" value="' + k + '"' + (k === q.pack ? ' checked' : '') + '><span><b>' + a + '</b>' + b + '</span></label>').join('');
  $('#extras').innerHTML = Object.entries(EXTRAS).map(([k, n]) => '<label class="check"><input type="checkbox" name="' + k + '"' + (q[k] ? ' checked' : '') + '><span>' + n + '</span></label>').join('');
  function step(k, kind, name) { return '<span class="step"><button type="button" data-' + kind + '="' + k + '" data-d="-1" aria-label="Remove ' + esc(name) + '">−</button><output data-out="' + k + '">0</output><button type="button" data-' + kind + '="' + k + '" data-d="1" aria-label="Add ' + esc(name) + '">+</button></span>'; }
  const endHtml = (e, name) => '<h3>' + name + '</h3><div class="f"><label for="' + e + 'City">City</label><select id="' + e + 'City">' + Object.keys(M.CITIES).map((c) => '<option' + (c === q[e].city ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></div><fieldset><legend>Getting in</legend><div class="seg">' + radio(e + 'Way', WAYS, q[e].way) + '</div></fieldset><div class="flights" id="' + e + 'Fl" hidden><span>Flights of stairs</span>' + step(e, 'flights', 'flight of stairs') + '</div><label class="check"><input type="checkbox" id="' + e + 'Carry"><span>Long carry, over 75 ft from truck to door</span></label>';
  $('#endFrom').innerHTML = endHtml('from', 'From'); $('#endTo').innerHTML = endHtml('to', 'To');

  function drawItems() {
    $('#items').innerHTML = Object.values(M.CATALOG).filter((c) => c.room === room).map((c) => '<div class="item" data-item="' + c.k + '">' + T.thumb(c.k) + '<div class="nm">' + c.name + '<small>' + c.cf + ' cu ft' + (c.box ? ' each' : '') + '</small></div>' + step(c.k, 'k', c.name) + '</div>').join('');
  }
  function render() {
    est = M.estimate(q, st.rates); packed = M.pack(q.inv, est.trucks); if (rig >= est.trucks.length) rig = 0;
    $('#truck').innerHTML = T.truck(packed.loads[rig], { seen }); packed.loads.forEach((l) => l.items.forEach((i) => seen.add(i.id))); seen.forEach((id) => { const [k, n] = id.split('#'); if (!(q.inv[k] > +n)) seen.delete(id); });
    const tabs = $('#rigTabs'); tabs.hidden = est.trucks.length < 2; tabs.innerHTML = est.trucks.map((t, i) => '<button type="button" data-rig="' + i + '" aria-pressed="' + (i === rig) + '">Truck ' + (i + 1) + ', ' + t + ' ft</button>').join('');
    const cap = est.trucks.reduce((a, t) => a + M.TRUCKS[t].cf, 0), own = q.type === 'labor';
    $('#price').textContent = M.range(est);
    $('#fTruck').textContent = est.trucks.length > 1 ? est.trucks.length + ' trucks (' + est.trucks.join(' + ') + ' ft)' : est.trucks[0] + ' ft truck' + (own ? ', yours' : est.stepped ? ' for bulky pieces' : '');
    $('#fCrew').textContent = est.crew + ' movers'; $('#fHours').textContent = est.hours + ' hours with travel';
    $('#fillPct').textContent = est.fill + '% full'; $('#fillCf').textContent = Math.round(est.cf).toLocaleString('en-US') + ' of ' + cap.toLocaleString('en-US') + ' cu ft'; $('#fillBar').style.width = Math.min(100, est.fill) + '%';
    document.querySelectorAll('[data-item]').forEach((el) => { const n = q.inv[el.dataset.item] || 0; el.classList.toggle('on', n > 0); el.querySelector('output').textContent = n; el.querySelector('[data-d="-1"]').disabled = !n; el.querySelector('[data-d="1"]').disabled = n >= M.CATALOG[el.dataset.item].max; });
    $('#rooms').innerHTML = Object.entries(M.ROOMS).map(([k, r]) => { const n = Object.entries(q.inv).reduce((a, [i, c]) => a + (M.CATALOG[i].room === k ? c : 0), 0); return '<button type="button" data-room="' + k + '" aria-pressed="' + (k === room) + '" style="--c:' + r.color + '">' + r.name + (n ? '<i>' + n + '</i>' : '') + '</button>'; }).join('');
    document.querySelectorAll('[data-preset]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.preset === preset));
    $('#scopeBox').hidden = !own; const load = own && q.scope === 'load', unload = own && q.scope === 'unload'; $('#endTo').hidden = $('#wTo').hidden = load; $('#endFrom').hidden = $('#wFrom').hidden = unload; $('.ends').classList.toggle('one', load || unload); $('#toOpt').hidden = unload;
    for (const e of ['from', 'to']) { $('#' + e + 'Fl').hidden = q[e].way !== 'stairs'; $('[data-out=' + e + ']').textContent = q[e].flights; $('[data-flights=' + e + '][data-d="-1"]').disabled = q[e].flights <= 1; $('[data-flights=' + e + '][data-d="1"]').disabled = q[e].flights >= 6; }
    $('#driveNote').textContent = 'About ' + est.driveMin + ' minutes of driving, including the trip from and back to Hillsboro.';
    $('#lines').innerHTML = est.lines.map((l) => '<tr data-line="' + l.k + '"><th>' + l.name + (l.note ? '<small>' + esc(l.note) + '</small>' : '') + '</th><td>' + M.money(l.amt) + '</td></tr>').join('') + '<tr class="tot"><th>Sample range<small>Final quote confirmed by Coastline Moving Company</small></th><td id="range2">' + M.range(est) + '</td></tr>';
    calendar(); drawSheet();
  }

  /* Dates */
  const first = () => M.plus(M.today(), 1), last = () => M.plus(M.today(), 150);
  const fits = (d) => d >= first() && d <= last() && est.pieces > 0 && M.assign(st, d, est, q.type) !== null;
  function calendar() {
    if (!month) month = first().slice(0, 7);
    let msg = ''; if (q.date && !fits(q.date)) { msg = M.nice(q.date) + ' no longer fits this load. Pick another day.'; q.date = null; }
    const [y, m] = month.split('-').map(Number), start = new Date(y, m - 1, 1).getDay(), n = new Date(y, m, 0).getDate();
    $('#calTitle').textContent = new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }); $('#calPrev').disabled = month <= first().slice(0, 7); $('#calNext').disabled = month >= last().slice(0, 7);
    let h = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => '<span class="dow">' + d + '</span>').join('') + '<span></span>'.repeat(start);
    for (let i = 1; i <= n; i++) {
      const d = month + '-' + String(i).padStart(2, '0'), fr = M.free(st, d), past = d < first() || d > last(), ok = !past && fits(d), lab = past ? '' : fr.cap === 0 ? 'Closed' : !fr.open && q.type !== 'labor' ? 'Full' : ok ? fr.open + ' open' : 'No fit';
      h += '<button type="button" data-date="' + d + '"' + (ok ? '' : ' disabled') + ' aria-pressed="' + (d === q.date) + '" aria-label="' + M.nice(d) + ', ' + (lab ? lab + (ok ? ', ' + fr.movers + ' movers' : '') : 'unavailable') + '"><b>' + i + '</b><small>' + lab + '</small></button>';
    }
    $('#cal').innerHTML = h; const f = q.date && M.free(st, q.date);
    $('#dayNote').textContent = msg || (!est.pieces ? 'Add something to move first.' : f ? M.nice(q.date) + ': ' + f.open + (f.open === 1 ? ' truck' : ' trucks') + ' and ' + f.movers + ' movers open.' : est.trucks.length > M.FLEET.length || est.crew > st.rates.movers ? 'This load needs more than one day of trucks. Call (503) 812-1044 to plan it.' : 'Numbers show trucks still open. "No fit" means what is left is too small for this load.');
  }

  /* Printed sheet */
  function sheetHtml(o) {
    const { q, est } = o, k = o.live ? packed : M.pack(q.inv, est.trucks), own = q.type === 'labor';
    const place = (e) => esc(q[e].city) + '. ' + wayText(q[e]);
    const rooms = Object.entries(M.ROOMS).map(([r, x]) => { const it = Object.entries(q.inv).filter(([i, n]) => n && M.CATALOG[i].room === r); return it.length ? '<div class="sroom"><h3>' + x.name + '</h3><ul>' + it.map(([i, n]) => '<li><i></i><b>' + n + '</b> ' + M.CATALOG[i].name + '</li>').join('') + '</ul></div>' : ''; }).join('');
    const ex = [q.pack === 'self' ? 'Customer packs' : PACKS[q.pack][0], ...Object.keys(EXTRAS).filter((e) => q[e]).map((e) => EXTRAS[e])];
    return '<header><div><b>Coastline Moving Company</b><span>163 SW Freeman Ave, Hillsboro, OR 97123. (503) 812-1044. US DOT 4150220</span></div><div class="sid">' + (o.id ? esc(o.id) : 'Move inventory') + '</div></header>'
      + '<div class="stop"><dl><div><dt>Move</dt><dd>' + M.TYPES[q.type] + (own ? ', ' + SCOPES[q.scope].toLowerCase() : '') + '</dd></div>' + (own && q.scope === 'unload' ? '' : '<div><dt>From</dt><dd>' + (o.addrFrom ? esc(o.addrFrom) + '<br>' : '') + place('from') + '</dd></div>') + (own && q.scope === 'load' ? '' : '<div><dt>To</dt><dd>' + (o.addrTo ? esc(o.addrTo) + '<br>' : '') + place('to') + '</dd></div>') + '<div><dt>Date</dt><dd>' + (q.date ? M.nice(q.date) + ', ' + q.window.toLowerCase() : 'Not picked yet') + '</dd></div>' + (o.name ? '<div><dt>Contact</dt><dd>' + esc(o.name) + (o.phone ? ', ' + esc(o.phone) : '') + '</dd></div>' : '') + '</dl><div class="struck">' + T.truck(k.loads[0], { crop: true }) + '<p>' + (est.trucks.length > 1 ? est.trucks.join(' ft + ') + ' ft trucks' : est.trucks[0] + ' ft truck') + ', ' + est.fill + '% full. ' + est.crew + ' movers, ' + est.hours + ' hours. ' + Math.round(est.cf).toLocaleString('en-US') + ' cu ft, about ' + est.lb.toLocaleString('en-US') + ' lb.</p></div></div>'
      + '<div class="srooms">' + rooms + '</div><div class="sbot"><div><h3>Packing and extras</h3><p>' + ex.join('. ') + '.</p>' + (o.notes ? '<h3>Notes</h3><p>' + esc(o.notes) + '</p>' : '') + '</div><table>' + est.lines.map((l) => '<tr><td>' + l.name + (l.k === 'crew' ? ', ' + l.note : '') + '</td><td>' + M.money(l.amt) + '</td></tr>').join('') + '<tr><th>Sample range</th><th>' + M.range(est) + '</th></tr></table></div><p class="sdis">Sample estimate from a demo. Coastline Moving Company confirms the final moving quote.</p>';
  }
  M.printJob = (o) => { $('#sheet').innerHTML = sheetHtml(o); window.print(); };
  function drawSheet() { $('#sheet').innerHTML = sheetHtml({ q, est, live: true, name: $('#name').value.trim(), phone: $('#phone').value.trim(), addrFrom: $('#addrFrom').value.trim(), addrTo: $('#addrTo').value.trim(), notes: $('#notes').value.trim() }); }

  /* Events */
  const C = $('#customer');
  const setInv = (inv, p) => { undo = { inv: q.inv, preset }; q.inv = { ...inv }; preset = p; $('#undo').hidden = false; };
  C.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.k) { const c = M.CATALOG[d.k], n = Math.max(0, Math.min(c.max, (q.inv[d.k] || 0) + +d.d * c.step)); if (n) q.inv[d.k] = n; else delete q.inv[d.k]; preset = null; $('#undo').hidden = true; render(); const at = packed.loads.findIndex((l) => l.items.some((i) => i.id === d.k + '#' + (n - 1))); if (+d.d > 0 && at >= 0 && at !== rig) { rig = at; render(); } }
    else if (d.flights) { const x = q[d.flights]; x.flights = Math.max(1, Math.min(6, x.flights + +d.d)); render(); }
    else if (d.preset) { setInv(M.PRESETS[d.preset].inv, d.preset); render(); }
    else if (b.id === 'undo') { q.inv = undo.inv; preset = undo.preset; b.hidden = true; render(); }
    else if (d.room) { room = d.room; drawItems(); render(); $('[data-room=' + room + ']').focus({ preventScroll: true }); }
    else if (d.rig) { rig = +d.rig; render(); }
    else if (d.date) { q.date = d.date; $('#formErr').hidden = true; render(); const n = $('[data-date="' + d.date + '"]'); if (n) n.focus({ preventScroll: true }); }
    else if (b.id === 'calPrev' || b.id === 'calNext') { const [y, m] = month.split('-').map(Number), t = new Date(y, m - 1 + (b.id === 'calNext' ? 1 : -1), 1); month = M.iso(t).slice(0, 7); calendar(); }
    else if (b.id === 'printBtn') { drawSheet(); window.print(); }
    else if (d.again) { $('#done').hidden = true; $('#bookForm').hidden = false; $('#form').reset(); q.date = null; render(); window.scrollTo({ top: 0 }); }
    else if (d.printdone) M.printJob(M.load().jobs.find((j) => j.id === d.printdone) || lastJob);
  });
  C.addEventListener('change', (e) => {
    const { name, value, id, checked } = e.target;
    if (name === 'type') {
      const was = q.type; q.type = value;
      if (value === 'office' && preset && preset !== 'empty') setInv(M.PRESETS.office.inv, 'office'); else if (was === 'office' && preset === 'office') setInv(M.PRESETS.two.inv, 'two');
      if (value === 'office') { room = 'office'; drawItems(); } else if (was === 'office' && room === 'office') { room = 'living'; drawItems(); }
      if (value === 'full') q.pack = 'full'; else if (was === 'full') q.pack = 'self'; $('[name=pack][value=' + q.pack + ']').checked = true;
    }
    else if (name === 'scope') q.scope = value; else if (name === 'window') q.window = value;
    else if (name === 'pack') { q.pack = value; if (value !== 'full' && q.type === 'full') { q.type = 'local'; $('[name=type][value=local]').checked = true; } }
    else if (name in EXTRAS) q[name] = checked;
    else if (/^(from|to)Way$/.test(name)) q[name.slice(0, -3)].way = value;
    else if (/^(from|to)City$/.test(id)) q[id.slice(0, -4)].city = value;
    else if (/^(from|to)Carry$/.test(id)) q[id.slice(0, -5)].carry = checked;
    else return;
    render();
  });
  $('#form').addEventListener('input', drawSheet);

  $('#form').addEventListener('submit', (e) => {
    e.preventDefault(); st = M.load(); render(); const v = (i) => $('#' + i).value.trim(), errs = {};
    if (v('name').length < 2) errs.name = 'Enter your name.'; if (v('phone').replace(/\D/g, '').length < 10) errs.phone = 'Enter a 10-digit phone number.'; if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email'))) errs.email = 'Enter an email like name@example.com.';
    if (!$('#wFrom').hidden && v('addrFrom').length < 4) errs.addrFrom = 'Enter the street address.'; if (q.type === 'labor' && q.scope === 'unload' && v('addrTo').length < 4) errs.addrTo = 'Enter the street address.';
    for (const i of ['name', 'phone', 'email', 'addrFrom', 'addrTo']) { const el = $('#' + i), p = el.parentNode.querySelector('.err'); p.hidden = !errs[i]; p.textContent = errs[i] || ''; p.id = i + 'Err'; el.setAttribute('aria-invalid', !!errs[i]); el.setAttribute('aria-describedby', p.id); }
    const g = $('#formErr'), bad = !est.pieces ? 'Add at least one item to move.' : !q.date ? 'Pick a date on the calendar.' : ''; g.hidden = !bad; g.textContent = bad;
    const f = Object.keys(errs)[0]; if (f) return $('#' + f).focus(); if (bad) return;
    const job = M.make(st, JSON.parse(JSON.stringify(q)), { id: M.newId(st), name: v('name'), phone: v('phone'), email: v('email'), addrFrom: $('#wFrom').hidden ? '' : v('addrFrom'), addrTo: $('#wTo').hidden ? '' : v('addrTo'), notes: v('notes'), status: 0, created: Date.now() });
    job.trucks = M.assign(st, q.date, job.est, q.type); st.jobs.unshift(job); lastJob = job; q.date = null; M.save(st);
    $('#bookForm').hidden = true; const d = $('#done'); d.hidden = false;
    d.innerHTML = '<h2>Request sent</h2><p class="ref">Your reference is <b id="refId">' + job.id + '</b></p><p>' + M.nice(job.date) + ', ' + job.q.window.toLowerCase() + '. ' + job.est.crew + ' movers, sample range ' + M.range(job.est) + '. Coastline Moving Company would confirm the final quote and the date with you.</p><div class="acts"><button class="btn amber" type="button" data-printdone="' + job.id + '">Print inventory sheet</button><a class="btn line" href="#owner">See it in the owner view</a><button class="btn line" type="button" data-again="1">Plan another move</button></div>';
    d.focus({ preventScroll: true }); d.scrollIntoView({ block: 'center' });
  });

  /* Views */
  function view() {
    const own = location.hash === '#owner'; $('#customer').hidden = own; $('#owner').hidden = !own; document.querySelectorAll('[data-nav]').forEach((a) => { if (a.dataset.nav === (own ? 'owner' : 'plan')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.title = own ? 'Owner view | Coastline Moving Company' : 'Plan your move | Coastline Moving Company';
    if (own || location.hash === '#plan' || !location.hash) window.scrollTo(0, 0); window.dispatchEvent(new Event('cm-view'));
  }
  const sync = () => { st = M.load(); const n = st.jobs.filter((j) => j.status === 0).length, b = $('#newBadge'); b.hidden = !n; b.textContent = n; b.setAttribute('aria-label', n + ' new'); render(); };
  window.addEventListener('hashchange', view); window.addEventListener('cm-change', sync); window.addEventListener('storage', (e) => { if (e.key === M.KEY || e.key === null) { sync(); window.dispatchEvent(new Event('cm-view')); } });
  M.state = () => ({ q, est, packed }); drawItems(); sync(); window.addEventListener('DOMContentLoaded', view);
})();
