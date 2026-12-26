import * as customer from './customer.js';
import * as owner from './owner.js';
import { closePacket } from './packet.js';
import { S, onChange } from './store.js';
import { $ } from './util.js';
let view = '';
function route() {
  const h = location.hash; const v = h.startsWith('#owner') ? 'owner' : 'design';
  if (v !== view) { view = v; document.body.dataset.view = v; $('#v-design').hidden = v !== 'design'; $('#v-owner').hidden = v !== 'owner'; for (const a of document.querySelectorAll('.nav a')) a.hash === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); if (v === 'owner') { if (customer.C.sent) { owner.O.ref = customer.C.sent; owner.O.tab = 'requests'; owner.O.sort = 'new'; owner.O.q = ''; owner.O.status = 'All'; } owner.draw(); } else customer.redraw(); scrollTo(0, 0); }
  if (h.startsWith('#d=')) { customer.loadLink(h.slice(3)); history.replaceState(null, '', location.pathname + '#design'); }
}
customer.init(); owner.init(); route(); addEventListener('hashchange', route);
onChange(() => (view === 'owner' ? owner.draw() : customer.redraw()));
document.addEventListener('click', (e) => { const b = e.target.closest('[data-pk]'); if (b) b.dataset.pk === 'close' ? closePacket() : print(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#packet').hidden) closePacket(); });
window.__demo = { C: customer.C, O: owner.O, S, tot: owner.tot, csv: owner.csv };
