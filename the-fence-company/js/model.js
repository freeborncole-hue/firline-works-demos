/* Fence maths, rates, dates and storage. No DOM in this file. */
(function () {
  'use strict';
  const T = (window.TFC = {});

  T.BIZ = { name: 'The Fence Company', phone: '(503) 214-6336', tel: '+15032146336', ccb: '260178', town: 'Sherwood, OR' };

  /* span = widest post spacing in feet used for the takeoff */
  T.STYLES = {
    cedar: { name: 'Western Red Cedar Privacy', short: 'Cedar Privacy', note: 'Vertical boards, cap rail', span: 8, heights: [4, 5, 6, 8], wood: true, stepped: true },
    horizontal: { name: 'Horizontal Cedar Modern', short: 'Horizontal Cedar', note: 'Level boards, slim gaps', span: 6, heights: [4, 5, 6, 8], wood: true, stepped: true },
    chain: { name: 'Black Chain Link', short: 'Black Chain Link', note: 'Coated mesh and posts', span: 10, heights: [4, 5, 6, 8], stepped: false },
    vinyl: { name: 'Vinyl Privacy', short: 'Vinyl Privacy', note: 'White tongue and groove', span: 8, heights: [4, 5, 6, 8], stepped: true },
    iron: { name: 'Ornamental Iron', short: 'Ornamental Iron', note: 'Black pickets, spear tops', span: 8, heights: [4, 5, 6, 8], stepped: true },
    rail: { name: 'Post & Rail', short: 'Post & Rail', note: 'Split rails, open view', span: 10, heights: [4, 5], wood: true, stepped: false },
  };
  T.STYLE_IDS = Object.keys(T.STYLES);
  T.HEIGHTS = [4, 5, 6, 8];
  T.GATES = {
    walk: { name: 'Single walk gate', width: 4 },
    drive: { name: 'Double drive gate', width: 12 },
    custom: { name: 'Custom width gate', width: 6 },
  };
  T.STAINS = { cedar: 'Cedar tone', walnut: 'Walnut', drift: 'Driftwood' };
  T.STAGES = ['New Lead', 'Site Measure Booked', 'Bid Sent', 'Approved', 'Installed'];
  T.WINDOWS = ['8–10 am', '10 am–12 pm', '1–3 pm', '3–5 pm'];
  T.CREWS = ['Crew 1', 'Crew 2'];
  T.MAX_RUN = 400;
  T.MAX_RUNS = 10;

  T.DEFAULT_RATES = {
    fence: {
      cedar: { 4: 42, 5: 47, 6: 52, 8: 70 },
      horizontal: { 4: 54, 5: 61, 6: 68, 8: 92 },
      chain: { 4: 30, 5: 34, 6: 38, 8: 49 },
      vinyl: { 4: 48, 5: 54, 6: 60, 8: 82 },
      iron: { 4: 66, 5: 74, 6: 82, 8: 108 },
      rail: { 4: 26, 5: 30 },
    },
    walk: 425, drive: 1350, customFt: 115,
    tearout: 7, footing: 18, slopePct: 12, stainSf: 0.95,
    spreadPct: 12, ftPerDay: 60,
  };

  T.uid = () => Math.random().toString(36).slice(2, 9);
  T.defaultConfig = () => ({
    style: 'cedar', height: 6,
    runs: [
      { id: 'r1', name: 'Left side', ft: 42, turn: 'R' },
      { id: 'r2', name: 'Back', ft: 56, turn: 'R' },
      { id: 'r3', name: 'Right side', ft: 42, turn: 'R' },
    ],
    gates: [{ id: 'g1', type: 'walk', width: 4, run: 'r1', pos: 0 }],
    slope: false, tearout: false, concrete: true, stain: false, stainTone: 'cedar',
  });

  T.gateFt = (cfg, runId) => cfg.gates.filter((g) => g.run === runId).reduce((a, g) => a + g.width, 0);
  T.minRun = (cfg, runId) => Math.max(4, T.gateFt(cfg, runId) + 2);

  /* Place gates on one run without overlap. pos: 0 start, 0.5 middle, 1 end. */
  function placeGates(run, gates) {
    const list = gates.filter((g) => g.run === run.id).sort((a, b) => a.pos - b.pos)
      .map((g) => ({ g, w: g.width, x: Math.round(g.pos * (run.ft - g.width)) }));
    /* a gate near a corner sits one short panel in, when the run has room */
    list.forEach((p) => {
      if (run.ft - p.w >= 8) p.x = Math.min(Math.max(p.x, 3), run.ft - p.w - 3);
    });
    for (let i = 1; i < list.length; i++) list[i].x = Math.max(list[i].x, list[i - 1].x + list[i - 1].w);
    let edge = run.ft;
    for (let i = list.length - 1; i >= 0; i--) { list[i].x = Math.min(list[i].x, edge - list[i].w); edge = list[i].x; }
    return list;
  }

  T.path = (runs) => {
    const D = [[0, 1], [1, 0], [0, -1], [-1, 0]];
    let d = 0, x = 0, y = 0;
    const pts = [[0, 0]], dirs = [];
    runs.forEach((r, i) => {
      if (i) d = (d + (r.turn === 'R' ? 1 : r.turn === 'L' ? 3 : 0)) % 4;
      x += D[d][0] * r.ft; y += D[d][1] * r.ft;
      dirs.push(D[d]); pts.push([x, y]);
    });
    const closed = runs.length > 2 && Math.hypot(x, y) < 0.5;
    return { pts, dirs, closed };
  };

  /* 80 lb bag of mix yields about 0.6 cu ft */
  T.footing = (height, isGate) => {
    const depth = ({ 4: 2, 5: 2, 6: 2.5, 8: 3 })[height] + (isGate ? 0.5 : 0);
    const dia = height === 8 || isGate ? 1 : 10 / 12;
    const cuft = (Math.PI * dia * dia / 4 - 0.085) * depth;
    return { depth, dia, cuft, bags: Math.ceil(cuft / 0.6) };
  };

  T.calc = (cfg, rates) => {
    const st = T.STYLES[cfg.style], H = cfg.height;
    const posts = [{ s: 0, kind: 'end' }], els = [];
    let s = 0, sections = 0;
    const mark = (at, kind) => {
      const last = posts[posts.length - 1];
      if (Math.abs(last.s - at) < 0.01) { if (kind === 'gate') last.kind = 'gate'; return; }
      posts.push({ s: at, kind });
    };
    cfg.runs.forEach((run, ri) => {
      const start = s;
      const fill = (a, b) => {
        const len = b - a; if (len < 0.01) return;
        const n = Math.ceil(len / st.span - 1e-9);
        for (let i = 0; i < n; i++) {
          els.push({ t: 'sec', run: ri, a: start + a + (len * i) / n, b: start + a + (len * (i + 1)) / n });
          sections++;
          mark(start + a + (len * (i + 1)) / n, i === n - 1 && b === run.ft ? 'corner' : 'line');
        }
      };
      let at = 0;
      placeGates(run, cfg.gates).forEach((p) => {
        fill(at, p.x);
        mark(start + p.x, 'gate');
        els.push({ t: 'gate', run: ri, a: start + p.x, b: start + p.x + p.w, gate: p.g });
        mark(start + p.x + p.w, 'gate');
        posts[posts.length - 1].kind = 'gate';
        at = p.x + p.w;
      });
      fill(at, run.ft);
      s += run.ft;
    });
    if (posts[posts.length - 1].kind === 'corner') posts[posts.length - 1].kind = 'end';

    const total = s;
    const gateFt = cfg.gates.reduce((a, g) => a + g.width, 0);
    const fenceFt = total - gateFt;
    const closed = T.path(cfg.runs).closed;
    const postCount = posts.length - (closed ? 1 : 0);
    const gatePosts = posts.filter((p) => p.kind === 'gate').length;
    const linePosts = postCount - gatePosts;
    const fL = T.footing(H, false), fG = T.footing(H, true);
    const bags = cfg.concrete ? linePosts * fL.bags + gatePosts * fG.bags : 0;
    const gravel = cfg.concrete ? 0 : Math.ceil((linePosts * fL.cuft + gatePosts * fG.cuft) / 0.5);

    const mats = [];
    const add = (label, qty, unit) => mats.push({ label, qty, unit: qty === 1 ? unit.replace(/s$/, '') : unit });
    const postName = { cedar: '4×4 posts', horizontal: '4×4 posts', chain: 'Steel posts', vinyl: '5×5 vinyl posts', iron: 'Steel posts', rail: 'Split posts' }[cfg.style];
    add(postName, postCount, 'posts');
    if (cfg.style === 'cedar') {
      add('Panel sections', sections, 'sections');
      add('Cedar boards, 5½ in', Math.ceil((fenceFt * 12 / 5.5) * 1.05), 'boards');
      add('2×4 rails', sections * (H >= 8 ? 4 : H >= 6 ? 3 : 2), 'rails');
    } else if (cfg.style === 'horizontal') {
      add('Panel sections', sections, 'sections');
      add('Cedar boards, 6 ft', Math.ceil(sections * Math.floor((H * 12) / 6) * 1.05), 'boards');
    } else if (cfg.style === 'chain') {
      add('Mesh sections', sections, 'sections');
      add('Black mesh, 50 ft roll', Math.ceil(fenceFt / 50), 'rolls');
      add('Top rail, 21 ft', Math.ceil(fenceFt / 21), 'lengths');
    } else if (cfg.style === 'vinyl') add('Vinyl panels', sections, 'panels');
    else if (cfg.style === 'iron') add('Iron panels', sections, 'panels');
    else { add('Rail sections', sections, 'sections'); add('Split rails', sections * (H >= 5 ? 4 : 3), 'rails'); }
    if (cfg.gates.length) add('Gate and hardware sets', cfg.gates.length, 'sets');
    if (cfg.concrete) add('Concrete, 80 lb', bags, 'bags'); else add('Gravel, ½ cu ft', gravel, 'bags');
    const stained = cfg.stain && st.wood;
    const stainSf = stained ? total * H * 2 : 0;
    if (stained) add('Stain and sealer', Math.ceil(stainSf / 150), 'gallons');

    const lines = [];
    const rate = rates.fence[cfg.style][H];
    const fenceCost = fenceFt * rate;
    lines.push({ k: 'fence', label: fenceFt + ' ft of ' + H + ' ft ' + st.short.toLowerCase(), amt: fenceCost });
    const gc = (g) => (g.type === 'walk' ? rates.walk : g.type === 'drive' ? rates.drive : g.width * rates.customFt);
    if (cfg.gates.length) lines.push({ k: 'gates', label: cfg.gates.length === 1 ? '1 gate' : cfg.gates.length + ' gates', amt: cfg.gates.reduce((a, g) => a + gc(g), 0) });
    if (cfg.concrete) lines.push({ k: 'concrete', label: 'Concrete footings, ' + postCount + ' posts', amt: postCount * rates.footing });
    if (cfg.slope) lines.push({ k: 'slope', label: 'Sloped grade', amt: (fenceCost * rates.slopePct) / 100 });
    if (cfg.tearout) lines.push({ k: 'tearout', label: 'Tear-out and haul-away, ' + total + ' ft', amt: total * rates.tearout });
    if (stained) lines.push({ k: 'stain', label: 'Stain and seal, both sides', amt: stainSf * rates.stainSf });
    const mid = lines.reduce((a, l) => a + l.amt, 0);
    const r50 = (n) => Math.round(n / 50) * 50;
    const low = r50(mid * (1 - rates.spreadPct / 100)), high = r50(mid * (1 + rates.spreadPct / 100));
    const days = Math.max(1, Math.ceil(total / rates.ftPerDay)) + (cfg.tearout ? 1 : 0) + (stained ? 1 : 0);
    return { total, gateFt, fenceFt, els, posts, postCount, gatePosts, sections, bags, gravel, mats, lines, mid, low, high, days, footL: fL, footG: fG, closed };
  };

  T.money = (n) => '$' + Math.round(n).toLocaleString('en-US');
  T.range = (c) => T.money(c.low) + '–' + T.money(c.high);
  T.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  T.gateText = (cfg) => (cfg.gates.length ? cfg.gates.map((g) => g.width + ' ft ' + (g.type === 'walk' ? 'walk' : g.type === 'drive' ? 'drive' : 'custom')).join(', ') : 'None');

  /* ---- dates: Mon to Fri, with the holiday closures on their website ---- */
  T.iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  T.day = (iso) => { const p = iso.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
  T.addDays = (iso, n) => { const d = T.day(iso); d.setDate(d.getDate() + n); return T.iso(d); };
  T.closed = (iso) => { const w = T.day(iso).getDay(), md = iso.slice(5); return w === 0 || w === 6 ? 'weekend' : ['12-24', '12-25', '01-01'].includes(md) ? 'holiday' : ''; };
  T.workday = (iso, n) => { let d = iso; while (n > 0) { d = T.addDays(d, 1); if (!T.closed(d)) n--; } return d; };
  T.span = (iso, n) => { const out = []; let d = iso; while (out.length < n) { if (!T.closed(d)) out.push(d); d = T.addDays(d, 1); } return out; };
  T.fmt = (iso, o) => T.day(iso).toLocaleDateString('en-US', o || { weekday: 'short', month: 'short', day: 'numeric' });
  T.today = () => T.iso(new Date());

  /* ---- storage ---- */
  const K = { leads: 'tfc.leads.v1', rates: 'tfc.rates.v1', draft: 'tfc.draft.v1' };
  T.KEYS = K;
  const mem = {};
  const get = (k) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return mem[k] || null; } };
  const put = (k, v) => { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: keep in memory */ } };
  T.getRates = () => get(K.rates) || JSON.parse(JSON.stringify(T.DEFAULT_RATES));
  T.setRates = (r) => put(K.rates, r);
  T.getDraft = () => get(K.draft) || T.defaultConfig();
  T.setDraft = (c) => put(K.draft, c);
  T.getLeads = () => { let l = get(K.leads); if (!l) { l = T.seed(); put(K.leads, l); } return l; };
  T.setLeads = (l) => put(K.leads, l);
  T.reset = () => { put(K.leads, T.seed()); T.setRates(JSON.parse(JSON.stringify(T.DEFAULT_RATES))); T.setDraft(T.defaultConfig()); };

  T.snapshot = (cfg, rates) => { const c = T.calc(cfg, rates); return { low: c.low, high: c.high, mid: c.mid, lines: c.lines, days: c.days }; };
  T.nextRef = (leads) => 'TFC-' + (Math.max(1040, ...leads.map((l) => +l.ref.split('-')[1] || 0)) + 1);

  T.measureTaken = (leads, date, win, exceptRef) => leads.find((l) => l.ref !== exceptRef && l.measure && l.measure.confirmed && l.measure.date === date && l.measure.window === win);
  T.crewClash = (leads, crew, start, days, exceptRef) => {
    const want = new Set(T.span(start, days));
    return leads.find((l) => l.ref !== exceptRef && l.install && l.install.crew === crew && T.span(l.install.start, l.install.days).some((d) => want.has(d)));
  };

  T.seed = () => {
    const now = T.today(), r = T.DEFAULT_RATES;
    const mk = (ref, ago, stage, c, runs, gates, cfg, extra) => {
      const base = Object.assign(T.defaultConfig(), cfg);
      base.runs = runs.map((x, i) => ({ id: 'r' + (i + 1), name: x[0], ft: x[1], turn: x[2] || 'R' }));
      base.gates = gates.map((g, i) => ({ id: 'g' + (i + 1), type: g[0], width: g[1], run: 'r' + g[2], pos: g[3] }));
      const at = new Date(); at.setDate(at.getDate() - ago); at.setHours(9 + ago, 20, 0, 0);
      if (ago === 0) at.setTime(Date.now() - 36e5);
      return Object.assign({ ref, created: at.toISOString(), stage, sample: true, customer: Object.assign({ method: 'Email', lang: 'English', kind: 'Residential', notes: '' }, c), config: base, est: T.snapshot(base, r), measure: null, install: null, bid: null, memo: '' }, extra);
    };
    let inst = now; while (T.closed(inst)) inst = T.addDays(inst, 1);
    return [
      mk('TFC-1044', 0, 0, { name: 'Dana Whitlock', email: 'dana.whitlock@example.com', phone: '(503) 555-0142', place: 'Sherwood', notes: 'Old fence leans at the back corner. Two dogs, so no gaps at the bottom.' },
        [['Left side', 38], ['Back', 64], ['Right side', 38]], [['walk', 4, 1, 0]], { tearout: true }, { measure: { date: T.workday(now, 4), window: T.WINDOWS[1], confirmed: false } }),
      mk('TFC-1043', 2, 1, { name: 'Rogelio Santos', email: 'rogelio.santos@example.com', phone: '(503) 555-0117', place: 'Tualatin', lang: 'Español', method: 'Phone', notes: 'Drive gate has to clear a 9 ft trailer.' },
        [['Driveway return', 18], ['Left side', 52, 'L'], ['Back', 48]], [['drive', 12, 1, 0.5]], { style: 'iron', height: 5 }, { measure: { date: T.workday(now, 1), window: T.WINDOWS[0], confirmed: true } }),
      mk('TFC-1042', 6, 2, { name: 'Marcy Oduya', email: 'marcy.oduya@example.com', phone: '(971) 555-0163', place: 'Newberg', notes: 'Pasture edge along the county road.' },
        [['Road frontage', 180], ['East line', 120]], [['drive', 14, 1, 0.5], ['walk', 4, 2, 1]].map((g) => (g[1] === 14 ? ['custom', 14, 1, 0.5] : g)), { style: 'rail', height: 4, slope: true }, { measure: { date: T.addDays(now, -3), window: T.WINDOWS[2], confirmed: true }, bid: 11200 }),
      mk('TFC-1041', 11, 3, { name: 'Kessler Storage Yard', email: 'yard@example.com', phone: '(503) 555-0188', place: 'Wilsonville', kind: 'Commercial', notes: 'Keep the east entrance open during the install.' },
        [['North line', 90], ['East line', 60]], [['custom', 16, 2, 0.5]], { style: 'chain', height: 8 }, { measure: { date: T.addDays(now, -8), window: T.WINDOWS[3], confirmed: true }, bid: 8900, install: { crew: T.CREWS[0], start: inst, days: 3 } }),
    ];
  };
})();
