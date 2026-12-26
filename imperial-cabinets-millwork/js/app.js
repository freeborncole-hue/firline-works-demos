/* Routing and live updates between the two views. */
'use strict';
function route() {
  const own = location.hash.startsWith('#owner'), tab = own ? (location.hash.split('/')[1] || 'projects') : null, was = document.body.classList.contains('oview');
  $('#customer').hidden = own; $('#owner').hidden = !own; document.body.classList.toggle('oview', own); if (!own || tab !== 'projects') document.body.classList.remove('dopen');
  const cur = (e, on) => on ? e.setAttribute('aria-current', 'page') : e.removeAttribute('aria-current'); cur($('#navC'), !own); cur($('#navO'), own);
  document.title = (own ? 'Shop projects' : 'Cabinetry studio') + ' | Imperial Cabinets & Millwork';
  if (own) { for (const t of ['projects', 'calendar', 'rates']) $('#t' + t[0].toUpperCase() + t.slice(1)).hidden = t !== tab; $$('.tabs a').forEach((a) => cur(a, a.dataset.tab === tab)); refreshOwner(tab, true); } else { render(); picker$(); }
  if (own || was) scrollTo({ top: 0, behavior: 'instant' });
}
const picker$ = () => { if ($('#days')) picker(); };
function refreshOwner(tab, enter) { tab = tab || location.hash.split('/')[1] || 'projects'; if (tab === 'calendar') renderCalendar(); else if (tab === 'rates') renderRates(enter); else renderProjects(); }
initTextures(); Store.load(); initCustomer(); initOwner();
Store.subs.push(() => { if (location.hash.startsWith('#owner')) refreshOwner(); else { render(); picker$(); } });
addEventListener('storage', (e) => { if (e.key === KEY) { Store.load(); if (location.hash.startsWith('#owner')) refreshOwner(null, !document.activeElement.dataset.rate); else { render(); picker$(); } } });
let rw = innerWidth <= 860; addEventListener('resize', () => { const n = innerWidth <= 860; if (n !== rw) { rw = n; if (location.hash.startsWith('#owner')) refreshOwner(); else render(); } });
addEventListener('hashchange', route); route();
