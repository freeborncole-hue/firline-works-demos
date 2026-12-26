# PAIR Construction remodel planner: private concept demo

Open index.html directly, or run `python3 -m http.server 4633` in this folder and visit http://127.0.0.1:4633/ (owner view: /#owner). Not published. Nobody has been contacted.

- src/ is the source; `./build.sh` rebuilds app.js. tests/e2e.mjs is the browser test; tests/results.json is its last run.
- To publish, upload only index.html, styles.css, app.js and assets/.

## From paircompany.com (checked Dec 22, 2026)
Logo and colors, "family-owned", established 2005, CCB# 206007, phone, email, the named service cities, and the services: kitchen, bathroom and whole-home renovations, additions, ADUs, remodeling.

## Sample assumptions PAIR would need to replace
- Every price: setup amounts, unit rates, finish multipliers, base costs, permit allowances, the 12% below / 20% above range. All are editable under Owner view > Rates.
- Phase lengths, walkthrough time slots, and one walkthrough per slot.
- Room layouts are generic drawings sized from square footage, not measured plans. Quantities come from those drawings.
- Permit office is named from the chosen city and has to be confirmed by address.

All customers are fictional. Data stays in browser localStorage. There is no login, server, email or payment, so this is not production software.
