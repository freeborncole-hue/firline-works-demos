/* Architectural drawings. Painted surfaces use CSS variables, so a color change repaints them in place. */
JMP.scene = (() => {
  let uid = 0;
  const pts = a => a.map(p => p.map(n => Math.round(n*10)/10).join(',')).join(' ');
  const poly = (a,fill,x='') => '<polygon points="'+pts(a)+'" fill="'+fill+'" '+x+'/>';
  const rect = (x,y,w,h,fill,o='') => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" '+o+'/>';
  const line = (x1,y1,x2,y2,s,w=1,o='') => '<path d="M'+x1+' '+y1+'L'+x2+' '+y2+'" stroke="'+s+'" stroke-width="'+w+'" fill="none" '+o+'/>';
  const M = 'var(--c-main)', T = 'var(--c-trim)', A = 'var(--c-accent)', C = 'var(--c-ceil)';
  const surf = n => 'class="paint" data-surface="'+n+'"';
  const lg = (id,stops,v=1) => '<linearGradient id="'+id+'" x1="0" y1="0" x2="'+(v?0:1)+'" y2="'+(v?1:0)+'">'+stops.map(([o,c,a]) => '<stop offset="'+o+'" stop-color="'+c+'" stop-opacity="'+(a??1)+'"/>').join('')+'</linearGradient>';
  const fir = (x,y,h,c) => { let d=''; const n=6; for (let i=0;i<n;i++) { const t=y-h+h*.86*i/n, b=t+h*.27, w=h*.045+(i+1)*h*.034; d+='M'+x+' '+t+'L'+(x+w)+' '+b+'Q'+x+' '+(b-h*.05)+' '+(x-w)+' '+b+'Z'; } return '<path d="'+d+'" fill="'+c+'"/>'+rect(x-h*.015,y-h*.12,h*.03,h*.12,'#4b4337'); };

  // A one-point-perspective room. L and R map (distance from back wall, height) onto the side walls.
  function box(h) {
    const top = Math.max(44,150-(h-8)*20), fl = 500, vx = 500, vy = 330, k = 500/310, yT = vy+(top-vy)*k, yF = vy+(fl-vy)*k;
    const at = (t,v) => { const a = fl+(yF-fl)*t, b = top+(yT-top)*t; return a+(b-a)*v; };
    return {top,fl,yT,yF,L:(t,v) => [190-190*t,at(t,v)],R:(t,v) => [810+190*t,at(t,v)],h};
  }
  const quad = (S,t0,t1,v0,v1,fill,o) => poly([S(t0,v0),S(t1,v0),S(t1,v1),S(t0,v1)],fill,o);
  function shell(b,o,id) {
    const {top,fl,yT,yF,L,R,h} = b; let s = '';
    s += '<defs>'+lg(id+'l',[[0,'#1b2230',.05],[1,'#1b2230',.17]],0)+lg(id+'r',[[0,'#fff',.16],[1,'#fff',0]],0)+lg(id+'b',[[0,'#1b2230',.09],[.25,'#1b2230',0],[1,'#1b2230',.07]])+lg(id+'c',[[0,'#1b2230',.02],[1,'#1b2230',.13]])+lg(id+'f',[[0,'#8f704f'],[1,'#b8946b']])+lg(id+'sky',[[0,'#c9dbe3'],[1,'#eef1ea']])+lg(id+'shine',[[0,'#fff',0],[.5,'#fff',1],[1,'#fff',0]],0)+'<filter id="'+id+'s" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="7"/></filter></defs>';
    s += poly([[0,-60],[1000,-60],[1000,yT],[810,top],[190,top],[0,yT]],C,surf('ceiling'))+poly([[0,-60],[1000,-60],[1000,yT],[810,top],[190,top],[0,yT]],'url(#'+id+'c)');
    s += rect(190,top,620,fl-top,o.accent?A:M,surf(o.accent?'accent':'walls'))+rect(190,top,620,fl-top,'url(#'+id+'b)');
    s += quad(L,0,1,0,1,M,surf('walls'))+quad(L,0,1,0,1,'url(#'+id+'l)')+quad(R,0,1,0,1,M,surf('walls'))+quad(R,0,1,0,1,'url(#'+id+'r)');
    s += '<g class="shine" fill="url(#'+id+'shine)">'+rect(250,top,120,fl-top,'url(#'+id+'shine)')+quad(R,.1,.45,0,1,'url(#'+id+'shine)')+'</g>';
    s += poly([[190,fl],[810,fl],[1000,yF],[1000,660],[0,660],[0,yF]],o.floor||'url(#'+id+'f)');
    if (!o.floor) { let d=''; for (let i=-9;i<=30;i++) { const x=190+i*32; const e=500+(x-500)*2.2; d+='M'+(500+(x-500)*1)+' 500L'+e+' 704'; } s += '<g clip-path="url(#'+id+'fc)"><path d="'+d+'" stroke="#5c4129" stroke-opacity=".3" fill="none"/></g><clipPath id="'+id+'fc">'+poly([[190,fl],[810,fl],[1000,yF],[1000,660],[0,660],[0,yF]],'#000')+'</clipPath>'; }
    return s;
  }
  function mouldings(b) {
    const {top,fl,L,R,h} = b, bb = .5/h*1.25, cr = .42/h; let s='';
    s += quad(L,0,1,0,bb,T,surf('trim'))+quad(L,0,1,0,bb,'#1b2230','opacity=".12"')+quad(R,0,1,0,bb,T,surf('trim'))+rect(190,fl-(fl-top)*bb,620,(fl-top)*bb,T,surf('trim'));
    s += quad(L,0,1,1-cr,1,T,surf('trim'))+quad(L,0,1,1-cr,1,'#1b2230','opacity=".12"')+quad(R,0,1,1-cr,1,T,surf('trim'))+rect(190,top,620,(fl-top)*cr,T,surf('trim'));
    const y1 = fl-(fl-top)*bb, y2 = top+(fl-top)*cr; s += line(190,y1,810,y1,'#1b2230',1,'opacity=".25"')+line(190,y2,810,y2,'#1b2230',1.5,'opacity=".22"')+line(190,y2+3,810,y2+3,'#1b2230',3,'opacity=".06"');
    const e=(S,v)=>{const p=S(0,v),q=S(1,v);return line(p[0],p[1],q[0],q[1],'#1b2230',1,'opacity=".25"');}; s += e(L,bb)+e(R,bb)+e(L,1-cr)+e(R,1-cr)+line(190,top,190,fl,'#1b2230',1,'opacity=".16"')+line(810,top,810,fl,'#1b2230',1,'opacity=".12"');
    return s;
  }
  function sideWindow(b,id,t0,t1,v0,v1) {
    const {L} = b, m=.035, mv=.022; let s = quad(L,t0-m,t1+m,v0-mv*1.6,v1+mv*1.4,T,surf('trim'))+quad(L,t0-m,t1+m,v0-mv*1.6,v1+mv*1.4,'#1b2230','opacity=".1"')+quad(L,t0,t1,v0,v1,'url(#'+id+'sky)');
    const c = id+'w'+Math.round(t0*100); s += '<clipPath id="'+c+'">'+quad(L,t0,t1,v0,v1,'#000')+'</clipPath><g clip-path="url(#'+c+')">';
    const p=L((t0+t1)/2,v0); for (let i=-3;i<4;i++) s += fir(p[0]+i*24,p[1]+18,120+((i*37)%50),i%2?'#7b9186':'#5c766a'); s += '</g>';
    const mid=(v0+v1)/2, g=(a,b2)=>poly(a,T,surf('trim')); s += quad(L,(t0+t1)/2-.008,(t0+t1)/2+.008,v0,v1,T,surf('trim'))+quad(L,t0,t1,mid-.008,mid+.008,T,surf('trim'));
    const q=[L(t0-m-.02,v0-mv*1.6),L(t1+m+.02,v0-mv*1.6),L(t1+m+.02,v0-mv*3),L(t0-m-.02,v0-mv*3)]; return s+poly(q,T,surf('trim'))+line(q[0][0],q[0][1],q[1][0],q[1][1],'#1b2230',1,'opacity=".3"');
  }
  function sideDoor(b,t0,t1) {
    const {R,h} = b, H=6.8/h, m=.05; let s = quad(R,t0-m,t1+m,0,H+.045,T,surf('trim'))+line(...R(t0,0),...R(t0,H),'#1b2230',1.4,'opacity=".35"')+line(...R(t1,0),...R(t1,H),'#1b2230',1.4,'opacity=".35"')+line(...R(t0,H),...R(t1,H),'#1b2230',1.4,'opacity=".35"')+quad(R,t0,t1,.004,H,'var(--c-door)',surf('door'));
    const w=t1-t0, pan=(a,b2,c,d)=>quad(R,t0+w*a,t0+w*b2,H*c,H*d,'#1b2230','opacity=".07"')+line(...R(t0+w*a,H*d),...R(t0+w*b2,H*d),'#1b2230',1.2,'opacity=".28"')+line(...R(t0+w*a,H*c),...R(t0+w*a,H*d),'#1b2230',1,'opacity=".2"')+line(...R(t0+w*a,H*c),...R(t0+w*b2,H*c),'#fff',1.2,'opacity=".6"');
    s += pan(.14,.46,.08,.42)+pan(.54,.86,.08,.42)+pan(.14,.46,.5,.92)+pan(.54,.86,.5,.92); const k=R(t0+w*.08,H*.46); return s+'<circle cx="'+k[0]+'" cy="'+k[1]+'" r="4" fill="#a98545"/>';
  }
  const shadow = (id,cx,cy,rx,ry,o=.26) => '<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+rx+'" ry="'+ry+'" fill="#20160c" opacity="'+o+'" filter="url(#'+id+'s)"/>';
  const art = (x,y,w,h) => rect(x-1,y+4,w+4,h+4,'#1b2230','opacity=".16"')+rect(x,y,w,h,'#2b2a27')+rect(x+4,y+4,w-8,h-8,'#f4f0e6')+'<path d="M'+(x+14)+' '+(y+h*.66)+'q'+(w*.2)+' -'+(h*.24)+' '+(w*.36)+' -'+(h*.04)+'t'+(w-28-w*.36)+' -'+(h*.1)+'V'+(y+h-14)+'H'+(x+14)+'Z" fill="#8fa3a4"/><path d="M'+(x+14)+' '+(y+h*.76)+'q'+(w*.3)+' -'+(h*.1)+' '+(w-28)+' 0V'+(y+h-14)+'H'+(x+14)+'Z" fill="#4e6660"/><circle cx="'+(x+w*.68)+'" cy="'+(y+h*.32)+'" r="'+(h*.07)+'" fill="#c49a57"/>';
  const lamp = (x,y,h) => rect(x-1.5,y-h,3,h,'#8c6d37')+'<ellipse cx="'+x+'" cy="'+y+'" rx="13" ry="3.5" fill="#8c6d37"/><path d="M'+(x-15)+' '+(y-h-26)+'h30l8 32h-46Z" fill="#f2e6cb"/><path class="glow" d="M'+(x-15)+' '+(y-h-26)+'h30l8 32h-46Z" fill="#ffd98f"/>';
  const plant = (x,y,s=1) => { let d=''; for (let i=0;i<9;i++) { const a=-Math.PI/2+(i-4)*.27, r=(74-Math.abs(i-4)*6)*s, ex=x+Math.cos(a)*r, ey=y-30*s+Math.sin(a)*r, c=.13; d+='<path d="M'+x+' '+(y-30*s)+'Q'+(x+Math.cos(a-c)*r*.6)+' '+(y-30*s+Math.sin(a-c)*r*.6)+' '+ex+' '+ey+'Q'+(x+Math.cos(a+c*1.6)*r*.55)+' '+(y-30*s+Math.sin(a+c*1.6)*r*.55)+' '+x+' '+(y-30*s)+'Z" fill="'+(i%2?'#55705a':'#456049')+'"/>'; } return d+'<path d="M'+(x-20*s)+' '+(y-36*s)+'h'+(40*s)+'l-'+(5*s)+' '+(36*s)+'h-'+(30*s)+'Z" fill="#c9b99c"/>'; };
  const rug = (a,c1,c2) => poly(a,c1)+poly(a.map(([x,y]) => [500+(x-500)*.95,(y-560)*.86+560]),'none','stroke="'+c2+'" stroke-width="3"');

  function interior(o) {
    const id='s'+(++uid), b=box(o.height), {top,fl}=b, mid=(top+fl)/2; let s=shell(b,{accent:o.accentWall},id);
    if (o.kind!=='Hallway' && o.windows>0) s += sideWindow(b,id,.22,.72,.3,.82);
    s += mouldings(b); if (o.doors>0) s += sideDoor(b,.3,.66);
    if (o.windows>0&&o.kind!=='Hallway') s += '<polygon class="sun" points="230,540 400,528 560,610 330,640" fill="#fff3d2"/>';
    const k=o.kind;
    if (k==='Living room') {
      s += rug([[270,530],[730,530],[830,625],[170,625]],'#d9d2c3','#a99f8a');
      s += rect(405,356,190,144,T,surf('trim'))+rect(432,384,136,116,'#77746c')+rect(448,402,104,98,'#201d1b')+'<path class="fire" d="M478 496q-8 -26 10 -38q2 12 10 6q-2 -20 12 -32q2 22 14 32q8 12 0 32Z" fill="#e39a45"/>'+rect(462,490,76,8,'#5a4330','rx="4"')+rect(394,344,212,14,T,surf('trim'))+line(394,358,606,358,'#1b2230',2,'opacity=".3"')+rect(405,356,190,144,'none','stroke="#1b2230" stroke-opacity=".18"')+rect(396,496,208,8,'#8c897f');
      s += art(436,Math.max(top+34,218),128,104)+'<rect x="410" y="318" width="9" height="26" rx="3" fill="#8f9c86"/><rect x="423" y="326" width="8" height="18" rx="3" fill="#d8cfbd"/><circle cx="584" cy="335" r="9" fill="#b98a5b"/>';
      s += shadow(id,268,578,100,13)+'<path d="M196 470q0 -16 16 -16h92q16 0 16 16v62h-124Z" fill="#6d7f86"/><path d="M178 506q0 -12 13 -12t13 12v30h108v-30q0 -12 13 -12t13 12v58h-160Z" fill="#7d9097"/><rect x="204" y="520" width="108" height="22" rx="7" fill="#91a3a9"/><rect x="226" y="478" width="52" height="42" rx="7" fill="#d9b67c"/>'+rect(188,564,6,14,'#4b3827')+rect(322,564,6,14,'#4b3827');
      s += shadow(id,520,596,80,10,.2)+'<ellipse cx="520" cy="556" rx="74" ry="15" fill="#7b5838"/><ellipse cx="520" cy="553" rx="74" ry="15" fill="#94704b"/>'+rect(474,562,5,34,'#5b412a')+rect(561,562,5,34,'#5b412a')+'<rect x="492" y="541" width="42" height="7" fill="#efe9dc"/><rect x="496" y="535" width="34" height="6" fill="#3e5a6b"/>';
      s += lamp(664,506,132)+shadow(id,742,556,36,7)+plant(742,556,1.15);
    } else if (k==='Bedroom') {
      s += rug([[250,540],[750,540],[840,632],[160,632]],'#dcd6ca','#b3a992')+shadow(id,500,600,215,16);
      s += art(438,Math.max(top+32,200),124,88)+'<rect x="352" y="332" width="296" height="150" rx="10" fill="#8a7a66"/>'+[0,1,2,3,4].map(i=>line(352+i*59.2+ (i?0:0),338,352+i*59.2,470,'#5d5040',1,i?'opacity=".4"':'opacity="0"')).join('')+'<rect x="372" y="388" width="116" height="56" rx="14" fill="#f5f2ea"/><rect x="512" y="388" width="116" height="56" rx="14" fill="#f5f2ea"/><rect x="430" y="408" width="140" height="42" rx="12" fill="#6f8792"/><path d="M352 442q148 -20 296 0l28 122q-176 18 -352 0Z" fill="#efeadf"/><path d="M340 494q160 -17 320 0l16 70q-176 18 -352 0Z" fill="#9aa68e"/><path d="M340 494q160 -17 320 0" stroke="#7f8b74" fill="none" stroke-width="2"/>'+rect(326,566,8,18,'#4b3827')+rect(666,566,8,18,'#4b3827');
      for (const x of [262,682]) s += rect(x,436,62,66,'#7b5c3e')+rect(x+5,442,52,24,'#8d6b49')+rect(x+5,470,52,26,'#8d6b49')+'<circle cx="'+(x+31)+'" cy="454" r="2.5" fill="#d3b06d"/><circle cx="'+(x+31)+'" cy="483" r="2.5" fill="#d3b06d"/>'+lamp(x+31,436,22);
    } else if (k==='Home office') {
      s += rug([[290,545],[710,545],[790,628],[210,628]],'#cfd3cb','#8b9684');
      const y=Math.max(top+46,205); s += rect(560,y,190,8,'#8d6b49')+rect(560,y+62,190,8,'#8d6b49')+[0,1,2,3,4,5,6].map(i=>rect(570+i*12,y+20+(i%3)*5,10,42-(i%3)*5,['#3e5a6b','#c79a48','#efe9dc','#592935','#929e84','#43474a','#be8768'][i])).join('')+'<circle cx="706" cy="'+(y+48)+'" r="14" fill="#c9b99c"/>'+plant(610,y+63,.42);
      s += shadow(id,450,560,190,12)+rect(286,404,350,12,'#8d6b49')+rect(286,404,350,4,'#a68159')+rect(300,416,8,140,'#5b412a')+rect(614,416,8,140,'#5b412a')+rect(500,416,108,56,'#7b5c3e')+rect(504,420,100,22,'#8d6b49')+rect(504,446,100,22,'#8d6b49')+rect(372,312,136,80,'#23282d','rx="4"')+rect(377,317,126,70,'#a9bdc4')+'<path d="M377 387l34 -34l26 20l28 -38l38 40v12Z" fill="#5c766a"/>'+rect(434,392,12,12,'#23282d')+lamp(330,404,34);
      s += '<path d="M398 448q0 -14 14 -14h56q14 0 14 14l-6 66h-72Z" fill="#43505a"/><rect x="394" y="512" width="92" height="16" rx="8" fill="#55636d"/>'+rect(437,528,6,34,'#2c343b')+'<path d="M404 574l36 -14l36 14" stroke="#2c343b" stroke-width="6" fill="none"/>'+plant(708,548,1.05);
    } else if (k==='Bathroom'||k==='Hallway') {
      const bath=k==='Bathroom'; if (!bath) s += rug([[400,515],[600,515],[690,640],[310,640]],'#7a4a3b','#d8b98c'); else s += rug([[370,540],[630,540],[665,590],[335,590]],'#e7e3da','#b9b6a9');
      const cy=Math.max(top+92,268); s += '<circle cx="502" cy="'+(cy+4)+'" r="77" fill="#1b2230" opacity=".16"/><circle cx="500" cy="'+cy+'" r="76" fill="#a98545"/><circle cx="500" cy="'+cy+'" r="70" fill="#d5dfdf"/><path d="M448 '+(cy+30)+'L520 '+(cy-62)+'L548 '+(cy-50)+'L468 '+(cy+56)+'Z" fill="#fff" opacity=".4"/>';
      if (bath) s += shadow(id,500,520,180,9)+rect(340,404,320,104,'#6d5338')+[0,1,2].map(i=>rect(348+i*103,412,98,88,'#80633f')+'<circle cx="'+(397+i*103)+'" cy="424" r="3" fill="#d3b06d"/>').join('')+rect(332,392,336,14,'#f1eee7')+'<path d="M448 392q0 -20 14 -20h76q14 0 14 20Z" fill="#fbfaf6"/><path d="M500 372v-22q0 -10 10 -10h6" stroke="#a98545" stroke-width="5" fill="none"/>'+plant(620,393,.5)+[390,610].map(x=>rect(x-3,cy-16,6,34,'#a98545')+'<rect x="'+(x-9)+'" y="'+(cy-40)+'" width="18" height="34" rx="6" fill="#f2e6cb"/><rect class="glow" x="'+(x-9)+'" y="'+(cy-40)+'" width="18" height="34" rx="6" fill="#ffd98f"/>').join('');
      else s += shadow(id,500,514,150,8)+rect(360,400,280,12,'#8d6b49')+rect(370,412,7,96,'#5b412a')+rect(623,412,7,96,'#5b412a')+rect(370,470,260,7,'#7b5c3e')+lamp(404,400,40)+plant(588,401,.62)+'<rect x="452" y="386" width="60" height="7" fill="#efe9dc"/><rect x="456" y="379" width="50" height="7" fill="#929e84"/><rect x="420" y="432" width="70" height="38" rx="6" fill="#b99f78"/><rect x="510" y="436" width="66" height="34" rx="6" fill="#c9b99c"/>';
    } else { // dining room and kitchen
      const kit=k==='Kitchen'; s += rug([[270,535],[730,535],[830,628],[170,628]],kit?'#cdd3cb':'#d5cbb8','#8f8a76');
      if (kit) { s += rect(270,404,460,98,'#ddd5c4')+rect(262,392,476,14,'#6f6c66')+[0,1,2,3,4].map(i=>rect(277+i*91,412,84,82,'none','stroke="#9e9582" stroke-width="1.5"')+rect(311+i*91,420,16,3,'#a98545')).join('')+rect(330,Math.max(top+60,270),340,8,'#8d6b49')+[0,1,2,3,4,5].map(i=>'<path d="M'+(352+i*52)+' '+(Math.max(top+60,270)-20)+'h26q0 20 -13 20t-13 -20Z" fill="'+['#efe9dc','#6c8898','#efe9dc','#be8768','#929e84','#efe9dc'][i]+'"/>').join('')+plant(690,393,.55)+'<rect x="300" y="362" width="34" height="30" rx="4" fill="#43474a"/>'; }
      else s += art(402,Math.max(top+64,236),196,104)+rect(610,430,130,74,'#6d5338')+rect(616,436,58,62,'#80633f')+rect(677,436,57,62,'#80633f')+lamp(640,430,26)+plant(706,431,.5);
      const py=kit?Math.max(top+64,196):Math.max(top-36,96); for (const x of kit?[420,580]:[500]) s += line(x,-20,x,py,'#3a3a38',2)+'<path d="M'+(x-(kit?26:58))+' '+(py+(kit?28:38))+'q4 -'+(kit?28:38)+' '+(kit?26:58)+' -'+(kit?28:38)+'t'+(kit?26:58)+' '+(kit?28:38)+'Z" fill="#a98545"/><ellipse class="glow" cx="'+x+'" cy="'+(py+(kit?29:39))+'" rx="'+(kit?24:54)+'" ry="4" fill="#ffe3a6"/>';
      const ch=(x,f)=>'<path d="M'+(x-26)+' 452q26 -10 52 0l-4 62h-44Z" fill="#54636a"/>'+rect(x-26,512,52,12,'#65757c','rx="5"')+rect(x-24,524,5,56,'#4b3827')+rect(x+19,524,5,56,'#4b3827');
      s += shadow(id,500,598,230,14)+ch(390)+ch(500)+ch(610)+'<path d="M298 500h404l38 34h-480Z" fill="#9b754d"/>'+rect(260,534,480,10,'#7b5838')+rect(284,544,10,62,'#5b412a')+rect(706,544,10,62,'#5b412a')+'<ellipse cx="500" cy="516" rx="46" ry="8" fill="#e8e2d3"/>'+[-22,-6,10,24].map((d,i)=>'<circle cx="'+(500+d)+'" cy="'+(508-(i%2)*3)+'" r="9" fill="'+['#99492f','#7a7f55','#c79a48','#99492f'][i]+'"/>').join('');
    }
    return s;
  }

  function commercial(o) {
    const id='s'+(++uid), b=box(Math.min(12.5,o.height)), {top,fl,L,R}=b; let s=shell(b,{accent:o.feature,floor:'#b9b7b0'},id);
    s += quad(L,.06,.97,.04,.88,T,surf('trim')); for (let i=0;i<4;i++) { const a=.075+i*.225; s += quad(L,a,a+.212,.055,.87,'url(#'+id+'sky)'); }
    s += '<clipPath id="'+id+'g">'+quad(L,.075,.96,.055,.87,'#000')+'</clipPath><g clip-path="url(#'+id+'g)" opacity=".75">'+[0,1,2,3,4].map(i=>fir(175-i*36,480+i*14,150+(i%2)*50+i*22,i%2?'#6f877b':'#5c766a')).join('')+'</g>'; for (let i=1;i<4;i++) { const a=.066+i*.225; s += quad(L,a,a+.013,.04,.88,T,surf('trim')); }
    s += quad(R,0,1,0,.045,T,surf('trim'))+rect(190,fl-14,620,14,T,surf('trim'))+line(190,fl-14,810,fl-14,'#1b2230',1,'opacity=".3"')+line(190,top,190,fl,'#1b2230',1,'opacity=".2"')+line(810,top,810,fl,'#1b2230',1,'opacity=".2"');
    if (o.doors>0) s += sideDoor(b,.12,.36); if (o.doors>1) s += sideDoor(b,.58,.86);
    for (const y of [.25,.6]) { const yy=b.yT*y*.6+top*.25; s += line(120+y*120,yy,880-y*120,yy,'#3a3d40',5)+[0,1,2,3,4].map(i=>rect(230+i*130,yy+2,24,10,'#2a2d30','rx="3"')+'<ellipse class="glow" cx="'+(242+i*130)+'" cy="'+(yy+13)+'" rx="10" ry="3" fill="#ffe9b8"/>').join(''); }
    s += '<g fill="#fff" opacity=".93"><rect x="430" y="'+(top+62)+'" width="140" height="4"/><rect x="452" y="'+(top+76)+'" width="96" height="4" opacity=".7"/><circle cx="500" cy="'+(top+38)+'" r="14" fill="none" stroke="#fff" stroke-width="4"/></g>';
    s += '<path d="M0 604L190 500H810L1000 604V640H0Z" fill="#fff" opacity=".08"/>'+[260,380,500,620,740].map(x=>line(x,500,500+(x-500)*1.9,645,'#fff',1.5,'opacity=".35"')).join('')+line(110,545,890,545,'#fff',1.5,'opacity=".35"')+line(20,592,980,592,'#fff',1.5,'opacity=".35"');
    s += shadow(id,500,560,230,12)+rect(330,430,340,122,'#8d6b49')+Array.from({length:21},(_,i)=>line(338+i*16.3,436,338+i*16.3,548,'#5b412a',1.4,'opacity=".5"')).join('')+rect(318,418,364,14,'#f1eee7')+rect(330,546,340,8,'#3a3d40')+rect(430,374,82,44,'#23282d','rx="3"')+plant(630,419,.6);
    s += shadow(id,236,606,90,9)+'<path d="M160 520q0 -12 12 -12h120q12 0 12 12v44h-144Z" fill="#54636a"/><rect x="152" y="548" width="160" height="30" rx="8" fill="#677880"/>'+rect(164,578,6,24,'#2a2d30')+rect(294,578,6,24,'#2a2d30')+plant(742,556,1.2);
    return s;
  }

  function exterior(o) {
    const id='s'+(++uid), n=o.stories, g=540, sh=n===1?150:n===2?128:106, eave=g-sh*n, bx=o.garages?170:240, bw=o.garages?430:520, x2=bx+bw; let s='';
    const patt = {lap:'<pattern id="'+id+'p" width="60" height="11" patternUnits="userSpaceOnUse"><path d="M0 10.5H60" stroke="#111a24" stroke-opacity=".3"/><path d="M0 1H60" stroke="#fff" stroke-opacity=".16"/></pattern>',shingle:'<pattern id="'+id+'p" width="36" height="28" patternUnits="userSpaceOnUse"><path d="M0 13.5H36M0 27.5H36M7 0V13M19 0V14M29 0V13M2 14V27M13 14V28M25 14V27" stroke="#111a24" stroke-opacity=".3" fill="none"/></pattern>',batten:'<pattern id="'+id+'p" width="22" height="40" patternUnits="userSpaceOnUse"><path d="M3 0V40" stroke="#111a24" stroke-opacity=".32" stroke-width="1.5"/><path d="M.8 0V40" stroke="#fff" stroke-opacity=".3" stroke-width="2"/></pattern>',stucco:'<pattern id="'+id+'p" width="17" height="19" patternUnits="userSpaceOnUse"><g fill="#111a24" fill-opacity=".14"><circle cx="3" cy="4" r="1"/><circle cx="11" cy="9" r="1.2"/><circle cx="6" cy="15" r=".9"/></g><circle cx="14" cy="2" r="1" fill="#fff" fill-opacity=".3"/></pattern>'}[o.siding];
    s += '<defs>'+patt+lg(id+'sky',[[0,'#a9c4d1'],[.7,'#dfe8e4'],[1,'#f1ece0']])+lg(id+'rf',[[0,'#565b5f'],[1,'#3e4347']])+lg(id+'gl',[[0,'#8fa9b3'],[1,'#3f5661']])+lg(id+'sh',[[0,'#111a24',.38],[1,'#111a24',0]])+'<pattern id="'+id+'st" width="46" height="24" patternUnits="userSpaceOnUse"><rect width="46" height="24" fill="#8b877c"/><rect x="1" y="1" width="25" height="10" rx="2" fill="#a29d90"/><rect x="28" y="1" width="17" height="10" rx="2" fill="#94907f"/><rect x="1" y="13" width="14" height="10" rx="2" fill="#9a9588"/><rect x="17" y="13" width="28" height="10" rx="2" fill="#aaa598"/></pattern><filter id="'+id+'s"><feGaussianBlur stdDeviation="6"/></filter></defs>';
    s += rect(0,-60,1000,720,'url(#'+id+'sky)')+'<path d="M0 420q180 -70 380 -38t340 -20t280 30V560H0Z" fill="#a9bdb8"/>';
    [[40,548,330],[112,545,270],[905,548,350],[965,545,290],[700,545,300],[820,545,250],[190,545,230]].forEach(([x,y,h],i)=>s+=fir(x,y,h,i%2?'#627b6d':'#4d6659'));
    s += rect(0,g,1000,120,'#7f8f62')+'<path d="M0 548q300 -14 1000 -4V575H0Z" fill="#8f9f70"/>';
    const body=(d,name='walls')=>'<path d="'+d+'" fill="'+M+'" '+surf(name)+'/><path d="'+d+'" fill="url(#'+id+'p)"/>';
    const win=(x,y,w,h)=>rect(x-8,y-8,w+16,h+16,T,surf('trim'))+rect(x-12,y+h+6,w+24,6,T,surf('trim'))+rect(x-8,y-8,w+16,h+16,'none','stroke="#111a24" stroke-opacity=".25"')+rect(x,y,w,h,'url(#'+id+'gl)')+'<path d="M'+x+' '+(y+h*.55)+'L'+(x+w*.7)+' '+y+'H'+(x+w*.95)+'L'+x+' '+(y+h*.8)+'Z" fill="#fff" opacity=".2"/>'+rect(x,y,w,h,'#ffd27d','class="glow"')+rect(x+w/2-2,y,4,h,T,surf('trim'))+rect(x,y+h*.42,w,4,T,surf('trim'));
    const roof=(d)=>'<path d="'+d+'" fill="url(#'+id+'rf)"/>', rl=(x1,y1,x3,y3,w=9)=>line(x1,y1,x3,y3,T,w,surf('trim')+' style="stroke:var(--c-trim)"');
    if (o.garages) { // garage wing
      const gx=x2, gw=250, ge=g-122; s += body('M'+gx+' '+g+'V'+ge+'L'+(gx+gw/2)+' '+(ge-82)+'L'+(gx+gw)+' '+ge+'V'+g+'Z')+roof('M'+(gx-10)+' '+(ge+8)+'L'+(gx+gw/2)+' '+(ge-90)+'L'+(gx+gw+18)+' '+(ge+8)+'v-14L'+(gx+gw/2)+' '+(ge-108)+'L'+(gx-10)+' '+(ge-6)+'Z')+rl(gx-6,ge+10,gx+gw/2,ge-86)+rl(gx+gw/2,ge-86,gx+gw+14,ge+10);
      const nD=Math.min(o.garages,3), dw=(gw-36-(nD-1)*12)/nD; for (let i=0;i<nD;i++) { const dx=gx+18+i*(dw+12); s += rect(dx-6,g-100,dw+12,100,T,surf('trim'))+rect(dx,g-94,dw,94,T,surf('trim'))+rect(dx,g-94,dw,94,'#111a24','opacity=".07"')+[1,2,3].map(j=>line(dx,g-94+j*23.5,dx+dw,g-94+j*23.5,'#111a24',1.2,'opacity=".3"')).join(''); const c=Math.max(2,Math.round(dw/36)); for (let j=0;j<c;j++) s += rect(dx+5+j*(dw-6)/c,g-89,(dw-6)/c-5,14,'url(#'+id+'gl)'); }
      s += '<circle cx="'+(gx+gw/2)+'" cy="'+(ge-38)+'" r="17" fill="'+T+'" '+surf('trim')+'/><circle cx="'+(gx+gw/2)+'" cy="'+(ge-38)+'" r="11" fill="#4a626d"/><path d="M'+(gx+4)+' '+g+'L'+(gx-60)+' 660H'+(gx+gw+130)+'L'+(gx+gw-4)+' '+g+'Z" fill="#c1bcb0"/>';
    }
    s += body('M'+bx+' '+g+'V'+eave+'H'+x2+'V'+g+'Z')+rect(bx,eave,bw,26,'url(#'+id+'sh)')+roof('M'+(bx-26)+' '+(eave+4)+'L'+(bx+44)+' '+(eave-88)+'H'+(x2-44)+'L'+(x2+26)+' '+(eave+4)+'Z');
    for (let i=1;i<6;i++) { const y=eave+4-i*15.3, k=i*11.7; s += line(bx-26+k,y,x2+26-k,y,'#1d2226',1,'opacity=".35"'); }
    s += rect(bx-28,eave,bw+56,11,T,surf('trim'))+line(bx-28,eave+11,x2+28,eave+11,'#111a24',1.5,'opacity=".35"')+rect(bx,eave+11,9,g-eave-11,T,surf('trim'))+rect(x2-9,eave+11,9,g-eave-11,T,surf('trim'));
    const cw=196, cx=bx+26; s += rect(cx+cw,eave,14,g-eave,'#111a24','opacity=".13"')+body('M'+cx+' '+g+'V'+eave+'L'+(cx+cw/2)+' '+(eave-92)+'L'+(cx+cw)+' '+eave+'V'+g+'Z')+roof('M'+(cx-20)+' '+(eave+12)+'L'+(cx+cw/2)+' '+(eave-102)+'L'+(cx+cw+20)+' '+(eave+12)+'V'+(eave-4)+'L'+(cx+cw/2)+' '+(eave-120)+'L'+(cx-20)+' '+(eave-4)+'Z')+rl(cx-15,eave+14,cx+cw/2,eave-97,10)+rl(cx+cw/2,eave-97,cx+cw+15,eave+14,10)+rect(cx,eave+10,8,g-eave-10,T,surf('trim'))+rect(cx+cw-8,eave+10,8,g-eave-10,T,surf('trim'));
    s += rl(cx+cw/2,eave-92,cx+cw/2,eave-48,7)+rl(cx+58,eave-48,cx+cw-58,eave-48,7);
    for (let f=0;f<n;f++) { const y=g-sh*(f+1)+(n===3?30:36), h=n===3?56:n===2?68:84; s += win(cx+42,y,50,h)+win(cx+104,y,50,h); if (f>0) { s += rect(bx,g-sh*f-3,bw,7,T,surf('trim'))+line(bx,g-sh*f+4,x2,g-sh*f+4,'#111a24',1,'opacity=".3"'); s += win(cx+cw+(bw-cw-26)/2-68,y,46,h)+win(cx+cw+(bw-cw-26)/2+20,y,46,h); } }
    // porch and front door
    const px=cx+cw+4, pw=x2-px+6, py=g-(n===3?96:114), dx=px+pw/2-26, dh=n===3?78:92; s += rect(dx-11,g-dh-11-12,74,dh+11,T,surf('trim'))+rect(dx,g-dh-12,52,dh,'var(--c-door)',surf('frontdoor'))+rect(dx,g-dh-12,52,dh,'none','stroke="#111a24" stroke-opacity=".4"')+rect(dx+8,g-dh-4,36,20,'url(#'+id+'gl)')+rect(dx+8,g-dh-4,36,20,'#ffd27d','class="glow"')+rect(dx+8,g-dh+24,15,dh-44,'#111a24','opacity=".13"')+rect(dx+29,g-dh+24,15,dh-44,'#111a24','opacity=".13"')+'<circle cx="'+(dx+45)+'" cy="'+(g-dh*.5-6)+'" r="3.2" fill="#d1ab62"/>';
    s += rect(px,py+16,pw,24,'url(#'+id+'sh)')+roof('M'+(px-6)+' '+(py+6)+'L'+(px+16)+' '+(py-24)+'H'+(px+pw-14)+'L'+(px+pw+12)+' '+(py+6)+'Z')+rect(px-8,py+4,pw+22,12,T,surf('trim'))+line(px-8,py+16,px+pw+14,py+16,'#111a24',1.5,'opacity=".35"');
    for (const x of [px+10,px+pw-20]) s += rect(x,py+16,14,g-py-46,T,surf('trim'))+rect(x+10,py+16,4,g-py-46,'#111a24','opacity=".14"')+rect(x-5,g-34,24,34,'url(#'+id+'st)');
    s += rect(bx-3,g-30,px-bx+2,30,'url(#'+id+'st)')+rect(px-4,g-12,pw+14,12,'#b9b4a7')+rect(dx-22,g,98,8,'#cbc6b9')+rect(dx-30,g+8,114,8,'#b9b4a7')+'<path d="M'+(dx-30)+' '+(g+16)+'h114l70 104h-270Z" fill="#cfc9bb"/>';
    s += '<g fill="#5d7a55">'+[[bx+18,24],[bx+58,30],[bx+104,24],[bx+150,31],[bx+196,25]].map(([x,r],i)=>'<ellipse cx="'+x+'" cy="'+(g+6)+'" rx="'+r+'" ry="'+(r*.8)+'" fill="'+(i%2?'#54704e':'#668460')+'"/>').join('')+'</g>'+[bx+48,bx+66,bx+142,bx+160].map((x,i)=>'<circle cx="'+x+'" cy="'+(g-4-(i%2)*8)+'" r="4.5" fill="#c97f8a"/>').join('');
    return '<g transform="translate(500 540) scale(1.06) translate('+(o.garages?-510:-500)+' -540)">'+s+'</g>';
  }

  function cabinets(o) {
    const id='s'+(++uid), sk=o.style==='shaker'; let s='<defs>'+lg(id+'w',[[0,'#efebe2'],[1,'#e3ddd0']])+lg(id+'ct',[[0,'#fbfaf6'],[1,'#dcd8ce']])+lg(id+'f',[[0,'#8f704f'],[1,'#b8946b']])+lg(id+'m',[[0,'#d8dadb'],[1,'#9da3a6']])+lg(id+'k',[[0,'#c9dbe3'],[1,'#eef1ea']])+lg(id+'d',[[0,'#111a24',.3],[1,'#111a24',0]])+lg(id+'gs',[[0,'#fff',0],[.5,'#fff',1],[1,'#fff',0]],0)+'<pattern id="'+id+'t" width="44" height="22" patternUnits="userSpaceOnUse"><rect width="44" height="22" fill="#eeebe3"/><path d="M0 .5H44M0 11.5H44M.5 0V11M22.5 11V22" stroke="#c9c4b7"/></pattern><filter id="'+id+'s"><feGaussianBlur stdDeviation="7"/></filter></defs>';
    s += rect(0,-60,1000,560,'url(#'+id+'w)')+rect(0,-60,1000,84,'#f6f3ec')+rect(60,250,880,120,'url(#'+id+'t)')+rect(410,60,180,220,'url(#'+id+'t)')+rect(0,488,1000,172,'url(#'+id+'f)');
    for (let i=-14;i<=14;i++) s += line(500+i*40,488,500+i*82,660,'#5c4129',1,'opacity=".28"');
    const front=(x,y,w,h,c,name,pull)=>{ let q=rect(x,y,w,h,c,surf(name)+' rx="1.5"')+rect(x,y,w,h,'none','stroke="#111a24" stroke-opacity=".32" rx="1.5"'); const m=Math.min(14,h*.24); if (sk) q+=rect(x+m,y+m,w-2*m,h-2*m,'#111a24','opacity=".055"')+line(x+m,y+m,x+w-m,y+m,'#111a24',1.4,'opacity=".35"')+line(x+m,y+m,x+m,y+h-m,'#111a24',1.2,'opacity=".25"')+line(x+m,y+h-m,x+w-m,y+h-m,'#fff',1.3,'opacity=".5"')+line(x+w-m,y+m,x+w-m,y+h-m,'#fff',1.1,'opacity=".35"'); q+=pull==='h'?rect(x+w/2-15,y+h/2-2,30,4,'#b08a48','rx="2"'):pull==='r'?rect(x+w-9,y+h*(name==='uppers'?.72:.12),4,30,'#b08a48','rx="2"'):rect(x+5,y+h*(name==='uppers'?.72:.12),4,30,'#b08a48','rx="2"'); return q+rect(x+w*.12,y,w*.3,h,'url(#'+id+'gs)','class="shine"'); };
    const run=(x,n,w,y,h,c,name)=>Array.from({length:n},(_,i)=>front(x+i*w+2,y,w-4,h,c,name,i%2?'l':'r')).join('');
    // uppers
    s += rect(60,46,170,204,M,surf('uppers'))+rect(230,46,180,204,M,surf('uppers'))+rect(590,46,350,204,M,surf('uppers'))+run(60,4,87.5,58,184,M,'uppers')+run(590,4,87.5,58,184,M,'uppers')+rect(52,34,366,14,M,surf('uppers'))+rect(582,34,366,14,M,surf('uppers'))+line(52,48,418,48,'#111a24',1.5,'opacity=".3"')+line(582,48,948,48,'#111a24',1.5,'opacity=".3"')+rect(60,250,350,18,'url(#'+id+'d)')+rect(590,250,350,18,'url(#'+id+'d)');
    s += '<path d="M436 34h128v96l34 78v20H402v-20l34 -78Z" fill="'+M+'" '+surf('uppers')+'/><path d="M436 34h128v96l34 78v20H402v-20l34 -78Z" fill="none" stroke="#111a24" stroke-opacity=".28"/>'+rect(402,206,196,5,'#b08a48')+rect(402,228,196,14,'url(#'+id+'d)');
    // range and lowers
    s += rect(60,382,880,106,A,surf('lowers'))+rect(60,474,880,16,'#2c3338')+rect(48,368,904,15,'url(#'+id+'ct)')+line(48,383,952,383,'#111a24',1.5,'opacity=".3"');
    for (let i=0;i<4;i++) s += front(62+i*87.5,388,83.5,24,A,'lowers','h')+front(62+i*87.5,415,83.5,57,A,'lowers',i%2?'l':'r')+front(592+i*87.5,388,83.5,24,A,'lowers','h')+front(592+i*87.5,415,83.5,57,A,'lowers',i%2?'l':'r');
    s += rect(420,366,160,122,'url(#'+id+'m)')+rect(434,404,132,62,'#2b3034','rx="3"')+rect(434,394,132,5,'#6f777b','rx="2"')+[0,1,2,3,4].map(i=>'<circle cx="'+(450+i*25)+'" cy="380" r="5" fill="#454c50"/>').join('')+rect(420,360,160,7,'#33393d')+'<path d="M446 360v-22h52v22Z" fill="#c07a4b"/>'+rect(440,334,64,5,'#a96439');
    s += '<circle cx="136" cy="350" r="0"/>'+rect(120,320,58,48,'#8d6b49','rx="3"')+rect(140,312,44,56,'#a9825a','rx="3"')+'<path d="M300 368q-4 -26 8 -34h14q12 8 8 34Z" fill="#6c8898"/><path d="M315 336q-20 -36 -34 -34M315 336q0 -44 6 -54M315 336q22 -30 36 -28" stroke="#5f7463" stroke-width="4" fill="none"/><ellipse cx="720" cy="360" rx="42" ry="9" fill="#d9cdb6"/><circle cx="702" cy="350" r="10" fill="#c79a48"/><circle cx="722" cy="347" r="11" fill="#99492f"/><circle cx="740" cy="351" r="9" fill="#c79a48"/><path d="M850 368v-46q0 -18 18 -18t18 18" stroke="#b08a48" stroke-width="6" fill="none"/>';
    if (o.island) { s += '<ellipse cx="500" cy="636" rx="330" ry="16" fill="#20160c" opacity=".3" filter="url(#'+id+'s)"/>'+rect(210,474,580,156,A,surf('island'))+rect(210,474,580,20,'url(#'+id+'d)')+rect(186,456,628,20,'url(#'+id+'ct)','rx="2"')+line(186,476,814,476,'#111a24',1.6,'opacity=".32"')+[0,1,2,3].map(i=>front(222+i*140,492,136,124,A,'island','r').replace(/<rect[^>]*#b08a48[^>]*>/,'')).join('')+rect(210,622,580,10,'#2c3338');
      for (const x of [300,500,700]) s += '<ellipse cx="'+x+'" cy="538" rx="36" ry="8" fill="#a9825a"/><ellipse cx="'+x+'" cy="535" rx="36" ry="8" fill="#c39b6d"/>'+line(x-24,542,x-33,652,'#3a2f25',5)+line(x+24,542,x+33,652,'#3a2f25',5)+line(x-29,608,x+29,608,'#b08a48',4);
      for (const x of [370,630]) s += line(x,-60,x,118,'#3a3a38',2)+'<path d="M'+(x-32)+' 158q2 -40 32 -40t32 40Z" fill="#a98545"/><ellipse class="glow" cx="'+x+'" cy="159" rx="30" ry="4" fill="#ffe3a6"/>'; s += '<path d="M470 456q-3 -20 6 -26h20q9 6 6 26Z" fill="#efe9dc"/>'+[[-14,-34],[0,-46],[14,-32]].map(([a,b])=>'<path d="M486 430q'+(a/2)+' '+(b/2)+' '+a+' '+b+'" stroke="#5f7463" stroke-width="3" fill="none"/><circle cx="'+(486+a)+'" cy="'+(430+b)+'" r="9" fill="#d8a08a"/>').join(''); }
    return s;
  }

  const NEUTRAL = '#E6E3DB';
  function vars(s,room) {
    const c = s.type==='interior' ? (room||s.rooms[0]||{colors:JMP.scheme('interior')}).colors : s.colors, v = {main:c.main,trim:c.trim,accent:c.accent,door:c.accent,ceil:'#F3F1EA'};
    if (s.type==='interior') { const r = room||s.rooms[0]; v.door = c.trim; if (r) { if (!r.walls) v.main = NEUTRAL; if (!r.trim) v.trim = '#F0EEE8'; if (!r.doorsOn) v.door = '#F0EEE8'; } }
    if (s.type==='exterior') { if (!s.trimOn) v.trim = '#EDEAE2'; if (!s.doorOn) v.door = '#6B5442'; }
    if (s.type==='commercial') { v.door = c.trim; if (!s.wallsOn) v.main = NEUTRAL; }
    return v;
  }
  const setVars = (el,s,room) => { Object.entries(vars(s,room)).forEach(([k,x]) => el.style.setProperty('--c-'+k,x)); el.dataset.sheen = s.sheen; };
  // key changes only when geometry changes, so recoloring never rebuilds the drawing
  const key = (s,room) => s.type==='interior' ? ['i',room?.kind,room?.h,room?.windows>0,room?.doors>0,room?.accentWall].join() : s.type==='exterior' ? ['e',s.stories,s.siding,s.garages].join() : s.type==='cabinets' ? ['c',s.style,s.island].join() : ['m',s.height,s.feature,Math.min(2,s.doors)].join();
  const inner = (s,room) => s.type==='interior' ? interior({kind:room?.kind||'Living room',height:room?.h||9,windows:room?.windows??2,doors:room?.doors??1,accentWall:room?.accentWall}) : s.type==='exterior' ? exterior(s) : s.type==='cabinets' ? cabinets(s) : commercial(s);
  const title = (s,room) => s.type==='interior' ? 'Drawing of a '+(room?.kind||'room').toLowerCase()+' in the chosen colors' : 'Drawing of the '+JMP.TYPES[s.type].label.toLowerCase()+' in the chosen colors';
  const svg = (s,room,id='') => { const v = vars(s,room); return '<svg '+(id?'id="'+id+'" ':'')+'class="scene" data-sheen="'+s.sheen+'" viewBox="0 0 1000 640" preserveAspectRatio="xMidYMid slice" role="img" aria-label="'+title(s,room)+'" style="'+Object.entries(v).map(([k,x]) => '--c-'+k+':'+x).join(';')+'">'+inner(s,room)+'</svg>'; };
  return {svg,setVars,key,title};
})();
