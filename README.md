# GoRoute: bus, cab and bike booking

A static progressive web app. No build step, no framework, no server code.

## Run it
- Quickest: double-click `index.html`.
- Recommended (enables offline/PWA install): `python3 -m http.server 8080` in this folder, then open http://localhost:8080

## Demo accounts (password `demo123`)
| Role | Email | Can do |
|------|-------|--------|
| Rider | rider@demo.com | Book buses, cabs, bikes; wallet; cancel with refund |
| Operator | operator@demo.com | List cabs and bikes, see incoming bookings and earnings |
| Admin | admin@demo.com | Approve listings, suspend users, cancel any booking |

## Features
- Bus search across 60 cities (3,540 routes), filters, sorting, live seat map, boarding points
- City and outstation cab fares with peak pricing, driver list per city
- Bike rentals by hour or day, type filters, deposit handling
- Sign up / log in / log out, role-based dashboards, wallet top-up, coupons, cancellations and refunds, printable tickets
- Dark mode, keyboard focus styles, responsive layout, offline shell via service worker

## Regenerate data or pages
`python3 tools/gen_data.py` (timetables, fleets, bikes) and `python3 tools/build_pages.py` (HTML pages).

## Notes
Accounts, bookings and payments are simulated and stored in browser localStorage. Passwords are stored in plain text for demo purposes only; a real deployment needs a backend.
