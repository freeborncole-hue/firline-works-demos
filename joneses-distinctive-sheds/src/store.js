import { PRICE_BOOK, defaultConfig, op } from './data.js';
import { price, settle } from './model.js';
const KEY = 'joneses-demo-v1'; let mem = null; const subs = [];
const clone = (o) => JSON.parse(JSON.stringify(o));
export const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const plus = (n, weekday) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); if (weekday) while (d.getDay() % 6 === 0) d.setDate(d.getDate() + 1); return iso(d); };
export const REV = { v: 0 };
function sample() {
  const mk = (o, ops, ex = {}) => { const c = { ...defaultConfig(), ...o }; c.openings = ops.map((a) => op(...a)); c.ex = { ...c.ex, ridgeVent: c.style !== 'leanto', ...ex }; settle(c); return c; };
  const G = { glass: true }, rows = [
    ['Dana Whitcomb', 'Tigard', 1, 'New', mk({ style: 'gable', size: '8x10', siding: 'craftsman', body: '#4f5b63', door: '#e2b93b', roof: '#63676a' }, [['craftSingle', 'right', 4, G], ['sl4x3', 'front', 5, { shutters: true, box: true }]], { bracket: true }), { hoa: 'yes', hoaName: 'Sample Ridge HOA', gate: '36', slope: 'level', power: 'yes', base: 'gravel' }, 34, 'Would like the lap to match our house.'],
    ['Marcus Oyelaran', 'Lake Oswego', 2, 'New', mk({ style: 'leanto', size: '8x12', siding: 'bb', body: '#eceeea', door: '#1f2223' }, [['fullLite', 'front', 7.5], ['sh2x3', 'front', 3]], { floorIns: true }), { hoa: 'unsure', gate: '36', slope: 'slight', power: 'no', base: 'ground' }, 41, 'Planning to use it as a home office.'],
    ['Priya Raman', 'Beaverton', 5, 'Quoted', mk({ size: '10x12', body: '#3f5145', roof: '#584739' }, [['craftDouble', 'front', 4, G], ['sl3x3', 'front', 9.3], ['sh2x3', 'right', 5]], { workbench: 8, shelf12: 12 }), { hoa: 'no', gate: '36', slope: 'level', power: 'yes', base: 'gravel' }, 36, ''],
    ['Glen Tashiro', 'Sherwood', 8, 'Quoted', mk({ style: 'gable', size: '10x16', siding: 't111', body: '#34383a', trim: '#ddd8c9', pitch: 9 }, [['craftDouble', 'right', 5], ['sl6x3', 'front', 8]], { ramp: true, loft: 40, roofVent: 0 }), { hoa: 'no', gate: '30', slope: 'over', power: 'yes', base: 'gravel' }, 48, 'Storing two motorcycles.'],
    ['Aubrey Lindqvist', 'Tualatin', 13, 'Confirmed', mk({ size: '8x12' }, [['craftSingle', 'front', 5, { glass: true, deadbolt: true }], ['sh2x3', 'front', 9.6], ['sl4x3', 'left', 4]], { skirt: 'stain' }), { hoa: 'yes', hoaName: 'Sample Creek HOA', gate: '36', slope: 'level', power: 'yes', base: 'gravel' }, 27, ''],
    ['Tomas Eberle', 'Newberg', 17, 'Confirmed', mk({ style: 'gable', size: '6x8', siding: 'lap', body: '#c4b083', door: '#2f6468' }, [['craftSingle', 'front', 4, G]], { shelf12: 8 }), { hoa: 'no', gate: '36', slope: 'level', power: 'yes', base: 'pavers' }, 30, ''],
    ['Renee Castellan', 'West Linn', 26, 'In progress', mk({ size: '10x14', siding: 'craftsman', body: '#2c3a4e', roof: '#34363a' }, [['craftDouble', 'front', 5, G], ['sl4x3', 'front', 11], ['sl3x3', 'left', 5]], { sky24: 1 }), { hoa: 'yes', hoaName: 'Sample Heights HOA', gate: '36', slope: 'level', power: 'yes', base: 'gravel' }, 2, ''],
    ['Howard Nakagawa', 'Hillsboro', 44, 'Completed', mk({ style: 'leanto', size: '4x8', siding: 'lap', body: '#a9b1b1' }, [['craftSingle', 'front', 4]], {}), { hoa: 'no', gate: '36', slope: 'level', power: 'yes', base: 'pavers' }, -9, ''],
  ];
  const recs = rows.map(([name, city, ago, status, config, site, inst, msg], i) => {
    const p = price(config, PRICE_BOOK), d = new Date(); d.setDate(d.getDate() - ago); d.setHours(9 + (i % 7), 12 + i * 5, 0, 0); const live = ['Confirmed', 'In progress', 'Completed'].includes(status);
    return { ref: 'JDS-' + (1050 - i), sample: true, created: d.toISOString(), status, name, email: name.toLowerCase().replace(/[^a-z]+/g, '.') + '@example.com', phone: '503-555-01' + (10 + i * 7), address: (100 + i * 37) + ' Sample St', city, site, config, message: msg, lines: p.lines, depPct: 50, discountPct: 0, discountName: '', adjustments: i === 3 ? [{ label: 'Extended 18 in front overhang', amount: 240 }] : [], pref: plus(inst, true), install: live ? plus(inst, true) : '', deposit: live, balance: status === 'Completed', notes: i === 2 ? 'Asked whether double doors can swing clear of the walkway.' : '', log: [{ t: d.toISOString(), m: 'Request received from the online designer' }] };
  });
  return { rev: 1, seq: 1051, records: recs, book: clone(PRICE_BOOK) };
}
export const S = { db: null };
export function load() { try { const r = localStorage.getItem(KEY); if (r) { S.db = JSON.parse(r); return; } } catch { if (mem) { S.db = mem; return; } } S.db = sample(); save(false); }
export function save(tell = true) { mem = S.db; try { localStorage.setItem(KEY, JSON.stringify(S.db)); } catch { /* storage blocked: keep working in memory */ } if (tell) subs.forEach((f) => f()); }
export const onChange = (f) => subs.push(f);
export function reset() { S.db = sample(); save(); }
export const restoreBook = () => { S.db.book = clone(PRICE_BOOK); save(); };
export const log = (r, m) => r.log.unshift({ t: new Date().toISOString(), m });
export const booked = (except) => S.db.records.filter((r) => r.install && r.ref !== except && !['Declined', 'Completed'].includes(r.status)).map((r) => r.install);
addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) { S.db = JSON.parse(e.newValue); subs.forEach((f) => f()); } });
load();
