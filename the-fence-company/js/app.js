/* Routing, confirm dialog, cross-tab sync */
(function () {
  'use strict';
  const T = window.TFC, $ = (s) => document.querySelector(s);
  let view = '';
  T.app = {
    count() { const n = T.getLeads().filter((l) => l.stage === 0).length, c = $('#newCount'); c.textContent = n; c.hidden = !n; c.setAttribute('aria-label', n + ' new'); },
    ask(text, yes) { return new Promise((res) => { const d = $('#ask'); d.querySelector('p').textContent = text; d.querySelector('[value=yes]').textContent = yes; d.showModal(); d.onclick = (e) => { if (e.target.value) { d.close(); res(e.target.value === 'yes'); } }; d.oncancel = () => res(false); }); },
  };
  function route() {
    const own = location.hash.startsWith('#owner'), next = own ? 'owner' : 'plan', changed = next !== view; view = next;
    $('#customer').hidden = own; $('#ownerView').hidden = !own; document.body.classList.toggle('is-owner', own);
    document.querySelectorAll('[data-nav]').forEach((a) => (a.dataset.nav === next ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    document.title = (own ? 'Owner view' : 'Plan your fence') + ' | The Fence Company, Sherwood OR';
    if (own) T.owner.show(); else if (changed) T.customer.show();
    if (changed) scrollTo(0, 0); T.app.count();
  }
  addEventListener('hashchange', route);
  addEventListener('storage', (e) => { if (!e.key || !e.key.startsWith('tfc.') || e.key === T.KEYS.draft) return; T.app.count(); if (view === 'owner') T.owner.sync(); else T.customer.show(); });
  document.querySelectorAll('a[href="#"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); if (location.hash) location.hash = ''; else scrollTo(0, 0); }));
  route();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => document.body.classList.add('ready'));
})();
