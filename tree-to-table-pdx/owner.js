let ownerTab = 'builds', ownerSel = null, ownerFilter = { q: '', stage: '', sp: '' }, matScope = 'open', openMobile = false;
const O = $('#owner');
const TABS = { builds: 'Builds', slabs: 'Slab rack', materials: 'Materials', prices: 'Price sheet' };
const visible = () => builds().filter((b) => { const f = ownerFilter, c = b.cfg, hay = [b.ref, b.name, b.email, b.city, TYPES[c.type].name, SPECIES[c.species].name, BASES[c.base].name, b.notes].join(' ').toLowerCase(); return (f.stage === '' || b.stage === +f.stage) && (!f.sp || c.species === f.sp) && f.q.toLowerCase().split(/\s+/).every((w) => hay.includes(w)); });

function renderOwner() {
  const all = builds(), t = all.map(owed), sum = (k) => t.reduce((a, x) => a + x[k], 0);
  O.innerHTML = '<div class="ohead"><div><h1>Shop dashboard</h1><p>' + all.length + ' builds. ' + money(sum('paid')) + ' received, ' + money(sum('due')) + ' still to collect. Sample data.</p></div><div class="btns"><button class="btn line" data-a="csv">Export CSV</button><button class="btn line" data-a="reset">Reset demo data</button></div></div><div class="tabs" role="tablist">' + Object.entries(TABS).map(([k, v]) => '<button role="tab" aria-selected="' + (k === ownerTab) + '" data-tab="' + k + '">' + v + '</button>').join('') + '</div><div id="oBody"></div>';
  ({ builds: tabBuilds, slabs: tabSlabs, materials: tabMaterials, prices: tabPrices })[ownerTab]();
}
function tabBuilds() {
  const all = builds();
  $('#oBody').innerHTML = '<div class="stages" aria-label="Filter by stage">' + STAGES.map((s, i) => '<button data-stage="' + i + '" aria-pressed="' + (ownerFilter.stage === String(i)) + '"><b>' + all.filter((b) => b.stage === i).length + '</b>' + s + '</button>').join('') + '</div><div class="obuilds' + (openMobile ? ' open' : '') + '"><div class="olist"><div class="filters"><input type="search" id="q" placeholder="Name, reference, wood" aria-label="Search builds" value="' + esc(ownerFilter.q) + '"><select id="spF" aria-label="Filter by wood"><option value="">All woods</option>' + Object.entries(SPECIES).map(([k, s]) => '<option value="' + k + '"' + (ownerFilter.sp === k ? ' selected' : '') + '>' + s.short + '</option>').join('') + '</select></div><div id="rows"></div></div><div id="detail"></div></div>';
  rows(); detail();
}
function rows() {
  const v = visible(); if (!v.some((b) => b.ref === ownerSel)) ownerSel = v[0]?.ref ?? null;
  $('#rows').innerHTML = v.map((b) => '<button class="row" data-ref="' + b.ref + '" aria-current="' + (b.ref === ownerSel) + '">' + thumb(b.cfg) + '<span class="who"><b>' + esc(b.name) + '</b><span>' + SPECIES[b.cfg.species].short + ' ' + TYPES[b.cfg.type].name.toLowerCase() + ', ' + b.cfg.L + ' × ' + b.cfg.W + '</span><span>' + b.ref + ', ' + day(b.at) + '</span></span><span class="amt"><b>' + money(owed(b).total) + '</b><span>' + STAGES[b.stage] + '</span></span></button>').join('') || '<p class="empty">No builds match. <button class="link" data-a="clear">Clear filters</button></p>';
}
function detail() {
  const b = builds().find((x) => x.ref === ownerSel), D = $('#detail'); if (!b) { D.innerHTML = ''; return; }
  const c = b.cfg, o = owed(b), all = slabs(), held = all.filter((s) => s.hold === b.ref), m = held.length ? [] : matches(c, all, b.ref).slice(0, 3), next = STAGES[b.stage + 1];
  D.innerHTML = '<button class="link back" data-a="back">Back to builds</button><div class="dhead"><div><h2>' + esc(b.name) + '</h2><p>' + b.ref + ', received ' + day(b.at) + (b.needBy ? ', needed by ' + day(b.needBy + 'T12:00') : '') + '</p></div><div class="btns"><button class="btn line" data-a="ticket">Print shop ticket</button></div></div>'
    + '<div class="mover"><label for="stageSel">Stage</label><select id="stageSel">' + STAGES.map((s, i) => '<option value="' + i + '"' + (i === b.stage ? ' selected' : '') + '>' + s + '</option>').join('') + '</select>' + (next ? '<button class="btn" data-a="next">Move to ' + next + '</button>' : '<label class="check in"><input type="checkbox" id="balPaid"' + (b.balancePaid ? ' checked' : '') + '><span>Balance received</span></label>') + '</div>'
    + '<div id="dplan" class="dplan"></div><div class="dcols"><div><h3>Build</h3><table class="spec">' + specRows(c, b.est).map(([a, d]) => '<tr><th>' + a + '</th><td>' + d + '</td></tr>').join('') + '</table></div><div><h3>Money</h3><dl class="led"><div><dt>Sample estimate</dt><dd>' + money(b.est.total) + '</dd></div><div><dt><label for="adj">Quote adjustment</label></dt><dd><input type="number" id="adj" step="25" value="' + (b.adj || 0) + '"></dd></div><div class="big"><dt>Quote</dt><dd id="dTotal">' + money(o.total) + '</dd></div><div><dt>50% deposit' + (b.stage >= 2 ? ', received' : ', due to start') + '</dt><dd id="dDep">' + money(o.deposit) + '</dd></div><div><dt>Balance' + (b.balancePaid && b.stage === 5 ? ', received' : ' before delivery') + '</dt><dd id="dBal">' + money(o.balance) + '</dd></div><div><dt>Still to collect</dt><dd id="dDue">' + money(o.due) + '</dd></div></dl><details><summary>Itemized estimate</summary><table class="spec">' + b.est.lines.map((l) => '<tr><th>' + l.label + '</th><td>' + money(l.amt) + '</td></tr>').join('') + '</table></details><h3>Customer</h3><p><a href="mailto:' + esc(b.email) + '">' + esc(b.email) + '</a>' + (b.phone ? '<br>' + esc(b.phone) : '') + '<br>' + esc(b.city) + '<br>' + DELIVERY[c.delivery] + '</p>' + (b.notes ? '<p class="quote">' + esc(b.notes) + '</p>' : '') + '</div></div>'
    + '<h3>' + (held.length ? 'Reserved slab' : 'Slabs that fit') + '</h3><div class="slabs">' + (held.length ? '<figure>' + slabSvg(held, c) + '<figcaption><b>' + held.map((s) => s.id).join(' and ') + '</b> <button class="link" data-a="release">Release</button></figcaption></figure>' : m.map((s) => '<figure>' + slabSvg(s, c) + '<figcaption><b>' + s.map((x) => x.id).join(' and ') + '</b> <button class="link" data-reserve="' + s.map((x) => x.id).join() + '">Reserve</button><br>' + s.map((x) => x.L + ' × ' + x.W + ' × ' + x.T).join(', ') + ' in</figcaption></figure>').join('') || '<p class="hint">No free slab on the rack fits. Add one in the slab rack.</p>') + '</div>'
    + '<label class="shop" for="shopNote">Shop notes</label><textarea id="shopNote" rows="2">' + esc(b.shopNote) + '</textarea>';
  const p = $('#dplan'); p.innerHTML = planSvg(c, p.clientWidth || 340, 270);
}
function tabSlabs() {
  const s = slabs();
  $('#oBody').innerHTML = '<div class="osec"><p class="lead">Customers see slabs that fit their design. Reserved slabs drop out of their view.</p><form id="addSlab" class="addslab"><label>Wood<select name="sp">' + Object.entries(SPECIES).map(([k, x]) => '<option value="' + k + '">' + x.short + '</option>').join('') + '</select></label><label>Length, in<input name="L" type="number" min="24" max="156" required></label><label>Width, in<input name="W" type="number" min="8" max="70" required></label><label>Thick, in<input name="T" type="number" min="1" max="5" step="0.25" value="2.5" required></label><label>Log<input name="log" placeholder="Walnut 5" required></label><button class="btn">Add slab</button></form><p class="err" id="slabErr"></p><div class="rackgrid">' + s.map((x) => '<figure data-slab="' + x.id + '">' + slabSvg([x]) + '<figcaption><b>' + x.id + '</b> ' + x.L + ' × ' + x.W + ' × ' + x.T + ' in<br><span>' + esc(x.log) + ', ' + num((x.L * x.W * x.T) / 144) + ' bd ft</span><br>' + (x.hold ? 'Held for ' + x.hold : '<button class="link" data-drop="' + x.id + '">Remove</button>') + '</figcaption></figure>').join('') + '</div></div>';
}
function rollup(list) {
  const bf = {}, hw = {}, fin = {}; let epoxy = 0;
  const add = (o, k, n) => { o[k] = (o[k] || 0) + n; };
  list.forEach((b) => {
    const c = b.cfg, w = b.est; bf[c.species] = bf[c.species] || { net: 0, gross: 0 }; bf[c.species].net += w.net; bf[c.species].gross += w.gross;
    const n = c.base === 'pedestal' ? pedestals(c) : c.base === 'trapezoid' ? 2 : c.base === 'hairpin' ? 4 : 1;
    add(hw, { trapezoid: 'Steel trapezoid frames', hairpin: 'Hairpin legs', trestle: 'Trestle kits: beam, wedges, bolts', pedestal: 'Steel pedestals' }[c.base], n);
    add(hw, 'Threaded inserts and bolts', { trapezoid: 12, hairpin: 16, trestle: 8, pedestal: 8 * n }[c.base] + (c.bench ? 8 : 0));
    if (c.bench) add(hw, 'Bench leg pairs', 1); if (c.leaves) add(hw, 'Leaf slide sets', c.leaves);
    add(fin, c.finish, (2 * (c.L + (c.leaves * 18)) * c.W + (c.bench ? 2 * benchLen(c) * 14 : 0)) / 144);
    if (c.river) epoxy += (c.L * riverW(c) * (c.T + 0.25)) / 231;
  });
  return { bf, hw, fin, epoxy };
}
function tabMaterials() {
  const list = builds().filter((b) => matScope === 'all' || b.stage < 3), r = rollup(list), rack = slabs();
  $('#oBody').innerHTML = '<div class="osec"><label class="scope">Builds counted<select id="scope"><option value="open">Before milling</option><option value="all"' + (matScope === 'all' ? ' selected' : '') + '>All builds</option></select></label><p class="lead">' + list.length + ' build' + (list.length === 1 ? '' : 's') + '. Hardware counts are sample rules.</p><div class="scroll"><table class="grid"><thead><tr><th>Wood</th><th>Finished bd ft</th><th>To pull, with waste</th><th>Free on rack</th></tr></thead><tbody>' + Object.entries(SPECIES).filter(([k]) => r.bf[k]).map(([k, s]) => { const free = rack.filter((x) => x.sp === k && (!x.hold || list.some((b) => b.ref === x.hold))).reduce((a, x) => a + (x.L * x.W * x.T) / 144, 0); return '<tr data-bf="' + k + '"><th>' + s.name + '</th><td>' + num(r.bf[k].net) + '</td><td>' + num(r.bf[k].gross) + '</td><td>' + num(free) + (free < r.bf[k].gross ? ' <b class="short">Short ' + num(r.bf[k].gross - free) + '</b>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div><div class="scroll"><table class="grid"><thead><tr><th>Hardware and supplies</th><th>Needed</th></tr></thead><tbody>' + Object.entries(r.hw).map(([k, n]) => '<tr><th>' + k + '</th><td>' + n + '</td></tr>').join('') + Object.entries(r.fin).map(([k, n]) => '<tr><th>' + FINISHES[k].name + '</th><td>' + Math.round(n) + ' sq ft, both faces</td></tr>').join('') + (r.epoxy ? '<tr><th>Casting epoxy</th><td>' + num(r.epoxy) + ' gal</td></tr>' : '') + '</tbody></table></div></div>';
}
function priceExample() { const e = estimate(cfg, prices()); return 'The table now in the designer, a ' + cfg.L + ' × ' + cfg.W + ' in ' + SPECIES[cfg.species].short.toLowerCase() + ' ' + TYPES[cfg.type].name.toLowerCase() + ', comes to <b id="pxTotal">' + money(e.total) + '</b>.'; }
function tabPrices() {
  const P = prices();
  $('#oBody').innerHTML = '<div class="osec"><p class="lead">Changes save as you type and update the customer view. Requests already received keep their original estimate.</p><p id="px">' + priceExample() + '</p><div class="sheet">' + PRICE_SHEET.map(([g, r]) => '<section><h3>' + g + '</h3>' + r.map(([k, l, u]) => '<label class="price"><span>' + l + '</span><input type="number" min="0" step="1" data-price="' + k + '" value="' + P[k] + '"><small>' + u + '</small></label>').join('') + '</section>').join('') + '</div><button class="btn line" data-a="prices0">Restore sample prices</button></div>';
}
function csv() {
  const q = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const H = ['Reference', 'Received', 'Stage', 'Name', 'Email', 'Phone', 'City', 'Needed by', 'Table', 'Length in', 'Width in', 'Thickness in', 'Species', 'Edge', 'Base', 'Finish', 'River', 'Bench', 'Leaves', 'Seats', 'Finished bd ft', 'Bd ft with waste', 'Quote', 'Deposit', 'Balance', 'Still to collect', 'Delivery', 'Notes'];
  const R = visible().map((b) => { const c = b.cfg, o = owed(b); return [b.ref, new Date(b.at).toLocaleDateString('en-US'), STAGES[b.stage], b.name, b.email, b.phone, b.city, b.needBy, TYPES[c.type].name, c.L, c.W, c.T, SPECIES[c.species].name, EDGES[c.edge].name, BASES[c.base].name, FINISHES[c.finish].name, c.river ? RIVERS[c.riverColor].name : 'No', c.bench ? 'Yes' : 'No', c.leaves, seating(c).total, b.est.net.toFixed(1), b.est.gross.toFixed(1), o.total, o.deposit, o.balance, o.due, DELIVERY[c.delivery], b.notes]; });
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + [H, ...R].map((r) => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = 'tree-to-table-builds.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function moveTo(n) { saveBuild(ownerSel, { stage: n, ...(n < 5 ? { balancePaid: false } : {}) }); if (ownerFilter.stage !== '' && +ownerFilter.stage !== n) ownerFilter.stage = ''; renderOwner(); }
O.addEventListener('click', (e) => {
  const t = e.target.closest('button'); if (!t) return; const d = t.dataset, b = builds().find((x) => x.ref === ownerSel);
  if (d.tab) { ownerTab = d.tab; openMobile = false; renderOwner(); }
  else if (d.stage) { ownerFilter.stage = ownerFilter.stage === d.stage ? '' : d.stage; openMobile = false; tabBuilds(); }
  else if (d.ref) { ownerSel = d.ref; openMobile = true; $$('.row').forEach((r) => r.setAttribute('aria-current', r.dataset.ref === ownerSel)); $('.obuilds').classList.add('open'); detail(); if (innerWidth < 900) $('.obuilds').scrollIntoView(); }
  else if (d.reserve) { const ids = d.reserve.split(','); DB.set('slabs', slabs().map((s) => (ids.includes(s.id) ? { ...s, hold: b.ref } : s))); if (b.stage === 0) moveTo(1); else detail(); }
  else if (d.drop) { DB.set('slabs', slabs().filter((s) => s.id !== d.drop)); tabSlabs(); }
  else switch (d.a) {
    case 'csv': csv(); break;
    case 'reset': if (confirm('Reset all builds, slabs and prices to the sample data?')) { DB.set('prices', {}); seedAll(); ownerFilter = { q: '', stage: '', sp: '' }; ownerSel = null; openMobile = false; renderOwner(); } break;
    case 'clear': ownerFilter = { q: '', stage: '', sp: '' }; tabBuilds(); break;
    case 'back': openMobile = false; $('.obuilds').classList.remove('open'); scrollTo(0, 0); break;
    case 'next': moveTo(b.stage + 1); break;
    case 'ticket': printSheet(b.cfg, b.est, b); break;
    case 'release': DB.set('slabs', slabs().map((s) => (s.hold === b.ref ? { ...s, hold: null } : s))); detail(); break;
    case 'prices0': DB.set('prices', {}); tabPrices(); break;
  }
});
O.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'q') { ownerFilter.q = t.value; const was = ownerSel; rows(); if (was !== ownerSel) detail(); }
  else if (t.dataset.price) { const v = t.value === '' ? NaN : +t.value, max = t.dataset.price === 'range' ? 50 : 1e5, ok = v >= 0 && v <= max; t.setAttribute('aria-invalid', !ok); if (ok) { DB.set('prices', { ...DB.get('prices', {}), [t.dataset.price]: v }); $('#px').innerHTML = priceExample(); } }
  else if (t.id === 'shopNote') saveBuild(ownerSel, { shopNote: t.value });
});
O.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'spF') { ownerFilter.sp = t.value; rows(); detail(); }
  else if (t.id === 'stageSel') moveTo(+t.value);
  else if (t.id === 'balPaid') { saveBuild(ownerSel, { balancePaid: t.checked }); renderOwner(); }
  else if (t.id === 'adj') { const b = builds().find((x) => x.ref === ownerSel); saveBuild(ownerSel, { adj: Math.max(-b.est.total, Math.round(+t.value || 0)) }); renderOwner(); }
  else if (t.id === 'scope') { matScope = t.value; tabMaterials(); }
});
O.addEventListener('submit', (e) => {
  e.preventDefault(); const f = new FormData(e.target), sp = f.get('sp'), pre = { walnut: 'W', oak: 'O', maple: 'M', fir: 'F', claro: 'C' }[sp], all = slabs(), n = Math.max(0, ...all.filter((s) => s.sp === sp).map((s) => +s.id.slice(2))) + 1;
  DB.set('slabs', [{ id: pre + '-' + String(n).padStart(2, '0'), sp, L: +f.get('L'), W: +f.get('W'), T: +f.get('T'), log: f.get('log').trim(), hold: null }, ...all]); tabSlabs();
});

/* ---------- start and routing ---------- */
if (!DB.get('builds', null)) seedAll();
function route() {
  const own = location.hash === '#owner', was = !O.hidden; $('#customer').hidden = own; O.hidden = !own;
  $('#navC').setAttribute('aria-current', !own); $('#navO').setAttribute('aria-current', own);
  document.title = own ? 'Shop dashboard | Tree to Table PDX' : 'Design your table | Tree to Table PDX';
  if (own) renderOwner(); else render(); if (own !== was) scrollTo(0, 0);
}
addEventListener('hashchange', route);
addEventListener('storage', () => { if (O.hidden) { cfg = normalize(DB.get('cfg', cfg)); render(); } else if (!/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) renderOwner(); });
route();
