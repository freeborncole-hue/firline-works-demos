/* Customer planner */
(function () {
  'use strict';
  const T = window.TFC, $ = (s) => document.querySelector(s), e = T.esc;
  let cfg = T.getDraft(), rates = T.getRates(), calc, sel = cfg.runs[0].id, theta = 22, yardOut, drag = null, shownH = cfg.height, raf = 0;
  let pick = { date: '', window: '' }, lastLead = null;
  const still = matchMedia('(prefers-reduced-motion: reduce)'), small = matchMedia('(max-width: 860px)');

  const say = (el, msg) => { el.textContent = msg || ''; el.hidden = !msg; };

  /* ---------- stage ---------- */
  function drawElev() {
    const w = $('#elev'); if (!w.clientWidth) return;
    const h = small.matches ? 212 : 352, band = small.matches ? 26 : 32;
    const left = w.scrollLeft, k = (h - band - 26) / 13;
    w.innerHTML = T.elevation(cfg, calc, { k, H: shownH, height: h, width: w.clientWidth, sel, band }).svg;
    w.scrollLeft = left; w._k = k;
    const more = w.scrollWidth > w.clientWidth + 4;
    $('.nudge').hidden = !more;
  }
  function drawYard() {
    const b = $('#yard'); if (!b.clientWidth) return;
    yardOut = T.yard(cfg, calc, { w: b.clientWidth, h: b.clientHeight, theta, sel, handles: true, fit: drag && drag.fit });
    b.innerHTML = yardOut.svg; $('#oldKey').hidden = !cfg.tearout;
  }
  function tweenHeight() {
    cancelAnimationFrame(raf);
    if (still.matches || shownH === cfg.height) { shownH = cfg.height; return; }
    const from = shownH, to = cfg.height, t0 = performance.now();
    const step = (t) => { const p = Math.min(1, Math.max(0, t - t0) / 260), q = 1 - Math.pow(1 - p, 3); shownH = p >= 1 ? to : from + (to - from) * q; drawElev(); if (p < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  }
  function showRun(id, move) {
    sel = id; let s = 0; for (const r of cfg.runs) { if (r.id === id) break; s += r.ft; }
    if (move) { const w = $('#elev'), run = cfg.runs.find((r) => r.id === id); const x0 = (w.scrollWidth - calc.total * w._k) / 2, mid = x0 + (s + run.ft / 2) * w._k; w.scrollTo({ left: mid - w.clientWidth / 2, behavior: still.matches ? 'auto' : 'smooth' }); }
    document.querySelectorAll('.run').forEach((x) => x.classList.toggle('on', x.dataset.id === id));
  }

  /* ---------- live numbers ---------- */
  function live() {
    calc = T.calc(cfg, rates); T.setDraft(cfg);
    drawElev(); drawYard();
    $('#totalFt').textContent = calc.total + ' ft';
    $('#price').textContent = T.range(calc); $('#mPrice').textContent = T.range(calc);
    $('#lines').innerHTML = calc.lines.map((l) => '<tr data-k="' + l.k + '"><th scope="row">' + e(l.label) + '</th><td>' + T.money(l.amt) + '</td></tr>').join('') + '<tr class="mid"><th scope="row">Midpoint, range is ±' + rates.spreadPct + '%</th><td>' + T.money(calc.mid) + '</td></tr>';
    $('#takeoff').innerHTML = calc.mats.map((m) => '<tr><th scope="row">' + m.label + '</th><td><b>' + m.qty.toLocaleString('en-US') + '</b> ' + m.unit + '</td></tr>').join('');
    $('#takeNote').textContent = calc.fenceFt + ' ft of fence after ' + calc.gateFt + ' ft of gate openings. Posts sit ' + T.STYLES[cfg.style].span + ' ft apart or closer. Boards include 5% waste.';
    if (!/^(cedar|horizontal)$/.test(cfg.style)) $('#takeNote').textContent = $('#takeNote').textContent.replace(' Boards include 5% waste.', '');
    $('#footNote').textContent = cfg.concrete ? calc.bags + ' bags, ' + calc.footL.depth * 12 + ' in deep, gate posts ' + calc.footG.depth * 12 + ' in' : 'Off: posts set in compacted gravel';
    $('#preview').innerHTML = T.sheetHTML(cfg, calc, calc, null);
  }

  /* ---------- controls ---------- */
  function choices() {
    const st = T.STYLES[cfg.style];
    $('#styles').innerHTML = T.STYLE_IDS.map((id) => '<button type="button" role="radio" class="style" data-style="' + id + '" aria-checked="' + (id === cfg.style) + '" tabindex="' + (id === cfg.style ? 0 : -1) + '">' + T.swatch(id, 150, 84) + '<b>' + T.STYLES[id].name + '</b><small>' + T.STYLES[id].note + '</small></button>').join('');
    $('#heights').innerHTML = T.HEIGHTS.map((h) => '<button type="button" role="radio" data-h="' + h + '" aria-checked="' + (h === cfg.height) + '"' + (st.heights.includes(h) ? '' : ' disabled') + '>' + h + ' ft</button>').join('');
    say($('#heightNote'), cfg.style === 'rail' ? 'Post and rail comes in 4 ft and 5 ft.' : cfg.height === 8 ? 'Fences over 7 ft often need a permit. Check with your city before work starts.' : '');
    document.querySelectorAll('#grade button').forEach((b) => b.setAttribute('aria-checked', String(!!+b.dataset.v === cfg.slope)));
    $('#tTear').checked = cfg.tearout; $('#tConc').checked = cfg.concrete;
    const s = $('#tStain'); s.disabled = !st.wood; s.checked = !!(cfg.stain && st.wood);
    $('#stainNote').textContent = st.wood ? 'Both sides' : 'Not needed for ' + st.name.toLowerCase();
    const t = $('#tones'); t.hidden = !s.checked;
    t.innerHTML = Object.keys(T.STAINS).map((k) => '<button type="button" role="radio" data-tone="' + k + '" aria-checked="' + (cfg.stainTone === k) + '"><i class="' + k + '"></i>' + T.STAINS[k] + '</button>').join('');
  }
  function runs() {
    $('#runs').innerHTML = cfg.runs.map((r, i) => '<div class="run' + (r.id === sel ? ' on' : '') + '" data-id="' + r.id + '">' +
      '<input class="nm" value="' + e(r.name) + '" maxlength="24" aria-label="Name of run ' + (i + 1) + '">' +
      '<div class="step"><button type="button" data-d="-1" aria-label="Shorten ' + e(r.name) + '">−</button><input class="ft" inputmode="numeric" value="' + r.ft + '" aria-label="Length of ' + e(r.name) + ' in feet"><span>ft</span><button type="button" data-d="1" aria-label="Lengthen ' + e(r.name) + '">+</button></div>' +
      '<select class="tn" aria-label="Direction of ' + e(r.name) + '"' + (i ? '' : ' disabled') + '>' + (i ? [['R', 'Turns right'], ['S', 'Goes straight'], ['L', 'Turns left']].map((o) => '<option value="' + o[0] + '"' + (r.turn === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') : '<option>Starts at the house</option>') + '</select>' +
      '<button type="button" class="rm" aria-label="Remove ' + e(r.name) + '"' + (cfg.runs.length < 2 ? ' disabled' : '') + '>Remove</button></div>').join('');
    $('#addRun').disabled = cfg.runs.length >= T.MAX_RUNS;
  }
  function gates() {
    $('#gates').innerHTML = cfg.gates.length ? cfg.gates.map((g) => '<div class="gate" data-id="' + g.id + '"><b>' + T.GATES[g.type].name + '</b>' +
      (g.type === 'custom' ? '<label class="gw"><input inputmode="numeric" value="' + g.width + '" aria-label="Gate width in feet"> ft wide</label>' : '<span class="gw">' + g.width + ' ft wide</span>') +
      '<select class="gr" aria-label="Gate run">' + cfg.runs.map((r) => '<option value="' + r.id + '"' + (r.id === g.run ? ' selected' : '') + '>' + e(r.name || 'Run') + '</option>').join('') + '</select>' +
      '<select class="gp" aria-label="Gate position">' + [[0, 'Near the start'], [0.5, 'In the middle'], [1, 'Near the end']].map((o) => '<option value="' + o[0] + '"' + (o[0] === g.pos ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>' +
      '<button type="button" class="rm" aria-label="Remove gate">Remove</button></div>').join('') : '<p class="note">No gates yet.</p>';
  }
  function all() { choices(); runs(); gates(); live(); }

  const setFt = (r, v) => { r.ft = Math.max(T.minRun(cfg, r.id), Math.min(T.MAX_RUN, Math.round(v) || 0)); };

  /* ---------- events ---------- */
  $('#styles').addEventListener('click', (ev) => { const b = ev.target.closest('[data-style]'); if (!b) return; cfg.style = b.dataset.style; const hs = T.STYLES[cfg.style].heights; if (!hs.includes(cfg.height)) cfg.height = hs[hs.length - 1]; choices(); tweenHeight(); live(); $('#styles [aria-checked=true]').focus({ preventScroll: true }); });
  $('#heights').addEventListener('click', (ev) => { const b = ev.target.closest('[data-h]'); if (!b || b.disabled) return; cfg.height = +b.dataset.h; choices(); tweenHeight(); live(); $('#heights [aria-checked=true]').focus({ preventScroll: true }); });
  document.addEventListener('keydown', (ev) => {
    const b = ev.target.closest && ev.target.closest('#customer [role=radio]'); if (!b) return;
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key]; if (!d) return;
    ev.preventDefault(); const l = [...b.parentElement.querySelectorAll('[role=radio]:not(:disabled)')], n = l[(l.indexOf(b) + d + l.length) % l.length]; n.focus({ preventScroll: true }); n.click();
  });
  $('#grade').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; cfg.slope = !!+b.dataset.v; choices(); live(); });
  $('#tTear').addEventListener('change', (ev) => { cfg.tearout = ev.target.checked; live(); });
  $('#tConc').addEventListener('change', (ev) => { cfg.concrete = ev.target.checked; live(); });
  $('#tStain').addEventListener('change', (ev) => { cfg.stain = ev.target.checked; choices(); live(); });
  $('#tones').addEventListener('click', (ev) => { const b = ev.target.closest('[data-tone]'); if (!b) return; cfg.stainTone = b.dataset.tone; choices(); live(); });

  const R = $('#runs'), runOf = (t) => cfg.runs.find((r) => r.id === t.closest('.run').dataset.id);
  R.addEventListener('focusin', (ev) => { const row = ev.target.closest('.run'); if (row && row.dataset.id !== sel) { showRun(row.dataset.id, true); drawElev(); drawYard(); } });
  R.addEventListener('input', (ev) => {
    const r = runOf(ev.target); if (ev.target.classList.contains('nm')) { r.name = ev.target.value; gates(); live(); }
    if (ev.target.classList.contains('ft')) { const v = parseInt(ev.target.value, 10); if (v >= T.minRun(cfg, r.id) && v <= T.MAX_RUN) { r.ft = v; say($('#runErr')); live(); } }
  });
  R.addEventListener('change', (ev) => {
    const r = runOf(ev.target);
    if (ev.target.classList.contains('nm') && !r.name.trim()) { r.name = 'Run ' + (cfg.runs.indexOf(r) + 1); ev.target.value = r.name; gates(); live(); }
    if (ev.target.classList.contains('tn')) { r.turn = ev.target.value; live(); }
    if (ev.target.classList.contains('ft')) {
      const v = parseInt(ev.target.value, 10), min = T.minRun(cfg, r.id);
      if (!(v >= min && v <= T.MAX_RUN)) say($('#runErr'), v > T.MAX_RUN ? 'Runs go up to ' + T.MAX_RUN + ' ft here. Add another run for the rest.' : r.name + ' needs at least ' + min + ' ft' + (min > 4 ? ' to fit its gates.' : '.')); else say($('#runErr'));
      if (!isNaN(v)) setFt(r, v); ev.target.value = r.ft; live();
    }
  });
  R.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return; const r = runOf(b);
    if (b.dataset.d) { setFt(r, r.ft + +b.dataset.d); b.parentElement.querySelector('.ft').value = r.ft; say($('#runErr')); live(); }
    if (b.classList.contains('rm')) { cfg.gates = cfg.gates.filter((g) => g.run !== r.id); cfg.runs = cfg.runs.filter((x) => x !== r); if (sel === r.id) sel = cfg.runs[0].id; say($('#runErr')); all(); }
  });
  $('#addRun').addEventListener('click', () => { const id = T.uid(), n = cfg.runs.length; cfg.runs.push({ id, name: n === 3 ? 'Front return' : 'Run ' + (n + 1), ft: 12, turn: 'R' }); runs(); gates(); live(); showRun(id, true); drawElev(); drawYard(); });

  const roomFor = (w, skip) => { const pref = cfg.runs.find((r) => r.id === sel), l = [pref].concat(cfg.runs).filter(Boolean); return l.find((r) => r.ft - T.gateFt(cfg, r.id) + (skip && skip.run === r.id ? skip.width : 0) >= w + 2); };
  document.querySelector('.adders').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-gate]'); if (!b) return; const d = T.GATES[b.dataset.gate], r = roomFor(d.width);
    if (!r) return say($('#gateErr'), 'No run has room for a ' + d.width + ' ft gate. Lengthen a run first.');
    say($('#gateErr')); cfg.gates.push({ id: T.uid(), type: b.dataset.gate, width: d.width, run: r.id, pos: 0.5 }); gates(); live(); showRun(r.id, true); drawElev(); drawYard();
  });
  const G = $('#gates'), gOf = (t) => cfg.gates.find((g) => g.id === t.closest('.gate').dataset.id);
  G.addEventListener('change', (ev) => {
    const g = gOf(ev.target), t = ev.target;
    const free = (r) => r.ft - cfg.gates.filter((x) => x.run === r.id && x !== g).reduce((a, x) => a + x.width, 0) - 2;
    if (t.classList.contains('gp')) g.pos = +t.value;
    if (t.classList.contains('gr')) { const r = cfg.runs.find((x) => x.id === t.value); if (free(r) < g.width) { say($('#gateErr'), r.name + ' is too short for this gate.'); t.value = g.run; return; } g.run = r.id; say($('#gateErr')); }
    if (t.closest('label.gw')) {
      const v = parseInt(t.value, 10), r = cfg.runs.find((x) => x.id === g.run), max = Math.min(24, free(r));
      if (v >= 3 && v <= max) { g.width = v; say($('#gateErr')); } else say($('#gateErr'), 'On ' + r.name + ', this gate can be 3 to ' + max + ' ft wide.');
      t.value = g.width;
    }
    live(); showRun(g.run, true); drawElev(); drawYard();
  });
  G.addEventListener('click', (ev) => { if (!ev.target.classList.contains('rm')) return; const g = gOf(ev.target); cfg.gates = cfg.gates.filter((x) => x !== g); say($('#gateErr')); gates(); live(); });

  /* stage interactions */
  $('#elev').addEventListener('click', (ev) => { const d = ev.target.closest('[data-run]'); if (d) { showRun(d.dataset.run, true); drawElev(); drawYard(); } });
  const nudge = (d) => $('#elev').scrollBy({ left: d * $('#elev').clientWidth * 0.7, behavior: still.matches ? 'auto' : 'smooth' });
  $('#elevL').addEventListener('click', () => nudge(-1)); $('#elevR').addEventListener('click', () => nudge(1));
  const Y = $('#yard');
  Y.addEventListener('pointerdown', (ev) => {
    const h = ev.target.closest('[data-h]'), l = ev.target.closest('[data-run]');
    if (l) { showRun(l.dataset.run, true); drawElev(); drawYard(); }
    if (!h) return; ev.preventDefault();
    const i = +h.dataset.h; drag = { i, x: ev.clientX, y: ev.clientY, ft: cfg.runs[i].ft, ax: yardOut.axes[i], fit: yardOut.fit };
    showRun(cfg.runs[i].id, true); Y.setPointerCapture(ev.pointerId); Y.classList.add('drag');
  });
  Y.addEventListener('pointermove', (ev) => {
    if (!drag) return; const r = cfg.runs[drag.i], a = drag.ax, k = drag.fit.k, L2 = (a[0] * a[0] + a[1] * a[1]) || 1;
    const next = drag.ft + ((ev.clientX - drag.x) * a[0] + (ev.clientY - drag.y) * a[1]) / L2, was = r.ft; setFt(r, next);
    if (r.ft !== was) { const inp = R.querySelector('[data-id="' + r.id + '"] .ft'); if (inp) inp.value = r.ft; live(); }
  });
  const drop = () => { if (!drag) return; drag = null; Y.classList.remove('drag'); drawYard(); };
  Y.addEventListener('pointerup', drop); Y.addEventListener('pointercancel', drop);
  $('#rotate').addEventListener('click', () => {
    const from = theta, to = theta + 90, t0 = performance.now(); if (still.matches) { theta = to % 360; return drawYard(); }
    $('#rotate').disabled = true;
    const step = (t) => { const p = Math.min(1, Math.max(0, t - t0) / 420), q = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; theta = p >= 1 ? to % 360 : from + 90 * q; drawYard(); if (p < 1) requestAnimationFrame(step); else $('#rotate').disabled = false; }; requestAnimationFrame(step);
  });
  document.querySelector('.stage-tabs').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; $('#stage').dataset.pane = b.dataset.pane; document.querySelectorAll('.stage-tabs button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); drawElev(); drawYard(); });

  /* ---------- request ---------- */
  function when() {
    const leads = T.getLeads(), days = []; let d = T.workday(T.today(), 1);
    while (days.length < 10) { days.push(d); d = T.workday(d, 1); }
    const taken = (day, w) => !!T.measureTaken(leads, day, w);
    if (pick.date && (!days.includes(pick.date) || taken(pick.date, pick.window))) pick.window = '';
    $('#days').innerHTML = days.map((x) => { const full = T.WINDOWS.every((w) => taken(x, w)); return '<button type="button" data-day="' + x + '" aria-pressed="' + (x === pick.date) + '"' + (full ? ' disabled' : '') + '><small>' + T.fmt(x, { weekday: 'short' }) + '</small><b>' + T.fmt(x, { month: 'short', day: 'numeric' }) + '</b></button>'; }).join('');
    $('#wins').innerHTML = T.WINDOWS.map((w) => '<button type="button" role="radio" data-win="' + w + '" aria-checked="' + (w === pick.window) + '"' + (!pick.date || taken(pick.date, w) ? ' disabled' : '') + (pick.date ? '' : ' class="wait"') + '>' + w + '</button>').join('');
  }
  $('#days').addEventListener('click', (ev) => { const b = ev.target.closest('[data-day]'); if (!b) return; pick.date = b.dataset.day; when(); $('#days [aria-pressed=true]').focus({ preventScroll: true }); });
  $('#wins').addEventListener('click', (ev) => { const b = ev.target.closest('[data-win]'); if (!b || b.disabled) return; pick.window = b.dataset.win; when(); $('#wins [aria-checked=true]').focus({ preventScroll: true }); });

  const F = $('#form');
  F.addEventListener('input', (ev) => ev.target.removeAttribute('aria-invalid'));
  F.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const v = Object.fromEntries(new FormData(F)), bad = [];
    const need = (n, ok, msg) => { const el = F.elements[n]; if (ok) el.removeAttribute('aria-invalid'); else { el.setAttribute('aria-invalid', 'true'); bad.push([el, msg]); } };
    need('name', v.name.trim().length > 1, 'your name'); need('place', v.place.trim().length > 1, 'the property city or address');
    need('phone', v.phone.replace(/\D/g, '').length >= 10, 'a 10-digit phone number'); need('email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim()), 'a working email');
    if (bad.length || !pick.date || !pick.window) {
      const list = bad.map((b) => b[1]); if (!pick.date || !pick.window) list.unshift('a day and time');
      say($('#formErr'), 'Please add ' + (list.length > 1 ? list.slice(0, -1).join(', ') + ' and ' : '') + list[list.length - 1] + '.');
      if (bad.length) bad[0][0].focus(); return;
    }
    say($('#formErr'));
    const leads = T.getLeads();
    if (T.measureTaken(leads, pick.date, pick.window)) { when(); return say($('#formErr'), 'That time was just booked. Pick another.'); }
    const lead = { ref: T.nextRef(leads), created: new Date().toISOString(), stage: 0, sample: false, fresh: true,
      customer: { name: v.name.trim(), email: v.email.trim(), phone: v.phone.trim(), place: v.place.trim(), method: v.method, lang: v.lang, kind: v.kind, notes: v.notes.trim(), hero: !!v.hero, sign: !!v.sign },
      config: JSON.parse(JSON.stringify(cfg)), est: T.snapshot(cfg, rates), measure: { date: pick.date, window: pick.window, confirmed: false }, install: null, bid: null, memo: '' };
    leads.unshift(lead); T.setLeads(leads); lastLead = lead;
    F.hidden = true; const D = $('#done'); D.hidden = false;
    D.innerHTML = '<h2>Request ' + lead.ref + ' is in</h2><p>' + calc.total + ' ft of ' + cfg.height + ' ft ' + T.STYLES[cfg.style].name + ', sample range ' + T.range(lead.est) + '.</p><p>You asked for ' + T.fmt(pick.date, { weekday: 'long', month: 'long', day: 'numeric' }) + ', ' + pick.window + '. The final bid follows that on-site measure.</p>' +
      '<div class="adders"><a class="btn solid" href="#owner">See it in the owner view</a><button type="button" class="btn line" data-print="last">Print estimate summary</button><button type="button" class="btn line" id="again">Plan another fence</button></div><p class="note">Demo only: nothing was sent to The Fence Company.</p>';
    $('#preview').innerHTML = T.sheetHTML(lead.config, calc, lead.est, lead); D.focus({ preventScroll: true }); T.app.count();
  });
  $('#done').addEventListener('click', (ev) => { if (ev.target.id !== 'again') return; $('#done').hidden = true; F.hidden = false; F.reset(); pick = { date: '', window: '' }; cfg = T.defaultConfig(); sel = 'r1'; shownH = 6; when(); all(); scrollTo(0, 0); });
  document.addEventListener('click', (ev) => {
    const p = ev.target.closest('[data-print]'); if (p) { if (p.dataset.print === 'draft') T.print(cfg, calc, calc, null); if (p.dataset.print === 'last') T.print(lastLead.config, T.calc(lastLead.config, rates), lastLead.est, lastLead); }
    if (ev.target.closest('#goReq,#mGo')) { ev.preventDefault(); $('#request').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' }); }
  });
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (!$('#customer').hidden) { drawElev(); drawYard(); } }, 80); });
  if ('IntersectionObserver' in window) new IntersectionObserver((x) => document.body.classList.toggle('at-req', x[0].isIntersecting), { rootMargin: '0px 0px -45% 0px' }).observe($('#request'));

  T.customer = {
    show() { rates = T.getRates(); calc = T.calc(cfg, rates); when(); all(); },
    reload() { cfg = T.getDraft(); sel = cfg.runs[0].id; shownH = cfg.height; $('#done').hidden = true; F.hidden = false; this.show(); },
    config: () => cfg,
  };
})();
