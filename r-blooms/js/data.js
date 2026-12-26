/* R. Bloom's demo: catalogue, pricing, storage. All prices and recipes are samples. */
(function () {
  const RB = (window.RB = {});
  RB.SEASONS = { winter: 'Winter', spring: 'Spring', summer: 'Summer', autumn: 'Autumn' };
  RB.OCCASIONS = {
    wedding: { name: 'Wedding & Reception', short: 'Wedding', hand: 'Bridal bouquet', arch: 'Ceremony arch', counts: { bridal: 1, maids: 4, bouts: 6, arch: 1, meadow: 0, low: 10, tall: 2, bud: 12 }, guests: 100 },
    corporate: { name: 'Corporate / Gala', short: 'Corporate', hand: 'Presentation bouquet', arch: 'Entry arch', counts: { bridal: 1, maids: 0, bouts: 0, arch: 0, meadow: 0, low: 12, tall: 4, bud: 0 }, guests: 160 },
    milestone: { name: 'Milestone Celebration', short: 'Milestone', hand: 'Guest-of-honor bouquet', arch: 'Photo arch', counts: { bridal: 1, maids: 0, bouts: 2, arch: 0, meadow: 0, low: 6, tall: 0, bud: 12 }, guests: 60 },
    home: { name: 'Custom Home / Dinner', short: 'Home dinner', hand: 'Host bouquet', arch: 'Doorway arch', counts: { bridal: 0, maids: 0, bouts: 0, arch: 0, meadow: 0, low: 2, tall: 0, bud: 6 }, guests: 12 }
  };
  RB.STYLES = {
    organic: { name: 'Loose & Organic', hint: 'Trailing greens, uneven edges' },
    romantic: { name: 'Classic Romantic', hint: 'Full, rounded, bloom on bloom' },
    minimal: { name: 'Modern Minimalist', hint: 'Few stems, open space' }
  };
  RB.FULLNESS = ['', 'Airy', 'Light', 'Balanced', 'Generous', 'Lush'];
  RB.BLOOMS = { rose: 'garden rose', peony: 'peony', dahlia: 'dahlia', ranunculus: 'ranunculus', lisianthus: 'lisianthus', sprayrose: 'spray rose', anemone: 'anemone', cosmos: 'cosmos', scabiosa: 'scabiosa', waxflower: 'waxflower', astilbe: 'astilbe', berry: 'hypericum berry' };
  RB.GREENS = { euc: 'silver dollar eucalyptus', olive: 'olive branch', copper: 'copper beech', ruscus: 'Italian ruscus' };
  const c = (hex, name) => ({ hex, name });
  RB.PALETTES = {
    garden: { name: 'Garden Whites & Eucalyptus', focal: c('#f6ead2', 'Ivory'), second: c('#fdf9ee', 'White'), accent: c('#ffffff', 'White'), filler: c('#e9ecc9', 'Pale green'), greens: ['euc', 'olive'], greenHex: ['#8ba596', '#6f8763'], ribbon: '#e8dfcb', vessel: '#efe9dc', wall: '#b9c6b6', linen: '#faf6ec', runner: '#9fb0a0', first: 'rose' },
    autumn: { name: 'Autumn Dahlia & Terracotta', focal: c('#cc6a41', 'Terracotta'), second: c('#efb987', 'Apricot'), accent: c('#96392a', 'Rust'), filler: c('#d79b36', 'Amber'), greens: ['copper', 'ruscus'], greenHex: ['#84503a', '#767d4a'], ribbon: '#b5562f', vessel: '#b06a4b', wall: '#e6d3ba', linen: '#f7eedf', runner: '#c98a62', first: 'dahlia' },
    spring: { name: 'Spring Peony & Blush', focal: c('#efafb7', 'Blush'), second: c('#fbe3dc', 'Shell pink'), accent: c('#fffaf4', 'White'), filler: c('#dd8fa2', 'Rose'), greens: ['euc', 'ruscus'], greenHex: ['#93ad98', '#7c9768'], ribbon: '#d7929f', vessel: '#f4eee6', wall: '#cbd6c6', linen: '#fdf8f3', runner: '#e7bfc1', first: 'peony' },
    moody: { name: 'Moody Burgundy & Fig', focal: c('#7a1b36', 'Burgundy'), second: c('#c98791', 'Dusty mauve'), accent: c('#5a2750', 'Fig'), filler: c('#8f2f49', 'Garnet'), greens: ['copper', 'olive'], greenHex: ['#5a343c', '#586b52'], ribbon: '#64203a', vessel: '#a58252', wall: '#d3c5bf', linen: '#f2e9e2', runner: '#8a5363', first: 'dahlia' },
    custom: { name: 'Custom Palette', focal: c('#efb987', 'Apricot'), second: c('#fdf9ee', 'White'), accent: c('#6f7fae', 'Delphinium blue'), filler: c('#e9ecc9', 'Pale green'), greens: ['euc', 'ruscus'], greenHex: ['#8ba596', '#7c9768'], ribbon: '#cdbfa9', vessel: '#efe9dc', wall: '#d6d3c2', linen: '#faf6ec', runner: '#b7b89f', first: 'rose' }
  };
  RB.CUSTOM_COLORS = [c('#fdf9ee', 'White'), c('#f6ead2', 'Ivory'), c('#f3d77f', 'Butter'), c('#efb987', 'Apricot'), c('#e8866a', 'Coral'), c('#cc6a41', 'Terracotta'), c('#efafb7', 'Blush'), c('#cf6488', 'Raspberry'), c('#a3243b', 'Red'), c('#7a1b36', 'Burgundy'), c('#b49bc8', 'Lavender'), c('#5a2750', 'Fig'), c('#6f7fae', 'Delphinium blue')];
  RB.seasonOf = iso => { const m = +iso.slice(5, 7); return m < 3 || m === 12 ? 'winter' : m < 6 ? 'spring' : m < 9 ? 'summer' : 'autumn'; };

  /* Which bloom carries each colour in a given season. Typical Pacific Northwest seasons. */
  RB.recipe = function (sel) {
    const base = RB.PALETTES[sel.palette], s = sel.season, p = { ...base };
    if (sel.palette === 'custom' && sel.custom) for (const k of ['focal', 'second', 'accent']) p[k] = RB.CUSTOM_COLORS.find(x => x.hex === sel.custom[k]) || base[k];
    const warm = s === 'summer' || s === 'autumn';
    let focal = base.first, note = '';
    if (focal === 'dahlia' && !warm) { focal = sel.palette === 'autumn' ? 'ranunculus' : 'rose'; note = 'Dahlias are usually a midsummer to first-frost flower here, so this ' + s + ' board uses ' + RB.BLOOMS[focal] + ' in the same color.'; }
    if (focal === 'peony' && s !== 'spring') { focal = 'rose'; note = 'Local peonies usually peak in late spring, so this ' + s + ' board uses garden rose in the same blush.'; }
    let second = warm ? 'lisianthus' : 'ranunculus';
    if (focal === 'ranunculus') second = 'sprayrose';
    const accent = s === 'summer' ? 'cosmos' : s === 'autumn' ? 'scabiosa' : 'anemone';
    const filler = s === 'summer' ? 'astilbe' : s === 'spring' ? 'waxflower' : 'berry';
    p.types = { focal, second, accent, filler };
    p.note = note;
    p.stems = ['focal', 'second', 'accent', 'filler'].map(r => ({ role: r, type: p.types[r], hex: p[r].hex, label: p[r].name + ' ' + RB.BLOOMS[p.types[r]] }))
      .concat(p.greens.map((g, i) => ({ role: 'green', type: g, hex: p.greenHex[i], label: RB.GREENS[g][0].toUpperCase() + RB.GREENS[g].slice(1) })));
    return p;
  };

  RB.ITEMS = [
    { k: 'bridal', name: 'Bridal bouquet', desc: 'Hand-tied, ribbon wrapped', stems: [8, 7, 5, 4, 8], max: 6 },
    { k: 'maids', name: 'Bridesmaid bouquets', desc: 'A smaller echo of the bridal', stems: [4, 4, 3, 2, 5], max: 20, only: 'wedding' },
    { k: 'bouts', name: 'Boutonnieres & corsages', desc: 'Pinned or wrist, per person', stems: [0, 1, 1, 1, 1], max: 60 },
    { k: 'arch', name: 'Ceremony arch', desc: 'Flowers on a standing frame', stems: [40, 45, 25, 30, 90], max: 3, vessel: 'Arch frame' },
    { k: 'meadow', name: 'Ground meadow', desc: 'Growing along the aisle or stage', stems: [25, 30, 30, 25, 60], max: 6, vessel: 'Meadow tray' },
    { k: 'low', name: 'Low compote centerpieces', desc: 'Below eye level for conversation', stems: [5, 5, 4, 3, 8], max: 60, vessel: 'Compote bowl' },
    { k: 'tall', name: 'Tall statement centerpieces', desc: 'Raised on a slender stand', stems: [12, 12, 8, 8, 20], max: 40, vessel: 'Tall stand' },
    { k: 'bud', name: 'Cocktail bud vases', desc: 'Two or three stems each', stems: [1, 1, 1, 0, 1], max: 150, vessel: 'Bud vase' }
  ];
  RB.SERVICES = [
    { k: 'delivery', name: 'Delivery', desc: 'To your venue or home' },
    { k: 'setup', name: 'On-site setup', desc: 'Placed and styled before guests arrive' },
    { k: 'teardown', name: 'Teardown', desc: 'Stands and vessels collected afterward' }
  ];
  RB.itemName = (it, occ) => it.k === 'bridal' ? RB.OCCASIONS[occ].hand : it.k === 'arch' ? RB.OCCASIONS[occ].arch : it.name;
  RB.itemsFor = occ => RB.ITEMS.filter(i => !i.only || i.only === occ);
  RB.DEFAULT_RATES = { bridal: 265, maids: 115, bouts: 28, arch: 1250, meadow: 680, low: 135, tall: 295, bud: 22, delivery: 95, setup: 285, teardown: 185, p_garden: 0, p_autumn: 0, p_spring: 12, p_moody: 5, p_custom: 8, step: 10, perDay: 2, lead: 21 };

  RB.quote = function (sel, r) {
    const lines = RB.itemsFor(sel.occasion).filter(i => sel.counts[i.k] > 0).map(i => ({ k: i.k, name: RB.itemName(i, sel.occasion), qty: sel.counts[i.k], rate: r[i.k], amount: sel.counts[i.k] * r[i.k] }));
    const florals = lines.reduce((a, l) => a + l.amount, 0);
    const palPct = r['p_' + sel.palette], fullPct = (sel.fullness - 3) * r.step;
    const palAdj = Math.round(florals * palPct / 100), fullAdj = Math.round(florals * fullPct / 100);
    const services = RB.SERVICES.filter(s => sel.services[s.k]).map(s => ({ k: s.k, name: s.name, amount: r[s.k] }));
    const total = florals + palAdj + fullAdj + services.reduce((a, s) => a + s.amount, 0);
    return { lines, florals, palPct, fullPct, palAdj, fullAdj, services, total, retainer: total / 2, pieces: lines.reduce((a, l) => a + l.qty, 0) };
  };
  const SF = { organic: [1, 1, 1, 1, 1], romantic: [1.2, 1.1, .8, .8, .7], minimal: [1, .5, .5, .5, .4] };
  RB.stemList = function (sel) {
    const rec = RB.recipe(sel), f = 1 + (sel.fullness - 3) * .15, out = {}, vessels = {};
    RB.itemsFor(sel.occasion).forEach(it => {
      const n = sel.counts[it.k] || 0; if (!n) return;
      it.stems.forEach((q, ri) => {
        if (!q) return; const need = Math.ceil(q * n * f * SF[sel.style][ri] - 1e-9);
        if (ri < 4) { const st = rec.stems[ri]; add(st, need); }
        else { add(rec.stems[4], Math.ceil(need / 2)); add(rec.stems[5], Math.floor(need / 2)); }
      });
      if (it.vessel) vessels[it.vessel] = (vessels[it.vessel] || 0) + n;
    });
    function add(st, q) { if (!q) return; (out[st.label] = out[st.label] || { label: st.label, type: st.type, hex: st.hex, role: st.role, qty: 0 }).qty += q; }
    return { stems: Object.values(out), vessels };
  };

  /* dates */
  const pad = n => String(n).padStart(2, '0');
  RB.iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  RB.date = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  RB.add = (s, n) => { const d = RB.date(s); d.setDate(d.getDate() + n); return RB.iso(d); };
  RB.today = () => RB.iso(new Date());
  RB.fmt = (s, o) => RB.date(s).toLocaleDateString('en-US', o || { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  RB.short = s => RB.fmt(s, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  RB.monday = s => RB.add(s, -((RB.date(s).getDay() + 6) % 7));
  RB.money = n => '$' + n.toLocaleString('en-US', n % 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {});
  RB.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  /* storage */
  RB.STATUSES = ['New Inquiry', 'Consult Booked', 'Proposal Sent', 'Retainer Paid', 'Stem Order Placed', 'Delivered'];
  const mem = {}, K = 'rblooms.v1.';
  const get = (k, d) => { try { const v = localStorage.getItem(K + k); return v ? JSON.parse(v) : (mem[k] === undefined ? d : mem[k]); } catch (e) { return mem[k] === undefined ? d : mem[k]; } };
  const set = (k, v) => { mem[k] = v; try { localStorage.setItem(K + k, JSON.stringify(v)); } catch (e) { /* private mode: memory only */ } };
  RB.newDraft = () => ({ occasion: 'wedding', season: 'autumn', palette: 'autumn', style: 'organic', fullness: 3, scene: 'table', custom: { focal: '#efb987', second: '#fdf9ee', accent: '#6f7fae' }, countsBy: Object.fromEntries(Object.entries(RB.OCCASIONS).map(([k, o]) => [k, { ...o.counts }])), services: { delivery: true, setup: true, teardown: false }, guests: 100, budget: '', date: '' });
  function sample() {
    const t = RB.today(), sat = RB.add(RB.monday(t), 5);
    const mk = (n, date, o) => {
      const sel = { occasion: 'wedding', season: RB.seasonOf(date), palette: 'garden', style: 'organic', fullness: 3, custom: null, services: { delivery: true, setup: true, teardown: true }, ...o.sel };
      return { id: 'RB-' + n, created: Date.now() - o.age * 864e5, date, status: o.status, sel, quote: RB.quote(sel, RB.DEFAULT_RATES), guests: o.guests, budget: o.budget || '', name: o.name, email: o.email, phone: o.phone, venue: o.venue, notes: o.notes, consult: o.consult || 'At the shop', ownerNotes: o.own || '' };
    };
    return [
      mk('4127', RB.add(sat, 42 * 7), { age: 1, status: 'New Inquiry', guests: 120, budget: 6000, name: 'Maren Ostrow & Theo Lind', email: 'maren@example.com', phone: '(503) 555-0142', venue: 'Vineyard barn, Dundee (sample)', notes: 'Long farm tables, no high arrangements blocking the view of the vines.', sel: { palette: 'autumn', counts: { bridal: 1, maids: 5, bouts: 8, arch: 1, meadow: 0, low: 14, tall: 0, bud: 24 } } }),
      mk('4119', RB.add(sat, 20 * 7), { age: 9, status: 'Proposal Sent', guests: 90, budget: 7500, name: 'Priya Raman & Joel Ashby', email: 'priya@example.com', phone: '(503) 555-0178', venue: 'Lakeside garden, Lake Oswego (sample)', notes: 'Grandmother is sensitive to strong fragrance near the head table.', own: 'Offer unscented alternatives at the head table.', sel: { palette: 'spring', style: 'romantic', fullness: 4, counts: { bridal: 1, maids: 4, bouts: 7, arch: 1, meadow: 2, low: 9, tall: 2, bud: 0 } } }),
      mk('4108', RB.add(sat, 33), { age: 22, status: 'Retainer Paid', guests: 180, budget: 5500, name: 'Harlan Dell, Tualatin Arts Fund', email: 'harlan@example.com', phone: '(503) 555-0116', venue: 'Hotel ballroom, Portland (sample)', notes: 'Load-in opens at 2 PM. Podium piece doubles as the presentation bouquet.', sel: { occasion: 'corporate', palette: 'garden', style: 'minimal', counts: { bridal: 1, maids: 0, bouts: 0, arch: 0, meadow: 0, low: 14, tall: 6, bud: 0 } } }),
      mk('4096', RB.add(sat, 35), { age: 31, status: 'Stem Order Placed', guests: 14, name: 'Colette Bayard', email: 'colette@example.com', phone: '(503) 555-0193', venue: 'Private home, West Linn (sample)', notes: 'Seventieth birthday dinner. Candlelight, dark florals.', sel: { occasion: 'milestone', palette: 'moody', style: 'organic', fullness: 5, services: { delivery: true, setup: true, teardown: false }, counts: { bridal: 1, maids: 0, bouts: 1, arch: 0, meadow: 0, low: 3, tall: 0, bud: 10 } } })
    ];
  }
  const weekend = sat => [RB.add(sat, -1), sat, RB.add(sat, 1)];
  RB.store = {
    events: () => get('events', null) || (set('events', sample()), get('events')),
    saveEvents: v => set('events', v),
    rates: () => ({ ...RB.DEFAULT_RATES, ...get('rates', {}) }),
    saveRates: v => set('rates', v),
    blocked: () => get('blocked', null) || (set('blocked', weekend(RB.add(RB.monday(RB.today()), 5 + 49))), get('blocked')),
    saveBlocked: v => set('blocked', [...new Set(v)].sort()),
    draft: () => { const d = RB.newDraft(), g = get('draft', null); return g ? { ...d, ...g } : d; },
    saveDraft: v => set('draft', v),
    reset: () => { set('events', sample()); set('rates', {}); set('blocked', weekend(RB.add(RB.monday(RB.today()), 5 + 49))); }
  };
  RB.weekend = weekend;
  /* A date is held only once the retainer is paid. */
  RB.held = date => RB.store.events().filter(e => e.date === date && RB.STATUSES.indexOf(e.status) >= 3).length;
  RB.dayState = function (date) {
    const r = RB.store.rates();
    if (date < RB.add(RB.today(), r.lead)) return 'soon';
    if (RB.store.blocked().includes(date)) return 'blocked';
    const h = RB.held(date);
    return h >= r.perDay ? 'full' : h ? 'limited' : 'open';
  };
  RB.snapshot = d => ({ occasion: d.occasion, season: d.season, palette: d.palette, style: d.style, fullness: d.fullness, custom: d.palette === 'custom' ? { ...d.custom } : null, services: { ...d.services }, counts: { ...d.countsBy[d.occasion] } });
})();
