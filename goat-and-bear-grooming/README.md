# Goat & Bear Grooming demo

Static site, no build step. Open `index.html` for the customer view and `index.html#owner` for the owner dashboard.

- `data.js`: prices, groomers, sample shifts and breeds. Comments mark what is published and what is sample.
- `core.js`: saved state, price and time math, calendar rules.
- `dog.js`: the drawn dog.
- `customer.js`, `owner.js`, `styles.css`: the two views.
- `tests/e2e.mjs`: browser tests. Serve this folder, then run `BASE=http://127.0.0.1:8899/ node tests/e2e.mjs`.

All data stays in the browser under the localStorage key `goat-bear-demo-v1`. There is no server, login or messaging.

Taken from goatnbeargrooming.com on Dec 22, 2026: groom, doodle, bath, nail, sanitary, teeth, nail grinding, de-shed and de-matting prices, hours, staff names and notes, 48-hour notice and $25 fee, drop-off and pickup rules, logo and front desk photo.
Sample: weight brackets, table times, where an estimate falls inside a posted range, de-shed and de-matting price by size, staff shifts and breaks, holiday closures, the puppy groom price, blueberry facial, paw balm, the vaccination question, and all appointments.
