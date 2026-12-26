(() => {
const { A, S, esc, money, r2, iso, day, addDays, today, fmtDate, fmtTime, final, portions, onDate, booked, dateState, saveAll, reset, tidy, saveDraft, sheet, paint, toast, printHTML, tags, KEY, quote } = window.RV;
const $ = (i) => document.getElementById(i), root = $('v-owner');
const U = { tab: 'req', q: '', st: 'all', sel: null, prep: '', all: false, month: null, day: '' };
const sKey = (s) => 's' + A.statuses.indexOf(s);
const chip = (s) => '<span class="chip ' + sKey(s) + '">' + s + '</span>';
const dietLine = (d) => A.diets.filter(([k]) => d[k]).map(([k, n]) => d[k] + ' ' + n.toLowerCase()).join(', ') || 'No dietary needs noted';
const list = () => { const q = U.q.toLowerCase(); return S.orders.filter((o) => (U.st === 'all' || o.status === U.st) && (!q || [o.ref, o.contact.name, o.contact.email, o.contact.phone, o.contact.venue, A.types[o.e.type], o.e.date, fmtDate(o.e.date), ...o.menu.map((m) => m.name)].join(' ').toLowerCase().includes(q))); };

function shell() {
  root.innerHTML = '<div class="ohead"><h1>Events desk</h1><p id="osum"></p><div class="oacts"><button class="btn alt" data-o="csv">Export CSV</button><button class="btn alt" data-o="reset">Reset demo data</button></div></div>' +
    '<div class="tabs" role="tablist" aria-label="Dashboard sections">' + [['req', 'Requests'], ['prep', 'Kitchen prep'], ['cal', 'Calendar'], ['rates', 'Menu and rates']].map(([k, n]) => '<button role="tab" id="tab-' + k + '" aria-controls="opanel" data-o="tab" data-t="' + k + '">' + n + '</button>').join('') + '</div><div id="opanel" role="tabpanel"></div>';
}
function reqHTML() {
  return '<div class="filters"><label for="oq">Search</label><input id="oq" type="search" placeholder="Name, reference, venue or dish" value="' + esc(U.q) + '"><label for="ost">Status</label><select id="ost"><option value="all">All statuses</option>' + A.statuses.map((s) => '<option' + (U.st === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></div><div class="split2"><div id="olist"></div><div id="odetail"></div></div>';
}
function listHTML() {
  const L = list(); if (!L.length) return '<p class="empty">No requests match. <button class="link" data-o="clear">Clear search and filter</button></p>';
  return '<ul>' + L.map((o) => '<li><button data-o="open" data-r="' + o.ref + '" id="o-' + o.ref + '" aria-current="' + (o.ref === U.sel) + '"><span class="l1"><b>' + esc(o.contact.name) + '</b>' + (o.fresh ? '<i class="new">New</i>' : '') + '<span>' + money(final(o).total) + '</span></span><span class="l2">' + A.types[o.e.type] + ', ' + o.e.guests + ' guests</span><span class="l2">' + fmtDate(o.e.date) + '</span>' + chip(o.status) + '</button></li>').join('') + '</ul>';
}
function detailHTML() {
  const o = S.orders.find((x) => x.ref === U.sel); if (!o) return '<p class="empty">Choose a request to see its menu, counts and quote.</p>';
  const e = o.e, f = final(o), c = o.contact, P = portions(o);
  return '<div class="dh"><div><h2>' + esc(c.name) + '</h2><p>' + o.ref + ', ' + o.kind.toLowerCase() + ', received ' + new Date(o.created).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + '</p></div><button class="btn alt" data-o="print">Print proposal</button></div>' +
    '<fieldset class="flow"><legend>Status</legend>' + A.statuses.map((s) => '<label class="' + sKey(s) + '"><input type="radio" name="ostatus" value="' + s + '"' + (o.status === s ? ' checked' : '') + '><span>' + s + '</span></label>').join('') + '</fieldset>' +
    '<dl class="facts"><div><dt>Event</dt><dd>' + A.types[e.type] + '</dd></div><div><dt>Service</dt><dd>' + esc(S.rates.styles[e.style].name) + '</dd></div><div><dt>Guests</dt><dd id="od-guests">' + e.guests + '</dd></div><div><dt>Date</dt><dd>' + fmtDate(e.date) + (e.time ? ', ' + fmtTime(e.time) : '') + '</dd></div><div><dt>Location</dt><dd>' + esc(c.venue) + '</dd></div><div><dt>Contact</dt><dd>' + esc(c.email) + '<br>' + esc(c.phone) + '</dd></div><div><dt>Menu decisions due</dt><dd>' + fmtDate(addDays(e.date, -30)) + '</dd></div><div><dt>Final count due</dt><dd>' + fmtDate(addDays(e.date, -14)) + '</dd></div></dl>' +
    '<div class="dietbar" id="od-diet">' + A.diets.map(([k, n]) => '<div><b>' + e.diet[k] + '</b>' + n + '</div>').join('') + '</div>' + (c.notes ? '<p class="note"><b>Client note</b> ' + esc(c.notes) + '</p>' : '') +
    '<div class="dcols"><div id="od-menu"><h3>Menu</h3>' + A.courses.map(([k, n]) => { const m = P.filter((d) => d.c === k); return m.length ? '<h4>' + n + '</h4><ul>' + m.map((d) => '<li><span>' + esc(d.name) + ' <small>' + tags(d.d) + '</small></span><span>' + d.q + ' ' + d.unit + '</span></li>').join('') + '</ul>' : ''; }).join('') + '</div>' +
    '<div><h3>Quote</h3><table class="lines" id="od-q"><tbody>' + o.q.lines.map((l) => '<tr><th>' + esc(l.label) + '<small>' + esc(l.detail) + '</small></th><td>' + money(l.amt) + '</td></tr>').join('') + (o.adj ? '<tr><th>' + esc(o.adjNote || 'Adjustment') + '</th><td>' + money(o.adj) + '</td></tr>' : '') + '</tbody><tfoot><tr><th>Total</th><td id="od-total">' + money(f.total) + '</td></tr><tr><th>' + o.q.depPct + '% deposit</th><td id="od-dep">' + money(f.deposit) + '</td></tr><tr><th>Balance</th><td>' + money(f.balance) + '</td></tr></tfoot></table>' +
    '<div class="adj"><div><label for="oadj">Adjustment ($)</label><input id="oadj" type="number" step="0.01" value="' + (o.adj || '') + '" placeholder="-150"></div><div><label for="oadjn">Reason</label><input id="oadjn" maxlength="60" value="' + esc(o.adjNote) + '" placeholder="Weekday discount"></div></div><label class="add"><input type="checkbox" id="opaid"' + (o.paid ? ' checked' : '') + '><span><b>Deposit received</b><small>For your records only. No payment is taken here.</small></span></label></div></div>' +
    '<label for="onotes">Kitchen notes</label><textarea id="onotes" rows="2" maxlength="800">' + esc(o.notes) + '</textarea>';
}
const prepOrders = (d) => onDate(d).filter((o) => o.status === 'Booked' || (U.all && !['Completed'].includes(o.status)));
function prepHTML(print) {
  const dates = [...new Set(S.orders.map((o) => o.e.date))].filter((d) => prepOrders(d).length).sort();
  if (!dates.includes(U.prep)) U.prep = dates.find((d) => d >= today()) || dates[0] || '';
  const O = U.prep ? prepOrders(U.prep) : [], tot = (k) => O.reduce((a, o) => a + o.e.diet[k], 0), roll = {};
  O.forEach((o) => portions(o).forEach((p) => { const r = (roll[p.c + p.id] ||= { ...p, q: 0, from: [] }); r.q += p.q; if (r.unit !== p.unit) r.unit = 'portions'; r.from.push(o.contact.name.split(' ').pop() + ' ' + p.q); }));
  const ctl = '<div class="filters"><label for="pdate">Event date</label><select id="pdate">' + (dates.map((d) => '<option value="' + d + '"' + (d === U.prep ? ' selected' : '') + '>' + fmtDate(d) + ' (' + prepOrders(d).length + ')</option>').join('') || '<option>No events</option>') + '</select><label class="ck"><input type="checkbox" id="pall"' + (U.all ? ' checked' : '') + '> Include events not booked yet</label><button class="btn alt" data-o="printprep"' + (O.length ? '' : ' disabled') + '>Print prep sheet</button></div>';
  const body = !O.length ? '<p class="empty">No booked events yet. Move a request to Booked, or include events not booked yet.</p>' :
    '<h2>' + fmtDate(U.prep, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) + '</h2><div class="scroll"><table class="grid" id="heads"><thead><tr><th>Event</th><th>Start</th><th>Guests</th>' + A.diets.map((d) => '<th>' + d[1] + '</th>').join('') + '</tr></thead><tbody>' + O.map((o) => '<tr><th>' + esc(o.contact.name) + '<small>' + esc(S.rates.styles[o.e.style].name) + ', ' + o.status.toLowerCase() + '</small></th><td>' + fmtTime(o.e.time) + '</td><td>' + o.e.guests + '</td>' + A.diets.map(([k]) => '<td>' + o.e.diet[k] + '</td>').join('') + '</tr>').join('') + '</tbody><tfoot><tr><th>All events</th><td></td><td>' + O.reduce((a, o) => a + o.e.guests, 0) + '</td>' + A.diets.map(([k]) => '<td>' + tot(k) + '</td>').join('') + '</tr></tfoot></table></div>' +
    '<h2>Dishes to prepare</h2><div class="scroll"><table class="grid" id="roll"><thead><tr><th>Dish</th><th>Suitable for</th><th>Quantity</th><th>By event</th></tr></thead>' + A.courses.map(([c, n]) => { const r = Object.values(roll).filter((x) => x.c === c); return r.length ? '<tbody><tr class="ch"><th colspan="4">' + n + '</th></tr>' + r.map((x) => '<tr data-dish="' + x.id + '"><th>' + esc(x.name) + '</th><td>' + (tags(x.d) || 'None marked') + '</td><td>' + x.q + ' ' + x.unit + '</td><td>' + esc(x.from.join(', ')) + '</td></tr>').join('') + '</tbody>' : ''; }).join('') + '</table></div><p class="sub">Sample planning rule: ' + S.rates.pcs + ' pieces of each appetizer per guest. Shared entrees are split evenly with ' + S.rates.buffer + '% extra. Change both under Menu and rates.</p>' +
    O.filter((o) => o.notes || o.contact.notes).map((o) => '<p class="note"><b>' + esc(o.contact.name) + '</b> ' + esc([o.contact.notes, o.notes].filter(Boolean).join(' ')) + '</p>').join('');
  return print ? '<article class="sheet prep">' + body + '</article>' : ctl + body;
}
function calHTML() {
  if (!U.month) { const f = S.orders.map((o) => o.e.date).filter((d) => d >= today()).sort()[0] || today(); U.month = f.slice(0, 7); U.day ||= f; }
  const [y, m] = U.month.split('-').map(Number), first = new Date(y, m - 1, 1).getDay(), n = new Date(y, m, 0).getDate();
  let h = '<span></span>'.repeat(first);
  for (let i = 1; i <= n; i++) { const s = iso(new Date(y, m - 1, i)), O = onDate(s), bl = S.blocks.includes(s); h += '<button data-o="day" data-d="' + s + '" id="oc-' + s + '" aria-pressed="' + (s === U.day) + '" class="' + (bl ? 'closed' : '') + '" aria-label="' + fmtDate(s) + ', ' + O.length + ' events' + (bl ? ', closed' : '') + '"><b>' + i + '</b>' + O.map((o) => '<span class="ev ' + sKey(o.status) + '">' + esc(o.contact.name.split(' ').pop()) + ', ' + o.e.guests + '</span>').join('') + (bl ? '<small>Closed</small>' : '') + '</button>'; }
  const O = U.day ? onDate(U.day) : [], bl = S.blocks.includes(U.day);
  const due = S.orders.filter((o) => o.status !== 'Completed').flatMap((o) => [[addDays(o.e.date, -30), 'Menu decisions', o], [addDays(o.e.date, -14), 'Final guest count', o]]).filter((x) => x[0] >= today()).sort((a, b) => a[0].localeCompare(b[0])).slice(0, 6);
  return '<div class="ocal"><div><div class="calhead"><button class="step" data-o="mon" data-n="-1" id="om-p" aria-label="Previous month">\u2039</button><b>' + new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) + '</b><button class="step" data-o="mon" data-n="1" id="om-n" aria-label="Next month">\u203a</button></div><div class="dow" aria-hidden="true">' + ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => '<span>' + d + '</span>').join('') + '</div><div class="odays">' + h + '</div></div><div class="cside"><section id="oday"><h2>' + fmtDate(U.day) + '</h2><p>' + booked(U.day).length + ' of ' + S.rates.cap + ' event slots booked' + (bl ? '. Closed to new requests' : '') + '</p>' + O.map((o) => '<button class="evrow" data-o="goto" data-r="' + o.ref + '"><b>' + esc(o.contact.name) + '</b><span>' + o.e.guests + ' guests, ' + fmtTime(o.e.time) + '</span>' + chip(o.status) + '</button>').join('') + (U.day >= today() ? '<button class="btn alt" data-o="block" id="oblock">' + (bl ? 'Reopen this date' : 'Close this date') + '</button>' : '') + '</section><section><h2>Next deadlines</h2>' + (due.length ? '<ul class="due">' + due.map(([d, w, o]) => '<li><b>' + fmtDate(d, { month: 'short', day: 'numeric' }) + '</b><span>' + w + '<small>' + esc(o.contact.name) + '</small></span></li>').join('') + '</ul>' : '<p>Nothing due.</p>') + '</section></div></div>';
}
const num = (p, v, l, x = '') => '<input type="number" min="0" step="' + (/inc\.|cap|pcs|ratio|Ratio/.test(p) ? 1 : 0.25) + '" data-p="' + p + '" id="r-' + p.replace(/\./g, '-') + '" value="' + v + '" aria-label="' + esc(l) + '"' + x + '>';
function ratesHTML() {
  const R = S.rates, C = A.courses, single = [['delivery', 'Delivery and travel ($)'], ['serverRate', 'Server, per hour ($)'], ['serverHours', 'Hours per event'], ['barRate', 'Bartender, per hour ($)'], ['barRatio', 'Guests per bartender'], ['bev', 'Beverages, per guest ($)'], ['china', 'China, per guest ($)'], ['linen', 'Linens, per table ($)'], ['setup', 'Buffet setup ($)'], ['chafer', 'Chafing dish, each ($)'], ['fee', 'Service charge (%)'], ['deposit', 'Booking deposit (%)'], ['cap', 'Events per day'], ['pcs', 'Appetizer pieces per guest'], ['buffer', 'Shared entree extra (%)']];
  return '<p class="sub">Changes save as you leave a field and update the customer page right away. Requests already received keep the prices they were quoted.</p><h2>Per-guest service rates</h2><div class="scroll"><table class="grid rt"><thead><tr><th>Service</th><th>Per guest ($)</th>' + C.map((c) => '<th>' + c[1] + ' included</th>').join('') + '<th>Guests per server</th></tr></thead><tbody>' + Object.entries(R.styles).map(([k, s]) => '<tr><th>' + esc(s.name) + '</th><td>' + num('styles.' + k + '.base', s.base, s.name + ' per guest') + '</td>' + C.map(([c, n]) => '<td>' + num('styles.' + k + '.inc.' + c, s.inc[c], s.name + ', ' + n + ' included') + '</td>').join('') + '<td>' + (s.staff === 'no' ? 'No staff' : num('styles.' + k + '.ratio', s.ratio, s.name + ', guests per server')) + '</td></tr>').join('') + '<tr><th>Each dish beyond the included count</th><td></td>' + C.map(([c, n]) => '<td>' + num('extra.' + c, R.extra[c], 'Added ' + n + ' per guest') + '</td>').join('') + '<td></td></tr></tbody></table></div>' +
    '<h2>Staff, rentals and terms</h2><div class="singles">' + single.map(([k, n]) => '<div><label for="r-' + k + '">' + n + '</label>' + num(k, R[k], n) + '</div>').join('') + '<div><label for="r-extra-choice">Added plated choice ($)</label>' + num('extra.choice', R.extra.choice, 'Added plated choice') + '</div></div>' +
    '<h2>Dishes</h2><p class="sub">Click a diet cell to change it: Yes, Ask kitchen, or No.</p><div class="scroll"><table class="grid rt" id="dt"><thead><tr><th>Dish</th><th>Supplement ($)</th>' + A.diets.map((d) => '<th>' + d[1] + '</th>').join('') + '<th>On menu</th></tr></thead>' + C.map(([c, n]) => '<tbody><tr class="ch"><th colspan="7">' + n + '</th></tr>' + R.dishes.map((d, i) => (d.c === c ? '<tr><td class="nm"><input data-p="dishes.' + i + '.name" value="' + esc(d.name) + '" maxlength="70" aria-label="Dish name" id="dn-' + d.id + '"></td><td>' + num('dishes.' + i + '.sup', d.sup, d.name + ' supplement') + '</td>' + A.diets.map(([k, l]) => '<td><button class="dc c' + (d.d[k] || 0) + '" data-o="dc" data-i="' + i + '" data-k="' + k + '" aria-label="' + esc(d.name) + ', ' + l + '">' + ['No', 'Yes', 'Ask kitchen'][d.d[k] || 0] + '</button></td>').join('') + '<td><input type="checkbox" data-off="' + i + '" id="on-' + d.id + '" aria-label="' + esc(d.name) + ' on menu"' + (d.off ? '' : ' checked') + '></td></tr>' : '')).join('') + '</tbody>').join('') + '</table></div>' +
    '<form id="newdish"><h3>Add a dish</h3><div><label for="nd-n">Name</label><input id="nd-n" maxlength="70" required></div><div><label for="nd-c">Course</label><select id="nd-c">' + C.map((c) => '<option value="' + c[0] + '">' + c[1] + '</option>').join('') + '</select></div><div><label for="nd-s">Supplement ($)</label><input id="nd-s" type="number" min="0" step="0.25" value="0"></div><button class="btn" type="submit">Add dish</button></form>';
}
function sumLine() {
  const n = S.orders.filter((o) => o.status === 'New Inquiry').length, b = S.orders.filter((o) => o.status === 'Booked'), v = b.reduce((a, o) => a + final(o).total, 0);
  $('osum').textContent = n + ' new ' + (n === 1 ? 'inquiry' : 'inquiries') + '. ' + b.length + ' booked, ' + money(v) + ' in sample quotes.';
}
function panel() {
  root.querySelectorAll('[role=tab]').forEach((t) => { const on = t.dataset.t === U.tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
  $('opanel').setAttribute('aria-labelledby', 'tab-' + U.tab); sumLine(); const P = $('opanel');
  if (U.tab === 'req') { if (!$('olist')) P.innerHTML = reqHTML(); lists(); }
  else paint(P, U.tab === 'prep' ? prepHTML() : U.tab === 'cal' ? calHTML() : ratesHTML());
}
function lists() { if (!S.orders.some((o) => o.ref === U.sel)) U.sel = list()[0]?.ref; if (!list().some((o) => o.ref === U.sel)) U.sel = list()[0]?.ref || null; paint($('olist'), listHTML()); paint($('odetail'), detailHTML()); sumLine(); }
const cur = () => S.orders.find((o) => o.ref === U.sel);
const store = (m) => toast(saveAll() ? m : 'This browser is blocking storage, so the change was not saved.');
const sync = (m) => { tidy(); saveDraft(); store(m); window.RV.renderCustomer(); };

root.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-o]'); if (!b) return; const a = b.dataset.o;
  if (a === 'tab') { U.tab = b.dataset.t; $('opanel').innerHTML = ''; panel(); }
  else if (a === 'open') { U.sel = b.dataset.r; const o = cur(); if (o.fresh) { o.fresh = false; saveAll(); } lists(); if (innerWidth < 900) $('odetail').scrollIntoView({ block: 'start' }); }
  else if (a === 'clear') { U.q = ''; U.st = 'all'; $('opanel').innerHTML = ''; panel(); }
  else if (a === 'goto') { U.tab = 'req'; U.q = ''; U.st = 'all'; U.sel = b.dataset.r; $('opanel').innerHTML = ''; panel(); }
  else if (a === 'print') { const o = cur(); window.RV.openSheet(sheet(o.e, o.q, { ref: o.ref, contact: o.contact, menu: o.menu, adj: o.adj, adjNote: o.adjNote, fin: final(o) })); }
  else if (a === 'printprep') printHTML(prepHTML(true));
  else if (a === 'day') { U.day = b.dataset.d; panel(); }
  else if (a === 'mon') { const [y, m] = U.month.split('-').map(Number); U.month = iso(new Date(y, m - 1 + +b.dataset.n, 1)).slice(0, 7); panel(); }
  else if (a === 'block') { const i = S.blocks.indexOf(U.day); i < 0 ? S.blocks.push(U.day) : S.blocks.splice(i, 1); sync(i < 0 ? 'Date closed to new requests.' : 'Date reopened.'); panel(); }
  else if (a === 'dc') { const d = S.rates.dishes[b.dataset.i], v = ({ 0: 1, 1: 2, 2: 0 })[d.d[b.dataset.k] || 0]; if (v) d.d[b.dataset.k] = v; else delete d.d[b.dataset.k]; b.className = 'dc c' + v; b.textContent = ['No', 'Yes', 'Ask kitchen'][v]; sync('Dish updated.'); }
  else if (a === 'csv') csv();
  else if (a === 'reset') { const d = $('dlg'); d.className = ''; d.innerHTML = '<h2>Reset demo data?</h2><p>This removes requests you added, rate changes and closed dates, and restores the four sample events.</p><div class="acts"><button class="btn" id="doreset">Reset demo data</button><button class="btn alt" data-a="close">Cancel</button></div>'; d.showModal(); $('doreset').onclick = () => { reset(); Object.assign(U, { q: '', st: 'all', sel: null, prep: '', all: false, month: null, day: '' }); d.close(); $('opanel').innerHTML = ''; panel(); window.RV.renderCustomer(); window.RV.clearSent(); toast('Demo data reset.'); }; }
});
root.addEventListener('keydown', (ev) => { if (ev.target.role !== 'tab' && ev.target.getAttribute('role') !== 'tab') return; const T = [...root.querySelectorAll('[role=tab]')], i = T.indexOf(ev.target), n = ev.key === 'ArrowRight' ? i + 1 : ev.key === 'ArrowLeft' ? i - 1 : -9; if (n > -9) { const t = T[(n + T.length) % T.length]; t.click(); t.focus(); } });
root.addEventListener('input', (ev) => { if (ev.target.id === 'oq') { U.q = ev.target.value.trim(); lists(); } });
root.addEventListener('change', (ev) => {
  const t = ev.target, o = cur(), later = () => setTimeout(lists);
  if (t.id === 'ost') { U.st = t.value; lists(); }
  else if (t.name === 'ostatus') { o.status = t.value; o.fresh = false; const over = t.value === 'Booked' && booked(o.e.date).length > S.rates.cap; tidy(); store(over ? 'Booked, but this date is now over its ' + S.rates.cap + '-event limit.' : 'Moved to ' + t.value + '.'); window.RV.renderCustomer(); lists(); const r = [...root.querySelectorAll('[name=ostatus]')].find((x) => x.checked); r?.focus({ preventScroll: true }); }
  else if (t.id === 'oadj') { o.adj = Math.max(-o.q.total, r2(+t.value || 0)); store('Quote adjusted.'); later(); }
  else if (t.id === 'oadjn') { o.adjNote = t.value.trim(); store('Reason saved.'); later(); }
  else if (t.id === 'opaid') { o.paid = t.checked; store(t.checked ? 'Deposit marked received.' : 'Deposit cleared.'); }
  else if (t.id === 'onotes') { o.notes = t.value.trim(); store('Kitchen notes saved.'); }
  else if (t.id === 'pdate') { U.prep = t.value; panel(); }
  else if (t.id === 'pall') { U.all = t.checked; panel(); }
  else if (t.dataset.off !== undefined) { S.rates.dishes[t.dataset.off].off = !t.checked; sync(t.checked ? 'Dish is on the menu.' : 'Dish hidden from the customer page.'); }
  else if (t.dataset.p) {
    const ks = t.dataset.p.split('.'), last = ks.pop(), obj = ks.reduce((a, k) => a[k], S.rates);
    if (last === 'name') { if (!t.value.trim()) { t.value = obj.name; return toast('A dish needs a name.'); } obj.name = t.value.trim(); }
    else {
      let v = parseFloat(t.value); const whole = t.step === '1', min = /ratio|Ratio|cap/.test(last) ? 1 : 0, max = /fee|deposit|buffer/.test(last) ? 100 : /inc/.test(ks.join()) ? 10 : 100000;
      if (!Number.isFinite(v) || t.value === '') { t.value = obj[last]; return toast('Enter a number.'); }
      v = Math.min(max, Math.max(min, whole ? Math.round(v) : r2(v))); t.value = v; obj[last] = v;
    }
    sync('Saved. The customer page is updated.');
  }
});
root.addEventListener('submit', (ev) => { ev.preventDefault(); const n = $('nd-n').value.trim(); if (!n) return; S.rates.dishes.push({ id: 'x' + Date.now().toString(36), c: $('nd-c').value, name: n, desc: '', sup: Math.max(0, r2(+$('nd-s').value || 0)), d: {} }); sync(n + ' added to the menu.'); panel(); });
function csv() {
  const L = U.tab === 'req' ? list() : S.orders, q = (v) => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v) && !/^-?\d+(\.\d+)?$/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  const rows = [['Reference', 'Received', 'Status', 'Request', 'Name', 'Email', 'Phone', 'Location', 'Event type', 'Service', 'Event date', 'Start', 'Guests', ...A.diets.map((d) => d[1]), ...A.courses.map((c) => c[1]), 'Adjustment', 'Sample total', 'Deposit', 'Balance', 'Deposit received', 'Client note', 'Kitchen notes'],
    ...L.map((o) => { const f = final(o); return [o.ref, o.created, o.status, o.kind, o.contact.name, o.contact.email, o.contact.phone, o.contact.venue, A.types[o.e.type], S.rates.styles[o.e.style].name, o.e.date, o.e.time, o.e.guests, ...A.diets.map(([k]) => o.e.diet[k]), ...A.courses.map(([c]) => o.menu.filter((m) => m.c === c).map((m) => m.name).join('; ')), o.adj, f.total.toFixed(2), f.deposit.toFixed(2), f.balance.toFixed(2), o.paid ? 'Yes' : 'No', o.contact.notes, o.notes]; })];
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = 'reedville-events-' + today() + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast(L.length + (L.length === 1 ? ' request' : ' requests') + ' exported.');
}
window.RV.owner = () => { U.sel = S.orders[0]?.ref; U.tab = 'req'; U.q = ''; U.st = 'all'; };
function route() {
  const own = location.hash === '#owner'; $('v-plan').hidden = own; root.hidden = !own; document.body.classList.toggle('own', own);
  $('n-plan').toggleAttribute('aria-current', !own); $('n-owner').toggleAttribute('aria-current', own); if (own) { $('opanel').innerHTML = ''; panel(); } scrollTo(0, 0);
}
// Keep other open tabs in step
addEventListener('storage', (ev) => { if (!ev.key || (ev.key.startsWith(KEY) && !ev.key.endsWith('draft'))) { const e = S.e; window.RV.boot(); if (e) { S.e = e; tidy(); } window.RV.renderCustomer(); const a = document.activeElement; if (!root.hidden && !(root.contains(a) && /INPUT|TEXTAREA/.test(a.tagName))) panel(); } });
addEventListener('hashchange', route); shell(); route();
})();
