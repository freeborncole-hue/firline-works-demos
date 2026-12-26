(function () {
  'use strict';
  const C = window.CLR, H = window.CLRHouse, root = document.querySelector('#owner'), $ = (s) => root.querySelector(s), esc = C.esc;
  let tab = 'leads', sel = null, q = '', stat = 'All', svc = '', week = 0, msg = '', open = false, armed = false, built = false;
  const lead = (id) => C.db.leads.find((l) => l.id === id), win = (l) => C.WINDOWS.find((w) => w.id === l.insp.win);
  const slug = (s) => s.toLowerCase().replace(/ /g, '-');
  const ago = (t) => { const h = Math.floor((Date.now() - t) / 36e5); return h < 1 ? 'Just now' : h < 24 ? h + ' hr ago' : h < 48 ? 'Yesterday' : Math.floor(h / 24) + ' days ago'; };
  const roofLine = (p) => C.num(p.footprint) + ' sq ft, ' + (C.isFlat(p) ? 'low slope' : p.pitch + '/12');

  function build() {
    root.innerHTML = '<div class="obar"><h1>Owner view</h1><div class="tabs" role="tablist" aria-label="Owner sections">' + [['leads', 'Leads'], ['calendar', 'Calendar'], ['rates', 'Rates']].map((t) => '<button type="button" role="tab" id="tab-' + t[0] + '" data-tab="' + t[0] + '">' + t[1] + '</button>').join('') + '</div><div class="oacts"><button type="button" class="btn line" id="csv">Export CSV</button><button type="button" class="btn line" id="reset">Reset demo data</button></div></div><div id="pane" role="tabpanel"></div>';
    built = true;
  }
  function show() { if (!built) build(); render(); }
  function filtered() {
    const t = q.trim().toLowerCase();
    return C.db.leads.filter((l) => (stat === 'All' || l.status === stat) && (!svc || l.plan.service === svc) && (!t || [l.id, l.name, l.phone, l.email, l.address, l.city, l.zip, l.notes, C.MATERIALS[l.plan.material].name, C.colorOf(l.plan).name, C.SERVICES[l.plan.service].name].join(' ').toLowerCase().includes(t)));
  }
  function render() {
    root.querySelectorAll('[data-tab]').forEach((b) => { b.setAttribute('aria-selected', b.dataset.tab === tab); });
    $('#pane').setAttribute('aria-labelledby', 'tab-' + tab);
    if (tab === 'leads') leads(); else if (tab === 'calendar') calendar(); else rates();
    document.body.classList.toggle('sheet-open', tab === 'leads' && open);
  }

  function leads() {
    if (!$('#list')) {
      $('#pane').innerHTML = '<div class="filters"><div class="pipe" id="pipe" role="group" aria-label="Filter by status"></div><div class="find"><input type="search" id="q" placeholder="Search name, city, material" aria-label="Search leads"><select id="svc" aria-label="Filter by job"><option value="">All jobs</option>' + Object.entries(C.SERVICES).map(([k, s]) => '<option value="' + k + '">' + s.name + '</option>').join('') + '</select></div></div><div class="split"><div id="list"></div><aside id="detail" aria-label="Lead details" tabindex="-1"></aside></div>';
      $('#q').value = q; $('#svc').value = svc;
    }
    list(); detail();
  }
  function list() {
    const L = filtered();
    $('#pipe').innerHTML = ['All'].concat(C.STATUSES).map((s) => '<button type="button" data-stat="' + s + '" aria-pressed="' + (stat === s) + '">' + s + ' <b>' + (s === 'All' ? C.db.leads.length : C.db.leads.filter((l) => l.status === s).length) + '</b></button>').join('');
    if (!L.some((l) => l.id === sel)) { sel = L.length ? L[0].id : null; if (!L.length) open = false; }
    $('#list').innerHTML = L.length ? '<table class="leads"><thead><tr><th>Lead</th><th>Roof</th><th class="n">Squares</th><th class="n">Sample range</th><th>Status</th></tr></thead><tbody>' + L.map((l) => {
      const p = l.plan, c = C.colorOf(p);
      return '<tr data-id="' + l.id + '" class="' + (l.id === sel ? 'on' : '') + '"><td><button type="button" class="who" data-open="' + l.id + '">' + esc(l.name) + '</button><small>' + esc(l.city) + '</small><small>' + l.id + ', ' + ago(l.created).toLowerCase() + '</small></td><td>' + roofLine(p) + '<small><i class="dot" style="background:' + c.hex + '"></i>' + C.MATERIALS[p.material].name + ', ' + c.name + '</small><small>' + (p.service === 'repair' ? 'Repair, ' : '') + (p.layers === '0' ? 'No tear-off' : p.layers + (p.layers === '1' ? ' layer off' : ' layers off')) + '</small></td><td class="n">' + C.num(l.est.squares) + '</td><td class="n">' + C.range(l.est) + '</td><td>' + statusSelect(l) + '</td></tr>';
    }).join('') + '</tbody></table>' : '<div class="empty"><p>No leads match.</p><button type="button" class="btn line" id="clear">Clear filters</button></div>';
  }
  const statusSelect = (l) => '<select class="st ' + slug(l.status) + '" data-status="' + l.id + '" aria-label="Status for ' + esc(l.name) + '">' + C.STATUSES.map((s) => '<option' + (s === l.status ? ' selected' : '') + '>' + s + '</option>').join('') + '</select>';

  function detail() {
    const l = lead(sel), d = $('#detail'); if (!l) { d.innerHTML = ''; d.hidden = true; return; }
    d.hidden = false; const p = l.plan, days = [], min = C.addDays(C.today(), 1);
    for (let i = 0, s = min; i < 45; i++, s = C.addDays(s, 1)) if (C.WINDOWS.some((w) => C.slotOpen(s, w.id, l.id)) || (l.insp && l.insp.date === s)) days.push(s);
    if (l.insp && !days.includes(l.insp.date)) days.unshift(l.insp.date);
    const cd = l.crew && C.crewDays(l.crew.start, l.crew.days), n = Math.ceil(l.est.days), step = C.STATUSES.indexOf(l.status);
    d.innerHTML = '<button type="button" class="back" id="back">← All leads</button><div class="dh"><div><h2>' + esc(l.name) + '</h2><p>' + l.id + ', ' + ago(l.created).toLowerCase() + '</p></div><button type="button" class="btn line sm" id="dprint">Print brief</button></div>' +
      '<ol class="steps" aria-label="Progress">' + C.STATUSES.map((s, i) => '<li class="' + (i < step ? 'past' : i === step ? 'now' : '') + '"' + (i === step ? ' aria-current="step"' : '') + '><span>' + s + '</span></li>').join('') + '</ol>' +
      (msg ? '<p class="err" role="alert" id="dmsg">' + esc(msg) + '</p>' : '') + (step < 5 ? '<button type="button" class="btn wide" id="next">Move to ' + C.STATUSES[step + 1] + '</button>' : '') +
      '<div class="dscene">' + H.scene(p, { w: 440, h: 230, fs: 12, pad: [40, 26, 18, 26] }) + '</div>' +
      '<p class="drange">' + C.range(l.est) + '<small>Sample range when requested</small></p>' +
      '<dl class="spec">' + window.CLRBrief.specs(p, l.est).map((s) => '<div><dt>' + s[0] + '</dt><dd>' + s[1] + '</dd></div>').join('') + '</dl>' +
      '<details><summary>Line items</summary><table>' + l.est.lines.map((x) => '<tr><th>' + x.label + '</th><td>' + C.money(x.v) + '</td></tr>').join('') + '</table></details>' +
      '<h3>Contact</h3><p><a href="tel:' + esc(l.phone.replace(/[^\d+]/g, '')) + '">' + esc(l.phone) + '</a><br><a href="mailto:' + esc(l.email) + '">' + esc(l.email) + '</a><br>' + esc(l.address) + ', ' + esc(l.city) + ' ' + esc(l.zip) + '</p>' + (l.insurance ? '<p><b>Possible insurance claim</b></p>' : '') + (l.notes ? '<p class="note">' + esc(l.notes) + '</p>' : '') +
      (l.photos.length ? '<div class="ph">' + l.photos.map((s, i) => '<img src="' + esc(s) + '" alt="Roof photo ' + (i + 1) + ' from ' + esc(l.name) + '">').join('') + '</div>' : '') +
      '<h3>Inspection</h3><div class="pair"><select id="iDate" aria-label="Inspection day"><option value="">Pick a day</option>' + days.map((s) => '<option value="' + s + '"' + (l.insp && l.insp.date === s ? ' selected' : '') + '>' + C.fmtDate(s) + '</option>').join('') + '</select><select id="iWin" aria-label="Inspection time"></select><button type="button" class="btn line" id="iSave">' + (step === 0 ? 'Confirm' : 'Save') + '</button></div>' +
      '<h3>Crew install</h3><div class="pair"><input type="date" id="cStart" aria-label="Crew start date" min="' + min + '" value="' + (l.crew ? l.crew.start : C.nextCrewStart(n, l.id)) + '"><label class="cd"><input type="number" id="cDays" min="1" max="30" value="' + (l.crew ? l.crew.days : n) + '" aria-label="Crew days"> days</label><button type="button" class="btn line" id="cSave">' + (l.crew ? 'Move' : 'Schedule') + '</button></div><p class="hint">' + (cd ? 'On the calendar ' + C.fmtDate(cd[0]) + (cd.length > 1 ? ' through ' + C.fmtDate(cd[cd.length - 1]) : '') + '. <button type="button" class="link" id="cClear">Take off calendar</button>' : 'First opening for ' + n + (n === 1 ? ' day' : ' days') + ' is filled in.') + '</p>' +
      '<h3><label for="bid">Final bid</label></h3><div class="pair"><span class="bidw">$<input type="number" id="bid" min="0" step="50" inputmode="numeric" placeholder="After inspection" value="' + (l.bid || '') + '"></span></div>' +
      (l.status === 'Completed' && p.service !== 'repair' && l.completed ? '<p class="warr"><b>5-year workmanship warranty</b><br>Runs through ' + C.fmtDate(warranty(l.completed), { month: 'long', day: 'numeric', year: 'numeric' }) + '</p>' : '');
    wins(l);
  }
  const warranty = (s) => { const d = C.date(s); d.setFullYear(d.getFullYear() + 5); return C.iso(d); };
  function wins(l) { const d = $('#iDate').value; $('#iWin').innerHTML = C.WINDOWS.map((w) => { const mine = l.insp && l.insp.date === d && l.insp.win === w.id, ok = d && (mine || C.slotOpen(d, w.id, l.id)); return '<option value="' + w.id + '"' + (ok ? '' : ' disabled') + (mine ? ' selected' : '') + '>' + w.t + (ok || !d ? '' : ' (taken)') + '</option>'; }).join(''); const f = $('#iWin').querySelector('option[selected]') || $('#iWin').querySelector('option:not(:disabled)'); if (f) f.selected = true; }
  const say = (m) => { msg = m; render(); };

  function setStatus(id, s) {
    const l = lead(id); sel = id;
    if (s === 'Inspection Booked' && !l.insp) return say('Pick an inspection day and time first.');
    if (s === 'Bid Sent' && !l.bid) return say('Enter the final bid first.');
    if (s === 'Scheduled' && !l.crew) return say('Schedule the crew first, so the days are held.');
    msg = ''; C.commit(() => { l.status = s; if (s === 'Completed') l.completed = C.today(); else delete l.completed; });
  }
  function saveInsp() {
    const l = lead(sel), date = $('#iDate').value, w = $('#iWin').value;
    if (!date || !w) return say('Pick an inspection day and time first.');
    if (!(l.insp && l.insp.date === date && l.insp.win === w) && !C.slotOpen(date, w, l.id)) return say('That inspection time is already taken.');
    msg = ''; C.commit(() => { l.insp = { date, win: w }; if (l.status === 'New Lead') l.status = 'Inspection Booked'; });
  }
  function saveCrew() {
    const l = lead(sel), start = $('#cStart').value, n = Math.round(+$('#cDays').value);
    if (!start || !(n >= 1 && n <= 30)) return say('Pick a start date and 1 to 30 crew days.');
    if (start <= C.today()) return say('Pick a start date after today.');
    if (!C.isCrewDay(start)) return say('The crew works weekdays, holidays off. Pick another start.');
    const c = C.crewClash(start, n, l.id);
    if (c) return say('The crew is on ' + c.name + "'s roof then. Next opening for " + n + (n === 1 ? ' day' : ' days') + ' is ' + C.fmtDate(C.nextCrewStart(n, l.id)) + '.');
    msg = ''; C.commit(() => { l.crew = { start, days: n }; if (C.STATUSES.indexOf(l.status) < 4) l.status = 'Scheduled'; });
  }

  function calendar() {
    let mon = C.today(); while (C.date(mon).getDay() !== 1) mon = C.addDays(mon, C.date(mon).getDay() === 0 ? 1 : -1);
    const start = C.addDays(mon, week * 7); let h = '';
    for (let w = 0; w < 4; w++) for (let d = 0; d < 6; d++) {
      const s = C.addDays(start, w * 7 + d), cl = C.isClosed(s), past = s < C.today(), crew = C.crewOn(s);
      h += '<div class="day' + (cl ? ' closed' : '') + (past ? ' past' : '') + (s === C.today() ? ' today' : '') + '"><h3>' + C.fmtDate(s) + '</h3>' + (cl ? '<p>Closed</p>' : C.WINDOWS.map((x) => { const l = C.slotLead(s, x.id), b = C.slotBlocked(s, x.id); return !l && s <= C.today() ? '' : l ? '<button type="button" class="slot booked" data-go="' + l.id + '"><b>' + x.s + '</b> ' + esc(l.name) + '</button>' : '<button type="button" class="slot' + (b ? ' blocked' : '') + '" data-block="' + s + x.id + '" aria-pressed="' + b + '"><b>' + x.s + '</b> ' + (b ? 'Blocked' : 'Open') + '</button>'; }).join('')) + (crew ? '<button type="button" class="slot crew" data-go="' + crew.id + '" data-crew="' + s + '">Crew: ' + esc(crew.name) + '</button>' : '') + '</div>';
    }
    $('#pane').innerHTML = '<div class="calbar"><p>Inspections have three times a day, Monday to Saturday. Select an open time to block it. One crew, weekdays.</p><div><button type="button" class="btn line" id="wkP"' + (week <= 0 ? ' disabled' : '') + '>Earlier</button><button type="button" class="btn line" id="wkN">Later</button></div></div><div class="ocal">' + h + '</div>';
  }

  const LIM = { '$': [0, 100000, 1], '×': [.5, 5, .01], '%': [0, 60, 1], sq: [1, 100, 1] };
  function rates() {
    $('#pane').innerHTML = '<div class="rbar"><div><h2>Sample rates</h2><p>Changes reach the customer view as you type. Leads already in keep the range they were given.</p></div><div class="rprev"><span>Roof now in the planner</span><b id="rprev"></b></div><button type="button" class="btn line" id="rdef">Restore sample rates</button></div><div class="rates">' + C.RATE_GROUPS.map((g) => '<fieldset><legend>' + g[0] + '</legend>' + g[1].map((r) => '<label><span>' + r[1] + '</span><i>' + (r[2] === '$' ? '$' : '') + '<input type="number" data-rate="' + r[0] + '" data-u="' + r[2] + '" min="' + LIM[r[2]][0] + '" max="' + LIM[r[2]][1] + '" step="' + LIM[r[2]][2] + '" value="' + C.db.rates[r[0]] + '">' + '<u>' + (r[2] === '$' ? '' : r[2]) + '</u></i></label>').join('') + '</fieldset>').join('') + '</div>'; preview();
  }
  function preview() { let p = C.DEFAULT_PLAN; try { p = Object.assign({}, p, JSON.parse(localStorage.getItem('clr-roofing-plan-v1'))); } catch (e) { /* default */ } $('#rprev').textContent = C.range(C.estimate(p, C.db.rates)); }

  let typing = false;
  root.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'q') { q = t.value; list(); detail(); }
    if (t.dataset.rate) { const v = parseFloat(t.value), L = LIM[t.dataset.u], ok = v >= L[0] && v <= L[1]; t.setAttribute('aria-invalid', !ok); if (ok) { typing = true; C.commit((d) => { d.rates[t.dataset.rate] = v; }); typing = false; preview(); } }
  });
  root.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.status) setStatus(t.dataset.status, t.value);
    if (t.id === 'svc') { svc = t.value; leads(); }
    if (t.id === 'iDate') wins(lead(sel));
    if (t.id === 'bid') { const v = Math.round(+t.value); msg = ''; C.commit(() => { lead(sel).bid = v > 0 ? v : null; }); }
    if (t.dataset.rate && t.getAttribute('aria-invalid') === 'true') { t.value = C.db.rates[t.dataset.rate]; t.setAttribute('aria-invalid', false); }
  });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'), row = e.target.closest('tr[data-id]');
    if (row && !e.target.closest('select')) { pickLead(row.dataset.id); return; }
    if (!b) return;
    if (b.id !== 'reset' && armed) disarm();
    if (b.dataset.tab) { tab = b.dataset.tab; msg = ''; open = false; $('#pane').innerHTML = ''; render(); }
    else if (b.dataset.stat) { stat = b.dataset.stat; msg = ''; leads(); $('[data-stat="' + stat + '"]').focus(); }
    else if (b.dataset.go) { tab = 'leads'; q = svc = ''; stat = 'All'; $('#pane').innerHTML = ''; pickLead(b.dataset.go); }
    else if (b.dataset.block) { const k = b.dataset.block; C.commit((d) => { if (d.blocked[k]) delete d.blocked[k]; else d.blocked[k] = 1; }); $('[data-block="' + k + '"]').focus(); }
    else if (b.id === 'clear') { q = svc = ''; stat = 'All'; $('#pane').innerHTML = ''; leads(); }
    else if (b.id === 'back') { open = false; render(); }
    else if (b.id === 'next') setStatus(sel, C.STATUSES[C.STATUSES.indexOf(lead(sel).status) + 1]);
    else if (b.id === 'iSave') saveInsp(); else if (b.id === 'cSave') saveCrew();
    else if (b.id === 'cClear') { msg = ''; C.commit(() => { const l = lead(sel); l.crew = null; if (l.status === 'Scheduled') l.status = 'Approved'; }); }
    else if (b.id === 'dprint') window.CLRBrief.print(lead(sel));
    else if (b.id === 'wkP') { week = Math.max(0, week - 4); calendar(); } else if (b.id === 'wkN') { week += 4; calendar(); }
    else if (b.id === 'rdef') { C.commit((d) => { d.rates = Object.assign({}, C.DEFAULT_RATES); }); }
    else if (b.id === 'csv') { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([C.csv(tab === 'leads' ? filtered() : C.db.leads)], { type: 'text/csv' })); a.href = u; a.download = 'clr-roofing-leads-' + C.today() + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); }
    else if (b.id === 'reset') { if (!armed) { armed = setTimeout(disarm, 5000); b.textContent = 'Reset everything?'; b.classList.add('warn'); } else { disarm(); q = svc = msg = ''; stat = 'All'; sel = null; open = false; week = 0; $('#pane').innerHTML = ''; C.reset(); } }
  });
  function disarm() { clearTimeout(armed); armed = false; const b = $('#reset'); b.textContent = 'Reset demo data'; b.classList.remove('warn'); }
  function pickLead(id) { sel = id; msg = ''; open = true; render(); $('#detail').scrollTop = 0; if (matchMedia('(max-width: 900px)').matches) $('#detail').focus(); }
  /* A request sent from the customer view should be the first thing the owner sees. */
  let top = C.db.leads[0] && C.db.leads[0].id;
  C.onChange(() => { const t = C.db.leads[0] && C.db.leads[0].id; if (t !== top) { top = t; sel = t; } });
  C.onChange(() => { if (built && !root.hidden && !typing) render(); });
  window.CLROwner = { show };
})();
