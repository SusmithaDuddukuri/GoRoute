(function () {
  'use strict';
  const G = GoRoute, { $, $$, esc, inr } = G;
  const me0 = G.requireLogin(); if (!me0) return;
  const root = $('#dash'); let tab = '';
  const TABS = { rider: [['overview', 'Overview'], ['wallet', 'Wallet']], operator: [['overview', 'Overview'], ['listings', 'My listings'], ['incoming', 'Incoming bookings'], ['wallet', 'Wallet']], admin: [['overview', 'Overview'], ['users', 'Users'], ['bookings', 'All bookings'], ['approvals', 'Listing approvals']] };
  const stat = (v, l) => `<div class="stat"><b>${v}</b><span class="muted">${l}</span></div>`;
  const table = (head, rows) => `<div class="table-wrap"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.length ? rows.join('') : `<tr><td colspan="${head.length}" class="muted center">Nothing here yet.</td></tr>`}</tbody></table></div>`;
  const badge = s => `<span class="badge ${s === 'confirmed' || s === 'approved' ? 'ok' : s === 'pending' ? 'warn' : 'bad'}">${s}</span>`;
  const rev = list => list.filter(b => b.status === 'confirmed').reduce((a, b) => a + b.amount, 0);

  function draw() {
    const me = G.me(); if (!me) return void location.replace('login.html');
    const tabs = TABS[me.role]; if (!tab || !tabs.some(t => t[0] === tab)) tab = tabs[0][0];
    root.innerHTML = `<div class="row spread" style="margin-bottom:1rem"><div><h1 style="font-size:1.8rem;margin:0">Hello, ${esc(me.name.split(' ')[0])}</h1><span class="badge info">${esc(me.role)} account</span></div><a class="btn btn-primary" href="${me.role === 'operator' ? '#' : 'buses.html'}" ${me.role === 'operator' ? 'id="goAdd"' : ''}>${me.role === 'operator' ? 'Add a vehicle' : me.role === 'admin' ? 'Browse buses' : 'Book a trip'}</a></div>
      <div class="dash-tabs" role="tablist">${tabs.map(t => `<button type="button" role="tab" data-tab="${t[0]}" class="${t[0] === tab ? 'active' : ''}">${t[1]}</button>`).join('')}</div><div id="pane"></div>`;
    $$('[data-tab]', root).forEach(b => b.onclick = () => { tab = b.dataset.tab; draw(); });
    const ga = $('#goAdd'); if (ga) ga.onclick = e => { e.preventDefault(); tab = 'listings'; draw(); };
    PANES[tab](me, $('#pane'));
  }
  const bookingRows = (list, extra) => list.slice().sort((a, b) => b.createdAt - a.createdAt).map(b => `<tr><td>${esc(b.id)}</td><td>${esc(b.title)}</td><td>${esc(G.fmtDate(b.date))}</td><td>${inr(b.amount)}</td><td>${badge(b.status)}</td>${extra ? extra(b) : ''}</tr>`);

  const PANES = {
    overview(me, el) {
      if (me.role === 'admin') {
        const bs = G.bookings(), us = G.users();
        el.innerHTML = `<div class="stats">${stat(us.length, 'Users')}${stat(bs.length, 'Bookings')}${stat(inr(rev(bs)), 'Revenue')}${stat(G.listings().filter(l => l.status === 'pending').length, 'Listings awaiting approval')}</div><h3>Latest bookings</h3>${table(['ID', 'Trip', 'Date', 'Amount', 'Status'], bookingRows(bs.slice(-8)))}`; return;
      }
      if (me.role === 'operator') {
        const inc = G.bookings().filter(b => b.ownerId === me.id), ls = G.listings().filter(l => l.ownerId === me.id);
        el.innerHTML = `<div class="stats">${stat(ls.length, 'Vehicles listed')}${stat(inc.filter(b => b.status === 'confirmed').length, 'Active bookings')}${stat(inr(rev(inc)), 'Earnings')}${stat(inr(me.wallet), 'Wallet')}</div><p class="muted">New listings go live after an admin approves them. Manage them in <b>My listings</b>.</p>`; return;
      }
      const bs = G.bookings().filter(b => b.userId === me.id), up = bs.filter(b => b.status === 'confirmed' && b.date >= G.today());
      el.innerHTML = `<div class="stats">${stat(bs.length, 'Total bookings')}${stat(up.length, 'Upcoming trips')}${stat(inr(rev(bs)), 'Spent so far')}${stat(inr(me.wallet), 'Wallet balance')}</div>
        <div class="grid grid-3" style="margin-bottom:1.5rem"><a class="card route-card" href="buses.html"><b>🚌 Book a bus</b><div class="muted small">Intercity seats</div></a><a class="card route-card" href="cabs.html"><b>🚖 Book a cab</b><div class="muted small">City &amp; outstation</div></a><a class="card route-card" href="bikes.html"><b>🛵 Rent a bike</b><div class="muted small">Hourly or daily</div></a></div>
        <div class="row spread"><h3>Upcoming trips</h3><a href="bookings.html">All bookings</a></div>${table(['ID', 'Trip', 'Date', 'Amount', 'Status'], bookingRows(up.slice(0, 6)))}`;
    },
    wallet(me, el) {
      const tx = G.txns(me.id).slice(0, 10);
      el.innerHTML = `<div class="grid grid-2"><div class="card"><h3>Wallet balance</h3><div class="price-tag" style="font-size:2.2rem">${inr(me.wallet)}</div><p class="muted small">Add money to pay faster and receive refunds instantly.</p>
        <div class="row" style="margin-bottom:.7rem">${[200, 500, 1000, 2000].map(a => `<button class="btn btn-ghost btn-sm" data-add="${a}" type="button">+ ${inr(a)}</button>`).join('')}</div>
        <div class="row"><input id="amt" type="number" min="50" max="20000" placeholder="Other amount" style="flex:1" aria-label="Amount"><button class="btn btn-green" id="addBtn" type="button">Add money</button></div><div class="err" id="wErr"></div></div>
        <div><h3>Recent transactions</h3>${table(['When', 'Details', 'Amount'], tx.map(t => `<tr><td>${new Date(t.ts).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</td><td>${esc(t.text)}</td><td style="color:${t.amount < 0 ? 'var(--alert)' : 'var(--ok)'}">${t.amount < 0 ? '−' : '+'}${inr(Math.abs(t.amount))}</td></tr>`))}</div></div>`;
      const add = n => { n = Math.round(+n); if (!(n >= 50 && n <= 20000)) return void ($('#wErr', el).textContent = 'Enter an amount between ₹50 and ₹20,000.'); G.updateUser(me.id, { wallet: me.wallet + n }); G.txn(me.id, n, 'Added money'); G.toast(inr(n) + ' added to your wallet.', 'ok'); draw(); G.renderNav(); };
      $$('[data-add]', el).forEach(b => b.onclick = () => add(b.dataset.add)); $('#addBtn', el).onclick = () => add($('#amt', el).value);
    },
    listings(me, el) {
      const ls = G.listings().filter(l => l.ownerId === me.id);
      el.innerHTML = `<div class="card" style="margin-bottom:1.2rem"><h3>List a vehicle</h3><form id="lf" class="form-grid" novalidate>
        <div class="field"><label for="lk">Vehicle kind</label><select id="lk"><option value="cab">Cab</option><option value="bike">Bike</option></select></div>
        <div class="field"><label for="lc">City</label><select id="lc"></select></div><div class="field"><label for="ln">Model name</label><input id="ln" placeholder="e.g. Maruti Dzire"></div>
        <div class="field"><label for="lt">Type</label><select id="lt"></select></div><div class="field" id="plateF"><label for="lp">Number plate</label><input id="lp" placeholder="KA 01 AB 1234"></div>
        <div class="field hidden" id="hrF"><label for="lh">Price per hour (₹)</label><input id="lh" type="number" min="10"></div><div class="field hidden" id="dyF"><label for="ld">Price per day (₹)</label><input id="ld" type="number" min="100"></div>
        <div class="field" style="align-self:end"><button class="btn btn-green btn-block" type="submit">Submit for approval</button></div></form><div class="err" id="lErr"></div></div>
        <h3>Your listings</h3>${table(['Vehicle', 'City', 'Kind', 'Status', ''], ls.map(l => `<tr><td>${esc(l.name)} <span class="muted small">${esc(l.type)}</span></td><td>${esc((G.city(l.city) || {}).name)}</td><td>${l.kind}</td><td>${badge(l.status)}</td><td><button class="btn btn-ghost btn-sm" data-del="${l.id}" type="button">Remove</button></td></tr>`))}`;
      G.fillCities($('#lc', el), 'Select city'); const kind = $('#lk', el), type = $('#lt', el);
      const sync = () => { const cab = kind.value === 'cab'; type.innerHTML = (cab ? ['Mini', 'Sedan', 'SUV', 'Premium'] : ['Scooter', 'Commuter', 'Sports', 'Cruiser', 'Electric']).map(x => `<option>${x}</option>`).join(''); $('#plateF', el).classList.toggle('hidden', !cab); $('#hrF', el).classList.toggle('hidden', cab); $('#dyF', el).classList.toggle('hidden', cab); };
      kind.onchange = sync; sync();
      $('#lf', el).onsubmit = e => {
        e.preventDefault(); const err = $('#lErr', el), cab = kind.value === 'cab', name = $('#ln', el).value.trim(), city = $('#lc', el).value;
        if (!city) return void (err.textContent = 'Select the city for this vehicle.'); if (name.length < 3) return void (err.textContent = 'Enter the vehicle model name.');
        const l = { id: G.uid('L'), ownerId: me.id, ownerName: me.name, kind: kind.value, city, name, type: type.value, status: 'pending', created: Date.now() };
        if (cab) { l.plate = $('#lp', el).value.trim().toUpperCase(); if (l.plate.length < 6) return void (err.textContent = 'Enter a valid number plate.'); }
        else { l.pricePerHour = +$('#lh', el).value; l.pricePerDay = +$('#ld', el).value; if (!(l.pricePerHour >= 10 && l.pricePerDay >= 100)) return void (err.textContent = 'Enter hourly and daily prices.'); }
        G.saveListings(G.listings().concat(l)); G.toast('Listing submitted. An admin will review it.', 'ok'); draw();
      };
      $$('[data-del]', el).forEach(b => b.onclick = () => { G.saveListings(G.listings().filter(l => l.id !== b.dataset.del)); G.toast('Listing removed.', 'ok'); draw(); });
    },
    incoming(me, el) { el.innerHTML = table(['ID', 'Trip', 'Date', 'Amount', 'Status', 'Customer'], bookingRows(G.bookings().filter(b => b.ownerId === me.id), b => `<td>${esc(b.userName)}</td>`)); },
    users(me, el) {
      el.innerHTML = table(['Name', 'Email', 'Role', 'Bookings', 'Status', ''], G.users().map(u => `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${esc(u.role)}</td><td>${G.bookings().filter(b => b.userId === u.id).length}</td><td>${u.banned ? '<span class="badge bad">suspended</span>' : '<span class="badge ok">active</span>'}</td><td>${u.id === me.id ? '<span class="muted small">You</span>' : `<button class="btn btn-ghost btn-sm" data-ban="${u.id}" type="button">${u.banned ? 'Reinstate' : 'Suspend'}</button>`}</td></tr>`));
      $$('[data-ban]', el).forEach(b => b.onclick = () => { const u = G.users().find(x => x.id === b.dataset.ban); G.updateUser(u.id, { banned: !u.banned }); G.toast(u.name + (u.banned ? ' reinstated.' : ' suspended.'), 'ok'); draw(); });
    },
    bookings(me, el) {
      el.innerHTML = table(['ID', 'Trip', 'Date', 'Amount', 'Status', 'Customer', ''], bookingRows(G.bookings(), b => `<td>${esc(b.userName)}</td><td>${b.status === 'confirmed' ? `<button class="btn btn-danger btn-sm" data-cx="${b.id}" type="button">Cancel</button>` : ''}</td>`));
      $$('[data-cx]', el).forEach(b => b.onclick = () => { const r = G.cancelBooking(b.dataset.cx); G.toast(r.ok ? 'Cancelled and refunded ' + inr(r.refund) : r.error, r.ok ? 'ok' : 'bad'); draw(); });
    },
    approvals(me, el) {
      el.innerHTML = table(['Vehicle', 'Owner', 'City', 'Kind', 'Status', ''], G.listings().map(l => `<tr><td>${esc(l.name)} <span class="muted small">${esc(l.type)}</span></td><td>${esc(l.ownerName)}</td><td>${esc((G.city(l.city) || {}).name)}</td><td>${l.kind}</td><td>${badge(l.status)}</td><td>${l.status === 'pending' ? `<button class="btn btn-green btn-sm" data-ap="${l.id}" type="button">Approve</button> <button class="btn btn-danger btn-sm" data-rj="${l.id}" type="button">Reject</button>` : ''}</td></tr>`));
      const set = (id, s) => { const all = G.listings(); all.find(l => l.id === id).status = s; G.saveListings(all); G.toast('Listing ' + s + '.', 'ok'); draw(); };
      $$('[data-ap]', el).forEach(b => b.onclick = () => set(b.dataset.ap, 'approved')); $$('[data-rj]', el).forEach(b => b.onclick = () => set(b.dataset.rj, 'rejected'));
    },
  };
  draw();
})();
