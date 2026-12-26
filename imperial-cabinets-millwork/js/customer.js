/* Customer studio, printable brief and measure request. */
'use strict';
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
let cfg = (() => { try { const d = JSON.parse(localStorage.getItem(DRAFT)); if (d && TYPES[d.type] && DOORS[d.door] && WOODS[d.wood] && PAINTS[d.paint] && TIERS[d.tier] && HW[d.hw] && d.org && d.ov) return normalize(d); } catch (e) { /* fresh start */ } return normalize(defaults('kitchen')); })();
let lineView = false, part = 0, sel = null, slot = { date: null, win: null }, lastRef = null;
const toast = (t) => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2600); };

const setHTML = (el, html) => { if (el._h !== html) { el._h = html; el.innerHTML = html; } };
const btn = (k, v, on, inner, dis) => '<button type="button" data-k="' + k + '" data-v="' + v + '" aria-pressed="' + !!on + '"' + (dis ? ' disabled' : '') + '>' + inner + '</button>';
/* keeps focus on an option after its group is redrawn */
function keep(el, html) { const a = document.activeElement, k = el.contains(a) && a.dataset ? [a.dataset.k, a.dataset.v] : null; setHTML(el, html); if (k && k[0]) { const b = $('[data-k="' + k[0] + '"][data-v="' + k[1] + '"]', el); if (b) b.focus({ preventScroll: true }); } }

function describe(c) { const t = TYPES[c.type]; return t.name + ', ' + c.lf + ' ft' + (c.isl ? ' with ' + c.isl + ' ft ' + t.isl.toLowerCase() : ''); }
function specRows(c, e) {
  const t = TYPES[c.type], r = [['Project', t.name], ['Size', c.lf + ' ft ' + t.run.toLowerCase() + (c.isl ? ', ' + c.isl + ' ft ' + t.isl.toLowerCase() : '') + (c.tall ? ', ' + c.tall + ' ' + (c.tall > 1 ? t.tall : t.tall.replace(/ies$/, 'y').replace(/s$/, '')).toLowerCase() : '')], ['Doors', DOORS[c.door] + ', ' + TIERS[c.tier].toLowerCase() + ' construction'], ['Finish', finishName(c)], ['Hardware', HW[c.hw]], ['Organizers', orgList(c).join(', ') || 'None']];
  if (e) r.push(['Boxes', String(e.boxes ?? e.n.boxes)], ['Lead time', e.weeks[0] + ' to ' + e.weeks[1] + ' weeks from approved shop drawings']);
  return r;
}
const dl = (rows) => rows.map(([a, b]) => '<div><dt>' + a + '</dt><dd>' + esc(b) + '</dd></div>').join('');
const lineTable = (L, sub, low, high) => '<tbody>' + L.map((l) => '<tr data-line="' + l.k + '"><th scope="row">' + esc(l.label) + '<small>' + l.qty + ' ' + (l.unit === 'ft' ? 'ft' : 'x') + ' ' + (l.unit === 'ft' ? 'at ' : '') + usd(l.rate) + '</small></th><td>' + usd(l.amt) + '</td></tr>').join('') + '</tbody><tfoot><tr><th scope="row">Sample subtotal</th><td id="sub">' + usd(sub) + '</td></tr><tr><th scope="row">Sample range</th><td>' + usd(low) + ' to ' + usd(high) + '</td></tr></tfoot>';

