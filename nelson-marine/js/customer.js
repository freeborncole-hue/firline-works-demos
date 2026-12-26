/* Customer view: boat setup, estimate, drop-off calendar, booking, intake sheet. */
(function () {
  const NM = window.NM, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)], esc = NM.esc;
  const DRAFT = 'nelson-marine-demo-draft';
  const start = { type: 'runabout', length: 20, drive: 'sterndrive', brand: 'Mercruiser', hp: 250, services: ['engine', 'winter'], battery: false, symptom: 'nostart' };
  let cfg = Object.assign({}, start, { services: start.services.slice() }), date = '', from = NM.monday(), photos = [];
  try { const d = JSON.parse(localStorage.getItem(DRAFT)); if (d && NM.TYPES[d.type] && NM.DRIVES[d.drive] && Array.isArray(d.services)) cfg = Object.assign(cfg, d); } catch (e) { /* ignore a bad draft */ }
  const narrow = window.matchMedia('(max-width: 899px)');
  const order = Object.keys(NM.SERVICES), dots = ['engine', 'lower', 'winter', 'electrical', 'wrap', 'trailer'];
  const fmtH = (h) => h + (h === 1 ? ' hour' : ' hours');
  const days = (n) => n + (n === 1 ? ' bay day' : ' bay days');

  const setDrive = (d) => { cfg.drive = d; const D = NM.DRIVES[d]; if (!D.brands.includes(cfg.brand)) cfg.brand = D.brands[0]; if (!D.hp.includes(cfg.hp)) cfg.hp = D.def; };
  const saveDraft = () => { try { localStorage.setItem(DRAFT, JSON.stringify(cfg)); } catch (e) { /* storage full */ } };

  function statics() {
    $('#types').innerHTML = Object.entries(NM.TYPES).map(([id, t]) => {
      const L = { runabout: 19, wake: 21, aluminum: 19, pontoon: 21, cruiser: 26 }[id];
      return '<button type="button" role="radio" data-type="' + id + '">' + NM.boat({ type: id, length: L, drive: t.drives[0], hp: 150, services: [], symptom: 'nostart' }, { mode: 'icon' }) + '<span>' + esc(t.short) + '</span></button>';
    }).join('');
    $('#drives').innerHTML = Object.entries(NM.DRIVES).map(([id, d]) => '<button type="button" role="radio" data-drive="' + id + '">' + esc(d.name) + '</button>').join('');
    $('#time').innerHTML = NM.TIMES.map((t) => '<option>' + t + '</option>').join('');
    $('#svcs').innerHTML = order.map((id) => {
      const s = NM.SERVICES[id], num = dots.indexOf(id) + 1;
      return '<div class="svc" data-svc="' + id + '"><label><input type="checkbox" value="' + id + '"><span class="n">' + (num || '?') + '</span><span class="t"><b>' + esc(s.name) + '</b>' + (s.extra ? '<i>Example service</i>' : '') + '<small></small></span><span class="p"></span></label>' +
        (id === 'electrical' ? '<label class="sub"><input type="checkbox" id="battery"> <span>Replace the battery</span></label>' : '') +
        (id === 'diag' ? '<div class="sub chips" role="radiogroup" aria-label="Problem">' + Object.entries(NM.SYMPTOMS).map(([k, v]) => '<button type="button" role="radio" data-sym="' + k + '">' + esc(v.name) + '</button>').join('') + '</div>' : '') + '</div>';
    }).join('');
  }

  function draw(just) { $('#stage').innerHTML = NM.boat(cfg, { mode: narrow.matches ? 'fit' : 'stage', just }); }

  function render(just) {
    const st = NM.load(), T = NM.TYPES[cfg.type], D = NM.DRIVES[cfg.drive], est = NM.estimate(cfg, st.rates);
    $$('#types button').forEach((b) => { const on = b.dataset.type === cfg.type; b.setAttribute('aria-checked', on); });
    $$('#drives button').forEach((b) => { b.setAttribute('aria-checked', b.dataset.drive === cfg.drive); b.disabled = !T.drives.includes(b.dataset.drive); });
    const off = Object.keys(NM.DRIVES).filter((d) => !T.drives.includes(d)).map((d) => NM.DRIVES[d].name.toLowerCase().replace('i/o', 'I/O').replace('v-drive', 'V-drive'));
    $('#drivehint').hidden = !off.length; $('#drivehint').textContent = off.length ? 'Not offered for this boat type: ' + off.join(', ') + '.' : '';
    $('#brand').innerHTML = D.brands.map((b) => '<option' + (b === cfg.brand ? ' selected' : '') + '>' + esc(b) + '</option>').join('');
    $('#hp').innerHTML = D.hp.map((h) => '<option value="' + h + '"' + (h === cfg.hp ? ' selected' : '') + '>' + h + ' hp</option>').join('');
    const big = cfg.drive === 'outboard' && ((cfg.length < 16 && cfg.hp > 60) || (cfg.length < 18 && cfg.hp > 150));
    $('#hphint').hidden = !(big || cfg.drive === 'outboard');
    $('#hphint').textContent = big ? cfg.hp + ' hp is a lot for a ' + cfg.length + ' ft boat. Check the capacity plate.' : 'Two-stroke? Pick the closest size and say so in the notes.';
    $('#length').value = cfg.length; $('#length').setAttribute('aria-valuetext', cfg.length + ' feet'); $('#lenout').innerHTML = '<b>' + cfg.length + '</b> ft';
    draw(just);

    $$('.svc').forEach((row) => {
      const id = row.dataset.svc, on = cfg.services.includes(id), l = NM.lines(Object.assign({}, cfg, { services: [id] }), st.rates)[0];
      row.classList.toggle('on', on); $('input', row).checked = on; $('small', row).textContent = l.detail; $('.p', row).textContent = NM.money(l.amount);
    });
    $('#battery').checked = cfg.battery; $('#battery').nextElementSibling.textContent = 'Replace ' + (NM.batteries(cfg.length) > 1 ? 'both batteries' : 'the battery') + ', ' + NM.money(NM.batteries(cfg.length) * st.rates.battery);
    $$('[data-sym]').forEach((b) => b.setAttribute('aria-checked', b.dataset.sym === cfg.symptom));

    $('#estimate').innerHTML = est.lines.length ? '<table><thead><tr><th>Service</th><th>Hours</th><th>Labor</th><th>Parts</th><th>Total</th></tr></thead><tbody>' + est.lines.map((l) => '<tr data-line="' + l.id + '"><td>' + esc(l.name) + '</td><td>' + l.hours + '</td><td>' + (l.labor ? NM.money(l.labor) : 'incl.') + '</td><td>' + NM.money(l.parts) + '</td><td>' + NM.money(l.amount) + '</td></tr>').join('') + '</tbody></table><div class="total"><strong>' + NM.range(est) + '</strong><span>' + fmtH(est.hours) + ' at ' + NM.money(st.rates.labor) + '/hour, ' + days(est.days) + '</span></div>' : '<p class="empty">Pick at least one service to see a range.</p>';
    $('#barrange').textContent = est.lines.length ? NM.range(est) : 'Pick a service'; $('#barhours').textContent = est.lines.length ? fmtH(est.hours) + ', ' + days(est.days) : 'None yet';
    calendar(est); saveDraft();
  }

  function calendar(est) {
    const st = NM.load(); est = est || NM.estimate(cfg, st.rates);
    let lost = '';
    if (date && NM.day(st, date, est.days).state !== 'open') { lost = NM.nice(date) + ' no longer fits. Pick another day.'; date = ''; }
    const list = NM.weekdays(from), sp = date ? NM.span(st, date, est.days) : [];
    $('#month').textContent = NM.short(list[0]) + ' to ' + NM.short(list[24]);
    let h = '<div class="cal"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span>';
    list.forEach((s, i) => {
      const v = NM.day(st, s, est.days), cap = NM.cap(st, s);
      const slots = v.state === 'open' || v.state === 'full' || v.state === 'short' ? '<em>' + Array.from({ length: cap }, (_, i) => '<u class="' + (i < cap - v.free ? 'x' : '') + '"></u>').join('') + '</em>' : '';
      h += '<button type="button" data-date="' + s + '" class="' + v.state + (s === date ? ' sel' : sp.includes(s) ? ' also' : '') + '"' + (v.state === 'open' ? '' : ' disabled') + ' aria-pressed="' + (s === date) + '" aria-label="' + NM.nice(s) + ', ' + v.label + '"><b>' + NM.dayNo(s, i) + '</b>' + slots + '<small>' + v.label + '</small></button>';
    });
    $('#cal').innerHTML = h + '</div>';
    $('#prev').disabled = from <= NM.monday(); $('#next').disabled = from >= NM.plus(NM.monday(), 210);
    const end = sp[sp.length - 1];
    $('#calhint').textContent = lost || (date ? (est.days > 1 ? 'In the bay ' + NM.nice(date) + ' to ' + NM.nice(end) + '.' : 'In the bay ' + NM.nice(date) + '.') + ' Pickup depends on what the inspection finds.' : est.days > 1 ? 'This work needs ' + est.days + ' working days in a row.' : 'Filled squares are bays already taken.');
    $('#bardate').textContent = date ? NM.nice(date) : 'Not picked'; $('#barbtn').textContent = date ? 'Finish request' : 'Pick a drop-off day'; $('#barbtn').dataset.to = date ? 'form' : 'book';
  }

  const toggle = (id, on) => { const has = cfg.services.includes(id); if (on == null) on = !has; cfg.services = order.filter((s) => (s === id ? on : cfg.services.includes(s))); render(on ? id : ''); };

  NM.sheet = (j) => {
    const c = j.cfg, blank = '<span class="blank"></span>', f = (k, v) => '<div><dt>' + k + '</dt><dd>' + (v ? esc(v) : blank) + '</dd></div>';
    return '<header><div><h1>Boat service intake</h1><p>Nelson Marine, 23675 NE Dunberg Loop, Newberg. 503-702-2660</p></div><b>' + esc(j.id || 'Draft') + '</b></header>' +
      '<div class="sh2"><dl>' + f('Customer', j.name) + f('Phone', j.phone) + f('Email', j.email) + f('Drop-off', j.date ? NM.nice(j.date, true) + (j.time ? ', ' + j.time : '') : '') + f('Insurance claim', j.insurance ? 'Yes' : 'No') + '</dl><dl>' + f('Boat', c.length + ' ft ' + NM.TYPES[c.type].name) + f('Make / model', j.make) + f('Engine', NM.DRIVES[c.drive].name + ', ' + c.brand + ', ' + c.hp + ' hp') + f('Engine hours', '') + f('Serial no.', '') + '</dl></div>' +
      '<div class="shboat">' + NM.boat(c, { mode: 'mini' }) + '</div>' +
      '<table><thead><tr><th>Requested work</th><th>Detail</th><th>Hours</th><th>Sample</th></tr></thead><tbody>' + j.est.lines.map((l) => '<tr><td>' + esc(l.name) + '</td><td>' + esc(l.detail) + '</td><td>' + l.hours + '</td><td>' + NM.money(l.amount) + '</td></tr>').join('') + '</tbody><tfoot><tr><td colspan="2">Sample range</td><td>' + j.est.hours + '</td><td>' + NM.range(j.est) + '</td></tr></tfoot></table>' +
      '<p class="shmsg"><b>Customer notes:</b> ' + (j.msg ? esc(j.msg) : 'None') + '</p>' +
      '<div class="shchk"><span>Keys received</span><span>Drain plug</span><span>Battery switch off</span><span>Gear removed</span><span>Hull damage noted</span><span>Fuel level ______</span></div>' +
      '<div class="shsign"><span>Customer signature and date</span><span>Received by</span></div><p class="shfine">Sample estimate only. The final repair invoice follows a hands-on inspection by Nelson Marine.</p>';
  };
  NM.print = (j) => { $('#sheet').innerHTML = NM.sheet(j); window.print(); };
  const draft = () => { const f = $('#form'); return { cfg, est: NM.estimate(cfg, NM.load().rates), name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(), msg: f.msg.value.trim(), insurance: f.insurance.checked, make: $('#make').value.trim(), date, time: date ? f.time.value : '' }; };

  async function addPhotos(files) {
    let bad = 0;
    for (const file of [...files]) {
      if (photos.length >= 3) break;
      try {
        const url = URL.createObjectURL(file), img = new Image(); img.src = url; await img.decode();
        const k = Math.min(1, 640 / Math.max(img.width, img.height)), cv = document.createElement('canvas'); cv.width = Math.max(1, img.width * k); cv.height = Math.max(1, img.height * k);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); photos.push(cv.toDataURL('image/jpeg', 0.72)); URL.revokeObjectURL(url);
      } catch (e) { bad++; }
    }
    thumbs(); $('#photohint').textContent = bad ? 'That file could not be read as a photo. Try a JPG or PNG.' : photos.length >= 3 ? '3 photos added. Click one to remove it.' : 'Up to 3: engine cover, data plate or the damage.';
  }
  const thumbs = () => { $('#thumbs').innerHTML = photos.map((p, i) => '<button type="button" data-rm="' + i + '" aria-label="Remove photo ' + (i + 1) + '"><img src="' + p + '" alt=""></button>').join(''); };

  function bind() {
    $('#types').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; cfg.type = b.dataset.type; if (!NM.TYPES[cfg.type].drives.includes(cfg.drive)) setDrive(NM.TYPES[cfg.type].drives[0]); render(); };
    $('#drives').onclick = (e) => { const b = e.target.closest('button'); if (b && !b.disabled) { setDrive(b.dataset.drive); render(); } };
    $$('[role=radiogroup]').forEach((g) => g.addEventListener('keydown', (e) => { const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!dir) return; e.preventDefault(); const bs = $$('button:not(:disabled)', g), i = bs.indexOf(document.activeElement); const b = bs[(i + dir + bs.length) % bs.length]; b.focus(); b.click(); }));
    $('#length').oninput = (e) => { cfg.length = +e.target.value; render(); };
    $('#brand').onchange = (e) => { cfg.brand = e.target.value; render(); };
    $('#hp').onchange = (e) => { cfg.hp = +e.target.value; render(); };
    $('#svcs').onchange = (e) => { if (e.target.id === 'battery') { cfg.battery = e.target.checked; if (cfg.battery) toggle('electrical', true); else render(); } else toggle(e.target.value, e.target.checked); };
    $('#svcs').onclick = (e) => { const b = e.target.closest('[data-sym]'); if (b) { cfg.symptom = b.dataset.sym; toggle('diag', true); } };
    const call = (e) => { const g = e.target.closest('[data-call]'); if (!g) return; const id = g.dataset.call; toggle(id); const back = $('.call[data-call="' + id + '"]'); if (back) back.focus({ preventScroll: true }); };
    $('#stage').onclick = call; $('#stage').onkeydown = (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.call')) { e.preventDefault(); call(e); } };
    narrow.addEventListener('change', () => draw());
    const move = (n) => { from = NM.plus(from, n * 35); calendar(); };
    $('#prev').onclick = () => move(-1); $('#next').onclick = () => move(1);
    $('#cal').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; date = b.dataset.date; calendar(); $('[data-date="' + date + '"]').focus({ preventScroll: true }); $('#formnote').textContent = ''; };
    $('#barbtn').onclick = (e) => { e.preventDefault(); const t = $('#' + (e.target.dataset.to || 'book')); t.scrollIntoView({ block: 'start' }); if (t.id === 'form') t.name.focus({ preventScroll: true }); };
    $('#photos').onchange = async (e) => { await addPhotos(e.target.files); e.target.value = ''; };
    $('#thumbs').onclick = (e) => { const b = e.target.closest('[data-rm]'); if (b) { photos.splice(+b.dataset.rm, 1); thumbs(); } };
    $('#printdraft').onclick = () => NM.print(draft());
    $('#form').oninput = (e) => { const em = e.target.parentElement.querySelector('em'); if (em && em.textContent) { em.textContent = ''; e.target.removeAttribute('aria-invalid'); } };
    $('#form').onsubmit = (e) => {
      e.preventDefault(); const f = e.target, d = draft(), note = $('#formnote'), errs = {};
      if (!d.name) errs.name = 'Enter your name.';
      if (!/^1?\d{10}$/.test(d.phone.replace(/\D/g, ''))) errs.phone = 'Enter a 10-digit phone number.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) errs.email = 'Enter an email like name@example.com.';
      ['name', 'phone', 'email'].forEach((k) => { f[k].parentElement.querySelector('em').textContent = errs[k] || ''; if (errs[k]) f[k].setAttribute('aria-invalid', 'true'); else f[k].removeAttribute('aria-invalid'); });
      const bad = Object.keys(errs)[0]; if (bad) { note.textContent = ''; f[bad].focus(); return; }
      if (!cfg.services.length) { note.textContent = 'Pick at least one service first.'; return; }
      if (!date) { note.textContent = 'Pick a drop-off day on the calendar first.'; return; }
      const job = NM.submit(cfg, { name: d.name, phone: d.phone, email: d.email, msg: d.msg, insurance: d.insurance, make: d.make, date, time: d.time, photos: photos.slice() });
      if (!job) { note.textContent = 'That day just filled. Pick another one.'; calendar(); return; }
      date = ''; photos = []; thumbs(); f.reset(); $('#make').value = ''; note.textContent = ''; NM.refresh(); done(job);
    };
  }
  function done(j) {
    const D = $('#done');
    D.innerHTML = '<h2>Request saved</h2><p class="ref">' + j.id + '</p><p>' + esc(j.cfg.length + ' ft ' + NM.TYPES[j.cfg.type].name) + ', ' + NM.nice(j.date) + ' at ' + j.time + '. Sample range ' + NM.range(j.est) + '.</p>' + (j.photosDropped ? '<p>Your browser was out of space, so the photos were left off.</p>' : '') + '<div><button class="btn go" data-a="print">Print intake sheet</button><button class="btn line" data-a="owner">See it in the owner view</button><button class="btn line" data-a="close">Close</button></div>';
    D.onclick = (e) => { const a = e.target.dataset.a; if (a === 'print') NM.print(j); if (a === 'owner') { D.close(); location.hash = 'owner'; } if (a === 'close') D.close(); };
    D.showModal();
  }

  NM.renderCustomer = () => render();
  NM.resetDraft = () => { cfg = Object.assign({}, start, { services: start.services.slice() }); date = ''; from = NM.monday(); render(); };
  statics(); bind();
})();
