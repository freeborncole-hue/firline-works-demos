# Pike Awning Co. interactive demo

Concept demo by Firline Works. Static files, no build step or outside requests. Open index.html, or serve the folder; owner view is #owner.

- scene.js: vector drawing, section, sun and shadow math
- data.js: rates, pricing, storage, sample quotes
- customer.js, owner.js, main.js: customer view, owner view, routing and spec sheet
- tests/e2e.mjs: browser checks (serve on port 4183, then run node tests/e2e.mjs)

All prices, fabrics and customers are samples. Data stays in the browser (localStorage keys start with pike-demo-). A production version needs a database, staff login, photo storage and email.
