#!/usr/bin/env python3
"""Builds the HTML pages from one shared shell. Run: python3 tools/build_pages.py"""
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHELL = """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>%(title)s · GoRoute</title><meta name="description" content="%(desc)s"><meta name="theme-color" content="#0a5c36">
<link rel="manifest" href="manifest.json"><link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Sora:wght@500;700;800&display=swap">
<link rel="stylesheet" href="css/style.css"></head>
<body data-page="%(page)s"><div id="nav-root"></div>
%(body)s
<div id="footer-root"></div>
<script src="data/cities.js"></script><script src="js/common.js"></script>%(scripts)s
</body></html>
"""
def page(fn, title, key, desc, body, scripts=()):
    s = "".join('<script src="js/%s.js"></script>' % x for x in scripts)
    open(os.path.join(ROOT, fn), "w", encoding="utf-8").write(SHELL % dict(title=title, page=key, desc=desc, body=body, scripts=s))

def head(title, form): return '<section class="page-head"><div class="container"><h1>%s</h1>%s</div></section>' % (title, form)

page("index.html", "Buses, cabs and bike rentals", "home", "Book intercity buses, cabs and bike rentals across India in one place.", """
<main><section class="hero"><div class="container hero-grid"><div>
<h1>Every road, one booking</h1><p class="lead">Reserve a bus seat, call a cab for the city or the highway, or rent a bike by the hour. Pay once, travel on.</p>
<div class="milestones"><div class="stone"><b id="statCities">60</b><span>cities</span></div><div class="stone"><b id="statRoutes">3,540</b><span>bus routes</span></div><div class="stone"><b>3,000</b><span>cabs</span></div><div class="stone"><b>3,600</b><span>bikes</span></div></div></div>
<div class="board"><div class="tabs" role="tablist"><button class="tab active" data-tab="bus" role="tab" type="button">🚌 Bus</button><button class="tab" data-tab="cab" role="tab" type="button">🚖 Cab</button><button class="tab" data-tab="bike" role="tab" type="button">🛵 Bike</button></div>
<form id="busForm" novalidate><div class="swap-row"><div class="field"><label for="bFrom">From</label><select id="bFrom"></select></div><button class="icon-btn" id="bSwap" type="button" aria-label="Swap cities">⇄</button><div class="field"><label for="bTo">To</label><select id="bTo"></select></div></div>
<div class="field"><label for="bDate">Travel date</label><input type="date" id="bDate"></div><div class="err" id="bErr"></div><button class="btn btn-primary btn-block" type="submit">Search buses</button></form>
<form id="cabForm" class="hidden" novalidate><div class="field"><label for="cFrom">Pickup city</label><select id="cFrom"></select></div><div class="field"><label for="cTo">Drop city</label><select id="cTo"></select></div>
<div class="field"><label for="cDate">Date</label><input type="date" id="cDate"></div><div class="err" id="cErr"></div><button class="btn btn-primary btn-block" type="submit">Find cabs</button></form>
<form id="bikeForm" class="hidden" novalidate><div class="field"><label for="kCity">City</label><select id="kCity"></select></div><div class="form-grid"><div class="field"><label for="kDate">Pickup date</label><input type="date" id="kDate"></div>
<div class="field"><label for="kDays">Days</label><select id="kDays"><option>1</option><option>2</option><option>3</option><option>5</option><option>7</option><option>14</option></select></div></div><div class="err" id="kErr"></div><button class="btn btn-primary btn-block" type="submit">Find bikes</button></form></div></div></section>
<section class="container section"><h2>Popular bus routes</h2><div class="grid grid-4" id="popularRoutes"></div></section>
<section class="container section"><h2>Why book on GoRoute</h2><div class="grid grid-3">
<div class="card feature"><h3><span class="ico">💺</span>Pick your exact seat</h3><p class="muted">See the live seat map, choose your boarding point and get a ticket with a code.</p></div>
<div class="card feature"><h3><span class="ico">🧾</span>Fares shown upfront</h3><p class="muted">City and outstation cab fares are calculated before you book. Tolls are the only extra.</p></div>
<div class="card feature"><h3><span class="ico">↩️</span>Cancel in one tap</h3><p class="muted">Cancel from My bookings and get the refund in your wallet straight away.</p></div></div></section>
<section class="container section"><h2>How it works</h2><ol class="steps"><li><b>Search</b><br><span class="muted">Choose bus, cab or bike and enter your trip.</span></li><li><b>Select</b><br><span class="muted">Compare options, filter and pick the one you like.</span></li><li><b>Pay and go</b><br><span class="muted">Apply a coupon, pay and keep your ticket in My bookings.</span></li></ol></section>
<section class="container section"><div class="card row spread"><div><h3 style="margin:0">Save on your first trip</h3><p class="muted" style="margin:.3rem 0 0">Use FIRST100 for ₹100 off. More codes are on the offers page.</p></div><a class="btn btn-green" href="offers.html">See all offers</a></div></section>
<section class="container section"><h2>Rent a bike in your city</h2><div class="chips" id="cityChips"></div></section></main>""", ["home"])

