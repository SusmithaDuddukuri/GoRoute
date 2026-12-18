(function () {
  'use strict';
  const G = GoRoute, { $, $$, esc, inr } = G;
  const TYPES = {
    Auto: { icon: '🛺', base: 30, perKm: 14, out: 0, note: 'City only' }, Mini: { icon: '🚗', base: 50, perKm: 12, out: 11, note: 'Hatchback' },
    Sedan: { icon: '🚙', base: 70, perKm: 15, out: 13, note: 'Comfort' }, SUV: { icon: '🚐', base: 110, perKm: 19, out: 17, note: 'Up to 6 seats' }, Premium: { icon: '🏎️', base: 150, perKm: 26, out: 22, note: 'Top rated cars' },
  };
  const q = new URLSearchParams(location.search);
  const st = { mode: q.get('to') ? 'out' : 'local', from: q.get('from') || '', to: q.get('to') || '', date: q.get('date') || G.addDays(1), type: '', km: 0, fares: {}, drivers: [] };
  const mode = $$('input[name=mode]'), fFrom = $('#cFrom'), fTo = $('#cTo'), fDate = $('#cDate'), fTime = $('#cTime'), fKm = $('#cKm'), fRound = $('#cRound');
  G.fillCities(fFrom, 'Pickup city', st.from); G.fillCities(fTo, 'Drop city', st.to);
  fDate.min = G.today(); fDate.value = st.date < G.today() ? G.addDays(1) : st.date; fTime.value = '09:00';
  mode.forEach(r => { r.checked = r.value === st.mode; r.onchange = sync; });
  fKm.oninput = () => { $('#kmVal').textContent = fKm.value + ' km'; };
  function sync() {
    st.mode = $('input[name=mode]:checked').value;
    $('#localBox').classList.toggle('hidden', st.mode !== 'local'); $('#localExtra').classList.toggle('hidden', st.mode !== 'local'); $('#outBox').classList.toggle('hidden', st.mode !== 'out');
  }
  sync();

  function fare(type) {
    const t = TYPES[type], h = +fTime.value.slice(0, 2), peak = (h >= 8 && h < 11) || (h >= 17 && h < 21);
    if (st.mode === 'local') return Math.round((t.base + t.perKm * st.km) * (peak ? 1.2 : 1));
    if (!t.out) return null;
    const days = fRound.checked ? 2 : 1; return Math.round(st.km * (fRound.checked ? 2 : 1) * t.out + 250 * days);
  }
  $('#cabSearch').onsubmit = e => {
    e.preventDefault(); const err = $('#cErr'); err.textContent = '';
    if (!fFrom.value) return void (err.textContent = 'Choose a pickup city.');
    st.from = fFrom.value; st.date = fDate.value;
    if (st.mode === 'out') {
      if (!fTo.value) return void (err.textContent = 'Choose a drop city for the outstation trip.');
      if (fTo.value === fFrom.value) return void (err.textContent = 'Pickup and drop cities must be different.');
      st.to = fTo.value; st.km = G.dist(st.from, st.to);
    } else {
      st.to = ''; st.km = +fKm.value;
      if (!$('#cPick').value.trim() || !$('#cDrop').value.trim()) return void (err.textContent = 'Enter pickup and drop locations.');
    }
    st.type = ''; load();
  };
  function load() {
    $('#cabResults').innerHTML = '<div class="empty muted">Finding drivers…</div>';
    G.loadData('cab', st.from, data => {
      if (!data) { $('#cabResults').innerHTML = '<div class="empty"><div class="big">⚠️</div><h3>Could not load drivers</h3><button class="btn btn-green" id="retry" type="button">Retry</button></div>'; $('#retry').onclick = load; return; }
      const own = G.approvedListings('cab', st.from).map(l => ({ id: l.id, driver: l.ownerName, vehicle: l.name, type: l.type, plate: l.plate, rating: 4.6, trips: 0, etaMin: 6, seats: TYPES[l.type] && l.type === 'SUV' ? 6 : 4, ac: true, area: 'Nearby', partner: true }));
      st.drivers = own.concat(data.drivers); draw();
    });
  }
  function draw() {
    const mins = st.mode === 'out' ? Math.round(st.km / 55 * 60) : Math.round(st.km / 28 * 60 + 5), c1 = G.city(st.from), c2 = G.city(st.to);
    const cards = Object.keys(TYPES).map(k => { const f = fare(k), off = f == null; return `<button type="button" class="type-card ${st.type === k ? 'sel' : ''}" data-type="${k}" ${off ? 'disabled' : ''}><div class="ico">${TYPES[k].icon}</div><b>${k}</b><div class="small muted">${off ? 'Not for outstation' : TYPES[k].note}</div><div class="fare">${off ? '-' : inr(f)}</div></button>`; }).join('');
    let list = '';
    if (st.type) {
      const ds = st.drivers.filter(x => x.type === st.type).sort((a, b) => (b.partner ? 1 : 0) - (a.partner ? 1 : 0) || a.etaMin - b.etaMin).slice(0, 12);
      list = `<h3 style="margin-top:1.4rem">${ds.length} ${esc(st.type)} drivers near ${esc(c1.name)}</h3>` + (ds.length ? ds.map(x => `<article class="card result" style="grid-template-columns:1.4fr 1fr auto"><div><b>${esc(x.driver)}</b> ${x.partner ? '<span class="badge ok">Partner</span>' : ''}<div class="small muted">${esc(x.vehicle)} · ${esc(x.plate)}</div><div class="row small"><span class="rating">★ ${x.rating}</span>${x.trips ? `<span class="muted">${x.trips.toLocaleString('en-IN')} trips</span>` : ''}</div></div>
        <div class="small"><div>Arrives in <b>${x.etaMin} min</b></div><div class="muted">${x.seats} seats · ${x.ac ? 'AC' : 'Non-AC'} · ${esc(x.area)}</div></div>
        <div class="right"><div class="price-tag">${inr(fare(st.type))}</div><button class="btn btn-green btn-sm" data-drv="${esc(x.id)}" type="button">Book</button></div></article>`).join('') : '<div class="empty">No drivers available right now. Try another type.</div>');
    }
    $('#cabResults').innerHTML = `<div class="results-bar"><div><h2 style="margin:0">${st.mode === 'out' ? `${esc(c1.name)} → ${esc(c2.name)}` : `Ride in ${esc(c1.name)}`}</h2><span class="muted">${st.km} km · about ${G.fmtDur(mins)} · ${esc(G.fmtDate(st.date))}${st.mode === 'out' ? ' · tolls extra' : ''}</span></div></div><div class="type-cards">${cards}</div>${st.type ? list : '<p class="muted">Pick a cab type to see drivers nearby.</p>'}`;
    $$('.type-card:not([disabled])', $('#cabResults')).forEach(b => b.onclick = () => { st.type = b.dataset.type; draw(); });
    $$('[data-drv]').forEach(b => b.onclick = () => book(st.drivers.find(x => x.id === b.dataset.drv)));
  }
  function book(x) {
    if (!G.requireLogin(['rider', 'operator', 'admin'])) return;
    const f = fare(st.type), c1 = G.city(st.from), c2 = G.city(st.to), pick = st.mode === 'local' ? $('#cPick').value.trim() : c1.name, drop = st.mode === 'local' ? $('#cDrop').value.trim() : c2.name;
    const ownerId = (G.listings().find(l => l.id === x.id) || {}).ownerId;
    G.checkout({ type: 'cab', title: `${st.type} with ${x.driver}`, amount: f, allowCash: true,
      lines: [['Pickup', pick], ['Drop', drop], ['When', `${G.fmtDate(st.date)}, ${fTime.value}`], ['Cab', `${x.vehicle} (${x.plate})`], ['Distance', st.km + ' km'], ['Trip', st.mode === 'out' ? (fRound.checked ? 'Outstation round trip' : 'Outstation one way') : 'City ride']],
      booking: { date: st.date, from: pick, to: drop, ownerId, details: { driver: x.driver, vehicle: x.vehicle, plate: x.plate, cabType: st.type, km: st.km, time: fTime.value, mode: st.mode, round: st.mode === 'out' && fRound.checked } } });
  }
  if (st.from && (st.mode === 'local' ? false : st.to)) { $('#cabSearch').requestSubmit(); }
  else if (st.from && st.mode === 'local') { $('#cPick').value = G.city(st.from) ? G.city(st.from).name + ' Railway Station' : ''; $('#cDrop').value = G.city(st.from) ? G.city(st.from).name + ' Airport' : ''; $('#cabSearch').requestSubmit(); }
  else $('#cabResults').innerHTML = '<div class="empty"><div class="big">🚖</div><h3>Plan your ride</h3><p class="muted">Choose a city ride or an outstation trip to compare fares and find a driver.</p></div>';
})();
