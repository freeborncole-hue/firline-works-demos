/* Joseph Martin Painting demo: data, estimating and storage. No build step. */
window.JMP = (() => {
  // [id, name, hex, family]. Names are written for this demo; they are not a paint maker's colors.
  const COLORS = [
    ['heron','Heron White','#F6F4EC','Light'],['alabaster','Alabaster Fog','#EFE9DC','Light'],['mist','Lake Mist','#DFE2DC','Light'],['sand','Cannon Sand','#E0D3BC','Light'],['oat','Oat Field','#CFBF9F','Light'],['drift','Driftwood','#B3A48A','Light'],
    ['overcast','Overcast','#BDC3C2','Gray'],['river','River Stone','#A3A398','Gray'],['slate','Slate Roof','#5F6A74','Gray'],['basalt','Gorge Basalt','#43474A','Gray'],
    ['lichen','Lichen','#BCC2A4','Green'],['sage','Sage Bank','#929E84','Green'],['moss','Moss Step','#7A7F55','Green'],['fern','Fern Shade','#5F7463','Green'],['fir','Douglas Fir','#2F4639','Green'],
    ['morning','Morning Lake','#B2C5CC','Blue'],['oswego','Oswego Blue','#6C8898','Blue'],['willamette','Willamette','#3B5A6E','Blue'],['deep','Deep Water','#20344A','Blue'],
    ['larch','Golden Larch','#C79A48','Warm'],['clay','Clay Bank','#BE8768','Warm'],['madrone','Madrone Bark','#99492F','Warm'],['cedar','Red Cedar','#74382A','Warm'],['pinot','Pinot','#592935','Warm']
  ].map(([id,name,hex,family]) => ({id,name,hex,family}));
  const byHex = h => COLORS.find(c => c.hex.toLowerCase() === String(h).toLowerCase());
  const colorName = h => (byHex(h) || {name:'Your match ' + String(h).toUpperCase()}).name;

  const TYPES = {
    interior:  {label:'Interior Rooms',   short:'Interior',   roles:[['main','Walls'],['trim','Trim & doors'],['accent','Accent wall']]},
    exterior:  {label:'Exterior Home',    short:'Exterior',   roles:[['main','Siding'],['trim','Trim'],['accent','Front door']]},
    cabinets:  {label:'Kitchen Cabinets', short:'Cabinets',   roles:[['main','Upper cabinets'],['accent','Lowers & island']]},
    commercial:{label:'Commercial Space', short:'Commercial', roles:[['main','Walls'],['trim','Doors & frames'],['accent','Feature wall']]}
  };
  const SCHEMES = {
    interior:[['Tryon Creek','#DFE2DC','#F6F4EC','#5F7463'],['Lakeshore','#EFE9DC','#F6F4EC','#3B5A6E'],['Old Growth','#CFBF9F','#EFE9DC','#2F4639'],['Harvest','#E0D3BC','#F6F4EC','#BE8768']],
    exterior:[['First Addition','#5F6A74','#F6F4EC','#99492F'],['Boathouse','#20344A','#EFE9DC','#C79A48'],['Forest Edge','#5F7463','#EFE9DC','#74382A'],['Stone Cottage','#B3A48A','#F6F4EC','#3B5A6E']],
    cabinets:[['Two-tone Lake','#F6F4EC','#F6F4EC','#3B5A6E'],['Sage Kitchen','#929E84','#F6F4EC','#929E84'],['Fir & Fog','#EFE9DC','#F6F4EC','#2F4639'],['All White','#F6F4EC','#F6F4EC','#F6F4EC']],
    commercial:[['A Avenue','#EFE9DC','#43474A','#20344A'],['Gallery','#F6F4EC','#F6F4EC','#BE8768'],['Clinic Calm','#DFE2DC','#F6F4EC','#929E84'],['State Street','#BDC3C2','#43474A','#C79A48']]
  };
  const scheme = (t,i=0) => { const s = SCHEMES[t][i]; return {main:s[1],trim:s[2],accent:s[3]}; };
  const SHEENS = ['Matte','Eggshell','Satin','Semi-Gloss'];
  const TIERS = {standard:'Standard',premium:'Premium Architectural'};
  const ROOM_KINDS = ['Living room','Bedroom','Dining room','Kitchen','Home office','Bathroom','Hallway'];
  const ROOM_SIZE = {'Living room':[18,15,9],'Bedroom':[13,12,8],'Dining room':[14,12,9],'Kitchen':[15,13,9],'Home office':[12,10,8],'Bathroom':[10,8,8],'Hallway':[16,4,8]};
  const SURFACES = [['walls','Walls'],['ceiling','Ceiling'],['trim','Trim'],['doors','Doors'],['accentWall','Accent wall']];
  const SIDINGS = {lap:['Lap siding',1],shingle:['Cedar shingle',1.18],batten:['Board & batten',1.08],stucco:['Stucco',1.05]};
  const PREPS = {light:['Light','Wash, spot scrape, caulk'],moderate:['Moderate','Some peeling, sanding, spot prime'],heavy:['Extensive','Widespread peeling, full prime']};
  const ACCESS = {1:1,2:1.15,3:1.32};
  const LAYOUTS = {open:['Open floor',.09],mixed:['Some offices',.16],rooms:['Many rooms',.24]};
  const WINDOWS = ['8–10 am','11 am–1 pm','2–4 pm'];
  const STATUSES = ['New Inquiry','Walkthrough Booked','Bid Sent','Approved','Scheduled','Completed'];

  // Every figure below is a sample. Joseph Martin Painting does not publish prices.
  const RATES = [
    ['Interior','walls','Walls, two coats','per sq ft',1.55],['Interior','ceiling','Ceilings','per sq ft',1.15],['Interior','trimLf','Baseboard and casing','per linear ft',2.6],['Interior','door','Doors, both sides','each',135],['Interior','accent','Accent wall cut-in','each',95],['Interior','room','Protection and setup','per room',95],
    ['Exterior','siding','Siding, two coats','per sq ft',2.4],['Exterior','extTrim','Trim and fascia','per linear ft',3.25],['Exterior','frontDoor','Front door','each',240],['Exterior','garage','Garage door','each',285],['Exterior','prepLight','Light prep','per sq ft',.3],['Exterior','prepModerate','Moderate prep','per sq ft',.7],['Exterior','prepHeavy','Extensive prep','per sq ft',1.4],['Exterior','deck','Deck wash and stain','per sq ft',2.6],
    ['Cabinets','cabDoor','Cabinet door and frame','each',145],['Cabinets','cabDrawer','Drawer front','each',68],['Cabinets','cabPrep','Degrease, sand and prime','per front',22],['Cabinets','island','Island panels','each',260],['Cabinets','twoTone','Second color changeover','per job',240],
    ['Commercial','comWalls','Walls, two coats','per sq ft',1.35],['Commercial','comCeiling','Ceilings','per sq ft',1.25],['Commercial','comDoor','Doors and frames','each',150],['Commercial','comFeature','Feature wall','each',180],['Commercial','afterHours','After-hours labor uplift','%',12],
    ['Paint and range','galStandard','Standard paint','per gallon',48],['Paint and range','galPremium','Premium Architectural paint','per gallon',84],['Paint and range','crewDay','Labor value of one crew day','per day',1350],['Paint and range','minimum','Smallest job','per job',650],['Paint and range','lowPct','Range low end','% below',10],['Paint and range','highPct','Range high end','% above',18]
  ].map(([group,key,label,unit,def]) => ({group,key,label,unit,def}));
  const defaults = () => Object.fromEntries(RATES.map(r => [r.key,r.def]));

  const num = (v,lo,hi) => Math.min(hi,Math.max(lo,Number.isFinite(+v) ? +v : lo));
  let seq = 0;
  const newRoom = (kind,colors) => { const [l,w,h] = ROOM_SIZE[kind]; return {id:'r' + Date.now().toString(36) + (seq++),kind,l,w,h,doors:1,windows:kind==='Hallway'?0:2,walls:true,ceiling:false,trim:true,doorsOn:false,accentWall:kind==='Living room',colors:{...(colors || scheme('interior'))}}; };
  const newScope = type => {
    const s = {type,tier:'standard',sheen:type==='exterior'||type==='cabinets'?'Satin':'Eggshell',colors:scheme(type)};
    if (type==='interior') { s.rooms = [newRoom('Living room')]; delete s.colors; }
    if (type==='exterior') Object.assign(s,{sqft:2400,stories:2,siding:'lap',prep:'moderate',windows:16,garages:1,trimOn:true,doorOn:true,deck:0});
    if (type==='cabinets') Object.assign(s,{doors:24,drawers:10,island:true,style:'shaker'});
    if (type==='commercial') Object.assign(s,{sqft:2800,height:10,layout:'mixed',doors:6,wallsOn:true,ceilingOn:false,feature:true,after:false});
    return s;
  };

  const roomMath = r => {
    const per = 2*(r.l+r.w), gross = per*r.h, open = Math.min(gross,20*r.doors+15*r.windows), long = Math.max(r.l,r.w)*r.h;
    const net = gross-open, accent = r.accentWall ? Math.min(long,net) : 0;
    return {gross,net,accent,walls:r.walls?net-accent:0,ceiling:r.ceiling?r.l*r.w:0,trim:r.trim?Math.max(0,per-3*r.doors)+17*r.doors+14*r.windows:0,doors:r.doorsOn?r.doors:0,any:r.walls||r.ceiling||r.trim||(r.doorsOn&&r.doors>0)||r.accentWall};
  };

  function estimate(s,R) {
    const lines = [], cans = []; let area = 0;
    const add = (label,qty,unit,rate,mult=1) => { if (qty>0) lines.push({label,qty:Math.round(qty*10)/10,unit,rate,mult,amt:qty*rate*mult}); };
    const can = (label,hex,sf,cover=350,coats=2) => { if (sf>0) { const k = cans.find(c => c.label===label && c.hex===hex && c.cover===cover); k ? k.raw += sf*coats/cover : cans.push({label,hex,cover,raw:sf*coats/cover}); } };
    if (s.type==='interior') {
      const t = {walls:0,ceiling:0,trim:0,doors:0,accent:0,feature:0,rooms:0};
      s.rooms.forEach(r => { const m = roomMath(r); if (!m.any) return; t.rooms++; t.walls+=m.walls+m.accent; t.ceiling+=m.ceiling; t.trim+=m.trim; t.doors+=m.doors; if (m.accent) t.accent++;
        area += m.walls+m.accent+m.ceiling;
        can('Walls',r.colors.main,m.walls); can('Accent wall',r.colors.accent,m.accent); can('Ceiling white','#F6F4EC',m.ceiling); can('Trim and doors',r.colors.trim,m.trim*.5+m.doors*40); });
      add('Walls',t.walls,'sq ft',R.walls); add('Ceilings',t.ceiling,'sq ft',R.ceiling); add('Baseboard and casing',t.trim,'linear ft',R.trimLf); add('Doors',t.doors,'doors',R.door); add('Accent wall cut-in',t.accent,'walls',R.accent); add('Protection and setup',t.rooms,'rooms',R.room);
    } else if (s.type==='exterior') {
      const side = Math.sqrt(s.sqft/s.stories), per = side*4*1.15, wall = per*s.stories*10*.85; area = wall;
      const trim = s.trimOn ? per*2+s.windows*14 : 0, P = {light:R.prepLight,moderate:R.prepModerate,heavy:R.prepHeavy}[s.prep];
      add('Siding, '+SIDINGS[s.siding][0].toLowerCase(),wall,'sq ft',R.siding,SIDINGS[s.siding][1]*ACCESS[s.stories]); add(PREPS[s.prep][0]+' prep',wall,'sq ft',P); add('Trim and fascia',trim,'linear ft',R.extTrim,ACCESS[s.stories]);
      add('Front door',s.doorOn?1:0,'door',R.frontDoor); add('Garage doors',s.garages,'doors',R.garage); add('Deck wash and stain',s.deck,'sq ft',R.deck);
      can('Siding',s.colors.main,wall,s.siding==='shingle'?250:s.siding==='stucco'?280:350); can('Trim',s.colors.trim,trim*.7+s.garages*130); can('Front door',s.colors.accent,s.doorOn?42:0);
      can('Primer','#DCD8CC',wall*{light:0,moderate:.25,heavy:1}[s.prep],350,1); can('Deck stain','#8A6A45',s.deck,200,1);
    } else if (s.type==='cabinets') {
      const n = s.doors+s.drawers, two = n>0 && s.colors.main.toLowerCase()!==s.colors.accent.toLowerCase(), sf = s.doors*7+s.drawers*2.2; area = sf+(s.island&&n?60:0);
      add('Cabinet doors and frames',s.doors,'doors',R.cabDoor); add('Drawer fronts',s.drawers,'fronts',R.cabDrawer); add('Degrease, sand and prime',n,'fronts',R.cabPrep); add('Island panels',s.island&&n?1:0,'island',R.island); add('Second color changeover',two?1:0,'job',R.twoTone);
      if (n) { if (two) { can('Uppers',s.colors.main,sf*.5,300); can('Lowers and island',s.colors.accent,area-sf*.5,300); } else can('Cabinets',s.colors.main,area,300); can('Bonding primer','#DCD8CC',area,300,1); }
    } else {
      const lf = s.sqft*LAYOUTS[s.layout][1], wall = s.wallsOn ? lf*s.height*.92 : 0, up = 1+(s.after?R.afterHours/100:0), feat = s.feature ? 20*s.height : 0;
      area = wall+(s.ceilingOn?s.sqft:0)+(s.wallsOn?0:feat);
      add('Walls',wall,'sq ft',R.comWalls,up); add('Ceilings',s.ceilingOn?s.sqft:0,'sq ft',R.comCeiling,up); add('Doors and frames',s.doors,'doors',R.comDoor,up); add('Feature wall',s.feature?1:0,'wall',R.comFeature,up);
      can('Walls',s.colors.main,Math.max(0,wall-(s.wallsOn?feat:0))); can('Feature wall',s.colors.accent,feat); can('Ceiling white','#F6F4EC',s.ceilingOn?s.sqft:0); can('Doors and frames',s.colors.trim,s.doors*50);
    }
    cans.forEach(c => c.gal = Math.max(1,Math.ceil(c.raw-1e-9)));
    const gallons = cans.reduce((n,c) => n+c.gal,0), labor = lines.reduce((n,l) => n+l.amt,0), paint = gallons*(s.tier==='premium'?R.galPremium:R.galStandard);
    const sum = labor+paint, total = labor ? Math.max(R.minimum,sum) : 0, r50 = n => Math.round(n/50)*50;
    return {lines,cans,gallons,labor,paint,total,atMinimum:labor>0&&sum<R.minimum,area:Math.round(area),days:labor?Math.max(.5,Math.ceil(labor/Math.max(1,R.crewDay)*2)/2):0,low:r50(total*(1-R.lowPct/100)),high:r50(total*(1+R.highPct/100))};
  }

  // Dates are handled as local YYYY-MM-DD strings.
  const iso = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const parse = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y,m-1,d); };
  const plus = (s,n) => { const d = parse(s); d.setDate(d.getDate()+n); return iso(d); };
  const today = () => iso(new Date());
  const isWork = s => { const p = parse(s), g = p.getDay(), md = s.slice(5), thanks = md>='11-22' && md<='11-28' && g===4; return g>0 && g<6 && !thanks && !['12-25','01-01','07-04'].includes(md); };
  const workdays = (from,n) => { const out = []; let d = from; while (out.length<n) { if (isWork(d)) out.push(d); d = plus(d,1); } return out; };
  const fmt = (s,o={weekday:'short',month:'short',day:'numeric'}) => s ? parse(s).toLocaleDateString('en-US',o) : '';
  const money = n => '$'+Math.round(n).toLocaleString('en-US');
  const range = e => e.high ? money(e.low)+'–'+money(e.high) : '$0';
  const esc = s => String(s ?? '').replace(/[&<>"']/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  const K = {leads:'jmp.demo.leads.v1',rates:'jmp.demo.rates.v1',draft:'jmp.demo.draft.v1'};
  const mem = {}; // keeps the demo usable if the browser refuses storage
  const load = k => { try { const v = localStorage.getItem(K[k]); if (v) return JSON.parse(v); } catch {} return mem[k] ?? null; };
  const save = (k,v) => { mem[k] = v; try { localStorage.setItem(K[k],JSON.stringify(v)); return true; } catch { return false; } };
  const drop = k => { delete mem[k]; try { localStorage.removeItem(K[k]); } catch {} };
  const rates = () => ({...defaults(),...(load('rates')||{})});

  function seed() {
    const R = defaults(), t = today(), W = n => workdays(plus(t,1),14)[n], past = workdays(plus(t,-5),1)[0], room = (k,o) => ({...newRoom(k),...o});
    const mk = (id,ago,status,contact,scope,x) => { const e = estimate(scope,R); return {id,created:Date.now()-ago*864e5,status,contact,scope,est:e,photos:[],notes:'',owner:'',bid:'',crew:'',start:'',sample:true,...x}; };
    const c = i => ({...scheme('interior',i)});
    return [
      mk('JMP-4K7Q2',.2,'New Inquiry',{name:'Dana Whitlock',email:'dana@example.com',phone:'(503) 555-0142',address:'Sample St, Lake Oswego'},{type:'interior',tier:'premium',sheen:'Eggshell',rooms:[room('Living room',{l:20,w:16,h:10,ceiling:true,windows:3,colors:c(0)}),room('Dining room',{doors:2,colors:c(0),accentWall:true}),room('Hallway',{l:18,doorsOn:true,doors:4,colors:c(1)})]},{date:W(2),window:WINDOWS[0],notes:'Two dogs at home. We would like to talk through the green with someone before we commit.'}),
      mk('JMP-8M3XD',2,'Walkthrough Booked',{name:'Marcus Oyelaran',email:'marcus@example.com',phone:'(503) 555-0178',address:'Sample Ave, West Linn'},{...newScope('exterior'),sqft:3100,siding:'shingle',prep:'heavy',windows:22,garages:2,tier:'premium',deck:280,colors:scheme('exterior',2)},{date:W(1),window:WINDOWS[1],notes:'South side is peeling badly. Rhododendrons close to the wall.'}),
      mk('JMP-2T9HV',6,'Bid Sent',{name:'Priya Raman',email:'priya@example.com',phone:'(971) 555-0116',address:'Sample Ct, Lake Oswego'},{...newScope('cabinets'),doors:28,drawers:12,colors:scheme('cabinets',0),tier:'premium'},{date:past,window:WINDOWS[2],bid:7450,owner:'Prefers the week the kids are away.'}),
      mk('JMP-6R5WB',13,'Scheduled',{name:'Lakeview Dental (sample)',email:'office@example.com',phone:'(503) 555-0191',address:'Sample Blvd, Tigard'},{...newScope('commercial'),after:true,colors:scheme('commercial',2)},{date:'',window:'',bid:9600,crew:'Crew A',start:W(3),notes:'Must be finished before patients arrive each morning.'})
    ];
  }
  const leads = () => { let l = load('leads'); if (!l) { l = seed(); save('leads',l); } return l; };
  const reset = () => { drop('leads'); drop('rates'); drop('draft'); return leads(); };
  const taken = (list,date,win,skip) => list.some(l => l.id!==skip && l.date===date && l.window===win && l.status!=='Completed');
  const crewSpan = l => l.start ? workdays(l.start,Math.max(1,Math.ceil(l.est.days))) : [];
  const crewClash = (list,crew,start,days,skip) => { const want = workdays(start,Math.max(1,Math.ceil(days))); return list.find(l => l.id!==skip && l.crew===crew && ['Scheduled','Approved'].includes(l.status) && crewSpan(l).some(d => want.includes(d))); };
  const newId = list => { const A = 'ABCDEFGHJKMNPQRTUVWXYZ2346789'; let id; do { id = 'JMP-'+Array.from(crypto.getRandomValues(new Uint8Array(5)),b => A[b%A.length]).join(''); } while (list.some(l => l.id===id)); return id; };

  function scopeRows(s) {
    if (s.type==='interior') return s.rooms.map(r => { const m = roomMath(r); return [r.kind,r.l+' × '+r.w+' ft, '+r.h+' ft ceiling',[r.walls&&'walls',r.ceiling&&'ceiling',r.trim&&'trim',r.doorsOn&&r.doors+(r.doors===1?' door':' doors'),r.accentWall&&'accent wall'].filter(Boolean).join(', ')||'nothing selected',Math.round(m.walls+m.accent+m.ceiling)]; });
    if (s.type==='exterior') return [['Home',s.sqft.toLocaleString()+' sq ft, '+s.stories+(s.stories===1?' story':' stories'),SIDINGS[s.siding][0]],['Prep',PREPS[s.prep][0],PREPS[s.prep][1]],['Also',s.windows+' windows, '+s.garages+' garage '+(s.garages===1?'door':'doors'),[s.trimOn&&'trim',s.doorOn&&'front door',s.deck>0&&s.deck+' sq ft deck'].filter(Boolean).join(', ')||'siding only']];
    if (s.type==='cabinets') return [['Cabinets',s.doors+' doors, '+s.drawers+' drawers',(s.style==='shaker'?'Shaker':'Flat slab')+' fronts'+(s.island?', plus island':'')]];
    return [['Space',s.sqft.toLocaleString()+' sq ft, '+s.height+' ft ceiling',LAYOUTS[s.layout][0]],['Surfaces',[s.wallsOn&&'walls',s.ceilingOn&&'ceilings',s.feature&&'feature wall'].filter(Boolean).join(', ')||'doors only',s.doors+' doors'+(s.after?', after-hours work':'')]];
  }
  const size = s => s.type==='interior' ? s.rooms.length+(s.rooms.length===1?' room':' rooms') : s.type==='cabinets' ? s.doors+s.drawers+' fronts' : s.sqft.toLocaleString()+' sq ft';
  const colorsOf = s => s.type==='interior' ? (s.rooms[0]||{colors:scheme('interior')}).colors : s.colors;
  const paletteOf = (s,room) => { const c = room ? room.colors : colorsOf(s); return TYPES[s.type].roles.filter(([k]) => !(k==='accent' && s.type==='interior' && !(room?room.accentWall:s.rooms.some(r=>r.accentWall)))).map(([k,label]) => { const src = k==='accent'&&s.type==='interior'&&!room ? s.rooms.find(r=>r.accentWall).colors : c; return {label,hex:src[k],name:colorName(src[k])}; }); };

  return {COLORS,TYPES,SCHEMES,scheme,SHEENS,TIERS,ROOM_KINDS,SURFACES,SIDINGS,PREPS,LAYOUTS,WINDOWS,STATUSES,RATES,K,defaults,num,newRoom,newScope,roomMath,estimate,iso,parse,plus,today,isWork,workdays,fmt,money,range,esc,load,save,drop,rates,leads,reset,taken,crewSpan,crewClash,newId,scopeRows,size,colorsOf,paletteOf,colorName};
})();
