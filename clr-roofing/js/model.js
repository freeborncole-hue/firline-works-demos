/* Rates, roof math, leads, calendar and storage. Every price here is a sample, not CLR Roofing pricing. */
(function () {
  'use strict';
  const KEY = 'clr-roofing-demo-v1';

  const SERVICES = {
    replace: { name: 'Full roof replacement', short: 'Replacement' },
    metal: { name: 'Standing seam metal', short: 'Metal roof' },
    flat: { name: 'Flat or low-slope commercial', short: 'Low-slope' },
    repair: { name: 'Leak or storm repair', short: 'Repair' }
  };
  const MATERIALS = {
    arch: { name: 'Architectural shingles', note: 'Layered asphalt, the everyday choice' },
    impact: { name: 'Impact-resistant designer', note: 'Heavier shingle, slate-look cut' },
    metal: { name: 'Standing seam metal', note: 'Raised seams, hidden fasteners' },
    tpo: { name: 'TPO membrane', note: 'Welded sheet for flat roofs' }
  };
  const PITCHES = { 4: 'Low', 6: 'Medium', 9: 'Steep', 12: 'Very steep' };
  const SHAPES = { simple: 'Simple gable', hip: 'Hip and valleys', complex: 'Multi-dormer' };
  const COLORS = {
    charcoal: { name: 'Charcoal', hex: '#474b50' },
    weathered: { name: 'Weathered Wood', hex: '#7d6c5a' },
    slate: { name: 'Pacific Slate', hex: '#5b6f7e' },
    black: { name: 'Matte Black', hex: '#2a2c2f' },
    green: { name: 'Forest Green', hex: '#36553f' },
    terracotta: { name: 'Terracotta', hex: '#a9583a' }
  };
  const TPO_COLORS = {
    white: { name: 'White', hex: '#e9ebea' },
    gray: { name: 'Light Gray', hex: '#b9bec1' },
    tan: { name: 'Tan', hex: '#cdbfa5' }
  };
  const ISSUES = { leak: 'Active leak', wind: 'Missing or lifted roofing', storm: 'Storm or tree damage', flashing: 'Failed flashing' };
  const WINDOWS = [{ id: 'a', t: '8:00–10:00 AM', s: '8 AM' }, { id: 'b', t: '10:30 AM–12:30 PM', s: '10:30' }, { id: 'c', t: '1:30–3:30 PM', s: '1:30' }];
  const STATUSES = ['New Lead', 'Inspection Booked', 'Bid Sent', 'Approved', 'Scheduled', 'Completed'];

  const DEFAULT_RATES = {
    sq_arch: 465, sq_impact: 640, sq_metal: 1150, sq_tpo: 890,
    pm_4: 1, pm_6: 1.05, pm_9: 1.22, pm_12: 1.45,
    st_1: 1, 'st_1.5': 1.04, st_2: 1.08, st_3: 1.18,
    cx_simple: 1, cx_hip: 1.07, cx_complex: 1.16,
    wa_simple: 10, wa_hip: 15, wa_complex: 20,
    tear: 85, setup: 850,
    skyFlash: 480, skyReplace: 1450, cricket: 950, gutter: 14, ridge: 12,
    call: 450, repairMult: 1.35, tarp: 425,
    prod_arch: 14, prod_impact: 12, prod_metal: 6, prod_tpo: 10,
    low: 8, high: 12
  };
  const RATE_GROUPS = [
    ['Material and install, per square', [['sq_arch', 'Architectural shingles', '$'], ['sq_impact', 'Impact-resistant designer', '$'], ['sq_metal', 'Standing seam metal', '$'], ['sq_tpo', 'TPO membrane', '$']]],
    ['Pitch multiplier', [['pm_4', '4/12 low', '×'], ['pm_6', '6/12 medium', '×'], ['pm_9', '9/12 steep', '×'], ['pm_12', '12/12 very steep', '×']]],
    ['Height multiplier', [['st_1', '1 story', '×'], ['st_1.5', '1.5 stories', '×'], ['st_2', '2 stories', '×'], ['st_3', '3 stories', '×']]],
    ['Roof shape multiplier', [['cx_simple', 'Simple gable', '×'], ['cx_hip', 'Hip and valleys', '×'], ['cx_complex', 'Multi-dormer', '×']]],
    ['Waste added to order', [['wa_simple', 'Simple gable', '%'], ['wa_hip', 'Hip and valleys', '%'], ['wa_complex', 'Multi-dormer', '%']]],
    ['Tear-off and setup', [['tear', 'Tear-off, per layer per square', '$'], ['setup', 'Setup, protection and haul-away', '$']]],
    ['Add-ons', [['skyFlash', 'Skylight reflash, each', '$'], ['skyReplace', 'Skylight replace, each', '$'], ['cricket', 'Chimney cricket', '$'], ['gutter', 'Seamless gutter, per ft', '$'], ['ridge', 'Ridge vent, per ft', '$']]],
    ['Repairs', [['call', 'Repair visit', '$'], ['repairMult', 'Small-area multiplier', '×'], ['tarp', 'Emergency tarp', '$']]],
    ['Crew pace, squares per day', [['prod_arch', 'Architectural shingles', 'sq'], ['prod_impact', 'Impact-resistant designer', 'sq'], ['prod_metal', 'Standing seam metal', 'sq'], ['prod_tpo', 'TPO membrane', 'sq']]],
    ['Range around the midpoint', [['low', 'Below', '%'], ['high', 'Above', '%']]]
  ];

  const DEFAULT_PLAN = {
    service: 'replace', footprint: 1800, stories: '1', pitch: '6', shape: 'simple', material: 'arch', color: 'charcoal', tpoColor: 'white',
    layers: '1', skylights: 0, skyMode: 'replace', cricket: false, gutters: false, ridge: false,
    issue: 'leak', repairArea: 200, tarp: false
  };

  const isFlat = (p) => p.material === 'tpo';
  /* Slope length over flat length: how much more roof there is than the plan it covers. */
  const slopeFactor = (p) => isFlat(p) ? Math.hypot(1, 0.25 / 12) : Math.hypot(1, +p.pitch / 12);
  const EAVES = 1.08; // eaves and rakes past the walls

  function dims(p) {
    const w = Math.sqrt(p.footprint * 1.5), d = w / 1.5;
    const flat = isFlat(p);
    return {
      w, d,
      gutterFt: Math.round(flat || p.shape !== 'simple' ? 2 * (w + d) : 2 * w),
      ridgeFt: flat ? 0 : Math.round(p.shape === 'hip' ? (w - d) + d * 0.9 : p.shape === 'complex' ? w * 1.4 : w)
    };
  }

  function estimate(p, r) {
    const flat = isFlat(p), g = dims(p), sf = slopeFactor(p), repair = p.service === 'repair';
    const shape = flat ? 'simple' : p.shape;
    const roofSq = p.footprint * EAVES * sf / 100;            // measured roof surface
    const workSq = repair ? p.repairArea / 100 : roofSq;      // surface being worked on
    const waste = r['wa_' + shape];
    const squares = repair ? Math.ceil(workSq * (1 + waste / 100) * 10 - 1e-9) / 10 : Math.ceil(workSq * (1 + waste / 100) - 1e-9);
    const pm = flat ? 1 : r['pm_' + p.pitch], st = r['st_' + p.stories], cx = r['cx_' + shape];
    const lines = [], add = (k, label, v) => { if (Math.round(v)) lines.push({ k, label, v: Math.round(v) }); };
    const n = (x) => (Math.round(x * 10) / 10).toLocaleString('en-US');
    if (repair) add('call', 'Repair visit and leak trace', r.call); else add('setup', 'Setup, protection and haul-away', r.setup);
    const cover = squares * r['sq_' + p.material] * (repair ? r.repairMult : 1);
    add('cover', MATERIALS[p.material].name + ', ' + n(squares) + ' squares', cover);
    add('pitch', 'Steep-roof labor, ' + p.pitch + '/12', cover * (pm - 1));
    add('stories', 'Height access, ' + p.stories + ' stories', cover * (st - 1));
    if (!flat) add('shape', shape === 'hip' ? 'Hips and valleys' : 'Dormer and valley work', cover * (cx - 1));
    if (+p.layers) add('tear', 'Tear-off, ' + p.layers + (p.layers === '1' ? ' layer' : ' layers') + ' over ' + n(workSq) + ' squares', workSq * +p.layers * r.tear);
    if (repair && p.tarp) add('tarp', 'Emergency tarp', r.tarp);
    if (p.skylights) add('sky', (p.skyMode === 'replace' ? 'Replace ' : 'Reflash ') + p.skylights + (p.skylights === 1 ? ' skylight' : ' skylights'), p.skylights * (p.skyMode === 'replace' ? r.skyReplace : r.skyFlash));
    if (p.cricket) add('cricket', 'Chimney cricket', r.cricket);
    if (p.gutters) add('gutters', 'Seamless gutters, ' + g.gutterFt + ' ft', g.gutterFt * r.gutter);
    if (p.ridge && !flat) add('ridge', 'Ridge vent, ' + g.ridgeFt + ' ft', g.ridgeFt * r.ridge);
    const mid = lines.reduce((a, l) => a + l.v, 0), to = mid < 5000 ? 25 : 100;
    const extras = p.skylights * .25 + (p.cricket ? .5 : 0) + (p.gutters ? .5 : 0);
    const raw = squares / r['prod_' + p.material] * pm * st * cx + (+p.layers * workSq) / 40 + extras + (repair ? .25 : 0);
    const days = Math.max(repair ? .5 : 1, Math.ceil(raw * 2 - 1e-9) / 2);
    return {
      squares, roofSq, workSq, waste, slope: sf, pitchMult: pm, lines, mid, days,
      low: Math.round(mid * (1 - r.low / 100) / to) * to, high: Math.round(mid * (1 + r.high / 100) / to) * to, gutterFt: g.gutterFt, ridgeFt: g.ridgeFt
    };
  }

  /* Dates are local yyyy-mm-dd strings. */
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const date = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = date(s); d.setDate(d.getDate() + n); return iso(d); };
  const today = () => iso(new Date());
  const HOLIDAYS = ['01-01', '07-04', '12-25'];
  const isClosed = (s) => date(s).getDay() === 0 || HOLIDAYS.includes(s.slice(5));
  const isCrewDay = (s) => !isClosed(s) && date(s).getDay() !== 6;
  function crewDays(start, n) { const out = []; let s = start; for (let i = 0; out.length < Math.ceil(n) && i < 200; i++, s = addDays(s, 1)) if (isCrewDay(s)) out.push(s); return out; }
  const fmtDate = (s, o) => date(s).toLocaleDateString('en-US', o || { weekday: 'short', month: 'short', day: 'numeric' });

  function seed() {
    const r = DEFAULT_RATES, t = today(), P = (o) => Object.assign({}, DEFAULT_PLAN, o);
    const nth = (n, crew) => { let s = t; while (n > 0) { s = addDays(s, 1); if (crew ? isCrewDay(s) : !isClosed(s)) n--; } return s; };
    const back = (n) => { let s = t; while (n > 0) { s = addDays(s, -1); if (!isClosed(s)) n--; } return s; };
    const mk = (id, ago, status, c, plan, x) => Object.assign({ id, created: Date.now() - ago * 36e5, status, name: c[0], phone: c[1], email: c[2], address: c[3], city: c[4], zip: c[5], notes: c[6], insurance: false, photos: [], plan: P(plan), est: estimate(P(plan), r), insp: null, crew: null, bid: null }, x);
    return {
      v: 1, rates: Object.assign({}, r), blocked: { [nth(3) + 'c']: 1 }, seq: 1046,
      leads: [
        mk('CLR-1046', 5, 'New Lead', ['Marla Whitcomb', '(503) 555-0142', 'marla.w@example.com', '218 Sample Orchard Ln', 'Newberg', '97132', 'Granules in the gutters and two curled rows on the south side. Roof is from 1999.'], { footprint: 1650, pitch: '6', shape: 'hip', color: 'weathered', gutters: true, ridge: true }, { insp: { date: nth(2), win: 'a' } }),
        mk('CLR-1045', 27, 'Inspection Booked', ['Devin Ocampo', '(503) 555-0178', 'devin.o@example.com', '4410 Example Hill Rd', 'Dundee', '97115', 'Water stain over the back bedroom after the wind last week.'], { service: 'repair', footprint: 2100, stories: '2', pitch: '9', shape: 'complex', color: 'charcoal', issue: 'wind', repairArea: 180, tarp: true }, { insp: { date: nth(1), win: 'b' }, insurance: true }),
        mk('CLR-1043', 98, 'Bid Sent', ['Harlow Street Storage', '(971) 555-0119', 'office@example.com', '90 Demo Industrial Way', 'McMinnville', '97128', 'Ponding near the north drain. Tenants stay open during work.'], { service: 'flat', material: 'tpo', footprint: 4200, tpoColor: 'white' }, { bid: 48200, insp: { date: back(2), win: 'b' } }),
        mk('CLR-1039', 240, 'Scheduled', ['Priya Lindqvist', '(503) 555-0163', 'priya.l@example.com', '1502 Placeholder Ct', 'Sherwood', '97140', 'Wants black metal with new skylights. Dog in the side yard.'], { service: 'metal', material: 'metal', footprint: 1400, stories: '1.5', pitch: '9', color: 'black', skylights: 2, ridge: true }, { bid: 38900, insp: { date: back(6), win: 'a' }, crew: { start: nth(4, true), days: 0 } })
      ].map((l) => { if (l.crew) l.crew.days = Math.ceil(l.est.days); return l; })
    };
  }

  let db;
  function load() {
    try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) { db = null; }
    if (!db || db.v !== 1 || !Array.isArray(db.leads)) { db = seed(); save(); }
  }
  const subs = [];
  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); return true; } catch (e) { return false; } }
  function emit() { subs.forEach((f) => f()); }
  /* Runs a change, saves it, and undoes it if the browser refuses to store it. */
  function commit(fn) {
    const before = JSON.stringify(db); fn(db);
    if (!save()) { db = JSON.parse(before); return false; }
    emit(); return true;
  }
  addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) { load(); emit(); } });
  load();

  const slotLead = (d, w, except) => db.leads.find((l) => l.insp && l.insp.date === d && l.insp.win === w && l.id !== except);
  const slotBlocked = (d, w) => !!db.blocked[d + w];
  const slotOpen = (d, w, except) => d > today() && !isClosed(d) && !slotBlocked(d, w) && !slotLead(d, w, except);
  const crewOn = (d, except) => db.leads.find((l) => l.crew && l.id !== except && crewDays(l.crew.start, l.crew.days).includes(d));
  function crewClash(start, n, except) { for (const d of crewDays(start, n)) { const l = crewOn(d, except); if (l) return l; } return null; }
  function nextCrewStart(n, except) { let s = addDays(today(), 1); for (let i = 0; i < 400; i++, s = addDays(s, 1)) if (isCrewDay(s) && !crewClash(s, n, except)) return s; return s; }

  function submit(c) {
    if (!slotOpen(c.insp.date, c.insp.win)) return { error: 'slot' };
    const id = 'CLR-' + (db.seq + 1);
    const lead = Object.assign({ id, created: Date.now(), status: 'New Lead', crew: null, bid: null }, c, { est: estimate(c.plan, db.rates) });
    return commit((d) => { d.seq++; d.leads.unshift(lead); }) ? { lead } : { error: 'full' };
  }

  function csv(list) {
    const q = (v) => { let s = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const head = ['Reference', 'Received', 'Status', 'Name', 'Phone', 'Email', 'Address', 'City', 'ZIP', 'Service', 'Footprint sq ft', 'Stories', 'Pitch', 'Roof shape', 'Material', 'Color', 'Tear-off layers', 'Squares', 'Crew days', 'Sample low', 'Sample high', 'Bid', 'Inspection', 'Inspection window', 'Crew start', 'Insurance claim', 'Photos', 'Notes'];
    const rows = list.map((l) => { const p = l.plan, f = isFlat(p); return [l.id, iso(new Date(l.created)), l.status, l.name, l.phone, l.email, l.address, l.city, l.zip, SERVICES[p.service].name, p.footprint, p.stories, f ? 'low slope' : p.pitch + ' in 12', f ? 'Flat' : SHAPES[p.shape], MATERIALS[p.material].name, colorOf(p).name, p.layers, l.est.squares, l.est.days, l.est.low, l.est.high, l.bid, l.insp && l.insp.date, l.insp && WINDOWS.find((w) => w.id === l.insp.win).t, l.crew && l.crew.start, l.insurance ? 'Yes' : 'No', l.photos.length, l.notes]; });
    return '\ufeff' + [head].concat(rows).map((r) => r.map(q).join(',')).join('\r\n');
  }
  const colorOf = (p) => isFlat(p) ? TPO_COLORS[p.tpoColor] : COLORS[p.color];

  window.CLR = {
    SERVICES, MATERIALS, PITCHES, SHAPES, COLORS, TPO_COLORS, ISSUES, WINDOWS, STATUSES, DEFAULT_RATES, RATE_GROUPS, DEFAULT_PLAN,
    isFlat, slopeFactor, dims, estimate, colorOf, iso, date, addDays, today, isClosed, isCrewDay, crewDays, fmtDate,
    get db() { return db; }, commit, onChange: (f) => subs.push(f), reset: () => commit((d) => { const s = seed(); Object.keys(d).forEach((k) => delete d[k]); Object.assign(d, s); }),
    slotLead, slotBlocked, slotOpen, crewOn, crewClash, nextCrewStart, submit, csv,
    money: (n) => '$' + Math.round(n).toLocaleString('en-US'),
    range: (e) => '$' + e.low.toLocaleString('en-US') + '–$' + e.high.toLocaleString('en-US'),
    num: (x) => (Math.round(x * 10) / 10).toLocaleString('en-US'),
    esc: (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';')
  };
})();
