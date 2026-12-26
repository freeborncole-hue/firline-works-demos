let cfg = normalize(DB.get('cfg', DEFAULT_CFG));
const opt = (group, v, inner, cls = '') => '<button type="button" data-g="' + group + '" data-v="' + v + '" class="' + cls + '">' + inner + '</button>';

$('#oType').innerHTML = Object.entries(TYPES).map(([k, t]) => opt('type', k, t.name)).join('');
$('#oSpecies').innerHTML = Object.entries(SPECIES).map(([k, s]) => opt('species', k, '<img src="assets/' + k + '-chip.webp" alt="" width="72" height="44"><span>' + s.name + '<small>' + s.note + '</small></span><em data-rate="' + k + '"></em>')).join('');
$('#oEdge').innerHTML = Object.entries(EDGES).map(([k, e]) => opt('edge', k, edgeIcon(k) + '<span>' + e.name + '</span>', 'stack')).join('');
$('#oT').innerHTML = THICK.map((t) => opt('T', t, t + ' in')).join('');
$('#oBase').innerHTML = Object.entries(BASES).map(([k, b]) => opt('base', k, baseIcon(k) + '<span>' + b.name + '</span>', 'stack')).join('');
$('#oFinish').innerHTML = Object.entries(FINISHES).map(([k, f]) => opt('finish', k, f.name + '<small>' + f.note + '</small>')).join('');
$('#oRiver').innerHTML = Object.entries(RIVERS).map(([k, r]) => opt('riverColor', k, '<i style="background:linear-gradient(90deg,' + r.a + ',' + r.b + ')"></i>' + r.name, 'color')).join('');
$('#fDel').innerHTML = Object.entries(DELIVERY).map(([k, v]) => '<option value="' + k + '">' + v + '</option>').join('');

function set(patch) { cfg = normalize({ ...cfg, ...patch }); DB.set('cfg', cfg); render(); }

