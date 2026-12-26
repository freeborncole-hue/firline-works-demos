# The Fence Company: fence planner demo

Concept demo by Firline Works. Static HTML, CSS and JavaScript, with no build step.

    python3 -m http.server 4671 --bind 127.0.0.1     # then open http://127.0.0.1:4671/
    node tests/e2e.mjs                               # browser tests, uses the playwright-core install in ../_work

- Customer planner: index.html. Owner view: index.html#owner
- js/model.js   sample rates, takeoff maths, dates, storage
- js/draw.js    fence elevation and yard plan (SVG)
- js/sheet.js   one-page estimate summary
- js/customer.js, js/owner.js, js/app.js   the two views and routing

Facts from thefencecompanysherwood.com (read Dec 22, 2026): phone, CCB# 260178, Mon to Fri 8 to 5,
closed Dec 24, Dec 25 and Jan 1, English and Spanish, Hero and Yard Sign discounts (amounts not published).
Everything else is sample data: every price, takeoff rule, crew, lead and time window.
Their site asks that its content and images not be copied, so none of their images or logo are used.
Data stays in browser localStorage. Production would need a database, sign-in and email.
