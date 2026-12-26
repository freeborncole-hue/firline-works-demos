/* Owner view: jobs, bay calendar, parts, rates. Also routes between the two views. */
(function () {
  const NM = window.NM, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)], esc = NM.esc, root = $('#ownerview');
  const ui = { tab: 'jobs', status: 'All', q: '', drive: '', sel: '', from: NM.monday(), day: '' };
  const job = (id) => NM.load().jobs.find((j) => j.id === id);
  const ago = (t) => { const h = (Date.now() - new Date(t)) / 36e5; return h < 0.05 ? 'just now' : h < 1 ? Math.round(h * 60) + ' min ago' : h < 24 ? Math.round(h) + ' hr ago' : Math.round(h / 24) + (Math.round(h / 24) === 1 ? ' day ago' : ' days ago'); };
  const boatName = (c) => c.length + ' ft ' + NM.TYPES[c.type].short.toLowerCase();
  const engName = (c) => (/^Other/.test(c.brand) ? '' : c.brand + ' ') + c.hp + ' hp ' + NM.DRIVES[c.drive].name.toLowerCase().replace('i/o', '').replace(' / v-drive', '').replace(' 4-stroke', '').trim();
  const waiting = (j) => j.parts.filter((p) => !p.here).length;
  const shown = () => { const q = ui.q.trim().toLowerCase(); return NM.load().jobs.filter((j) => (ui.status === 'All' || j.status === ui.status) && (!ui.drive || j.cfg.drive === ui.drive) && (!q || [j.id, j.name, j.phone, j.email, j.make, j.cfg.brand, NM.TYPES[j.cfg.type].name, NM.DRIVES[j.cfg.drive].name, j.est.lines.map((l) => l.name).join(' ')].join(' ').toLowerCase().includes(q))); };
  const statusSel = (j) => '<select data-status="' + j.id + '" class="st s' + NM.STATUSES.indexOf(j.status) + '" aria-label="Status for ' + esc(j.name) + '">' + NM.STATUSES.map((s) => '<option' + (s === j.status ? ' selected' : '') + '>' + s + '</option>').join('') + '</select>';

  function shell() {
    root.innerHTML = '<div class="ohead"><h1>Shop board</h1><div class="tabs" role="tablist">' + [['jobs', 'Jobs'], ['bays', 'Bays'], ['parts', 'Parts'], ['rates', 'Rates']].map(([k, n]) => '<button role="tab" data-tab="' + k + '">' + n + '</button>').join('') + '</div><div class="oacts"><button class="btn line" id="csv">Export CSV</button><button class="btn line" id="reset">Reset Demo Data</button></div></div><div id="opane"></div>';
  }
  NM.renderOwner = () => {
    if (!$('#opane')) shell();
    $$('[data-tab]').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === ui.tab));
    ({ jobs, bays, parts, rates })[ui.tab]();
  };

  /* Jobs */
  function jobs() {
    const st = NM.load(), count = (s) => st.jobs.filter((j) => j.status === s).length;
    $('#opane').innerHTML = '<div class="filters"><div class="flow">' + ['All'].concat(NM.STATUSES).map((s) => '<button data-f="' + s + '" aria-pressed="' + (ui.status === s) + '"><b>' + (s === 'All' ? st.jobs.length : count(s)) + '</b>' + s + '</button>').join('') + '</div><div class="find"><input id="q" type="search" placeholder="Name, boat or service" aria-label="Search jobs" value="' + esc(ui.q) + '"><select id="fd" aria-label="Engine type"><option value="">All engines</option>' + Object.entries(NM.DRIVES).map(([k, d]) => '<option value="' + k + '"' + (ui.drive === k ? ' selected' : '') + '>' + d.name + '</option>').join('') + '</select></div></div><div class="jobs"><div id="list"></div><aside id="ticket"></aside></div>';
    list();
  }
  function list() {
    const js = shown(); if (!js.some((j) => j.id === ui.sel)) ui.sel = js.length ? js[0].id : '';
    $('#list').innerHTML = js.length ? js.map((j) => '<article class="job' + (j.id === ui.sel ? ' sel' : '') + '" data-id="' + j.id + '"><button class="pick" data-pick="' + j.id + '" aria-label="Open ' + esc(j.name) + '"><span class="pic">' + NM.boat(Object.assign({}, j.cfg, { services: [] }), { mode: 'icon' }) + '</span><span class="who"><b>' + esc(j.name) + '</b><small>' + j.id + ', ' + ago(j.created) + '</small></span><span class="what">' + esc(boatName(j.cfg)) + '<small>' + esc(engName(j.cfg)) + '</small></span><span class="svcl">' + esc(j.est.lines.map((l) => l.name).join(', ')) + '</span></button><div class="end"><span>' + NM.nice(j.date) + '</span><b>' + NM.range(j.est) + '</b>' + statusSel(j) + '</div></article>').join('') : '<p class="empty">No jobs match. Clear the search or pick another status.</p>';
    ticket();
  }
  function ticket() {
    const j = job(ui.sel), T = $('#ticket'); if (!j) { T.innerHTML = ''; return; }
    const i = NM.STATUSES.indexOf(j.status), w = waiting(j), next = NM.STATUSES[i + 1];
    let act = next ? '<button class="btn go" data-move="' + (j.status === 'In Bay / Diagnostics' && !w ? 'Ready for Pickup' : j.status === 'Waiting on Parts' ? 'In Bay / Diagnostics' : next) + '">' : '';
    if (act) act += 'Move to ' + act.match(/data-move="([^"]+)"/)[1] + '</button>';
    T.innerHTML = '<div class="thead"><div><h2>' + esc(j.name) + '</h2><p>' + j.id + ', ' + esc(j.phone) + '<br>' + esc(j.email) + '</p></div><button class="btn line" data-print="' + j.id + '">Print sheet</button></div>' + NM.boat(j.cfg, { mode: 'mini' }) +
      '<div class="tb">' + act + (j.status === 'Waiting on Parts' ? '<p class="hint">' + (w ? w + (w === 1 ? ' part' : ' parts') + ' still to arrive.' : 'All parts are here.') + '</p>' : '') +
      '<dl><div><dt>Boat</dt><dd>' + esc(boatName(j.cfg)) + (j.make ? '<br>' + esc(j.make) : '') + '</dd></div><div><dt>Engine</dt><dd>' + esc(engName(j.cfg)) + '</dd></div><div><dt>Drop-off</dt><dd><input type="date" id="movedate" aria-label="Drop-off date" value="' + j.date + '" min="' + NM.today() + '"> ' + j.time + '<em id="moveerr"></em></dd></div><div><dt>Bay time</dt><dd>' + j.est.hours + ' hours, ' + j.est.days + (j.est.days > 1 ? ' days' : ' day') + '</dd></div>' + (j.insurance ? '<div><dt>Insurance</dt><dd>Claim</dd></div>' : '') + '</dl>' +
      '<table><tbody>' + j.est.lines.map((l) => '<tr><td>' + esc(l.name) + '<small>' + esc(l.detail) + '</small></td><td>' + NM.money(l.amount) + '</td></tr>').join('') + '</tbody><tfoot><tr><td>Sample range when requested</td><td>' + NM.range(j.est) + '</td></tr></tfoot></table>' +
      (j.msg ? '<h3>Customer notes</h3><p>' + esc(j.msg) + '</p>' : '') + (j.photos && j.photos.length ? '<div class="pics">' + j.photos.map((p, n) => '<img src="' + p + '" alt="Customer photo ' + (n + 1) + '">').join('') + '</div>' : '') +
      '<h3>Parts</h3>' + partList(j) + '<h3><label for="note">Shop notes</label></h3><textarea id="note" rows="3" maxlength="1000">' + esc(j.note) + '</textarea></div>';
  }
  const partList = (j) => '<ul class="plist">' + j.parts.map((p, i) => '<li class="' + (p.here ? 'here' : '') + '"><span>' + esc(p.name) + '</span><label><input type="checkbox" data-part-k="ordered" data-j="' + j.id + '" data-i="' + i + '"' + (p.ordered ? ' checked' : '') + '> Ordered</label><label><input type="checkbox" data-part-k="here" data-j="' + j.id + '" data-i="' + i + '"' + (p.here ? ' checked' : '') + '> Here</label></li>').join('') + '</ul><form class="addpart" data-add="' + j.id + '"><input name="p" maxlength="80" aria-label="Add a part for ' + esc(j.name) + '" placeholder="Add a part"><button class="btn line">Add</button></form>';

  /* Bays */
  function bays() {
    const st = NM.load(), days = NM.weekdays(ui.from);
    if (!days.includes(ui.day)) ui.day = days.find((s) => s > NM.today() && !NM.holiday(s)) || days[0];
    let h = '<div class="cal big"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span>';
    days.forEach((s, i) => {
      const v = NM.day(st, s), on = NM.jobsOn(st, s), hol = NM.holiday(s), closed = st.days[s] && st.days[s].closed;
      h += '<button data-day="' + s + '" class="' + v.state + (s === ui.day ? ' sel' : '') + '"' + (hol ? ' disabled' : '') + '><b>' + NM.dayNo(s, i) + '</b><small>' + (hol || (closed ? 'Closed' : NM.used(st, s) + ' of ' + NM.cap(st, s) + ' bays')) + '</small>' + on.slice(0, 2).map((j) => '<span class="chip">' + esc(j.name.split(' ').pop()) + '</span>').join('') + (on.length > 2 ? '<small>+' + (on.length - 2) + '</small>' : '') + '</button>';
    });
    h += '</div>'; let side = '';
    if (ui.day) {
      const s = ui.day, on = NM.jobsOn(st, s), c = !!(st.days[s] && st.days[s].closed), past = NM.day(st, s).state === 'past', due = st.jobs.filter((j) => j.date === s && ['New Intake', 'Drop-Off Scheduled'].includes(j.status)), n = st.load[s] || 0;
      side = '<h2>' + NM.nice(s, true) + '</h2>' + (past ? '<p class="hint">This day has passed.</p>' : '<label class="check"><input type="checkbox" id="closeday"' + (c ? ' checked' : '') + '> Closed to drop-offs</label><label class="step">Bays this day <span><button data-cap="-1" aria-label="Fewer bays">−</button><output id="daycap">' + NM.cap(st, s) + '</output><button data-cap="1" aria-label="More bays">+</button></span></label>') +
        (c && due.length ? '<p class="warn">' + due.map((j) => esc(j.name)).join(' and ') + (due.length > 1 ? ' are' : ' is') + ' due in this day. Move the drop-off from the job ticket.</p>' : '') +
        '<h3>In the bays</h3><ul class="inbay">' + on.map((j) => '<li><button data-open="' + j.id + '">' + esc(j.name) + '</button><small>' + esc(boatName(j.cfg)) + ', ' + j.status + '</small></li>').join('') + (n && !c ? '<li>' + n + (n > 1 ? ' other sample boats' : ' other sample boat') + '</li>' : '') + (!on.length && (!n || c) ? '<li>Nothing booked.</li>' : '') + '</ul>';
    }
    $('#opane').innerHTML = '<div class="bays"><section><div class="calhead"><div><button class="sq" data-mon="-1"' + (ui.from <= NM.monday() ? ' disabled' : '') + ' aria-label="Earlier weeks">←</button><b>' + NM.short(days[0]) + ' to ' + NM.short(days[24]) + '</b><button class="sq" data-mon="1" aria-label="Later weeks">→</button></div><label class="step">Bays on a normal day <span><button data-dcap="-1" aria-label="Fewer bays by default">−</button><output id="defcap">' + st.cap + '</output><button data-dcap="1" aria-label="More bays by default">+</button></span></label></div>' + h + '</section><aside>' + side + '</aside></div>';
  }

  /* Parts */
  function parts() {
    const st = NM.load(), js = st.jobs.filter((j) => j.status !== 'Picked Up' && j.status !== 'Ready for Pickup').sort((a, b) => a.date.localeCompare(b.date));
    const all = js.flatMap((j) => j.parts), o = all.filter((p) => p.ordered && !p.here).length, need = all.filter((p) => !p.ordered && !p.here).length;
    $('#opane').innerHTML = '<p class="psum"><b>' + need + '</b> to order <b>' + o + '</b> on order <b>' + all.filter((p) => p.here).length + '</b> here</p><div class="pgrid">' + js.map((j) => '<section class="panel"><h2>' + esc(j.name) + '</h2><p>' + esc(boatName(j.cfg)) + ', ' + esc(engName(j.cfg)) + '. In ' + NM.nice(j.date) + '.</p>' + partList(j) + '</section>').join('') + '</div>';
  }

  /* Rates */
  const get = (r, k) => k.split('.').reduce((o, p) => o[p], r), put = (r, k, v) => { const a = k.split('.'), l = a.pop(); a.reduce((o, p) => o[p], r)[l] = v; };
  function rates() {
    const r = NM.load().rates, inp = (k, label, pre, max, step) => '<span class="ri">' + (pre === '$' ? '$' : '') + '<input type="number" inputmode="decimal" min="0" max="' + (max || 9999) + '" step="' + (step || 1) + '" data-rate="' + k + '" aria-label="' + label + '" value="' + get(r, k) + '">' + (pre && pre !== '$' ? pre : '') + '</span>';
    const dr = Object.keys(NM.DRIVES), row = (s, k, name) => '<tr><th>' + name + '</th>' + dr.map((d) => '<td>' + inp(k + '.' + s + '.' + d, name + ', ' + NM.DRIVES[d].name, k === 'parts' ? '$' : 'hr', k === 'parts' ? 9999 : 40, k === 'parts' ? 1 : 0.1) + '</td>').join('') + '</tr>';
    const f = (k, n, pre, max, step) => '<label><span>' + n + '</span>' + inp(k, n, pre, max, step) + '</label>';
    $('#opane').innerHTML = '<p class="hint rh">Made-up starting numbers. Changes reach the booking page as you type. Existing jobs keep the range they were given.</p><div class="rates"><section class="panel"><h2>Shop</h2>' + f('labor', 'Labor rate per hour', '$', 999) + f('low', 'Range low end, below total', '%', 90) + f('high', 'Range high end, above total', '%', 200) + '</section><section class="panel"><h2>Materials</h2>' + f('oil', 'Engine oil per quart', '$') + f('filter', 'Oil filter', '$') + f('plug', 'Spark plug', '$') + f('antifreeze', 'Antifreeze per gallon', '$') + f('battery', 'Marine battery', '$') + '</section><section class="panel"><h2>Packages</h2>' + f('wrapFt', 'Shrink-wrap per foot, installed', '$', 999) + f('elecH', 'Electrical check', 'hr', 40, 0.1) + f('elecP', 'Electrical supplies', '$') + f('axleH', 'Bearings per axle', 'hr', 40, 0.1) + f('axleP', 'Bearing kits per axle', '$') + f('diagH', 'Diagnosis', 'hr', 40, 0.1) + '</section><section class="panel fullrow"><h2>By engine type</h2><div class="scroll"><table><thead><tr><th></th>' + dr.map((d) => '<th>' + NM.DRIVES[d].name + '</th>').join('') + '</tr></thead><tbody>' + row('engine', 'hours', 'Oil and filter hours') + row('lower', 'hours', 'Impeller and drive hours') + row('winter', 'hours', 'Winterizing hours') + row('lower', 'parts', 'Impeller and drive parts') + row('winter', 'parts', 'Winterizing supplies') + '</tbody></table></div></section></div>';
  }

  const setStatus = (id, s) => { job(id).status = s; NM.save(); badge(); };
  function csv() {
    const q = (v) => { v = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    const head = ['ID', 'Created', 'Status', 'Name', 'Phone', 'Email', 'Boat type', 'Length ft', 'Make / model', 'Engine type', 'Brand', 'HP', 'Services', 'Drop-off', 'Time', 'Shop hours', 'Bay days', 'Sample low', 'Sample high', 'Parts outstanding', 'Insurance', 'Customer notes', 'Shop notes'];
    const rows = (ui.tab === 'jobs' ? shown() : NM.load().jobs).map((j) => [j.id, new Date(j.created).toLocaleString('en-US'), j.status, j.name, j.phone, j.email, NM.TYPES[j.cfg.type].name, j.cfg.length, j.make, NM.DRIVES[j.cfg.drive].name, j.cfg.brand, j.cfg.hp, j.est.lines.map((l) => l.name).join('; '), j.date, j.time, j.est.hours, j.est.days, j.est.low, j.est.high, waiting(j), j.insurance ? 'Yes' : 'No', j.msg, j.note]);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + [head].concat(rows).map((r) => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = 'nelson-marine-jobs.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const step = (v, d) => Math.max(0, Math.min(8, v + d));

  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, st = NM.load();
    if (d.tab) { ui.tab = d.tab; NM.renderOwner(); }
    else if (d.f) { ui.status = d.f; jobs(); }
    else if (d.pick) { ui.sel = d.pick; $$('.job').forEach((x) => x.classList.toggle('sel', x.dataset.id === ui.sel)); ticket(); if (window.matchMedia('(max-width: 899px)').matches) $('#ticket').scrollIntoView(); }
    else if (d.move) { setStatus(ui.sel, d.move); const keep = ui.sel; if (ui.status !== 'All') ui.status = 'All'; jobs(); ui.sel = keep; list(); }
    else if (d.print) NM.print(job(d.print));
    else if (b.id === 'csv') csv();
    else if (b.id === 'reset') { NM.reset(); Object.assign(ui, { status: 'All', q: '', drive: '', sel: '', day: '', from: NM.monday() }); NM.resetDraft(); NM.refresh(); b.textContent = 'Demo data reset'; setTimeout(() => { b.textContent = 'Reset Demo Data'; }, 1600); }
    else if (d.mon) { ui.from = NM.plus(ui.from, 35 * +d.mon); ui.day = ''; bays(); }
    else if (d.day) { ui.day = d.day; bays(); }
    else if (d.cap) { const o = (st.days[ui.day] = st.days[ui.day] || {}); o.cap = step(NM.cap(st, ui.day), +d.cap); NM.save(); bays(); $('[data-cap="' + d.cap + '"]').focus(); }
    else if (d.dcap) { st.cap = step(st.cap, +d.dcap); NM.save(); bays(); $('[data-dcap="' + d.dcap + '"]').focus(); }
    else if (d.open) { Object.assign(ui, { tab: 'jobs', status: 'All', q: '', drive: '', sel: d.open }); NM.renderOwner(); }
  });
  root.addEventListener('change', (e) => {
    const t = e.target, d = t.dataset, st = NM.load();
    if (d.status) { ui.sel = d.status; setStatus(d.status, t.value); jobs(); }
    else if (t.id === 'fd') { ui.drive = t.value; list(); }
    else if (t.id === 'closeday') { (st.days[ui.day] = st.days[ui.day] || {}).closed = t.checked; NM.save(); bays(); $('#closeday').focus(); }
    else if (d.partK) { const p = job(d.j).parts[+d.i]; p[d.partK] = t.checked; if (d.partK === 'here' && t.checked) p.ordered = true; if (d.partK === 'ordered' && !t.checked) p.here = false; NM.save(); ui.tab === 'parts' ? parts() : ticket(); const f = $('[data-j="' + d.j + '"][data-i="' + d.i + '"][data-part-k="' + d.partK + '"]'); if (f) f.focus({ preventScroll: true }); }
    else if (t.id === 'movedate') { const j = job(ui.sel), v = t.value && NM.day(st, t.value, j.est.days, j.id); if (v && v.state === 'open') { j.date = t.value; NM.save(); list(); } else { $('#moveerr').textContent = v ? NM.nice(t.value) + ' is not available: ' + v.label.toLowerCase() + '.' : 'Pick a date.'; t.value = j.date; } }
    else if (d.rate && (t.value === '' || +t.value < 0)) t.value = get(st.rates, d.rate);
  });
  root.addEventListener('input', (e) => {
    const t = e.target, st = NM.load();
    if (t.id === 'q') { ui.q = t.value; list(); }
    else if (t.id === 'note') { job(ui.sel).note = t.value; NM.save(); }
    else if (t.dataset.rate && t.value !== '' && +t.value >= 0 && +t.value <= +t.max) { put(st.rates, t.dataset.rate, +t.value); NM.save(); }
  });
  root.addEventListener('submit', (e) => { e.preventDefault(); const id = e.target.dataset.add, v = e.target.p.value.trim(); if (!v) return; job(id).parts.push({ name: v, ordered: false, here: false }); NM.save(); ui.tab === 'parts' ? parts() : ticket(); $('[data-add="' + id + '"] input').focus(); });

  function badge() { const n = NM.load().jobs.filter((j) => j.status === 'New Intake').length, b = $('#newcount'); b.hidden = !n; b.textContent = n; b.setAttribute('aria-label', n + ' new'); }
  NM.refresh = () => { badge(); location.hash === '#owner' ? NM.renderOwner() : NM.renderCustomer(); };
  let was = null;
  function route() {
    const o = location.hash === '#owner'; root.hidden = !o; $('#customer').hidden = o; document.body.classList.toggle('isowner', o);
    $('#nav-o').toggleAttribute('aria-current', o); $('#nav-c').toggleAttribute('aria-current', !o);
    if (o) { ui.tab = 'jobs'; ui.sel = ''; ui.status = 'All'; ui.q = ''; ui.drive = ''; }
    NM.refresh(); if (was !== null && was !== o) window.scrollTo(0, 0); was = o;
    document.title = o ? 'Shop board | Nelson Marine demo' : 'Book boat service | Nelson Marine, Newberg OR';
  }
  window.addEventListener('hashchange', route); route();
})();
