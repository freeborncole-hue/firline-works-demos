/* Customer view: studio, pieces, date, quote, request. */
(function () {
  const RB = window.RB, $ = id => document.getElementById(id), E = RB.esc, M = RB.money;
  let d = RB.store.draft(), month = null, done = null, mixRole = 'focal', dateMsg = '';
  const contact = { name: '', email: '', phone: '', venue: '', consult: 'At the shop', notes: '' };
  const save = () => RB.store.saveDraft(d);
  RB.toast = t => { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(RB._t); RB._t = setTimeout(() => el.classList.remove('on'), 3200); };
  const dots = p => '<span class="dots" aria-hidden="true">' + ['focal', 'second', 'accent'].map(k => '<i style="background:' + (p[k].hex || p[k]) + '"></i>').join('') + '<i style="background:' + p.greenHex[0] + '"></i></span>';
  RB.swatches = sel => dots(RB.recipe(sel));

  function radios(host, name, list) { $(host).innerHTML = list.map(o => '<label class="' + name + '"><input type="radio" name="' + name + '" value="' + o.v + '"><span>' + (o.pre || '') + '<b>' + E(o.t) + '</b>' + (o.h ? '<small>' + E(o.h) + '</small>' : '') + '</span></label>').join(''); }
  function init() {
    radios('opt-occasion', 'occasion', Object.entries(RB.OCCASIONS).map(([v, o]) => ({ v, t: o.name })));
    radios('opt-season', 'season', Object.entries(RB.SEASONS).map(([v, t]) => ({ v, t })));
    radios('opt-palette', 'palette', Object.entries(RB.PALETTES).map(([v, p]) => ({ v, t: p.name, pre: '<span class="dotbox" data-pal="' + v + '">' + dots(p) + '</span>' })));
    radios('opt-style', 'style', Object.entries(RB.STYLES).map(([v, s]) => ({ v, t: s.name, h: s.hint })));
    for (const fm of ['controls', 'tune']) $(fm).addEventListener('change', e => { const t = e.target; if (!t.name || !(t.name in d)) return; d[t.name] = t.value; if (t.name === 'occasion') { d.guests = RB.OCCASIONS[t.value].guests; buildItems(); if (d.scene === 'arch' && !counts().arch) d.scene = 'table'; } done = null; changed(); });
    $('fullness').addEventListener('input', e => { d.fullness = +e.target.value; changed(); });
    $('scene-tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { d.scene = b.dataset.scene; changed(); } });
    $('custom-mix').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.role) { mixRole = b.dataset.role; mixer(b.dataset.role); } else { d.custom = { ...d.custom, [mixRole]: b.dataset.hex }; changed(); mixer(null, b.dataset.hex); } });
    $('items').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setCount(b.dataset.k, counts()[b.dataset.k] + (+b.dataset.d)); });
    $('items').addEventListener('change', e => { if (e.target.dataset.k) setCount(e.target.dataset.k, parseInt(e.target.value, 10) || 0); });
    $('services').addEventListener('change', e => { const k = e.target.value, on = e.target.checked; d.services = { ...d.services, [k]: on }; if (on && k !== 'delivery') d.services.delivery = true; if (!on && k === 'delivery') d.services = { delivery: false, setup: false, teardown: false }; changed(); });
    $('guests').addEventListener('input', e => { d.guests = Math.min(600, Math.max(0, parseInt(e.target.value, 10) || 0)); changed(); });
    $('use-tables').addEventListener('click', () => { const t = tables(), tall = Math.min(counts().tall, t); setCount('low', t - tall); RB.toast('Centerpieces now cover ' + t + (t === 1 ? ' table' : ' tables') + '.'); });
    $('calendar').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.nav) { month = RB.iso(new Date(RB.date(month).getFullYear(), RB.date(month).getMonth() + +b.dataset.nav, 1)); calendar(); const n = $('calendar').querySelector('[data-nav="' + b.dataset.nav + '"]'); if (n) n.focus(); } else if (b.dataset.date) { d.date = b.dataset.date; d.season = RB.seasonOf(d.date); d.lost = ''; done = null; changed(); const n = $('calendar').querySelector('[data-date="' + d.date + '"]'); if (n) n.focus(); } });
    $('quote').addEventListener('click', e => { if (e.target.closest('[data-print]')) RB.printBrief(asEvent()); });
    $('quote').addEventListener('input', e => { if (e.target.id === 'budget') { d.budget = e.target.value === '' ? '' : Math.max(0, +e.target.value || 0); save(); budgetNote(); } });
    $('request-body').addEventListener('input', e => { if (e.target.name in contact) contact[e.target.name] = e.target.value; });
    $('request-body').addEventListener('submit', submit);
    $('request-body').addEventListener('click', e => { if (e.target.closest('[data-print]')) RB.printBrief(done); if (e.target.closest('[data-again]')) { done = null; requestForm(); } });
    buildItems(); render();
  }
  const counts = () => d.countsBy[d.occasion];
  const tables = () => Math.max(1, Math.ceil((d.guests || 1) / 10));
  function setCount(k, n) { const it = RB.ITEMS.find(i => i.k === k); counts()[k] = Math.max(0, Math.min(it.max, n)); if (n > 0 && (k === 'arch' || k === 'meadow')) d.scene = 'arch'; if (n > 0 && ['low', 'tall', 'bud'].includes(k)) d.scene = 'table'; changed(); }
  function changed() { save(); render(); }
  function buildItems() {
    $('items').innerHTML = RB.itemsFor(d.occasion).map(i => { const n = RB.itemName(i, d.occasion); return '<li data-item="' + i.k + '"><div class="nm"><b>' + E(n) + '</b><small>' + E(i.desc) + '</small></div><span class="rate"></span><div class="step"><button type="button" data-k="' + i.k + '" data-d="-1" aria-label="Remove one: ' + E(n) + '">&minus;</button><input type="number" inputmode="numeric" min="0" max="' + i.max + '" data-k="' + i.k + '" aria-label="' + E(n) + ' quantity"><button type="button" data-k="' + i.k + '" data-d="1" aria-label="Add one: ' + E(n) + '">+</button></div><span class="amt"></span></li>'; }).join('');
    $('services').innerHTML = RB.SERVICES.map(s => '<label><input type="checkbox" value="' + s.k + '"><span class="tick" aria-hidden="true"></span><span class="nm"><b>' + s.name + '</b><small>' + s.desc + '</small></span><span class="rate" data-s="' + s.k + '"></span></label>').join('');
  }
  function mixer(focusRole, focusHex) {
    const box = $('custom-mix'); box.hidden = d.palette !== 'custom'; if (box.hidden) { box.innerHTML = ''; return; }
    const R = { focal: 'Main', second: 'Supporting', accent: 'Accent' };
    box.innerHTML = '<div class="seg" role="group" aria-label="Bloom to color">' + Object.keys(R).map(k => '<button type="button" data-role="' + k + '" aria-pressed="' + (k === mixRole) + '"><i style="background:' + d.custom[k] + '"></i>' + R[k] + '</button>').join('') + '</div><div class="chips" role="group" aria-label="' + R[mixRole] + ' bloom color">' + RB.CUSTOM_COLORS.map(c => '<button type="button" data-hex="' + c.hex + '" title="' + c.name + '" aria-label="' + c.name + '" aria-pressed="' + (d.custom[mixRole] === c.hex) + '" style="background:' + c.hex + '"></button>').join('') + '</div>';
    const f = focusRole ? box.querySelector('[data-role="' + focusRole + '"]') : focusHex ? box.querySelector('[data-hex="' + focusHex + '"]') : null; if (f) f.focus();
  }
  let boardKey = '';
  function boards() {
    const s = RB.snapshot(d), rec = RB.recipe(s), sc = d.scene, key = JSON.stringify([s.occasion, s.season, s.palette, s.style, s.fullness, s.custom, s.counts, sc]); if (key === boardKey) return; boardKey = key;
    $('boards').dataset.scene = sc; $('svg-bouquet').innerHTML = RB.drawBouquet(s); $('svg-scene').innerHTML = sc === 'arch' ? RB.drawArch(s) : RB.drawTable(s);
    $('scene-tabs').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.scene === sc));
    const o = RB.OCCASIONS[d.occasion], c = s.counts;
    $('cap-bouquet').textContent = o.hand + (c.bridal ? '' : ' (not in your quote)');
    const on = [c.low && 'low compotes', c.tall && 'tall statements', c.bud && 'bud vases'].filter(Boolean);
    $('cap-scene').textContent = sc === 'arch' ? (c.arch ? o.arch + (c.meadow ? ' with ground meadow' : '') : c.meadow ? 'Ground meadow (arch not in your quote)' : o.arch + ' (not in your quote)') : on.length ? 'Table with ' + (on.length > 1 ? on.slice(0, -1).join(', ') + ' and ' + on[on.length - 1] : on[0]) : 'Add centerpieces to dress the table';
    $('stem-strip').innerHTML = rec.stems.map(x => '<li>' + RB.drawStem(x) + '<span>' + E(x.label) + '</span></li>').join('');
    document.querySelector('.dotbox[data-pal="custom"]').innerHTML = dots({ ...RB.PALETTES.custom, ...d.custom });
  }
  function calendar() {
    const today = RB.today(); if (!month) month = (d.date || RB.add(today, RB.store.rates().lead)).slice(0, 8) + '01';
    const m = RB.date(month), y = m.getFullYear(), mo = m.getMonth(), first = (m.getDay() + 6) % 7, days = new Date(y, mo + 1, 0).getDate(), lim = new Date(); lim.setMonth(lim.getMonth() + 24);
    const T = { soon: 'inside the lead time', blocked: 'unavailable', full: 'fully booked', limited: 'one event already held', open: 'open' };
    let h = '<div class="cal-head"><button type="button" data-nav="-1" aria-label="Previous month"' + (month.slice(0, 7) <= today.slice(0, 7) ? ' disabled' : '') + '>&larr;</button><h3 aria-live="polite">' + m.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) + '</h3><button type="button" data-nav="1" aria-label="Next month"' + (new Date(y, mo + 1, 1) > lim ? ' disabled' : '') + '>&rarr;</button></div><div class="cal">' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => '<span class="dow">' + x + '</span>').join('') + '<span></span>'.repeat(first);
    for (let i = 1; i <= days; i++) { const iso = month.slice(0, 8) + String(i).padStart(2, '0'), st = RB.dayState(iso), off = ['soon', 'blocked', 'full'].includes(st); h += '<button type="button" class="day ' + st + '" data-date="' + iso + '"' + (off ? ' disabled' : '') + ' aria-pressed="' + (d.date === iso) + '" aria-label="' + RB.fmt(iso) + ', ' + T[st] + '">' + i + (st === 'limited' ? '<i></i>' : '') + '</button>'; }
    h += '</div><p class="key"><span><i class="k-open"></i>Open</span><span><i class="k-lim"></i>One event held</span><span><i class="k-off"></i>Unavailable</span></p>';
    h += '<p class="date-msg" role="status">' + (dateMsg ? E(dateMsg) : d.date ? '<b>' + RB.fmt(d.date) + '</b> is open. The board now shows ' + RB.SEASONS[RB.seasonOf(d.date)].toLowerCase() + ' blooms.' : 'Choosing a date sets the season on your board. Dates are held once a retainer is paid.') + '</p>';
    if (d.date && !dateMsg && d.season !== RB.seasonOf(d.date)) h = h.replace(/The board now shows .*?blooms\./, 'Your board is set to ' + RB.SEASONS[d.season].toLowerCase() + ' blooms, which may not match this date.');
    $('calendar').innerHTML = h;
  }
  function budgetNote() {
    const q = RB.quote(RB.snapshot(d), RB.store.rates()), el = $('budget-note'), diff = d.budget - q.total; if (!el) return;
    el.hidden = !d.budget; if (!d.budget) return; el.classList.toggle('over', diff < 0);
    el.innerHTML = '<span class="bar"><i style="width:' + Math.min(100, q.total / d.budget * 100) + '%"></i></span>' + (diff < 0 ? M(-diff) + ' over your budget' : diff ? M(diff) + ' left in your budget' : 'Right on your budget');
  }
  function quote() {
    const q = RB.quote(RB.snapshot(d), RB.store.rates()), sg = n => (n < 0 ? '&minus;' : '+') + M(Math.abs(n)), keep = document.activeElement && document.activeElement.id === 'budget';
    const row = (a, b, k) => '<div class="ln" data-line="' + k + '"><span>' + a + '</span><span>' + b + '</span></div>';
    $('quote').innerHTML = '<h2>Your sample quote</h2><p class="sub">' + RB.swatches(RB.snapshot(d)) + E(RB.PALETTES[d.palette].name) + '<br>' + E(RB.STYLES[d.style].name) + ', ' + RB.FULLNESS[d.fullness].toLowerCase() + (d.date ? '<br>' + RB.short(d.date) : '') + '</p>' +
      (q.lines.length ? q.lines.map(l => row(l.qty + ' &times; ' + E(l.name), M(l.amount), l.k)).join('') : '<p class="empty">Add a piece to start your quote.</p>') +
      (q.palAdj ? row('Palette stems (+' + q.palPct + '%)', sg(q.palAdj), 'pal') : '') + (q.fullAdj ? row(RB.FULLNESS[d.fullness] + ' fullness (' + (q.fullPct > 0 ? '+' : '&minus;') + Math.abs(q.fullPct) + '%)', sg(q.fullAdj), 'full') : '') +
      q.services.map(s => row(s.name, M(s.amount), s.k)).join('') + (!d.services.delivery ? row('Pickup at 267 A Ave', M(0), 'pickup') : '') +
      '<div class="ln total"><span>Sample total</span><strong id="total">' + M(q.total) + '</strong></div><div class="ln ret"><span>50% retainer to hold the date</span><strong id="retainer">' + M(q.retainer) + '</strong></div>' +
      '<div class="budget"><label for="budget">Your budget</label><span class="money"><i>$</i><input id="budget" type="number" min="0" step="50" inputmode="numeric" placeholder="Optional" value="' + E(d.budget) + '"></span><p id="budget-note" hidden></p></div>' +
      '<div class="acts"><a class="btn" href="#request">Request a consultation</a><button type="button" class="btn ghost" data-print>Print design brief</button></div><p class="fine">Sample estimate only. R. Bloom\'s confirms seasonal stem availability and final pricing.</p>';
    $('m-total').textContent = M(q.total); budgetNote(); if (keep) $('budget').focus();
  }
  function requestForm(err) {
    err = err || {}; const f = (n, l, t, x) => '<div class="f"><label for="c-' + n + '">' + l + '</label><input id="c-' + n + '" name="' + n + '" type="' + t + '" value="' + E(contact[n]) + '" ' + (x || '') + (err[n] ? ' aria-invalid="true" aria-describedby="e-' + n + '"' : '') + '>' + (err[n] ? '<p class="err" id="e-' + n + '">' + err[n] + '</p>' : '') + '</div>';
    if (done) { $('request-body').innerHTML = '<div class="done" tabindex="-1" id="done"><p>Your design brief is in. Reference</p><p class="ref" id="ref">' + done.id + '</p><p>' + E(done.name) + ', ' + RB.fmt(done.date) + '. Sample total ' + M(done.quote.total) + '. R. Bloom\'s would follow up to arrange your consultation ' + (done.consult === 'By phone' ? 'by phone' : 'at the shop') + '.</p><p class="fine">This is a demo, so nothing was sent to the shop.</p><div class="acts"><button type="button" class="btn" data-print>Print design brief</button><a class="btn ghost" href="#owner">See it in the owner dashboard</a><button type="button" class="link" data-again>Start another request</button></div></div>'; return; }
    $('request-body').innerHTML = '<form id="req" novalidate><p class="when" id="when"></p>' + (err.top ? '<p class="err" role="alert" id="top-err">' + err.top + '</p>' : '') + '<div class="grid">' + f('name', 'Your name', 'text', 'autocomplete="name" maxlength="80"') + f('email', 'Email', 'email', 'autocomplete="email" maxlength="120"') + f('phone', 'Phone (optional)', 'tel', 'autocomplete="tel" maxlength="30"') + f('venue', 'Venue or city (optional)', 'text', 'maxlength="120"') + '</div><fieldset class="consult"><legend>Consultation</legend>' + ['At the shop', 'By phone'].map(v => '<label><input type="radio" name="consult" value="' + v + '"' + (contact.consult === v ? ' checked' : '') + '><span>' + v + '</span></label>').join('') + '</fieldset><div class="f"><label for="c-notes">Anything the designers should know?</label><textarea id="c-notes" name="notes" rows="3" maxlength="800">' + E(contact.notes) + '</textarea></div><button class="btn" type="submit">Send design brief</button></form>';
    when();
  }
  function when() { const w = $('when'); if (w) w.innerHTML = d.date ? 'For <b>' + RB.fmt(d.date) + '</b>. <a href="#date">Change date</a>' : '<a href="#date">Pick an event date</a> to include with your request.'; }
  const asEvent = () => ({ id: 'Draft', date: d.date, sel: RB.snapshot(d), quote: RB.quote(RB.snapshot(d), RB.store.rates()), guests: d.guests, budget: d.budget, ...contact });
  function submit(e) {
    e.preventDefault(); const er = {}, ev = asEvent();
    if (!contact.name.trim()) er.name = 'Enter your name.'; if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim())) er.email = 'Enter an email like name@example.com.';
    if (!d.date) er.top = 'Choose an event date in the calendar above.'; else if (!['open', 'limited'].includes(RB.dayState(d.date))) er.top = 'That date is no longer available. Choose another.'; else if (!ev.quote.pieces) er.top = 'Add at least one piece before sending.';
    if (Object.keys(er).length) { requestForm(er); const x = $('request-body').querySelector('[aria-invalid]') || $('top-err'); if (x) { if (x.id === 'top-err') x.tabIndex = -1; x.focus(); } return; }
    const all = RB.store.events(); let id; do { id = 'RB-' + (4200 + Math.floor(Math.random() * 5700)); } while (all.some(a => a.id === id));
    Object.keys(contact).forEach(k => { ev[k] = contact[k].trim(); }); done = { ...ev, id, created: Date.now(), status: 'New Inquiry', ownerNotes: '', fresh: true };
    RB.store.saveEvents([done, ...all]); contact.notes = ''; requestForm(); $('done').focus({ preventScroll: true }); $('request').scrollIntoView({ block: 'start' });
  }
  function render() {
    const r = RB.store.rates(), s = RB.snapshot(d);
    if (d.date && !['open', 'limited'].includes(RB.dayState(d.date))) { d.lost = d.date; d.date = ''; save(); }
    dateMsg = !d.date && d.lost && !['open', 'limited'].includes(RB.dayState(d.lost)) ? RB.short(d.lost) + ' is no longer available. Choose another date.' : '';
    for (const k of ['occasion', 'season', 'palette', 'style']) { const x = document.querySelector('input[name="' + k + '"][value="' + d[k] + '"]'); if (x) x.checked = true; }
    $('fullness').value = d.fullness; $('full-out').textContent = RB.FULLNESS[d.fullness]; $('fullness').setAttribute('aria-valuetext', RB.FULLNESS[d.fullness]);
    if (d.palette !== 'custom' || !$('custom-mix').contains(document.activeElement)) mixer(); 
    boards(); $('season-note').textContent = RB.recipe(s).note;
    RB.itemsFor(d.occasion).forEach(i => { const li = document.querySelector('[data-item="' + i.k + '"]'), n = s.counts[i.k]; li.classList.toggle('zero', !n); li.querySelector('.rate').textContent = M(r[i.k]) + ' each'; li.querySelector('.amt').textContent = n ? M(n * r[i.k]) : ''; const inp = li.querySelector('input'); inp.value = n; li.querySelector('[data-d="-1"]').disabled = !n; li.querySelector('[data-d="1"]').disabled = n >= i.max; });
    RB.SERVICES.forEach(v => { $('services').querySelector('input[value="' + v.k + '"]').checked = d.services[v.k]; $('services').querySelector('[data-s="' + v.k + '"]').textContent = M(r[v.k]); });
    if (document.activeElement !== $('guests')) $('guests').value = d.guests; const t = tables(), have = s.counts.low + s.counts.tall; $('guest-hint').textContent = 'About ' + t + (t === 1 ? ' table' : ' tables') + ' of 10. You have ' + have + (have === 1 ? ' centerpiece.' : ' centerpieces.'); const ub = $('use-tables'); ub.hidden = have === t || t - s.counts.tall > 60; ub.textContent = 'Match to ' + t;
    calendar(); quote(); if (done || !$('req')) requestForm(); else when();
  }

  RB.printBrief = function (ev) {
    const s = ev.sel, q = ev.quote, rec = RB.recipe(s), row = (a, b, c) => '<tr><td>' + a + '</td><td>' + b + '</td><td>' + c + '</td></tr>', scene = s.counts.arch && !(s.counts.low + s.counts.tall + s.counts.bud) ? RB.drawArch(s) : RB.drawTable(s);
    $('print').innerHTML = '<header><img src="assets/logo.png" alt=""><div><h1>Floral Design Brief</h1><p>' + E(ev.id) + (ev.date ? ' &middot; ' + RB.fmt(ev.date) : ' &middot; Date to be chosen') + '</p></div></header><div class="pics">' + RB.drawBouquet(s) + scene + '</div><div class="cols"><section><h2>Design</h2><p><b>' + E(RB.OCCASIONS[s.occasion].name) + '</b>' + (ev.guests ? ', ' + E(ev.guests) + ' guests' : '') + '<br>' + E(RB.PALETTES[s.palette].name) + '<br>' + E(RB.STYLES[s.style].name) + ', ' + RB.FULLNESS[s.fullness].toLowerCase() + '<br>' + RB.SEASONS[s.season] + ' blooms</p><h2>Blooms and greens</h2><p>' + rec.stems.map(x => E(x.label)).join('<br>') + '</p>' + (ev.name ? '<h2>Client</h2><p>' + [ev.name, ev.email, ev.phone, ev.venue].filter(Boolean).map(E).join('<br>') + '</p>' : '') + '</section><section><h2>Sample estimate</h2><table>' + q.lines.map(l => row(E(l.name), l.qty + ' &times; ' + M(l.rate), M(l.amount))).join('') + (q.palAdj ? row('Palette stems', q.palPct + '%', M(q.palAdj)) : '') + (q.fullAdj ? row(RB.FULLNESS[s.fullness] + ' fullness', q.fullPct + '%', q.fullAdj < 0 ? '&minus;' + M(-q.fullAdj) : M(q.fullAdj)) : '') + q.services.map(v => row(v.name, '', M(v.amount))).join('') + '<tr class="t"><td>Sample total</td><td></td><td>' + M(q.total) + '</td></tr><tr class="t2"><td>50% retainer</td><td></td><td>' + M(q.retainer) + '</td></tr></table></section></div>' + (ev.notes ? '<h2>Notes</h2><p class="nt">' + E(ev.notes) + '</p>' : '') + '<footer>Sample estimate only, from a concept demo by Firline Works. R. Bloom\'s confirms final stems, seasonal availability and pricing.<br>267 A Ave, Lake Oswego, OR 97034 &middot; (503) 636-5876 &middot; rbloom@rblooms.com</footer>';
    const im = $('print').querySelector('img'), go = () => window.print(); im.complete ? go() : (im.onload = im.onerror = go);
  };
  RB.renderCustomer = () => { d = RB.store.draft(); render(); };
  RB.initCustomer = init;
})();
