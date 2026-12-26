(function () {
  'use strict';
  const C = window.CLR, H = window.CLRHouse, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const PKEY = 'clr-roofing-plan-v1', form = $('#plan'), req = $('#req');
  let plan = Object.assign({}, C.DEFAULT_PLAN), yaw = 34, est, photos = [], pick = { date: null, win: null }, week = 0, lastLead = null;
  try { const s = JSON.parse(localStorage.getItem(PKEY)); if (s) Object.keys(plan).forEach((k) => { if (typeof s[k] === typeof plan[k]) plan[k] = s[k]; }); } catch (e) { /* start fresh */ }

  const radio = (name, v, inner, cls) => '<label class="' + (cls || '') + '"><input type="radio" name="' + name + '" value="' + v + '"><span>' + inner + '</span></label>';
  const tri = (p) => { return '<svg viewBox="0 0 60 28" aria-hidden="true"><path d="M4 26L30 ' + (26 - 26 * p / 12 * .92) + 'L56 26" fill="none" stroke="currentColor" stroke-width="3"/></svg>'; };
  const SHP = { simple: 'M8 22L18 6H52L44 22ZM44 22L52 6L58 22', hip: 'M4 22L18 6H42L56 22ZM18 22L26 13L34 22', complex: 'M4 22L14 5H48L56 22ZM15 18V14L19 10L23 14V18M33 18V14L37 10L41 14V18' };
  $('#fService').innerHTML = Object.entries(C.SERVICES).map(([k, s]) => radio('service', k, s.name)).join('');
  $('#fIssue').innerHTML = Object.entries(C.ISSUES).map(([k, s]) => radio('issue', k, s)).join('');
  $('#fStories').innerHTML = ['1', '1.5', '2', '3'].map((k) => radio('stories', k, k)).join('');
  $('#fPitch').innerHTML = Object.entries(C.PITCHES).map(([k, s]) => radio('pitch', k, tri(+k) + '<b>' + k + '/12</b>' + s)).join('');
  $('#fShape').innerHTML = Object.entries(C.SHAPES).map(([k, s]) => radio('shape', k, '<svg viewBox="0 0 60 28" aria-hidden="true"><path d="' + SHP[k] + '" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></svg>' + s)).join('');
  $('#fMaterial').innerHTML = Object.entries(C.MATERIALS).map(([k, m]) => radio('material', k, '<b>' + m.name + '</b><small>' + m.note + '</small><em data-sq="' + k + '"></em>')).join('');
  $('#fLayers').innerHTML = [['0', 'None'], ['1', '1 layer'], ['2', '2 layers']].map(([k, t]) => radio('layers', k, t)).join('');
  $('#fSkyMode').innerHTML = radio('skyMode', 'flash', 'Reflash') + radio('skyMode', 'replace', 'Replace');

  /* Keeps job and material compatible: TPO is only for flat roofs, and the reverse. */
  function settle(changed) {
    if (changed === 'service') {
      if (plan.service === 'flat') plan.material = 'tpo';
      if (plan.service === 'metal') plan.material = 'metal';
      if (plan.service === 'replace') plan.material = ['tpo', 'metal'].includes(plan.material) ? 'arch' : plan.material;
    }
    if (changed === 'material' && plan.service !== 'repair') {
      if (plan.material === 'tpo') plan.service = 'flat';
      else if (plan.material === 'metal') plan.service = plan.service === 'replace' ? 'replace' : 'metal';
      else plan.service = 'replace';
    }
  }

  let swKind = '';
  function swatches() {
    const flat = C.isFlat(plan), set = flat ? C.TPO_COLORS : C.COLORS, kind = flat ? 'tpoColor' : 'color';
    if (kind !== swKind) { $('#fColor').innerHTML = Object.entries(set).map(([k, c]) => '<label class="sw"><input type="radio" name="' + kind + '" value="' + k + '"><i style="background:' + c.hex + '"></i><span>' + c.name + '</span></label>').join(''); swKind = kind; }
  }
  function drawScene() {
    const el = $('#draw'), w = el.clientWidth, h = el.clientHeight; if (!w) return;
    const small = w < 560;
    $('#scene').innerHTML = H.scene(plan, { w, h, yaw, fs: small ? 13 : 15, pad: small ? [44, 22, 14, 18] : [64, 54, 44, 44] });
  }
  function render() {
    const flat = C.isFlat(plan), r = C.db.rates, repair = plan.service === 'repair';
    est = C.estimate(plan, r); swatches();
    $$('input', form).forEach((i) => { if (i.id === 'footNum') { if (document.activeElement !== i) i.value = plan.footprint; } else if (i.type === 'radio') i.checked = String(plan[i.name]) === i.value; else if (i.type === 'checkbox') i.checked = !!plan[i.name]; else i.value = plan[i.name]; });
    $$('input[type=range]', form).forEach((i) => i.style.setProperty('--p', (i.value - i.min) / (i.max - i.min) * 100 + '%'));
    $('#footprint').setAttribute('aria-valuetext', C.num(plan.footprint) + ' square feet');
    $('#repairBox').hidden = !repair; $('#slopeBox').hidden = flat; $('#flatNote').hidden = !flat; $('#ridgeRow').hidden = flat;
    $('#matLegend').textContent = repair ? 'Existing roof' : 'Material';
    $('#repairOut').textContent = plan.repairArea + ' sq ft';
    $('#colorName').textContent = C.colorOf(plan).name;
    $$('[data-sq]').forEach((e) => { e.textContent = C.money(r['sq_' + e.dataset.sq]) + ' / square'; });
    const g = C.dims(plan), P = { tarp: r.tarp, cricket: r.cricket, gutters: g.gutterFt * r.gutter, ridge: g.ridgeFt * r.ridge };
    $$('[data-price]').forEach((e) => { e.textContent = C.money(P[e.dataset.price]); });
    $('#gutHint').textContent = g.gutterFt + ' ft of eaves'; $('#ridgeHint').textContent = g.ridgeFt + ' ft of ridge';
    $('#skyN').textContent = plan.skylights; $('#skyDn').disabled = plan.skylights < 1; $('#skyUp').disabled = plan.skylights > 3; $('#fSkyMode').hidden = !plan.skylights;
    $('#layerHint').textContent = plan.layers === '0' ? 'New construction, or going over what is there.' : 'Priced on the actual roof surface at ' + C.money(r.tear) + ' per layer per square.';
    const deg = Math.atan((flat ? .25 : +plan.pitch) / 12) * 180 / Math.PI;
    $('#pitchText').innerHTML = '<b>' + deg.toFixed(1) + '°</b> ' + (flat ? 'low slope' : 'slope, ' + est.slope.toFixed(3) + '× the flat area');
    $('#area').textContent = C.num(Math.round(est.roofSq * 100)) + ' sq ft';
    $('#squares').textContent = C.num(est.squares); $('#days').textContent = C.num(est.days);
    $('#price').textContent = $('#price2').textContent = C.range(est);
    $('#lines').innerHTML = est.lines.map((l) => '<tr data-k="' + l.k + '"><th scope="row">' + l.label + '</th><td>' + C.money(l.v) + '</td></tr>').join('');
    $('#mid').textContent = C.money(est.mid);
    $$('[data-section]').forEach((e) => { e.innerHTML = H.section(plan); });
    drawScene();
    try { localStorage.setItem(PKEY, JSON.stringify(plan)); } catch (e) { /* the plan just won't survive a reload */ }
  }

  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('input', (e) => {
    const i = e.target;
    if (i.id === 'footNum') { const v = +i.value; if (v >= 800 && v <= 5000) { plan.footprint = Math.round(v); render(); } return; }
    if (!(i.name in plan)) return;
    plan[i.name] = i.type === 'checkbox' ? i.checked : i.type === 'range' ? +i.value : i.value;
    settle(i.name); render();
  });
  $('#footNum').addEventListener('blur', (e) => { const v = Math.round(+e.target.value) || plan.footprint; plan.footprint = Math.min(5000, Math.max(800, v)); render(); e.target.value = plan.footprint; });
  $('#footNum').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
  $('#skyUp').onclick = () => { plan.skylights = Math.min(4, plan.skylights + 1); render(); };
  $('#skyDn').onclick = () => { plan.skylights = Math.max(0, plan.skylights - 1); render(); };

  /* Turn the house by dragging it, or with the arrows. */
  const turn = (d) => { yaw = Math.max(12, Math.min(62, yaw + d)); drawScene(); $('#turnL').disabled = yaw <= 12; $('#turnR').disabled = yaw >= 62; };
  $('#turnL').onclick = () => turn(-10); $('#turnR').onclick = () => turn(10);
  let drag = null; const dr = $('#scene');
  dr.addEventListener('pointerdown', (e) => { drag = e.clientX; dr.setPointerCapture(e.pointerId); });
  dr.addEventListener('pointermove', (e) => { if (drag == null) return; const d = e.clientX - drag; if (Math.abs(d) > 2) { drag = e.clientX; turn(d * .18); } });
  ['pointerup', 'pointercancel'].forEach((t) => dr.addEventListener(t, () => { drag = null; }));
  new ResizeObserver(() => drawScene()).observe($('#draw'));
  $('#toRequest').onclick = (e) => { e.preventDefault(); $('#request').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); $('#request').focus({ preventScroll: true }); };

  /* Inspection calendar */
  function monday() { let s = C.addDays(C.today(), 1); while (C.date(s).getDay() !== 1) s = C.addDays(s, -1); return s; }
  function calendar() {
    if (pick.date && pick.win && !C.slotOpen(pick.date, pick.win)) pick.win = null;
    const start = C.addDays(monday(), week * 7); let h = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => '<span class="dow">' + d + '</span>').join('');
    for (let w = 0; w < 3; w++) for (let d = 0; d < 6; d++) {
      const s = C.addDays(start, w * 7 + d), n = C.WINDOWS.filter((x) => C.slotOpen(s, x.id)).length, dt = C.date(s);
      h += '<button type="button" data-d="' + s + '" ' + (n ? '' : 'disabled ') + 'aria-pressed="' + (pick.date === s) + '" aria-label="' + C.fmtDate(s, { weekday: 'long', month: 'long', day: 'numeric' }) + ', ' + (n ? n + ' open' : 'unavailable') + '"><b>' + (dt.getDate() === 1 || (!w && !d) ? dt.toLocaleDateString('en-US', { month: 'short' }) + ' ' : '') + dt.getDate() + '</b><small>' + (n ? n + ' open' : s <= C.today() ? '' : C.isClosed(s) ? 'Closed' : 'Full') + '</small></button>';
    }
    $('#cal').innerHTML = h; $('#calPrev').disabled = week === 0; $('#calNext').disabled = week >= 9;
    $('#winLab').textContent = pick.date ? 'Time on ' + C.fmtDate(pick.date) : 'Time, after you pick a day';
    $('#wins').innerHTML = C.WINDOWS.map((w) => '<label><input type="radio" name="win" value="' + w.id + '"' + (pick.date && C.slotOpen(pick.date, w.id) ? '' : ' disabled' + (pick.date ? ' data-taken' : '')) + (pick.win === w.id ? ' checked' : '') + '><span>' + w.t + '</span></label>').join('');
  }
  $('#cal').onclick = (e) => { const b = e.target.closest('[data-d]'); if (!b) return; pick.date = b.dataset.d; calendar(); $('[data-d="' + pick.date + '"]').focus(); };
  $('#wins').onchange = (e) => { pick.win = e.target.value; err('slot'); };
  $('#calPrev').onclick = () => { week = Math.max(0, week - 3); calendar(); }; $('#calNext').onclick = () => { week += 3; calendar(); };

  /* Photos are shrunk in the browser so they fit in demo storage. */
  async function shrink(file) {
    const url = URL.createObjectURL(file);
    try { const im = new Image(); im.src = url; await im.decode(); const k = Math.min(1, 900 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, im.naturalWidth * k); c.height = Math.max(1, im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .72); } finally { URL.revokeObjectURL(url); }
  }
  $('#photos').onchange = async (e) => {
    const files = [...e.target.files]; e.target.value = ''; let bad = 0; const over = photos.length + files.length > 4;
    for (const f of files.slice(0, 4 - photos.length)) try { photos.push(await shrink(f)); } catch (x) { bad++; }
    $('#phNote').textContent = bad ? 'One of those files is not a photo we can open. Try a JPG or PNG.' : over ? 'Four is the limit, so the first ' + photos.length + ' were kept.' : photos.length + ' of 4 added.'; thumbs();
  };
  function thumbs() { $('#thumbs').innerHTML = photos.map((s, i) => '<div><img src="' + s + '" alt="Roof photo ' + (i + 1) + '"><button type="button" data-x="' + i + '" aria-label="Remove photo ' + (i + 1) + '">×</button></div>').join(''); }
  $('#thumbs').onclick = (e) => { const b = e.target.closest('[data-x]'); if (b) { photos.splice(+b.dataset.x, 1); $('#phNote').textContent = photos.length + ' of 4 added.'; thumbs(); } };

  function err(k, m) { const e = $('#e-' + k), i = $('#' + k); e.hidden = !m; e.textContent = m || ''; if (i && i.matches('input')) { i.setAttribute('aria-invalid', !!m); if (m) i.setAttribute('aria-describedby', 'e-' + k); else i.removeAttribute('aria-describedby'); } return !!m; }
  const RULES = {
    name: (v) => v.length < 2 && 'Enter your name.', phone: (v) => { const n = v.replace(/\D/g, ''); return (n.length < 10 || n.length > 11) && 'Enter a 10-digit phone number.'; },
    email: (v) => !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && 'Enter an email like name@example.com.', address: (v) => v.length < 4 && 'Enter the street address of the roof.', city: (v) => v.length < 2 && 'Enter the city.', zip: (v) => !/^\d{5}(-\d{4})?$/.test(v) && 'Enter a 5-digit ZIP.'
  };
  req.addEventListener('focusout', (e) => { const k = e.target.name; if (RULES[k] && e.target.value) err(k, RULES[k](e.target.value.trim())); });
  req.addEventListener('input', (e) => { const k = e.target.name; if (RULES[k] && !$('#e-' + k).hidden) err(k, RULES[k](e.target.value.trim())); });
  req.addEventListener('submit', (e) => {
    e.preventDefault(); const v = {}; let first = null; err('send');
    if (err('slot', !pick.date ? 'Pick a day for the inspection.' : !pick.win ? 'Pick a time.' : '')) first = $('#cal button:not(:disabled)');
    Object.keys(RULES).forEach((k) => { v[k] = req.elements[k].value.trim(); if (err(k, RULES[k](v[k])) && !first) first = req.elements[k]; });
    if (first) { first.focus(); return; }
    const res = C.submit(Object.assign(v, { notes: req.elements.notes.value.trim(), insurance: req.elements.insurance.checked, photos: photos.slice(), plan: Object.assign({}, plan), insp: { date: pick.date, win: pick.win } }));
    if (res.error === 'slot') { err('slot', 'That time was just taken. Pick another.'); calendar(); return; }
    if (res.error) { err('send', 'This browser is out of demo storage. Remove a photo and send again.'); return; }
    lastLead = res.lead; const l = res.lead, w = C.WINDOWS.find((x) => x.id === l.insp.win);
    $('#done').innerHTML = '<h2>Request received</h2><p class="ref">' + l.id + '</p><p>' + C.esc(l.name.split(' ')[0]) + ', your inspection is requested for <b>' + C.fmtDate(l.insp.date, { weekday: 'long', month: 'long', day: 'numeric' }) + ', ' + w.t + '</b>. CLR Roofing confirms the time, inspects the roof and then writes the final bid.</p><p>Sample range: <b>' + C.range(l.est) + '</b></p><div class="acts"><button type="button" class="btn" id="donePrint">Print the brief</button><a class="btn line" href="#owner" id="doneOwner">See it in the owner view</a><button type="button" class="link" id="again">Plan another roof</button></div><p class="fine">This is a demo. Nothing was sent to CLR Roofing.</p>';
    req.hidden = true; $('#done').hidden = false; $('#done').focus();
    $('#donePrint').onclick = () => brief(lastLead);
    $('#again').onclick = () => { req.reset(); photos = []; thumbs(); $('#phNote').textContent = 'Up to 4. Ground-level shots are fine.'; pick = { date: null, win: null }; req.hidden = false; $('#done').hidden = true; calendar(); scrollTo(0, 0); };
  });

  /* One-page brief, used by both views. */
  function specs(p, e) {
    const flat = C.isFlat(p), rep = p.service === 'repair';
    return [['Job', C.SERVICES[p.service].name], rep && ['Problem', C.ISSUES[p.issue] + ', ' + p.repairArea + ' sq ft'], ['Footprint', C.num(p.footprint) + ' sq ft, ' + p.stories + (p.stories === '1' ? ' story' : ' stories')], ['Roof', flat ? 'Low slope, about ¼ in per ft' : C.SHAPES[p.shape] + ', ' + p.pitch + '/12 pitch'], [rep ? 'Existing roof' : 'Material', C.MATERIALS[p.material].name], ['Color', C.colorOf(p).name], ['Tear-off', p.layers === '0' ? 'None' : p.layers + (p.layers === '1' ? ' layer' : ' layers')], ['Roof surface', C.num(Math.round(e.roofSq * 100)) + ' sq ft'], ['Squares', C.num(e.squares) + ' with ' + e.waste + '% waste'], ['Crew days', C.num(e.days)]].filter(Boolean);
  }
  function brief(l) {
    const p = l ? l.plan : plan, e = l ? l.est : est, w = l && l.insp && C.WINDOWS.find((x) => x.id === l.insp.win);
    $('#brief').innerHTML = '<header><img src="assets/clr-logo.png" alt="CLR Roofing LLC"><div><h1>Roof Estimate Brief</h1><p>' + (l ? l.id + ', ' : '') + C.fmtDate(C.today(), { month: 'long', day: 'numeric', year: 'numeric' }) + '</p></div></header>' + H.scene(p, { w: 720, h: 270, pad: [44, 40, 22, 40], fs: 13 }) +
      '<div class="b2"><dl>' + specs(p, e).map((s) => '<div><dt>' + s[0] + '</dt><dd>' + s[1] + '</dd></div>').join('') + '</dl><div><table>' + e.lines.map((x) => '<tr><th>' + x.label + '</th><td>' + C.money(x.v) + '</td></tr>').join('') + '<tr class="t"><th>Midpoint</th><td>' + C.money(e.mid) + '</td></tr></table><p class="bp">' + C.range(e) + '</p><p>Sample estimate</p></div></div>' +
      (l ? '<div class="who"><p><b>' + C.esc(l.name) + '</b><br>' + C.esc(l.address) + ', ' + C.esc(l.city) + ' ' + C.esc(l.zip) + '<br>' + C.esc(l.phone) + ', ' + C.esc(l.email) + '</p>' + (w ? '<p><b>Inspection requested</b><br>' + C.fmtDate(l.insp.date, { weekday: 'long', month: 'long', day: 'numeric' }) + '<br>' + w.t + '</p>' : '') + '</div>' : '') +
      '<footer>Sample prices for demonstration, not a bid or CLR Roofing pricing. The final bid follows an on-site roof inspection by CLR Roofing LLC. 601 Dolash Ct., Newberg, Oregon. (971) 412-1515. info@clrroofingllc.com. CCB# 225991.</footer>';
    const im = $('#brief img'); (im.complete ? Promise.resolve() : im.decode().catch(() => {})).then(() => window.print());
  }
  $('#printBtn').onclick = () => brief(null);
  window.CLRBrief = { print: brief, specs };

  function route() {
    const own = location.hash === '#owner', was = document.body.dataset.view; document.body.dataset.view = own ? 'owner' : 'customer';
    $('#customer').hidden = own; $('#owner').hidden = !own;
    $$('[data-nav]').forEach((a) => a.dataset.nav === (own ? 'owner' : 'customer') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    document.title = (own ? 'Owner view' : 'Plan your roof') + ' | CLR Roofing LLC, Newberg OR';
    if (was && was !== document.body.dataset.view) scrollTo(0, 0);
    if (own) window.CLROwner.show(); else { render(); calendar(); }
  }
  addEventListener('hashchange', route);
  function badge() { const n = C.db.leads.filter((l) => l.status === 'New Lead').length, b = $('#newCount'); b.hidden = !n; b.textContent = n; b.setAttribute('aria-label', n + ' new'); }
  C.onChange(() => { badge(); if (document.body.dataset.view === 'customer') { render(); calendar(); } });
  addEventListener('DOMContentLoaded', () => { badge(); route(); turn(0); });
})();
