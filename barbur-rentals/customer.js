/* Customer view: planner, live plan, itemized list, delivery, quote and request form */
'use strict';
let C = Object.assign(DEFAULTS(), cleanDraft(lsGet(DRAFT))), Q = null, lastRef = null;
function cleanDraft(d) {
  if (!d || !EVENTS[d.event] || !SEATING[d.seating] || !LINENS[d.linen] || !SERVICES[d.service]) return {};
  d.guests = clamp(Math.round(+d.guests) || 80, 20, 300); if (!validDate(d.date || '')) d.date = defaultDate(); if (!d.ov || typeof d.ov !== 'object') d.ov = {}; return d;
}
const saveDraft = () => lsSet(DRAFT, C);

// ---- to-scale plan
function planSVG(p) {
  const { W, L } = p.lay, narrow = innerWidth < 700, vert = narrow && L / W > 1.35, m = 7, bw = vert ? W : L, bh = vert ? L : W;
  const ratio = narrow ? (vert ? 0.82 : 1.25) : 1.5; let vw = bw + 2 * m, vh = bh + 2 * m; if (vw / vh > ratio) vh = vw / ratio; else vw = vh * ratio;
  const ox = (vw - bw) / 2, oy = (vh - bh) / 2, col = LINENS[C.linen], n2 = (n) => +n.toFixed(2); let s = '';
  if (p.open) s += '<rect width="' + L + '" height="' + W + '" rx=".6" class="ground"/>';
  else { s += '<rect x=".5" y=".9" width="' + L + '" height="' + W + '" class="shade"/><rect width="' + L + '" height="' + W + '" class="floor"/>'; for (let x = 10; x < L; x += 10) s += '<path d="M' + x + ' 0V' + W + '" class="bay"/>'; if (W > 10) s += '<path d="M' + W / 2 + ' ' + W / 2 + 'H' + (L - W / 2) + 'M0 0L' + W / 2 + ' ' + W / 2 + 'L0 ' + W + 'M' + L + ' 0L' + (L - W / 2) + ' ' + W / 2 + 'L' + L + ' ' + W + '" class="bay"/>'; }
  const D = p.lay.dance; if (D) { let left = D.panels; for (let y = 0; y < D.h - .01; y += D.py) for (let x = 0; x < D.w - .01; x += D.px) if (left-- > 0) s += '<rect x="' + n2(D.x + x) + '" y="' + n2(D.y + y) + '" width="' + D.px + '" height="' + D.py + '" class="wood' + ((x / D.px + y / D.py) % 2 ? ' b' : '') + '"/>'; }
  p.lay.service.forEach((t) => { s += '<g transform="translate(' + n2(t.x) + ' ' + n2(t.y) + ')"><rect x="-1.25" y="-4" width="2.5" height="8" fill="' + col + '" class="tb"/><circle cy="-2.4" r=".55" class="dish"/><circle r=".55" class="dish"/><circle cy="2.4" r=".55" class="dish"/></g>'; });
  let left = p.seats; const N = p.lay.tables.length, per = SEATING[C.seating].seats;
  p.lay.tables.forEach((t, i) => {
    const k = Math.min(per, Math.ceil(left / (N - i))); left -= k; s += '<g class="set" transform="translate(' + n2(t.x) + ' ' + n2(t.y) + ')' + (t.long === 'y' ? ' rotate(90)' : '') + '">';
    const ch = (x, y, a) => { s += '<rect x="-.7" y="-.7" width="1.4" height="1.4" rx=".35" class="ch ' + C.chairKind + '" transform="translate(' + n2(x) + ' ' + n2(y) + ') rotate(' + n2(a) + ')"/>'; };
    if (C.seating === 'banquet') { [[-2, -1.95], [2, 1.95], [2, -1.95], [-2, 1.95], [0, -1.95], [0, 1.95], [-3.75, 0], [3.75, 0]].slice(0, k).forEach(([x, y]) => ch(x, y, 0)); s += '<rect x="-3" y="-1.25" width="6" height="2.5" rx=".1" fill="' + col + '" class="tb"/>'; }
    else { const r = C.seating === 'round' ? 2.5 : 1.25, R = r + .75; for (let j = 0; j < k; j++) { const a = j / k * 2 * Math.PI + .39; ch(Math.cos(a) * R, Math.sin(a) * R, a * 180 / Math.PI); } s += '<circle r="' + r + '" fill="' + col + '" class="tb"/>'; }
    s += '</g>';
  });
  const lit = (p.lines.find((l) => l.key === 'lights') || {}).qty || 0;
  if (!p.open && lit) { const per2 = 2 * (W + L), nB = Math.min(lit * 8, Math.floor(per2 / 3.75)); for (let i = 0; i < nB; i++) { let d = i * 3.75, x, y; if (d < L) { x = d; y = 0; } else if ((d -= L) < W) { x = L; y = d; } else if ((d -= W) < L) { x = L - d; y = W; } else { x = 0; y = W - (d - L); } s += '<circle cx="' + n2(x) + '" cy="' + n2(y) + '" r=".95" class="glow"/><circle cx="' + n2(x) + '" cy="' + n2(y) + '" r=".34" class="bulb"/>'; } }
  const f = vw / (narrow ? 27 : 50);
  return '<svg viewBox="0 0 ' + n2(vw) + ' ' + n2(vh) + '" role="img" aria-label="To-scale plan, ' + W + ' by ' + L + ' feet, with ' + N + ' guest tables and ' + (p.seats - Math.max(0, left)) + ' seats"><g transform="translate(' + n2(ox) + ' ' + n2(oy) + ')"><g' + (vert ? ' transform="matrix(0 1 1 0 0 0)"' : '') + '>' + s + '</g><g class="dim" font-size="' + n2(f) + '"><text x="' + n2(bw / 2) + '" y="' + n2(bh + f * 1.75) + '" text-anchor="middle">' + bw + ' ft</text><text transform="translate(' + n2(-f * .95) + ' ' + n2(bh / 2) + ') rotate(-90)" text-anchor="middle">' + bh + ' ft</text></g></g></svg>';
}

