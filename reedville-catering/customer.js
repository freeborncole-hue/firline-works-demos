(() => {
const { A, S, esc, money, iso, day, addDays, today, fmtDate, fmtTime, dish, fixSplit, setSplit, staffNeed, quote, coverage, platedGaps, dateState, blank, makeOrder, saveAll, saveDraft, sheet, paint, toast, printHTML, tags, clone } = window.RV;
const $ = (i) => document.getElementById(i);
let month = null, sent = null;

const seg = (name, items, cur, legend) => '<fieldset class="opts ' + name + '"><legend>' + legend + '</legend>' + items.map(([v, n, d]) => '<label><input type="radio" name="' + name + '" id="' + name + '-' + v + '" value="' + v + '"' + (v === cur ? ' checked' : '') + '><span><b>' + esc(n) + '</b>' + (d ? '<small>' + esc(d) + '</small>' : '') + '</span></label>').join('') + '</fieldset>';
const dietText = (d) => A.diets.filter(([k]) => d[k]).map(([k, n]) => n + (d[k] === 2 ? ' on request' : '')).join(', ');

function menuHTML(e) {
  const st = S.rates.styles[e.style];
  return A.courses.map(([c, name, one]) => {
    const on = e.picks[c], inc = st.inc[c], list = S.rates.dishes.filter((d) => d.c === c && !d.off), over = on.length - inc;
    const rate = c === 'entree' && e.style === 'plated' ? S.rates.extra.choice : S.rates.extra[c];
    const note = (inc ? inc + ' included. ' : 'Not included in this service. ') + (on.length < inc ? 'Choose ' + (inc - on.length) + ' more.' : over > 0 ? over + ' added at ' + money(rate) + ' each per guest.' : 'Add ' + (inc ? 'another' : 'one') + ' for ' + money(rate) + ' per guest.');
    const item = (d) => '<label class="dish' + (d.img ? ' pic' : '') + '"><input type="checkbox" id="d-' + d.id + '" value="' + d.id + '" data-dish="' + c + '"' + (on.includes(d.id) ? ' checked' : '') + '>' + (d.img ? '<img src="assets/' + d.img + '.jpg" alt="" width="640" height="427" loading="lazy">' : '') +
      '<span class="dt"><b>' + esc(d.name) + '</b>' + (d.sup ? '<i>+' + money(d.sup) + '</i>' : '') + '<span class="dd">' + esc(d.desc) + '</span><small>' + [dietText(d.d), d.nut ? '<em>Contains hazelnuts</em>' : '', d.pub ? '' : 'Sample dish'].filter(Boolean).join('. ') + '</small></span></label>';
    const split = c === 'entree' && e.style === 'plated' && on.length > 1 ? '<div class="split"><p><b>Entree counts</b> Add up to ' + e.guests + ' guests. Changing one rebalances the rest.</p>' + on.map((i) => '<label for="split-' + i + '">' + esc(dish(i).name) + '<input type="number" inputmode="numeric" id="split-' + i + '" data-split="' + i + '" min="0" max="' + e.guests + '" value="' + e.split[i] + '"></label>').join('') + '</div>' : '';
    return '<div class="course" id="c-' + c + '"><div class="chead"><h3>' + name + '</h3><p>' + note + '</p></div><div class="dishes">' + list.map(item).join('') + '</div>' + split + '</div>';
  }).join('');
}
function coverHTML(e) {
  const cv = coverage(e), pg = platedGaps(e);
  if (!cv.length) return '<p class="sub">Add a count above to check your menu course by course.</p>';
  const cols = cv[0].cells, word = { 1: 'Yes', 2: 'Ask kitchen', 0: 'No choice' };
  const fixes = cv.flatMap((r) => r.cells.filter((x) => !x.s).map((x) => ({ r, x })));
  return (cols.length ? '<div class="scroll" tabindex="0" role="region" aria-label="Dietary check"><table class="cover"><thead><tr><th>Suitable choice in</th>' + cols.map((x) => '<th>' + x.name + '</th>').join('') + '</tr></thead><tbody>' + cv.map((r) => '<tr><th>' + r.n + ' ' + r.label.toLowerCase() + '</th>' + r.cells.map((x) => '<td class="c' + x.s + '" data-cov="' + r.k + '-' + x.c + '">' + word[x.s] + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' : '') +
    (fixes.length ? '<ul class="fixes">' + fixes.map(({ r, x }) => '<li>No ' + r.label.toLowerCase() + ' choice in ' + x.name.toLowerCase() + '. ' + (x.fix ? '<button class="link" data-a="add" data-c="' + x.c + '" data-id="' + x.fix.id + '">Add ' + esc(x.fix.name) + '</button>' : 'Ask the kitchen for an alternative.') + '</li>').join('') + '</ul>' : '') +
    pg.map((m) => '<p class="warn">' + m + ' Adjust the entree counts.</p>').join('') +
    '<p class="sub">Read from the dish descriptions, not a kitchen allergen review. Reedville Catering confirms every dietary need.</p>';
}
function addonHTML(e, q) {
  const R = S.rates, st = R.styles[e.style], no = st.staff === 'no', req = st.staff === 'req', rec = staffNeed(e);
  const row = (id, n, d, on, dis) => '<label class="add"><input type="checkbox" id="a-' + id + '" data-add="' + id + '"' + (on ? ' checked' : '') + (dis ? ' disabled' : '') + '><span><b>' + n + '</b><small>' + d + '</small></span></label>';
  return '<div class="adds">' +
    row('servers', 'Servers', no ? 'Drop-off orders come without on-site staff.' : (req ? 'Needed for this service. ' : '') + rec + ' recommended for ' + e.guests + ' guests, ' + R.serverHours + ' hours at ' + money(R.serverRate) + '.', !no && (req || e.servers), no || req) +
    (!no && (req || e.servers) ? '<div class="more"><span>Extra servers</span><button class="step" data-a="srv" data-n="-1" aria-label="One fewer extra server" id="srv-m"' + (e.moreServers ? '' : ' disabled') + '>\u2212</button><output>' + e.moreServers + '</output><button class="step" data-a="srv" data-n="1" aria-label="One more extra server" id="srv-p"' + (e.moreServers > 9 ? ' disabled' : '') + '>+</button></div>' : '') +
    row('china', 'China, flatware and glassware', money(R.china) + ' per guest', e.china) + row('linen', 'Table linens', money(R.linen) + ' per table, one table for every 8 guests', e.linen) +
    row('chafers', 'Chafers and buffet setup', money(R.setup) + ' setup plus ' + money(R.chafer) + ' per chafing dish', e.chafers) + '</div>' +
    (no ? '<p class="sub">Bar service needs on-site staff, so it is not offered with drop-off.</p>' : seg('bar', [['none', 'No bar service', ''], ['client', 'You supply, we serve', 'Bartender only'], ['house', 'Reedville supplies and serves', 'Bartender plus ' + money(R.bev) + ' per guest']], e.bar, 'Bartending'));
}
function calHTML(e) {
  const m = month, y = m.getFullYear(), k = m.getMonth(), first = new Date(y, k, 1).getDay(), n = new Date(y, k + 1, 0).getDate(), min = addDays(today(), 14);
  const words = { soon: 'too soon to book here', closed: 'closed', full: 'fully booked', open: 'open' };
  let cells = '<span></span>'.repeat(first);
  for (let i = 1; i <= n; i++) { const s = iso(new Date(y, k, i)), st = dateState(s); cells += '<button data-a="day" data-d="' + s + '" id="day-' + s + '" class="' + st + '"' + (st !== 'open' ? ' disabled' : '') + ' aria-pressed="' + (s === e.date) + '" aria-label="' + fmtDate(s, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) + ', ' + words[st] + '">' + i + (st === 'full' ? '<small>Full</small>' : st === 'closed' ? '<small>Closed</small>' : '') + '</button>'; }
  const prev = iso(new Date(y, k, 0)) >= min, next = y * 12 + k < new Date().getFullYear() * 12 + new Date().getMonth() + 24, late = e.date && e.date < addDays(today(), 30);
  return '<div class="calgrid"><div class="calbox"><div class="calhead"><button class="step" data-a="mon" data-n="-1" id="mon-p" aria-label="Previous month"' + (prev ? '' : ' disabled') + '>\u2039</button><b aria-live="polite">' + m.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) + '</b><button class="step" data-a="mon" data-n="1" id="mon-n" aria-label="Next month"' + (next ? '' : ' disabled') + '>\u203a</button></div><div class="dow" aria-hidden="true">' + ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => '<span>' + d + '</span>').join('') + '</div><div class="days">' + cells + '</div></div>' +
    '<div class="calside"><label for="time">Start time</label><input type="time" id="time" value="' + esc(e.time) + '">' +
    (e.date ? '<dl id="deadlines"><div><dt>Event</dt><dd>' + fmtDate(e.date) + '</dd></div><div><dt>Menu and service decisions due</dt><dd>' + (late ? 'Now. This date is inside the 30-day window.' : fmtDate(addDays(e.date, -30))) + '</dd></div><div><dt>Final guest count due</dt><dd>' + fmtDate(addDays(e.date, -14)) + '</dd></div></dl>' : '<p>Pick an open date to see when your menu and final count are due.</p>') +
    '<p class="sub">Event less than 14 days away? Call <a href="tel:+15036429898">503-642-9898</a>. Availability here is sample data.</p></div></div>';
}
function estHTML(e, q) {
  const cs = A.courses.map(([c, n]) => (e.picks[c].length ? '<div><h3>' + n + '</h3>' + e.picks[c].map((i) => '<p>' + esc(dish(i).name) + (tags(dish(i).d) ? ' <small>' + tags(dish(i).d) + '</small>' : '') + '</p>').join('') + '</div>' : '')).join('');
  return '<div class="card"><div class="cmenu"><h2>' + A.types[e.type] + '</h2><p class="cm">' + e.guests + ' guests, ' + S.rates.styles[e.style].name.toLowerCase() + '<br>' + (e.date ? fmtDate(e.date) + (e.time ? ', ' + fmtTime(e.time) : '') : 'Date not chosen') + '</p>' + (cs || '<p class="cm">Choose dishes and they appear here.</p>') + '</div>' +
    '<table class="lines"><tbody>' + q.lines.map((l) => '<tr data-k="' + l.k + '"><th>' + esc(l.label) + '<small>' + esc(l.detail) + '</small></th><td>' + money(l.amt) + '</td></tr>').join('') + '</tbody></table></div>' +
    '<div class="tot"><div class="big"><span>Sample total</span><strong id="t-total">' + money(q.total) + '</strong></div><dl><div><dt>Per guest</dt><dd id="t-per">' + money(q.per) + '</dd></div><div><dt>' + q.depPct + '% deposit</dt><dd id="t-dep">' + money(q.deposit) + '</dd></div><div><dt>Balance</dt><dd id="t-bal">' + money(q.balance) + '</dd></div></dl><div class="acts"><button class="btn" data-a="toreq">Send request</button><button class="btn alt" data-a="preview">Print summary</button></div></div>';
}
const form = '<form id="form" novalidate><p class="sub">This prototype saves your request in this browser only. Nothing is emailed or charged.</p>' + seg('kind', [['Date request', 'Request this date', ''], ['Quote request', 'Just get a quote', '']].map(([v, n]) => [v, n, '']), 'Date request', 'What would you like?').replace(/id="kind-(\w+) request"/g, 'id="kind-$1"') +
  '<div class="fields"><div><label for="f-name">Name</label><input id="f-name" name="name" autocomplete="name" maxlength="80"><p class="err" id="e-name"></p></div><div><label for="f-email">Email</label><input id="f-email" name="email" type="email" autocomplete="email" maxlength="120"><p class="err" id="e-email"></p></div><div><label for="f-phone">Phone</label><input id="f-phone" name="phone" type="tel" autocomplete="tel" maxlength="30"><p class="err" id="e-phone"></p></div><div><label for="f-venue">Venue or address</label><input id="f-venue" name="venue" list="venues" maxlength="120"><datalist id="venues">' + A.venues.map((v) => '<option value="' + v + '">').join('') + '</datalist><p class="err" id="e-venue"></p></div>' +
  '<div class="wide"><label for="f-notes">Anything else? <small>Optional</small></label><textarea id="f-notes" name="notes" rows="3" maxlength="800" placeholder="Allergies, kitchen access, timing"></textarea></div></div><p class="err" id="e-form" role="alert"></p><button class="btn" type="submit">Send request</button></form>';
function sentHTML(o) {
  return '<div class="sent" id="sent" tabindex="-1"><p>Request saved, ' + esc(o.contact.name) + '. Your reference is</p><strong id="ref">' + o.ref + '</strong><p>' + o.e.guests + ' guests on ' + fmtDate(o.e.date) + ', sample total ' + money(o.q.total) + '. In a live version, Reedville Catering would confirm the date, menu and quote with you before taking a deposit.</p><div class="acts"><a class="btn" href="#owner" data-a="seeowner">See it in the owner dashboard</a><button class="btn alt" data-a="printsent">Print summary</button><button class="link" data-a="again">Plan another event</button></div></div>';
}

function totals() {
  const e = S.e, q = quote(e);
  $('gout').textContent = e.guests; $('guests').value = e.guests; $('guests').style.setProperty('--p', (e.guests - 20) / 2.8 + '%');
  paint($('est'), estHTML(e, q)); paint($('cover'), coverHTML(e)); paint($('addons'), addonHTML(e, q));
  $('mbar').innerHTML = '<div><strong>' + money(q.total) + '</strong><span>' + money(q.per) + ' per guest, sample</span></div><button class="btn" data-a="toest">View estimate</button>';
  saveDraft();
}
const dietHTML = (e) => '<div class="diets">' + A.diets.map(([k, n]) => '<div><label for="diet-' + k + '">' + n + '</label><span class="stepper"><button class="step" data-a="diet" data-k="' + k + '" data-n="-1" aria-label="One fewer ' + n.toLowerCase() + ' guest">\u2212</button><input type="number" inputmode="numeric" id="diet-' + k + '" data-diet="' + k + '" min="0" max="' + e.guests + '" value="' + e.diet[k] + '"><button class="step" data-a="diet" data-k="' + k + '" data-n="1" aria-label="One more ' + n.toLowerCase() + ' guest">+</button></span></div>').join('') + '</div>';
function clampDiet(e, key) {
  const d = e.diet, g = e.guests; for (const k in d) d[k] = Math.max(0, Math.min(g, Math.round(+d[k]) || 0));
  if (d.v + d.vg > g) { const o = key === 'v' ? 'vg' : 'v'; d[key === 'v' ? 'v' : 'vg'] = Math.max(0, g - d[o]); if (d.v + d.vg > g) d.v = g - d.vg; }
}
function render() {
  const e = S.e; fixSplit(e); clampDiet(e);
  if (!month) { const d = day(e.date || addDays(today(), 60)); month = new Date(d.getFullYear(), d.getMonth(), 1); }
  paint($('types'), seg('type', Object.entries(A.types), e.type, 'Event type'));
  paint($('styles'), seg('style', Object.entries(S.rates.styles).map(([k, s]) => [k, s.name, s.desc + '. ' + money(s.base) + ' per guest']), e.style, 'Service style'));
  paint($('menu'), menuHTML(e)); paint($('diet'), dietHTML(e)); paint($('cal'), calHTML(e)); totals();
}
const showForm = () => { $('reqbody').innerHTML = sent ? sentHTML(sent) : form; };

const go = (id) => { const el = $(id); el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); };
function suggest(type, guests) { const old = S.e, n = blank(type); S.e = { ...old, type, style: n.style, picks: n.picks, guests: guests ? n.guests : old.guests, split: {}, touched: false }; }
const V = $('v-plan');
V.addEventListener('input', (ev) => {
  const t = ev.target, e = S.e;
  if (t.id === 'guests') { e.guests = Math.max(20, Math.min(300, +t.value)); e.sized = true; fixSplit(e); clampDiet(e); totals(); A.diets.forEach(([k]) => { $('diet-' + k).value = e.diet[k]; $('diet-' + k).max = e.guests; }); if (e.style === 'plated') paint($('menu'), menuHTML(e)); }
});
V.addEventListener('change', (ev) => {
  const t = ev.target, e = S.e;
  if (t.name === 'type') { if (e.touched) e.type = t.value; else suggest(t.value, !e.sized); render(); }
  else if (t.name === 'style') { e.style = t.value; if (S.rates.styles[e.style].staff !== 'opt') e.moreServers = 0; e.touched = true; render(); }
  else if (t.name === 'bar') { e.bar = t.value; totals(); }
  else if (t.dataset.dish) { const p = e.picks[t.dataset.dish]; t.checked ? p.push(t.value) : p.splice(p.indexOf(t.value), 1); const order = S.rates.dishes.map((d) => d.id); p.sort((a, b) => order.indexOf(a) - order.indexOf(b)); e.touched = true; fixSplit(e); paint($('menu'), menuHTML(e)); totals(); }
  else if (t.dataset.split) { setSplit(e, t.dataset.split, t.value); setTimeout(() => { paint($('menu'), menuHTML(e)); totals(); }); }
  else if (t.dataset.diet) { e.diet[t.dataset.diet] = t.value; clampDiet(e, t.dataset.diet); A.diets.forEach(([k]) => ($('diet-' + k).value = e.diet[k])); totals(); }
  else if (t.dataset.add) { e[t.dataset.add] = t.checked; totals(); }
  else if (t.id === 'time') { e.time = t.value; totals(); }
});
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-a]'); if (!b) return; const e = S.e, a = b.dataset.a;
  if (a === 'skip') { ev.preventDefault(); $('main').focus(); }
  else if (a === 'start') go('builder');
  else if (a === 'suggest') { suggest(e.type); render(); toast('Suggested menu loaded for ' + A.types[e.type].toLowerCase() + '.'); }
  else if (a === 'add') { if (!e.picks[b.dataset.c].includes(b.dataset.id)) e.picks[b.dataset.c].push(b.dataset.id); e.touched = true; render(); toast(dish(b.dataset.id).name + ' added.'); }
  else if (a === 'diet') { const k = b.dataset.k; e.diet[k] += +b.dataset.n; clampDiet(e, k); A.diets.forEach(([x]) => ($('diet-' + x).value = e.diet[x])); totals(); }
  else if (a === 'srv') { e.moreServers = Math.max(0, Math.min(10, e.moreServers + +b.dataset.n)); totals(); }
  else if (a === 'mon') { month = new Date(month.getFullYear(), month.getMonth() + +b.dataset.n, 1); paint($('cal'), calHTML(e)); }
  else if (a === 'day') { e.date = b.dataset.d; paint($('cal'), calHTML(e)); totals(); }
  else if (a === 'toreq') go('request');
  else if (a === 'toest') go('est');
  else if (a === 'preview') openSheet(sheet(e, quote(e)));
  else if (a === 'printsent') openSheet(sheet(sent.e, sent.q, { ref: sent.ref, contact: sent.contact, menu: sent.menu }));
  else if (a === 'again') { const old = S.e; S.e = blank(old.type); S.e.date = ''; sent = null; render(); showForm(); go('builder'); }
  else if (a === 'doprint') printHTML($('dlgbody').innerHTML);
  else if (a === 'close') $('dlg').close();
});
function openSheet(h) { const d = $('dlg'); d.className = 'wide'; d.innerHTML = '<div class="dbar"><button class="btn" data-a="doprint">Print or save as PDF</button><button class="btn alt" data-a="close">Close</button></div><div id="dlgbody">' + h + '</div>'; d.showModal(); d.scrollTop = 0; }