page("buses.html", "Bus tickets", "buses", "Search and book intercity bus tickets.", head("Bus tickets", """<form id="busSearch" class="inline-form" novalidate>
<div class="field"><label for="sFrom">From</label><select id="sFrom"></select></div><div class="field"><label for="sTo">To</label><select id="sTo"></select></div><div class="field"><label for="sDate">Date</label><input type="date" id="sDate"></div>
<div class="row"><button class="icon-btn" id="sSwap" type="button" aria-label="Swap cities">⇄</button><button class="btn btn-primary" type="submit">Search</button></div></form><div class="err" id="sErr" style="color:#ffd7d3"></div>""") + """
<main class="container results-layout"><aside class="filters card" aria-label="Filters"><div class="row spread"><h3 style="margin:0">Filters</h3><button class="btn btn-ghost btn-sm" id="fReset" type="button">Reset</button></div>
<div><h4>Bus type</h4><label class="opt"><input type="checkbox" data-ftype="Seater"> Seater</label><label class="opt"><input type="checkbox" data-ftype="Sleeper"> Sleeper</label><label class="opt"><input type="checkbox" data-ftype="AC Seater"> AC Seater</label><label class="opt"><input type="checkbox" data-ftype="AC Sleeper"> AC Sleeper</label><label class="opt"><input type="checkbox" data-ftype="Volvo Multi-Axle AC"> Volvo AC</label></div>
<div><h4>Departure</h4><label class="opt"><input type="checkbox" data-fband="morning"> Morning (5am–12pm)</label><label class="opt"><input type="checkbox" data-fband="afternoon"> Afternoon (12–5pm)</label><label class="opt"><input type="checkbox" data-fband="evening"> Evening (5–9pm)</label><label class="opt"><input type="checkbox" data-fband="night"> Night (9pm–5am)</label></div>
<div><h4>Max price: <span id="fPriceVal">₹0</span></h4><input type="range" id="fPrice" min="0" max="0" step="10" value="0" aria-label="Maximum price"></div>
<div class="field"><label for="fSort">Sort by</label><select id="fSort"><option value="price">Lowest price</option><option value="duration">Shortest trip</option><option value="departure">Earliest departure</option><option value="rating">Top rated</option></select></div></aside>
<section><div class="results-bar" id="resultsBar"></div><div id="results"></div></section></main>""", ["buses"])

page("cabs.html", "Cabs", "cabs", "Book city rides and outstation cabs.", head("Cabs", """<form id="cabSearch" class="inline-form wide" novalidate>
<div class="field"><label>Trip type</label><div class="seg"><label><input type="radio" name="mode" value="local" checked><span>City ride</span></label><label><input type="radio" name="mode" value="out"><span>Outstation</span></label></div></div>
<div class="field"><label for="cFrom">Pickup city</label><select id="cFrom"></select></div>
<div id="localBox" class="field"><label for="cPick">Pickup location</label><input id="cPick" placeholder="e.g. MG Road metro"></div>
<div id="outBox" class="field hidden"><label for="cTo">Drop city</label><select id="cTo"></select><label style="margin-top:.4rem"><input type="checkbox" id="cRound"> Round trip</label></div>
<div class="field"><label for="cDate">Date</label><input type="date" id="cDate"></div><div class="field"><label for="cTime">Pickup time</label><input type="time" id="cTime"></div>
<button class="btn btn-primary" type="submit">Show fares</button></form><div class="err" id="cErr" style="color:#ffd7d3"></div>""") + """
<main class="container section"><div class="card" style="margin-bottom:1.2rem" id="localExtra"><div class="form-grid"><div class="field"><label for="cDrop">Drop location</label><input id="cDrop" placeholder="e.g. Kempegowda Airport"></div>
<div class="field"><label for="cKm">Distance: <b id="kmVal">8 km</b></label><input type="range" id="cKm" min="1" max="60" value="8"></div></div><p class="small muted" style="margin:0">Used for city rides. Evening and morning peak hours add a 20% surge.</p></div>
<div id="cabResults"></div></main>""", ["cabs"])

