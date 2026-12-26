# Blancos Green Cleaners LLC: estimate, booking and dispatch demo

Static HTML, CSS and JavaScript. No build step. Serve this folder and open `index.html` (customer) or `index.html#owner` (owner).

- `data.js`: sample rates, pricing engine, checklists, sample bookings, storage
- `plan.js`: floor plan drawing
- `customer.js`: estimate studio, booking request, printable quote
- `owner.js`: bookings, schedule, rate sheet
- `tests/e2e.mjs`: browser checks. Serve this folder on port 4211, then run `node tests/e2e.mjs`. Results go to `tests/results.json`.

## What is real and what is a sample

From blancosgreencleanersllc.com, read Dec 22, 2026: logo, contact details, 10% off for new clients, no contract, weekly/biweekly/monthly plans, weekday hours of 9 AM to 2 AM, closed weekends.

Samples: every price, work time, percentage discount for plans, crew count, checklist item, closed holiday and booking. The business publishes no prices. West Linn comes from our prospect record; the site's own service-area data does not list it.

## Pricing rules

- Core = base + bedrooms + bathrooms + square footage, each rounded to a whole dollar, times the clean-type percentage.
- The plan discount applies to cleaning, not add-ons. The new-client discount applies to the first visit after that.
- Visits after the first are Standard Eco Cleans. Add-ons repeat only if the customer asks.
- Monthly means every 4 weeks.

## Limits

Data stays in this browser through localStorage. There is no login, email, text message or payment. A production version needs a database, secure accounts and a protected owner view.
