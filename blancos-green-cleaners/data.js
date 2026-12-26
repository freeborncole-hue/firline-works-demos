/* Rates, pricing engine, sample data and storage. All prices and minutes are placeholders. */
(function () {
  const KEY = 'bgc-demo-v1';
  const RATES = {
    home: { base: { p: 70, m: 45 }, bed: { p: 18, m: 15 }, bath: { p: 28, m: 25 }, sqft: { p: 3.5, m: 3 } },
    office: { base: { p: 80, m: 40 }, bed: { p: 14, m: 10 }, bath: { p: 26, m: 20 }, sqft: { p: 3, m: 2.5 } },
    service: { standard: { p: 100, m: 100 }, deep: { p: 150, m: 160 }, move: { p: 165, m: 175 }, post: { p: 190, m: 210 } },
    addon: { fridge: { p: 30, m: 25 }, oven: { p: 35, m: 35 }, windows: { p: 60, m: 60 }, pet: { p: 35, m: 30 }, base: { p: 45, m: 45 }, laundry: { p: 25, m: 30 } },
    freq: { weekly: 20, biweekly: 15, monthly: 10 },
    newClient: 10
  };
  const SERVICES = {
    standard: { name: 'Standard Eco Clean', note: 'Regular upkeep, every room' },
    deep: { name: 'Deep Clean', note: 'Built-up grime and detail work' },
    move: { name: 'Move-In / Move-Out', note: 'Empty rooms, top to bottom' },
    post: { name: 'Post-Construction', note: 'Fine dust and builder residue' }
  };
  const FREQS = {
    once: { name: 'One-Time', every: 'one visit', step: 0, year: 1 },
    weekly: { name: 'Weekly', every: 'every week', step: 7, year: 52 },
    biweekly: { name: 'Bi-Weekly', every: 'every 2 weeks', step: 14, year: 26 },
    monthly: { name: 'Monthly', every: 'every 4 weeks', step: 28, year: 13 }
  };
  const ADDONS = {
    fridge: { name: 'Inside Fridge', room: 'kitchen', task: 'Empty, wipe and dry shelves and drawers inside the fridge' },
    oven: { name: 'Inside Oven', room: 'kitchen', task: 'Degrease the oven interior, racks and door glass' },
    windows: { name: 'Interior Windows', room: 'all', task: 'Wash interior window glass and wipe the sills' },
    pet: { name: 'Pet Hair Treatment', room: 'soft', task: 'Lift pet hair from rugs, upholstery and floor edges' },
    base: { name: 'Baseboards & Blinds', room: 'all', task: 'Hand-wipe baseboards and dust the blinds' },
    laundry: { name: 'Laundry Fold', room: 'laundry', task: 'Run one load, then fold and stack it', homeOnly: true }
  };
  const CITIES = ['Tualatin', 'Tigard', 'Beaverton', 'Lake Oswego', 'West Linn', 'Sherwood', 'Wilsonville', 'Hillsboro'];
  const SLOTS = [9, 11, 13, 15, 17, 19, 21, 23];
  const CREWS = ['Crew A', 'Crew B'];
  const STATUSES = ['New Quote', 'Confirmed', 'Scheduled', 'Completed', 'Recurring Active'];
  const OPEN_FROM = 9, OPEN_TO = 26; /* 9 AM to 2 AM, weekdays, from their website */

  const r0 = Math.round;
  function quote(c, R) {
    const T = R[c.type], S = R.service[c.service], home = c.type === 'home';
    const recurring = c.freq !== 'once', disc = recurring ? R.freq[c.freq] : 0;
    const lines = [], add = (k, label, amt) => { lines.push({ k, label, amt }); return amt; };
    let core = add('base', 'Visit base', r0(T.base.p));
    core += add('bed', c.beds + ' ' + (home ? 'bedroom' : 'private office') + (c.beds > 1 ? 's' : ''), r0(T.bed.p * c.beds));
    core += add('bath', c.baths + ' ' + (home ? 'bathroom' : 'restroom') + (c.baths > 1 ? 's' : ''), r0(T.bath.p * c.baths));
    core += add('sqft', c.sqft.toLocaleString('en-US') + ' sq ft', r0(T.sqft.p * c.sqft / 100));
    const extra = r0(core * (S.p / 100 - 1));
    if (extra) add('service', SERVICES[c.service].name + ' level', extra);
    const firstCore = core + extra;
    const fd = r0(firstCore * disc / 100);
    if (fd) add('freq', FREQS[c.freq].name + ' plan, ' + disc + '% off', -fd);
    let extras = 0, exMin = 0;
    c.addons.forEach((a) => { extras += add('add-' + a, ADDONS[a].name, r0(R.addon[a].p)); exMin += R.addon[a].m; });
    let first = firstCore - fd + extras;
    const nc = c.isNew ? r0(first * R.newClient / 100) : 0;
    if (nc) add('new', 'New client, ' + R.newClient + '% off first visit', -nc);
    first -= nc;
    const repeatAdd = recurring && c.addonsEvery;
    const ongoing = recurring ? core - r0(core * disc / 100) + (repeatAdd ? extras : 0) : 0;
    const coreMin = T.base.m + T.bed.m * c.beds + T.bath.m * c.baths + T.sqft.m * c.sqft / 100;
    const firstMin = coreMin * S.m / 100 + exMin, ongoingMin = recurring ? coreMin + (repeatAdd ? exMin : 0) : 0;
    return { lines, core, first, ongoing, save: recurring ? r0(core * disc / 100) : 0, disc, firstMin: r0(firstMin), ongoingMin: r0(ongoingMin), ...crew(firstMin), later: recurring ? crew(ongoingMin) : null };
  }
  /* Bigger jobs get more people. Time on site rounds up to 15 minutes. */
  function crew(min) {
    const people = min <= 150 ? 1 : min <= 420 ? 2 : min <= 720 ? 3 : 4;
    return { people, onSite: Math.max(30, Math.ceil(min / people / 15) * 15) };
  }

  /* Rooms and checklists */
  function rooms(c) {
    const o = c.type === 'office', out = [
      { id: 'living', kind: o ? 'work' : 'living', name: o ? 'Open workspace' : 'Living room', short: o ? 'Workspace' : 'Living' },
      { id: 'kitchen', kind: 'kitchen', name: o ? 'Break room' : 'Kitchen', short: o ? 'Break room' : 'Kitchen' }];
    for (let i = 1; i <= c.beds; i++) out.push({ id: 'bed' + i, kind: o ? 'desk' : 'bed', name: (o ? 'Office ' : 'Bedroom ') + i, short: (o ? 'Office ' : 'Bed ') + i });
    for (let i = 1; i <= c.baths; i++) out.push({ id: 'bath' + i, kind: 'bath', name: (o ? 'Restroom ' : 'Bathroom ') + i, short: (o ? 'Restroom ' : 'Bath ') + i });
    out.push({ id: 'laundry', kind: o ? 'supply' : 'laundry', name: o ? 'Supply room' : 'Laundry', short: o ? 'Supply' : 'Laundry' });
    if (c.beds <= 2) out.push({ id: 'dining', kind: o ? 'reception' : 'dining', name: o ? 'Reception' : 'Dining area', short: o ? 'Reception' : 'Dining' });
    return out;
  }
  const BASE = {
    living: ['Dust surfaces, shelves and frames', 'Wipe light switches and door handles', 'Vacuum rugs and mop hard floors'],
    work: ['Wipe desks and shared surfaces', 'Disinfect phones, switches and handles', 'Empty bins, then vacuum and mop'],
    kitchen: ['Wipe counters, backsplash and table', 'Clean the sink, faucet and stovetop', 'Wipe appliance fronts and the microwave', 'Sweep and mop the floor'],
    bed: ['Dust furniture and window ledges', 'Make the bed', 'Vacuum or mop, edges included'],
    desk: ['Wipe the desk, chair and handles', 'Empty bins', 'Vacuum or mop, edges included'],
    bath: ['Scrub the tub or shower, sink and toilet', 'Polish mirrors and fixtures', 'Disinfect high-touch points', 'Mop the floor'],
    laundry: ['Wipe the washer and dryer exteriors', 'Clear lint and sweep behind the door', 'Mop the floor'],
    supply: ['Tidy shelves and restock paper goods', 'Sweep and mop the floor'],
    dining: ['Wipe the table and chairs', 'Dust the light fixture', 'Vacuum or mop'],
    reception: ['Wipe the front desk and seating', 'Clean the entry glass', 'Vacuum mats and mop']
  };
  const LEVEL = {
    standard: {},
    deep: { any: ['Wash door frames, trim and vents'], kitchen: ['Degrease the range hood and cabinet fronts'], bath: ['Descale glass and scrub grout lines'] },
    move: { any: ['Clean inside empty closets and drawers', 'Spot-clean marks on walls and doors'], kitchen: ['Clean inside all cabinets'], bath: ['Clean inside vanities and medicine cabinets'] },
    post: { any: ['HEPA-vacuum fine dust, ceiling to floor', 'Remove stickers, tape and paint specks'], kitchen: ['Clear dust from inside cabinets'], bath: ['Clean grout haze from tile'] }
  };
  function checklist(room, c) {
    const L = LEVEL[c.service], list = BASE[room.kind].filter((t) => !(t === 'Make the bed' && (c.service === 'move' || c.service === 'post'))).map((t) => ({ t }));
    [].concat(L.any || [], L[room.kind] || []).forEach((t) => list.push({ t, tag: SERVICES[c.service].name }));
    const soft = ['living', 'bed', 'work', 'desk'].includes(room.kind);
    c.addons.forEach((a) => { const A = ADDONS[a]; if (A.room === 'all' || A.room === room.id || (A.room === 'soft' && soft)) list.push({ t: A.task, tag: 'Add-on', add: a }); });
    return list;
  }

  /* Dates are plain YYYY-MM-DD strings, compared in UTC so daylight saving never shifts a visit. */
  const pad = (n) => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const toD = (s) => new Date(s + 'T12:00:00Z');
  const addDays = (s, n) => { const d = toD(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const dow = (s) => toD(s).getUTCDay();
  const diff = (a, b) => Math.round((toD(b) - toD(a)) / 864e5);
  const monday = (s) => addDays(s, -((dow(s) + 6) % 7));
  const fmt = (s, o) => toD(s).toLocaleDateString('en-US', { timeZone: 'UTC', ...(o || { weekday: 'short', month: 'short', day: 'numeric' }) });
  const h12 = (h) => ((h % 24) % 12 || 12), ap = (h) => (h % 24 < 12 ? 'AM' : 'PM');
  const slotName = (h) => (ap(h) === ap(h + 2) ? h12(h) : h12(h) + ' ' + ap(h)) + '–' + h12(h + 2) + ' ' + ap(h + 2);
  const clock = (h) => { const w = Math.floor(h), m = Math.round((h - w) * 60); return h12(w) + (m ? ':' + pad(m) : '') + ' ' + ap(w); };
  const dur = (min) => { const h = Math.floor(min / 60), m = min % 60; return (h ? h + ' hr' : '') + (h && m ? ' ' : '') + (m ? m + ' min' : ''); };
  const money = (n) => (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
  const hrs = (min) => (Math.round(min / 6) / 10).toLocaleString('en-US');

  /* Storage, with an in-memory fallback if the browser blocks localStorage */
  let S, mem = null;
  const subs = [];
  function seed() {
    const R = structuredClone(RATES), t = today(), y = +t.slice(0, 4), closed = [y + '-12-25', (y + 1) + '-01-01', (y + 1) + '-12-25'];
    const work = []; for (let d = addDays(t, 1); work.length < 6; d = addDays(d, 1)) if (dow(d) % 6 && !closed.includes(d)) work.push(d);
    const mk = (n, ago, cfg, x) => { const c = { type: 'home', beds: 3, baths: 2, sqft: 1800, service: 'standard', freq: 'once', addons: [], addonsEvery: false, city: 'Tualatin', isNew: true, ...cfg }; return { ref: 'BGC-' + n, created: new Date(Date.now() - ago * 36e5).toISOString(), cfg: c, quote: quote(c, R), crew: '', email: '', address: '', notes: '', okText: true, firstAdj: null, laterAdj: null, ownerNote: '', sample: true, ...x }; };
    return { rates: R, closed, bookings: [
      mk(1044, 3, { beds: 4, baths: 3, sqft: 2600, service: 'deep', freq: 'biweekly', addons: ['oven', 'pet'], city: 'Lake Oswego' }, { status: 'New Quote', date: work[2], slot: 9, name: 'Dana Whitlock', phone: '(503) 555-0142', email: 'dana.w@example.com', address: '118 Sample Ridge Ln', notes: 'Two dogs. Problem area: grout in the main shower.' }),
      mk(1043, 26, { type: 'office', beds: 4, baths: 2, sqft: 3200, freq: 'weekly', addons: ['fridge'], addonsEvery: true, city: 'Tigard' }, { status: 'Confirmed', date: work[1], slot: 19, crew: 'Crew B', name: 'Marcus Oyelaran', phone: '(503) 555-0117', email: 'marcus@example.com', address: '40 Example Pkwy, Suite 210', notes: 'After 7 PM only. Alarm code comes by phone.' }),
      mk(1042, 52, { beds: 2, baths: 1, sqft: 1050, service: 'move', addons: ['fridge', 'oven', 'windows'], city: 'Beaverton' }, { status: 'Scheduled', date: work[0], slot: 13, crew: 'Crew A', name: 'Priya Raman', phone: '(971) 555-0163', email: 'priya.r@example.com', address: '905 Placeholder Ct, Unit 6', notes: 'Unit is empty. Keys in the lockbox.' }),
      mk(1041, 400, { beds: 3, baths: 2, sqft: 1900, freq: 'weekly', addons: ['base'], city: 'Tualatin', isNew: false }, { status: 'Recurring Active', date: addDays(work[0], -14), slot: 9, crew: 'Crew A', name: 'Helen Brandt', phone: '(503) 555-0188', email: 'helen.b@example.com', address: '27 Demo Meadow Dr', notes: 'Please use fragrance-free products.' })
    ] };
  }
  function load() { try { const x = JSON.parse(localStorage.getItem(KEY)); if (x && Array.isArray(x.bookings) && x.rates) return x; } catch (e) { /* fall through to sample data */ } return mem || seed(); }
  function save(why) { mem = S; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* memory only */ } subs.forEach((f) => f(why)); }
  S = load(); save('init');
  addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) { S = load(); subs.forEach((f) => f('sync')); } });

  /* Schedule */
  const holds = (b) => b.status !== 'New Quote';
  const occurs = (b, d) => { if (b.date === d) return true; const n = diff(b.date, d), st = FREQS[b.cfg.freq].step; return b.status === 'Recurring Active' && st > 0 && n > 0 && n % st === 0; };
  function visits(d, all) {
    return S.bookings.filter((b) => (all || holds(b)) && occurs(b, d)).map((b) => { const first = b.date === d, q = b.quote, c = first || !q.later ? q : q.later;
      return { b, first, start: b.slot, end: b.slot + c.onSite / 60, people: c.people, min: first ? q.firstMin : q.ongoingMin, price: price(b, first) }; }).sort((x, y) => x.start - y.start);
  }
  const price = (b, first) => first ? (b.firstAdj ?? b.quote.first) : (b.laterAdj ?? b.quote.ongoing);
  /* '' if a crew is free for the whole visit, otherwise the reason it is not. */
  function slotBlock(d, h, onSite, skip) {
    const e = h + onSite / 60; if (e > OPEN_TO) return 'Runs past 2 AM';
    const v = visits(d).filter((x) => x.b.ref !== skip && x.start < e && x.end > h);
    const peak = Math.max(0, ...[h, ...v.map((x) => Math.max(h, x.start))].map((t) => v.filter((x) => x.start <= t && x.end > t).length));
    return peak >= CREWS.length ? 'Crews booked' : '';
  }
  function dayBlock(d) { return d <= today() ? 'Past' : dow(d) % 6 === 0 ? 'Weekend' : S.closed.includes(d) ? 'Closed' : ''; }
  const clash = (b, d) => b.crew && visits(d, true).find((x) => x.b.ref !== b.ref && x.b.crew === b.crew && x.start < b.slot + b.quote.onSite / 60 && x.end > b.slot);

  window.BGC = {
    RATES, SERVICES, FREQS, ADDONS, CITIES, SLOTS, CREWS, STATUSES, quote, rooms, checklist, visits, price, slotBlock, dayBlock, clash,
    today, addDays, dow, diff, monday, fmt, slotName, clock, dur, money, hrs, save,
    get s() { return S; }, onChange: (f) => subs.push(f), reset() { S = seed(); save('reset'); },
    nextRef: () => 'BGC-' + (Math.max(1040, ...S.bookings.map((b) => +b.ref.slice(4) || 0)) + 1),
    esc: (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'),
    toast(t) { const e = document.getElementById('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => e.classList.remove('on'), 2600); }
  };
})();
