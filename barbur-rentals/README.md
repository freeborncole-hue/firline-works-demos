# Barbur Rentals event planner: private concept demo

Open index.html directly, or run `python3 -m http.server 4187` here and visit http://127.0.0.1:4187/ (owner view: /#owner). Not published. Nobody has been contacted. No build step.

To publish, upload only index.html, styles.css, data.js, core.js, customer.js, owner.js and assets/.
Test: `node tests/e2e.mjs` with the server running. Last run: tests/results.json.

## From barburrentals.com (Dec 22, 2026)
Item names, item prices, linen prices, canopy prices and guest counts, table seat counts, store hours, 4-day pricing, three-hour delivery windows, flat-rate delivery by distance, day-before delivery and day-after pickup, canopies always delivered and installed.
The home page listed the bistro table at $14 and the tables page at $15. The demo uses $15.

## Sample values Barbur would need to replace
- Delivery zones, ZIP assignments and rates ($75 to $260). Barbur publishes no delivery rates.
- White-glove fee, weekend pickup fee, 8% damage waiver, 20% refundable deposit.
- All stock counts.
- Quantity rules: 1 chafer per 25 guests, stools for half of cocktail guests, dance floor sizes, heaters and sidewalls from October to April.
- Table spacing (10 ft between round table centers). Buffet and dance floor sit under the canopy, so suggestions can be larger than Barbur's guest counts alone imply.
- The bistro table is drawn 30 in wide; its size is not published. Linen colors were read from the first page of each linen category.

All orders are fictional. Data stays in browser localStorage. There is no login, server, email or payment, so this is not production software.
