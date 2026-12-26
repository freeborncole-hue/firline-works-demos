/* Coastline Moving demo: catalog, sample rates, estimate math, truck packing, shared storage. */
(function (root) {
  'use strict';
  const M = {};

  M.ROOMS = {
    living: { name: 'Living room', color: '#2f8f92' },
    bed: { name: 'Bedrooms', color: '#5a7fa8' },
    dining: { name: 'Dining', color: '#b8683f' },
    kitchen: { name: 'Kitchen', color: '#d9992f' },
    office: { name: 'Office', color: '#54707f' },
    garage: { name: 'Garage & laundry', color: '#7f8f55' },
    special: { name: 'Specialty', color: '#8c4a5a' },
  };

  /* room, name, packed cubic feet, length, width, height (ft), art, flags. Flags: h heavy, t taken apart, b box, s specialty fee, m mattress */
  const C = (M.CATALOG = {});
  const add = (room, rows) => rows.forEach(([k, name, cf, l, w, h, art, fl = '', step = 1]) => (C[k] = { k, room, name, cf, l, w, h, art, fl, step, max: fl.includes('b') || step > 1 ? 60 : 12 }));
  add('living', [
    ['sofa', 'Sofa, 3-seat', 50, 6.5, 3, 2.5, 'sofa'], ['loveseat', 'Loveseat', 38, 5, 3, 2.5, 'sofa'], ['armchair', 'Armchair', 20, 3, 2.5, 2.5, 'sofa'],
    ['coffee', 'Coffee table', 11, 4, 2, 1.25, 'table'], ['tvstand', 'TV stand', 15, 5, 1.5, 2, 'drawers'], ['tv', 'Flat-screen TV', 8, 4.5, 0.5, 2.75, 'tv'], ['bookcase', 'Bookcase', 20, 3, 1, 6, 'shelf'], ['side', 'Side table', 5, 1.5, 1.5, 2, 'table'],
  ]);
  add('bed', [
    ['king', 'King bed and mattress', 72, 6.5, 1.5, 6.25, 'bed', 'tm'], ['queen', 'Queen bed and mattress', 60, 6.5, 1.5, 5, 'bed', 'tm'], ['twin', 'Twin bed and mattress', 36, 6.5, 1.5, 3.25, 'bed', 'tm'],
    ['dresser', 'Dresser', 28, 5, 1.5, 3.25, 'drawers'], ['chest', 'Tall chest of drawers', 24, 3, 1.5, 4.75, 'drawers'], ['night', 'Nightstand', 6, 2, 1.5, 2, 'drawers'], ['crib', 'Crib', 12, 4.5, 0.5, 3, 'shelf', 't'],
  ]);
  add('dining', [
    ['dtable', 'Dining table', 25, 6, 1, 3.25, 'table', 't'], ['dchair', 'Dining chair', 6, 1.5, 1.5, 2.5, 'chair'], ['china', 'China cabinet', 38, 4, 1.5, 6, 'glass'], ['buffet', 'Sideboard', 25, 5, 1.5, 3, 'drawers'],
  ]);
  add('kitchen', [
    ['fridge', 'Refrigerator', 45, 3, 2.5, 5.75, 'fridge', 'h'], ['range', 'Range', 22, 2.5, 2.5, 3, 'range', 'h'], ['microwave', 'Microwave', 4, 2, 1.5, 1.25, 'range'], ['stool', 'Bar stool', 5, 1.5, 1.5, 2.25, 'chair'],
  ]);
  add('office', [
    ['desk', 'Desk', 32, 5, 2.5, 2.5, 'desk', 't'], ['ochair', 'Office chair', 12, 2, 2, 3, 'chair'], ['file', 'File cabinet, 4-drawer', 13, 2, 1.5, 4.25, 'drawers', 'h'], ['conf', 'Conference table', 48, 8, 1.5, 4, 'table', 't'], ['cubicle', 'Cubicle workstation', 42, 5.5, 1.5, 5, 'panel', 't'], ['copier', 'Floor copier', 27, 2.5, 2.5, 4, 'copier', 'h'],
  ]);
  add('garage', [
    ['washer', 'Washer', 22, 2.5, 2.5, 3.25, 'washer', 'h'], ['dryer', 'Dryer', 22, 2.5, 2.5, 3.25, 'washer', 'h'], ['toolchest', 'Rolling tool chest', 20, 3.5, 1.5, 3.5, 'drawers', 'h'], ['bench', 'Workbench', 36, 6, 2, 3, 'desk'], ['bike', 'Bicycle', 18, 5.5, 1, 3.5, 'bike'], ['mower', 'Lawn mower', 17, 3, 2, 2.5, 'mower'], ['grill', 'Barbecue grill', 22, 4, 2, 2.75, 'range'], ['tote', 'Storage tote', 4, 2, 1.5, 1.25, 'tote', '', 2],
  ]);
  add('special', [
    ['piano', 'Upright piano', 60, 5, 2.5, 4.25, 'piano', 'hs'], ['safe', 'Gun safe', 40, 3, 2.5, 5, 'safe', 'hs'], ['treadmill', 'Treadmill', 38, 6, 2.5, 2.5, 'treadmill', 'hs'], ['pool', 'Pool table, taken apart', 60, 8, 1.5, 4.5, 'panel', 'hs'], ['tub', 'Hot tub', 150, 7, 3, 7, 'tub', 'hs'],
  ]);
  const boxes = { living: ['sm', 'md', 'lg'], bed: ['md', 'lg', 'wd'], dining: ['dp', 'md'], kitchen: ['dp', 'sm', 'md'], office: ['sm', 'md'], garage: ['md', 'lg'] };
  const BX = (M.BOX = { sm: ['Small boxes', 1.5, 1.5, 1, 1], md: ['Medium boxes', 3, 1.5, 1.5, 1.25], lg: ['Large boxes', 4.5, 1.5, 1.5, 2], wd: ['Wardrobe boxes', 14, 2, 2, 3.5], dp: ['Dish boxes', 5.2, 1.5, 1.5, 2.25] });
  for (const r in boxes) boxes[r].forEach((b) => { const [n, cf, l, w, h] = BX[b]; add(r, [[r + '-' + b, n, cf, l, w, h, b === 'wd' ? 'wardrobe' : 'box', 'b', b === 'wd' ? 1 : 2]]); C[r + '-' + b].box = b; });

  M.PRESETS = {
    studio: { name: 'Studio', inv: { loveseat: 1, coffee: 1, tv: 1, tvstand: 1, queen: 1, dresser: 1, night: 1, dchair: 2, desk: 1, ochair: 1, 'living-sm': 4, 'living-md': 4, 'bed-md': 4, 'bed-wd': 1, 'kitchen-dp': 2, 'kitchen-md': 4 } },
    one: { name: '1 bedroom', inv: { sofa: 1, armchair: 1, coffee: 1, tv: 1, tvstand: 1, bookcase: 1, side: 1, queen: 1, dresser: 1, night: 2, dtable: 1, dchair: 4, desk: 1, ochair: 1, 'living-sm': 6, 'living-md': 6, 'bed-md': 6, 'bed-lg': 4, 'bed-wd': 2, 'kitchen-dp': 4, 'kitchen-md': 6 } },
    two: { name: '2 bedroom', inv: { sofa: 1, armchair: 2, coffee: 1, tv: 1, tvstand: 1, bookcase: 2, side: 2, queen: 2, dresser: 2, night: 3, dtable: 1, dchair: 6, desk: 1, ochair: 1, washer: 1, dryer: 1, bike: 1, 'living-sm': 8, 'living-md': 8, 'bed-md': 10, 'bed-lg': 6, 'bed-wd': 3, 'kitchen-dp': 5, 'kitchen-md': 8, 'garage-md': 4, tote: 4 } },
    three: { name: '3 bedroom', inv: { sofa: 1, loveseat: 1, armchair: 2, coffee: 1, tv: 2, tvstand: 1, bookcase: 2, side: 2, king: 1, queen: 1, twin: 1, dresser: 3, chest: 1, night: 4, dtable: 1, dchair: 6, buffet: 1, fridge: 1, desk: 1, ochair: 1, washer: 1, dryer: 1, toolchest: 1, bike: 2, mower: 1, grill: 1, tote: 8, 'living-sm': 10, 'living-md': 10, 'bed-md': 14, 'bed-lg': 10, 'bed-wd': 5, 'dining-dp': 2, 'kitchen-dp': 6, 'kitchen-md': 10, 'garage-md': 8, 'garage-lg': 4 } },
    office: { name: 'Small office', inv: { desk: 6, ochair: 10, file: 6, conf: 1, copier: 1, bookcase: 3, cubicle: 2, tv: 2, 'office-sm': 20, 'office-md': 24 } },
    empty: { name: 'Empty truck', inv: {} },
  };

  M.TRUCKS = { 16: { ft: 16, l: 16, w: 7.5, h: 6.5, cf: 780 }, 20: { ft: 20, l: 20, w: 7.5, h: 7, cf: 1050 }, 26: { ft: 26, l: 26, w: 8, h: 8, cf: 1660 } };
  M.LIMIT = 0.85;
  M.FLEET = [{ id: 'T1', ft: 16 }, { id: 'T2', ft: 20 }, { id: 'T3', ft: 26 }, { id: 'T4', ft: 26 }];
  M.TYPES = { local: 'Home or apartment', office: 'Office or commercial', full: 'Full packing and move', labor: 'Labor only' };
  M.STATUS = ['New Quote', 'Survey / Confirmed', 'Deposit Paid', 'Dispatched', 'Completed'];
  M.CHECK = ['Call customer the evening before', 'Blankets, straps and dollies on the truck', 'Walk through the home before loading', 'Floor and door protection down', 'Final walkthrough and sign-off'];

  M.CITIES = { Hillsboro: [45.523, -122.99], Beaverton: [45.487, -122.804], Tigard: [45.431, -122.771], Portland: [45.515, -122.679], 'Lake Oswego': [45.421, -122.671], Tualatin: [45.384, -122.764], Sherwood: [45.357, -122.84], Newberg: [45.3, -122.973], 'West Linn': [45.366, -122.612], 'Happy Valley': [45.447, -122.53] };

  M.RATES = { crew2: 150, crew3: 205, crew4: 260, extra: 55, truck16: 80, truck20: 100, truck26: 130, minHours: 3, stairs: 12, elevator: 15, carry: 12, packer: 60, sm: 3, md: 4, lg: 5, wd: 16, dp: 8, mbag: 12, piano: 250, safe: 225, treadmill: 75, pool: 350, tub: 450, movers: 10, cap: 4 };
  M.RATE_GROUPS = [
    ['Crew, per hour', [['crew2', '2 movers', '$'], ['crew3', '3 movers', '$'], ['crew4', '4 movers', '$'], ['extra', 'Each mover past 4', '$'], ['minHours', 'Minimum hours', 'hr']]],
    ['Truck, per move', [['truck16', '16 ft truck', '$'], ['truck20', '20 ft truck', '$'], ['truck26', '26 ft truck', '$']]],
    ['Access, added handling time', [['stairs', 'Each flight of stairs', '%'], ['elevator', 'Elevator', '%'], ['carry', 'Long carry', '%']]],
    ['Packing and supplies', [['packer', 'Packer, per hour', '$'], ['sm', 'Small box', '$'], ['md', 'Medium box', '$'], ['lg', 'Large box', '$'], ['wd', 'Wardrobe box', '$'], ['dp', 'Dish box', '$'], ['mbag', 'Mattress bag', '$']]],
    ['Specialty handling, each', [['piano', 'Upright piano', '$'], ['safe', 'Gun safe', '$'], ['treadmill', 'Treadmill', '$'], ['pool', 'Pool table', '$'], ['tub', 'Hot tub', '$']]],
    ['Daily capacity', [['cap', 'Trucks out per day', 'trucks'], ['movers', 'Movers on shift', 'people']]],
  ];

  M.money = (n) => '$' + Math.round(n).toLocaleString('en-US');
  M.volume = (inv) => Math.round(Object.entries(inv).reduce((a, [k, n]) => a + (C[k] ? C[k].cf * n : 0), 0) * 10) / 10;
  M.boxCount = (inv, room) => Object.entries(inv).reduce((a, [k, n]) => a + (C[k] && C[k].box && (!room || C[k].room === room) ? n : 0), 0);
  M.count = (inv) => Object.values(inv).reduce((a, n) => a + n, 0);

  /* Smallest truck that holds the load at 85% of its box. Bigger loads fill 26 ft trucks first. */
  M.pickTrucks = (cf) => { const out = []; let left = cf; const big = M.TRUCKS[26].cf * M.LIMIT; while (left > big) { out.push(26); left -= big; } out.push([16, 20, 26].find((s) => left <= M.TRUCKS[s].cf * M.LIMIT)); return out; };
  M.pickCrew = (cf, inv, trucks) => { let c = cf <= 350 ? 2 : cf <= 900 ? 3 : 4; if (trucks > 1) c = 4 + 2 * (trucks - 1); const heavy = ['piano', 'safe', 'pool', 'tub'].some((k) => inv[k]); return heavy ? Math.max(c, inv.tub ? 4 : 3) : c; };
  M.crewRate = (n, r) => (n <= 4 ? r['crew' + n] : r.crew4 + (n - 4) * r.extra);

  const miles = (a, b) => { if (a === b) return 3; const [p, q] = [M.CITIES[a], M.CITIES[b]], R = Math.PI / 180, x = (q[1] - p[1]) * Math.cos(((p[0] + q[0]) / 2) * R), y = q[0] - p[0]; return Math.sqrt(x * x + y * y) * R * 3959 * 1.3; };
  M.drive = (a, b) => Math.round((6 + miles(a, b) * 2.0) / 5) * 5; // minutes
  const quarter = (h) => Math.ceil(h * 4 - 1e-6) / 4;
  M.access = (e, r) => ((e.way === 'stairs' ? e.flights * r.stairs : e.way === 'elevator' ? r.elevator : 0) + (e.carry ? r.carry : 0)) / 100;

  M.estimate = (q, r) => {
    const cf = M.volume(q.inv); let trucks = M.pickTrucks(cf), stepped = false;
    /* Odd shapes can waste space: if the pieces do not physically pack, go up one size. */
    while (trucks.length < 6 && M.pack(q.inv, trucks).over.length) { stepped = true; const last = trucks[trucks.length - 1]; if (last === 26) trucks = [...trucks, 16]; else trucks = [...trucks.slice(0, -1), last === 16 ? 20 : 26]; }
    const crew = M.pickCrew(cf, q.inv, trucks.length), labor = q.type === 'labor', scope = labor ? q.scope : 'both';
    const base = cf / (55 * crew), ends = { from: scope !== 'unload', to: scope !== 'load' };
    let handle = 0; for (const e of ['from', 'to']) if (ends[e]) handle += (base / 2) * (1 + M.access(q[e], r));
    const apart = q.takeApart ? Object.entries(q.inv).reduce((a, [k, n]) => a + (C[k].fl.includes('t') ? n : 0), 0) : 0;
    const apartH = (apart * 0.5 * (scope === 'both' ? 1 : 0.5)) / crew;
    const legs = labor ? (scope === 'load' ? [['Hillsboro', q.from.city], [q.from.city, 'Hillsboro']] : scope === 'unload' ? [['Hillsboro', q.to.city], [q.to.city, 'Hillsboro']] : [['Hillsboro', q.from.city], [q.from.city, q.to.city], [q.to.city, 'Hillsboro']]) : [['Hillsboro', q.from.city], [q.from.city, q.to.city], [q.to.city, 'Hillsboro']];
    const driveMin = legs.reduce((a, [x, y]) => a + M.drive(x, y), 0), work = quarter(handle + apartH), travel = quarter(driveMin / 60), hours = cf ? Math.max(r.minHours, work + travel) : 0, rate = M.crewRate(crew, r);
    const lines = []; const L = (k, name, amt, note) => amt && lines.push({ k, name, amt: Math.round(amt), note });
    if (cf) {
      L('crew', crew + ' movers', hours * rate, hours + ' hr at ' + M.money(rate) + '/hr');
      if (!labor) L('truck', trucks.length > 1 ? trucks.length + ' trucks' : trucks[0] + ' ft truck', trucks.reduce((a, t) => a + r['truck' + t], 0), trucks.length > 1 ? trucks.map((t) => t + ' ft').join(' + ') : '');
      const pack = q.pack, nb = pack === 'full' ? M.boxCount(q.inv) : pack === 'kitchen' ? M.boxCount(q.inv, 'kitchen') : 0;
      L('pack', 'Packing', (nb / 5) * r.packer, nb + ' boxes');
      const mat = Object.entries(q.inv).reduce((a, [k, n]) => a + (C[k].box && (pack === 'full' || q.supplies || (pack === 'kitchen' && C[k].room === 'kitchen')) ? n * r[C[k].box] : 0), 0);
      L('boxes', 'Boxes, tape and paper', mat, '');
      L('unpack', 'Unpacking', q.unpack ? (M.boxCount(q.inv) / 9) * r.packer : 0, M.boxCount(q.inv) + ' boxes');
      const beds = Object.entries(q.inv).reduce((a, [k, n]) => a + (C[k].fl.includes('m') ? n : 0), 0);
      L('mbag', 'Mattress bags', q.mbags ? beds * r.mbag : 0, beds + ' bags');
      const sp = Object.entries(q.inv).filter(([k, n]) => n && C[k].fl.includes('s'));
      L('special', 'Specialty handling', sp.reduce((a, [k, n]) => a + n * r[k], 0), sp.map(([k, n]) => (n > 1 ? n + ' ' : '') + C[k].name.split(',')[0].toLowerCase()).join(', '));
    }
    const mid = lines.reduce((a, l) => a + l.amt, 0), ten = (n) => Math.round(n / 10) * 10;
    const load = cf / trucks.reduce((a, t) => a + M.TRUCKS[t].cf, 0);
    return { stepped, cf, lb: Math.round((cf * 7) / 100) * 100, trucks, crew, work, travel, driveMin, hours, rate, lines, mid, lo: ten(mid * 0.92), hi: ten(mid * 1.15), fill: Math.round(load * 100), pieces: M.count(q.inv) };
  };
  M.range = (e) => (e.mid ? M.money(e.lo) + '–' + M.money(e.hi) : '$0');

  /* Packing: heavy pieces on the floor at the cab end, tall and long next, boxes fill in on top. Half-foot floor grid. */
  const G = 2;
  const rank = (i) => (i.fl.includes('h') ? 0 : i.fl.includes('b') ? 3 : i.h >= 4.5 || i.l >= 6 ? 1 : 2);
  M.pack = (inv, trucks) => { let best; for (const mode of [0, 1, 2, 3]) { const r = packOnce(inv, trucks, mode); if (!best || r.over.length < best.over.length) best = r; if (!r.over.length) break; } return best; };
  const packOnce = (inv, trucks, mode) => {
    const items = []; for (const k in inv) for (let n = 0; n < inv[k]; n++) items.push({ ...C[k], id: k + '#' + n });
    items.sort((a, b) => rank(a) - rank(b) || (rank(a) === 3 ? b.h - a.h : 0) || (mode === 1 ? b.l - a.l : mode === 2 ? b.h - a.h : mode === 3 ? b.l * b.w - a.l * a.w : 0) || b.cf - a.cf || (a.k < b.k ? -1 : a.k > b.k ? 1 : 0));
    const loads = trucks.map((ft) => ({ ft, t: M.TRUCKS[ft], cf: 0, items: [], hm: new Float32Array(M.TRUCKS[ft].l * G * M.TRUCKS[ft].w * G) }));
    const left = [];
    const place = (ld, it, loose) => {
      const X = ld.t.l * G, Y = ld.t.w * G; let best = null;
      const or = [[it.l, it.w, it.h], [it.w, it.l, it.h]]; if (it.k === 'tub') or.push([7, 7, 3]); if (loose) or.push([it.l, it.h, it.w], [it.h, it.w, it.l]);
      for (const [l0, w0, h] of or) {
        const l = Math.ceil(l0 * G - 1e-6), w = Math.ceil(w0 * G - 1e-6);
        for (let x = 0; x + l <= X; x++) {
          if (best && (x + l) / G > best.s) break;
          for (let y = 0; y + w <= Y; y++) {
            let z = 0; for (let a = x; a < x + l; a++) for (let b = y; b < y + w; b++) { const v = ld.hm[a * Y + b]; if (v > z) z = v; }
            if (z + h > ld.t.h + 1e-3 || (z > 0 && it.fl.includes('h') && !loose)) continue;
            if (z > 0) { let s = 0; for (let a = x; a < x + l; a++) for (let b = y; b < y + w; b++) if (ld.hm[a * Y + b] > z - 0.3) s++; if (s < l * w * (loose ? 0.35 : 0.65)) continue; }
            const s = (x + l) / G + z * 0.02 + y * 0.004; if (!best || s < best.s) best = { s, x, y, z, l, w, h };
          }
        }
      }
      if (!best) return false;
      for (let a = best.x; a < best.x + best.l; a++) for (let b = best.y; b < best.y + best.w; b++) ld.hm[a * Y + b] = best.z + best.h;
      ld.items.push({ ...it, x: best.x / G, y: best.y / G, z: best.z, dl: best.l / G, dw: best.w / G, dh: best.h }); ld.cf += it.cf; return true;
    };
    for (const it of items) { if (!loads.some((ld, i) => (i === loads.length - 1 || ld.cf + it.cf <= ld.t.cf * M.LIMIT + 1) && place(ld, it, false))) left.push(it); }
    const over = left.filter((it) => !loads.some((ld) => place(ld, it, true)));
    return { loads, over };
  };

  /* Dates and shared storage */
  const pad = (n) => String(n).padStart(2, '0');
  M.iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  M.day = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  M.plus = (s, n) => { const d = M.day(s); d.setDate(d.getDate() + n); return M.iso(d); };
  M.nice = (s, o) => M.day(s).toLocaleDateString('en-US', o || { weekday: 'long', month: 'long', day: 'numeric' });
  M.today = () => M.iso(new Date());

  const KEY = 'coastline-moving-demo-v1';
  M.blank = (o) => Object.assign({ type: 'local', scope: 'both', from: { city: 'Hillsboro', way: 'ground', flights: 1, carry: false }, to: { city: 'Beaverton', way: 'ground', flights: 1, carry: false }, inv: {}, takeApart: true, pack: 'self', supplies: false, unpack: false, mbags: false, junk: false, date: null, window: 'Morning' }, o);
  const make = (st, q, extra) => { const e = M.estimate(q, st.rates); return Object.assign({ q, est: { cf: e.cf, lb: e.lb, trucks: e.trucks, crew: e.crew, hours: e.hours, work: e.work, travel: e.travel, lines: e.lines, lo: e.lo, hi: e.hi, mid: e.mid, fill: e.fill, pieces: e.pieces }, date: q.date, checks: [] }, extra); };
  M.make = make;
  M.seed = () => {
    const st = { v: 1, rates: { ...M.RATES }, caps: {}, jobs: [] }, t = M.today(), P = M.PRESETS;
    const J = [
      [0, 1, { from: { city: 'Hillsboro', way: 'ground', flights: 1, carry: false }, to: { city: 'Lake Oswego', way: 'stairs', flights: 1, carry: false }, inv: { ...P.three.inv, piano: 1 }, pack: 'kitchen' }, 'Dana Whitlock', 'Piano is on the main floor. Three steps up to the porch at the new house.'],
      [1, 2, { from: { city: 'Beaverton', way: 'stairs', flights: 2, carry: false }, to: { city: 'Tigard', way: 'elevator', flights: 1, carry: true }, inv: { ...P.one.inv } }, 'Marcus Oyelaran', 'Elevator has to be reserved with the building.'],
      [2, 2, { type: 'office', from: { city: 'Portland', way: 'elevator', flights: 1, carry: false }, to: { city: 'Tualatin', way: 'ground', flights: 1, carry: false }, inv: { ...P.office.inv } }, 'Priya Raman', 'Desks can be taken apart the afternoon before.'],
      [3, 0, { type: 'labor', scope: 'load', from: { city: 'Newberg', way: 'ground', flights: 1, carry: false }, to: { city: 'Sherwood', way: 'ground', flights: 1, carry: false }, inv: { ...P.studio.inv, safe: 1 } }, 'Ellis Garner', 'Rental truck will be in the driveway.'],
    ];
    const stat = [0, 1, 2, 3], when = [6, 4, 6, 0].map((n) => (M.holiday(M.plus(t, n)) ? n + 1 : n));
    J.forEach(([i, , q, name, notes]) => { const qq = M.blank({ ...q, date: M.plus(t, when[i]) }), job = make(st, qq, { id: 'CM-' + (2041 + (3 - i) * 7), name, phone: '(503) 555-01' + (22 + i * 11), email: name.split(' ')[0].toLowerCase() + '@example.com', notes, status: stat[i], created: Date.now() - (i + 1) * 7.3e7, sample: true }); job.trucks = M.assign(st, job.date, job.est, qq.type) || []; st.jobs.push(job); });
    return st;
  };
  let mem = null;
  M.load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1 && Array.isArray(s.jobs)) return s; } catch (e) { if (mem) return mem; } const s = M.seed(); M.save(s, true); return s; };
  M.save = (s, quiet) => { mem = s; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private mode keeps it in memory */ } if (!quiet) root.dispatchEvent(new Event('cm-change')); };
  M.KEY = KEY;

  /* Capacity: what is still free on a date */
  M.holiday = (d) => /-(12-25|01-01)$/.test(d); // sample closures, editable on the owner board
  M.cap = (st, d) => (st.caps[d] === undefined ? (M.holiday(d) ? 0 : st.rates.cap) : st.caps[d]);
  M.on = (st, d, skip) => st.jobs.filter((j) => j.date === d && j.id !== skip && j.status >= 0);
  M.free = (st, d, skip) => { const js = M.on(st, d, skip), used = js.flatMap((j) => j.trucks), cap = M.cap(st, d); return { used, cap, open: Math.max(0, Math.min(cap - used.length, M.FLEET.length - used.length)), trucks: M.FLEET.filter((t) => !used.includes(t.id)), movers: st.rates.movers - js.reduce((a, j) => a + j.est.crew, 0) }; };
  M.assign = (st, d, est, type, skip) => {
    const f = M.free(st, d, skip); if (f.cap === 0 || f.movers < est.crew) return null; if (type === 'labor') return [];
    if (f.open < est.trucks.length) return null; const pool = [...f.trucks], out = [];
    for (const need of [...est.trucks].sort((a, b) => b - a)) { const i = pool.findIndex((t) => t.ft >= need); if (i < 0) return null; out.push(pool[i].id); pool.splice(i, 1); } return out;
  };
  M.newId = (st) => { let id; do id = 'CM-' + (3000 + Math.floor(Math.random() * 6999)); while (st.jobs.some((j) => j.id === id)); return id; };

  root.CM = M; if (typeof module !== 'undefined') module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
