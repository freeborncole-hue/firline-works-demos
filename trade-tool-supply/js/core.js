(function(){
const KEY='tts.demo.v1', CART='tts.cart.v1';
const ITEMS=TTS_ITEMS, CATS=TTS_CATS, CATNAME=Object.fromEntries(CATS), BY=Object.fromEntries(ITEMS.map(i=>[i.sku,i]));
const ZONES=[['sherwood','Sherwood',2500],['tualatin','Tualatin',3500],['tigard','Tigard',3500],['wilsonville','Wilsonville',4500],['portland','Portland metro',6500]];
const STATUSES=['New Quote','Stock Verified','Ready for Will-Call','Out for Delivery','Completed'];
const HOLD=['Stock Verified','Ready for Will-Call','Out for Delivery'];
const WINDOWS=[7,8,9,10,11,12,13,14,15,16], SLOT_CAP=3, LEAD=2, CLOSED=['12-25','01-01'];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const usd=c=>(c<0?'-$':'$')+(Math.abs(c)/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const clone=o=>JSON.parse(JSON.stringify(o));

/* dates are plain Y-M-D strings in Pacific time */
function now(){const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return{ymd:p.year+'-'+p.month+'-'+p.day,h:+p.hour,mi:p.minute};}
const D=s=>new Date(s+'T12:00:00Z');
const plus=(s,n)=>{const d=D(s);d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
const isOpen=s=>{const w=D(s).getUTCDay();return w>0&&w<6&&!CLOSED.includes(s.slice(5));};
const nextOpen=(s,n)=>{while(!isOpen(s))s=plus(s,1);for(let i=0;i<(n||0);i++){s=plus(s,1);while(!isOpen(s))s=plus(s,1);}return s;};
const day=(s,o)=>s?D(s).toLocaleDateString('en-US',Object.assign({timeZone:'UTC',weekday:'short',month:'short',day:'numeric'},o)):'';
const hr=h=>((h+11)%12+1)+(h<12?' AM':' PM');
const win=w=>w==='AM'?'7 AM to 12 PM':w==='PM'?'12 PM to 5 PM':w===''||w==null?'':hr(+w)+' to '+hr(+w+1);

let db;
function base(){return{v:1,seq:1048,items:Object.fromEntries(ITEMS.map(i=>[i.sku,{price:i.price,stock:i.stock,reorder:i.reorder,on:true}])),tiers:clone(TTS_TIERS),fees:Object.fromEntries(ZONES.map(z=>[z[0],z[2]])),orders:[]};}
function seed(){
  db=base();const t=nextOpen(now().ymd),n=nextOpen(t,1);
  const mk=(ref,o,ls)=>Object.assign({ref,kind:'Quote',placed:t+' 07:1'+(ref%10),status:'New Quote',delivery:0,zone:'',address:'',notes:'',rental:null,repair:null,lines:ls.map(([s,q,tag])=>line(s,q,tag))},o,{ref:'TTS-'+ref});
  db.orders=[
   mk(1047,{company:'Cedar Hollow Mechanical',name:'Dana Whitlock',phone:'503-555-0142',email:'dana@example.com',project:'Basalt Creek Clinic, Level 2',po:'CHM-2291',mode:'pickup',date:n,window:'7',notes:'Truck is a 24 ft flatbed. Load oil last.'},[['398497',24,'Demo'],['32920',6,'Rough-in'],['47057',5,'Rough-in'],['70835',8,'']]),
   mk(1046,{kind:'Order',company:'Northgrain Electric',name:'Luis Ferrer',phone:'503-555-0118',email:'luis@example.com',project:'Tannery Row Tenant Improvement',po:'NGE-0774',mode:'delivery',zone:'tualatin',delivery:3500,address:'1200 Sample Way',date:n,window:'AM',status:'Stock Verified',notes:'Check in at the site trailer.'},[['FTF540-100',6,'Pull crew'],['1955-SS',12,'Pull crew'],['DEMO-F4',5,'Racks'],['DEMO-F5',40,'Racks']]),
   mk(1045,{kind:'Order',company:'Switchback Plumbing Co.',name:'Renee Okafor',phone:'503-555-0163',email:'renee@example.com',project:'Fir Street Remodel',po:'SPC-118',mode:'pickup',date:t,window:'15',status:'Ready for Will-Call',repair:{tool:'RIDGID SeeSnake reel',serial:'Sample 4471',issue:'Picture cuts out past 60 ft.'}},[['46683',2,''],['57363',1,'']]),
   mk(1044,{kind:'Order',company:'Larkspur Civil',name:'Tom Aldridge',phone:'503-555-0127',email:'tom@example.com',project:'Coffee Lake Pump Station',po:'LC-5530',mode:'delivery',zone:'wilsonville',delivery:4500,address:'88 Example Road',date:t,window:'PM',status:'Out for Delivery',rental:{type:'Confined entry',start:t,days:5}},[['9533-15',5,'Wet well'],['9500-15',5,'Wet well'],['02303',5,'Wet well'],['DEMO-S1',20,'Crew']])];
  save();
}
function save(){try{localStorage.setItem(KEY,JSON.stringify(db));}catch(e){}}
function load(){try{const x=JSON.parse(localStorage.getItem(KEY));if(x&&x.v===1&&Array.isArray(x.orders)){db=x;return;}}catch(e){}seed();}

/* pricing */
const tierOf=q=>q>=20?2:q>=5?1:0;
const discOf=(sku,q)=>{const t=tierOf(q);return t?db.tiers[BY[sku].cat][t-1]:0;};
const unitAt=(sku,q)=>Math.round(db.items[sku].price*(100-discOf(sku,q))/100);
function line(sku,qty,tag){const i=BY[sku];return{sku,name:i.name,brand:i.brand,per:i.unit,qty,list:db.items[sku].price,disc:discOf(sku,qty),unit:unitAt(sku,qty),tag:tag||''};}
function totals(lines,delivery){let list=0,net=0,units=0;for(const l of lines){list+=l.list*l.qty;net+=l.unit*l.qty;units+=l.qty;}return{list,net,units,save:list-net,delivery:delivery||0,tax:0,total:net+(delivery||0)};}

/* stock: verified orders hold stock, completed orders take it off the shelf */
function held(sku,except){let n=0;for(const o of db.orders)if(HOLD.includes(o.status)&&o.ref!==except)for(const l of o.lines)if(l.sku===sku)n+=l.qty;return n;}
const avail=(sku,except)=>db.items[sku].stock-held(sku,except);
const isLow=sku=>avail(sku)<=db.items[sku].reorder;
const suggest=sku=>Math.max(0,Math.max(BY[sku].par,db.items[sku].reorder)-avail(sku));
function setStatus(ref,s){const o=db.orders.find(x=>x.ref===ref);if(!o||o.status===s)return;const was=o.status==='Completed',is=s==='Completed';if(is!==was)for(const l of o.lines)db.items[l.sku].stock+=is?-l.qty:l.qty;o.status=s;save();}
const steps=o=>STATUSES.filter(s=>o.mode==='pickup'?s!=='Out for Delivery':s!=='Ready for Will-Call');
const nextStep=o=>{const s=steps(o);return s[s.indexOf(o.status)+1]||null;};

/* pickup calendar */
const booked=(d,w)=>db.orders.filter(o=>o.mode==='pickup'&&o.date===d&&String(o.window)===String(w)).length;
const slotLeft=(d,w)=>{const n=now();if(d<n.ymd||(d===n.ymd&&w<n.h+LEAD+(n.mi>0?1:0)))return -1;return Math.max(0,SLOT_CAP-booked(d,w));};
const hasTime=(mode,d)=>mode==='pickup'?WINDOWS.some(w=>slotLeft(d,w)>0):d>now().ymd;
function days(mode){const r=[];let d=nextOpen(now().ymd);while(r.length<8){if(hasTime(mode,d))r.push(d);d=nextOpen(plus(d,1));}return r;}

/* cart */
let cart;
const blank=()=>({lines:[],project:'',po:'',kind:'Quote',mode:'pickup',date:'',window:'',zone:'sherwood',address:'',company:'',name:'',phone:'',email:'',notes:'',rentOn:false,rentType:'',rentStart:'',rentDays:'1',repOn:false,repTool:'',repSerial:'',repIssue:'',example:false});
function loadCart(){try{const c=JSON.parse(localStorage.getItem(CART));if(c&&Array.isArray(c.lines)){cart=Object.assign(blank(),c);cart.lines=cart.lines.filter(l=>BY[l.sku]&&l.qty>0);return;}}catch(e){}cart=blank();cart.example=true;cart.project='Example: Main St. shop fit-out';cart.lines=[{sku:'398497',qty:20,tag:''},{sku:'47057',qty:5,tag:''},{sku:'56672',qty:4,tag:''}];}
function saveCart(){try{localStorage.setItem(CART,JSON.stringify(cart));}catch(e){}}
function setQty(sku,q){q=Math.max(0,Math.min(999,Math.floor(+q)||0));const l=cart.lines.find(x=>x.sku===sku);if(!q)cart.lines=cart.lines.filter(x=>x.sku!==sku);else if(l)l.qty=q;else cart.lines.push({sku,qty:q,tag:''});saveCart();}
const cartLines=()=>cart.lines.filter(l=>db.items[l.sku].on).map(l=>line(l.sku,l.qty,l.tag));
const cartFee=()=>cart.mode==='delivery'?db.fees[cart.zone]:0;

load();loadCart();
function csv(rows){return '\ufeff'+rows.map(r=>r.map(v=>{v=String(v==null?'':v);if(/^[=+\-@\t\r]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"';}).join(',')).join('\r\n');}
function download(name,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/csv'}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
/* redraw after a field edit, but let a click that caused the blur land first */
let down=false;addEventListener('pointerdown',()=>down=true,true);['pointerup','pointercancel'].forEach(k=>addEventListener(k,()=>{down=false;},true));
function settle(fn){if(!down)return fn();const go=()=>{removeEventListener('pointerup',go);removeEventListener('pointercancel',go);setTimeout(fn,30);};addEventListener('pointerup',go);addEventListener('pointercancel',go);}
let tt;function toast(m){const e=document.getElementById('toast');e.textContent=m;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),2600);}
/* swap markup without losing the field someone is typing in */
function paint(el,html){const a=document.activeElement,f=a&&el.contains(a)?a.getAttribute('data-f'):null;let s=null;try{s=f?a.selectionStart:null;}catch(e){}const sc=el.querySelector('[data-keep]'),y=sc?sc.scrollTop:0;el.innerHTML=html;const k=el.querySelector('[data-keep]');if(k)k.scrollTop=y;if(f){const n=el.querySelector('[data-f="'+CSS.escape(f)+'"]');if(n){n.focus({preventScroll:true});try{if(s!=null)n.setSelectionRange(s,s);}catch(e){}}}}
window.TTS={ITEMS,CATS,CATNAME,BY,ZONES,STATUSES,WINDOWS,esc,usd,now,plus,nextOpen,day,win,hr,get db(){return db;},get cart(){return cart;},load,loadCart,save,seed,saveCart,blank,clearCart(){cart=blank();saveCart();},line,totals,tierOf,unitAt,held,avail,isLow,suggest,setStatus,steps,nextStep,slotLeft,days,setQty,cartLines,cartFee,csv,download,toast,settle,paint,KEY,CART};
})();