function drawMain() {
  const el = $('#draw'); if (!el.clientWidth) return; const small = innerWidth <= 860, f = document.activeElement, id = el.contains(f) ? f.dataset.box : null;
  el.className = small ? 'small' : ''; el.innerHTML = drawSheet(cfg, { w: el.clientWidth, h: el.clientHeight, line: lineView, sel, hits: true, small, only: small ? part : null });
  if (id) { const g = $('[data-box="' + id + '"]', el); if (g) g.focus({ preventScroll: true }); }
}
function tray(e) {
  const b = sel && e.els.flatMap((q) => q.boxes).find((q) => q.id === sel);
  if (!b) { sel = null; const sm = innerWidth <= 860; part = Math.min(part, e.els.length - 1); keep($('#tray'), (sm && e.els.length > 1 ? '<span class="chips">' + e.els.map((q, i) => btn('part', i, part === i, q.name.split(',')[0])).join('') + '</span>' : '') + '<span>' + (sm ? 'Tap a cabinet to change it.' : 'Select any cabinet in the drawing to change its front.') + (Object.keys(cfg.ov).length ? '</span><span class="chips"><button type="button" data-k="clear" data-v="1">Undo cabinet changes</button></span>' : '</span>')); return; }
  keep($('#tray'), '<b>' + b.id + ', ' + inch(b.w) + ' wide</b>' + (b.choices ? '<span class="chips">' + CHOICES[b.choices].map((k) => btn('ov', k, b.kind === k, KINDS[k])).join('') + '</span>' : '<span>' + KINDS[b.kind] + ', set by the layout</span>'));
}
function render() {
  normalize(cfg); const R = Store.db.rates, e = estimate(cfg, R), T = TYPES[cfg.type];
  $('#caption').textContent = describe(cfg); tray(e); drawMain();
  $('#range').textContent = usd(e.low) + ' to ' + usd(e.high); $('#boxes').textContent = e.n.boxes; $('#lead').textContent = e.weeks[0] + ' to ' + e.weeks[1] + ' weeks';
  keep($('#oType'), Object.entries(TYPES).map(([k, t]) => btn('type', k, cfg.type === k, t.name)).join(''));
  sizes(T);
  keep($('#oDoor'), Object.entries(DOORS).map(([k, n]) => btn('door', k, cfg.door === k, drawDoor(normalize({ ...cfg, org: { ...cfg.org }, door: k }), 44, 58) + n)).join(''));
  keep($('#oWood'), Object.entries(WOODS).map(([k, n]) => btn('wood', k, cfg.wood === k, '<i style="background:' + (k === 'paint' ? PAINTS[cfg.paint][1] : 'var(--tex-' + k + ') 0 0/150px 300px') + '"></i>' + n)).join(''));
  $('#oPaint').hidden = cfg.wood !== 'paint'; keep($('#oPaint'), Object.entries(PAINTS).map(([k, p]) => btn('paint', k, cfg.paint === k, '<i style="background:' + p[1] + '"></i>' + p[0])).join(''));
  keep($('#oTier'), Object.entries(TIERS).map(([k, n]) => btn('tier', k, cfg.tier === k, n, k === 'frameless' && cfg.door === 'trad')).join(''));
  $('#tierNote').textContent = cfg.door === 'trad' ? 'Traditional inset doors sit inside a face frame, so frameless is off.' : cfg.tier === 'inset' ? 'Doors sit flush inside a visible wood frame.' : 'Doors cover the whole box with thin, even gaps.';
  keep($('#oHw'), Object.entries(HW).map(([k, n]) => btn('hw', k, cfg.hw === k, '<i style="background:' + (k === 'finger' ? 'linear-gradient(90deg,#8A8478,#2b2b2b)' : 'linear-gradient(90deg,' + HWC[k][0] + ',' + HWC[k][1] + ',' + HWC[k][0] + ')') + '"></i>' + n)).join(''));
  const O = ORGS[cfg.type], q = { spice: 'ea', trash: 'ea', pots: 'ea', led: 'ft' };
  if ($('#oOrg').dataset.t !== cfg.type) { $('#oOrg').dataset.t = cfg.type; $('#oOrg').innerHTML = Object.entries(O).map(([k, n]) => '<label><input type="checkbox" data-org="' + k + '">' + n + '<small></small></label>').join(''); }
  $$('#oOrg input').forEach((i) => { const k = i.dataset.org, n = e.n[k]; i.checked = !!cfg.org[k]; i.parentElement.lastChild.textContent = cfg.org[k] ? (n ? (k === 'led' ? n + ' ft' : n + (n > 1 ? ' boxes' : ' box')) : 'No room at this size') : usd(R['org_' + k]) + (q[k] === 'ft' ? ' per ft' : ' each'); });
  setHTML($('#lines'), lineTable(e.lines, e.sub, e.low, e.high));
  setHTML($('#spec'), dl([...specRows(cfg, e), ['Sample range', usd(e.low) + ' to ' + usd(e.high)]]));
  $('#specDraw').innerHTML = drawSheet(cfg, { w: 420, h: 210, dims: false });
  try { localStorage.setItem(DRAFT, JSON.stringify(cfg)); } catch (x) { /* storage blocked */ }
}
function sizes(T) {
  const el = $('#oSize'), mI = islMax(cfg), mT = tallMax(cfg);
  if (el.dataset.t !== cfg.type) {
    el.dataset.t = cfg.type; const row = (k, label, a, b, st, unit, hint) => '<div class="size"><label for="s_' + k + '">' + label + '</label><span class="num"><input type="number" id="n_' + k + '" min="' + a + '" max="' + b + '" step="' + st + '" aria-label="' + label + (unit ? ' in feet' : ', how many') + '" inputmode="decimal">' + unit + '</span><input type="range" id="s_' + k + '" min="' + a + '" max="' + b + '" step="' + st + '">' + '<p class="hint" id="h_' + k + '">' + (hint || '') + '</p></div>';
    el.innerHTML = row('lf', T.run, T.lf[0], T.lf[1], .5, 'ft', T.runHint) + (T.isl ? row('isl', T.isl, 0, T.islMax, 1, 'ft') : '') + row('tall', T.tall, 0, T.tallMax, 1, '');
  }
  for (const k of ['lf', 'isl', 'tall']) { const s = $('#s_' + k); if (!s) continue; s.value = cfg[k]; const n = $('#n_' + k); if (document.activeElement !== n || !sizes.typing) n.value = cfg[k]; }
  if (T.isl) { $('#s_isl').disabled = $('#n_isl').disabled = !mI; $('#h_isl').textContent = !mI ? 'Needs a longer wall run' : cfg.isl ? (cfg.type === 'library' ? 'Fits a screen up to about ' + Math.floor((Math.min(cfg.isl * 12 - 6, 64)) / .872) + ' in diagonal' : '') : 'None. Starts at 4 ft'; }
  $('#s_tall').disabled = $('#n_tall').disabled = !mT; $('#h_tall').textContent = !mT ? 'Needs a longer wall run' : mT < T.tallMax ? 'Up to ' + mT + ' fit at this length' : '';
}
function setSize(k, v) { if (k === 'isl' && v > 0 && v < 4) v = v > cfg.isl || v === 3 && cfg.isl === 0 ? 4 : 0; cfg[k] = v; sel = null; part = k === 'isl' && v && cfg.type !== 'library' ? 9 : 0; render(); }