// ---- static controls, built once
function buildControls() {
  $('#events').innerHTML = Object.keys(EVENTS).map((k) => '<button type="button" data-c="event" data-v="' + k + '">' + EVENTS[k].name + '</button>').join('');
  $('#seating').innerHTML = Object.keys(SEATING).map((k) => '<button type="button" data-c="seating" data-v="' + k + '">' + SEATING[k].name + '</button>').join('');
  $('#linens').innerHTML = Object.keys(LINENS).map((k) => '<button type="button" data-c="linen" data-v="' + k + '" style="--sw:' + LINENS[k] + '" aria-label="' + k + '" title="' + k + '"></button>').join('');
  $('#date').min = addDays(today(), 1); $('#date').value = C.date; $('#zip').value = C.zip;
}
function renderPlan() {
  C.chairKind = C.seating === 'cocktail' ? 'stool' : C.chair || EVENTS[C.event].chair; Q = quote(C); const p = Q.p, dv = validDate(C.date);
  $$('[data-c]').forEach((b) => b.setAttribute('aria-pressed', String(C[b.dataset.c] === b.dataset.v)));
  $('#guests').value = C.guests; if (document.activeElement !== $('#guestNum')) $('#guestNum').value = C.guests; $('#guests').style.setProperty('--p', (C.guests - 20) / 2.8 + '%');
  $('#linenName').textContent = C.linen;
  $('#plan').innerHTML = planSVG(p);
  const t = p.chosen && p.chosen.t, seatW = C.seating === 'cocktail' ? 'stool' : 'chair';
  $('#caption').innerHTML = '<b>' + (t ? t.w + ' x ' + t.l + ' canopy' : 'No canopy') + '</b><span>' + plural(p.tables, C.seating === 'cocktail' ? 'high-top' : 'table') + '</span><span>' + plural(p.seats, seatW) + '</span><span>' + (p.lay.dance ? p.lay.dance.w + ' x ' + p.lay.dance.h + ' dance floor' : plural(p.svc, 'service table')) + '</span>';
  let w = ''; if (t && !p.chosen.lay.ok) w = p.lay.placed < p.tables ? 'This canopy holds ' + p.lay.placed + ' of your ' + p.tables + ' tables with room to walk. ' : 'The dance floor is wider than this canopy. '; else if (t && t.cap < C.guests) w = 'Barbur lists this size for around ' + t.cap + ' guests. ';
  $('#fit').innerHTML = w ? '<b>' + w + '</b>' + (p.chosen === p.rec ? 'Split the group or ask Barbur about a larger setup.' : '<button type="button" class="link" data-a="recTent">Use the suggested ' + p.rec.t.w + ' x ' + p.rec.t.l + '</button>') : t ? 'Barbur lists this canopy for around ' + t.cap + ' guests. Tables are spaced so chairs can pull out.' : 'The dashed line shows the space this layout needs: ' + p.rec.t.w + ' x ' + p.rec.t.l + ' ft.';
  $('#fit').classList.toggle('warn', !!w);
  renderItems(); renderDelivery(); renderQuote(dv);
}
function renderItems() {
  const p = Q.p, short = Q.w ? shortages(Q.lines, Q.w.deliver, Q.w.pickup) : [], sh = {}; short.forEach((s) => { sh[s.id] = s; });
  const step = (l) => '<div class="step"><button type="button" data-a="dec" data-k="' + l.key + '" data-fk="d-' + l.key + '" aria-label="Fewer: ' + esc(l.name) + '"' + (l.qty ? '' : ' disabled') + '>&minus;</button><input data-a="qty" data-k="' + l.key + '" data-fk="q-' + l.key + '" inputmode="numeric" value="' + l.qty + '" aria-label="Quantity: ' + esc(l.name) + '"><button type="button" data-a="inc" data-k="' + l.key + '" data-fk="i-' + l.key + '" aria-label="More: ' + esc(l.name) + '">+</button></div>';
  let h = '';
  for (const g of GROUPS) {
    const L = p.lines.filter((l) => l.group === g), sum = L.reduce((s, l) => s + l.qty * l.price, 0); h += '<section class="grp"><h3>' + esc(g) + '<span>' + usd(sum) + '</span></h3>';
    if (g === 'Canopy') {
      const cur = p.chosen ? p.chosen.t.id : 'none', idx = p.chosen ? TENTS.indexOf(p.chosen.t) : -1, l = L[0];
      h += '<div class="row"><div class="nm"><label class="vh" for="tent">Canopy size</label><select id="tent" data-a="tent" data-fk="tent"><option value="none"' + (cur === 'none' ? ' selected' : '') + '>No canopy</option>' + p.fits.map((f) => '<option value="' + f.t.id + '"' + (cur === f.t.id ? ' selected' : '') + '>' + f.t.w + 'x' + f.t.l + (f === p.rec ? ', suggested' : f.ok ? '' : ', too small') + '</option>').join('') + '</select><small>' + (l ? 'Setup, breakdown and weights included. ' : '') + (sh[cur] ? '<em class="short">' + sh[cur].left + ' free that weekend</em>' : '') + (p.chosen !== p.rec ? '<button type="button" class="link" data-a="recTent" data-fk="recTent">Suggested: ' + p.rec.t.w + 'x' + p.rec.t.l + '</button>' : '') + '</small></div><div class="step"><button type="button" data-a="tentDown" data-fk="td" aria-label="Smaller canopy"' + (idx < 0 ? ' disabled' : '') + '>&minus;</button><output>' + (l ? 1 : 0) + '</output><button type="button" data-a="tentUp" data-fk="tu" aria-label="Larger canopy"' + (idx === TENTS.length - 1 ? ' disabled' : '') + '>+</button></div><div class="amt">' + (l ? usd(l.price) : usd(0)) + '</div></div>';
    } else h += L.map((l) => '<div class="row' + (l.qty ? '' : ' zero') + '" data-line="' + l.key + '"><div class="nm">' + (l.key === 'chairs' ? '<label class="vh" for="chair">Chair style</label><select id="chair" data-a="chair" data-fk="chair">' + CHAIRS.map((c) => '<option value="' + c + '"' + (c === l.id ? ' selected' : '') + '>' + ITEMS[c].name.replace('Chair ', '') + '</option>').join('') + '</select>' : '<b>' + esc(l.name) + '</b>') + '<small>' + usd(price(l.id)) + ' each. ' + (l.edited ? '<button type="button" class="link" data-a="reset" data-k="' + l.key + '" data-fk="r-' + l.key + '">Changed. Go back to ' + l.rec + '</button>' : l.why) + (sh[l.id] ? ' <em class="short">' + sh[l.id].left + ' free that weekend</em>' : '') + '</small></div>' + step(l) + '<div class="amt">' + usd(l.qty * l.price) + '</div></div>').join('');
    h += '</section>';
  }
  paint($('#items'), h); $('#resetAll').hidden = !Object.keys(C.ov).length && !C.tent && !C.chair;
}
function renderDelivery() {
  const R = DB.rates, q = Q, will = q.service === 'willcall', zi = DB.zips[C.zip];
  $('#zip').disabled = will; $('#zipOut').className = 'zipout' + (!will && !q.zone ? ' none' : '');
  $('#zipOut').innerHTML = will ? '<b>No delivery fee</b><span>Collect from 9820 SW Tigard St.</span>' : q.zone ? '<b>' + usd(q.zone.rate) + '</b><span>' + esc(q.city) + ', zone ' + q.zone.id + ': ' + esc(q.zone.name) + '</span>' : /^\d{5}$/.test(C.zip) ? '<b>Needs a quote</b><span>' + esc(C.zip) + ' is outside the sample zones. You can still send the request.</span>' : '<b>Enter a 5-digit ZIP</b><span>Delivery is one flat rate, however many items you rent.</span>';
  $$('#zipChips button').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.v === C.zip)); b.disabled = will; });
  const opt = (k, d, amt, off) => '<label class="opt' + (off ? ' off' : '') + '"><input type="radio" name="service" value="' + k + '" data-a="service" data-fk="s-' + k + '"' + (q.service === k ? ' checked' : '') + (off ? ' disabled' : '') + '><span><b>' + SERVICES[k] + '</b><small>' + d + '</small></span><i>' + amt + '</i></label>';
  const gl = R.gloveBase + R.glovePiece * q.pieces, dv = q.w, nx = validDate(C.date) ? addDays(C.date, 1) : null, falls = nx && isWknd(nx);
  paint($('#services'), opt('curbside', 'Dropped and collected at one ground-level spot. Canopies are always installed.', 'Included') + opt('glove', 'Crew sets and strikes ' + q.pieces + ' tables and chairs. ' + usd(R.gloveBase) + ' plus ' + usd(R.glovePiece) + ' each.', '+' + usd(gl)) + opt('willcall', q.p.chosen ? 'Not available with a canopy, because Barbur always delivers and installs them.' : 'Free. Open Mon to Fri 8 to 5, Sat and Sun 8 to 12.', 'Free', !!q.p.chosen) +
    '<label class="opt chk' + (will || !falls ? ' off' : '') + '"><input type="checkbox" data-a="weekend" data-fk="wk"' + (C.weekend && falls && !will ? ' checked' : '') + (will || !falls ? ' disabled' : '') + '><span><b>Weekend pickup</b><small>' + (will ? 'Not needed for will-call.' : !nx ? 'Choose an event date first.' : falls ? 'Collected ' + fmtDay(nx) + '. Otherwise the crew returns ' + fmtDay(windowFor(C.date, false).pickup) + ' at no extra charge.' : 'Not needed. Your pickup falls on ' + fmtDay(nx) + '.') + '</small></span><i>+' + usd(R.weekend) + '</i></label>');
  $('#window').innerHTML = dv ? '<div><b>' + fmtDay(dv.deliver) + '</b><small>' + (will ? 'Collect' : 'Delivery') + '</small></div><div class="ev"><b>' + fmtDay(C.date) + '</b><small>Your event</small></div><div><b>' + fmtDay(dv.pickup) + '</b><small>' + (will ? 'Return' : 'Pickup') + '</small></div>' : '<p>Choose an event date to see delivery and pickup days.</p>';
  const wknd = dv && isWknd(dv.deliver), slots = wknd ? ['8 to 11 AM', '9 AM to 12 PM'] : ['8 to 11 AM', '11 AM to 2 PM', '2 to 5 PM'], cur = $('#slot').value; $('#slot').innerHTML = slots.map((s) => '<option' + (s === cur ? ' selected' : '') + '>' + s + '</option>').join('');
  $('#addrWrap').hidden = $('#slotWrap').hidden = will;
}
function renderQuote() {
  const q = Q, R = DB.rates, row = (a, b, k) => '<div' + (k ? ' data-q="' + k + '"' : '') + '><dt>' + a + '</dt><dd>' + b + '</dd></div>', short = q.w ? shortages(q.lines, q.w.deliver, q.w.pickup) : [];
  paint($('#quote'), '<h2>Your estimate</h2><p class="sub">' + EVENTS[C.event].name + ', ' + C.guests + ' guests' + (validDate(C.date) ? '<br>' + fmtLong(C.date) : '') + '</p><dl>' + GROUPS.map((g) => { const s = q.lines.filter((l) => l.group === g).reduce((t, l) => t + l.qty * l.price, 0); return s ? row(esc(g), usd(s)) : ''; }).join('') + '</dl><dl class="fees">' + row('Rental subtotal', usd(q.items), 'items') + row('Delivery and pickup', q.service === 'willcall' ? 'Free' : q.delivery == null ? 'To be quoted' : usd(q.delivery), 'delivery') + (q.glove ? row('White-glove setup', usd(q.glove), 'glove') : '') + (q.weekend ? row('Weekend pickup', usd(q.weekend), 'weekend') : '') + (q.waiver ? row('Damage waiver, ' + R.waiverPct + '%', usd(q.waiver), 'waiver') : '') + '</dl>' +
    '<fieldset class="prot"><legend>If something breaks</legend><label><input type="radio" name="prot" value="waiver" data-a="protect" data-fk="p-w"' + (C.protect === 'waiver' ? ' checked' : '') + '><span>Damage waiver<small>' + R.waiverPct + '% fee, not refunded</small></span></label><label><input type="radio" name="prot" value="deposit" data-a="protect" data-fk="p-d"' + (C.protect === 'deposit' ? ' checked' : '') + '><span>Refundable deposit<small>' + R.depositPct + '% held, returned after check-in</small></span></label></fieldset>' +
    '<div class="tot"><span>Estimated total</span><b id="total">' + usd(q.total) + '</b></div>' + (q.deposit ? '<p class="dep" data-q="deposit">Plus a ' + usd(q.deposit) + ' refundable deposit</p>' : '') + (q.delivery == null && q.service !== 'willcall' ? '<p class="dep">Delivery is not in this total yet.</p>' : '') +
    (short.length ? '<p class="shortbox"><b>Tight for your dates.</b> ' + short.slice(0, 3).map((s) => esc(s.name) + ' (' + s.left + ' free, ' + s.need + ' needed)').join('; ') + (short.length > 3 ? '; and ' + (short.length - 3) + ' more' : '') + '. Barbur will check when you send the request.</p>' : '') +
    '<a class="btn" href="#request" data-a="toForm" data-fk="tf">Request these rentals</a><button type="button" class="btn line" data-a="sheet" data-fk="sh">Packing and quote list</button><p class="fine">Sample rates. Barbur Rentals confirms final availability and rates.</p>');
  $('#mTotal').textContent = usd(q.total);
}

