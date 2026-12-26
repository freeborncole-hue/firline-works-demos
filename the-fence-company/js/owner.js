/* Owner view: leads, schedule, rates */
(function () {
  'use strict';
  const T = window.TFC, e = T.esc, O = document.getElementById('ownerView'), $ = (s) => O.querySelector(s);
  let tab = 'leads', q = '', stage = -1, sel = null, week = null, msg = '', openMobile = false;
  const leads = () => T.getLeads(), get = (r) => leads().find((l) => l.ref === r);
  const save = (ref, fn) => { const l = leads(), x = l.find((y) => y.ref === ref); fn(x); T.setLeads(l); T.app.count(); return x; };
  const monday = (iso) => { const d = T.day(iso).getDay(); return T.addDays(iso, d === 0 ? 1 : d === 6 ? 2 : 1 - d); };
  const calcOf = (l) => T.calc(l.config, T.getRates());
  const ago = (iso) => { const d = Math.round((T.day(T.today()) - T.day(T.iso(new Date(iso)))) / 864e5); return d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : d + ' days ago'; };
  const chip = (s) => '<span class="st s' + s + '">' + T.STAGES[s] + '</span>';

  const filtered = () => leads().filter((l) => (stage < 0 || l.stage === stage) && (!q || [l.ref, l.customer.name, l.customer.place, l.customer.email, l.customer.phone, l.customer.notes, T.STYLES[l.config.style].name, l.config.height + ' ft', T.STAGES[l.stage]].join(' ').toLowerCase().includes(q.toLowerCase())));

  function frame() {
    O.innerHTML = '<div class="o-top"><h1>Fence leads</h1><div class="tabs" role="tablist">' + [['leads', 'Leads'], ['schedule', 'Schedule'], ['rates', 'Rate sheet']].map((t) => '<button type="button" role="tab" data-tab="' + t[0] + '" aria-selected="' + (t[0] === tab) + '">' + t[1] + '</button>').join('') + '</div><div class="o-act"><button type="button" class="btn line" id="csv">Export CSV</button><button type="button" class="btn line" id="reset">Reset demo data</button></div></div><div id="body"></div>';
    $('h1').textContent = { leads: 'Fence leads', schedule: 'Schedule', rates: 'Rate sheet' }[tab];
    ({ leads: vLeads, schedule: vSchedule, rates: vRates })[tab]();
  }

  /* ---------- leads ---------- */
  function vLeads() {
    $('#body').innerHTML = '<div class="o-tools"><input type="search" id="q" placeholder="Search name, city, style or ref" aria-label="Search leads" value="' + e(q) + '"><div class="filters" id="filters"></div></div><div class="split' + (openMobile ? ' open' : '') + '"><div id="list"></div><aside id="detail" aria-label="Lead detail"></aside></div>';
    list(); detail();
  }
  function list() {
    const L = leads(), f = filtered();
    $('#filters').innerHTML = [['All', -1]].concat(T.STAGES.map((s, i) => [s, i])).map((s) => '<button type="button" data-stage="' + s[1] + '" aria-pressed="' + (s[1] === stage) + '">' + s[0] + ' <b>' + (s[1] < 0 ? L.length : L.filter((l) => l.stage === s[1]).length) + '</b></button>').join('');
    if (!sel || !f.some((l) => l.ref === sel)) sel = f.length ? f[0].ref : null;
    $('#list').innerHTML = f.length ? '<table class="leads"><thead><tr><th>Customer</th><th>Fence</th><th class="r">Length</th><th>Gates</th><th>Tear-out</th><th class="r">Sample range</th><th>Stage</th></tr></thead><tbody>' + f.map((l) => {
      const c = calcOf(l);
      return '<tr data-ref="' + l.ref + '" class="' + (l.ref === sel ? 'on' : '') + '"><td class="c-n"><button type="button"><b>' + e(l.customer.name) + '</b></button><small>' + e(l.customer.place) + ', ' + ago(l.created).toLowerCase() + '</small></td><td class="c-f">' + l.config.height + ' ft ' + T.STYLES[l.config.style].short + '</td><td class="r c-l"><b>' + c.total + '</b> ft</td><td class="c-g">' + T.gateText(l.config) + '</td><td class="c-t">' + (l.config.tearout ? '<span class="tear">Yes</span>' : 'No') + '</td><td class="r c-r">' + T.range(l.est) + '</td><td class="c-s">' + chip(l.stage) + '</td></tr>';
    }).join('') + '</tbody></table>' : '<p class="empty">No leads match. <button type="button" class="lk" id="clear">Clear filters</button></p>';
  }
  function detail() {
    const D = $('#detail'), l = sel && get(sel); if (!l) { D.innerHTML = ''; return; }
    const c = calcOf(l), cu = l.customer, now = T.snapshot(l.config, T.getRates()), m = l.measure || {}, ins = l.install || {};
    const changed = now.low !== l.est.low || now.high !== l.est.high;
    const row = (a, b) => '<tr><th scope="row">' + a + '</th><td>' + b + '</td></tr>';
    D.innerHTML = '<button type="button" class="lk back" id="back">Back to leads</button><div class="d-h"><div><h2>' + e(cu.name) + '</h2><p>' + l.ref + ', ' + e(cu.kind.toLowerCase()) + ', ' + e(cu.place) + (l.sample ? ', sample lead' : '') + '</p></div><b class="d-p">' + T.range(l.est) + '</b></div>' +
      '<ol class="flow" aria-label="Stage">' + T.STAGES.map((s, i) => '<li><button type="button" data-set="' + i + '" class="' + (i < l.stage ? 'past' : '') + '"' + (i === l.stage ? ' aria-current="step"' : '') + '>' + s + '</button></li>').join('') + '</ol>' +
      (msg ? '<p class="err" role="alert">' + e(msg) + '</p>' : '') +
      '<div class="d-yard">' + T.yard(l.config, c, { w: 420, h: 236, theta: 22 }).svg + '</div>' +
      '<table class="kv">' + row('Contact', '<a href="tel:' + e(cu.phone.replace(/[^\d+]/g, '')) + '">' + e(cu.phone) + '</a><br><a href="mailto:' + e(cu.email) + '">' + e(cu.email) + '</a><br>Prefers ' + e(cu.method.toLowerCase()) + ', ' + e(cu.lang)) +
      row('Fence', l.config.height + ' ft ' + T.STYLES[l.config.style].name + ', <b>' + c.total + ' ft</b>') + row('Gates', T.gateText(l.config)) +
      row('Site', [l.config.slope ? 'Sloped' : 'Flat', l.config.tearout ? '<b>tear-out and haul-away</b>' : 'no tear-out', l.config.concrete ? 'concrete footings' : 'gravel set', l.config.stain && T.STYLES[l.config.style].wood ? 'stain, ' + T.STAINS[l.config.stainTone].toLowerCase() : ''].filter(Boolean).join(', ')) +
      (cu.hero || cu.sign ? row('Discounts to discuss', [cu.hero ? 'Hero Discount' : '', cu.sign ? 'Yard Sign Discount' : ''].filter(Boolean).join(', ')) : '') + (cu.notes ? row('Notes', e(cu.notes)) : '') + '</table>' +
      '<section><h3>Site measure</h3><p class="note">' + (m.date ? (m.confirmed ? 'Booked for ' : 'Customer prefers ') + T.fmt(m.date) + ', ' + m.window : 'No day chosen yet') + '</p><div class="f2"><label>Day<input type="date" id="mDate" value="' + (m.date || '') + '"></label><label>Time<select id="mWin">' + T.WINDOWS.map((w) => '<option' + (w === m.window ? ' selected' : '') + '>' + w + '</option>').join('') + '</select></label><button type="button" class="btn solid" id="book">' + (m.confirmed ? 'Move measure' : 'Book measure') + '</button></div></section>' +
      '<section><h3>Material takeoff</h3><table class="take">' + c.mats.map((x) => row(x.label, '<b>' + x.qty.toLocaleString('en-US') + '</b> ' + x.unit)).join('') + '</table></section>' +
      '<section><h3>Sample estimate</h3><table class="take">' + l.est.lines.map((x) => row(e(x.label), T.money(x.amt))).join('') + '</table>' + (changed ? '<p class="note">At today’s rate sheet this is ' + T.range(now) + '. <button type="button" class="lk" id="reprice">Use current rates</button></p>' : '') +
      '<label class="bid">Final bid after measure<span>$<input id="bid" inputmode="numeric" value="' + (l.bid == null ? '' : l.bid.toLocaleString('en-US')) + '"></span></label></section>' +
      '<section><h3>Install crew</h3>' + (l.stage < 3 ? '<p class="note">Opens once the bid is approved. About ' + l.est.days + ' crew ' + (l.est.days === 1 ? 'day' : 'days') + '.</p>' : '<p class="note">' + (ins.start ? ins.crew + ', ' + T.fmt(ins.start) + (ins.days > 1 ? ' to ' + T.fmt(T.span(ins.start, ins.days).pop()) : '') : 'Not scheduled') + '</p><div class="f2 f3"><label>Start<input type="date" id="iDate" value="' + (ins.start || '') + '"></label><label>Crew<select id="iCrew">' + T.CREWS.map((x) => '<option' + (x === ins.crew ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></label><label>Days<input id="iDays" type="number" min="1" max="20" value="' + (ins.days || l.est.days) + '"></label><button type="button" class="btn solid" id="crew">Schedule crew</button></div>') + '</section>' +
      '<section><label>Private note<textarea id="memo" rows="2">' + e(l.memo) + '</textarea></label></section><button type="button" class="btn line" id="pr">Print estimate summary</button>';
  }
  const redo = () => { const y = $('#detail') ? $('#detail').scrollTop : 0; list(); detail(); $('#detail').scrollTop = y; };

  function setStage(ref, n) {
    const l = get(ref); msg = '';
    if (n === 1 || (n > 1 && !(l.measure && l.measure.confirmed))) {
      if (!l.measure || !l.measure.date) { msg = 'Pick a site measure day first.'; return redo(); }
      const t = !l.measure.confirmed && T.measureTaken(leads(), l.measure.date, l.measure.window, ref);
      if (t) { msg = t.customer.name + ' already has ' + T.fmt(l.measure.date) + ', ' + l.measure.window + '. Pick another time below.'; return redo(); }
    }
    save(ref, (x) => { x.stage = n; x.fresh = false; if (x.measure) x.measure.confirmed = n > 0; if (n < 3) x.install = null; }); redo();
  }

  /* ---------- schedule ---------- */
  function vSchedule() {
    if (!week) week = monday(T.today());
    const L = leads(), days = [0, 1, 2, 3, 4].map((i) => T.addDays(week, i));
    const head = (d) => '<th scope="col" class="' + (d === T.today() ? 'now' : '') + '">' + T.fmt(d) + (T.closed(d) ? '<small>Closed</small>' : '') + '</th>';
    const pend = L.filter((l) => l.measure && !l.measure.confirmed && l.stage === 0);
    $('#body').innerHTML = '<div class="o-tools wk"><button type="button" class="btn line" data-wk="-7">Previous week</button><b>Week of ' + T.fmt(week, { month: 'long', day: 'numeric', year: 'numeric' }) + '</b><button type="button" class="btn line" data-wk="7">Next week</button><button type="button" class="lk" data-wk="0">This week</button></div>' +
      '<div class="cal-wrap" tabindex="0" role="group" aria-label="Week calendar"><table class="cal"><thead><tr><td></td>' + days.map(head).join('') + '</tr></thead><tbody>' +
      T.WINDOWS.map((w) => '<tr><th scope="row">Measure<small>' + w + '</small></th>' + days.map((d) => { const l = L.find((x) => x.measure && x.measure.confirmed && x.measure.date === d && x.measure.window === w); const p = pend.filter((x) => x.measure.date === d && x.measure.window === w); return '<td class="' + (T.closed(d) ? 'shut' : '') + '">' + (l ? ev(l, 'm', e(l.customer.place) + ', ' + calcOf(l).total + ' ft') : '') + p.map((x) => ev(x, 'p', 'Requested, not booked')).join('') + '</td>'; }).join('') + '</tr>').join('') +
      T.CREWS.map((c) => '<tr class="cr"><th scope="row">' + c + '<small>Installs</small></th>' + days.map((d) => { const l = L.find((x) => x.install && x.install.crew === c && T.span(x.install.start, x.install.days).includes(d)); return '<td class="' + (T.closed(d) ? 'shut' : '') + '">' + (l ? ev(l, 'i', 'Day ' + (T.span(l.install.start, l.install.days).indexOf(d) + 1) + ' of ' + l.install.days + ', ' + calcOf(l).total + ' ft') : '') + '</td>'; }).join('') + '</tr>').join('') + '</tbody></table></div>' +
      '<div class="under"><section><h2>Waiting for a measure</h2>' + (pend.length ? '<ul>' + pend.map((l) => '<li><button type="button" class="lk" data-open="' + l.ref + '">' + e(l.customer.name) + '</button> prefers ' + T.fmt(l.measure.date) + ', ' + l.measure.window + '</li>').join('') + '</ul>' : '<p class="note">Every request has a booked measure.</p>') + '</section><section><h2>Approved, no crew yet</h2>' + (() => { const a = L.filter((l) => l.stage === 3 && !l.install); return a.length ? '<ul>' + a.map((l) => '<li><button type="button" class="lk" data-open="' + l.ref + '">' + e(l.customer.name) + '</button> needs about ' + l.est.days + ' crew days</li>').join('') + '</ul>' : '<p class="note">Every approved job has a crew.</p>'; })() + '</section></div>';
  }
  const ev = (l, k, sub) => '<button type="button" class="ev ' + k + '" data-open="' + l.ref + '"><b>' + e(l.customer.name) + '</b><small>' + sub + '</small></button>';

  /* ---------- rates ---------- */
  function vRates() {
    const r = T.getRates(), inp = (path, v, label) => '<input inputmode="decimal" data-rate="' + path + '" value="' + v + '" aria-label="' + label + '">';
    const f = (path, label, pre, post) => '<label class="rt"><span>' + label + '</span><span class="u">' + (pre || '') + inp(path, path.split('.').reduce((a, k) => a[k], r), label) + (post || '') + '</span></label>';
    $('#body').innerHTML = '<div class="rates"><section><h2>Fence, dollars per foot</h2><table class="matrix"><thead><tr><td></td>' + T.HEIGHTS.map((h) => '<th scope="col">' + h + ' ft</th>').join('') + '</tr></thead><tbody>' + T.STYLE_IDS.map((s) => '<tr><th scope="row">' + T.STYLES[s].name + '</th>' + T.HEIGHTS.map((h) => '<td>' + (r.fence[s][h] == null ? '<span class="na">n/a</span>' : inp('fence.' + s + '.' + h, r.fence[s][h], T.STYLES[s].name + ' at ' + h + ' ft')) + '</td>').join('') + '</tr>').join('') + '</tbody></table>' +
      '</section><section class="rs"><h2>Gates and site work</h2>' + f('walk', 'Single walk gate', '$') + f('drive', 'Double drive gate', '$') + f('customFt', 'Custom gate, per foot', '$') + f('tearout', 'Tear-out and haul, per foot', '$') + f('footing', 'Concrete footing, per post', '$') + f('slopePct', 'Sloped grade adds', '', '%') + f('stainSf', 'Stain, per square foot', '$') + f('spreadPct', 'Range above and below', '', '%') + f('ftPerDay', 'Crew pace', '', 'ft a day') +
      '<p class="err" id="rErr" role="alert" hidden></p></section><aside class="rp"><h2>On the customer page now</h2><p id="rCfg"></p><p class="price" id="rPrice"></p><p class="note">These are sample rates. Edits apply to the customer page right away. Leads already in keep their price until you choose current rates.</p><button type="button" class="btn line" id="defRates">Restore sample rates</button></aside></div>';
    rPrev();
  }
  function rPrev() { const c = T.customer.config(), k = T.calc(c, T.getRates()); $('#rCfg').textContent = k.total + ' ft of ' + c.height + ' ft ' + T.STYLES[c.style].name + ', gates: ' + T.gateText(c).toLowerCase(); $('#rPrice').textContent = T.range(k); }

  /* ---------- csv ---------- */
  T.csv = (rows) => {
    const s = (v) => { v = String(v == null ? '' : v); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    const head = ['Ref', 'Created', 'Stage', 'Name', 'Email', 'Phone', 'Property', 'Type', 'Language', 'Style', 'Height ft', 'Total ft', 'Runs', 'Gates', 'Sloped', 'Tear-out', 'Concrete', 'Stain', 'Posts', 'Sections', 'Concrete bags', 'Sample low', 'Sample high', 'Final bid', 'Measure day', 'Measure time', 'Measure booked', 'Install start', 'Crew', 'Notes'];
    const y = (b) => (b ? 'Yes' : 'No');
    return [head].concat(rows.map((l) => { const c = calcOf(l), g = l.config, u = l.customer, m = l.measure || {}, i = l.install || {}; return [l.ref, T.iso(new Date(l.created)), T.STAGES[l.stage], u.name, u.email, u.phone, u.place, u.kind, u.lang, T.STYLES[g.style].name, g.height, c.total, g.runs.map((r) => r.name + ' ' + r.ft).join('; '), T.gateText(g), y(g.slope), y(g.tearout), y(g.concrete), y(g.stain && T.STYLES[g.style].wood), c.postCount, c.sections, c.bags, l.est.low, l.est.high, l.bid, m.date, m.window, y(m.confirmed), i.start, i.crew, u.notes]; })).map((r) => r.map(s).join(',')).join('\r\n');
  };

  /* ---------- events ---------- */
  O.addEventListener('click', async (evn) => {
    const t = evn.target, b = t.closest('button'), tr = t.closest('tr[data-ref]');
    if (tr) { sel = tr.dataset.ref; msg = ''; openMobile = true; $('.split').classList.add('open'); list(); detail(); $('#detail').scrollTop = 0; if (innerWidth <= 860) scrollTo(0, 0); return; }
    if (!b) return; const d = b.dataset;
    if (d.tab) { tab = d.tab; msg = ''; openMobile = false; frame(); $('[data-tab=' + tab + ']').focus(); }
    if (d.stage) { stage = +d.stage; list(); detail(); }
    if (d.set) setStage(sel, +d.set);
    if (d.open) { sel = d.open; tab = 'leads'; stage = -1; q = ''; openMobile = true; frame(); scrollTo(0, 0); }
    if (d.wk) { week = +d.wk ? T.addDays(week, +d.wk) : monday(T.today()); vSchedule(); }
    if (b.id === 'back') { openMobile = false; $('.split').classList.remove('open'); }
    if (b.id === 'clear') { q = ''; stage = -1; vLeads(); }
    if (b.id === 'csv') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + T.csv(tab === 'leads' ? filtered() : leads())], { type: 'text/csv' })); a.download = 'fence-leads-' + T.today() + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
    if (b.id === 'reset' && await T.app.ask('Reset leads, rates and the customer plan to the original samples? Requests you added will be removed.', 'Reset demo data')) { T.reset(); q = ''; stage = -1; sel = null; week = null; msg = ''; openMobile = false; T.customer.reload(); T.app.count(); frame(); }
    if (b.id === 'book') {
      const date = $('#mDate').value, w = $('#mWin').value; msg = '';
      const cl = date && T.closed(date), tk = date && T.measureTaken(leads(), date, w, sel);
      if (!date) msg = 'Pick a day for the measure.'; else if (date < T.today()) msg = 'That day has passed.'; else if (cl) msg = cl === 'holiday' ? 'Closed for the holiday that day.' : 'Measures run Monday to Friday.'; else if (tk) msg = tk.customer.name + ' already has ' + T.fmt(date) + ', ' + w + '.';
      if (!msg) save(sel, (l) => { l.measure = { date, window: w, confirmed: true }; if (l.stage === 0) l.stage = 1; }); redo(); if (msg) $('#detail .err').scrollIntoView({ block: 'nearest' });
    }
    if (b.id === 'crew') {
      const start = $('#iDate').value, crew = $('#iCrew').value, n = Math.max(1, Math.min(20, parseInt($('#iDays').value, 10) || 1)); msg = '';
      const cl = start && T.closed(start), k = start && T.crewClash(leads(), crew, start, n, sel);
      if (!start) msg = 'Pick a start day for the crew.'; else if (cl) msg = cl === 'holiday' ? 'Closed for the holiday that day.' : 'Crews start Monday to Friday.'; else if (k) msg = crew + ' is on ' + k.customer.name + ' during those days.';
      if (!msg) save(sel, (l) => { l.install = { crew, start, days: n }; }); redo(); if (msg) $('#detail .err').scrollIntoView({ block: 'nearest' });
    }
    if (b.id === 'reprice') { save(sel, (l) => { l.est = T.snapshot(l.config, T.getRates()); }); redo(); }
    if (b.id === 'pr') { const l = get(sel); T.print(l.config, calcOf(l), l.est, l); }
    if (b.id === 'defRates') { T.setRates(JSON.parse(JSON.stringify(T.DEFAULT_RATES))); vRates(); }
  });
  O.addEventListener('input', (evn) => {
    const t = evn.target;
    if (t.id === 'q') { q = t.value.trim(); list(); detail(); }
    if (t.id === 'memo') save(sel, (l) => { l.memo = t.value; });
    if (t.dataset.rate) {
      const v = Number(t.value.replace(/[$,]/g, '')), p = t.dataset.rate.split('.'), key = p[p.length - 1], pct = /Pct$/.test(key);
      const ok = t.value.trim() !== '' && isFinite(v) && v >= (key === 'ftPerDay' ? 1 : 0) && v <= (pct ? 60 : 20000), E = $('#rErr');
      t.setAttribute('aria-invalid', String(!ok)); E.hidden = ok; E.textContent = ok ? '' : pct ? 'Use a percentage from 0 to 60.' : 'Use a number' + (key === 'ftPerDay' ? ' of 1 or more.' : ' of 0 or more.');
      if (ok) { const r = T.getRates(); let o = r; p.slice(0, -1).forEach((k) => (o = o[k])); o[key] = v; T.setRates(r); rPrev(); }
    }
  });
  O.addEventListener('change', (evn) => {
    const t = evn.target;
    if (t.id === 'bid') { const n = parseInt(t.value.replace(/[^\d]/g, ''), 10); save(sel, (l) => { l.bid = isNaN(n) ? null : n; }); t.value = isNaN(n) ? '' : n.toLocaleString('en-US'); }
    if (t.dataset.rate && t.getAttribute('aria-invalid') === 'true') { t.value = t.dataset.rate.split('.').reduce((a, k) => a[k], T.getRates()); t.removeAttribute('aria-invalid'); $('#rErr').hidden = true; }
  });

  T.owner = {
    show() { const f = leads().find((l) => l.fresh); if (f) { save(f.ref, (x) => { x.fresh = false; }); sel = f.ref; tab = 'leads'; stage = -1; q = ''; } openMobile = false; msg = ''; frame(); },
    sync() { if (O.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && document.activeElement.id !== 'q') return; frame(); },
  };
})();