// One recommendation at a time, with a button that applies it.
function advice(c) {
  if (c.base === 'hairpin' && c.L > 84) return ['Hairpin legs suit tops up to about 84 in. A trapezoid base is steadier at ' + c.L + ' in.', 'Use trapezoid', { base: 'trapezoid' }];
  if (c.T === 1.5 && c.L > 96) return ['At ' + c.L + ' in long, a 2 in top is less likely to sag between the legs.', 'Use 2 in', { T: 2 }];
  if (c.base === 'pedestal' && c.leaves) return ['Leaves put weight past a pedestal. A trestle base carries it better.', 'Use trestle', { base: 'trestle' }];
  return null;
}
function drawStage() {
  if ($('#customer').hidden) return;
  const p = $('#plan'), e = $('#elev');
  p.innerHTML = planSvg(cfg, p.clientWidth, p.clientHeight); e.innerHTML = elevationSvg(cfg, e.clientWidth, e.clientHeight);
}
function render() {
  const P = prices(), t = TYPES[cfg.type], S = seating(cfg), e = estimate(cfg, P);
  $$('#panel [data-g]').forEach((b) => b.setAttribute('aria-pressed', String(cfg[b.dataset.g]) === b.dataset.v));
  for (const [k, a, z] of [['L', t.min, t.max], ['W', t.wmin, t.wmax]]) {
    const r = $('#' + k), n = $('#' + k + 'n'); r.min = n.min = a; r.max = n.max = z; r.value = cfg[k]; if (document.activeElement !== n) n.value = cfg[k];
    r.style.setProperty('--p', ((cfg[k] - a) / (z - a)) * 100 + '%');
  }
  $$('[data-rate]').forEach((x) => { x.textContent = money(P[x.dataset.rate]) + '/bd ft'; });
  $('#river').checked = cfg.river; $('#oRiver').hidden = !cfg.river; $('#riverCost').textContent = 'About ' + riverW(cfg) + ' in wide, adds ' + money(Math.round((cfg.L / 12) * P.river));
  $('#extras').hidden = !t.bench && !t.leaf; $('#benchRow').hidden = !t.bench; $('#bench').checked = cfg.bench;
  $('#benchNote').textContent = benchLen(cfg) + ' × 14 in, seats ' + Math.floor(benchLen(cfg) / 22);
  $('#leafRow').hidden = !t.leaf; $('#leafN').textContent = cfg.leaves; $('#leafMinus').disabled = cfg.leaves < 1; $('#leafPlus').disabled = cfg.leaves > 1;

  const closed = cfg.leaves ? seating({ ...cfg, leaves: 0 }).total : S.total;
  $('#sSeats').textContent = cfg.type === 'coffee' ? t.h + ' in tall' : 'Seats ' + (cfg.leaves ? closed + ' to ' + S.total : S.total);
  $('#sSize').textContent = sizeText(cfg); $('#sTotal').textContent = money(e.total);
  const per = cfg.type === 'conference' ? 30 : 24;
  $('#seatNote').textContent = cfg.type === 'coffee' ? 'Pairs well with a sofa around ' + Math.round(cfg.L * 1.5) + ' in wide.' : cfg.type === 'island' ? S.side + ' stools along one side, 24 in each.' : S.side + ' per long side at ' + per + ' in each' + (cfg.bench ? ', with the bench on one side' : '') + '. ' + (S.ends ? 'One at each end.' : 'End seats need a top at least ' + (cfg.type === 'conference' ? 42 : 36) + ' in wide.');
  roomCheck();
  const a = advice(cfg), box = $('#advice'); box.hidden = !a; if (a) { box.innerHTML = '<span>' + a[0] + '</span> <button type="button" class="link">' + a[1] + '</button>'; $('button', box).onclick = () => set(a[2]); }
  drawStage();

  const m = matches(cfg, slabs()), need = cfg.river || cfg.species === 'claro';
  $('#rackNote').textContent = m.length ? 'From the sample rack. The dashed line is your finished top.' : 'Nothing on the sample rack is big enough in ' + SPECIES[cfg.species].short.toLowerCase() + ' at this size. You can still send the request and the shop will look for one.';
  $('#slabs').innerHTML = m.slice(0, 3).map((s) => '<figure>' + slabSvg(s, cfg) + '<figcaption><b>' + s.map((x) => x.id).join(' and ') + '</b> ' + s.map((x) => x.L + ' × ' + x.W + ' in').join(', ') + (s.length > 1 ? (need ? '' : '. Two slabs from one log, joined') : '. One piece') + '</figcaption></figure>').join('');

  $('#lines').innerHTML = e.lines.map((l) => '<tr data-line="' + l.k + '"><th scope="row">' + l.label + '<small>' + l.detail + '</small></th><td>' + (l.k === 'delivery' && cfg.delivery === 'far' ? 'TBD' : money(l.amt)) + '</td></tr>').join('');
  $('#money').innerHTML = '<div class="big"><dt>Sample total</dt><dd id="total">' + money(e.total) + '</dd></div><div><dt>Likely range by slab</dt><dd id="range">' + money(e.low) + ' to ' + money(e.high) + '</dd></div><div><dt>50% deposit to start</dt><dd id="deposit">' + money(e.deposit) + '</dd></div><div><dt>Balance before delivery or pickup</dt><dd id="balance">' + money(e.total - e.deposit) + '</dd></div><div><dt>Shop lead time</dt><dd id="lead">' + e.lead.join(' to ') + ' weeks</dd></div><div><dt>Board feet, with milling waste</dt><dd id="bf">' + num(e.gross) + '</dd></div><div><dt>Top weight</dt><dd>About ' + Math.round(e.lbs) + ' lb</dd></div>';
  $('#fDel').value = cfg.delivery; byCheck();
}
function roomCheck() {
  const a = +$('#roomL').value * 12, b = +$('#roomW').value * 12, o = $('#roomNote'); if (!a || !b) { o.textContent = ''; return; }
  const L = cfg.L + 18 * cfg.leaves, side = (Math.min(a, b) - cfg.W) / 2, end = (Math.max(a, b) - L) / 2, low = Math.min(side, end), need = cfg.type === 'coffee' ? 18 : 36;
  o.textContent = low < 0 ? 'This table is larger than the room.' : 'Leaves ' + Math.floor(side) + ' in at the sides and ' + Math.floor(end) + ' in at the ends. ' + (low >= need ? 'Comfortable.' : 'Aim for ' + need + ' in all around.');
}
function byCheck() {
  const v = $('#fBy').value, o = $('#eBy'); o.textContent = ''; if (!v) return true;
  const d = new Date(v + 'T12:00'), days = (d - Date.now()) / 864e5, l = lead(cfg);
  if (days < 0) { o.textContent = 'Pick a date in the future.'; return false; }
  if (days < l[1] * 7) o.textContent = 'Sooner than the usual ' + l.join(' to ') + ' weeks. The shop will confirm.';
  return true;
}
$('#panel').addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-g]'); if (!b) return; const g = b.dataset.g, v = b.dataset.v;
  if (g === 'type') { const t = TYPES[v]; if (v !== cfg.type) set({ type: v, L: t.L, W: t.W }); } else set({ [g]: g === 'T' ? +v : v });
});
for (const k of ['L', 'W']) {
  $('#' + k).addEventListener('input', (e) => set({ [k]: +e.target.value }));
  const n = $('#' + k + 'n'); n.addEventListener('input', () => { const v = +n.value; if (v >= +n.min && v <= +n.max) set({ [k]: v }); }); n.addEventListener('change', () => { set({ [k]: +n.value || cfg[k] }); n.value = cfg[k]; });
}
$('#river').onchange = (e) => set({ river: e.target.checked }); $('#bench').onchange = (e) => set({ bench: e.target.checked });
$('#leafMinus').onclick = () => set({ leaves: cfg.leaves - 1 }); $('#leafPlus').onclick = () => set({ leaves: cfg.leaves + 1 });
$('#roomL').oninput = $('#roomW').oninput = roomCheck; $('#fDel').onchange = (e) => set({ delivery: e.target.value }); $('#fBy').onchange = byCheck;
$('#print').onclick = () => printSheet(cfg, estimate(cfg, prices()));
$('#goReq').onclick = (e) => { e.preventDefault(); $('#requestSec').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };

$('#req').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const v = (id) => $('#' + id).value.trim(), bad = [];
  const need = (id, er, ok, msg) => { $('#' + er).textContent = ok ? '' : msg; $('#' + id).setAttribute('aria-invalid', !ok); if (!ok) bad.push(id); };
  need('fName', 'eName', v('fName'), 'Enter your name.'); need('fEmail', 'eEmail', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('fEmail')), 'Enter an email like name@example.com.'); need('fCity', 'eCity', v('fCity'), 'Enter your city and state.');
  if (!byCheck()) bad.push('fBy'); if (bad.length) { $('#' + bad[0]).focus(); return; }
  const b = { ref: newRef(), at: Date.now(), stage: 0, name: v('fName'), email: v('fEmail'), phone: v('fPhone'), city: v('fCity'), needBy: v('fBy'), notes: v('fNotes'), cfg: { ...cfg }, est: estimate(cfg, prices()), adj: 0, adjNote: '', shopNote: '', balancePaid: false };
  DB.set('builds', [b, ...builds()]);
  const d = $('#done'); d.innerHTML = '<h2>Request sent</h2><p class="ref">Your reference is <b id="ref">' + b.ref + '</b></p>' + planSvg(b.cfg, Math.min(520, d.parentElement.clientWidth - 40), 230) + '<p>' + TYPES[b.cfg.type].name + ', ' + sizeText(b.cfg) + ', ' + SPECIES[b.cfg.species].name + '. Sample total ' + money(b.est.total) + ', deposit ' + money(b.est.deposit) + '.</p><p class="hint">This is a demo, so no email was sent. The request is now at the top of the owner view.</p><div class="btns"><a class="btn" href="#owner">Open owner view</a><button type="button" class="btn line" id="donePrint">Print spec sheet</button><button type="button" class="btn line" id="again">Design another</button></div>';
  $('#formWrap').hidden = true; d.hidden = false; d.focus(); $('#req').reset(); ownerSel = b.ref; ownerTab = 'builds'; ownerFilter = { q: '', stage: '', sp: '' }; $('#fDel').value = cfg.delivery;
  $('#donePrint').onclick = () => printSheet(b.cfg, b.est, b);
  $('#again').onclick = () => { d.hidden = true; $('#formWrap').hidden = false; scrollTo(0, 0); };
});
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(drawStage, 80); });
