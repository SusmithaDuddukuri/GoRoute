(function () {
  'use strict';
  const G = GoRoute, { $, $$, esc, inr } = G;
  const ICON = { Scooter: '🛵', Commuter: '🏍️', Sports: '🏍️', Cruiser: '🏍️', Adventure: '🏔️', Electric: '⚡' };
  const q = new URLSearchParams(location.search);
  const st = { city: q.get('city') || '', date: q.get('date') || G.addDays(1), days: +q.get('days') || 1, unit: 'day', all: [], type: '', sort: 'price', text: '' };
  const sCity = $('#kCity'), sDate = $('#kDate'), sDur = $('#kDur'), sUnit = $('#kUnit');
  G.fillCities(sCity, 'Select city', st.city); sDate.min = G.today(); sDate.value = st.date < G.today() ? G.addDays(1) : st.date; sDur.value = Math.min(30, Math.max(1, st.days));

  const taken = b => G.bookings().some(x => x.type === 'bike' && x.status === 'confirmed' && x.details.bikeId === b.id && x.date === st.date);
  const cost = b => st.unit === 'hour' ? b.pricePerHour * st.dur : b.pricePerDay * st.dur;
  $('#bikeSearch').onsubmit = e => {
    e.preventDefault(); const err = $('#kErr'); err.textContent = '';
    if (!sCity.value) return void (err.textContent = 'Choose the city where you want to rent.');
    const n = parseInt(sDur.value, 10); st.unit = sUnit.value; const max = st.unit === 'hour' ? 23 : 30;
    if (!(n >= 1 && n <= max)) return void (err.textContent = `Duration must be between 1 and ${max} ${st.unit}s.`);
    st.dur = n; st.city = sCity.value; st.date = sDate.value; history.replaceState(null, '', `?city=${st.city}&date=${st.date}&days=${n}`); load();
  };
  $$('[data-btype]').forEach(b => b.onclick = () => { st.type = b.dataset.btype; $$('[data-btype]').forEach(x => x.classList.toggle('active', x === b)); draw(); });
  $('#kSort').onchange = e => { st.sort = e.target.value; draw(); };
  $('#kText').oninput = e => { st.text = e.target.value.toLowerCase(); draw(); };
  function load() {
    $('#bikeResults').innerHTML = '<div class="empty muted">Loading bikes…</div>';
    G.loadData('bike', st.city, data => {
      if (!data) { $('#bikeResults').innerHTML = '<div class="empty"><div class="big">⚠️</div><h3>Could not load bikes</h3><button class="btn btn-green" id="retry" type="button">Retry</button></div>'; $('#retry').onclick = load; return; }
      const own = G.approvedListings('bike', st.city).map(l => ({ id: l.id, brand: l.brand || 'Partner', model: l.name, type: l.type, cc: l.cc || 0, fuel: l.type === 'Electric' ? 'Electric' : 'Petrol', pricePerHour: l.pricePerHour, pricePerDay: l.pricePerDay, deposit: 1000, rating: 4.6, trips: 0, helmet: true, kmLimit: 60, area: 'Partner pickup', partner: true }));
      st.all = own.concat(data.bikes); draw();
    });
  }
  function draw() {
    const sorters = { price: (a, b) => cost(a) - cost(b), rating: (a, b) => b.rating - a.rating, popular: (a, b) => b.trips - a.trips };
    let l = st.all.filter(b => (!st.type || b.type === st.type) && (!st.text || (b.brand + ' ' + b.model).toLowerCase().includes(st.text))).sort(sorters[st.sort]);
    l = l.filter(b => b.partner).concat(l.filter(b => !b.partner).slice(0, 40));
    const c = G.city(st.city);
    $('#bikeBar').innerHTML = `<div><h2 style="margin:0">Bikes in ${esc(c.name)}</h2><span class="muted">${esc(G.fmtDate(st.date))} · ${st.dur} ${st.unit}${st.dur > 1 ? 's' : ''} · showing ${l.length}</span></div>`;
    if (!l.length) { $('#bikeResults').innerHTML = '<div class="empty"><div class="big">🔍</div><h3>No bikes match</h3><p class="muted">Try another type or clear the search box.</p></div>'; return; }
    $('#bikeResults').innerHTML = `<div class="grid grid-3">${l.map(b => { const t = taken(b); return `<article class="card"><div style="font-size:2.4rem">${ICON[b.type] || '🏍️'}</div><h3 style="margin:.2rem 0">${esc(b.brand)} ${esc(b.model)}</h3>
      <div class="row small"><span class="badge">${esc(b.type)}</span>${b.partner ? '<span class="badge ok">Partner</span>' : ''}<span class="rating">★ ${b.rating}</span></div>
      <p class="small muted" style="margin:.6rem 0">${b.cc ? b.cc + ' cc · ' : ''}${esc(b.fuel)} · ${b.kmLimit} km/day included · helmet free<br>Pickup: ${esc(b.area)}</p>
      <div class="row spread"><div><div class="price-tag">${inr(cost(b))}</div><div class="small muted">${inr(b.pricePerHour)}/hr · ${inr(b.pricePerDay)}/day</div></div><button class="btn btn-green btn-sm" data-bike="${esc(b.id)}" type="button"${t ? ' disabled' : ''}>${t ? 'Booked' : 'Rent'}</button></div></article>`; }).join('')}</div>`;
    $$('[data-bike]').forEach(btn => btn.onclick = () => rent(st.all.find(b => b.id === btn.dataset.bike)));
  }
  function rent(b) {
    if (!G.requireLogin(['rider', 'operator', 'admin'])) return;
    const c = G.city(st.city), fare = cost(b), ownerId = (G.listings().find(l => l.id === b.id) || {}).ownerId;
    G.checkout({ type: 'bike', title: `${b.brand} ${b.model} in ${c.name}`, amount: fare + b.deposit, allowCash: true,
      lines: [['Bike', `${b.brand} ${b.model}`], ['Pickup', `${b.area}, ${c.name}`], ['Start date', G.fmtDate(st.date)], ['Duration', `${st.dur} ${st.unit}${st.dur > 1 ? 's' : ''}`], ['Rental', inr(fare)], ['Refundable deposit', inr(b.deposit)]],
      booking: { date: st.date, from: c.name, to: b.area, ownerId, details: { bikeId: b.id, bike: `${b.brand} ${b.model}`, bikeType: b.type, duration: st.dur, unit: st.unit, deposit: b.deposit, rental: fare } } });
  }
  if (st.city) { st.dur = st.days || 1; $('#bikeSearch').requestSubmit(); }
  else $('#bikeResults').innerHTML = '<div class="empty"><div class="big">🛵</div><h3>Pick a city to start</h3><p class="muted">Rent scooters, commuters, sports and electric bikes by the hour or by the day.</p></div>';
})();