/* measure picker */
function pickDays() { const out = []; let d = nextWorkday(today(), 2); while (out.length < 10) { out.push(d); d = nextWorkday(d, 1); } return out; }
function picker() {
  const D = pickDays(); if (slot.date && slot.win != null && !slotOpen(slot.date, slot.win)) slot.win = null;
  if (!slot.date || !D.includes(slot.date)) slot = { date: D.find((d) => WINDOWS.some((w, i) => slotOpen(d, i))) || D[0], win: null };
  keep($('#days'), D.map((d) => { const open = WINDOWS.filter((w, i) => slotOpen(d, i)).length; return btn('day', d, slot.date === d, fdate(d, { weekday: 'short' }) + '<small>' + fdate(d, { month: 'short', day: 'numeric' }) + (open ? '' : ', ' + (closed(d) ? 'closed' : 'full')) + '</small>', !open); }).join(''));
  keep($('#wins'), WINDOWS.map((w, i) => btn('win', i, slot.win === i, w, !slotOpen(slot.date, i))).join(''));
}

/* one-page brief, shared by both views */
function brief(c, e, p) {
  $('#sheet').innerHTML = '<header><div><h1>Millwork spec brief</h1><div>Prepared for Imperial Cabinets &amp; Millwork</div></div><div>' + (p ? '<b>' + p.id + '</b>, ' + esc(p.name) + ', ' + esc(p.city) : 'Draft') + '<br>' + fdate(p ? p.created.slice(0, 10) : today(), { month: 'long', day: 'numeric', year: 'numeric' }) + '</div></header><div class="dr">' + drawSheet(c, { w: 720, h: 330 }) + '</div><div class="tot"><span>Sample range</span><span>' + usd(e.low) + ' to ' + usd(e.high) + '</span></div><div class="cols"><div><h2>Specs</h2><dl class="sp">' + dl([...specRows(c, e), ...(p && p.measure ? [['Site measure', fdate(p.measure.date) + ', ' + WINDOWS[p.measure.win]]] : []), ...(p && p.message ? [['Notes', p.message.slice(0, 260)]] : [])]) + '</dl></div><div><h2>Sample line items</h2><table><tbody>' + e.lines.map((l) => '<tr><th>' + esc(l.label) + ', ' + l.qty + (l.unit === 'ft' ? ' ft' : '') + '</th><td>' + usd(l.amt) + '</td></tr>').join('') + '</tbody><tfoot><tr><th>Sample subtotal</th><td>' + usd(e.sub) + '</td></tr></tfoot></table></div></div><p class="fine">Sample estimate from a concept demo. These are not Imperial Cabinets &amp; Millwork prices. The final bid follows an on-site measure by Imperial Cabinets &amp; Millwork. Countertops, appliances, plumbing and electrical are not included.</p>';
}
/* Swaps the textured cabinets for one picture so a saved PDF stays small. Dimensions stay as sharp text. */
async function flatten() {
  const svg = $('#sheet svg'), [w, h] = [+svg.getAttribute('width'), +svg.getAttribute('height')], art = $$('g[data-elev]', svg), s = 3;
  try {
    const src = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w * s + '" height="' + h * s + '" viewBox="0 0 ' + w + ' ' + h + '">' + new XMLSerializer().serializeToString($('#defs defs')) + '<rect width="100%" height="100%" fill="#EFECE5"/>' + art.map((g) => new XMLSerializer().serializeToString(g)).join('') + '</svg>';
    const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src); await im.decode();
    const cv = document.createElement('canvas'); cv.width = w * s; cv.height = h * s; cv.getContext('2d').drawImage(im, 0, 0);
    const pic = document.createElementNS('http://www.w3.org/2000/svg', 'image'); pic.setAttribute('href', cv.toDataURL('image/jpeg', .9)); pic.setAttribute('width', w); pic.setAttribute('height', h);
    art.forEach((g) => g.remove()); svg.prepend(pic); await new Promise((r) => setTimeout(r, 60));
  } catch (e) { /* keep the vector drawing if the browser cannot rasterise it */ }
}
let ready = false;
async function printBrief(c, e, p) { brief(c, e, p); await flatten(); ready = true; print(); }
function current() { const own = location.hash.startsWith('#owner'), p = Store.db.projects.find((q) => q.id === (own ? oSel : lastRef)); return p ? [p.cfg, p.est, p] : [cfg, estimate(cfg, Store.db.rates)]; }
const printCurrent = () => printBrief(...current());
addEventListener('beforeprint', () => { if (!ready) brief(...current()); });   // Ctrl+P
addEventListener('afterprint', () => { ready = false; });

