'use strict';
const newDog = () => ({ pet: '', breed: '', size: 'm', coat: 'curly', condition: 'ok', fur: 'apricot', service: 'groom', addons: [], vax: 'Current', temper: 'Easygoing', health: '' });
const freshDraft = () => ({ dogs: [newDog()], at: 0, mode: 'side', existing: false, only: '', date: firstOpen(), page: 0, slot: null });
function firstOpen() { let d = addDays(today(), 1); while (S.closed[d]) d = addDays(d, 1); return d; }
let D;
const dogName = (d, i) => d.pet.trim() || 'Dog ' + (i + 1);
const durs = () => D.dogs.map((d) => quote(d).dur);
const getPlan = () => D.slot && plan(D.date, D.slot.g, D.slot.t, durs(), D.mode, D.existing);

function choice(name, list, val, sub, cls = '') {
  return '<div class="opts ' + cls + '" role="radiogroup" aria-label="' + name.label + '">' + list.map((o) => '<label class="opt"><input type="radio" id="' + name.id + '-' + o.id + '" name="' + name.id + '" value="' + o.id + '"' + (o.id === val ? ' checked' : '') + '><span><b>' + o.name + '</b><small>' + sub(o) + '</small></span></label>').join('') + '</div>';
}
function renderTabs() {
  paint($('#dogTabs'), D.dogs.map((d, i) => '<button type="button" id="tab' + i + '" data-dog="' + i + '" aria-pressed="' + (i === D.at) + '">' + DOG.mini(d) + '<span>' + esc(dogName(d, i)) + '</span></button>').join('')
    + (D.dogs.length < 3 ? '<button type="button" class="add" id="addDog">Add another dog</button>' : ''));
}
function priceSpan(row, z) { const lo = +row.lo[z], hi = +row.hi[z]; return money(lo) + (hi > lo ? '–' + money(hi) + (row.sample ? '' : '+') : ''); }
function addonPrice(a, z) { return '+' + money(a.by[z]) + (a.min ? ', ' + a.min + ' min' : ''); }
function renderDog() {
  const d = D.dogs[D.at], n = esc(d.pet.trim() || 'your dog');
  paint($('#dog'), '<div class="stagewrap"><div class="stage" id="stage">' + DOG.stage(d) + '</div><div class="fields">'
    + '<label>Dog’s name<input type="text" id="pet" value="' + esc(d.pet) + '" maxlength="30"></label>'
    + '<label>Breed<input type="text" id="breed" list="breeds" value="' + esc(d.breed) + '" maxlength="50" placeholder="Start typing"><datalist id="breeds">' + Object.keys(BREEDS).map((b) => '<option>' + b + '</option>').join('') + '</datalist></label>'
    + '<div class="wide"><span class="lab">Coat color</span><div class="furs" role="radiogroup" aria-label="Coat color">' + FURS.map((f) => '<label title="' + f.name + '"><input type="radio" name="fur" id="fur-' + f.id + '" value="' + f.id + '"' + (f.id === d.fur ? ' checked' : '') + ' aria-label="' + f.name + '"><i style="background:' + f.c + '"></i></label>').join('') + '</div></div>'
    + (D.dogs.length > 1 ? '<button type="button" class="link wide" id="removeDog">Remove ' + esc(dogName(d, D.at)) + ' from this visit</button>' : '') + '</div></div>'
    + '<h3>Weight</h3>' + choice({ id: 'size', label: 'Weight' }, SIZES, d.size, (o) => o.wt)
    + '<h3>Coat type</h3>' + choice({ id: 'coat', label: 'Coat type' }, COATS, d.coat, (o) => o.eg)
    + '<h3>Coat condition today</h3>' + choice({ id: 'condition', label: 'Coat condition' }, CONDITIONS, d.condition, (o) => o.eg, 'three')
    + (d.condition === 'heavy' ? '<p class="note" id="matNote">The salon can’t de-mat large areas. Matting down to the skin means a short, safe shave-down, and your groomer will talk it through at check-in.</p>' : '')
    + '<h3 id="svcHead">Service for ' + n + '</h3>' + choice({ id: 'service', label: 'Service' }, SERVICES, d.service, (o) => { const q = Object.assign({}, d, { service: o.id }), r = S.sheet.rows[rowFor(q)]; return o.what + '<em>' + priceSpan(r, d.size) + ' · ' + fmtDur(+r.min[d.size]) + (r.sample ? ' · sample price' : '') + '</em>'; }, 'two')
    + '<h3>Add-ons</h3><div class="opts addons">' + ADDON_PICK.map((id) => { const a = S.sheet.addons[id], ok = allowsAddon(d.service, id); return '<label class="opt' + (ok ? '' : ' off') + '"><input type="checkbox" id="add-' + id + '" value="' + id + '"' + (d.addons.includes(id) && ok ? ' checked' : '') + (ok ? '' : ' disabled') + '><span><b>' + esc(a.name) + '</b><small>' + (ok ? addonPrice(a, d.size) + (a.sample ? ' · sample' : '') : 'Needs a bath') + '</small></span></label>'; }).join('') + '</div>'
    + '<h3>Quick check</h3><div class="fields"><label>Vaccinations<select id="vax">' + ['Current', 'Due soon', 'Not up to date'].map((v) => '<option' + (v === d.vax ? ' selected' : '') + '>' + v + '</option>').join('') + '</select></label>'
    + '<label>On the grooming table<select id="temper">' + ['Easygoing', 'Nervous', 'Reactive or has nipped'].map((v) => '<option' + (v === d.temper ? ' selected' : '') + '>' + v + '</option>').join('') + '</select></label>'
    + '<label class="wide">Health conditions or allergies<input type="text" id="health" value="' + esc(d.health) + '" maxlength="120" placeholder="Seizures, arthritis, ear infections, fragrance allergy"></label></div>' + '<div id="dogAdvice">' + advice(d) + '</div>');
}
function advice(d) {
  const o = [];
  if (d.service === 'puppy') o.push('Puppies need to be at least 8 weeks old with two rounds of shots.');
  if (d.temper === 'Nervous') o.push('Bel’s staff page mentions work with nervous dogs. Choose Bel below if the days suit you.');
  if (d.temper.startsWith('Reactive')) o.push('Thanks for saying so. The groomer may use a cone or muzzle to keep everyone safe.');
  if (d.vax === 'Not up to date') o.push('The salon will see this on your request and may ask you to visit the vet first.');
  return o.map((t) => '<p class="note">' + t + '</p>').join('');
}
function renderWhen() {
  const ds = durs(), rota = ROTA[dt(D.date).getDay()], p = getPlan();
  if (D.slot && !p) D.slot = null;
  let h = '';
  if (D.dogs.length > 1) h += choice({ id: 'mode', label: 'How to schedule the dogs' }, [{ id: 'side', name: 'Same time', d: 'Each dog has their own groomer' }, { id: 'back', name: 'Back to back', d: 'One groomer for everyone' }], D.mode, (o) => o.d, 'two');
  h += '<div class="fields"><label>Groomer<select id="only"><option value="">Anyone with an opening</option>' + Object.keys(GROOMERS).map((g) => '<option value="' + g + '"' + (D.only === g ? ' selected' : '') + (accepts(g, D.existing) ? '' : ' disabled') + '>' + GROOMERS[g].name + (accepts(g, D.existing) ? '' : ' (no new clients)') + '</option>').join('') + '</select></label>'
    + '<label class="check inline"><input type="checkbox" id="existing"' + (D.existing ? ' checked' : '') + '><span>We’ve been to Goat &amp; Bear before</span></label></div>'
    + (D.only ? '<p class="note" id="gNote">' + GROOMERS[D.only].name + ': ' + GROOMERS[D.only].note + '</p>' : '');
  const from = addDays(today(), D.page * 14);
  h += '<div class="days" role="group" aria-label="Choose a day">';
  for (let i = 0; i < 14; i++) { const x = addDays(from, i), n = new Set(openings(x, ds, D.mode, D.existing, D.only).map((o) => o.t)).size; h += '<button type="button" id="day-' + x + '" data-day="' + x + '" aria-pressed="' + (x === D.date) + '"' + (n ? '' : ' disabled') + '><span>' + fmtDate(x, { weekday: 'short' }) + '</span><b>' + dt(x).getDate() + '</b><small>' + (S.closed[x] ? 'Closed' : n ? n + (n === 1 ? ' time' : ' times') : 'None') + '</small></button>'; }
  h += '</div><div class="pager"><button type="button" class="link" id="prevDays"' + (D.page ? '' : ' disabled') + '>Earlier</button><span>' + fmtDate(from, { month: 'short', day: 'numeric' }) + ' to ' + fmtDate(addDays(from, 13), { month: 'short', day: 'numeric' }) + '</span><button type="button" class="link" id="nextDays"' + (D.page < 5 ? '' : ' disabled') + '>Later</button></div>';
  const ops = openings(D.date, ds, D.mode, D.existing, D.only), quick = [];
  ops.forEach((o) => { if (quick.length < 3 && !quick.some((q) => Math.abs(q.t - o.t) < 120)) quick.push(o); });
  h += '<h3 id="dayTitle">' + fmtDate(D.date) + '</h3><p class="hint">' + (D.dogs.length > 1 ? (D.mode === 'side' ? 'Up to ' + fmtDur(Math.max(...ds)) + ', side by side' : fmtDur(ds.reduce((a, b) => a + b, 0)) + ' back to back') : fmtDur(ds[0]) + ' on the table') + '. Green squares are open start times.</p>';
  h += quick.length ? '<div class="quick">' + quick.map((q) => '<button type="button" data-g="' + q.g + '" data-t="' + q.t + '" id="q-' + q.t + '">' + fmtT(q.t) + ' <span>with ' + GROOMERS[q.g].name + '</span></button>').join('') + '</div>' : '<p class="note">No opening is long enough on this day. Try another day' + (D.only ? ' or choose anyone with an opening' : '') + '.</p>';
  h += '<div class="lanes" id="lanes">' + laneHead(D.date, rota, D.existing);
  const [o, c] = hours(D.date), openSet = new Set(ops.map((x) => x.g + x.t));
  rota.forEach((g, i) => {
    const b = busy(D.date, g), taken = (t) => b.some((x) => x.start < t + STEP && t < x.end);
    b.forEach((x) => { const s = Math.max(x.start, OPEN), e = Math.min(x.end, CLOSE); h += '<span class="blk ' + x.type + '" style="' + lanePos(s, e, i) + '" data-busy="' + g + '-' + x.start + '">' + (x.type === 'appt' ? 'Booked' : x.type === 'break' ? 'Break' : x.type === 'closed' ? 'Closed' : 'Blocked') + '</span>'; });
    for (let t = OPEN; t < CLOSE; t += STEP) { if (taken(t)) continue; const pos = lanePos(t, t + STEP, i);
      h += t < o || t >= c ? '<span class="cell shut" style="' + pos + '"></span>' : openSet.has(g + t) ? '<button type="button" class="cell open" id="c-' + g + '-' + t + '" data-g="' + g + '" data-t="' + t + '" style="' + pos + '" aria-label="' + GROOMERS[g].name + ', ' + fmtT(t) + '"></button>' : '<span class="cell" style="' + pos + '"></span>'; }
  });
  const pl = getPlan();
  if (pl) pl.forEach((x, k) => { h += '<span class="blk mine" style="' + lanePos(x.start, x.start + x.dur, rota.indexOf(x.g)) + '"><b>' + esc(dogName(D.dogs[k], k)) + '</b></span>'; });
  h += '</div><p class="key"><span class="k open"></span>Open start <span class="k"></span>Not enough time <span class="k appt"></span>Taken <span class="k mine"></span>Yours</p>';
  paint($('#when'), h);
}
function cardHTML(v) {
  const total = v.dogs.reduce((s, d) => s + d.q.est, 0), sample = v.dogs.some((d) => d.q.lines.some((l) => l.sample));
  let h = '<div class="cardhead"><img src="assets/mark-light.png" alt="" width="44" height="60"><div><h2>' + (v.ref ? 'Appointment request' : 'Appointment card') + '</h2><p>' + (v.ref ? '<strong id="refId">' + v.ref + '</strong>' : 'Goat &amp; Bear, Tigard') + '</p></div></div><div class="cardbody">';
  h += '<p class="whenline">' + (v.plan ? '<b>' + fmtShort(v.date) + ' at ' + fmtT(v.plan[0].start) + '</b><span>' + (v.plan.length > 1 ? 'Done around ' + fmtT(Math.max(...v.plan.map((p) => p.start + p.dur))) : fmtDur(v.plan[0].dur) + ' with ' + GROOMERS[v.plan[0].g].name) + '</span>' : '<b>No time chosen yet</b><span>Pick an open square on the calendar</span>') + '</p>';
  v.dogs.forEach((d, i) => { h += '<div class="cdog" data-cdog="' + i + '">' + DOG.mini(d) + '<div><b>' + esc(dogName(d, i)) + '</b><small>' + esc([d.breed.trim(), by(SIZES, d.size).name, by(COATS, d.coat).name.toLowerCase()].filter(Boolean).join(', ')) + '</small>' + (v.plan && v.plan.length > 1 ? '<small>' + fmtT(v.plan[i].start) + ' with ' + GROOMERS[v.plan[i].g].name + '</small>' : '') + '</div><small class="dur">' + fmtDur(d.q.dur) + '</small></div><ul class="lines">' + d.q.lines.map((l) => '<li><span>' + esc(l.name) + (l.sample ? ' <i>sample</i>' : '') + '</span><span>' + money(l.amt) + '</span></li>').join('') + '</ul>' + (d.q.hi > d.q.lo ? '<p class="range">' + (d.q.published ? 'Posted range' : 'Sample range') + ' for this service: ' + money(d.q.lo) + '–' + money(d.q.hi) + (d.q.published ? '+' : '') + '</p>' : ''); });
  h += '<p class="total"><span>Estimate</span><b id="total" data-v="' + total + '">' + money(total) + '</b></p><p class="fine">An estimate only. The final price depends on coat condition at check-in and is set after the groom.' + (sample ? ' Lines marked sample are not salon prices.' : '') + '</p>';
  h += '<h3>Drop-off prep</h3><ul class="prep">' + prep(v.dogs).map((x) => '<li>' + x + '</li>').join('') + '</ul>';
  return h + '</div>';
}
function prep(dogs) {
  const any = (f) => dogs.some(f), o = ['Arrive on time, and no more than 30 minutes early.'];
  if (any((d) => d.service === 'groom')) o.push('Plan on 3–4 hours from drop-off to pickup for a full groom.');
  if (dogs.length > 1) o.push('Visits with more than one dog can run longer.');
  o.push(any((d) => d.condition !== 'ok') ? 'Don’t bathe a tangled coat at home. Water tightens mats.' : 'A quick brush at home helps your estimate hold.');
  if (any((d) => d.service === 'puppy')) o.push('Puppies need two rounds of shots before their first groom.');
  if (any((d) => d.vax !== 'Current')) o.push('Bring the latest vaccine record.');
  if (any((d) => d.temper !== 'Easygoing')) o.push('Tell your groomer what sets your dog off, even small things.');
  if (any((d) => /allerg|fragrance|skin|sensitive/i.test(d.health))) o.push('Ask for the hypoallergenic shampoo. There’s no extra charge.');
  o.push('Pick up within an hour of the “ready” call.');
  return o;
}
const view = () => ({ dogs: D.dogs.map((d) => Object.assign({}, d, { q: quote(d) })), plan: getPlan(), date: D.date });
function renderCard() {
  const v = view();
  paint($('#card'), cardHTML(v) + '<button type="button" class="btn ghost" id="printDraft">Print this card</button>');
  const bar = $('#mobileBar'); bar.innerHTML = '<span>' + (v.plan ? fmtShort(v.date) + ', ' + fmtT(v.plan[0].start) : 'No time chosen') + '</span><b>' + money(v.dogs.reduce((s, d) => s + d.q.est, 0)) + '</b>';
}
function renderAll() { renderTabs(); renderDog(); renderWhen(); renderCard(); }
function printCard(html) { $('#printArea').innerHTML = '<div class="card">' + html + '</div><p>' + SALON.name + '<br>' + SALON.addr + '<br>' + SALON.phone + '</p>'; window.print(); }

