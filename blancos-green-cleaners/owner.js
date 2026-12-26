/* Owner dashboard: bookings, dispatch schedule and the live rate sheet */
(function () {
  const B = window.BGC, $ = (id) => document.getElementById(id), { esc, money } = B;
  let tab = 'bookings', open = null, q = '', st = 'All', city = '', day = null, rowsNow = [];
  const opt = (l, cur, f) => l.map((v) => { const [a, b, dis] = f ? f(v) : [v, v]; return `<option value="${esc(a)}"${String(a) === String(cur) ? ' selected' : ''}${dis ? ' disabled' : ''}>${esc(b)}</option>`; }).join('');
  const cls = (s) => 'st s-' + s.toLowerCase().split(' ')[0];
  const keep = (f) => { const a = document.activeElement, id = a && a.id, p = a && a.selectionStart; f(); if (id && $(id) && document.activeElement !== $(id)) { $(id).focus({ preventScroll: true }); try { $(id).setSelectionRange(p, p); } catch (e) { /* not a text field */ } } };
  const find = (r) => B.s.bookings.find((b) => b.ref === r);
  const nextDay = () => { let d = B.addDays(B.today(), 1); while (B.dow(d) % 6 === 0) d = B.addDays(d, 1); return d; };

  /* ---------- Bookings ---------- */
  function filtered() {
    const s = q.trim().toLowerCase();
    return B.s.bookings.filter((b) => (st === 'All' || b.status === st) && (!city || b.cfg.city === city) && (!s || [b.ref, b.name, b.phone, b.email, b.address, b.cfg.city, B.SERVICES[b.cfg.service].name, B.FREQS[b.cfg.freq].name, b.notes].join(' ').toLowerCase().includes(s) || (/^\d{3,}$/.test(s) && b.phone.replace(/\D/g, '').includes(s))))
      .sort((a, b) => b.created.localeCompare(a.created));
  }
  const ago = (iso) => { const m = Math.max(0, (Date.now() - new Date(iso)) / 6e4); return m < 2 ? 'Just now' : m < 60 ? Math.round(m) + ' min ago' : m < 1440 ? Math.round(m / 60) + ' hr ago' : m < 2880 ? 'Yesterday' : Math.round(m / 1440) + ' days ago'; };
  const next7 = () => { const v = []; for (let i = 0; i < 7; i++) v.push(...B.visits(B.addDays(B.today(), i + 1)).filter((x) => x.b.status !== 'Completed')); return v; };
  function bookings() {
    const all = B.s.bookings, wk = next7(); rowsNow = filtered();
    const count = (s) => s === 'All' ? all.length : all.filter((b) => b.status === s).length;
    $('p-bookings').innerHTML = `<dl class="stats"><div><dt>New quotes to answer</dt><dd id="m-new">${count('New Quote')}</dd></div><div><dt>Visits, next 7 days</dt><dd id="m-visits">${wk.length}</dd></div><div><dt>Crew-hours, next 7 days</dt><dd id="m-hours">${B.hrs(wk.reduce((a, x) => a + x.min, 0))}</dd></div><div><dt>Booked value, next 7 days</dt><dd id="m-value">${money(wk.reduce((a, x) => a + x.price, 0))}</dd></div></dl>
    <div class="tools"><input id="oq" type="search" placeholder="Search name, reference, phone, notes" aria-label="Search bookings" value="${esc(q)}"><select id="ocity" aria-label="City"><option value="">All cities</option>${opt(B.CITIES, city)}</select><button type="button" class="btn ghost" id="csv">Export CSV</button></div>
    <div class="flt" role="group" aria-label="Filter by status">${['All', ...B.STATUSES].map((s, i) => `<button type="button" id="fl${i}" data-st="${s}" aria-pressed="${s === st}">${s} <span>${count(s)}</span></button>`).join('')}</div>
    <div class="split"><div class="lst">${rowsNow.length ? `<table><thead><tr><th>Client</th><th>Space</th><th>Clean</th><th>Next visit</th><th class="r">Hours</th><th class="r">Quote</th><th>Status</th></tr></thead><tbody>${rowsNow.map(row).join('')}</tbody></table>` : `<p class="empty">No bookings match. <button type="button" class="lnk" id="clr">Clear filters</button></p>`}</div><aside id="detail" aria-label="Booking details" tabindex="-1">${detail()}</aside></div>`;
    document.body.classList.toggle('open', !!(open && find(open)) && tab === 'bookings');
  }
  const upcoming = (b) => { const s = B.FREQS[b.cfg.freq].step, n = B.diff(b.date, B.today()); return b.status === 'Recurring Active' && n > 0 ? B.addDays(b.date, Math.ceil(n / s) * s) : b.date; };
  const row = (b) => `<tr data-ref="${b.ref}"${b.ref === open ? ' class="cur"' : ''}><td><button type="button" class="nm" id="r-${b.ref}">${esc(b.name)}</button><small>${b.ref}, ${ago(b.created)}</small></td><td>${B.describe(b.cfg)}<small>${b.cfg.type === 'home' ? 'Home' : 'Office'}, ${b.cfg.city}</small></td><td>${B.SERVICES[b.cfg.service].name}<small>${B.FREQS[b.cfg.freq].name}${b.cfg.addons.length ? ', ' + b.cfg.addons.length + ' add-on' + (b.cfg.addons.length > 1 ? 's' : '') : ''}</small></td><td>${B.fmt(upcoming(b))}<small>${B.slotName(b.slot)}</small></td><td class="r">${B.hrs(b.quote.firstMin)}</td><td class="r"><b>${money(B.price(b, true))}</b>${b.quote.later ? `<small>then ${money(B.price(b, false))}</small>` : ''}</td><td><span class="${cls(b.status)}">${b.status}</span></td></tr>`;

  function detail() {
    const b = open && find(open); if (!b) return '<p class="empty">Choose a booking to see the job, set a crew and move it forward.</p>';
    const c = b.cfg, Q = b.quote, one = c.freq === 'once', i = B.STATUSES.indexOf(b.status), nx = B.STATUSES[i + 1], can = nx && !(nx === 'Recurring Active' && one), bad = B.clash(b, b.date);
    const act = { Confirmed: 'Confirm booking', Scheduled: 'Mark as scheduled', Completed: 'Mark visit complete', 'Recurring Active': 'Start recurring plan' };
    const why = B.dow(b.date) % 6 === 0 ? 'This is a weekend, and the business is closed.' : B.s.closed.includes(b.date) ? 'This day is marked closed.' : bad ? `${b.crew} is already with ${esc(bad.b.name)} then. Pick another crew or time.` : !b.crew && b.status === 'New Quote' && B.slotBlock(b.date, b.slot, Q.onSite, b.ref) ? 'Both crews are booked at this time.' : '';
    return `<div class="dh2"><div><h2 id="dName">${esc(b.name)}</h2><p>${b.ref}${b.sample ? ', fictional sample' : ''}</p></div><button type="button" class="ic" id="dClose" aria-label="Close details">✕</button></div>
    <div class="flow"><label for="dStatus">Status</label><select id="dStatus">${opt(B.STATUSES, b.status, (s) => [s, s, s === 'Recurring Active' && one])}</select>${can ? `<button type="button" class="btn" id="dNext" data-to="${nx}">${act[nx]}</button>` : ''}</div>
    ${one && b.status === 'Completed' ? '<p class="hint">One-time visit, so this job is finished.</p>' : ''}
    <p class="warn" id="dWarn" role="alert"${why ? '' : ' hidden'}>${why}</p>
    <div class="g3"><div class="fd"><label for="dDate">${b.status === 'Recurring Active' ? 'Plan start date' : 'Visit date'}</label><input type="date" id="dDate" value="${b.date}"></div><div class="fd"><label for="dSlot">Arrival</label><select id="dSlot">${opt(B.SLOTS, b.slot, (s) => [s, B.slotName(s), s + Q.onSite / 60 > 26])}</select></div><div class="fd"><label for="dCrew">Crew</label><select id="dCrew">${opt(['', ...B.CREWS], b.crew, (s) => [s, s || 'Not assigned'])}</select></div></div>
    <p class="job"><b>${B.SERVICES[c.service].name}</b>, ${B.FREQS[c.freq].name.toLowerCase()}. ${B.describe(c)} ${c.type} in ${c.city}. ${Q.people} ${Q.people > 1 ? 'cleaners' : 'cleaner'} for ${B.dur(Q.onSite)}, ${B.hrs(Q.firstMin)} crew-hours.</p>
    <p class="job"><a href="tel:${esc(b.phone.replace(/[^\d+]/g, ''))}">${esc(b.phone)}</a>${b.okText ? ' (texts OK)' : ' (no texts)'}<br><a href="mailto:${esc(b.email)}">${esc(b.email)}</a>${b.address ? '<br>' + esc(b.address) + ', ' + c.city : ''}</p>
    ${b.notes ? `<p class="note">${esc(b.notes)}</p>` : ''}
    <table class="lines">${Q.lines.map((l) => `<tr${l.amt < 0 ? ' class="off"' : ''}><th scope="row">${esc(l.label)}</th><td>${money(l.amt)}</td></tr>`).join('')}<tr class="tot"><th scope="row">Quoted first visit</th><td>${money(Q.first)}</td></tr></table>
    <div class="g3 g2"><div class="fd"><label for="dFirst">Final price, first visit ($)</label><input id="dFirst" inputmode="decimal" value="${B.price(b, true)}"></div>${one ? '' : `<div class="fd"><label for="dLater">Each visit after ($)</label><input id="dLater" inputmode="decimal" value="${B.price(b, false)}"></div>`}</div>
    <p class="err" id="dErr" role="alert"></p>
    <div class="fd"><label for="dNote">Office note</label><textarea id="dNote" rows="2">${esc(b.ownerNote)}</textarea></div>
    <button type="button" class="lnk" id="dPrint">Print quote and checklist</button>`;
  }
  $('p-bookings').addEventListener('input', (e) => { if (e.target.id === 'oq') { q = e.target.value; keep(bookings); } });
  $('p-bookings').addEventListener('change', (e) => {
    const t = e.target, b = open && find(open); if (t.id === 'ocity') { city = t.value; keep(bookings); return; } if (!b) return;
    if (t.id === 'dStatus') return move(b, t.value);
    if (t.id === 'dDate') { if (!t.value) { t.value = b.date; return; } b.date = t.value; B.save('owner'); return B.toast('Moved to ' + B.fmt(b.date)); }
    if (t.id === 'dSlot') { b.slot = +t.value; B.save('owner'); return B.toast('Arrival set to ' + B.slotName(b.slot)); }
    if (t.id === 'dCrew') { b.crew = t.value; B.save('owner'); return B.toast(b.crew ? b.crew + ' assigned' : 'Crew removed'); }
    if (t.id === 'dNote') { b.ownerNote = t.value; B.save('owner'); return B.toast('Note saved'); }
    if (t.id === 'dFirst' || t.id === 'dLater') { const v = t.value.replace(/[$,\s]/g, ''), n = +v; if (!v || !(n >= 0) || n > 1e5) { $('dErr').textContent = 'Enter a price of $0 or more.'; return; } b[t.id === 'dFirst' ? 'firstAdj' : 'laterAdj'] = Math.round(n * 100) / 100; B.save('owner'); B.toast('Price saved'); }
  });
  function move(b, s) {
    if (s === 'Scheduled' && !b.crew) { B.toast('Assign a crew first'); keep(bookings); $('dCrew').focus(); return; }
    b.status = s; B.save('owner'); B.toast(esc(b.name) === b.name ? b.name + ': ' + s : s);
  }
  $('p-bookings').addEventListener('click', (e) => {
    const t = e.target.closest('button, tr[data-ref], a'); if (!t || t.tagName === 'A') return;
    if (t.dataset.st) { st = t.dataset.st; return keep(bookings); }
    if (t.id === 'clr') { q = city = ''; st = 'All'; bookings(); return $('oq').focus(); }
    if (t.id === 'csv') return csv();
    if (t.id === 'dClose') return close();
    if (t.id === 'dNext') return move(find(open), t.dataset.to);
    if (t.id === 'dPrint') return B.printQuote(find(open));
    const r = e.target.closest('tr[data-ref]'); if (r) { show(r.dataset.ref); }
  });
  function show(ref) { open = ref; bookings(); $('detail').scrollTop = 0; $('detail').focus({ preventScroll: true }); }
  function close() { const r = open; open = null; bookings(); $('r-' + r)?.focus(); }
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && open && document.body.classList.contains('open') && !$('v-owner').hidden && !$('resetDlg').open) close(); });

  function csv() {
    const cell = (v) => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v) && isNaN(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    const head = ['Reference', 'Submitted', 'Status', 'Name', 'Phone', 'Email', 'Address', 'City', 'Space', 'Bedrooms/offices', 'Bathrooms/restrooms', 'Sq ft', 'Service', 'Frequency', 'Add-ons', 'Visit date', 'Arrival', 'Crew', 'Cleaners', 'Crew-hours', 'First visit $', 'Ongoing visit $', 'Client notes', 'Office note'];
    const out = [head, ...rowsNow.map((b) => [b.ref, b.created, b.status, b.name, b.phone, b.email, b.address, b.cfg.city, b.cfg.type, b.cfg.beds, b.cfg.baths, b.cfg.sqft, B.SERVICES[b.cfg.service].name, B.FREQS[b.cfg.freq].name, b.cfg.addons.map((a) => B.ADDONS[a].name).join('; '), b.date, B.slotName(b.slot), b.crew, b.quote.people, B.hrs(b.quote.firstMin), B.price(b, true), b.quote.later ? B.price(b, false) : '', b.notes, b.ownerNote])];
    const a = document.createElement('a'), u = URL.createObjectURL(new Blob(['\ufeff' + out.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' })); a.href = u; a.download = 'blancos-bookings-' + B.today() + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); B.toast(rowsNow.length + ' booking' + (rowsNow.length === 1 ? '' : 's') + ' exported');
  }

  /* ---------- Schedule ---------- */
  function schedule() {
    if (!day) { const n = nextDay(); day = n; }
    const mon = B.monday(day), days = [0, 1, 2, 3, 4].map((i) => B.addDays(mon, i)), sum = (d) => { const v = B.visits(d); return { v, min: v.reduce((a, x) => a + x.min, 0), val: v.reduce((a, x) => a + x.price, 0) }; };
    const wk = days.map(sum), mx = Math.max(600, ...wk.map((x) => x.min)), T = sum(day), pend = B.s.bookings.filter((b) => b.status === 'New Quote' && b.date === day), closed = B.s.closed.includes(day), pct = (h) => (h - 9) / 17 * 100;
    const lanes = [...B.CREWS, ...(T.v.some((x) => !x.b.crew) ? [''] : [])];
    $('p-schedule').innerHTML = `<div class="wkh"><h2>Week of ${B.fmt(mon, { month: 'long', day: 'numeric' })}</h2><p><b id="wkHours">${B.hrs(wk.reduce((a, x) => a + x.min, 0))}</b> crew-hours, <b>${wk.reduce((a, x) => a + x.v.length, 0)}</b> visits, <b>${money(wk.reduce((a, x) => a + x.val, 0))}</b></p><div><button type="button" class="ic" id="wPrev" aria-label="Previous week">←</button><button type="button" class="ic" id="wNext" aria-label="Next week">→</button></div></div>
    <div class="week" role="group" aria-label="Day">${days.map((d, i) => `<button type="button" id="dy${i}" data-day="${d}" aria-pressed="${d === day}"><b>${B.fmt(d, { weekday: 'short' })} ${+d.slice(8)}</b><i><u style="width:${wk[i].min / mx * 100}%"></u></i><small>${B.s.closed.includes(d) && !wk[i].v.length ? 'Closed' : wk[i].v.length ? B.hrs(wk[i].min) + ' hrs, ' + wk[i].v.length + (wk[i].v.length > 1 ? ' visits' : ' visit') : 'No visits'}</small></button>`).join('')}</div>
    <div class="dayh"><h2 id="dayName">${B.fmt(day, { weekday: 'long', month: 'long', day: 'numeric' })}</h2><button type="button" class="lnk" id="shut">${closed ? 'Reopen this day' : 'Close this day'}</button></div>
    ${closed ? `<p class="${T.v.length ? 'warn' : 'hint'}">${T.v.length ? 'This day is closed but still has ' + T.v.length + ' visit' + (T.v.length > 1 ? 's' : '') + '. Move or rebook.' : 'Closed. Customers cannot request this day.'}</p>` : ''}
    ${T.v.filter((x, i) => x.b.crew && T.v.slice(0, i).some((y) => y.b.crew === x.b.crew && y.end > x.start)).map((x) => `<p class="warn">${x.b.crew} has overlapping visits at ${B.clock(x.start)}. Reassign ${esc(x.b.name)} or change the time.</p>`).join('')}
    ${T.v.length ? `<div class="tl" aria-hidden="true"><div class="hrs">${[9, 12, 15, 18, 21, 24].map((h) => `<span style="left:${pct(h)}%">${B.clock(h)}</span>`).join('')}</div>${lanes.map((l) => `<div class="lane"><b>${l || 'No crew'}</b><div>${T.v.filter((x) => x.b.crew === l).map((x) => `<span class="blk${x.b.status === 'Completed' ? ' dn' : ''}" style="left:${pct(x.start)}%;width:${(Math.min(x.end, 26) - x.start) / 17 * 100}%">${esc(x.b.name.split(' ')[0])}</span>`).join('')}</div></div>`).join('')}</div>
    <table class="run"><thead><tr><th>Time</th><th>Client</th><th>Job</th><th>Crew</th><th class="r">Crew-hrs</th></tr></thead><tbody>${T.v.map((x) => `<tr><td><b>${B.clock(x.start)}</b><small>to ${B.clock(x.end)}</small></td><td><button type="button" class="nm" data-go="${x.b.ref}">${esc(x.b.name)}</button><small>${esc(x.b.address ? x.b.address + ', ' : '')}${x.b.cfg.city}</small></td><td>${x.first ? B.SERVICES[x.b.cfg.service].name : 'Standard Eco Clean'}<small>${x.b.status}${x.first ? '' : ', repeat visit'}</small></td><td>${x.b.crew || 'Not assigned'}<small>${x.people} ${x.people > 1 ? 'cleaners' : 'cleaner'}</small></td><td class="r">${B.hrs(x.min)}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="4">Day total, ${money(T.val)} booked</td><td class="r" id="dayHours">${B.hrs(T.min)}</td></tr></tfoot></table>` : closed ? '' : '<p class="empty">No confirmed visits this day.</p>'}
    ${pend.length ? `<h3>Waiting for your answer</h3><ul class="pend">${pend.map((b) => `<li><button type="button" class="nm" data-go="${b.ref}">${esc(b.name)}</button> asked for ${B.slotName(b.slot)}, ${B.hrs(b.quote.firstMin)} crew-hours</li>`).join('')}</ul>` : ''}`;
  }
  $('p-schedule').addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.day) { day = t.dataset.day; keep(schedule); } else if (t.id === 'wPrev' || t.id === 'wNext') { day = B.addDays(day, t.id === 'wNext' ? 7 : -7); keep(schedule); }
    else if (t.id === 'shut') { const x = B.s.closed, i = x.indexOf(day); i < 0 ? x.push(day) : x.splice(i, 1); B.save('owner'); B.toast(i < 0 ? 'Day closed to new requests' : 'Day reopened'); }
    else if (t.dataset.go) { st = 'All'; q = city = ''; setTab('bookings'); show(t.dataset.go); }
  });

  /* ---------- Rates ---------- */
  const sec = (title, note, cols, rows) => `<table class="rate"><caption>${title}<small>${note}</small></caption><thead><tr><th></th>${cols.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(([label, ...paths]) => `<tr><th scope="row">${esc(label)}</th>${paths.map(([p, u]) => { const v = p.split('.').reduce((o, k) => o[k], B.s.rates); return `<td><span class="u">${u === '$' ? '<i>$</i>' : ''}<input inputmode="decimal" data-rate="${p}" value="${v}" aria-label="${esc(label)}, ${u === '$' ? 'dollars' : u === '%' ? 'percent' : 'minutes'}">${u !== '$' ? '<i>' + u + '</i>' : ''}</span></td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
  const pm = (l, p) => [l, [p + '.p', '$'], [p + '.m', 'min']];
  function rates() {
    $('p-rates').innerHTML = `<div class="rhead"><p>Change a number and the customer estimate updates right away. Quotes already sent keep their original price.</p><button type="button" class="lnk" id="rDef">Restore sample rates</button></div>
    <p class="err" id="rErr" role="alert"></p>
    <div class="rates"><div>${sec('Homes', 'Standard Eco Clean', ['Price', 'Work time'], [pm('Visit base', 'home.base'), pm('Each bedroom', 'home.bed'), pm('Each bathroom', 'home.bath'), pm('Each 100 sq ft', 'home.sqft')])}
    ${sec('Offices', 'Standard Eco Clean', ['Price', 'Work time'], [pm('Visit base', 'office.base'), pm('Each private office', 'office.bed'), pm('Each restroom', 'office.bath'), pm('Each 100 sq ft', 'office.sqft')])}
    ${sec('Discounts', 'Taken off cleaning, before add-ons', ['Percent off'], [...['weekly', 'biweekly', 'monthly'].map((f) => [B.FREQS[f].name, ['freq.' + f, '%']]), ['New client, first visit', ['newClient', '%']]])}</div>
    <div>${sec('Type of clean', 'Percent of the standard price and time', ['Price', 'Work time'], Object.keys(B.SERVICES).map((k) => [B.SERVICES[k].name, ['service.' + k + '.p', '%'], ['service.' + k + '.m', '%']]))}
    ${sec('Eco add-ons', 'Flat amount per visit', ['Price', 'Work time'], Object.keys(B.ADDONS).map((k) => pm(B.ADDONS[k].name, 'addon.' + k)))}
    <div class="ex"><h3>Check your numbers</h3><table class="lines" id="rEx"></table></div></div></div>`; example();
  }
  const EX = [['3 bed, 2 bath, 1,800 sq ft, standard', {}], ['Same home, bi-weekly visit', { freq: 'biweekly' }], ['Same home, deep clean', { service: 'deep' }], ['4 offices, 2 restrooms, 3,000 sq ft', { type: 'office', beds: 4, sqft: 3000 }]];
  function example() { $('rEx').innerHTML = EX.map(([l, x]) => { const r = B.quote({ type: 'home', beds: 3, baths: 2, sqft: 1800, service: 'standard', freq: 'once', addons: [], isNew: false, ...x }, B.s.rates); return `<tr><th scope="row">${l}</th><td>${money(r.first)}</td></tr>`; }).join(''); }
  $('p-rates').addEventListener('input', (e) => {
    const t = e.target, p = t.dataset.rate; if (!p) return; const v = t.value.trim(), n = +v, off = p.startsWith('freq') || p === 'newClient', max = off ? 100 : p.startsWith('service') ? 1000 : 10000, ok = v !== '' && n >= 0 && n <= max && !(p.startsWith('service') && n === 0);
    t.setAttribute('aria-invalid', !ok); $('rErr').textContent = ok ? '' : off ? 'Enter a percent from 0 to 100. The last valid rate is still in use.' : 'Enter a number above zero, or zero where a charge is free. The last valid rate is still in use.'; if (!ok) return;
    const k = p.split('.'), last = k.pop(); k.reduce((o, x) => o[x], B.s.rates)[last] = n; B.save('rates'); example();
  });
  $('p-rates').addEventListener('focusout', (e) => { const t = e.target; if (t.dataset.rate && t.getAttribute('aria-invalid') === 'true') { t.value = t.dataset.rate.split('.').reduce((o, k) => o[k], B.s.rates); t.setAttribute('aria-invalid', false); $('rErr').textContent = ''; } });
  $('p-rates').addEventListener('click', (e) => { if (e.target.id === 'rDef') { B.s.rates = structuredClone(B.RATES); B.save('rates'); rates(); B.toast('Sample rates restored'); } });

  /* ---------- Tabs, routing, reset ---------- */
  const draw = () => ({ bookings, schedule, rates })[tab]();
  function setTab(t) { tab = t; ['bookings', 'schedule', 'rates'].forEach((k) => { $('p-' + k).hidden = k !== t; $('t-' + k).setAttribute('aria-selected', k === t); $('t-' + k).tabIndex = k === t ? 0 : -1; }); draw(); document.body.classList.toggle('open', t === 'bookings' && !!open); }
  document.querySelector('.tabs').addEventListener('click', (e) => e.target.dataset.tab && setTab(e.target.dataset.tab));
  document.querySelector('.tabs').addEventListener('keydown', (e) => { const l = ['bookings', 'schedule', 'rates'], d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { setTab(l[(l.indexOf(tab) + d + 3) % 3]); $('t-' + tab).focus(); } });
  function route() {
    const o = location.hash === '#owner'; $('v-owner').hidden = !o; $('v-customer').hidden = o; document.body.classList.toggle('own', o);
    document.querySelectorAll('[data-nav]').forEach((a) => a.dataset.nav === (o ? 'owner' : 'customer') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    document.title = o ? 'Owner dashboard: Blancos Green Cleaners demo' : 'Blancos Green Cleaners: estimate and booking demo';
    if (o) { open = null; setTab(tab); } else document.body.classList.remove('open'); scrollTo(0, 0);
  }
  addEventListener('hashchange', route);
  $('reset').onclick = () => $('resetDlg').showModal(); $('rdNo').onclick = () => $('resetDlg').close();
  $('rdYes').onclick = () => { $('resetDlg').close(); open = null; q = city = ''; st = 'All'; day = null; B.reset(); setTab(tab); B.toast('Demo data reset'); };
  B.onChange((why) => { if (!$('v-owner').hidden && !(why === 'rates' && tab === 'rates') && why !== 'reset') keep(draw); });
  route();
})();
