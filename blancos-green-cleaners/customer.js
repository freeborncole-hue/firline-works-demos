/* Customer estimate studio, booking request and printable quote */
(function () {
  const B = window.BGC, $ = (id) => document.getElementById(id), { esc, money } = B;
  const c = { type: 'home', beds: 3, baths: 2, sqft: 1800, service: 'standard', freq: 'biweekly', addons: [], addonsEvery: false, city: 'Tualatin', isNew: true };
  let sel = 'kitchen', date = '', slot = null, week = 0, last = null;
  const narrow = matchMedia('(max-width: 640px)');

  const radios = (name, list, cur) => list.map(([v, html]) => `<label><input type="radio" name="${name}" value="${v}"${String(v) === String(cur) ? ' checked' : ''}><span>${html}</span></label>`).join('');
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => [a + i, a + i]);
  $('f-type').innerHTML = radios('type', [['home', 'Home'], ['office', 'Office']], c.type);
  $('f-beds').innerHTML = radios('beds', range(1, 6), c.beds);
  $('f-baths').innerHTML = radios('baths', range(1, 5), c.baths);
  $('f-service').innerHTML = radios('service', Object.entries(B.SERVICES).map(([k, s]) => [k, `<b>${s.name}</b><small>${s.note}</small>`]), c.service);
  $('f-freq').innerHTML = radios('freq', Object.entries(B.FREQS).map(([k, f]) => [k, `<b>${f.name}</b><small data-fq="${k}"></small>`]), c.freq);
  $('f-addons').innerHTML = Object.entries(B.ADDONS).map(([k, a]) => `<label data-ad="${k}"><input type="checkbox" name="addon" value="${k}"><span>${esc(a.name)} <small></small></span></label>`).join('');
  $('city').innerHTML = B.CITIES.map((x) => `<option>${x}</option>`).join('');
  $('sqft').value = c.sqft; $('isNew').checked = c.isNew;

  $('ctl').addEventListener('submit', (e) => e.preventDefault());
  $('ctl').addEventListener('input', (e) => {
    const t = e.target;
    if (t.name === 'addon') c.addons = [...document.querySelectorAll('[name=addon]:checked')].map((x) => x.value);
    else if (t.name === 'beds' || t.name === 'baths') c[t.name] = +t.value;
    else if (t.name) c[t.name] = t.value;
    else if (t.id === 'sqft') c.sqft = +t.value;
    else if (t.id === 'every') c.addonsEvery = t.checked;
    else if (t.id === 'city') c.city = t.value;
    else if (t.id === 'isNew') c.isNew = t.checked;
    if (c.type === 'office' && c.addons.includes('laundry')) { c.addons = c.addons.filter((a) => a !== 'laundry'); document.querySelector('[value=laundry]').checked = false; }
    if (t.name === 'addon' && t.checked) { const r = B.ADDONS[t.value].room; if (r === 'kitchen' || r === 'laundry') sel = r; else if (r === 'soft') sel = 'living'; }
    render();
  });

  const later = (q) => q.later ? `then <b>${money(q.ongoing)}</b> ${B.FREQS[c.freq].every}` : 'One visit, no contract';
  function lineRows(q, cfg) {
    return q.lines.map((l) => `<tr data-l="${l.k}"${l.amt < 0 ? ' class="off"' : ''}><th scope="row">${esc(l.label)}</th><td>${money(l.amt)}</td></tr>`).join('') +
      `<tr class="tot"><th scope="row">First visit</th><td>${money(q.first)}</td></tr>` + (q.later ? `<tr class="aft"><th scope="row">Each visit after, ${B.FREQS[cfg.freq].every}<small>Standard Eco Clean${cfg.addonsEvery && cfg.addons.length ? ' with add-ons' : ''}, ${B.dur(q.later.onSite)}</small></th><td>${money(q.ongoing)}</td></tr>` : '');
  }

  function render() {
    const R = B.s.rates, q = B.quote(c, R), home = c.type === 'home', recurring = c.freq !== 'once';
    $('l-beds').textContent = home ? 'Bedrooms' : 'Private offices'; $('l-baths').textContent = home ? 'Bathrooms' : 'Restrooms';
    $('sqftOut').textContent = c.sqft.toLocaleString('en-US') + ' sq ft'; $('sqft').setAttribute('aria-valuetext', c.sqft + ' square feet');
    $('sqft').style.setProperty('--p', (c.sqft - 600) / 44 + '%');
    Object.keys(B.FREQS).forEach((k) => { const x = B.quote({ ...c, freq: k }, R); document.querySelector('[data-fq=' + k + ']').innerHTML = k === 'once' ? 'No plan, no discount' : `${money(x.ongoing)} a visit, <em>save ${money(x.save)}</em>`; });
    $('freqHint').textContent = recurring ? `Saves about ${money(q.save * B.FREQS[c.freq].year)} a year against booking the same standard cleans one at a time.${c.service === 'standard' ? '' : ' Visits after the first are Standard Eco Cleans.'}` : 'Change to a plan any time. There is never a contract.';
    document.querySelectorAll('[data-ad]').forEach((e) => { e.hidden = !home && B.ADDONS[e.dataset.ad].homeOnly; e.querySelector('small').textContent = '+' + money(Math.round(R.addon[e.dataset.ad].p)); });
    $('everyWrap').hidden = !(recurring && c.addons.length);
    $('newLbl').textContent = `I’m a new client: ${R.newClient}% off the first visit`;
    $('first').textContent = money(q.first); $('then').innerHTML = later(q);
    $('time').textContent = B.dur(q.onSite); $('team').textContent = q.people + (q.people > 1 ? ' cleaners' : ' cleaner');
    const rs = B.rooms(c); if (!rs.find((r) => r.id === sel)) sel = 'kitchen';
    const hadFocus = document.activeElement && document.activeElement.closest && document.activeElement.closest('#plan');
    $('plan').innerHTML = window.drawPlan(c, sel, narrow.matches); if (hadFocus) $('plan').querySelector('[data-room="' + sel + '"]').focus();
    const room = rs.find((r) => r.id === sel); $('ckName').textContent = room.name + ' checklist';
    $('ckList').innerHTML = B.checklist(room, c).map((t) => `<li>${esc(t.t)}${t.tag ? ` <em>${esc(t.tag)}</em>` : ''}</li>`).join('');
    $('lines').innerHTML = lineRows(q, c);
    calendar(q); summary(q);
  }

  function calendar(q) {
    const t = B.today(), start = B.addDays(B.monday(B.dow(t) % 6 && B.dow(t) !== 5 ? t : B.addDays(t, 3)), week * 7);
    let h = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d) => `<span class="dh">${d}</span>`).join('');
    for (let w = 0; w < 3; w++) for (let i = 0; i < 5; i++) { const d = B.addDays(start, w * 7 + i), why = B.dayBlock(d) || (B.SLOTS.every((s) => B.slotBlock(d, s, q.onSite)) ? 'Full' : ''); h += `<button type="button" data-d="${d}" ${why ? 'disabled' : ''} aria-pressed="${d === date}" aria-label="${B.fmt(d, { weekday: 'long', month: 'long', day: 'numeric' })}${why ? ', ' + why.toLowerCase() : ''}"><b>${+d.slice(8)}</b><small>${why && why !== 'Past' ? why : B.fmt(d, { month: 'short' })}</small></button>`; }
    const f = document.activeElement?.dataset?.d; $('cal').innerHTML = h; if (f) $('cal').querySelector('[data-d="' + f + '"]')?.focus();
    const a = B.fmt(start, { month: 'long' }), z = B.fmt(B.addDays(start, 18), { month: 'long', year: 'numeric' }); $('calName').textContent = z.startsWith(a) ? z : a + ' – ' + z;
    $('calPrev').disabled = week === 0; $('calNext').disabled = week >= 12;
    if (date && B.dayBlock(date)) { date = ''; slot = null; }
    if (date && slot !== null && B.slotBlock(date, slot, q.onSite)) { slot = null; $('e-slot').textContent = 'That window no longer fits this clean. Pick another one.'; }
    const list = B.SLOTS.filter((s) => c.type === 'office' || s < 19 || s === slot), fs = document.activeElement?.dataset?.s;
    $('slotName').textContent = date ? 'Arrival window, ' + B.fmt(date) : 'Arrival window';
    $('slots').innerHTML = list.map((s) => { const why = date ? B.slotBlock(date, s, q.onSite) : ''; return `<button type="button" data-s="${s}" ${!date || why ? 'disabled' : ''} aria-pressed="${s === slot}">${B.slotName(s)}${why ? `<small>${why}</small>` : ''}</button>`; }).join('');
    if (fs) $('slots').querySelector('[data-s="' + fs + '"]')?.focus();
  }
  function describe(cfg) { const h = cfg.type === 'home'; return `${cfg.beds} ${h ? 'bed' : cfg.beds > 1 ? 'offices' : 'office'}, ${cfg.baths} ${h ? 'bath' : cfg.baths > 1 ? 'restrooms' : 'restroom'}, ${cfg.sqft.toLocaleString('en-US')}\u00a0sq\u00a0ft`; }
  B.describe = describe;
  function summary(q) { $('sum').innerHTML = `<b>${B.SERVICES[c.service].name}</b>, ${B.FREQS[c.freq].name.toLowerCase()}, in ${c.city}. ${describe(c)}.<br>${date ? B.fmt(date, { weekday: 'long', month: 'long', day: 'numeric' }) : 'No date yet'}${slot !== null ? ', arriving ' + B.slotName(slot) : ''}. First visit estimate <b>${money(q.first)}</b>.`; }

  const pick = (r) => { sel = r; render(); };
  $('plan').addEventListener('click', (e) => { const g = e.target.closest('[data-room]'); if (g) pick(g.dataset.room); });
  $('plan').addEventListener('keydown', (e) => { const g = e.target.closest('[data-room]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); g.focus(); pick(g.dataset.room); } });
  const step = (n) => { const r = B.rooms(c), i = r.findIndex((x) => x.id === sel); pick(r[(i + n + r.length) % r.length].id); };
  $('prevRoom').onclick = () => step(-1); $('nextRoom').onclick = () => step(1);
  $('calPrev').onclick = () => { week = Math.max(0, week - 3); render(); }; $('calNext').onclick = () => { week += 3; render(); };
  $('cal').onclick = (e) => { const b = e.target.closest('[data-d]'); if (b) { date = b.dataset.d; $('e-date').textContent = $('e-slot').textContent = ''; render(); } };
  $('slots').onclick = (e) => { const b = e.target.closest('[data-s]'); if (b) { slot = +b.dataset.s; $('e-slot').textContent = ''; render(); } };
  $('toBook').onclick = (e) => { e.preventDefault(); $('book').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); $('book').focus({ preventScroll: true }); };
  narrow.addEventListener('change', render);

  const rules = { name: (v) => v.trim().length > 1 ? '' : 'Enter your name.', phone: (v) => /^1?\d{10}$/.test(v.replace(/\D/g, '')) ? '' : 'Enter a 10-digit phone number.', email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Enter an email like name@example.com.' };
  const check = (k) => { const m = rules[k]($(k).value); $('e-' + k).textContent = m; $(k).setAttribute('aria-invalid', !!m); $(k).setAttribute('aria-describedby', 'e-' + k); return !m; };
  Object.keys(rules).forEach((k) => { $(k).addEventListener('blur', () => $(k).value && check(k)); $(k).addEventListener('input', () => $(k).getAttribute('aria-invalid') === 'true' && check(k)); });
  $('contact').addEventListener('submit', (e) => {
    e.preventDefault(); const bad = Object.keys(rules).filter((k) => !check(k));
    if (!date) $('e-date').textContent = 'Pick a date.'; if (slot === null) $('e-slot').textContent = date ? 'Pick an arrival window.' : 'Pick a date first, then a window.';
    if (!date || slot === null) { $('h-book').scrollIntoView({ block: 'start' }); ($('cal').querySelector('button:not(:disabled)') || $('calNext')).focus({ preventScroll: true }); return; }
    if (bad.length) { $(bad[0]).focus(); return; }
    const v = (k) => $(k).value.trim(), cfg = structuredClone(c);
    last = { ref: B.nextRef(), created: new Date().toISOString(), cfg, quote: B.quote(cfg, B.s.rates), date, slot, crew: '', status: 'New Quote', name: v('name'), phone: v('phone'), email: v('email'), address: v('address'), notes: v('notes'), okText: $('okText').checked, firstAdj: null, laterAdj: null, ownerNote: '' };
    B.s.bookings.unshift(last); B.save('booking');
    $('done').innerHTML = `<p class="k">Request received</p><h2>Your reference is <span id="ref">${last.ref}</span></h2><p>${esc(last.name)}, your ${B.SERVICES[cfg.service].name} request for ${B.fmt(date, { weekday: 'long', month: 'long', day: 'numeric' })}, arriving ${B.slotName(slot)}, is saved. Blancos Green Cleaners would confirm the time and final price with you before the visit.</p><p class="fine">In this demo nothing was emailed or texted.</p><div class="row"><button type="button" class="btn" id="print2">Print quote summary</button><a class="btn ghost" href="#owner">See it in the owner view</a><button type="button" class="lnk" id="again">Start another request</button></div>`;
    $('bookForm').hidden = true; $('done').hidden = false; $('done').focus({ preventScroll: true }); $('book').scrollIntoView({ block: 'center' });
    document.body.classList.add('sent');
    $('print2').onclick = () => doPrint(last); $('again').onclick = () => { reset(); $('ctl').scrollIntoView(); };
  });
  function reset() { $('bookForm').hidden = false; $('done').hidden = true; document.body.classList.remove('sent'); $('contact').reset(); date = ''; slot = null; ['e-date', 'e-slot', 'e-name', 'e-phone', 'e-email'].forEach((k) => ($(k).textContent = '')); render(); }

  function doPrint(b) {
    const cfg = b ? b.cfg : c, q = b ? b.quote : B.quote(c, B.s.rates), d = b ? b.date : date, s = b ? b.slot : slot;
    $('print').innerHTML = `<div class="ph"><img src="assets/logo.png" alt=""><div><h1>Quote summary</h1><p>${b ? 'Reference ' + b.ref + '<br>' : ''}Prepared ${B.fmt(B.today(), { month: 'long', day: 'numeric', year: 'numeric' })}</p></div></div>
    <p class="pd"><b>${B.SERVICES[cfg.service].name}, ${B.FREQS[cfg.freq].name.toLowerCase()}</b><br>${cfg.type === 'home' ? 'Home' : 'Office'} in ${cfg.city}: ${describe(cfg)}<br>${b ? esc(b.name) + (b.address ? ', ' + esc(b.address) : '') + '<br>' : ''}${d ? 'Requested: ' + B.fmt(d, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) + (s !== null ? ', arriving ' + B.slotName(s) : '') : 'No date requested yet'}<br>About ${B.dur(q.onSite)} on site with ${q.people} ${q.people > 1 ? 'cleaners' : 'cleaner'}</p>
    <table>${lineRows(q, cfg)}${b && b.firstAdj !== null ? `<tr class="tot"><th scope="row">Final price, first visit</th><td>${money(b.firstAdj)}</td></tr>` : ''}${b && b.laterAdj !== null && q.later ? `<tr class="tot"><th scope="row">Final price, each visit after</th><td>${money(b.laterAdj)}</td></tr>` : ''}</table>
    <p class="pn"><b>Sample estimate.</b> These rates are placeholders for demonstration. Blancos Green Cleaners confirms the final price.</p>
    <h2>Room checklist</h2><div class="pr">${B.rooms(cfg).map((r) => `<div><h3>${r.name}</h3><ul>${B.checklist(r, cfg).map((t) => '<li>' + esc(t.t) + '</li>').join('')}</ul></div>`).join('')}</div>
    <p class="pf">Blancos Green Cleaners LLC, Tualatin, Oregon. (503) 724-4282, blancosgreencleaners@gmail.com</p>`;
    const im = $('print').querySelector('img'); (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => window.print());
  }
  $('print1').onclick = () => doPrint(null);
  B.printQuote = doPrint;

  B.onChange((why) => { if (why === 'reset') { week = 0; reset(); } else render(); });
  render();
})();
