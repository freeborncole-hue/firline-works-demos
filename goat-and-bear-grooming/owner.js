'use strict';
const O = { tab: 'board', q: '', status: '', groomer: '', scope: 'all', date: today(), dur: 30, reason: 'Blocked', g: '' };
const nextOf = (a) => STATUSES[STATUSES.indexOf(a.status) + 1];
const VERB = { Confirmed: 'Confirm', 'Checked In': 'Check in', 'On Table': 'Start groom', 'Ready for Pickup': 'Mark ready', 'Picked Up': 'Picked up' };
const sortNew = (a, b) => b.created - a.created || a.no - b.no;
const coatLine = (a) => by(SIZES, a.size).name + ', ' + by(COATS, a.coat).name.toLowerCase();
const flags = (a) => [a.temper !== 'Easygoing' && a.temper, a.vax !== 'Current' && 'Vaccines: ' + a.vax.toLowerCase(), a.condition === 'heavy' && 'Heavy matting', a.health && a.health, !a.existing && 'New client'].filter(Boolean);
function matches(a) {
  const q = O.q.trim().toLowerCase();
  return (!q || [a.pet, a.breed, a.owner, a.phone, a.email, a.ref, GROOMERS[a.groomer].name, by(SERVICES, a.service).name].join(' ').toLowerCase().includes(q))
    && (!O.status || a.status === O.status) && (!O.groomer || a.groomer === O.groomer) && (O.scope === 'all' || a.date === O.date);
}
function apptCard(a) {
  const n = nextOf(a), f = flags(a);
  return '<article class="acard" data-id="' + a.id + '"><button type="button" class="open" id="open-' + a.id + '" data-open="' + a.id + '">' + DOG.mini(a) + '<span><b>' + esc(a.pet) + '</b><small>' + esc(a.breed) + '</small></span></button>'
    + '<p class="t"><b>' + (a.date === today() ? 'Today' : fmtShort(a.date)) + ', ' + fmtT(a.start) + '</b><br>' + fmtDur(a.dur) + ' with ' + GROOMERS[a.groomer].name + '</p>'
    + '<p>' + by(SERVICES, a.service).name + (a.addons.length ? ' + ' + a.addons.map((x) => esc(S.sheet.addons[x].name.replace(/ \(.*| treatment/g, '').toLowerCase())).join(', ') : '') + '<br>' + coatLine(a) + '</p>'
    + (f.length ? '<p class="flags">' + f.map((x) => '<span>' + esc(x) + '</span>').join('') + '</p>' : '')
    + '<p class="ft"><span>' + a.ref + (a.pets > 1 ? ', dog ' + a.no + ' of ' + a.pets : '') + '</span><b>' + money(a.finalPrice ?? a.est) + '</b></p>'
    + (n ? '<button type="button" class="btn sm" id="next-' + a.id + '" data-next="' + a.id + '">' + VERB[n] + '</button>' : '') + '</article>';
}
function boardView() {
  const list = S.appts.filter((a) => active(a) && matches(a)).sort(sortNew), reqs = list.filter((a) => a.status === 'Requested');
  const cols = O.status ? [O.status] : STATUSES.slice(1);
  let h = '';
  if (!O.status || O.status === 'Requested') h += '<section class="reqs" aria-labelledby="hq"><h2 id="hq">Requested <span>' + reqs.length + '</span></h2><div class="reqlist" data-col="Requested">' + (reqs.map(apptCard).join('') || '<p class="none">No requests waiting' + (O.q || O.groomer || O.scope !== 'all' ? ' for these filters' : '') + '.</p>') + '</div></section>';
  if (O.status !== 'Requested') h += '<div class="board">' + cols.map((s) => { const x = list.filter((a) => a.status === s).sort((a, b) => (a.date + String(a.start).padStart(4, 0)).localeCompare(b.date + String(b.start).padStart(4, 0))); return '<section data-col="' + s + '"><h2>' + s + ' <span>' + x.length + '</span></h2>' + (x.map(apptCard).join('') || '<p class="none">Empty</p>') + '</section>'; }).join('') + '</div>';
  return h;
}
function filterBar() {
  return '<div class="filters"><label>Search<input type="text" id="oq" value="' + esc(O.q) + '" placeholder="Dog, owner, phone or reference"></label>'
    + '<label>Status<select id="fStatus"><option value="">All</option>' + STATUSES.map((s) => '<option' + (s === O.status ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></label>'
    + '<label>Groomer<select id="fGroomer"><option value="">All</option>' + Object.keys(GROOMERS).map((g) => '<option value="' + g + '"' + (g === O.groomer ? ' selected' : '') + '>' + GROOMERS[g].name + '</option>').join('') + '</select></label>'
    + '<label>Days<select id="fScope"><option value="all">All days</option><option value="day"' + (O.scope === 'day' ? ' selected' : '') + '>One day</option></select></label>'
    + (O.scope === 'day' ? '<label>Date<input type="date" id="fDate" value="' + O.date + '"></label>' : '')
    + '<button type="button" class="btn ghost" id="csv">Export CSV</button></div>';
}
function dayView() {
  const rota = ROTA[dt(O.date).getDay()], [o, c] = hours(O.date), closed = S.closed[O.date];
  let h = '<div class="filters"><button type="button" class="btn ghost" id="dPrev">Previous day</button><label>Date<input type="date" id="dDate" value="' + O.date + '"></label><button type="button" class="btn ghost" id="dNext">Next day</button>'
    + '<label>Block length<select id="bDur">' + [30, 60, 90, 120].map((m) => '<option value="' + m + '"' + (m === O.dur ? ' selected' : '') + '>' + fmtDur(m) + '</option>').join('') + '</select></label><label>Reason<input type="text" id="bReason" value="' + esc(O.reason) + '" maxlength="24"></label>'
    + '<button type="button" class="btn ghost" id="closeDay">' + (closed ? 'Reopen this day' : 'Close this day') + '</button></div>'
    + '<h2 class="dayh">' + fmtDate(O.date) + '</h2><p class="hint">' + (closed ? esc(closed) + '. Customers can’t book it.' : 'Click an empty square to block it for customers. Click a block or break to open it again. Click a dog to see the appointment.') + '</p><div class="lanes own" id="ownLanes">' + laneHead(O.date, rota);
  rota.forEach((g, i) => {
    const b = busy(O.date, g);
    b.forEach((x) => { const pos = lanePos(Math.max(OPEN, x.start), Math.min(CLOSE, x.end), i), a = x.type === 'appt' && S.appts.find((y) => y.id === x.id);
      h += a ? '<button type="button" class="blk appt s-' + STATUSES.indexOf(a.status) + '" data-open="' + a.id + '" id="l-' + a.id + '" style="' + pos + '"><b>' + esc(a.pet) + '</b><small>' + a.status + '</small></button>'
        : x.type === 'closed' ? '<span class="blk closed" style="' + pos + '">Closed</span>'
        : '<button type="button" class="blk ' + x.type + '" data-un="' + (x.type === 'break' ? 'break|' + O.date + '|' + g : x.id) + '" style="' + pos + '" aria-label="Open ' + esc(x.label) + ', ' + GROOMERS[g].name + ', ' + fmtT(x.start) + '">' + esc(x.label) + '</button>'; });
    for (let t = OPEN; t < CLOSE; t += STEP) { if (b.some((x) => x.start < t + STEP && t < x.end)) continue; const pos = lanePos(t, t + STEP, i);
      h += t < o || t >= c ? '<span class="cell shut" style="' + pos + '"></span>' : '<button type="button" class="cell open" id="b-' + g + '-' + t + '" data-block="' + g + '" data-t="' + t + '" style="' + pos + '" aria-label="Block ' + GROOMERS[g].name + ' at ' + fmtT(t) + '"></button>'; }
  });
  h += '</div><h2>New clients</h2><p class="hint">Turn a groomer off and new customers can’t choose them. Returning clients still can.</p><div class="switches">' + Object.keys(GROOMERS).map((g) => '<label class="check"><input type="checkbox" id="nc-' + g + '" data-nc="' + g + '"' + (S.newClients[g] !== false ? ' checked' : '') + '><span>' + GROOMERS[g].name + '</span></label>').join('') + '</div>';
  return h;
}
function petsView() {
  const seen = {}; S.appts.filter((a) => active(a) && matches(a)).sort(sortNew).forEach((a) => { const k = (a.pet + '|' + a.phone.replace(/\D/g, '')).toLowerCase(); (seen[k] = seen[k] || []).push(a); });
  const rows = Object.values(seen);
  return filterBar() + '<div class="pets">' + (rows.map((v) => { const a = v[0]; return '<article class="pet" data-pet="' + esc(a.pet) + '">' + DOG.mini(a) + '<div><h2>' + esc(a.pet) + '</h2><p>' + esc(a.breed) + '. ' + coatLine(a) + '. ' + v.length + (v.length === 1 ? ' visit' : ' visits') + '</p><p>' + esc(a.owner) + ', ' + esc(a.phone) + '</p></div><div class="fields"><label>Temperament<select data-pf="temper" data-id="' + a.id + '">' + ['Easygoing', 'Nervous', 'Reactive or has nipped'].map((x) => '<option' + (x === a.temper ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></label><label>Vaccinations<select data-pf="vax" data-id="' + a.id + '">' + ['Current', 'Due soon', 'Not up to date'].map((x) => '<option' + (x === a.vax ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></label><label class="wide">Groomer notes<textarea rows="2" data-pf="ownerNotes" data-id="' + a.id + '">' + esc(a.ownerNotes) + '</textarea></label></div></article>'; }).join('') || '<p class="none">No dogs match.</p>') + '</div>';
}
function pricesView() {
  const inp = (path, v, lab) => '<input type="number" min="0" step="1" inputmode="numeric" data-price="' + path + '" value="' + v + '" aria-label="' + esc(lab) + '">';
  let h = '<p class="hint">Changes save as you type and reach the customer page right away. Appointments already booked keep their estimate.</p><div class="scroll"><table class="sheet"><thead><tr><th>Service</th>' + SIZES.map((z) => '<th>' + z.name + '<small>' + z.wt + '</small></th>').join('') + '</tr></thead><tbody>';
  Object.entries(S.sheet.rows).forEach(([k, r]) => { h += '<tr><th>' + esc(r.name) + '<small>' + r.src + '</small></th>' + SIZES.map((z) => '<td data-l="' + z.name + '"><span>$' + inp('rows.' + k + '.lo.' + z.id, r.lo[z.id], r.name + ' ' + z.name + ' low') + ' to $' + inp('rows.' + k + '.hi.' + z.id, r.hi[z.id], r.name + ' ' + z.name + ' high') + '</span><select data-min="' + k + '.' + z.id + '" aria-label="' + esc(r.name + ' ' + z.name) + ' minutes">' + [30, 60, 90, 120, 150, 180].map((m) => '<option value="' + m + '"' + (m === +r.min[z.id] ? ' selected' : '') + '>' + m + ' min</option>').join('') + '</select></td>').join('') + '</tr>'; });
  Object.entries(S.sheet.addons).forEach(([k, a]) => { h += '<tr><th>' + esc(a.name) + '<small>' + a.src + (a.auto ? '. Added when matting is heavy' : '') + (a.min ? '. Adds ' + a.min + ' min' : '') + '</small></th>' + SIZES.map((z) => '<td data-l="' + z.name + '"><span>$' + inp('addons.' + k + '.by.' + z.id, a.by[z.id], a.name + ' ' + z.name) + '</span></td>').join('') + '</tr>'; });
  return h + '</tbody></table></div><button type="button" class="btn ghost" id="resetPrices">Restore the starting prices</button>';
}
function renderOwner() {
  const t = S.appts.filter((a) => active(a) && a.date === today()), wait = S.appts.filter((a) => a.status === 'Requested').length;
  const tabs = [['board', 'Board'], ['day', 'Day schedule'], ['pets', 'Pets'], ['prices', 'Price sheet']];
  paint($('#owner'), '<header class="ohead"><img src="assets/mark-light.png" alt="" width="44" height="60"><div><h1>Salon day board</h1><p>' + fmtDate(today()) + '. ' + t.length + (t.length === 1 ? ' dog' : ' dogs') + ' today, ' + wait + (wait === 1 ? ' request' : ' requests') + ' waiting, ' + money(t.reduce((s, a) => s + (a.finalPrice ?? a.est), 0)) + ' estimated today (sample data).</p></div><button type="button" class="btn ghost light" id="reset">Reset Demo Data</button></header>'
    + '<nav class="otabs" aria-label="Dashboard">' + tabs.map((x) => '<button type="button" id="ot-' + x[0] + '" data-tab="' + x[0] + '" aria-current="' + (O.tab === x[0]) + '">' + x[1] + '</button>').join('') + '</nav><main class="opanel" id="opanel">'
    + (O.tab === 'board' ? filterBar() + boardView() : O.tab === 'day' ? dayView() : O.tab === 'pets' ? petsView() : pricesView()) + '</main>');
}
function detail(id) {
  const a = S.appts.find((x) => x.id === id); if (!a) return;
  const d = $('#dlg'); d.className = 'detail';
  const mates = S.appts.filter((x) => x.ref === a.ref && x.id !== a.id && active(x));
  const mv = O.mv && O.mv.id === id ? O.mv : (O.mv = { id, date: a.date, g: a.groomer });
  const rota = ROTA[dt(mv.date).getDay()]; if (!rota.includes(mv.g)) mv.g = rota[0];
  const times = []; for (let t = OPEN; t < CLOSE; t += STEP) if (isFree(mv.date, mv.g, t, a.dur, a.id)) times.push(t);
  d.innerHTML = '<div class="dhead">' + DOG.mini(a) + '<div><h2>' + esc(a.pet) + '</h2><p>' + esc(a.breed) + '. ' + coatLine(a) + ', ' + by(CONDITIONS, a.condition).name.toLowerCase() + '</p></div></div>'
    + '<p><b>' + fmtDate(a.date) + ', ' + fmtT(a.start) + ' to ' + fmtT(a.start + a.dur) + '</b> with ' + GROOMERS[a.groomer].name + '<br>' + a.ref + (mates.length ? '. Coming with ' + mates.map((m) => esc(m.pet)).join(' and ') : '') + '</p>'
    + '<ul class="lines">' + a.lines.map((l) => '<li><span>' + esc(l.name) + '</span><span>' + money(l.amt) + '</span></li>').join('') + '<li class="sum"><span>Estimate</span><span>' + money(a.est) + '</span></li></ul>'
    + '<p>' + esc(a.owner) + '<br><a href="tel:' + esc(a.phone.replace(/[^\d+]/g, '')) + '">' + esc(a.phone) + '</a>, <a href="mailto:' + esc(a.email) + '">' + esc(a.email) + '</a></p>'
    + (a.note ? '<p class="note">“' + esc(a.note) + '”</p>' : '') + (flags(a).length ? '<p class="flags">' + flags(a).map((x) => '<span>' + esc(x) + '</span>').join('') + '</p>' : '')
    + '<div class="fields"><label>Status<select id="dStatus">' + STATUSES.map((s) => '<option' + (s === a.status ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></label><label>Final price<input type="number" id="dFinal" min="0" step="1" value="' + (a.finalPrice ?? '') + '" placeholder="' + a.est + '"></label><label class="wide">Groomer notes<textarea id="dNotes" rows="2">' + esc(a.ownerNotes) + '</textarea></label></div>'
    + '<h3>Move</h3><div class="fields three"><label>Date<input type="date" id="mDate" value="' + mv.date + '" min="' + today() + '"></label><label>Groomer<select id="mG">' + rota.map((g) => '<option value="' + g + '"' + (g === mv.g ? ' selected' : '') + '>' + GROOMERS[g].name + '</option>').join('') + '</select></label><label>Time<select id="mT">' + (times.map((t) => '<option value="' + t + '"' + (t === a.start && mv.date === a.date && mv.g === a.groomer ? ' selected' : '') + '>' + fmtT(t) + '</option>').join('') || '<option value="">Nothing free</option>') + '</select></label></div>'
    + '<div class="row"><button type="button" class="btn ghost" id="mGo"' + (times.length ? '' : ' disabled') + '>Move appointment</button><button type="button" class="btn ghost" id="rebook">Rebook in 6 weeks</button><button type="button" class="link" id="dCancel">Cancel appointment</button><button type="button" class="btn" data-close>Done</button></div>';
  if (!d.open) d.showModal();
  const upd = (m) => { save(); renderOwner(); detail(id); if (m) toast(m); };
  $('#dStatus').onchange = (e) => { a.status = e.target.value; upd(a.pet + ' is now ' + a.status.toLowerCase()); };
  $('#dFinal').onchange = (e) => { a.finalPrice = e.target.value === '' ? null : Math.max(0, +e.target.value); save(); renderOwner(); };
  $('#dNotes').oninput = (e) => { a.ownerNotes = e.target.value; save(); };
  $('#mDate').onchange = (e) => { if (e.target.value) { mv.date = e.target.value; detail(id); } };
  $('#mG').onchange = (e) => { mv.g = e.target.value; detail(id); };
  $('#mGo').onclick = () => { const t = +$('#mT').value; if (!isFree(mv.date, mv.g, t, a.dur, a.id)) return; a.date = mv.date; a.groomer = mv.g; a.start = t; upd(a.pet + ' moved to ' + fmtShort(a.date) + ', ' + fmtT(t)); };
  $('#rebook').onclick = () => {
    const base = addDays(a.date < today() ? today() : a.date, 42);
    for (let i = 0; i < 14; i++) { const x = addDays(base, i), o = openings(x, [a.dur], 'side', true, a.groomer); if (o.length) { const t = (o.find((y) => y.t === a.start) || o[0]).t, ref = newRef(); S.appts.push(Object.assign(clone(a), { id: ref, ref, no: 1, pets: 1, seed: false, created: Date.now(), date: x, start: t, status: 'Confirmed', existing: true, finalPrice: null, note: '' })); save(); renderOwner(); toast(a.pet + ' rebooked for ' + fmtShort(x) + ', ' + fmtT(t) + ' with ' + GROOMERS[a.groomer].name); return; } }
    toast('No matching opening near that week.');
  };
  $('#dCancel').onclick = () => { a.status = 'Cancelled'; save(); d.close(); renderOwner(); toast(a.pet + '’s appointment is cancelled and the time is open again'); };
}
function csv() {
  const cell = (v) => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  const rows = [['Reference', 'Status', 'Date', 'Start', 'Minutes', 'Groomer', 'Dog', 'Breed', 'Size', 'Coat', 'Condition', 'Service', 'Add-ons', 'Estimate', 'Final price', 'Vaccinations', 'Temperament', 'Health', 'Owner', 'Phone', 'Email', 'Customer note', 'Groomer notes']];
  S.appts.filter((a) => active(a) && matches(a)).sort(sortNew).forEach((a) => rows.push([a.id, a.status, a.date, fmtT(a.start), a.dur, GROOMERS[a.groomer].name, a.pet, a.breed, by(SIZES, a.size).name, by(COATS, a.coat).name, by(CONDITIONS, a.condition).name, by(SERVICES, a.service).name, a.addons.map((x) => S.sheet.addons[x].name).join('; '), a.est, a.finalPrice, a.vax, a.temper, a.health, a.owner, a.phone, a.email, a.note, a.ownerNotes]));
  const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' })); l.download = 'goat-and-bear-appointments-' + today() + '.csv'; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 2000);
}
function initOwner() {
  const o = $('#owner');
  o.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const x = b.dataset;
    if (x.tab) { O.tab = x.tab; renderOwner(); }
    else if (x.open) { O.mv = null; detail(x.open); }
    else if (x.next) { const a = S.appts.find((y) => y.id === x.next); a.status = nextOf(a); save(); renderOwner(); toast(a.pet + ' is now ' + a.status.toLowerCase()); }
    else if (x.block) { const s = +x.t, end = Math.min(s + O.dur, hours(O.date)[1]); if (busy(O.date, x.block).some((y) => y.start < end && s < y.end)) return toast('That block runs into something else. Choose a shorter length.'); S.blocks.push({ id: 'b' + Date.now() + Math.floor(Math.random() * 1e4), date: O.date, groomer: x.block, start: s, end, reason: O.reason.trim() || 'Blocked' }); save(); renderOwner(); }
    else if (x.un) { if (x.un.startsWith('break|')) S.breaksOff[x.un.slice(6)] = true; else S.blocks = S.blocks.filter((y) => y.id !== x.un); save(); renderOwner(); }
    else if (b.id === 'dPrev' || b.id === 'dNext') { O.date = addDays(O.date, b.id === 'dNext' ? 1 : -1); renderOwner(); }
    else if (b.id === 'closeDay') { if (S.closed[O.date]) delete S.closed[O.date]; else { S.closed[O.date] = 'Closed by the salon'; const n = S.appts.filter((a) => active(a) && a.date === O.date).length; if (n) toast(n + (n === 1 ? ' appointment is' : ' appointments are') + ' still booked that day. Move or cancel from the board.'); } save(); renderOwner(); }
    else if (b.id === 'csv') csv();
    else if (b.id === 'resetPrices') { S.sheet = clone(DEFAULT_SHEET); save(); renderOwner(); toast('Starting prices restored'); }
    else if (b.id === 'reset') { if (b.dataset.sure) { S = fresh(); save(); Object.assign(O, { q: '', status: '', groomer: '', scope: 'all', date: today() }); D = freshDraft(); renderOwner(); toast('Demo data reset'); } else { b.dataset.sure = 1; b.textContent = 'Click again to reset'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Reset Demo Data'; } }, 4000); } }
  });
  o.addEventListener('input', (e) => {
    const t = e.target, x = t.dataset;
    if (t.id === 'oq') { O.q = t.value; renderOwner(); }
    if (t.id === 'bReason') O.reason = t.value;
    if (x.price) { const k = x.price.split('.'), v = parseFloat(t.value), ok = t.value !== '' && v >= 0; t.toggleAttribute('aria-invalid', !ok); if (ok) { S.sheet[k[0]][k[1]][k[2]][k[3]] = v; save(); } }
    if (x.pf === 'ownerNotes') { S.appts.find((a) => a.id === x.id).ownerNotes = t.value; save(); }
  });
  o.addEventListener('change', (e) => {
    const t = e.target, x = t.dataset;
    if (x.pf) { S.appts.find((a) => a.id === x.id)[x.pf] = t.value; save(); if (x.pf !== 'ownerNotes') toast('Saved'); return; }
    if (x.min) { const [k, z] = x.min.split('.'); S.sheet.rows[k].min[z] = +t.value; save(); return; }
    if (x.price) { const k = x.price.split('.'); t.value = S.sheet[k[0]][k[1]][k[2]][k[3]]; t.removeAttribute('aria-invalid'); return; }
    if (x.nc) { S.newClients[x.nc] = t.checked; save(); toast(GROOMERS[x.nc].name + (t.checked ? ' is taking new clients' : ' is closed to new clients')); return; }
    const m = { fStatus: 'status', fGroomer: 'groomer', fScope: 'scope', fDate: 'date', dDate: 'date' }[t.id];
    if (m) { if (m === 'date' && !t.value) return; O[m] = t.value; renderOwner(); }
    if (t.id === 'bDur') O.dur = +t.value;
  });
}
/* ---------- views ---------- */
function route() {
  const own = location.hash === '#owner';
  $('#customer').hidden = own; $('#owner').hidden = !own; $('#mobileBar').hidden = own;
  $('#toOwner').setAttribute('aria-current', own); $('#toCustomer').setAttribute('aria-current', !own);
  load(); own ? renderOwner() : renderAll(); scrollTo(0, 0);
}
load(); initCustomer(); initOwner();
addEventListener('hashchange', route);
$('#toCustomer').addEventListener('click', (e) => { e.preventDefault(); if (location.hash) { history.pushState(null, '', location.pathname + location.search); route(); } });
addEventListener('popstate', route);
$('#dlg').addEventListener('click', (e) => { if (e.target.closest('[data-close]') || e.target === $('#dlg')) $('#dlg').close(); });
addEventListener('storage', (e) => { if (e.key !== KEY && e.key !== null) return; load(); if (location.hash === '#owner') { const a = document.activeElement; if (!(a && a.dataset && (a.dataset.price || a.dataset.pf))) renderOwner(); } else { const had = D.slot; renderAll(); if (had && !D.slot) toast('That time was just taken. Pick another.'); } });
route();
