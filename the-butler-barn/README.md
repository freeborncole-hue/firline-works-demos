# The Butler Barn: event planner and owner dashboard (prototype)

Static site, no build step. Open index.html through any web server. The owner dashboard is at #owner.
Files needed to publish: index.html, styles.css, app.js, assets/.

Data is stored in the visitor's browser (localStorage). Nothing is emailed. The owner view has no login, so this is not production software.

From butlerbarn.com (viewed December 22, 2026): address, email, both barns, Guesthouse, loft, pews, tables, whiskey barrels, 300 white chairs, weekend and Sunday to Thursday packages, October to April off-season, photos.
Samples: every price, discount, deposit and balance term, seat limit, pew count, tour time, plan geometry and customer. Tent, berry field ceremony, cross-back chairs, sound and photo session are concept extras the site does not list.

Test: python3 -m http.server 4191, then node tests/e2e.mjs