page("bikes.html", "Bike rentals", "bikes", "Rent scooters, commuters and electric bikes.", head("Bike rentals", """<form id="bikeSearch" class="inline-form wide" novalidate>
<div class="field"><label for="kCity">City</label><select id="kCity"></select></div><div class="field"><label for="kDate">Pickup date</label><input type="date" id="kDate"></div>
<div class="field"><label for="kDur">Duration</label><input type="number" id="kDur" min="1" max="30" value="1"></div><div class="field"><label for="kUnit">Unit</label><select id="kUnit"><option value="day">Days</option><option value="hour">Hours</option></select></div>
<button class="btn btn-primary" type="submit">Find bikes</button></form><div class="err" id="kErr" style="color:#ffd7d3"></div>""") + """
<main class="container section"><div class="row spread" style="margin-bottom:1rem"><div class="chips"><button class="chip active" data-btype="" type="button">All</button><button class="chip" data-btype="Scooter" type="button">Scooters</button><button class="chip" data-btype="Commuter" type="button">Commuters</button><button class="chip" data-btype="Sports" type="button">Sports</button><button class="chip" data-btype="Cruiser" type="button">Cruisers</button><button class="chip" data-btype="Electric" type="button">Electric</button></div>
<div class="row"><input id="kText" placeholder="Search brand or model" style="width:210px" aria-label="Search bikes"><select id="kSort" style="width:auto" aria-label="Sort"><option value="price">Lowest price</option><option value="rating">Top rated</option><option value="popular">Most booked</option></select></div></div>
<div class="results-bar" id="bikeBar"></div><div id="bikeResults"></div></main>""", ["bikes"])

page("bookings.html", "My bookings", "bookings", "Your tickets, rides and rentals.", head("My bookings", "") + """
<main class="container section"><div class="dash-tabs"><button class="active" data-filter="all" type="button">All</button><button data-filter="bus" type="button">Buses</button><button data-filter="cab" type="button">Cabs</button><button data-filter="bike" type="button">Bikes</button><button data-filter="cancelled" type="button">Cancelled</button></div><div id="bookingList"></div></main>""", ["bookings"])

def auth(fn, key, title, fields, alt, extra=""):
    page(fn, title, key, title, '<main class="auth-wrap"><div class="card auth-card"><h1 style="font-size:1.8rem">%s</h1>%s<div class="err" id="authErr" role="alert"></div>%s</div></main>' % (title, fields, alt), ["auth"])
auth("login.html", "login", "Log in", """<form id="loginForm" novalidate class="grid"><div class="field"><label for="email">Email</label><input id="email" type="email" autocomplete="username" required></div>
<div class="field"><label for="password">Password</label><div class="row" style="flex-wrap:nowrap"><input id="password" type="password" autocomplete="current-password" required><button class="btn btn-ghost btn-sm" data-eye="password" type="button">Show</button></div></div>
<button class="btn btn-primary btn-block" type="submit">Log in</button></form>
<p class="small muted" style="margin-top:1rem">Try a demo account (password demo123):</p><div class="chips"><button class="chip" data-demo="rider@demo.com" type="button">Rider</button><button class="chip" data-demo="operator@demo.com" type="button">Operator</button><button class="chip" data-demo="admin@demo.com" type="button">Admin</button></div>""",
 '<p class="small" style="margin-top:1rem">New to GoRoute? <a href="signup.html">Create an account</a></p>')