// ---- actions
function setQty(k, v) { const l = Q.p.lines.find((x) => x.key === k); if (!l) return; v = clamp(Math.round(v) || 0, 0, 2000); if (k === 'chairs' || k === 'tables' || k === 'stools') v = Math.min(v, k === 'tables' ? 120 : 600); if (k === 'dance') v = Math.min(v, 60); if (['chafers', 'dispensers', 'urns', 'service'].includes(k)) v = Math.min(v, 40); if (v === l.rec) delete C.ov[k]; else C.ov[k] = v; commit(); }
function commit() { renderPlan(); saveDraft(); }
function setGuests(v) { C.guests = clamp(Math.round(v) || 20, 20, 300); commit(); }
function customerClick(e) {
  const b = e.target.closest('[data-c],[data-a]'); if (!b || b.disabled) return; const a = b.dataset.a, k = b.dataset.k;
  if (b.dataset.c) { const key = b.dataset.c; if (C[key] === b.dataset.v) return; C[key] = b.dataset.v; if (key === 'event') { if (Object.keys(C.ov).length || C.tent || C.chair) toast('Quantities reset for the new event type.'); C.ov = {}; C.tent = ''; C.chair = ''; } if (key === 'seating') { ['tables', 'chairs', 'stools', 'linens', 'small', 'forks'].forEach((x) => delete C.ov[x]); C.tent = C.tent === 'none' ? 'none' : ''; } return commit(); }
  const l = k && Q.p.lines.find((x) => x.key === k);
  if (a === 'inc') setQty(k, l.qty + 1); else if (a === 'dec') setQty(k, l.qty - 1); else if (a === 'reset') { delete C.ov[k]; commit(); }
  else if (a === 'recTent') { C.tent = ''; commit(); }
  else if (a === 'tentUp' || a === 'tentDown') { const i = Q.p.chosen ? TENTS.indexOf(Q.p.chosen.t) : -1; if (i < 0) C.tent = ''; else { const j = i + (a === 'tentUp' ? 1 : -1); C.tent = j < 0 ? 'none' : TENTS[j].id === Q.p.rec.t.id ? '' : TENTS[j].id; } commit(); }
  else if (a === 'gMinus') setGuests(C.guests - 1); else if (a === 'gPlus') setGuests(C.guests + 1);
  else if (a === 'resetAll') { C.ov = {}; C.tent = ''; C.chair = ''; commit(); toast('Suggested quantities restored.'); }
  else if (a === 'zipChip') { C.zip = b.dataset.v; $('#zip').value = C.zip; commit(); }
  else if (a === 'sheet') { if (!Q.w) { toast('Choose an event date first.'); $('#date').focus(); return; } sheet(Object.assign({}, makeOrder(C, null), { ref: '' })); }
  else if (a === 'toForm') { e.preventDefault(); $('#request').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); if (!$('#form').hidden) $('#f-name').focus({ preventScroll: true }); }
  else if (a === 'toQuote') $('#quote').scrollIntoView({ block: 'center' });
  else if (a === 'again') { $('#done').hidden = true; $('#form').hidden = false; $('#form').reset(); C = DEFAULTS(); $('#date').value = C.date; $('#zip').value = C.zip; commit(); scrollTo(0, 0); }
  else if (a === 'doneSheet') { const o = DB.orders.find((x) => x.ref === lastRef); if (o) sheet(o); }
}
function customerChange(e) {
  const t = e.target, a = t.dataset.a;
  if (a === 'qty') { const v = parseInt(t.value, 10); setQty(t.dataset.k, isFinite(v) ? v : Q.p.lines.find((x) => x.key === t.dataset.k).qty); }
  else if (a === 'tent') { C.tent = t.value === Q.p.rec.t.id ? '' : t.value; commit(); }
  else if (a === 'chair') { C.chair = t.value === EVENTS[C.event].chair ? '' : t.value; commit(); }
  else if (a === 'service') { C.service = t.value; commit(); }
  else if (a === 'weekend') { C.weekend = t.checked; commit(); }
  else if (a === 'protect') { C.protect = t.value; commit(); }
  else if (t.id === 'guestNum') { setGuests(+t.value || C.guests); t.value = C.guests; }
  else if (t.id === 'date') { C.date = t.value; $('#dateErr').textContent = validDate(C.date) ? '' : 'Choose a date from tomorrow on.'; commit(); }
}
function customerInput(e) {
  const t = e.target; if (t.id === 'guests') setGuests(+t.value);
  else if (t.id === 'zip') { t.value = t.value.replace(/\D/g, '').slice(0, 5); C.zip = t.value; commit(); }
  else if (t.id === 'guestNum') { const v = +t.value; if (v >= 20 && v <= 300) setGuests(v); }
}
function submitForm(e) {
  e.preventDefault(); const v = (id) => $('#f-' + id).value.trim(), will = Q.service === 'willcall', errs = {};
  if (v('name').length < 2) errs.name = 'Enter your name.'; if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email'))) errs.email = 'Enter an email like name@example.com.'; if (v('phone').replace(/\D/g, '').length < 10) errs.phone = 'Enter a 10-digit phone number.';
  if (!will && v('address').length < 4) errs.address = 'Enter the street address for delivery.';
  $$('#form [data-err]').forEach((p) => { const m = errs[p.dataset.err] || ''; p.textContent = m; $('#f-' + p.dataset.err).setAttribute('aria-invalid', String(!!m)); });
  let bad = Object.keys(errs)[0], g = ''; if (!validDate(C.date)) g = 'Choose an event date from tomorrow on.'; else if (!will && !/^\d{5}$/.test(C.zip)) g = 'Enter a 5-digit delivery ZIP.'; else if (!Q.lines.length) g = 'Add at least one item.';
  $('#formErr').textContent = g; if (bad) return $('#f-' + bad).focus(); if (g) return validDate(C.date) ? $('#zip').focus() : $('#date').focus();
  const o = makeOrder(C, { name: v('name'), email: v('email'), phone: v('phone'), address: will ? '' : v('address'), slot: will ? '' : $('#slot').value, notes: v('notes') });
  DB.orders.push(o); if (!save()) { DB.orders.pop(); $('#formErr').textContent = 'This browser is blocking storage, so the request could not be saved.'; return; }
  lastRef = o.ref; OPEN = o.ref; $('#form').hidden = true; $('#done').hidden = false;
  $('#done').innerHTML = '<h2 tabindex="-1">Request saved. Your reference is <span id="ref">' + o.ref + '</span></h2><p>' + EVENTS[o.event].name + ' for ' + o.guests + ' on ' + fmtLong(o.date) + ', estimated at <b>' + usd(o.total) + '</b>. In the live version, Barbur would check stock and reply to ' + esc(o.who.email) + '. In this demo nothing was sent; the request is in the owner view.</p><div class="btns"><a class="btn" href="#owner">See it in the owner view</a><button type="button" class="btn line" data-a="doneSheet">Packing and quote list</button><button type="button" class="btn line" data-a="again">Plan another event</button></div>';
  $('#done h2').focus({ preventScroll: true }); $('#request').scrollIntoView({ block: 'start' }); renderPlan();
}
