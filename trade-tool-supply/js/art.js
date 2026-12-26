// Line drawings for sample items that have no catalog photo.
(function(){const w=s=>'<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="#c9d0d5" stroke="#3a4147" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">'+s+'</g></svg>';
const th=(x,y,n,l)=>Array.from({length:n},(_,i)=>'<path d="M'+x+' '+(y+i*5)+'l'+l+' 3"/>').join('');
window.TTS_ART={
wedge:w('<path d="M43 12h14v62H43z"/>'+th(43,16,5,14)+'<path d="M36 40h28v5H36zM38 45h24v11H38z"/><path d="M41 74h18l4 15H37z"/>'),
dropin:w('<path d="M36 18h28v64H36z"/><ellipse cx="50" cy="18" rx="14" ry="5"/><path d="M50 52v30M43 52h14"/>'),
screw:w('<path d="M38 12h24l4 9H34z"/><path d="M30 21h40v5H30z"/><path d="M45 26h10v52l-5 11-5-11z"/>'+th(43,32,9,14)),
nut:w('<path d="M24 26h52v22H24z"/><ellipse cx="50" cy="37" rx="11" ry="7" fill="#fff"/><path d="M38 48c0 8 24 8 24 15s-24 6-24 13 24 6 24 12" fill="none"/>'),
rod:w('<path d="M18 74 74 18l8 8-56 56z"/><path d="m26 66 8 8m-1-15 8 8m-1-15 8 8m-1-15 8 8m-1-15 8 8m-1-15 8 8m-1-15 8 8"/>'),
sds:w('<path d="M45 10h10v20H45z"/><path d="M44 30h12v48l-6 10-6-10z"/><path d="M44 42l12-8M44 54l12-8M44 66l12-8M44 77l12-8"/><path d="M42 76h16l-3 8H45z" fill="#8a949b"/>'),
chisel:w('<path d="M44 8h12v24H44z"/><path d="M40 32h20v6H40z"/><path d="M45 38h10v34l7 12v6H38v-6l7-12z"/>'),
diamond:w('<circle cx="50" cy="50" r="38"/><circle cx="50" cy="50" r="28" fill="#e4e8ea"/><circle cx="50" cy="50" r="6" fill="#fff"/><path d="M50 12v10M50 78v10M12 50h10M78 50h10M23 23l7 7M70 70l7 7M77 23l-7 7M30 70l-7 7"/>'),
grout:w('<path d="M26 16h48l4 8-3 60 3 6H22l3-6-3-60z"/><path d="M26 24h48"/><path d="M34 40h32v24H34z" fill="#fff"/><path d="M40 48h20M40 56h13"/>'),
glove:w('<path d="M32 88V58L19 44c-4-6 3-11 8-7l8 8V22c0-7 9-7 9 0v-6c0-7 9-7 9 0v6c0-7 9-7 9 0v8c0-6 9-6 9 1v34c0 10-4 13-4 23z"/><path d="M44 22v20M53 22v20M62 26v17M32 78h35"/>'),
glasses:w('<path d="M12 42h76v10c0 14-28 16-32 3h-12c-4 13-32 11-32-3z" fill="#e8f0f5"/><path d="M12 42 6 32M88 42l6-10M44 55c2-5 10-5 12 0" fill="none"/>'),
hat:w('<path d="M18 62c0-46 64-46 64 0z"/><path d="M10 62h80c0 8-6 10-12 10H22c-6 0-12-2-12-10z"/><path d="M44 28c0-6 12-6 12 0v34H44z" fill="#e4e8ea"/>')};})();
