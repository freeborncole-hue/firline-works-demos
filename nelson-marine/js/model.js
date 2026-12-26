/* Data, sample rates, estimate math, bay calendar and browser storage. */
(function () {
  const NM = (window.NM = {});
  const KEY = 'nelson-marine-demo-v1';

  NM.TYPES = {
    runabout: { name: 'Bowrider / runabout', short: 'Bowrider / runabout', wrap: 1, drives: ['outboard', 'inboard', 'sterndrive', 'jet'] },
    wake: { name: 'Wake / surf boat', short: 'Wake / surf', wrap: 1.25, drives: ['inboard', 'sterndrive', 'jet'] },
    aluminum: { name: 'Aluminum fishing / river jet', short: 'Fishing / river jet', wrap: 0.95, drives: ['outboard', 'sterndrive', 'jet'] },
    pontoon: { name: 'Pontoon', short: 'Pontoon', wrap: 1.15, drives: ['outboard', 'sterndrive'] },
    cruiser: { name: 'Cruiser', short: 'Cruiser', wrap: 1.35, drives: ['outboard', 'inboard', 'sterndrive'] }
  };
  NM.DRIVES = {
    outboard: { name: 'Outboard 4-stroke', brands: ['Mercury', 'Yamaha', 'Honda', 'Suzuki', 'Mariner', 'Johnson', 'Tohatsu', 'Nissan', 'Other / not sure'], hp: [9.9, 25, 40, 60, 90, 115, 150, 200, 250, 300], def: 150 },
    inboard: { name: 'Inboard / V-drive', brands: ['Mercruiser', 'Volvo Penta', 'OMC', 'Other / not sure'], hp: [260, 310, 350, 400, 450], def: 350 },
    sterndrive: { name: 'Sterndrive I/O', brands: ['Mercruiser', 'Volvo Penta', 'OMC', 'Other / not sure'], hp: [135, 190, 220, 250, 300, 350, 380], def: 250 },
    jet: { name: 'Jet drive', brands: ['Mercury', 'Yamaha', 'Other / not sure'], hp: [200, 250, 310, 350, 400], def: 310 }
  };
  NM.SERVICES = {
    engine: { name: 'Oil, filter & plugs', call: 'Engine & oil', part: 'Engine and oil' },
    lower: { name: 'Impeller & lower unit', call: 'Impeller & lower unit', part: 'Impeller and drive' },
    winter: { name: 'Winterizing', call: 'Freeze protection', part: 'Cooling and fuel', extra: true },
    electrical: { name: 'Electrical & battery check', call: 'Electrical & battery', part: 'Battery and wiring' },
    wrap: { name: 'Shrink-wrap', call: 'Shrink-wrap', part: 'Cover', extra: true },
    trailer: { name: 'Trailer bearings & lights', call: 'Trailer hubs & lights', part: 'Trailer', extra: true },
    diag: { name: 'Find a problem', part: 'Diagnosis' }
  };
  NM.SYMPTOMS = {
    nostart: { name: "Won't start", parts: ['electrical', 'engine'] },
    rough: { name: 'Runs rough or EFI fault', parts: ['engine'] },
    hot: { name: 'Overheating', parts: ['lower', 'winter'] },
    shift: { name: 'Shifting or transmission', parts: ['lower'] },
    steer: { name: 'Steering', parts: ['steering'] }
  };
  NM.STATUSES = ['New Intake', 'Drop-Off Scheduled', 'In Bay / Diagnostics', 'Waiting on Parts', 'Ready for Pickup', 'Picked Up'];
  NM.TIMES = ['9:00 AM', '11:00 AM', '1:00 PM', '3:00 PM', '5:00 PM'];

  NM.RATES = {
    labor: 135, low: 10, high: 15, oil: 9, filter: 18, plug: 9, antifreeze: 7, battery: 165, wrapFt: 16,
    hours: {
      engine: { outboard: 1, inboard: 1.3, sterndrive: 1.3, jet: 1.3 },
      lower: { outboard: 1.3, inboard: 1.2, sterndrive: 2.2, jet: 1.8 },
      winter: { outboard: 0.8, inboard: 1.8, sterndrive: 1.8, jet: 1.5 }
    },
    parts: {
      lower: { outboard: 75, inboard: 70, sterndrive: 140, jet: 110 },
      winter: { outboard: 28, inboard: 34, sterndrive: 34, jet: 34 }
    },
    elecH: 0.8, elecP: 15, axleH: 1.2, axleP: 48, diagH: 1
  };

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const r1 = (n) => Math.round(n * 10) / 10;
  NM.money = (n) => '$' + Math.round(n).toLocaleString('en-US');
  NM.range = (e) => (e.total ? NM.money(e.low) + '–' + NM.money(e.high) : '$0');
  NM.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  NM.cyl = (drive, hp) => (drive === 'outboard' ? (hp < 21 ? 2 : hp < 61 ? 3 : hp < 201 ? 4 : 6) : hp < 151 ? 4 : hp < 221 ? 6 : 8);
  NM.quarts = (drive, hp) => ({ 2: 1, 3: 3, 4: drive === 'outboard' ? 5 : 4, 6: drive === 'outboard' ? 7 : 5, 8: 6 })[NM.cyl(drive, hp)];
  NM.axles = (len) => (len >= 21 ? 2 : 1);
  NM.batteries = (len) => (len >= 24 ? 2 : 1);

  /* Every line: hours x labor rate + parts. Shrink-wrap is priced by the foot, installed. */
  NM.lines = (c, r) => {
    const out = [], d = c.drive, cyl = NM.cyl(d, c.hp), q = NM.quarts(d, c.hp);
    const add = (id, detail, hours, parts, stock, flat) => {
      hours = r1(hours);
      const labor = flat == null ? hours * r.labor : 0;
      out.push({ id, name: NM.SERVICES[id].name, detail, hours, labor: Math.round(labor), parts: Math.round(flat == null ? parts : flat), amount: Math.round(labor) + Math.round(flat == null ? parts : flat), stock });
    };
    const brand = /^Other/.test(c.brand) ? '' : c.brand + ' ';
    c.services.forEach((id) => {
      if (id === 'engine') add(id, q + ' qt oil, filter, ' + cyl + ' spark plugs', r.hours.engine[d] + cyl * 0.1, q * r.oil + r.filter + cyl * r.plug, [brand + 'oil and filter, ' + q + ' qt', brand + 'spark plugs, set of ' + cyl]);
      if (id === 'lower') {
        const t = { outboard: ['Impeller kit, gear lube, prop check', ['Water pump impeller kit', 'Gear lube and seals']], inboard: ['Raw-water impeller, gear fluid, shaft packing check', ['Raw-water impeller kit', 'V-drive gear fluid']], sterndrive: ['Impeller kit, gear lube, bellows check', ['Water pump impeller kit', 'Gear lube and drive gasket']], jet: ['Pump impeller and wear ring check, bearing grease', ['Jet pump wear ring', 'Pump bearing grease and seals']] }[d];
        add(id, t[0], r.hours.lower[d], r.parts.lower[d], t[1]);
      }
      if (id === 'winter') {
        const ballast = c.type === 'wake', gal = { outboard: 0, inboard: 5, sterndrive: 4, jet: 4 }[d] + (ballast ? 4 : 0);
        add(id, (d === 'outboard' ? 'Fog engine, drain, stabilize fuel' : 'Drain block, ' + gal + ' gal antifreeze, stabilize fuel') + (ballast ? ', ballast lines' : ''), r.hours.winter[d] + (ballast ? 0.7 : 0), r.parts.winter[d] + gal * r.antifreeze, ['Fuel stabilizer and fogging oil'].concat(gal ? ['Marine antifreeze, ' + gal + ' gal'] : []));
      }
      if (id === 'electrical') {
        const n = NM.batteries(c.length);
        add(id, 'Load test ' + (n > 1 ? n + ' batteries' : 'battery') + ', charging, lights' + (c.battery ? '; replace ' + (n > 1 ? 'both batteries' : 'battery') : ''), r.elecH + (n - 1) * 0.4, r.elecP + (c.battery ? n * r.battery : 0), c.battery ? ['Marine battery x ' + n] : []);
      }
      if (id === 'wrap') add(id, c.length + ' ft at ' + NM.money(r.wrapFt * NM.TYPES[c.type].wrap) + '/ft, installed', c.length * 0.1, 0, ['Shrink film and vents, ' + (c.length + 4) + ' ft'], c.length * r.wrapFt * NM.TYPES[c.type].wrap);
      if (id === 'trailer') { const a = NM.axles(c.length); add(id, 'Repack ' + a * 2 + ' hubs, seals, test lights', a * r.axleH + 0.3, a * r.axleP, ['Bearing and seal kits x ' + a * 2]); }
      if (id === 'diag') add(id, NM.SYMPTOMS[c.symptom].name + ', first ' + (r.diagH === 1 ? 'hour' : r.diagH + ' hours'), r.diagH, 0, []);
    });
    return out;
  };
  NM.estimate = (c, r) => {
    const lines = NM.lines(c, r), total = lines.reduce((s, l) => s + l.amount, 0), hours = r1(lines.reduce((s, l) => s + l.hours, 0));
    const five = (n) => Math.round(n / 5) * 5;
    return { lines, total, hours, days: Math.max(1, Math.ceil(hours / 6)), low: five(total * (1 - r.low / 100)), high: five(total * (1 + r.high / 100)) };
  };

  /* Dates */
  const iso = (NM.iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'));
  const parse = (NM.parse = (s) => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)));
  const plus = (NM.plus = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); });
  NM.today = () => iso(new Date());
  NM.monday = () => plus(NM.today(), -((new Date().getDay() + 6) % 7) + (new Date().getDay() % 6 ? 0 : 7));
  NM.weekdays = (from) => Array.from({ length: 35 }, (_, i) => plus(from, i)).filter((s) => parse(s).getDay() % 6);
  NM.short = (s) => parse(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  NM.dayNo = (s, i) => (i === 0 || s.slice(8) === '01' || (NM.parse(s).getDay() === 1 && +s.slice(8) < 4) ? NM.short(s) : +s.slice(8));
  NM.nice = (s, y) => parse(s).toLocaleDateString('en-US', Object.assign({ weekday: 'short', month: 'short', day: 'numeric' }, y ? { year: 'numeric' } : {}));
  const nth = (y, m, wd, n) => { const d = new Date(y, m, 1); d.setDate(1 + ((wd - d.getDay() + 7) % 7) + (n - 1) * 7); return d; };
  NM.holiday = (s) => {
    const y = +s.slice(0, 4), list = [];
    const fixed = (yy, m, day, name) => { const d = new Date(yy, m, day), w = d.getDay(); if (w === 6) d.setDate(day - 1); if (w === 0) d.setDate(day + 1); list.push([iso(d), name]); };
    fixed(y, 0, 1, "New Year's"); fixed(y + 1, 0, 1, "New Year's"); fixed(y, 6, 4, 'July 4'); fixed(y, 11, 25, 'Christmas');
    const mem = new Date(y, 5, 0); while (mem.getDay() !== 1) mem.setDate(mem.getDate() - 1);
    list.push([iso(mem), 'Memorial Day'], [iso(nth(y, 8, 1, 1)), 'Labor Day'], [iso(nth(y, 10, 4, 4)), 'Thanksgiving']);
    const h = list.find((x) => x[0] === s); return h ? h[1] : '';
  };
  const shut = (st, s) => { const w = parse(s).getDay(); return w === 0 || w === 6 || !!NM.holiday(s) || !!(st.days[s] && st.days[s].closed); };
  NM.span = (st, from, n) => { const out = []; let d = from, guard = 0; while (out.length < n && guard++ < 400) { if (!shut(st, d)) out.push(d); d = plus(d, 1); } return out; };
  NM.cap = (st, s) => (st.days[s] && st.days[s].cap != null ? st.days[s].cap : st.cap);
  NM.jobsOn = (st, s, skip) => st.jobs.filter((j) => {
    if (j.id === skip || !['New Intake', 'Drop-Off Scheduled', 'In Bay / Diagnostics'].includes(j.status)) return false;
    const sp = NM.span(st, j.date, j.est.days);
    return sp.includes(s) || (j.status === 'In Bay / Diagnostics' && s === NM.today() && sp[sp.length - 1] < s);
  });
  NM.used = (st, s, skip) => (st.load[s] || 0) + NM.jobsOn(st, s, skip).length;
  NM.free = (st, s, skip) => Math.max(0, NM.cap(st, s) - NM.used(st, s, skip));
  NM.day = (st, s, need, skip) => {
    const w = parse(s).getDay();
    if (s <= NM.today()) return { state: 'past', label: 'Past' };
    if (w === 0 || w === 6) return { state: 'weekend', label: 'Closed' };
    if (NM.holiday(s)) return { state: 'holiday', label: NM.holiday(s) };
    if (st.days[s] && st.days[s].closed) return { state: 'closed', label: 'Closed' };
    const free = NM.free(st, s, skip);
    if (!free) return { state: 'full', label: 'Full', free };
    if ((need || 1) > 1 && NM.span(st, s, need).some((d) => !NM.free(st, d, skip))) return { state: 'short', label: 'Under ' + need + ' days', free };
    return { state: 'open', label: free + ' open', free };
  };

  /* Storage */
  const seedLoad = () => {
    const out = {}; let d = NM.today();
    for (let i = 0; i < 100; i++) { d = plus(d, 1); let h = 7; for (const ch of d) h = (h * 31 + ch.charCodeAt(0)) % 9973; const lim = i < 35 ? [3, 1, 2, 0, 2, 1, 3, 1] : [1, 0, 2, 0, 1, 0, 1, 0]; out[d] = lim[h % 8]; }
    return out;
  };
  const partsFor = (est, state) => est.lines.flatMap((l) => l.stock).map((n) => ({ name: n, ordered: state > 0, here: state > 1 }));
  NM.partsFor = partsFor;
  const seed = () => {
    const st = { v: 1, seq: 1045, cap: 3, days: {}, load: seedLoad(), rates: clone(NM.RATES), jobs: [] };
    const back = (n) => { let d = NM.today(); while (n) { d = plus(d, -1); if (!shut(st, d)) n--; } return d; };
    const ago = (n) => new Date(Date.now() - n * 36e5).toISOString();
    const mk = (id, hrs, status, date, time, who, cfg, extra) => {
      const est = NM.estimate(cfg, st.rates);
      st.jobs.push(Object.assign({ id, created: ago(hrs), status, date, time, cfg, est, parts: partsFor(est, status === 'New Intake' ? 0 : 2), note: '', photos: [], insurance: false, make: '', msg: '' }, who, extra));
    };
    mk('NM-1044', 3, 'New Intake', NM.span(st, plus(NM.today(), 6), 1)[0], '9:00 AM', { name: 'Carla Dunning', phone: '503-555-0142', email: 'carla.dunning@example.com' }, { type: 'wake', length: 22, drive: 'inboard', brand: 'Mercruiser', hp: 350, services: ['winter', 'wrap'], battery: false, symptom: 'nostart' }, { make: '2016 V-drive surf boat', msg: 'Ballast bags are still in. Please drain those too.' });
    mk('NM-1042', 50, 'In Bay / Diagnostics', back(1), '11:00 AM', { name: 'Ed Varga', phone: '503-555-0117', email: 'ed.varga@example.com' }, { type: 'aluminum', length: 18, drive: 'outboard', brand: 'Yamaha', hp: 115, services: ['lower', 'diag'], battery: false, symptom: 'hot' }, { make: '2012 welded river sled', msg: 'Alarm goes off after ten minutes on plane.', note: 'Weak telltale stream. Pulling the lower unit first.' });
    mk('NM-1039', 120, 'Waiting on Parts', back(3), '1:00 PM', { name: 'Priya Nand', phone: '971-555-0163', email: 'priya.nand@example.com' }, { type: 'cruiser', length: 26, drive: 'sterndrive', brand: 'Volvo Penta', hp: 300, services: ['engine', 'lower', 'winter'], battery: false, symptom: 'nostart' }, { make: '2008 express cruiser', msg: 'Would like it done before New Year if possible.' });
    st.jobs[2].parts.forEach((p, i) => { p.here = i !== 2 && i !== 3; });
    mk('NM-1036', 190, 'Ready for Pickup', back(5), '9:00 AM', { name: 'Tom Hasek', phone: '503-555-0188', email: 'tom.hasek@example.com' }, { type: 'pontoon', length: 24, drive: 'outboard', brand: 'Honda', hp: 150, services: ['engine', 'electrical', 'trailer'], battery: true, symptom: 'nostart' }, { make: '2019 24 ft pontoon' });
    st.jobs.forEach((j) => NM.span(st, j.date, j.est.days).forEach((d) => { st.load[d] = Math.min(1, st.load[d] || 0); }));
    return st;
  };
  let mem = null;
  NM.load = () => {
    if (mem) return mem;
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return (mem = s); } catch (e) { /* unreadable: start fresh */ }
    mem = seed(); NM.save(); return mem;
  };
  NM.save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); return true; } catch (e) { return false; } };
  NM.reset = () => { mem = seed(); NM.save(); };
  window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) { mem = null; NM.refresh(); } });

  NM.submit = (cfg, who) => {
    const st = NM.load(), est = NM.estimate(cfg, st.rates);
    if (NM.day(st, who.date, est.days).state !== 'open') return null;
    const job = Object.assign({ id: 'NM-' + st.seq++, created: new Date().toISOString(), status: 'New Intake', cfg: clone(cfg), est, parts: partsFor(est, 0), note: '' }, who);
    st.jobs.unshift(job);
    if (!NM.save()) { job.photos = []; job.photosDropped = true; NM.save(); }
    return job;
  };
})();
