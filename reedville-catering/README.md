# Reedville Catering prototype

Static site, no build step. Serve this folder and open `index.html`; the owner dashboard is `index.html#owner`.

- `data.js`: menu text, sample rates, presets. Dishes with `pub:true` come from the published Summer Menu Ideas page. The others are sample dishes and are labelled that way.
- `core.js`: pricing, dietary check, portions, storage and the printable summary.
- `customer.js` and `owner.js`: the two views.

All prices, staffing ratios, event limits and diet flags are placeholders. Requests are kept in this browser's localStorage, so they do not travel between devices. No email or payment is connected.

The 30-day menu deadline, 14-day final count, family-style service and two bar packages come from the FAQ on reedvillecatering.com. The logo and food photos are from the same site; get Reedville Catering's permission before any production use.

Tests: `python3 -m http.server 4197` here, then `node tests/e2e.mjs` (needs playwright-core and Chrome).
