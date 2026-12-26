/* Owner view: move list, dispatch week, move detail, rate sheet. */
(function () {
  'use strict';
  const M = window.CM, T = window.CMTruck, root = document.querySelector('#owner'), $ = (s) => root.querySelector(s), esc = M.esc;
  let sel = null, tab = 'moves', week = M.today(), find = '', filt = 'all', note = '', armed = false, top = null;
  root.innerHTML = '<h1 class="vh">Owner view</h1><div class="ohead"><div class="seg otabs"><label><input type="radio" name="otab" value="moves" checked><span>Moves and dispatch</span></label><label><input type="radio" name="otab" value="rates"><span>Rate sheet</span></label></div><p class="osum" id="osum"></p><div class="acts"><button type="button" class="btn line sm" id="csv">Export CSV</button><button type="button" class="btn line sm" id="reset">Reset demo data</button></div></div>'
    + '<div class="board" id="board"><section class="list" aria-label="Moves"><div class="filters"><input id="find" type="search" placeholder="Name, city or ID" aria-label="Search moves"><select id="filt" aria-label="Status"><option value="all">All moves</option>' + M.STATUS.map((s, i) => '<option value="' + i + '">' + s + '</option>').join('') + '<option value="-1">Declined</option></select></div><div id="jobs"></div></section>'
    + '<section class="week"><div class="whead"><h2 id="wtitle"></h2><button type="button" class="ic" id="wprev" aria-label="Previous week">‹</button><button type="button" class="ic" id="wnext" aria-label="Next week">›</button><p class="err" id="capErr" role="alert" hidden></p></div><div class="wscroll" tabindex="0" role="region" aria-label="Truck schedule"><table id="wk"></table></div></section><section class="detail" id="detail"></section></div><section class="rates" id="rates" hidden></section>';

  const label = (s) => (s < 0 ? 'Declined' : M.STATUS[s]), trucksOf = (e) => (e.trucks.length > 1 ? e.trucks.join(' + ') + ' ft' : e.trucks[0] + ' ft');
  const scope = (j) => (j.q.type === 'labor' ? j.q.scope : 'both');
  const route = (j) => (scope(j) === 'load' ? 'Load in ' + j.q.from.city : scope(j) === 'unload' ? 'Unload in ' + j.q.to.city : j.q.from.city + ' to ' + j.q.to.city);
  const special = (j) => Object.keys(j.q.inv).filter((k) => M.CATALOG[k].room === 'special').map((k) => M.CATALOG[k].name);
  const short = (d) => M.nice(d, { weekday: 'short', month: 'short', day: 'numeric' });

  const shown = (st) => { const t = find.trim().toLowerCase(); return st.jobs.filter((j) => (filt === 'all' ? j.status >= 0 : j.status === +filt) && (!t || [j.name, j.id, j.q.from.city, j.q.to.city, j.email, j.phone, ...special(j)].join(' ').toLowerCase().includes(t))); };
  function list(st) {
    $('#jobs').innerHTML = shown(st).map((j) => '<button type="button" class="job" data-job="' + j.id + '" aria-pressed="' + (j.id === sel) + '"><span class="r1"><b>' + esc(j.name) + '</b><em data-s="' + j.status + '">' + label(j.status) + '</em></span><span class="r2">' + route(j) + '</span><span class="r2">' + short(j.date) + '. ' + (j.q.type === 'labor' ? 'Labor only' : trucksOf(j.est) + ' truck' + (j.est.trucks.length > 1 ? 's' : '')) + ', ' + j.est.crew + ' movers</span><span class="r3"><b>' + M.range(j.est) + '</b><span>' + Math.round(j.est.cf).toLocaleString('en-US') + ' cu ft</span></span>' + (special(j).length ? '<span class="sp">' + special(j).join(', ') + '</span>' : '') + '</button>').join('') || '<p class="none">No moves match.</p>';
  }
  function board(st) {
    const days = [...Array(7)].map((_, i) => M.plus(week, i)), md = { month: 'short', day: 'numeric' }; $('#wtitle').textContent = 'Dispatch, ' + M.nice(days[0], md) + ' to ' + M.nice(days[6], md); $('#wprev').disabled = week <= M.today();
    const chip = (j) => '<button type="button" class="chip" data-job="' + j.id + '" data-s="' + j.status + '" aria-pressed="' + (j.id === sel) + '">' + esc(j.name.split(' ').slice(-1)[0]) + '<small>' + (scope(j) === 'load' ? j.q.from.city : j.q.to.city) + '</small></button>';
    let h = '<thead><tr><td></td>' + days.map((d) => '<th scope="col"' + (d === M.today() ? ' class="now"' : '') + '>' + M.nice(d, { weekday: 'short' }) + ' <b>' + M.day(d).getDate() + '</b></th>').join('') + '</tr></thead><tbody>';
    for (const t of M.FLEET) h += '<tr><th scope="row">' + t.ft + ' ft<small>Truck ' + t.id.slice(1) + '</small></th>' + days.map((d) => { const j = M.on(st, d).find((x) => x.trucks.includes(t.id)), f = M.free(st, d); return '<td data-cell="' + t.id + '|' + d + '"' + (!j && !f.open ? ' class="off"' : '') + '>' + (j ? chip(j) : '') + '</td>'; }).join('') + '</tr>';
    h += '<tr><th scope="row">Labor<small>No truck</small></th>' + days.map((d) => '<td' + (M.cap(st, d) ? '' : ' class="off"') + '>' + M.on(st, d).filter((j) => !j.trucks.length).map(chip).join('') + '</td>').join('') + '</tr>';
    h += '<tr class="mv"><th scope="row">Movers</th>' + days.map((d) => { const f = M.free(st, d); return '<td>' + (f.cap ? st.rates.movers - f.movers + ' of ' + st.rates.movers : 'Closed') + '</td>'; }).join('') + '</tr>';
    h += '<tr class="cp"><th scope="row">Truck limit</th>' + days.map((d) => { const c = M.cap(st, d); return '<td><span class="step"><button type="button" data-cap="' + d + '" data-d="-1" aria-label="Lower truck limit, ' + short(d) + '"' + (c ? '' : ' disabled') + '>−</button><output>' + c + '</output><button type="button" data-cap="' + d + '" data-d="1" aria-label="Raise truck limit, ' + short(d) + '"' + (c < M.FLEET.length ? '' : ' disabled') + '>+</button></span></td>'; }).join('') + '</tr></tbody>';
    $('#wk').innerHTML = h;
  }
  function detail(st) {
    const j = st.jobs.find((x) => x.id === sel), D = $('#detail'); if (!j) { D.innerHTML = '<p class="none">Choose a move to see its load and details.</p>'; return; }
    const k = M.pack(j.q.inv, j.est.trucks), end = (x, addr) => esc(addr ? addr + ', ' : '') + x.city + '<small>' + M.wayText(x) + '</small>', sc = scope(j);
    const slots = j.q.type === 'labor' ? 0 : Math.max(j.est.trucks.length, j.trucks.length);
    D.innerHTML = '<div class="dtop"><div><h2>' + esc(j.name) + '</h2><p>' + j.id + '. <a href="tel:' + esc(j.phone.replace(/[^\d+]/g, '')) + '">' + esc(j.phone) + '</a>. <a href="mailto:' + esc(j.email) + '">' + esc(j.email) + '</a></p></div><div class="acts">' + (j.status < 0 ? '<button type="button" class="btn line sm" id="restore">Restore</button>' : (j.status < 4 ? '<button type="button" class="btn amber sm" id="next">Mark ' + M.STATUS[j.status + 1] + '</button>' : '') + (j.status < 3 ? '<button type="button" class="btn line sm" id="decline">Decline</button>' : '')) + '<button type="button" class="btn line sm" id="jprint">Print sheet</button></div></div>'
      + (j.status < 0 ? '' : '<ol class="flow">' + M.STATUS.map((s, i) => '<li><button type="button" data-status="' + i + '" class="' + (i < j.status ? 'did' : '') + '"' + (i === j.status ? ' aria-current="step"' : '') + '>' + s + '</button></li>').join('') + '</ol>')
      + '<div class="dgrid"><div class="dtruck">' + k.loads.map((l) => T.truck(l, { crop: true })).join('') + '<p>' + Math.round(j.est.cf).toLocaleString('en-US') + ' cu ft, ' + j.est.pieces + ' pieces, about ' + j.est.lb.toLocaleString('en-US') + ' lb. ' + (j.q.type === 'labor' ? 'Customer has the truck.' : j.est.fill + '% of ' + trucksOf(j.est) + '.') + '</p></div>'
      + '<dl>' + (sc !== 'unload' ? '<div><dt>From</dt><dd>' + end(j.q.from, j.addrFrom) + '</dd></div>' : '') + (sc !== 'load' ? '<div><dt>To</dt><dd>' + end(j.q.to, j.addrTo) + '</dd></div>' : '') + '<div><dt>Move</dt><dd>' + M.TYPES[j.q.type] + '<small>' + j.est.crew + ' movers, ' + j.est.hours + ' hours, ' + j.q.window.toLowerCase() + '</small></dd></div>' + (special(j).length ? '<div><dt>Specialty</dt><dd>' + special(j).join(', ') + '</dd></div>' : '') + '<div><dt>Sample range</dt><dd><b>' + M.range(j.est) + '</b></dd></div>' + (j.q.junk ? '<div><dt>Junk haul</dt><dd>Quote separately</dd></div>' : '') + (j.notes ? '<div><dt>Notes</dt><dd>' + esc(j.notes) + '</dd></div>' : '') + '</dl></div>'
      + '<div class="dbot"><form id="resched" novalidate><h3>Schedule</h3><div class="srow"><div class="f"><label for="rd">Date</label><input type="date" id="rd" value="' + j.date + '" min="' + M.today() + '"></div>' + [...Array(slots)].map((_, i) => '<div class="f"><label for="rt' + i + '">Truck' + (slots > 1 ? ' ' + (i + 1) : '') + '</label><select id="rt' + i + '" class="rt">' + M.FLEET.map((t) => '<option value="' + t.id + '"' + (j.trucks[i] === t.id ? ' selected' : '') + '>Truck ' + t.id.slice(1) + ', ' + t.ft + ' ft</option>').join('') + '</select></div>').join('') + '<button class="btn line sm" type="submit">Save schedule</button></div><p class="msg" id="rmsg" role="status">' + esc(note) + '</p></form>'
      + '<fieldset class="chk"><legend>Move-day checklist</legend>' + M.CHECK.map((c, i) => '<label class="check"><input type="checkbox" data-check="' + i + '"' + (j.checks.includes(i) ? ' checked' : '') + '><span>' + c + '</span></label>').join('') + '</fieldset></div>'
      + '<details><summary>Full inventory</summary><div class="inv">' + Object.entries(M.ROOMS).map(([r, x]) => { const it = Object.entries(j.q.inv).filter(([i, n]) => n && M.CATALOG[i].room === r); return it.length ? '<div><h3>' + x.name + '</h3>' + it.map(([i, n]) => '<p>' + n + ' ' + M.CATALOG[i].name + '</p>').join('') + '</div>' : ''; }).join('') + '</div></details>'; note = '';
  }
  const ex = (st) => { const e = $('#exPrice'); if (e) e.textContent = M.range(M.estimate(M.blank({ inv: M.PRESETS.two.inv }), st.rates)); };
  function rates(st) {
    $('#rates').innerHTML = '<div class="rtop"><div><h2>Sample rate sheet</h2><p>These are placeholders, not Coastline\'s real prices. Changes reach the customer page right away. Moves already requested keep their estimate.</p></div><p class="ex">2-bedroom move, Hillsboro to Beaverton<b id="exPrice"></b></p></div><div class="rgroups">' + M.RATE_GROUPS.map(([g, rows]) => '<fieldset><legend>' + g + '</legend>' + rows.map(([k, n, u]) => '<div class="rr"><label for="r-' + k + '">' + n + '</label><span class="u">' + (u === '$' ? '<i>$</i>' : '') + '<input id="r-' + k + '" data-rate="' + k + '" inputmode="decimal" value="' + st.rates[k] + '">' + (u !== '$' ? '<i>' + u + '</i>' : '') + '</span></div>').join('') + '</fieldset>').join('') + '</div><button type="button" class="btn line sm" id="rreset">Restore sample rates</button>'; ex(st);
  }
  function render() {
    const st = M.load(); if (!sel || !st.jobs.some((j) => j.id === sel)) sel = st.jobs[0] ? st.jobs[0].id : null;
    $('#board').hidden = tab !== 'moves'; $('#rates').hidden = tab !== 'rates';
    const up = st.jobs.filter((j) => j.status >= 0 && j.status < 4), n = up.filter((j) => j.status === 0).length;
    $('#osum').innerHTML = '<b>' + n + '</b> new, <b>' + up.length + '</b> open moves worth about <b>' + M.money(up.reduce((a, j) => a + j.est.mid, 0)) + '</b> at sample rates';
    if (tab === 'moves') { list(st); board(st); detail(st); } else rates(st);
  }
  const refocus = (s) => { const e = root.querySelector(s); if (e) e.focus({ preventScroll: true }); };
  const edit = (fn) => { const st = M.load(), j = st.jobs.find((x) => x.id === sel); fn(j, st); M.save(st); };
  const disarm = () => { armed = false; $('#reset').textContent = 'Reset demo data'; };

  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (b.id !== 'reset' && armed) disarm();
    if (d.job) { sel = d.job; const inList = b.classList.contains('job'); render(); refocus((inList ? '.job' : '.chip') + '[data-job="' + sel + '"]'); if (innerWidth < 900) $('#detail').scrollIntoView({ block: 'start' }); }
    else if (d.status) { edit((j) => { j.status = +d.status; }); render(); refocus('[data-status="' + d.status + '"]'); }
    else if (b.id === 'next') { edit((j) => { j.status++; }); render(); refocus('#next'); }
    else if (b.id === 'decline') { edit((j) => { j.status = -1; }); render(); refocus('#restore'); }
    else if (b.id === 'restore') { edit((j, st) => { const f = M.free(st, j.date, j.id), clash = !f.cap || f.movers < j.est.crew || f.open < j.trucks.length || j.trucks.some((t) => f.used.includes(t)), a = clash ? M.assign(st, j.date, j.est, j.q.type, j.id) : j.trucks; if (a) { j.trucks = a; j.status = 0; } else note = 'That date filled up. Save another date, then restore.'; }); render(); }
    else if (b.id === 'jprint') M.printJob(M.load().jobs.find((j) => j.id === sel));
    else if (d.cap) { const st = M.load(), used = M.free(st, d.cap).used.length, v = Math.max(0, Math.min(M.FLEET.length, M.cap(st, d.cap) + +d.d)), er = $('#capErr'); if (v < used) { er.textContent = short(d.cap) + ' already has ' + used + (used > 1 ? ' trucks' : ' truck') + ' booked.'; er.hidden = false; return; } er.hidden = true; st.caps[d.cap] = v; M.save(st); render(); refocus('[data-cap="' + d.cap + '"][data-d="' + d.d + '"]'); }
    else if (b.id === 'wprev' || b.id === 'wnext') { week = M.plus(week, b.id === 'wnext' ? 7 : -7); if (week < M.today()) week = M.today(); $('#capErr').hidden = true; board(M.load()); }
    else if (b.id === 'csv') csv();
    else if (b.id === 'rreset') { const st = M.load(); st.rates = { ...M.RATES }; M.save(st); render(); }
    else if (b.id === 'reset') { if (!armed) { armed = true; b.textContent = 'Click again to reset'; return; } disarm(); M.save(M.seed()); sel = null; find = ''; filt = 'all'; week = M.today(); $('#find').value = ''; $('#filt').value = 'all'; render(); }
  });
  root.addEventListener('input', (e) => { if (e.target.id === 'find') { find = e.target.value; list(M.load()); } });
  root.addEventListener('change', (e) => {
    const t = e.target, d = t.dataset;
    if (t.name === 'otab') { tab = t.value; render(); } else if (t.id === 'filt') { filt = t.value; list(M.load()); }
    else if (d.check) edit((j) => { const i = +d.check; j.checks = t.checked ? [...new Set([...j.checks, i])] : j.checks.filter((x) => x !== i); });
    else if (d.rate) { const k = d.rate, st = M.load(); let v = parseFloat(t.value.replace(/[$,%\s]/g, '')); if (!isFinite(v) || v < 0) v = st.rates[k]; v = k === 'cap' ? Math.min(M.FLEET.length, Math.round(v)) : k === 'movers' ? Math.min(60, Math.round(v)) : k === 'minHours' ? Math.min(12, Math.round(v * 4) / 4) : Math.min(5000, Math.round(v * 100) / 100); st.rates[k] = v; t.value = v; M.save(st); ex(st); }
  });
  root.addEventListener('submit', (e) => {
    e.preventDefault(); const st = M.load(), j = st.jobs.find((x) => x.id === sel), dt = $('#rd').value, ts = [...root.querySelectorAll('.rt')].map((s) => s.value), say = (m) => { const x = $('#rmsg'); x.textContent = m; x.classList.add('bad'); };
    if (!dt || dt < M.today()) return say('Pick today or a later date.'); if (new Set(ts).size < ts.length) return say('Pick a different truck for each slot.');
    const f = M.free(st, dt, j.id), hit = ts.find((t) => f.used.includes(t)); if (!f.cap) return say(short(dt) + ' is closed.'); if (hit) return say('Truck ' + hit.slice(1) + ' is already booked on ' + short(dt) + ' for ' + M.on(st, dt, j.id).find((x) => x.trucks.includes(hit)).name + '.'); if (f.open < ts.length) return say(short(dt) + ' is at its truck limit.'); if (f.movers < j.est.crew) return say('Only ' + f.movers + ' movers are free on ' + short(dt) + '. This move needs ' + j.est.crew + '.');
    const room = ts.reduce((a, t) => a + M.TRUCKS[M.FLEET.find((x) => x.id === t).ft].cf, 0); j.date = j.q.date = dt; j.trucks = ts; note = ts.length && room * M.LIMIT < j.est.cf ? 'Saved. This load is tight for that truck, so plan a second trip.' : 'Saved.'; const keep = note; M.save(st); note = keep; if (dt < week || dt > M.plus(week, 6)) week = dt; render(); refocus('#resched button');
  });
  function csv() {
    const c = (v) => { let s = String(v == null ? '' : v); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }, st = M.load();
    const rows = [['Reference', 'Status', 'Name', 'Phone', 'Email', 'Move type', 'From', 'To', 'Date', 'Arrival', 'Cubic feet', 'Recommended truck', 'Assigned truck', 'Movers', 'Hours', 'Specialty items', 'Sample low', 'Sample high', 'Notes'], ...shown(st).map((j) => [j.id, label(j.status), j.name, j.phone, j.email, M.TYPES[j.q.type], scope(j) === 'unload' ? '' : j.q.from.city, scope(j) === 'load' ? '' : j.q.to.city, j.date, j.q.window, j.est.cf, trucksOf(j.est), j.trucks.map((t) => 'Truck ' + t.slice(1)).join(' + '), j.est.crew, j.est.hours, special(j).join('; '), j.est.lo, j.est.hi, j.notes])];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.map((r) => r.map(c).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = 'coastline-moves-' + M.today() + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  window.addEventListener('cm-view', () => { if (root.hidden) return; const f = M.load().jobs[0]; if (f && f.id !== top) { if (top || !f.sample) { sel = f.id; if (f.date > M.plus(week, 6)) week = f.date; } top = f.id; } render(); });
})();
