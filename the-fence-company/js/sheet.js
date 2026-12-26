/* The one-page estimate summary: on-screen preview and print. */
(function () {
  'use strict';
  const T = window.TFC, e = T.esc;
  T.sheetHTML = (cfg, calc, est, lead) => {
    const st = T.STYLES[cfg.style], c = lead && lead.customer, H = cfg.height;
    const finish = [cfg.slope ? 'Sloped grade' : 'Flat grade', cfg.tearout ? 'Old fence torn out and hauled away' : 'No tear-out', cfg.concrete ? 'Concrete footings, ' + calc.footL.depth * 12 + ' in deep' : 'Posts set in gravel', st.wood ? (cfg.stain ? 'Stained, ' + T.STAINS[cfg.stainTone].toLowerCase() : 'No stain') : null].filter(Boolean).join('. ') + '.';
    const m = lead && lead.measure;
    const row = (a, b) => '<tr><th scope="row">' + a + '</th><td>' + b + '</td></tr>';
    return '<div class="s-head"><b class="mark">The Fence Company</b><span>Sherwood, OR. CCB# 260178<br>(503) 214-6336</span></div>' +
      '<div class="s-title"><h3>Fence estimate summary</h3><span>' + (lead ? e(lead.ref) + ', ' : '') + T.fmt(lead ? T.iso(new Date(lead.created)) : T.today(), { month: 'long', day: 'numeric', year: 'numeric' }) + '</span></div>' +
      '<div class="s-art">' + T.swatch(cfg.style, 380, 170, { height: H, ft: 24, k: Math.min(21, 118 / H), gate: cfg.gates.length ? Math.min(12, cfg.gates[0].width) : 0, stain: cfg.stain && st.wood, tone: cfg.stainTone }) + T.yard(cfg, calc, { w: 380, h: 250, theta: 22 }).svg + '</div>' +
      '<div class="s-cols"><table>' + (c ? row('Customer', e(c.name)) + row('Property', e(c.place) + ', ' + e(c.kind.toLowerCase())) : '') +
      row('Fence', H + ' ft ' + st.name) + row('Line', calc.total + ' ft total, ' + calc.fenceFt + ' ft of fence') +
      row('Runs', cfg.runs.map((r) => e(r.name || 'Run') + ' ' + r.ft + ' ft').join(', ')) + row('Gates', T.gateText(cfg)) + row('Site', finish) +
      (m ? row(m.confirmed ? 'Site measure' : 'Preferred measure', T.fmt(m.date) + ', ' + m.window) : '') + '</table>' +
      '<table class="s-mat"><caption>Material takeoff</caption>' + calc.mats.map((x) => row(x.label, x.qty.toLocaleString('en-US') + ' ' + x.unit)).join('') + '</table></div>' +
      '<div class="s-price"><span>Sample range</span><b>' + T.range(est) + '</b></div>' +
      '<p class="s-note">Sample rates, not The Fence Company’s pricing. The final bid follows an on-site measure by The Fence Company.</p>';
  };
  T.print = (cfg, calc, est, lead) => { document.getElementById('sheet').innerHTML = T.sheetHTML(cfg, calc, est, lead); window.print(); };
})();