V.addEventListener('submit', (ev) => {
  ev.preventDefault(); const f = new FormData(ev.target), g = (k) => String(f.get(k) || '').trim(), e = S.e, er = {};
  if (g('name').length < 2) er.name = 'Enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(g('email'))) er.email = 'Enter an email like name@example.com.';
  if (g('phone').replace(/\D/g, '').length < 10) er.phone = 'Enter a 10-digit phone number.';
  if (!g('venue')) er.venue = 'Enter the venue or address.';
  const st = S.rates.styles[e.style], main = e.style === 'grazing' ? 'app' : 'entree', miss = [];
  if (!e.date || dateState(e.date) !== 'open') miss.push('choose an open event date');
  if (!e.picks[main].length) miss.push('choose at least one ' + (main === 'app' ? 'appetizer' : 'entree'));
  ['name', 'email', 'phone', 'venue'].forEach((k) => { $('e-' + k).textContent = er[k] || ''; $('f-' + k).setAttribute('aria-invalid', !!er[k]); $('f-' + k).setAttribute('aria-describedby', 'e-' + k); });
  $('e-form').textContent = miss.length ? 'Before sending, ' + miss.join(' and ') + '.' : '';
  const bad = Object.keys(er)[0]; if (bad) return $('f-' + bad).focus(); if (miss.length) return;
  const o = makeOrder(e, { name: g('name'), email: g('email'), phone: g('phone'), venue: g('venue'), notes: g('notes') }, g('kind'));
  S.orders.unshift(o); if (!saveAll()) { S.orders.shift(); $('e-form').textContent = 'This browser is blocking storage, so the request was not saved.'; return; }
  sent = o; showForm(); $('sent').focus(); window.RV.owner?.();
});
window.RV.renderCustomer = () => { month = null; render(); }; window.RV.clearSent = () => { sent = null; showForm(); }; window.RV.openSheet = openSheet;
render(); showForm();
})();