function problems() {
  const e = [];
  D.dogs.forEach((d, i) => { if (!d.pet.trim()) e.push(['pet', 'Add a name for dog ' + (i + 1), i]); });
  if (!getPlan()) e.push(['lanes', 'Choose an open time']);
  if (!$('#oName').value.trim()) e.push(['oName', 'Add your name']);
  if ($('#oPhone').value.replace(/\D/g, '').length < 10) e.push(['oPhone', 'Add a phone number with area code']);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test($('#oEmail').value.trim())) e.push(['oEmail', 'Check the email address']);
  if (!$('#okHealth').checked) e.push(['okHealth', 'Confirm the flea, tick and pregnancy check']);
  if (!$('#okPolicy').checked) e.push(['okPolicy', 'Confirm you’ve read about the final price and notice']);
  return e;
}
function submit(ev) {
  ev.preventDefault(); load();
  const hadSlot = D.slot, e = problems();
  $$('#customer [aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'));
  if (e.length) {
    if (hadSlot && !getPlan()) { e.find((x) => x[0] === 'lanes')[1] = 'That time was just taken. Choose another'; renderWhen(); renderCard(); }
    $('#errors').innerHTML = '<p>' + e.map((x) => x[1]).join('. ') + '.</p>';
    const [id, , i] = e[0]; if (i !== undefined && i !== D.at) { D.at = i; renderTabs(); renderDog(); }
    e.forEach(([k, , n]) => { const x = document.getElementById(k); if (x && x.matches('input') && (n === undefined || n === D.at)) x.setAttribute('aria-invalid', 'true'); });
    const t = document.getElementById(id); t.scrollIntoView({ block: 'center' }); if (t.focus) t.focus({ preventScroll: true }); return;
  }
  $('#errors').innerHTML = '';
  const v = view(), ref = newRef(), now = Date.now();
  v.dogs.forEach((d, i) => S.appts.push({ id: v.dogs.length > 1 ? ref + '-' + (i + 1) : ref, ref, no: i + 1, pets: v.dogs.length, created: now, date: v.date, start: v.plan[i].start, groomer: v.plan[i].g, dur: d.q.dur, est: d.q.est, lines: d.q.lines, status: 'Requested', pet: d.pet.trim(), breed: d.breed.trim() || 'Breed not given', size: d.size, coat: d.coat, condition: d.condition, fur: d.fur, service: d.service, addons: d.addons.filter((a) => allowsAddon(d.service, a)), vax: d.vax, temper: d.temper, health: d.health.trim(), existing: D.existing, owner: $('#oName').value.trim(), phone: $('#oPhone').value.trim(), email: $('#oEmail').value.trim(), note: $('#oNote').value.trim(), ownerNotes: '', finalPrice: null }));
  save();
  v.ref = ref; const html = cardHTML(v), dlg = $('#dlg');
  dlg.className = 'sent';
  dlg.innerHTML = '<h2>Request ' + ref + ' is in</h2><p>The salon would confirm by phone or email. In this demo it went to the owner dashboard, and the time is now held.</p><div class="card">' + html + '</div><div class="row"><button class="btn" type="button" id="seeOwner">See it as the owner</button><button class="btn ghost" type="button" id="printSent">Print card</button><button class="link" type="button" data-close>Book another visit</button></div>';
  dlg.showModal(); dlg.scrollTop = 0;
  $('#printSent').onclick = () => printCard(html);
  $('#seeOwner').onclick = () => { dlg.close(); location.hash = 'owner'; };
  $('#form').reset(); const keep = v.date; D = freshDraft(); D.date = keep; renderAll();
}

