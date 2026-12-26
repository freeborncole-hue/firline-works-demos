/* Customer planner: scope, colors, estimate, walkthrough request. */
(() => {
  const J = JMP, {esc,money,fmt} = J, root = document.getElementById('customer');
  const $ = (q,r=root) => r.querySelector(q);
  let R = J.rates(), role = 'main', light = 'day', slot = {date:'',window:''}, photos = [], done = null;
  const saved = J.load('draft');
  const st = saved && saved.scopes ? saved : {type:'interior',active:0,scopes:Object.fromEntries(Object.keys(J.TYPES).map(t => [t,J.newScope(t)]))};
  const S = () => st.scopes[st.type], room = () => st.type==='interior' ? S().rooms[Math.min(st.active,S().rooms.length-1)] : null;
  const cols = () => room() ? room().colors : S().colors;
  const persist = () => J.save('draft',st);

  root.innerHTML = '<section class="intro"><h1>Paint it here first.</h1><p>Try colors on your project and see a sample range. Joseph Martin Painting confirms the final bid at an on-site walkthrough.</p></section>'+
    '<div class="types" role="radiogroup" aria-label="Project type">'+Object.entries(J.TYPES).map(([k,t]) => '<label><input type="radio" name="ptype" value="'+k+'"><span>'+t.label+'</span></label>').join('')+'</div>'+
    '<div class="studio"><div class="left"><div class="viewer"><div class="stage" id="stage"><div id="art"></div><div class="lightwash"></div><p class="cap" id="cap"></p><div class="lights" role="radiogroup" aria-label="Lighting">'+[['day','Daylight'],['gray','Overcast'],['eve','Evening']].map(([k,l]) => '<label><input type="radio" name="light" value="'+k+'"'+(k==='day'?' checked':'')+'><span>'+l+'</span></label>').join('')+'</div></div></div>'+
    '<section class="palette" id="palette" aria-label="Colors"></section></div><section class="scope" id="scope" aria-label="Project scope"></section></div>'+
    '<section class="estimate" id="estimate" aria-label="Sample estimate"></section>'+
    '<section class="visit" id="visit"><div id="visitbox"></div></section>'+
    '<div class="bar" id="bar"></div>';

  function stage() {
    const s = S(), r = room(), k = J.scene.key(s,r), el = $('#art'); if (el.dataset.key!==k) { el.dataset.key = k; el.innerHTML = J.scene.svg(s,r,'live'); }
    J.scene.setVars($('#live'),s,r); $('#stage').dataset.light = light;
    $('#cap').textContent = r ? r.kind+(S().rooms.length>1?' ('+(S().rooms.indexOf(r)+1)+' of '+S().rooms.length+')':'') : J.TYPES[s.type].label;
  }
  function palette() {
    const s = S(), roles = J.TYPES[s.type].roles; if (!roles.some(([k]) => k===role)) role = 'main'; const c = cols(), cur = c[role].toLowerCase();
    const off = s.type==='interior' ? {main:!room().walls,trim:!room().trim&&!room().doorsOn,accent:!room().accentWall}[role] : s.type==='exterior' ? {trim:!s.trimOn&&!s.garages,accent:!s.doorOn}[role] : s.type==='commercial' ? {main:!s.wallsOn,trim:!s.doors,accent:!s.feature}[role] : false;
    $('#palette').innerHTML = '<div class="roles" role="radiogroup" aria-label="Surface to color">'+roles.map(([k,l]) => '<label><input type="radio" name="role" value="'+k+'"'+(k===role?' checked':'')+'><span><i style="background:'+c[k]+'"></i><b>'+l+'</b><em>'+esc(J.colorName(c[k]))+'</em></span></label>').join('')+'</div>'+
      '<div class="chips" role="group" aria-label="Color choices">'+J.COLORS.map(x => '<button type="button" class="chip'+(x.hex.toLowerCase()===cur?' on':'')+'" data-hex="'+x.hex+'" style="background:'+x.hex+'" title="'+x.name+'" aria-label="'+x.name+'" aria-pressed="'+(x.hex.toLowerCase()===cur)+'"></button>').join('')+'</div>'+
      (off ? '<p class="hint">This surface is not in your scope yet, so it stays neutral in the drawing.</p>' : '')+
      '<div class="palrow"><div class="schemes"><span>Pairings</span>'+J.SCHEMES[s.type].map((p,i) => '<button type="button" data-scheme="'+i+'"><i>'+roles.map(([k]) => '<u style="background:'+p[{main:1,trim:2,accent:3}[k]]+'"></u>').join('')+'</i>'+p[0]+'</button>').join('')+'</div><label class="match">Match my own <input type="color" id="own" value="'+cur+'" aria-label="Match my own color"></label>'+(room()&&s.rooms.length>1?'<button type="button" class="link" data-act="allrooms">Use these colors in every room</button>':'')+'</div>';
  }
  const n = (k,l,v,lo,hi,u='') => '<label class="f"><span>'+l+'</span><span class="in"><input type="number" inputmode="decimal" data-n="'+k+'" min="'+lo+'" max="'+hi+'" value="'+v+'">'+(u?'<small>'+u+'</small>':'')+'</span></label>';
  const chk = (k,l,v) => '<label class="ck"><input type="checkbox" data-c="'+k+'"'+(v?' checked':'')+'><span>'+l+'</span></label>';
  const seg = (k,opts,v,lab) => '<fieldset class="seg"><legend>'+lab+'</legend><div>'+opts.map(([x,l,sub]) => '<label><input type="radio" name="'+k+'" data-s="'+k+'" value="'+x+'"'+(String(x)===String(v)?' checked':'')+'><span>'+l+(sub?'<small>'+sub+'</small>':'')+'</span></label>').join('')+'</div></fieldset>';
  function scope() {
    const s = S(); let h = '';
    if (s.type==='interior') {
      h = '<h2>Rooms</h2><div class="rooms">'+s.rooms.map((r,i) => { const m = J.roomMath(r), on = r===room();
        return '<div class="room'+(on?' on':'')+'" data-i="'+i+'"><div class="rh"><button type="button" class="pick" data-act="pick" aria-expanded="'+on+'"><b>'+r.kind+'</b><span data-sum>'+roomSum(r,m)+'</span></button>'+(s.rooms.length>1?'<button type="button" class="x" data-act="rm" aria-label="Remove '+r.kind+'">Remove</button>':'')+'</div>'+
        (on?'<div class="rb"><label class="f wide"><span>Room type</span><select data-kind>'+J.ROOM_KINDS.map(k => '<option'+(k===r.kind?' selected':'')+'>'+k+'</option>').join('')+'</select></label><div class="g3">'+n('l','Length',r.l,3,80,'ft')+n('w','Width',r.w,3,80,'ft')+n('h','Ceiling',r.h,7,20,'ft')+'</div><div class="g3">'+n('doors','Doors',r.doors,0,12)+n('windows','Windows',r.windows,0,20)+'</div><div class="cks">'+J.SURFACES.map(([k,l]) => chk(k==='doors'?'doorsOn':k,l,k==='doors'?r.doorsOn:r[k])).join('')+'</div></div>':'')+'</div>'; }).join('')+'</div>'+
        '<div class="add"><select id="addkind" aria-label="Room to add">'+J.ROOM_KINDS.map(k => '<option'+(k==='Bedroom'?' selected':'')+'>'+k+'</option>').join('')+'</select><button type="button" class="btn line" data-act="add">Add room</button></div>';
    } else if (s.type==='exterior') h = '<h2>Your home</h2><div class="g3">'+n('sqft','Home size',s.sqft,400,15000,'sq ft')+n('windows','Windows',s.windows,0,80)+n('garages','Garage doors',s.garages,0,3)+'</div>'+seg('stories',[[1,'1 story'],[2,'2 stories'],[3,'3 stories']],s.stories,'Height')+seg('siding',Object.entries(J.SIDINGS).map(([k,v]) => [k,v[0]]),s.siding,'Siding')+seg('prep',Object.entries(J.PREPS).map(([k,v]) => [k,v[0],v[1]]),s.prep,'Surface prep')+'<div class="cks">'+chk('trimOn','Trim and fascia',s.trimOn)+chk('doorOn','Front door',s.doorOn)+'</div><div class="g3">'+n('deck','Deck to stain',s.deck,0,3000,'sq ft')+'</div>';
    else if (s.type==='cabinets') h = '<h2>Your cabinets</h2><div class="g3">'+n('doors','Doors',s.doors,0,120)+n('drawers','Drawer fronts',s.drawers,0,80)+'</div>'+seg('style',[['shaker','Shaker'],['slab','Flat slab']],s.style,'Front style')+'<div class="cks">'+chk('island','Island panels',s.island)+'</div><p class="hint">Count every door and drawer front, including pantry and island. Two different colors add a changeover line.</p>';
    else h = '<h2>Your space</h2><div class="g3">'+n('sqft','Floor area',s.sqft,200,60000,'sq ft')+n('height','Ceiling',s.height,7,30,'ft')+n('doors','Doors',s.doors,0,100)+'</div>'+seg('layout',Object.entries(J.LAYOUTS).map(([k,v]) => [k,v[0]]),s.layout,'Layout')+'<div class="cks">'+chk('wallsOn','Walls',s.wallsOn)+chk('ceilingOn','Ceilings',s.ceilingOn)+chk('feature','Feature wall',s.feature)+chk('after','Work after hours',s.after)+'</div>';
    h += '<h2>Paint and sheen</h2>'+seg('tier',[['standard','Standard',money(R.galStandard)+' per gallon'],['premium','Premium Architectural',money(R.galPremium)+' per gallon']],s.tier,'Paint grade')+seg('sheen',J.SHEENS.map(x => [x,x]),s.sheen,'Sheen')+'<p class="hint" id="sheenhint"></p>';
    $('#scope').innerHTML = h; sheenHint();
  }
  const roomSum = (r,m) => r.l+' × '+r.w+' ft, '+Math.round(m.walls+m.accent+m.ceiling)+' sq ft to paint';
  const sheenHint = () => $('#sheenhint').textContent = {Matte:'Hides wall flaws best. Suits ceilings and quiet rooms.',Eggshell:'A soft glow that wipes clean. The usual choice for living spaces.',Satin:'Easier to wash. Good for kitchens, baths and siding.','Semi-Gloss':'Hard-wearing and reflective. Best on trim, doors and cabinets.'}[S().sheen]+' Sheen does not change the sample range.';

  function estimate() {
    const s = S(), e = J.estimate(s,R);
    $('#estimate').innerHTML = '<div class="sum"><h2>Sample estimate</h2><p class="range" id="range">'+J.range(e)+'</p><p class="note">'+(e.labor?'Built from demo rates, not Joseph Martin Painting prices. The final bid follows an on-site walkthrough by Joseph Martin Painting.':'Choose at least one surface to see a range.')+(e.atMinimum?' The sample smallest-job charge applies.':'')+'</p><dl><div><dt>Area to paint</dt><dd id="area">'+e.area.toLocaleString()+' sq ft</dd></div><div><dt>Paint</dt><dd id="gallons">'+e.gallons+(e.gallons===1?' gallon':' gallons')+'</dd></div><div><dt>Crew time</dt><dd id="days">'+e.days+(e.days===1?' day':' days')+'</dd></div></dl><button type="button" class="btn light" data-act="print"'+(e.labor?'':' disabled')+'>Print scope brief</button></div>'+
      '<div class="work"><table><caption>How it adds up</caption><tbody>'+e.lines.map(l => '<tr><th scope="row">'+esc(l.label)+'</th><td>'+l.qty.toLocaleString()+' '+(l.qty===1?l.unit.replace(/s$/,''):l.unit)+'</td><td>'+money(l.amt)+'</td></tr>').join('')+(e.gallons?'<tr><th scope="row">'+J.TIERS[s.tier]+' paint</th><td>'+e.gallons+' gal</td><td>'+money(e.paint)+'</td></tr>':'')+'</tbody></table>'+
      (e.cans.length?'<h3>Paint list</h3><ul class="cans">'+e.cans.map(c => '<li><i style="background:'+c.hex+'"></i><span>'+esc(c.label)+'<small>'+esc(/primer|stain|white/i.test(c.label)?'Selected on site':J.colorName(c.hex))+'</small></span><b>'+c.gal+' gal</b></li>').join('')+'</ul>':'')+'</div>';
    $('#bar').innerHTML = '<div><small>Sample range</small><strong id="barrange">'+J.range(e)+'</strong></div><p>'+e.gallons+' gal<span> of paint</span></p><p>'+e.days+' crew '+(e.days===1?'day':'days')+'</p><a class="btn brass" href="#visit" data-act="tovisit">Request a walkthrough</a>';
    return e;
  }

  function slots() {
    const list = J.leads(), days = J.workdays(J.plus(J.today(),1),12); if (slot.date && slot.window && J.taken(list,slot.date,slot.window)) slot.window = '';
    if (slot.date && !days.includes(slot.date)) slot = {date:'',window:''};
    const box = $('#slots'); if (!box) return;
    box.innerHTML = '<fieldset class="days"><legend>Preferred day</legend><div>'+days.map(d => { const full = J.WINDOWS.every(w => J.taken(list,d,w)), p = J.parse(d); return '<label><input type="radio" name="vdate" value="'+d+'"'+(d===slot.date?' checked':'')+(full?' disabled':'')+'><span><small>'+p.toLocaleDateString('en-US',{weekday:'short'})+'</small><b>'+p.getDate()+'</b><small>'+p.toLocaleDateString('en-US',{month:'short'})+'</small></span></label>'; }).join('')+'</div></fieldset><fieldset class="wins"><legend>Arrival window</legend><div>'+J.WINDOWS.map(w => { const t = slot.date && J.taken(list,slot.date,w); return '<label><input type="radio" name="vwin" value="'+w+'"'+(w===slot.window?' checked':'')+(t?' disabled':'')+'><span>'+w+(t?'<small>Taken</small>':'')+'</span></label>'; }).join('')+'</div></fieldset><p class="err" id="e-slot"></p>';
  }
  function visit() {
    const box = $('#visitbox');
    if (done) { box.innerHTML = '<div class="done" id="done" tabindex="-1"><h2>Your request is in, '+esc(done.contact.name.split(' ')[0])+'.</h2><p class="ref">Reference <strong id="refid">'+done.id+'</strong></p><p>'+esc(J.TYPES[done.scope.type].label)+', '+J.size(done.scope)+', sample range '+J.range(done.est)+'.<br>Requested walkthrough: '+fmt(done.date,{weekday:'long',month:'long',day:'numeric'})+', '+esc(done.window)+'.</p><p class="hint">In this demo nothing is emailed. The request is now at the top of the owner dashboard.</p><div class="acts"><a class="btn navy" href="#owner">See it in the owner dashboard</a><button type="button" class="btn line" data-act="printdone">Print scope brief</button><button type="button" class="link" data-act="again">Start another request</button></div></div>'; return; }
    const f = (id,l,t,ac,x='') => '<label class="f"><span>'+l+'</span><input id="'+id+'" type="'+t+'" autocomplete="'+ac+'" maxlength="120" aria-describedby="e-'+id+'" '+x+'><small class="err" id="e-'+id+'"></small></label>';
    box.innerHTML = '<div class="vh"><h2>Request a walkthrough</h2><p>Your rooms, colors and sample range go with the request, so the visit starts with the details already in hand.</p></div><form id="form" novalidate><div id="slots"></div><div class="g2">'+f('name','Name','text','name')+f('phone','Phone','tel','tel')+f('email','Email','email','email')+f('address','Project address','text','street-address')+'</div><label class="f"><span>Anything we should know? (optional)</span><textarea id="notes" rows="3" maxlength="1200"></textarea></label><div class="photos"><label class="btn line">Add photos<input type="file" id="photos" accept="image/*" multiple></label><span class="hint">Up to 3. They help with peeling siding, stains and trim detail.</span><div id="thumbs"></div></div><p class="err" id="e-form" role="alert"></p><button class="btn navy big" type="submit">Send request</button></form>';
    slots(); thumbs();
  }
  const thumbs = () => $('#thumbs').innerHTML = photos.map((p,i) => '<span><img src="'+p+'" alt="Project photo '+(i+1)+'"><button type="button" data-act="unphoto" data-i="'+i+'" aria-label="Remove photo '+(i+1)+'">Remove</button></span>').join('');

  function all() { $('input[name=ptype][value='+st.type+']').checked = true; stage(); palette(); scope(); estimate(); }
  const recalc = () => { persist(); estimate(); };

  root.addEventListener('input', ev => {
    const t = ev.target; if (t.dataset.n) { const o = room()||S(); if (t.value==='') return; let v = J.num(t.value,+t.min,+t.max); if (!['l','w','h','height'].includes(t.dataset.n)) v = Math.round(v); o[t.dataset.n] = v; stage(); recalc(); if (room()) { const r = room(); $('.room.on [data-sum]').textContent = roomSum(r,J.roomMath(r)); } }
    if (t.id==='own') { cols()[role] = t.value; stage(); recalc(); const on = $('.roles input:checked + span'); on.querySelector('i').style.background = t.value; on.querySelector('em').textContent = J.colorName(t.value); }
  });
  root.addEventListener('change', async ev => {
    const t = ev.target, s = S();
    if (t.name==='ptype') { st.type = t.value; role = 'main'; persist(); all(); }
    else if (t.name==='light') { light = t.value; stage(); }
    else if (t.name==='role') { role = t.value; palette(); $('input[name=role]:checked').focus({preventScroll:true}); }
    else if (t.dataset.n) { t.value = (room()||s)[t.dataset.n]; if (['garages','doors'].includes(t.dataset.n)) palette(); }
    else if (t.dataset.c) { (room()||s)[t.dataset.c] = t.checked; stage(); palette(); recalc(); if (room()) $('.room.on [data-sum]').textContent = roomSum(room(),J.roomMath(room())); }
    else if (t.dataset.s) { s[t.dataset.s] = t.dataset.s==='stories' ? +t.value : t.value; stage(); recalc(); sheenHint(); }
    else if (t.dataset.kind!==undefined) { room().kind = t.value; stage(); scope(); recalc(); }
    else if (t.id==='own') palette();
    else if (t.name==='vdate') { slot.date = t.value; slots(); $('input[name=vdate]:checked').focus({preventScroll:true}); }
    else if (t.name==='vwin') { slot.window = t.value; $('#e-slot').textContent = ''; }
    else if (t.id==='photos') { let bad = 0; for (const f of [...t.files].slice(0,3-photos.length)) { try { photos.push(await shrink(f)); } catch { bad++; } } $('#e-form').textContent = bad ? 'One of those files could not be read as a photo.' : ''; t.value = ''; thumbs(); }
  });
  const shrink = f => new Promise((ok,no) => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { const k = Math.min(1,640/Math.max(i.width,i.height)), c = document.createElement('canvas'); c.width = i.width*k; c.height = i.height*k; c.getContext('2d').drawImage(i,0,0,c.width,c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg',.72)); }; i.onerror = () => { URL.revokeObjectURL(u); no(); }; i.src = u; });

  root.addEventListener('click', ev => {
    const chip = ev.target.closest('[data-hex]'), sch = ev.target.closest('[data-scheme]'), a = ev.target.closest('[data-act]'), s = S();
    if (chip) { const h = chip.dataset.hex; cols()[role] = h; stage(); palette(); recalc(); $('.chip[data-hex="'+h+'"]').focus({preventScroll:true}); }
    else if (sch) { Object.assign(cols(),J.scheme(s.type,+sch.dataset.scheme)); const i = sch.dataset.scheme; stage(); palette(); recalc(); $('[data-scheme="'+i+'"]').focus({preventScroll:true}); }
    else if (a) { const i = +(a.closest('[data-i]')?.dataset.i ?? 0);
      ({pick(){ st.active = i; stage(); palette(); scope(); persist(); $('.room.on .pick').focus({preventScroll:true}); },
        rm(){ s.rooms.splice(i,1); if (st.active>i || st.active>=s.rooms.length) st.active--; st.active = Math.max(0,st.active); all(); persist(); },
        add(){ s.rooms.push(J.newRoom($('#addkind').value,room().colors)); st.active = s.rooms.length-1; all(); persist(); $('.room.on .pick').focus({preventScroll:true}); },
        allrooms(){ s.rooms.forEach(r => r.colors = {...room().colors}); recalc(); JMP.toast('Colors applied to '+s.rooms.length+' rooms.'); },
        print(){ JMP.printBrief({scope:s,est:J.estimate(s,R),contact:null}); }, printdone(){ JMP.printBrief(done); },
        tovisit(){ ev.preventDefault(); if (done) { done = null; visit(); } $('#visit').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'}); },
        again(){ done = null; visit(); scrollTo({top:0}); }, unphoto(){ photos.splice(i,1); thumbs(); }})[a.dataset.act]?.(); }
  });

  root.addEventListener('submit', ev => {
    ev.preventDefault(); const v = id => $('#'+id).value.trim(), er = {}, digits = v('phone').replace(/\D/g,'');
    if (v('name').length<2) er.name = 'Enter your name.'; if (digits.length<10) er.phone = 'Enter a 10-digit phone number.'; if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email'))) er.email = 'Enter an email like name@example.com.'; if (v('address').length<5) er.address = 'Enter the project address.';
    const list = J.leads(); if (slot.date && slot.window && J.taken(list,slot.date,slot.window)) { slots(); er.slot = 'That window was just taken. Choose another.'; } else if (!slot.date||!slot.window) er.slot = 'Choose a day and an arrival window.';
    const e = J.estimate(S(),R); er.form = e.labor ? '' : 'Choose at least one surface to paint before sending.';
    ['name','phone','email','address','slot','form'].forEach(k => { $('#e-'+k).textContent = er[k]||''; $('#'+k)?.setAttribute('aria-invalid',!!er[k]); });
    const bad = ['slot','name','phone','email','address','form'].find(k => er[k]); if (bad) { (bad==='slot' ? $('input[name='+(slot.date?'vwin':'vdate')+']:not(:disabled)') : $('#'+bad))?.focus(); return; }
    const lead = {id:J.newId(list),created:Date.now(),status:'New Inquiry',contact:{name:v('name'),phone:v('phone'),email:v('email'),address:v('address')},scope:structuredClone(S()),est:e,date:slot.date,window:slot.window,notes:v('notes'),photos:[...photos],owner:'',bid:'',crew:'',start:''};
    if (!J.save('leads',[lead,...list])) { lead.photos = []; if (!J.save('leads',[lead,...list])) { $('#e-form').textContent = 'This browser is out of storage. Reset the demo data and try again.'; return; } if (photos.length) JMP.toast('Request saved, but the photos were too large to keep.'); }
    done = lead; photos = []; slot = {date:'',window:''}; visit(); $('#done').focus({preventScroll:true}); $('#visit').scrollIntoView({block:'start'}); JMP.owner?.focusLead(lead.id);
  });

  JMP.toast = m => { const t = document.getElementById('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(JMP.tt); JMP.tt = setTimeout(() => t.classList.remove('on'),3600); };
  JMP.printBrief = l => {
    const s = l.scope, e = l.est, lead = !!l.contact, rm = s.type==='interior' ? s.rooms[s===S()?st.active:0]||s.rooms[0] : null;
    const pal = s.type==='interior' ? s.rooms.map(r => '<tr><th>'+r.kind+'</th><td>'+J.paletteOf(s,r).map(p => '<span><i style="background:'+p.hex+'"></i>'+p.label+': '+esc(p.name)+'</span>').join(' ')+'</td></tr>').slice(0,8).join('') : '<tr><td>'+J.paletteOf(s).map(p => '<span><i style="background:'+p.hex+'"></i>'+p.label+': '+esc(p.name)+'</span>').join(' ')+'</td></tr>';
    const rows = J.scopeRows(s), more = rows.length>8 ? '<tr><td colspan="3">and '+(rows.length-8)+' more rooms in the online request</td></tr>' : '';
    document.getElementById('brief').innerHTML = '<header><img src="assets/logo.png" alt="Joseph Martin Painting"><div><h1>Painting Scope Brief</h1><p>'+(lead?'Reference '+l.id+'<br>':'')+fmt(J.today(),{month:'long',day:'numeric',year:'numeric'})+'</p></div></header>'+(lead?'<p class="who"><b>'+esc(l.contact.name)+'</b>, '+esc(l.contact.address)+'<br>'+esc(l.contact.phone)+', '+esc(l.contact.email)+(l.date?'<br>Walkthrough: '+fmt(l.date)+', '+esc(l.window):'')+'</p>':'')+'<div class="pic'+(rows.length>4?' sm':'')+'">'+J.scene.svg(s,rm)+'</div><div class="cols"><div><h2>'+J.TYPES[s.type].label+'</h2><table>'+rows.slice(0,8).map(r => '<tr><th>'+esc(r[0])+'</th><td>'+esc(r[1])+'</td><td>'+esc(r[2])+'</td></tr>').join('')+more+'</table><h2>Colors</h2><table class="pal">'+pal+'</table><p>'+J.TIERS[s.tier]+' paint, '+s.sheen.toLowerCase()+' sheen</p></div><aside><h2>Sample range</h2><p class="big">'+J.range(e)+'</p><p>'+e.area.toLocaleString()+' sq ft to paint<br>'+e.gallons+' gallons of paint<br>'+e.days+' crew '+(e.days===1?'day':'days')+'</p></aside></div>'+(lead&&l.notes?'<p class="who">'+esc(l.notes.slice(0,320))+'</p>':'')+'<footer>Sample estimate from a software demonstration. These are not Joseph Martin Painting prices. The final bid follows an on-site walkthrough by Joseph Martin Painting. (503) 267-7482, jmp@josephmartinpainting.com, CCB #97179.</footer>';
    const im = document.querySelector('#brief img'); (im.decode ? im.decode() : Promise.resolve()).catch(()=>{}).then(() => print());
  };
  JMP.customer = {refresh(){ R = J.rates(); scope(); estimate(); slots(); }, restart(){ const f = Object.fromEntries(Object.keys(J.TYPES).map(t => [t,J.newScope(t)])); st.type='interior'; st.active=0; st.scopes=f; role='main'; done=null; photos=[]; slot={date:'',window:''}; R=J.rates(); all(); visit(); }};
  all(); visit();
})();
