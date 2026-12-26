/* Owner dashboard: requests, calendar, sample rates. */
(() => {
  const J = JMP, {esc,money,fmt} = J, root = document.getElementById('owner-view'), $ = q => root.querySelector(q);
  const CREWS = ['Crew A','Crew B'], slug = s => s.toLowerCase().replace(/ /g,'-');
  let tab = 'requests', q = '', fs = '', ft = '', sel = '', month = J.today().slice(0,7), open = false;
  const upd = (id,fn) => { const l = J.leads(), x = l.find(y => y.id===id); if (!x) return; const r = fn(x,l); if (r===false) return; J.save('leads',l); JMP.customer.refresh(); };
  const rv = (r,R) => r.def<10 && r.unit[0]!=='%' ? (+R[r.key]).toFixed(2) : R[r.key];
  const value = l => +l.bid || (l.est.low+l.est.high)/2;
  const sw = l => '<span class="sws">'+J.paletteOf(l.scope).map(p => '<i style="background:'+p.hex+'" title="'+p.label+': '+esc(p.name)+'"></i>').join('')+'</span>';
  const ago = t => { const d = Math.floor((Date.now()-t)/864e5); return Date.now()-t<36e5 ? 'Just now' : d<1 ? 'Today' : d===1 ? 'Yesterday' : d+' days ago'; };
  const stat = (l,x='') => '<select class="st '+slug(l.status)+'" data-status="'+l.id+'" aria-label="Status for '+esc(l.contact.name)+'" '+x+'>'+J.STATUSES.map(s => '<option'+(s===l.status?' selected':'')+'>'+s+'</option>').join('')+'</select>';

  function shown() { const t = q.toLowerCase().trim(); return J.leads().filter(l => (!fs||l.status===fs)&&(!ft||l.scope.type===ft)&&(!t||[l.id,l.contact.name,l.contact.email,l.contact.phone,l.contact.address,J.TYPES[l.scope.type].label,l.notes,...J.paletteOf(l.scope).map(p=>p.name)].join(' ').toLowerCase().includes(t))); }
  function render() {
    const L = J.leads(), t = J.today(), wk = J.plus(t,7), o = L.filter(l => l.status!=='Completed');
    root.innerHTML = '<div class="oh"><div><h1>Owner dashboard</h1><p>'+[L.filter(l=>l.status==='New Inquiry').length+' new',(n => n+' booked '+(n===1?'walkthrough':'walkthroughs')+' in the next 7 days')(L.filter(l=>l.date>=t&&l.date<=wk&&l.window&&!['New Inquiry','Completed'].includes(l.status)).length),L.filter(l=>l.status==='Scheduled').reduce((n,l)=>n+l.est.days,0)+' crew days scheduled',money(o.reduce((n,l)=>n+value(l),0))+' open at sample values'].join('<span aria-hidden="true"> / </span>')+'</p></div><button type="button" class="btn line" data-do="reset">Reset Demo Data</button></div><div class="tabs" role="tablist">'+[['requests','Requests'],['calendar','Calendar'],['rates','Rate sheet']].map(([k,l]) => '<button type="button" role="tab" id="t-'+k+'" aria-controls="panel" aria-selected="'+(tab===k)+'" data-tab="'+k+'">'+l+'</button>').join('')+'</div><div id="panel" role="tabpanel" aria-labelledby="t-'+tab+'"></div>';
    ({requests,calendar,rates})[tab]();
  }
  function requests() {
    $('#panel').innerHTML = '<div class="filters"><input type="search" id="q" placeholder="Search name, address, color" aria-label="Search requests" value="'+esc(q)+'"><select id="fs" aria-label="Filter by status"><option value="">All statuses</option>'+J.STATUSES.map(s=>'<option'+(s===fs?' selected':'')+'>'+s+'</option>').join('')+'</select><select id="ft" aria-label="Filter by project"><option value="">All projects</option>'+Object.entries(J.TYPES).map(([k,v])=>'<option value="'+k+'"'+(k===ft?' selected':'')+'>'+v.label+'</option>').join('')+'</select><button type="button" class="btn line" data-do="csv">Export CSV</button></div><div class="desk"><div id="list"></div><aside id="detail" aria-label="Request detail"></aside></div>'; list(); detail();
  }
  function list() {
    const v = shown(); if (!v.some(l=>l.id===sel)) sel = v[0]?.id||'';
    $('#list').innerHTML = v.length ? v.map(l => '<article class="lead'+(l.id===sel?' on':'')+'" data-id="'+l.id+'"><button type="button" class="who" data-do="open"><b>'+esc(l.contact.name)+'</b><span>'+l.id+', '+ago(l.created)+'</span></button><div class="proj"><b>'+J.TYPES[l.scope.type].label+'</b><span>'+J.size(l.scope)+', '+(l.scope.tier==='premium'?'Premium':'Standard')+'</span></div>'+sw(l)+'<div class="qty"><b>'+J.range(l.est)+'</b><span>'+l.est.gallons+' gal, '+l.est.days+' crew '+(l.est.days===1?'day':'days')+'</span></div>'+stat(l)+'</article>').join('') : '<p class="empty">No requests match. Clear the search or filters to see them all.</p>';
  }
  function detail() {
    const l = J.leads().find(x => x.id===sel), d = $('#detail'); if (!d) return; d.classList.toggle('open',open&&!!l); document.body.classList.toggle('lock',open&&!!l&&innerWidth<1000); if (!l) { d.innerHTML = '<p class="empty">Choose a request to see its scope.</p>'; return; }
    const s = l.scope, e = l.est, now = J.estimate(s,J.rates());
    d.innerHTML = '<button type="button" class="close link" data-do="close">Back to requests</button><div class="dp">'+J.scene.svg(s,s.type==='interior'?s.rooms[0]:null)+'</div><div class="db"><h2>'+esc(l.contact.name)+'</h2><p class="ct">'+(l.sample?'Fictional sample request<br>':'')+esc(l.contact.address)+'<br><a href="tel:'+esc(l.contact.phone.replace(/[^\d+]/g,''))+'">'+esc(l.contact.phone)+'</a>, <a href="mailto:'+esc(l.contact.email)+'">'+esc(l.contact.email)+'</a></p>'+(l.notes?'<blockquote>'+esc(l.notes)+'</blockquote>':'')+
      '<h3>Scope</h3><ul class="sc">'+J.scopeRows(s).map((r,i) => '<li><b>'+esc(r[0])+'</b><span>'+esc(r[1])+'<br>'+esc(r[2])+'</span>'+(s.type==='interior'?'<span class="sws">'+J.paletteOf(s,s.rooms[i]).map(p=>'<i style="background:'+p.hex+'" title="'+p.label+': '+esc(p.name)+'"></i>').join('')+'</span>':'')+'</li>').join('')+'</ul><ul class="pl">'+J.paletteOf(s).map(p=>'<li><i style="background:'+p.hex+'"></i>'+p.label+'<b>'+esc(p.name)+'</b></li>').join('')+'</ul><p class="fin">'+J.TIERS[s.tier]+', '+s.sheen.toLowerCase()+'. '+e.area.toLocaleString()+' sq ft, '+e.gallons+' gallons, '+e.days+' crew '+(e.days===1?'day':'days')+'.</p>'+
      (l.photos.length?'<div class="ph">'+l.photos.map((p,i)=>'<img src="'+esc(p)+'" alt="Customer photo '+(i+1)+'">').join('')+'</div>':'')+
      '<h3>Next steps</h3><div class="ff"><label class="f"><span>Status</span>'+stat(l)+'</label><label class="f"><span>Bid amount</span><input type="number" min="0" step="50" data-e="bid" value="'+esc(l.bid)+'" placeholder="'+Math.round((e.low+e.high)/2)+'"></label><label class="f"><span>Walkthrough</span><input type="date" data-e="date" value="'+esc(l.date)+'"></label><label class="f"><span>Window</span><select data-e="window"><option value="">Not set</option>'+J.WINDOWS.map(w=>'<option'+(w===l.window?' selected':'')+'>'+w+'</option>').join('')+'</select></label><label class="f"><span>Crew</span><select data-e="crew"><option value="">Unassigned</option>'+CREWS.map(c=>'<option'+(c===l.crew?' selected':'')+'>'+c+'</option>').join('')+'</select></label><label class="f"><span>Crew start</span><input type="date" data-e="start" value="'+esc(l.start)+'"></label></div><p class="err" id="e-d" role="alert"></p><label class="f"><span>Private notes</span><textarea rows="2" data-e="owner" maxlength="1000">'+esc(l.owner)+'</textarea></label><p class="rp">Sample range <b>'+J.range(e)+'</b>'+(now.low!==e.low||now.high!==e.high?'<br>At current rates '+J.range(now)+' <button type="button" class="link" data-do="reprice">Use current rates</button>':'')+'</p><button type="button" class="btn line" data-do="print">Print scope brief</button></div>';
  }
  const cEsc = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'"+s; return '"'+s.replace(/"/g,'""')+'"'; };
  function csv() {
    const H = ['Reference','Created','Status','Name','Email','Phone','Address','Project','Size','Area sq ft','Colors','Paint grade','Sheen','Gallons','Crew days','Sample low','Sample high','Bid','Walkthrough','Window','Crew','Crew start','Customer notes'];
    const rows = shown().map(l => [l.id,new Date(l.created).toLocaleString('en-US'),l.status,l.contact.name,l.contact.email,l.contact.phone,l.contact.address,J.TYPES[l.scope.type].label,J.size(l.scope),l.est.area,J.paletteOf(l.scope).map(p=>p.label+': '+p.name+' '+p.hex).join('; '),J.TIERS[l.scope.tier],l.scope.sheen,l.est.gallons,l.est.days,l.est.low,l.est.high,l.bid,l.date,l.window,l.crew,l.start,l.notes]);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff'+[H,...rows].map(r=>r.map(cEsc).join(',')).join('\r\n')],{type:'text/csv'})); a.download = 'painting-requests-'+J.today()+'.csv'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),2000); JMP.toast(rows.length+(rows.length===1?' request':' requests')+' exported.');
  }
  function calendar() {
    const L = J.leads(), first = month+'-01', p = J.parse(first), s0 = J.plus(first,-p.getDay()), ev = {}; const put = (d,x) => (ev[d] ||= []).push(x);
    L.forEach(l => { if (l.date&&l.window) put(l.date,{k:'w',t:l.window,n:l.contact.name+(l.status==='New Inquiry'?', requested':''),id:l.id,o:J.WINDOWS.indexOf(l.window)}); if (l.start&&l.crew) J.crewSpan(l).forEach((d,i,a) => put(d,{k:l.crew==='Crew A'?'a':'b',t:l.crew,n:l.contact.name+(a.length>1?', day '+(i+1)+' of '+a.length:''),id:l.id,o:9})); }); Object.values(ev).forEach(a=>a.sort((x,y)=>x.o-y.o));
    const pill = e => '<button type="button" class="ev '+e.k+'" data-do="jump" data-id="'+e.id+'"><b>'+e.t+'</b> '+esc(e.n)+'</button>', weeks = Math.ceil((p.getDay()+new Date(p.getFullYear(),p.getMonth()+1,0).getDate())/7), days = Array.from({length:weeks*7},(_,i)=>J.plus(s0,i));
    const inM = Object.keys(ev).filter(d=>d.startsWith(month)).sort();
    $('#panel').innerHTML = '<div class="cn"><h2>'+p.toLocaleDateString('en-US',{month:'long',year:'numeric'})+'</h2><div><button type="button" class="btn line" data-mv="-1">Previous</button><button type="button" class="btn line" data-mv="0">Today</button><button type="button" class="btn line" data-mv="1">Next</button></div><p class="key"><span class="w">Walkthrough</span><span class="a">Crew A</span><span class="b">Crew B</span></p></div><div class="cal"><div class="dow">'+['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=>'<span>'+d+'</span>').join('')+'</div><div class="grid">'+days.map(d=>'<div class="day'+(d.startsWith(month)?'':' out')+(J.isWork(d)?'':' off')+(d===J.today()?' now':'')+'" data-day="'+d+'"><time datetime="'+d+'">'+J.parse(d).getDate()+'</time>'+(ev[d]||[]).map(pill).join('')+'</div>').join('')+'</div></div><div class="agenda">'+(inM.length?inM.map(d=>'<section><h3>'+fmt(d)+'</h3>'+ev[d].map(pill).join('')+'</section>').join(''):'<p class="empty">Nothing booked this month.</p>')+'</div>';
  }
  function rates() {
    const R = J.rates(), g = [...new Set(J.RATES.map(r=>r.group))];
    $('#panel').innerHTML = '<div class="ri"><p>Change a number and the customer planner updates right away. Requests already sent keep the range the customer saw. <strong>All figures are samples to replace with your own.</strong></p><button type="button" class="btn line" data-do="rdef">Restore sample rates</button></div><div class="rs">'+g.map(x=>'<section><h2>'+x+'</h2>'+J.RATES.filter(r=>r.group===x).map(r=>'<label><span>'+r.label+'<small>'+r.unit+'</small></span><span class="mi">'+(r.unit[0]==='%'?'':'<i>$</i>')+'<input type="number" min="0" max="'+(r.unit[0]==='%'?90:20000)+'" step="'+(r.def<10&&r.unit[0]!=='%'?'0.05':'1')+'" data-rate="'+r.key+'" value="'+rv(r,R)+'"></span></label>').join('')+'</section>').join('')+'</div>';
  }
  const freeSlot = (L,id) => { for (const d of J.workdays(J.plus(J.today(),1),40)) for (const w of J.WINDOWS) if (!J.taken(L,d,w,id)) return [d,w]; return ['','']; };
  const freeCrew = (L,l) => { for (const d of J.workdays(J.plus(J.today(),1),160)) for (const c of l.crew?[l.crew]:CREWS) if (!J.crewClash(L,c,d,l.est.days,l.id)) return [c,d]; return ['','']; };

  root.addEventListener('input', ev => {
    const t = ev.target; if (t.id==='q') { q = t.value; list(); detail(); }
    if (t.dataset.rate && t.value!=='' && t.checkValidity()|| (t.dataset.rate && t.value!=='' && !t.validity.rangeUnderflow && !t.validity.rangeOverflow && !t.validity.badInput)) { const r = J.rates(); r[t.dataset.rate] = +t.value; J.save('rates',r); JMP.customer.refresh(); }
  });
  root.addEventListener('change', ev => {
    const t = ev.target;
    if (t.id==='fs') { fs = t.value; list(); detail(); } if (t.id==='ft') { ft = t.value; list(); detail(); }
    if (t.dataset.rate) { t.value = rv(J.RATES.find(r=>r.key===t.dataset.rate),J.rates()); JMP.toast('Rate saved. The planner is using it now.'); }
    if (t.dataset.status) { const id = t.dataset.status, v = t.value; let m = 'Moved to '+v+'.'; upd(id,(l,L) => {
        if (v==='Walkthrough Booked' && !(l.date&&l.window)) { [l.date,l.window] = freeSlot(L,id); m = 'Walkthrough set for '+fmt(l.date)+', '+l.window+'.'; }
        if (v==='Scheduled' && (!l.start||!l.crew||J.crewClash(L,l.crew,l.start,l.est.days,id))) { [l.crew,l.start] = freeCrew(L,l); m = l.crew+' starts '+fmt(l.start)+'.'; }
        l.status = v; }); sel = id; render(); JMP.toast(m); }
    if (t.dataset.e) { const k = t.dataset.e, id = sel; let err = '', v = t.value; upd(id,(l,L) => {
        const n = {...l,[k]:v};
        if (k==='bid') { if (v!==''&&!(+v>=0)) { err = 'Enter the bid as a positive number.'; return false; } n.bid = v===''?'':+v; }
        if ((k==='date'||k==='window') && n.date && n.window && J.taken(L,n.date,n.window,id)) { err = 'Another walkthrough already has '+fmt(n.date)+', '+n.window+'.'; return false; }
        if (k==='start' && v && !J.isWork(v)) n.start = J.workdays(v,1)[0];
        if ((k==='start'||k==='crew') && n.start && n.crew) { const c = J.crewClash(L,n.crew,n.start,l.est.days,id); if (c) { err = n.crew+' is on '+c.contact.name+' that week. Pick another start or crew.'; return false; } }
        Object.assign(l,n); }); if (k!=='owner') { render(); } if (err) $('#e-d').textContent = err; else JMP.toast('Saved.'); }
  });
  root.addEventListener('click', ev => {
    const tb = ev.target.closest('[data-tab]'), mv = ev.target.closest('[data-mv]'), a = ev.target.closest('[data-do]');
    if (tb) { tab = tb.dataset.tab; open = false; document.body.classList.remove('lock'); render(); $('#t-'+tab).focus({preventScroll:true}); }
    else if (mv) { const n = +mv.dataset.mv; if (!n) month = J.today().slice(0,7); else { const d = J.parse(month+'-01'); d.setMonth(d.getMonth()+n); month = J.iso(d).slice(0,7); } calendar(); }
    else if (a) ({open(){ sel = a.closest('[data-id]').dataset.id; open = true; list(); detail(); if (innerWidth<1000) $('.close').focus(); else $('.lead.on .who').focus({preventScroll:true}); },
      close(){ open = false; detail(); $('.lead.on .who')?.focus(); }, csv, jump(){ sel = a.dataset.id; q = fs = ft = ''; tab = 'requests'; open = true; render(); },
      reprice(){ upd(sel,l => { l.est = J.estimate(l.scope,J.rates()); }); render(); JMP.toast('Range updated.'); }, print(){ JMP.printBrief(J.leads().find(l=>l.id===sel)); },
      rdef(){ J.drop('rates'); JMP.customer.refresh(); rates(); JMP.toast('Sample rates restored.'); },
      reset(){ if (!confirm('Replace all requests and rates with the original sample data?')) return; J.reset(); q = fs = ft = ''; sel = ''; open = false; JMP.customer.restart(); render(); JMP.toast('Demo data reset.'); }})[a.dataset.do]?.();
  });
  addEventListener('keydown', e => { if (e.key==='Escape'&&open) { open = false; detail(); } });
  addEventListener('storage', e => { if (e.key===null||e.key===J.K.leads||e.key===J.K.rates) { if (e.key!==J.K.rates || tab!=='rates' || root.hidden) if (!root.contains(document.activeElement) || !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) render(); else if (tab==='requests') list(); JMP.customer.refresh(); } });

  JMP.owner = {focusLead(id){ sel = id; q = fs = ft = ''; tab = 'requests'; open = false; }};
  let view = '';
  function route() { const h = location.hash; if (h && h!=='#owner' && h!=='#plan') return; const o = h==='#owner', v = o?'owner':'plan'; root.hidden = !o; document.getElementById('customer').hidden = o; document.body.dataset.view = v; document.querySelectorAll('[data-nav]').forEach(a => a.dataset.nav===v ? a.setAttribute('aria-current','page') : a.removeAttribute('aria-current')); document.title = (o?'Owner dashboard':'Plan your project')+' | Joseph Martin Painting'; if (!o) { open = false; document.body.classList.remove('lock'); } else render(); if (view && view!==v) scrollTo(0,0); view = v; }
  addEventListener('hashchange',route); if (location.hash && !['#owner','#plan'].includes(location.hash)) history.replaceState(null,'','#plan'); route();
})();
