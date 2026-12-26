/* Client view: board, rooms, estimate, consultation and brief. */
(() => {
  'use strict';
  const { TYPES, ROOMS, LEVELS, MATS, DIRS, TEAM, esc, money, range, fmt, time, toast } = IH, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const fresh = () => ({ type: 'remodel', rooms: ['kitchen', 'bath'], dir: 'organic', mats: { ...DIRS.organic.m }, level: 'elevated', furnish: false });
  const valid = d => d && TYPES[d.type] && DIRS[d.dir] && LEVELS[d.level] && Array.isArray(d.rooms) && d.rooms.length && d.rooms.every(r => ROOMS[r]) && d.mats && Object.keys(MATS).every(c => MATS[c].o[d.mats[c]]);
  let s = fresh(), many = null, photos = [], slot = null, month = null, sent = null;
  try { const d = JSON.parse(localStorage.getItem(IH.DRAFT)); if (valid(d)) s = d; } catch { /* start fresh */ }
  const keep = () => { try { localStorage.setItem(IH.DRAFT, JSON.stringify(s)); } catch { /* private mode */ } };
  const est = () => IH.estimate(s, IH.db.rates), start = () => slot ? slot.date : firstOpen();
  const firstOpen = () => { for (let i = 1; i < 130; i++) { const d = IH.plus(IH.today(), i); if (IH.open(d).length) return d; } return IH.plus(IH.today(), 1); };
  const isPreset = () => Object.keys(MATS).every(c => DIRS[s.dir].m[c] === s.mats[c]);

  function build() {
    $('#o-type').innerHTML = Object.entries(TYPES).map(([k, t]) => '<label class="opt"><input type="radio" name="type" value="' + k + '"><b>' + t.name + '</b><small>' + t.note + '</small></label>').join('');
    $('#o-dir').innerHTML = Object.entries(DIRS).map(([k, d]) => '<label class="opt dir"><input type="radio" name="dir" value="' + k + '"><i class="strip" aria-hidden="true">' + ['wall', 'wood', 'stone', 'floor', 'metal'].map(c => '<i style="' + IH.swatchCss(c, d.m[c]) + '"></i>').join('') + '</i><b>' + d.name + '</b></label>').join('');
    $('#mats').innerHTML = Object.entries(MATS).map(([c, m]) => '<fieldset data-c="' + c + '"><legend>' + m.name + '</legend><p class="cur" id="cur-' + c + '"></p><div class="sw">' + Object.entries(m.o).map(([k, n]) => '<label title="' + n + '"><input type="radio" name="' + c + '" value="' + k + '" aria-label="' + n + '"><i style="' + IH.swatchCss(c, k) + '"></i></label>').join('') + '</div></fieldset>').join('');
    $('#est-controls').innerHTML = '<fieldset id="f-level"><legend>Finish level</legend><div class="three">' + Object.entries(LEVELS).map(([k, l]) => '<label class="opt"><input type="radio" name="level" value="' + k + '"><b>' + l.name + '</b><small>' + l.note + '</small></label>').join('') + '</div></fieldset><label class="check" id="l-furnish"><input type="checkbox" id="furnish"><span></span></label>';
    $('#board').addEventListener('change', onPick); $('#est-controls').addEventListener('change', onPick);
    $('#o-dir').addEventListener('click', e => { if (e.target.name === 'dir' && e.target.value === s.dir && !isPreset()) { s.mats = { ...DIRS[s.dir].m }; render(); } });
    $('#flatlay').addEventListener('click', e => { const g = e.target.closest('[data-cat]'); if (!g) return; const c = g.dataset.cat, ks = Object.keys(MATS[c].o); s.mats[c] = ks[(ks.indexOf(s.mats[c]) + 1) % ks.length]; render(); });
  }
  function onPick(e) {
    const t = e.target, v = t.value;
    if (t.name === 'type') { if (v === 'refresh' && s.type !== 'refresh') { many = s.rooms; s.rooms = [s.rooms[0]]; } else if (v !== 'refresh' && s.type === 'refresh') { s.rooms = many && many.includes(s.rooms[0]) ? many : s.rooms; many = null; } s.type = v; roomInputs(); }
    else if (t.name === 'room') { if (s.type === 'refresh') s.rooms = [v]; else { const on = $$('input[name=room]:checked').map(i => i.value); if (!on.length) { t.checked = true; $('#room-hint').textContent = 'Keep at least one room on the board.'; return; } s.rooms = Object.keys(ROOMS).filter(r => on.includes(r)); } }
    else if (t.name === 'dir') { s.dir = v; s.mats = { ...DIRS[v].m }; } else if (MATS[t.name]) s.mats[t.name] = v; else if (t.name === 'level') s.level = v; else if (t.id === 'furnish') s.furnish = t.checked; else return;
    render();
  }
  const roomInputs = () => { const one = s.type === 'refresh'; $('#l-rooms').textContent = one ? 'Room' : 'Rooms'; $('#o-rooms').innerHTML = Object.entries(ROOMS).map(([k, r]) => '<label><input type="' + (one ? 'radio' : 'checkbox') + '" name="room" value="' + k + '"' + (s.rooms.includes(k) ? ' checked' : '') + '><span>' + r.name + '</span></label>').join(''); };

  const bars = (w, from) => { const ph = IH.phases(from, w), tot = w.reduce((a, b) => a + b, 0); let at = 0; return '<ol class="bars">' + ph.map(p => { const l = at / tot * 100, W = p.weeks / tot * 100; at += p.weeks; return '<li><div><b>' + p.name + '</b><span>' + p.weeks + (p.weeks === 1 ? ' week' : ' weeks') + ', from ' + fmt(p.from, { month: 'short', day: 'numeric' }) + '</span></div><i style="margin-left:' + l.toFixed(2) + '%;width:' + W.toFixed(2) + '%"></i></li>'; }).join('') + '</ol>'; };
  const DO = { remodel: ['Walk the rooms, hear how you live, take measurements', 'Layouts, mood boards and curated samples', 'Orders placed and tracked with vendors', 'Construction, then concierge installation and styling'], furnish: ['Walk the rooms and list what stays', 'Layouts, mood boards and curated samples', 'Furniture, art and textiles ordered and received', 'Concierge installation and final styling'], newbuild: ['Meet your builder and architect, review drawings', 'Every surface, fixture and finish selected', 'Orders timed to the build schedule', 'Installation and styling as rooms are ready'], refresh: ['Photos and basic measurements from you', 'One focused session on the key decisions', 'You place the orders and take deliveries', 'You follow a simple plan at your own pace'] };
  const totalRow = e => '<tr class="tot"><th scope="row">Sample total</th><td id="total">' + range(e.total) + '</td></tr>';

  function render() {
    keep(); const e = est(), one = s.type === 'refresh';
    for (const [n, v] of [['type', s.type], ['dir', s.dir], ['level', s.level], ...Object.keys(MATS).map(c => [c, s.mats[c]])]) { const i = $('input[name="' + n + '"][value="' + v + '"]'); if (i) i.checked = true; }
    $('#room-hint').textContent = one ? 'The Design Intensive covers one space at a time.' : '';
    $('#flatlay').innerHTML = IH.flatlay(s); $('#flat-cap').textContent = DIRS[s.dir].name + (isPreset() ? '' : ', your version') + '. Tap to swap.'; $('#peek').textContent = $('#m-total').textContent = range(e.total);
    for (const c in MATS) $('#cur-' + c).textContent = MATS[c].o[s.mats[c]];
    $('#room-grid').className = 'room-grid n' + s.rooms.length; $('#room-grid').innerHTML = s.rooms.map(r => '<figure>' + IH.room(r, s) + '<figcaption>' + ROOMS[r].name + '</figcaption></figure>').join('');
    estimate(e); if (!sent) consult(); brief();
  }
  function estimate(e) {
    const one = s.type === 'refresh', furn = s.type === 'furnish', R = IH.db.rates;
    $('#f-level').hidden = one; $('#l-furnish').hidden = furn; $('#furnish').checked = s.furnish; $('#l-furnish span').textContent = one ? 'Add a furnishing budget you would spend yourself' : 'Include furnishings and styling';
    const pub = R.refresh[0] === 1500 && R.refresh[1] === 4000;
    $('#est-note').textContent = one ? (pub ? 'The design fee is the range Ingrain publishes for its Design Intensive, for most spaces. Any furnishing budget is a sample.' : 'Sample figures only.') + ' Ingrain confirms final scope and fees during consultation.' : 'Every figure below is a sample estimate. Finish level sets the range, not individual swatches. Ingrain Home Design Studio confirms final design scope and fees during consultation.';
    const word = s.type === 'furnish' ? 'furnishings' : s.type === 'remodel' ? 'construction and materials' : 'finishes and fixtures';
    const row = (n, a, sub) => '<tr' + (sub ? ' class="sub"' : '') + '><th scope="row">' + n + '</th><td>' + range(a) + '</td></tr>';
    let h = '<table class="est"><caption class="vh">Sample investment range</caption><tbody>' + '<tr id="r-fee"><th scope="row">' + (one ? 'Design Intensive fee' : 'Design fee') + '</th><td>' + range(e.fee) + '</td></tr>';
    if (!furn && !one) h += '<tr id="r-build"><th scope="row">' + word[0].toUpperCase() + word.slice(1) + '</th><td>' + range(e.build) + '</td></tr>';
    if (e.furnish[1]) h += '<tr id="r-furnish"><th scope="row">Furnishings</th><td>' + range(e.furnish) + '</td></tr>';
    if (!one) h += '<tr class="by"><th scope="row" colspan="2">By room, before the design fee</th></tr>' + s.rooms.map(r => row(ROOMS[r].name, IH.roomLine(s, R, r), 1)).join('');
    $('#est-table').innerHTML = h + totalRow(e) + '</tbody></table>';
    const w = e.weeks.reduce((a, b) => a + b, 0), from = start(), end = IH.phases(from, e.weeks)[3].to;
    $('#timeline').innerHTML = '<h3>About ' + w + ' weeks, start to finish</h3><p>If discovery begins ' + fmt(from, { month: 'long', day: 'numeric' }) + ', this sample schedule ends around ' + fmt(end, { month: 'long', year: 'numeric' }) + '.</p>' + bars(e.weeks, from) + '<dl class="does">' + IH.PHASES.map((p, i) => '<div><dt>' + p + '</dt><dd>' + DO[s.type][i] + '</dd></div>').join('') + '</dl>';
  }

  function calendar() {
    const now = IH.today(); month = month || start().slice(0, 7); const [y, m] = month.split('-').map(Number), first = new Date(y, m - 1, 1), n = new Date(y, m, 0).getDate(), max = IH.plus(now, 125).slice(0, 7); let h = '';
    for (let i = 0; i < first.getDay(); i++) h += '<span></span>';
    for (let d = 1; d <= n; d++) { const k = month + '-' + String(d).padStart(2, '0'), o = IH.open(k).length, on = slot && slot.date === k; h += '<button type="button" data-day="' + k + '"' + (o ? '' : ' disabled') + ' aria-pressed="' + !!on + '" aria-label="' + fmt(k, { weekday: 'long', month: 'long', day: 'numeric' }) + (o ? ', ' + o + ' open' : ', unavailable') + '">' + d + '</button>'; }
    return '<div class="cal"><div class="cal-h"><button type="button" data-mv="-1" aria-label="Previous month"' + (month <= now.slice(0, 7) ? ' disabled' : '') + '>&larr;</button><b>' + first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) + '</b><button type="button" data-mv="1" aria-label="Next month"' + (month >= max ? ' disabled' : '') + '>&rarr;</button></div><div class="dow" aria-hidden="true">' + ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(x => '<span>' + x + '</span>').join('') + '</div><div class="days">' + h + '</div></div>';
  }
  const slots = () => { if (!slot) return '<p class="hint">Choose a day, or leave this open and send your brief without one.</p>'; const d = slot.date, fri = IH.day(d).getDay() === 5; return '<p><b>' + fmt(d, { weekday: 'long', month: 'long', day: 'numeric' }) + '</b>' + (fri ? ' (Friday, by appointment)' : '') + '</p><div class="slots">' + IH.slotsFor(d).map(t => '<button type="button" data-time="' + t + '"' + (IH.taken(d, t) ? ' disabled' : '') + ' aria-pressed="' + (slot.time === t) + '">' + time(t) + (IH.taken(d, t) ? '<small>Booked</small>' : '') + '</button>').join('') + '</div><button type="button" class="link" id="clear-slot">Clear date</button>'; };
  function consult() {
    if (slot && !IH.open(slot.date).length) slot = null; else if (slot && slot.time && IH.taken(slot.date, slot.time)) slot.time = null;
    const b = $('#consult-body');
    if (!b.querySelector('form')) {
      b.innerHTML = '<form id="brief-form" novalidate><div class="when"><h3>Preferred date</h3><div id="cal"></div><div id="slots" aria-live="polite"></div><fieldset id="fmt"><legend>How would you like to meet?</legend><label class="check"><input type="radio" name="format" value="In person" checked><span>In person, near West Linn</span></label><label class="check"><input type="radio" name="format" value="Remote"><span>Remotely</span></label></fieldset></div><div class="who"><h3>About you</h3><div class="f2">' + field('name', 'Name', 'text', 'name', 1) + field('email', 'Email', 'email', 'email', 1) + field('phone', 'Phone', 'tel', 'tel') + field('place', 'Project city', 'text', 'address-level2', 1) + '</div><div class="fld"><label for="f-team">Your existing team</label><select id="f-team">' + TEAM.map(t => '<option>' + t + '</option>').join('') + '</select></div><div class="fld"><label for="f-notes">What are you hoping to change?</label><textarea id="f-notes" rows="4" maxlength="1200"></textarea></div>' + field('link', 'Pinterest or inspiration link', 'url', 'url') + '<div class="fld"><label for="f-photos">Inspiration photos, up to 3</label><input id="f-photos" type="file" accept="image/*" multiple><div id="thumbs" class="thumbs"></div></div><p class="err" id="form-err" role="alert"></p><div class="acts"><button class="btn" type="submit">Send design brief</button><button class="btn quiet" type="button" data-print>Print the brief</button></div><p class="hint">Demo only. Nothing is emailed, and your entries stay in this browser.</p></div></form>';
      b.querySelector('form').addEventListener('submit', submit); $('#f-photos').addEventListener('change', addPhotos);
    }
    $('#cal').innerHTML = calendar(); $('#slots').innerHTML = slots();
    const one = s.type === 'refresh'; $('#fmt').disabled = one; if (one) $('input[name=format][value=Remote]').checked = true; $('#fmt legend').textContent = one ? 'The Design Intensive is done remotely' : 'How would you like to meet?';
  }
  const field = (id, n, type, ac, req) => '<div class="fld"><label for="f-' + id + '">' + n + (req ? '' : ' <span>optional</span>') + '</label><input id="f-' + id + '" type="' + type + '" autocomplete="' + ac + '" maxlength="160"' + (req ? ' required' : '') + ' aria-describedby="e-' + id + '"><small class="err" id="e-' + id + '"></small></div>';
  const shrink = f => new Promise((ok, no) => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { const k = Math.min(1, 520 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .74)); }; i.onerror = () => { URL.revokeObjectURL(u); no(); }; i.src = u; });
  async function addPhotos(e) { const fs = [...e.target.files]; let bad = 0; for (const f of fs) { if (photos.length >= 3) { toast('Three photos is the limit.'); break; } try { photos.push(await shrink(f)); } catch { bad++; } } e.target.value = ''; if (bad) toast('That file could not be read as an image.'); thumbs(); }
  const thumbs = () => { $('#thumbs').innerHTML = photos.map((p, i) => '<button type="button" data-rm="' + i + '" aria-label="Remove photo ' + (i + 1) + '"><img src="' + p + '" alt=""></button>').join(''); };

  function submit(ev) {
    ev.preventDefault(); const v = id => $('#f-' + id).value.trim(), bad = {};
    if (v('name').length < 2) bad.name = 'Please add your name.'; if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email'))) bad.email = 'Please add a valid email address.'; if (v('phone') && v('phone').replace(/\D/g, '').length < 10) bad.phone = 'Please add all 10 digits.'; if (!v('place')) bad.place = 'Please add the project city.'; if (v('link') && !/^https?:\/\/\S+\.\S+/i.test(v('link'))) bad.link = 'Please paste a full link starting with https://';
    for (const id of ['name', 'email', 'phone', 'place', 'link']) { $('#e-' + id).textContent = bad[id] || ''; $('#f-' + id).setAttribute('aria-invalid', !!bad[id]); }
    let msg = ''; if (slot && !slot.time) msg = 'Pick a time for ' + fmt(slot.date) + ', or clear the date.'; else if (slot && !IH.open(slot.date).includes(slot.time)) { msg = 'That time was just booked. Please pick another.'; slot.time = null; consult(); }
    $('#form-err').textContent = msg; const k = Object.keys(bad)[0]; if (k) { $('#f-' + k).focus(); return; } if (msg) return;
    const lead = { id: IH.newId(), created: new Date().toISOString(), status: 'New Brief', name: v('name'), email: v('email'), phone: v('phone'), place: v('place'), team: v('team'), notes: v('notes'), link: v('link'), photos, studio: '', format: $('input[name=format]:checked').value, consult: slot ? { ...slot } : null, ...structuredClone(s), est: est() };
    IH.db.leads.unshift(lead); if (!IH.save()) { lead.photos = []; if (!IH.save()) { IH.db.leads.shift(); $('#form-err').textContent = 'This browser could not save the brief. Try turning off private browsing.'; return; } toast('Saved without the photos, because browser storage is full.'); }
    sent = lead; slot = null; photos = []; IH.tell();
    $('#consult-body').innerHTML = '<div class="sent" tabindex="-1"><div class="sent-art">' + IH.flatlay(lead, { still: 1 }) + '</div><div><h3>Your brief is in, ' + esc(lead.name.split(' ')[0]) + '</h3><p>Reference <strong id="ref">' + lead.id + '</strong></p><p>' + (lead.consult ? 'You asked for ' + fmt(lead.consult.date, { weekday: 'long', month: 'long', day: 'numeric' }) + ' at ' + time(lead.consult.time) + '. The time is held until the studio confirms.' : 'You left the date open, so the next step is finding a time.') + '</p><div class="acts"><button class="btn" type="button" data-print="' + lead.id + '">Print the brief</button><a class="btn quiet" href="#owner">See it in the owner dashboard</a><button class="link" type="button" id="again">Start another brief</button></div></div></div>';
    $('.sent').focus({ preventScroll: true }); $('#consult').scrollIntoView();
  }

  function briefHtml(l) {
    const e = l.est, ph = IH.phases(l.consult ? l.consult.date : l.created ? IH.iso(new Date(l.created)) : start(), e.weeks);
    return '<article class="sheet"><header><img src="assets/logo.png" alt="Ingrain Home Design Studio"><div><h1>Design discovery brief</h1><p>' + (l.id ? 'Reference ' + l.id : 'Draft, not yet sent') + '</p></div></header><div class="sheet-art">' + IH.flatlay(l, { still: 1 }) + '</div><div class="sheet-sw">' + Object.keys(MATS).map(c => '<div><i style="' + IH.swatchCss(c, l.mats[c]) + '"></i><b>' + MATS[c].name + '</b><span>' + MATS[c].o[l.mats[c]] + '</span></div>').join('') + '</div><div class="sheet-2"><section><h2>Project</h2><dl>' + [['Client', l.name], ['Contact', [l.email, l.phone].filter(Boolean).join(', ')], ['City', l.place], ['Type', TYPES[l.type].name], ['Rooms', l.rooms.map(r => ROOMS[r].name).join(', ')], ['Direction', DIRS[l.dir].name], ['Finish level', l.type === 'refresh' ? '' : LEVELS[l.level].name], ['Team', l.team], ['Consultation', l.consult ? fmt(l.consult.date) + ', ' + time(l.consult.time) + ' (' + l.format.toLowerCase() + ')' : 'Date open']].filter(q => q[1]).map(q => '<div><dt>' + q[0] + '</dt><dd>' + esc(q[1]) + '</dd></div>').join('') + '</dl></section><section><h2>Sample investment range</h2><dl>' + [['Design fee', e.fee], ['Construction and finishes', e.build], ['Furnishings', e.furnish], ['Sample total', e.total]].filter(q => q[1][1]).map(q => '<div><dt>' + q[0] + '</dt><dd>' + range(q[1]) + '</dd></div>').join('') + '</dl><h2>Sample timeline</h2><dl>' + ph.map(p => '<div><dt>' + p.name + '</dt><dd>' + p.weeks + (p.weeks === 1 ? ' week' : ' weeks') + ', from ' + fmt(p.from, { month: 'short', day: 'numeric', year: 'numeric' }) + '</dd></div>').join('') + '</dl></section></div>' + (l.notes ? '<section class="sheet-n"><h2>Notes</h2><p>' + esc(l.notes.length > 560 ? l.notes.slice(0, 560).replace(/\s+\S*$/, '') + '...' : l.notes) + '</p></section>' : '') + '<footer>Concept demo by Firline Works. ' + (l.type === 'refresh' ? 'The Design Intensive fee range is the one Ingrain publishes for most spaces, unless edited in this demo. ' : '') + 'Figures and dates are sample estimates. Ingrain Home Design Studio confirms final design scope and fees during consultation. hello@ingrainhomedesign.com</footer></article>';
  }
  const val = id => { const e = $('#f-' + id); return e ? e.value.trim() : ''; };
  const draft = () => ({ ...s, est: est(), consult: slot && slot.time ? slot : null, format: ($('input[name=format]:checked') || {}).value || 'In person', name: val('name'), email: val('email'), phone: val('phone'), place: val('place'), team: val('team'), notes: val('notes') });
  const brief = l => { $('#print').innerHTML = briefHtml(l || sent || draft()); };
  IH.print = async id => { brief(id && IH.db.leads.find(l => l.id === id)); await Promise.all([...$('#print').querySelectorAll('img')].map(i => i.decode().catch(() => 0))); await new Promise(r => setTimeout(r, 120)); print(); };

  document.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.print !== undefined) IH.print(t.dataset.print);
    else if (t.dataset.day && t.closest('#cal')) { slot = { date: t.dataset.day, time: null }; consult(); estimate(est()); $('#cal [data-day="' + slot.date + '"]').focus(); }
    else if (t.dataset.time && t.closest('#slots')) { slot.time = t.dataset.time; $('#form-err').textContent = ''; consult(); $('#slots [data-time="' + slot.time + '"]').focus(); }
    else if (t.dataset.mv && t.closest('#cal')) { const d = IH.day(month + '-01'); d.setMonth(d.getMonth() + +t.dataset.mv); month = IH.iso(d).slice(0, 7); const mv = t.dataset.mv; consult(); $('#cal [data-mv="' + mv + '"]').focus(); }
    else if (t.id === 'clear-slot') { slot = null; consult(); estimate(est()); } else if (t.dataset.rm) { photos.splice(+t.dataset.rm, 1); thumbs(); }
    else if (t.id === 'again') { sent = null; $('#consult-body').innerHTML = ''; month = null; render(); $('#board').scrollIntoView(); }
  });
  let last;
  function route() { const own = location.hash === '#owner'; $('#customer').hidden = own; $('#owner').hidden = !own; $('.site').hidden = own; document.body.classList.toggle('is-owner', own); $('#to-owner').toggleAttribute('aria-current', own); $('#to-customer').toggleAttribute('aria-current', !own); if (own) { IH.owner(); scrollTo({ top: 0, behavior: 'instant' }); } else if (last) { render(); const t = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); } last = own; }
  build(); roomInputs(); addEventListener('hashchange', route); document.addEventListener('DOMContentLoaded', () => { render(); route(); });
  IH.onChange(() => { if (location.hash !== '#owner') render(); }); addEventListener('beforeprint', () => { if (!$('#print').innerHTML) brief(); });
})();
