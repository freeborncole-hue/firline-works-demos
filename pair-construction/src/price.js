import { TYPES, TRADES, buildRoom } from './model.js';
// Every number here is a sample placeholder. None came from PAIR Construction.
export const RATES0 = {
  types: { kitchen: { base: 9000, sf: 45, permit: 2500 }, primary: { base: 8000, sf: 70, permit: 2200 }, guest: { base: 5500, sf: 70, permit: 1200 }, whole: { base: 18000, sf: 38, permit: 6500 }, built: { base: 2500, sf: 8, permit: 600 }, adu: { base: 30000, sf: 215, permit: 14000 } },
  trades: { layout: { setup: 4200, rate: 420 }, cab: { setup: 1500, rate: 620 }, ctr: { setup: 900, rate: 115 }, tile: { setup: 800, rate: 26 }, elec: { setup: 1200, rate: 285 }, plumb: { setup: 900, rate: 1350 }, appl: { setup: 750, rate: 2600 } },
  tiers: { essential: 0.8, mid: 1, luxury: 1.55 },
  low: 12, high: 20,
};
const r50 = (n) => Math.round(n / 50) * 50, r100 = (n) => Math.round(n / 100) * 100;
export function estimate(cfg, rates, room = buildRoom(cfg)) {
  const t = rates.types[cfg.type], m = rates.tiers[cfg.tier], lines = [
    { k: 'base', n: 'Site prep, demolition, drywall, paint, supervision', q: cfg.sf, u: 'sq ft', amt: r50(t.base + t.sf * cfg.sf) },
    { k: 'permit', n: 'Design and permit allowance', q: 1, u: 'allowance', amt: t.permit },
  ];
  for (const { k, n, u } of TRADES) if (cfg.on.includes(k)) lines.push({ k, n, q: room.q[k], u, amt: r50((rates.trades[k].setup + rates.trades[k].rate * room.q[k]) * (k === 'layout' ? 1 : m)) });
  let low = 0, high = 0;
  for (const l of lines) { l.lo = r100(l.amt * (1 - rates.low / 100)); l.hi = r100(l.amt * (1 + rates.high / 100)); low += l.lo; high += l.hi; }
  return { lines, low, high, mid: lines.reduce((a, l) => a + l.amt, 0) };
}
const PH = { kitchen: [5, 2.5, 4], primary: [4, 2.5, 4], guest: [3, 1.5, 2.5], whole: [8, 6, 8], built: [3, 1, 3], adu: [10, 12, 10] };
const ADDW = { layout: [3, 1.5, 0], cab: [2, 0, 1], ctr: [0, 0, 1], tile: [0, 0, 1], elec: [0, 0.5, 0], plumb: [0, 0.5, 0], appl: [0, 0, 0.5] };
export const PHASES = [['Design and permits', 'Measure, plan, engineering, selections, permit review'], ['Demo and rough-in', 'Demolition, framing, electrical and plumbing rough-in, inspections'], ['Finish and walkthrough', 'Cabinets, surfaces, fixtures, punch list, final walkthrough']];
export const STARTS = { asap: ['As soon as possible', 1], q1: ['In 1 to 3 months', 8], q2: ['In 3 to 6 months', 18], later: ['6 months or later', 30] };
export function schedule(cfg, from = new Date()) {
  const s = Math.sqrt(cfg.sf / TYPES[cfg.type].def), w = PH[cfg.type].map((p, i) => { let x = p; for (const k of cfg.on) x += ADDW[k][i]; if (i) x *= s; if (cfg.tier === 'luxury' && i !== 1) x *= 1.2; return Math.max(1, Math.round(x)); });
  let d = new Date(from); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + STARTS[cfg.start][1] * 7); d.setDate(d.getDate() + ((8 - d.getDay()) % 7));
  const phases = w.map((n, i) => { const a = new Date(d); d.setDate(d.getDate() + n * 7); const z = new Date(d); z.setDate(z.getDate() - 3); return { n: PHASES[i][0], t: PHASES[i][1], w: n, a, z }; });
  return { phases, weeks: w[0] + w[1] + w[2] };
}