auth("signup.html", "signup", "Create your account", """<form id="signupForm" novalidate class="grid"><div class="field"><label for="name">Full name</label><input id="name" autocomplete="name" required></div><div class="field"><label for="email">Email</label><input id="email" type="email" autocomplete="email" required></div>
<div class="field"><label for="password">Password</label><div class="row" style="flex-wrap:nowrap"><input id="password" type="password" autocomplete="new-password" required><button class="btn btn-ghost btn-sm" data-eye="password" type="button">Show</button></div></div>
<div class="field"><label for="confirm">Confirm password</label><input id="confirm" type="password" autocomplete="new-password" required></div>
<fieldset style="border:1.5px solid var(--rail);border-radius:6px"><legend class="small">I want to</legend><label class="pay-opt"><input type="radio" name="role" value="rider" checked> <span>Book trips (rider)</span></label><label class="pay-opt"><input type="radio" name="role" value="operator"> <span>List my cabs or bikes (operator)</span></label></fieldset>
<button class="btn btn-primary btn-block" type="submit">Create account</button></form>""", '<p class="small" style="margin-top:1rem">Already registered? <a href="login.html">Log in</a></p>')

page("dashboard.html", "Dashboard", "dashboard", "Your GoRoute dashboard.", '<main class="container section"><div id="dash"></div></main>', ["dashboard"])
page("offers.html", "Offers", "offers", "Coupons for buses, cabs and bikes.", head("Offers and coupons", "") + '<main class="container section"><div class="grid grid-2" id="couponList"></div><p class="muted" style="margin-top:1.5rem">Enter a code in the coupon box at checkout. One code per booking.</p></main>', ["offers"])
page("help.html", "Help and contact", "help", "Answers and support for GoRoute.", head("Help and contact", "") + """
<main class="container section"><div class="grid grid-2"><div class="faq"><h2>Common questions</h2>
<details><summary>How do I cancel a booking?</summary><p>Open My bookings, choose Cancel on the trip and confirm. Refunds go to your wallet: 100% for cabs, 90% for bikes and 85% for buses.</p></details>
<details><summary>How are cab fares calculated?</summary><p>City rides use a base fare plus a per-km rate, with a 20% surge at morning and evening peaks. Outstation fares use a per-km rate and a driver allowance. Tolls are extra.</p></details>
<details><summary>What do I need to rent a bike?</summary><p>A valid driving licence and a government ID. The deposit is refundable when you return the bike.</p></details>
<details><summary>How do I list my vehicle?</summary><p>Sign up as an operator, open Dashboard, then My listings. An admin approves each listing before it goes live.</p></details>
<details><summary>Are payments real?</summary><p>No. This is a demo, so payments and bookings stay in your browser.</p></details></div>
<div class="card"><h2>Contact us</h2><form id="contactForm" novalidate class="grid"><div class="field"><label for="cfName">Name</label><input id="cfName"></div><div class="field"><label for="cfEmail">Email</label><input id="cfEmail" type="email"></div>
<div class="field"><label for="cfMsg">How can we help?</label><textarea id="cfMsg" rows="5"></textarea></div><div class="err" id="cfErr"></div><button class="btn btn-green" type="submit">Send message</button></form></div></div></main>""", ["help"])
page("about.html", "About", "about", "About GoRoute.", head("About GoRoute", "") + """
<main class="container section" style="max-width:760px"><p class="lead" style="color:var(--ink)">GoRoute puts the three ways most people move around India, buses, cabs and bikes, into one booking flow.</p>
<p>The site is a static progressive web app built with plain modern JavaScript and CSS: no build step, no framework and no server. Timetables, fleets and fares come from generated datasets covering 60 cities, and your account, wallet and bookings live in your browser storage.</p>
<h2>Accounts</h2><p>Riders book and manage trips. Operators list cabs and bikes. Admins approve listings, manage users and cancel bookings.</p><a class="btn btn-green" href="signup.html">Create an account</a></main>""")
page("404.html", "Page not found", "404", "Page not found.", '<main class="container section center"><div class="big" style="font-size:3rem">🛣️</div><h1>This road does not exist</h1><p class="muted">The page you wanted was not found.</p><a class="btn btn-green" href="index.html">Back to home</a></main>')
print("pages built")
