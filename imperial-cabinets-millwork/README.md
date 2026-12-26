# Imperial Cabinets & Millwork: interactive demo

Static HTML, CSS and JavaScript with no build step. Serve the folder and open `index.html`; the owner view is `#owner` (also `#owner/calendar` and `#owner/rates`).

    python3 -m http.server 4211 --bind 127.0.0.1
    node tests/e2e.mjs

- `js/model.js`: catalogue, cabinet layout in inches, sample pricing, lead time, storage and seed projects
- `js/draw.js`: wood textures and the to-scale SVG elevation
- `js/customer.js`, `js/owner.js`, `js/app.js`: the two views and routing

## What is real and what is sample
- From Imperial's site: business name, address, Monday to Friday 9 to 5 hours (measure times stay inside them), residential and commercial work, in-house building.
- Sample: every rate, percentage and lead time, all four projects and clients, and the paint color names. Imperial publishes no prices.
- The final bid follows an on-site measure by Imperial Cabinets & Millwork.

## Limits
Data lives in this browser's localStorage and nothing is sent. File uploads keep names only. The owner view has no login. Production needs a database, sign-in, file storage and email.
