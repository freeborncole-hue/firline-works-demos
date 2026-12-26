/* Materials, sample rates, estimate maths, dates and storage for the Ingrain demo. */
window.IH = (() => {
  'use strict';
  const KEY = 'ingrain-demo-v1', DRAFT = 'ingrain-draft-v1';
  const TYPES = {
    remodel: { name: 'Kitchen & bath remodel', short: 'Remodel', note: 'Layouts, cabinetry, surfaces and trades' },
    furnish: { name: 'Full-home furnishings', short: 'Furnishings', note: 'Furniture, paint, art and styling' },
    newbuild: { name: 'New-build finish package', short: 'New build', note: 'Every finish, chosen with your builder' },
    refresh: { name: 'Single-room refresh', short: 'Refresh', note: 'Design Intensive: remote, one space' },
  };
  const ROOMS = { kitchen: { name: 'Kitchen', tier: 'a' }, bath: { name: 'Primary bath', tier: 'a' }, living: { name: 'Living room', tier: 'b' }, dining: { name: 'Dining', tier: 'b' }, suite: { name: 'Primary suite', tier: 'b' }, mud: { name: 'Mudroom & laundry', tier: 'c' }, office: { name: 'Home office', tier: 'c' } };
  const TIERS = { a: 'Kitchen and bath', b: 'Living spaces', c: 'Working rooms' };
  const LEVELS = { considered: { name: 'Considered', note: 'Stock and semi-custom pieces' }, elevated: { name: 'Elevated', note: 'Semi-custom with some bespoke work' }, bespoke: { name: 'Bespoke', note: 'Custom millwork and furnishings' } };
  const MATS = {
    floor: { name: 'Flooring', o: { oak: 'Wide-plank oak', herringbone: 'Oak herringbone', smoked: 'Smoked oak plank', travertine: 'Travertine tile', slate: 'Cleft slate tile', terracotta: 'Terracotta tile' } },
    wood: { name: 'Wood & cabinetry', o: { oak: 'Rift white oak', walnut: 'Walnut', fir: 'Vertical-grain fir', ebony: 'Ebonized oak', cream: 'Painted, warm cream', olive: 'Painted, deep olive' } },
    wall: { name: 'Wall paint', o: { chalk: 'Chalk', oat: 'Oat', clay: 'Clay', sage: 'Sage', olive: 'Olive', charcoal: 'Charcoal' } },
    stone: { name: 'Stone & countertop', o: { travertine: 'Honed travertine', calacatta: 'White marble, gold vein', soapstone: 'Soapstone', taupe: 'Taupe quartzite', nero: 'Black marble', quartz: 'Pale quartz' } },
    metal: { name: 'Metal hardware', o: { brass: 'Aged brass', nickel: 'Polished nickel', bronze: 'Oil-rubbed bronze', black: 'Matte black', copper: 'Burnished copper', pewter: 'Pewter' } },
  };
  const DIRS = {
    organic: { name: 'Warm Organic Modern', note: 'Pale oak, travertine, soft texture', m: { floor: 'oak', wood: 'oak', wall: 'chalk', stone: 'travertine', metal: 'brass' }, cloth: ['boucle', 'terracotta'], clothName: 'Oat bouclé and terracotta linen' },
    northwest: { name: 'Pacific NW Transitional', note: 'Fir, slate, sage and soapstone', m: { floor: 'slate', wood: 'fir', wall: 'sage', stone: 'soapstone', metal: 'bronze' }, cloth: ['wool', 'linen'], clothName: 'Olive wool and natural linen' },
    heritage: { name: 'Timeless Heritage', note: 'Herringbone, cream paint, marble', m: { floor: 'herringbone', wood: 'cream', wall: 'oat', stone: 'calacatta', metal: 'nickel' }, cloth: ['ticking', 'linen'], clothName: 'Blue ticking and natural linen' },
    moody: { name: 'Moody Minimalist', note: 'Smoked oak, charcoal, black marble', m: { floor: 'smoked', wood: 'walnut', wall: 'charcoal', stone: 'nero', metal: 'black' }, cloth: ['charcoal', 'boucle'], clothName: 'Charcoal linen and oat bouclé' },
  };
  const TEAM = ['No one yet, just getting started', 'I have a contractor in mind', 'I have an architect in mind', 'I have an architect and a contractor'];
  const STATUS = ['New Brief', 'Discovery Booked', 'Proposal Sent', 'Retainer Paid', 'In Design', 'Install'];
  const PHASES = ['Discovery', 'Concept & Materials', 'Procurement', 'Install'];
  const RATES = {
    fee: { a: 6500, b: 4200, c: 2800 }, factor: { remodel: 1, furnish: .8, newbuild: 1.15 }, spread: 25, refresh: [1500, 4000], refreshFurnish: [10000, 15000],
    level: { considered: 1, elevated: 1.35, bespoke: 1.85 },
    remodel: { kitchen: [75000, 130000], bath: [42000, 78000], living: [18000, 38000], dining: [10000, 22000], suite: [15000, 34000], mud: [20000, 42000], office: [14000, 28000] },
    newbuild: { kitchen: [48000, 90000], bath: [24000, 48000], living: [12000, 26000], dining: [8000, 17000], suite: [12000, 25000], mud: [12000, 25000], office: [9000, 19000] },
    furnish: { kitchen: [10000, 16000], bath: [10000, 13000], living: [26000, 52000], dining: [15000, 30000], suite: [20000, 42000], mud: [10000, 14000], office: [12000, 24000] },
    weeks: { remodel: [2, 5, 8, 6], furnish: [2, 4, 10, 1], newbuild: [2, 7, 12, 4], refresh: [1, 1, 3, 1] },
  };
  const PER_ROOM = { remodel: [0, 1, 1, 2], furnish: [0, 1, .5, .5], newbuild: [0, 1, 1, .5], refresh: [0, 0, 0, 0] };
  const r100 = n => Math.round(n / 100 + 1e-7) * 100;
  /* The whole estimate. Every figure except refresh and the $10k furnishing floor is a sample. */
  function estimate(s, R) {
    const rooms = s.rooms, f = R.level[s.level]; let fee, build = [0, 0], furnish = [0, 0];
    if (s.type === 'refresh') { fee = R.refresh.slice(); if (s.furnish) furnish = R.refreshFurnish.slice(); }
    else {
      const base = r100(rooms.reduce((t, k) => t + R.fee[ROOMS[k].tier], 0) * R.factor[s.type]); fee = [base, r100(base * (1 + R.spread / 100))];
      const add = tbl => [0, 1].map(i => rooms.reduce((t, k) => t + r100(tbl[k][i] * f), 0));
      if (s.type !== 'furnish') build = add(R[s.type]); if (s.type === 'furnish' || s.furnish) furnish = add(R.furnish);
    }
    const n = Math.max(0, rooms.length - 1), weeks = R.weeks[s.type].map((w, i) => Math.ceil(w + PER_ROOM[s.type][i] * n));
    return { fee, build, furnish, total: [0, 1].map(i => fee[i] + build[i] + furnish[i]), weeks };
  }
  const roomLine = (s, R, k) => { const f = R.level[s.level]; let a = [0, 0]; if (s.type === 'refresh') a = s.furnish ? R.refreshFurnish : a; else { const t = [s.type !== 'furnish' && R[s.type][k], (s.type === 'furnish' || s.furnish) && R.furnish[k]]; a = [0, 1].map(i => t.reduce((q, x) => q + (x ? r100(x[i] * f) : 0), 0)); } return a; };

  const pad = n => String(n).padStart(2, '0'), iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const plus = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); }, today = () => iso(new Date()), fmt = (s, o) => day(s).toLocaleDateString('en-US', o || { weekday: 'short', month: 'short', day: 'numeric' });
  const HOURS = { full: ['10:00', '11:30', '13:30', '15:30'], fri: ['10:00', '13:30'] };
  const time = t => { const [h, m] = t.split(':').map(Number); return (h % 12 || 12) + ':' + pad(m) + (h < 12 ? ' AM' : ' PM'); };
  const slotsFor = d => { const w = day(d).getDay(); return w === 0 || w === 6 ? [] : w === 5 ? HOURS.fri : HOURS.full; };
  const taken = (d, t, not) => db.leads.some(l => l.id !== not && l.consult && l.consult.date === d && l.consult.time === t);
  const open = (d, not) => d <= today() || db.blocked.includes(d) ? [] : slotsFor(d).filter(t => !taken(d, t, not));
  const phases = (start, weeks) => { let at = start; return weeks.map((w, i) => { const p = { name: PHASES[i], weeks: w, from: at, to: plus(at, w * 7) }; at = p.to; return p; }); };

  function seed() {
    const work = n => { let d = today(); while (n > 0) { d = plus(d, 1); const w = day(d).getDay(); if (w > 0 && w < 5 && !hol(d)) n--; } return d; }, R = structuredClone(RATES);
    const hol = d => /-(12-24|12-25|12-31|01-01)$/.test(d), t0 = Date.now(), H = 36e5;
    const mk = (o) => { const s = { type: o.type, rooms: o.rooms, dir: o.dir, level: o.level, furnish: !!o.furnish, mats: { ...DIRS[o.dir].m, ...(o.mats || {}) } }; return { photos: [], link: '', notes: '', studio: '', format: 'In person', ...o, ...s, est: estimate(s, R), created: new Date(t0 - o.ago * H).toISOString() }; };
    const leads = [
      mk({ id: 'IHD-4127', ago: 5, status: 'New Brief', name: 'Marguerite Oyelaran', email: 'marguerite@example.com', phone: '(503) 555-0142', place: 'West Linn, OR', team: TEAM[1], type: 'remodel', rooms: ['kitchen', 'mud'], dir: 'northwest', level: 'elevated', consult: { date: work(3), time: '10:00' }, notes: '1978 house. The kitchen turns its back on the garden, and boots pile up by the side door.' }),
      mk({ id: 'IHD-4119', ago: 52, status: 'Discovery Booked', name: 'Theo and Lena Brandvold', email: 'brandvolds@example.com', phone: '(503) 555-0178', place: 'Lake Oswego, OR', team: TEAM[3], type: 'newbuild', rooms: ['kitchen', 'bath', 'living', 'dining', 'suite'], dir: 'organic', level: 'bespoke', furnish: true, consult: { date: work(4), time: '13:30' }, notes: 'Framing starts in spring. The builder needs tile and plumbing selections first.', studio: 'Ask builder for the window schedule before the visit.' }),
      mk({ id: 'IHD-4098', ago: 240, status: 'Proposal Sent', name: 'Priya Castellanos', email: 'priya.c@example.com', phone: '(971) 555-0119', place: 'Portland, OR', team: TEAM[0], type: 'furnish', rooms: ['living', 'dining', 'office'], dir: 'heritage', level: 'elevated', mats: { wood: 'walnut' }, consult: null, notes: 'We have two good rugs and a walnut table to keep.' }),
      mk({ id: 'IHD-4061', ago: 900, status: 'In Design', name: 'Rowan Whitlock', email: 'rowan@example.com', phone: '(503) 555-0163', place: 'Oregon City, OR', team: TEAM[1], type: 'remodel', rooms: ['bath', 'suite'], dir: 'moody', level: 'bespoke', mats: { wall: 'olive', metal: 'brass' }, consult: null, notes: 'Would like a wet room if the plumbing allows.' }),
    ];
    const ms = (n, lead, title) => ({ id: 'm' + n + lead, date: work(n), lead, title });
    return { leads, rates: R, blocked: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map(i => plus(today(), i)).filter(hol), milestones: [ms(2, 'IHD-4061', 'Stone yard visit'), ms(7, 'IHD-4061', 'Concept presentation'), ms(11, 'IHD-4098', 'Proposal follow-up')] };
  }
  let db; const listeners = [];
  const read = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); return d && Array.isArray(d.leads) && d.rates ? d : null; } catch { return null; } };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); return true; } catch { return false; } };
  const tell = () => listeners.forEach(f => f());
  db = read() || seed(); save();
  addEventListener('storage', e => { if (e.key === KEY) { db = read() || db; tell(); } });
  const money = n => '$' + Math.round(n).toLocaleString('en-US'), range = a => a[0] === a[1] ? money(a[0]) : money(a[0]) + ' to ' + money(a[1]);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const newId = () => { let n = 4128; db.leads.forEach(l => { n = Math.max(n, +l.id.slice(4) + 1); }); return 'IHD-' + n; };
  const toast = t => { const e = document.getElementById('toast'); e.textContent = t; e.className = 'on'; clearTimeout(toast.t); toast.t = setTimeout(() => { e.className = ''; }, 3400); };
  return { TYPES, ROOMS, TIERS, LEVELS, MATS, DIRS, TEAM, STATUS, PHASES, RATES, DRAFT, estimate, roomLine, iso, day, plus, today, fmt, time, slotsFor, taken, open, phases, money, range, esc, newId, toast, save, tell, onChange: f => listeners.push(f), get db() { return db; }, reset() { db = seed(); save(); tell(); } };
})();
