/* Owner view: projects, calendar, rate sheet. */
'use strict';
const SC = ['#A8450F', '#8A6A2F', '#4F6A73', '#4E6B4C', '#6A432B', '#77736A'];
let oSel = null, fStage = 'All', fText = '', fKind = 'All', weekOf = monday(today());
const proj = (id) => Store.db.projects.find((p) => p.id === id);
function ownerSelect(id) { oSel = id; fStage = 'All'; fText = ''; fKind = 'All'; }
const stat = (s) => '<span class="stat" style="--c:' + SC[STAGES.indexOf(s)] + '">' + s + '</span>';
const rangeOf = (p) => usd(p.est.low) + ' to ' + usd(p.est.high);

function matches(p, noStage) { const c = p.cfg, t = [p.id, p.name, p.city, p.role, p.email, TYPES[c.type].name, DOORS[c.door], finishName(c), HW[c.hw], TIERS[c.tier], ...orgList(c)].join(' ').toLowerCase(); return (noStage || fStage === 'All' || p.status === fStage) && (fKind === 'All' || c.type === fKind) && fText.toLowerCase().split(/\s+/).every((w) => t.includes(w)); }
function renderProjects() {
  const P = Store.db.projects, F = P.filter((p) => matches(p)), base = P.filter((p) => matches(p, 1));
  keep($('#stages'), ['All', ...STAGES].map((s) => btn('stage', s, fStage === s, (s === 'All' ? 'All projects' : s) + '<b>' + (s === 'All' ? base.length : base.filter((p) => p.status === s).length) + '</b>')).join(''));
  if ($('#q').value !== fText) $('#q').value = fText; $('#fType').value = fKind;
  if (!F.some((p) => p.id === oSel)) oSel = F.length ? F[0].id : null;
  $('#list').innerHTML = F.map((p) => { const c = p.cfg; return '<article class="row' + (p.id === oSel ? ' on' : '') + '" data-id="' + p.id + '"><div class="th">' + drawSheet(c, { w: innerWidth <= 860 ? 90 : 124, h: 80, dims: false }) + '</div><div><div class="top"><button type="button" class="open">' + esc(p.name) + '</button><span>' + rangeOf(p) + '</span></div><p>' + esc(describe(c)) + '</p><p>' + DOORS[c.door] + ', ' + lower(finishName(c)) + ', ' + HW[c.hw].toLowerCase() + '</p><p class="mut">' + (orgList(c).join(', ') || 'No organizers') + '</p><div class="st">' + stat(p.status) + '<span class="mut">' + p.id + ', ' + esc(p.city) + '</span></div></div></article>'; }).join('') || '<p class="empty">No projects match. Clear the search or choose All projects.</p>';
  renderDetail();
}
function slotSelects(p) {
  const m = p.measure || {}, days = new Set(m.date ? [m.date] : []); let d = nextWorkday(today(), 0); if (closed(d)) d = nextWorkday(d, 1); for (let i = 0; i < 20; i++) { if (!closed(d)) days.add(d); d = nextWorkday(d, 1); }
  return '<label>Measure date<select id="mDate"><option value="">Not set</option>' + [...days].sort().map((x) => '<option value="' + x + '"' + (x === m.date ? ' selected' : '') + '>' + fdate(x) + '</option>').join('') + '</select></label><label>Measure time<select id="mWin"' + (m.date ? '' : ' disabled') + '>' + WINDOWS.map((w, i) => { const ok = m.date && (i === m.win || slotOpen(m.date, i, p.id)); return '<option value="' + i + '"' + (i === m.win ? ' selected' : '') + (ok ? '' : ' disabled') + '>' + w + (ok || !m.date ? '' : ' (taken)') + '</option>'; }).join('') + '</select></label>';
}
function renderDetail() {
  const el = $('#detail'), p = proj(oSel); if (!p) { el.innerHTML = '<p class="empty">Select a project to see its drawing and specs.</p>'; document.body.classList.remove('dopen'); return; }
  const c = p.cfg, els = layout(c), keepY = el.dataset.id === p.id ? el.scrollTop : 0; el.dataset.id = p.id; const starts = []; let w = monday(today()); if (p.start && p.start < w) starts.push(p.start); for (let i = 0; i < 16; i++) { starts.push(w); w = plus(w, 7); }
  el.innerHTML = '<div class="dh"><div><h2>' + esc(p.name) + '</h2><p>' + p.id + ', ' + esc(p.role) + ', ' + esc(p.city) + '<br>' + esc(p.email) + ', ' + esc(p.phone) + '</p></div><button type="button" class="btn line sm back" id="back">Back to list</button></div><div id="dDraw">' + drawSheet(c, { w: 580, h: 300 }) + '</div><div class="db"><p class="warn" id="dWarn" role="alert"></p><div class="ctl"><label>Status<select id="dStatus">' + STAGES.map((s) => '<option' + (s === p.status ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></label><label>Fabrication starts, week of<select id="dStart"><option value="">Not scheduled</option>' + starts.map((s) => '<option value="' + s + '"' + (s === p.start ? ' selected' : '') + '>' + fdate(s, { month: 'short', day: 'numeric' }) + '</option>').join('') + '</select></label>' + slotSelects(p) + '</div>'
    + (p.message ? '<h3>Client notes</h3><p class="msg">' + esc(p.message) + '</p>' : '') + (p.files.length ? '<h3>Files named by client</h3><p>' + p.files.map(esc).join(', ') + '</p>' : '')
    + '<h3>Spec sheet</h3><dl class="sp">' + dl([...specRows(c, p.est), ['Sample range', rangeOf(p) + ', at the rates on ' + fdate(p.created.slice(0, 10), { month: 'short', day: 'numeric' })]]) + '</dl><h3>Box schedule</h3><table class="tb"><thead><tr><th>Box</th><th>Front</th><th class="r">Width</th><th class="r">Height</th><th class="r">Depth</th></tr></thead><tbody>' + els.flatMap((e) => e.boxes).map((b) => '<tr><td>' + b.id + '</td><td>' + KINDS[b.kind] + '</td><td class="r">' + inch(b.w) + '</td><td class="r">' + inch(b.h) + '</td><td class="r">' + inch(b.d) + '</td></tr>').join('') + '</tbody></table><h3><label for="dNotes">Shop notes</label></h3><textarea id="dNotes" rows="3" maxlength="1000">' + esc(p.notes) + '</textarea><div class="acts"><button type="button" class="btn line sm" id="dPrint">Print spec sheet</button><button type="button" class="btn line sm" id="dBox">Export box schedule</button></div></div>';
  el.scrollTop = keepY;
}
function autoStart(p) { if (!p.start) p.start = plus(monday(today()), 7); }
function setStatus(p, s) {
  if (s === 'Site Measure Booked' && !p.measure) return 'Choose a measure date first, then mark it booked.';
  p.status = s; if (s === 'Deposit Paid') autoStart(p); if (s === 'In Fabrication' && (!p.start || p.start > today())) p.start = monday(today()); return '';
}
function warn(t) { const w = $('#dWarn'); if (w) w.textContent = t; }

/* CSV, with formula-looking text neutralised */
const cell = (v) => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
function saveCSV(name, rows) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
function exportCSV() {
  const F = Store.db.projects.filter((p) => matches(p)); if (!F.length) { toast('No projects to export'); return; }
  saveCSV('imperial-projects-' + today() + '.csv', [['Reference', 'Created', 'Status', 'Name', 'Role', 'Email', 'Phone', 'City', 'Project type', 'Linear feet', 'Island, desk or media ft', 'Tall units', 'Door style', 'Finish', 'Construction', 'Hardware', 'Organizers', 'Boxes', 'Sample low', 'Sample high', 'Measure date', 'Measure time', 'Fabrication start', 'Client notes', 'Shop notes'], ...F.map((p) => { const c = p.cfg; return [p.id, p.created.slice(0, 10), p.status, p.name, p.role, p.email, p.phone, p.city, TYPES[c.type].name, c.lf, c.isl, c.tall, DOORS[c.door], finishName(c), TIERS[c.tier], HW[c.hw], orgList(c).join('; '), p.est.boxes, p.est.low, p.est.high, p.measure ? p.measure.date : '', p.measure ? WINDOWS[p.measure.win] : '', p.start || '', p.message, p.notes]; })]);
  toast('Exported ' + F.length + (F.length === 1 ? ' project' : ' projects'));
}

function renderCalendar() {
  let h = '<div class="ch"><div><h2>Site measures</h2><p>Click an open time to block it. Blocked and booked times disappear from the customer form.</p></div><div class="nav"><button type="button" class="btn line sm" data-wk="-7">Earlier</button><button type="button" class="btn line sm" data-wk="0">This week</button><button type="button" class="btn line sm" data-wk="7">Later</button></div></div>';
  for (let k = 0; k < 2; k++) {
    const mo = plus(weekOf, k * 7), D = [0, 1, 2, 3, 4].map((i) => plus(mo, i)), cellOf = (d, w) => { const p = slotTaken(d, w), lab = ' data-w="' + WINDOWS[w] + '" aria-label="' + fdate(d) + ', ' + WINDOWS[w];
      if (p) return '<button type="button" class="bk" data-go="' + p.id + '"' + lab + ', ' + esc(p.name) + '">' + esc(p.name) + '<small>' + esc(p.city) + (p.status === STAGES[0] ? ', requested' : '') + '</small></button>'; if (closed(d)) return '<span class="no">Closed</span>'; if (d < today()) return '<span class="no">Past</span>'; const b = Store.db.blocked.includes(d + '|' + w); return '<button type="button" data-slot="' + d + '|' + w + '" class="' + (b ? 'bl' : '') + '"' + lab + ', ' + (b ? 'blocked' : 'open') + '">' + (b ? 'Blocked' : 'Open') + '</button>'; };
    const hd = (d) => '<div class="hd' + (d === today() ? ' now' : '') + '">' + fdate(d) + '</div>';
    h += '<div class="week">' + (innerWidth <= 860 ? D.map((d) => hd(d) + ((closed(d) || d < today()) && !WINDOWS.some((w, i) => slotTaken(d, i)) ? '<span class="no">' + (closed(d) ? 'Closed' : 'Past') + '</span>' : WINDOWS.map((w, i) => cellOf(d, i)).join(''))).join('') : '<div class="hd"></div>' + D.map(hd).join('') + WINDOWS.map((w, i) => '<div class="tm">' + w + '</div>' + D.map((d) => cellOf(d, i)).join('')).join('')) + '</div>';
  }
  const a = document.activeElement, fk = a && a.dataset ? a.dataset.slot : null; $('#cal').innerHTML = h; if (fk) { const b = $('[data-slot="' + fk + '"]'); if (b) b.focus({ preventScroll: true }); }
  const W0 = plus(monday(today()), -21), W = Array.from({ length: 14 }, (_, i) => plus(W0, i * 7)), cap = Math.max(1, Store.db.rates.lead_boxes), act = Store.db.projects.filter((p) => p.start && p.status !== 'Installed'), load = W.map(() => 0);
  const rows = act.map((p) => { const len = p.est.weeks[1], s = Math.round((day(p.start) - day(W0)) / 6048e5), a = Math.max(0, s), b = Math.min(14, s + len); for (let i = a; i < b; i++) load[i] += p.est.boxes / len; if (b <= a) return ''; return '<div class="g" style="--c:' + SC[STAGES.indexOf(p.status)] + '"><span class="who">' + esc(p.name) + '<small>' + p.est.boxes + ' boxes, ' + p.status + '</small></span>' + W.map((_, i) => '<span class="' + '" style="grid-column:' + (i + (innerWidth > 860 ? 2 : 1)) + '"></span>').join('') + '<div class="gb" data-gantt="' + p.id + '" style="grid-column:' + (a + (innerWidth > 860 ? 2 : 1)) + '/' + (b + (innerWidth > 860 ? 2 : 1)) + '"><button type="button" data-mv="-7" aria-label="Start ' + esc(p.name) + ' one week earlier">‹</button><em>' + fdate(p.start, { month: 'short', day: 'numeric' }) + ', ' + len + ' wks</em><button type="button" data-mv="7" aria-label="Start ' + esc(p.name) + ' one week later">›</button></div></div>'; }).join('');
  $('#shop').innerHTML = '<div class="ch"><div><h2>Shop production</h2><p>Projects with a deposit or a set start week. Use the arrows on a bar to move it a week. Capacity is ' + cap + ' boxes a week, set in the rate sheet.</p></div></div><div class="gantt"><div class="g hd"><span class="who">Week of</span>' + W.map((w) => '<span' + (w === monday(today()) ? ' style="color:var(--mark);font-weight:650"' : '') + '>' + fdate(w, { month: 'numeric', day: 'numeric' }) + '</span>').join('') + '</div>' + (rows || '<p class="empty">Nothing scheduled yet. Mark a project Deposit Paid to place it here.</p>') + '<div class="g load"><span class="who">Boxes per week</span>' + load.map((v) => '<span class="' + (v > cap ? 'hot' : '') + '">' + (v ? Math.round(v * 10) / 10 : '') + '</span>').join('') + '</div></div>';
}

const RS = [
  ['Cabinetry, per linear foot', 'ft', { run_kitchen: 'Kitchen', run_vanity: 'Bath vanity', run_library: 'Library or media wall', run_mudroom: 'Mudroom lockers', run_commercial: 'Commercial', island: 'Island or reception desk' }],
  ['Door style, added per foot', 'ft', { door_shaker: 'Shaker', door_slab: 'Modern slab', door_trad: 'Traditional inset', door_bead: 'Beadboard' }],
  ['Wood and finish, added per foot', 'ft', { wood_oak: 'Rift-cut white oak', wood_walnut: 'American black walnut', wood_paint: 'Painted maple', wood_maple: 'Natural maple' }],
  ['Construction, added per foot', 'ft', { tier_frameless: 'Frameless', tier_inset: 'Face-frame inset' }],
  ['Hardware, per pull', 'each', { hw_brass: 'Brushed brass', hw_black: 'Matte black', hw_nickel: 'Satin nickel', hw_finger: 'Finger pull routing' }],
  ['Boxes and organizers', 'each', { tall: 'Tall unit', drawer: 'Drawer box', org_spice: 'Pull-out spice', org_trash: 'Trash and recycling', org_pots: 'Deep drawer pair', org_led: ['LED routing', 'ft'] }],
  ['Delivery and range', '', { install: ['Drawings, delivery, install', 'ft'], low: ['Low end, below subtotal', '%'], high: ['High end, above subtotal', '%'] }],
  ['Shop lead time', '', { lead_base: ['Base weeks', 'wks'], lead_boxes: ['Boxes the shop builds per week', 'boxes'], lead_inset: ['Added for face-frame inset', 'wks'], lead_paint: ['Added for paint', 'wks'], lead_walnut: ['Added for walnut', 'wks'], lead_spread: ['Range width', 'wks'] }],
];
function renderRates(force) {
  if (force || !$('#rates').innerHTML) $('#rates').innerHTML = '<div class="ch"><div><h2>Rate sheet</h2><p>All numbers are samples until the shop enters its own. Changes reach the customer studio right away. Requests already received keep the rates they were sent with.</p></div></div><div class="rg"><div class="rcols">' + RS.map(([t, u, f]) => '<div class="rset"><h3>' + t + '</h3>' + Object.entries(f).map(([k, n]) => { const un = Array.isArray(n) ? n[1] : u, nm = Array.isArray(n) ? n[0] : n, money = un === 'ft' || un === 'each'; return '<label><span>' + nm + '</span><span>' + (money ? '$' : '') + '<input type="number" min="' + (k === 'lead_boxes' ? 1 : 0) + '" max="' + (un === '%' ? 60 : un === 'wks' ? 52 : 9999) + '" step="1" data-rate="' + k + '" value="' + Store.db.rates[k] + '" inputmode="decimal"><u>' + (money ? '/ ' + un : un) + '</u></span></label>'; }).join('') + '</div>').join('') + '</div><aside class="live" id="live"></aside></div>';
  const e = estimate(cfg, Store.db.rates); $('#live').innerHTML = '<p>The customer studio now shows</p><p class="n" id="liveN">' + usd(e.low) + ' to ' + usd(e.high) + '</p><p>' + describe(cfg) + '<br>' + e.n.boxes + ' boxes, ' + e.weeks[0] + ' to ' + e.weeks[1] + ' weeks</p><p style="margin-top:14px"><a href="#">Open the studio</a></p>';
}
function initOwner() {
  $('#fType').innerHTML = '<option value="All">All project types</option>' + Object.entries(TYPES).map(([k, t]) => '<option value="' + k + '">' + t.name + '</option>').join('');
  $('#stages').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { fStage = b.dataset.v; renderProjects(); } });
  $('#q').addEventListener('input', (e) => { fText = e.target.value; renderProjects(); }); $('#fType').addEventListener('change', (e) => { fKind = e.target.value; renderProjects(); }); $('#csv').onclick = exportCSV;
  $('#list').addEventListener('click', (e) => { const r = e.target.closest('.row'); if (!r) return; oSel = r.dataset.id; if (innerWidth <= 860) document.body.classList.add('dopen'); renderProjects(); $('#detail').scrollTop = 0; $('#detail').focus({ preventScroll: true }); });
  $('#detail').addEventListener('change', (e) => {
    const p = proj(oSel), id = e.target.id; if (!p) return; let msg = '';
    if (id === 'dStatus') { msg = setStatus(p, e.target.value); if (!msg) toast(p.name + ' moved to ' + p.status); }
    else if (id === 'dStart') p.start = e.target.value || null;
    else if (id === 'mDate') { const d = e.target.value; if (!d) { p.measure = null; if (p.status === STAGES[1]) p.status = STAGES[0]; } else { const cur = p.measure ? p.measure.win : 0, w = slotOpen(d, cur, p.id) ? cur : WINDOWS.findIndex((_, i) => slotOpen(d, i, p.id)); if (w < 0) msg = 'Every time on ' + fdate(d) + ' is taken or blocked.'; else p.measure = { date: d, win: w }; } }
    else if (id === 'mWin') { const w = +e.target.value; if (slotOpen(p.measure.date, w, p.id)) p.measure = { ...p.measure, win: w }; else msg = 'That time is taken.'; }
    else if (id === 'dNotes') p.notes = e.target.value; else return;
    Store.save(); warn(msg);
    const f = $('#' + id); if (f && id !== 'dNotes' && f.offsetParent) f.focus({ preventScroll: true });
  });
  $('#detail').addEventListener('click', (e) => { const p = proj(oSel), id = e.target.id; if (id === 'back') { document.body.classList.remove('dopen'); const r = $('.row[data-id="' + oSel + '"] .open'); if (r) r.focus(); } if (id === 'dPrint') printBrief(p.cfg, p.est, p); if (id === 'dBox') { saveCSV(p.id + '-box-schedule.csv', [['Box', 'Elevation', 'Front', 'Width in', 'Height in', 'Depth in', 'Doors', 'Drawers'], ...layout(p.cfg).flatMap((q) => q.boxes.map((b) => [b.id, q.name, KINDS[b.kind], Math.round(b.w * 1000) / 1000, b.h, b.d, b.fronts.filter((f) => f.t === 'door').length, b.fronts.filter((f) => f.t === 'drawer' && !f.dummy).length]))]); toast('Exported the box schedule'); } });
  $('#tCalendar').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
    if (s.wk) { weekOf = s.wk === '0' ? monday(today()) : plus(weekOf, +s.wk); renderCalendar(); }
    else if (s.slot) { const B = Store.db.blocked, i = B.indexOf(s.slot); if (i < 0) B.push(s.slot); else B.splice(i, 1); Store.save(); }
    else if (s.go) { ownerSelect(s.go); if (innerWidth <= 860) document.body.classList.add('dopen'); location.hash = '#owner'; }
    else if (s.mv) { const id = b.parentElement.dataset.gantt, p = proj(id); p.start = plus(p.start, +s.mv); Store.save(); const n = $('[data-gantt="' + id + '"] [data-mv="' + s.mv + '"]'); if (n) n.focus({ preventScroll: true }); }
  });
  $('#rates').addEventListener('input', (e) => { const i = e.target, k = i.dataset.rate; if (!k) return; const v = +i.value, ok = i.value !== '' && v >= +i.min && v <= +i.max; i.setAttribute('aria-invalid', !ok); if (ok) { Store.db.rates[k] = v; Store.save(); } });
  $('#rates').addEventListener('change', (e) => { const i = e.target; if (i.getAttribute('aria-invalid') === 'true') { i.value = Store.db.rates[i.dataset.rate]; i.setAttribute('aria-invalid', false); toast('Kept the last valid number'); } });
  $('#reset').onclick = () => $('#dlg').showModal(); $('#dNo').onclick = () => $('#dlg').close();
  $('#dYes').onclick = () => { $('#dlg').close(); oSel = null; ownerSelect(null); lastRef = null; if ($('.done')) { $('#reqBody').innerHTML = formHTML(); wireForm(); } slot = { date: null, win: null }; weekOf = monday(today()); document.body.classList.remove('dopen'); Store.reset(); renderRates(true); toast('Demo data reset'); };
}