function initCustomer() {
  D = freshDraft(); renderAll();
  const f = $('#form');
  f.addEventListener('submit', submit);
  const recheck = (e) => { e.target.removeAttribute('aria-invalid'); if ($('#errors').innerHTML) { const p = problems(); $('#errors').innerHTML = p.length ? '<p>' + p.map((x) => x[1]).join('. ') + '.</p>' : ''; } };
  ['input', 'change', 'click'].forEach((n) => f.addEventListener(n, (e) => { if (!e.target.closest('#submit')) setTimeout(() => recheck(e)); }));
  f.addEventListener('input', (e) => {
    const d = D.dogs[D.at], id = e.target.id;
    if (id === 'pet') { d.pet = e.target.value; $('#svcHead').textContent = 'Service for ' + (d.pet.trim() || 'your dog'); renderTabs(); renderWhen(); renderCard(); }
    if (id === 'health') { d.health = e.target.value; renderCard(); }
    if (id === 'breed') { d.breed = e.target.value; const k = Object.keys(BREEDS).find((b) => b.toLowerCase() === d.breed.trim().toLowerCase()); if (k) { const [z, c] = BREEDS[k].split(' '); d.size = z; d.coat = c; renderDog(); renderTabs(); renderWhen(); } renderCard(); }
  });
  f.addEventListener('change', (e) => {
    const d = D.dogs[D.at], t = e.target;
    if (['size', 'coat', 'condition', 'service', 'fur'].includes(t.name)) { d[t.name] = t.value; renderAll(); }
    else if (t.id.startsWith('add-')) { d.addons = t.checked ? [...d.addons, t.value] : d.addons.filter((x) => x !== t.value); renderWhen(); renderCard(); }
    else if (t.id === 'vax' || t.id === 'temper') { d[t.id] = t.value; $('#dogAdvice').innerHTML = advice(d); renderCard(); }
    else if (t.name === 'mode') { D.mode = t.value; renderWhen(); renderCard(); }
    else if (t.id === 'only') { D.only = t.value; if (D.slot && D.only && D.slot.g !== D.only) D.slot = null; if (D.only && !openings(D.date, durs(), D.mode, D.existing, D.only).length) jumpTo(); renderWhen(); renderCard(); }
    else if (t.id === 'existing') { D.existing = t.checked; if (D.only && !accepts(D.only, D.existing)) D.only = ''; renderWhen(); renderCard(); }
  });
  f.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.dog) { D.at = +b.dataset.dog; renderTabs(); renderDog(); }
    else if (b.id === 'addDog') { D.dogs.push(newDog()); D.at = D.dogs.length - 1; const had = D.slot; renderAll(); if (had && !D.slot) toast('Your time doesn’t fit both dogs. Pick a new one.'); $('#pet').focus(); }
    else if (b.id === 'removeDog') { D.dogs.splice(D.at, 1); D.at = Math.max(0, D.at - 1); renderAll(); }
    else if (b.dataset.day) { D.date = b.dataset.day; D.slot = null; renderWhen(); renderCard(); }
    else if (b.id === 'nextDays' || b.id === 'prevDays') { D.page += b.id === 'nextDays' ? 1 : -1; renderWhen(); }
    else if (b.dataset.g) { D.slot = { g: b.dataset.g, t: +b.dataset.t }; renderWhen(); renderCard(); }
  });
  $('#card').addEventListener('click', (e) => { if (e.target.id === 'printDraft') printCard(cardHTML(view())); });
  $('#start').addEventListener('click', (e) => { e.preventDefault(); $('#studio').scrollIntoView(); $('#pet').focus({ preventScroll: true }); });
  $('#mobileBar').addEventListener('click', (e) => { e.preventDefault(); $('#card').scrollIntoView(); });
}
function jumpTo() { for (let i = 0; i < 84; i++) { const x = addDays(today(), i); if (openings(x, durs(), D.mode, D.existing, D.only).length) { D.date = x; D.page = Math.floor(i / 14); return; } } }