const formHTML = () => $('#reqBody')._form;
function wireForm() {
  $('#reqForm').addEventListener('submit', (ev) => {
    ev.preventDefault(); const f = ev.target, v = (n) => f.elements[n].value.trim(); let bad = null;
    const chk = (n, ok, msg) => { const i = f.elements[n]; i.setAttribute('aria-invalid', !ok); i.parentElement.querySelector('.err').textContent = ok ? '' : msg; if (!ok && !bad) bad = i; };
    picker(); const okSlot = slot.win != null; $('#eSlot').textContent = okSlot ? '' : 'Choose an open time for the measure.'; if (!okSlot) bad = $('#wins button:not(:disabled)') || $('#days button:not(:disabled)');
    chk('name', v('name').length > 1, 'Enter your name.'); chk('email', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email')), 'Enter an email like name@example.com.'); chk('phone', v('phone').replace(/\D/g, '').length >= 10, 'Enter a 10-digit phone number.'); chk('city', v('city').length > 1, 'Enter the project city.');
    if (bad) { bad.focus(); return; }
    const c = structuredClone(cfg), e = estimate(c, Store.db.rates), id = 'ICM-' + (++Store.db.seq);
    Store.db.projects.unshift({ id, name: v('name'), role: v('role'), email: v('email'), phone: v('phone'), city: v('city'), created: today() + 'T' + new Date().toTimeString().slice(0, 8), status: STAGES[0], cfg: c, est: { low: e.low, high: e.high, sub: e.sub, boxes: e.n.boxes, weeks: e.weeks, lines: e.lines }, measure: { date: slot.date, win: slot.win }, start: null, files: [...f.elements.files.files].map((x) => x.name), message: v('message'), notes: '' });
    lastRef = id; const m = { ...slot }; slot = { date: null, win: null }; if (window.ownerSelect) ownerSelect(id); Store.save();
    $('#reqBody').innerHTML = '<div class="done" tabindex="-1"><h2>Request received</h2><p class="ref">Your reference is <b id="refId">' + id + '</b></p><p>You asked for ' + fdate(m.date, { weekday: 'long', month: 'long', day: 'numeric' }) + ', ' + WINDOWS[m.win] + '. The shop confirms the time before anyone visits.</p><div class="acts"><button type="button" class="btn solid" id="printD">Print this brief</button><a class="btn line" href="#owner" id="seeOwner">See it in the owner view</a><button type="button" class="btn line" id="again">Start another</button></div><p class="hint" style="margin-top:20px">This is a demo, so no message was sent.</p></div>';
    $('.done').focus({ preventScroll: true }); $('#request').scrollIntoView(); $('#printD').onclick = printCurrent; $('#again').onclick = () => { lastRef = null; $('#reqBody').innerHTML = formHTML(); wireForm(); picker(); scrollTo(0, 0); };
  });
  $('#reqForm').addEventListener('click', (ev) => { const b = ev.target.closest('[data-k]'); if (!b) return; if (b.dataset.k === 'day') slot = { date: b.dataset.v, win: null }; else slot.win = +b.dataset.v; $('#eSlot').textContent = ''; picker(); });
}
function initCustomer() {
  $('#reqBody')._form = $('#reqBody').innerHTML;
  $('#panel').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-k]'); if (!b) return; const { k, v } = b.dataset;
    if (k === 'type') { if (v !== cfg.type) { cfg = { ...defaults(v), door: cfg.door, wood: cfg.wood, paint: cfg.paint, tier: cfg.tier, hw: cfg.hw }; sel = null; part = 0; } } else cfg[k] = v; render();
  });
  $('#oSize').addEventListener('input', (ev) => { const m = ev.target.id.match(/^([sn])_(\w+)/); if (!m || ev.target.value === '') return; const v = +ev.target.value; if (m[1] === 'n') { const lo = +ev.target.min, hi = +ev.target.max; if (v < lo || v > hi) return; } sizes.typing = m[1] === 'n'; setSize(m[2], v); });
  $('#oSize').addEventListener('change', (ev) => { sizes.typing = false; if (ev.target.type === 'number') { const k = ev.target.id.slice(2); setSize(k, Math.min(+ev.target.max, Math.max(+ev.target.min, +ev.target.value || 0))); } });
  $('#oOrg').addEventListener('change', (ev) => { cfg.org[ev.target.dataset.org] = ev.target.checked; sel = null; render(); });
  const pick = (ev) => { const g = ev.target.closest('[data-box]'); sel = g && sel !== g.dataset.box ? g.dataset.box : null; const e = estimate(cfg, Store.db.rates); tray(e); drawMain(); };
  $('#draw').addEventListener('click', pick); $('#draw').addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(ev); } });
  $('#tray').addEventListener('click', (ev) => { const b = ev.target.closest('[data-k]'); if (!b) return; if (b.dataset.k === 'part') part = +b.dataset.v; else if (b.dataset.k === 'clear') cfg.ov = {}; else cfg.ov[sel] = b.dataset.v; render(); });
  const view = (l) => { lineView = l; $('#vR').setAttribute('aria-pressed', !l); $('#vL').setAttribute('aria-pressed', l); drawMain(); }; $('#vR').onclick = () => view(false); $('#vL').onclick = () => view(true);
  $('#goReq').onclick = (ev) => { ev.preventDefault(); $('#request').scrollIntoView(); }; $('#printC').onclick = printCurrent;
  new ResizeObserver(() => drawMain()).observe($('#draw')); wireForm(); picker(); render();
}
