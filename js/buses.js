(function () {
  'use strict';
  const G = GoRoute, { $, $$, esc, inr } = G;
  const q = new URLSearchParams(location.search);
  const st = { from: q.get('from') || '', to: q.get('to') || '', date: q.get('date') || G.addDays(1), list: [], types: new Set(), bands: new Set(), max: 0, sort: 'price' };
  const sFrom = $('#sFrom'), sTo = $('#sTo'), sDate = $('#sDate'), box = $('#results'), bar = $('#resultsBar');
  G.fillCities(sFrom, 'From city', st.from); G.fillCities(sTo, 'To city', st.to);
  sDate.min = G.today(); sDate.value = st.date < G.today() ? G.addDays(1) : st.date; st.date = sDate.value;

  const bookedSet = bus => {
    const s = new Set();
    for (let i = 1; i <= bus.seats; i++) if (G.hash(bus.id + st.date + i) % 100 < bus.occ) s.add(i);
    G.bookings().forEach(b => { if (b.type === 'bus' && b.status === 'confirmed' && b.details.busId === bus.id && b.date === st.date) b.details.seats.forEach(x => s.add(x)); });
    return s;
  };
  const band = t => { const h = +t.slice(0, 2); return h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 17 ? 'afternoon' : h >= 17 && h < 21 ? 'evening' : 'night'; };

  $('#sSwap').onclick = () => { [sFrom.value, sTo.value] = [sTo.value, sFrom.value]; };
  $('#busSearch').onsubmit = e => {
    e.preventDefault(); const err = $('#sErr');
    if (!sFrom.value || !sTo.value) return void (err.textContent = 'Choose both a starting city and a destination.');
    if (sFrom.value === sTo.value) return void (err.textContent = 'Origin and destination must be different cities.');
    err.textContent = ''; st.from = sFrom.value; st.to = sTo.value; st.date = sDate.value;
    history.replaceState(null, '', `?from=${st.from}&to=${st.to}&date=${st.date}`); run();
  };
  $$('[data-ftype]').forEach(c => c.onchange = () => { c.checked ? st.types.add(c.dataset.ftype) : st.types.delete(c.dataset.ftype); render(); });
  $$('[data-fband]').forEach(c => c.onchange = () => { c.checked ? st.bands.add(c.dataset.fband) : st.bands.delete(c.dataset.fband); render(); });
  $('#fPrice').oninput = e => { st.max = +e.target.value; $('#fPriceVal').textContent = inr(st.max); render(); };
  $('#fSort').onchange = e => { st.sort = e.target.value; render(); };
  $('#fReset').onclick = () => { st.types.clear(); st.bands.clear(); $$('.filters input[type=checkbox]').forEach(c => c.checked = false); $('#fPrice').value = $('#fPrice').max; st.max = +$('#fPrice').max; $('#fPriceVal').textContent = inr(st.max); render(); };

  function run() {
    if (!st.from || !st.to) { bar.innerHTML = ''; box.innerHTML = '<div class="empty"><div class="big">🚌</div><h3>Where are you headed?</h3><p class="muted">Pick a starting city, destination and date to see every bus on the route.</p></div>'; return; }
    box.innerHTML = '<div class="empty muted">Loading buses…</div>';
    G.loadData('bus', st.from, data => {
      if (!data) { box.innerHTML = '<div class="empty"><div class="big">⚠️</div><h3>Could not load timetables</h3><p class="muted">Check your connection and try again.</p><button class="btn btn-green" id="retry" type="button">Retry</button></div>'; $('#retry').onclick = run; return; }
      st.list = data[st.to] || [];
      const prices = st.list.map(b => b.price), hi = Math.max(0, ...prices), lo = Math.min(...prices);
      const r = $('#fPrice'); r.min = lo || 0; r.max = hi || 0; r.value = hi; st.max = hi; $('#fPriceVal').textContent = inr(hi);
      render();
    });
  }
  function render() {
    let l = st.list.filter(b => (!st.types.size || st.types.has(b.type)) && (!st.bands.size || st.bands.has(band(b.dep))) && (!st.max || b.price <= st.max));
    const sorters = { price: (a, b) => a.price - b.price, duration: (a, b) => a.durMin - b.durMin, departure: (a, b) => a.dep.localeCompare(b.dep), rating: (a, b) => b.rating - a.rating };
    l = l.slice().sort(sorters[st.sort]);
    const from = G.city(st.from), to = G.city(st.to);
    bar.innerHTML = `<div><h2 style="margin:0">${esc(from.name)} → ${esc(to.name)}</h2><span class="muted">${esc(G.fmtDate(st.date))} · ${G.dist(st.from, st.to)} km · ${l.length} bus${l.length === 1 ? '' : 'es'}</span></div>`;
    if (!l.length) { box.innerHTML = '<div class="empty"><div class="big">🔍</div><h3>No buses match these filters</h3><p class="muted">Clear a filter or change the date.</p><button class="btn btn-green" id="clr" type="button">Clear filters</button></div>'; $('#clr').onclick = () => $('#fReset').click(); return; }
    box.innerHTML = l.map(b => { const left = b.seats - bookedSet(b).size; return `<article class="card result">
      <div><b>${esc(b.operator)}</b><div class="row" style="margin:.3rem 0"><span class="badge">${esc(b.type)}</span><span class="rating">★ ${b.rating}</span><span class="small muted">${b.reviews.toLocaleString('en-IN')} reviews</span></div>
      <div class="chips">${b.amenities.map(a => `<span class="badge info">${esc(a)}</span>`).join('')}</div></div>
      <div class="timeline"><div><div class="t">${b.dep}</div><div class="small muted">${esc(from.name)}</div></div><div class="line"><span>${G.fmtDur(b.durMin)}</span></div><div><div class="t">${b.arr}${b.dayOffset ? `<sup class="small"> +${b.dayOffset}d</sup>` : ''}</div><div class="small muted">${esc(to.name)}</div></div></div>
      <div class="right"><div class="price-tag">${inr(b.price)}</div><div class="small ${left < 8 ? 'badge warn' : 'muted'}">${left} seats left</div><div style="margin-top:.5rem"><button class="btn btn-green btn-sm" data-bus="${esc(b.id)}" type="button"${left ? '' : ' disabled'}>${left ? 'Select seats' : 'Sold out'}</button></div></div></article>`; }).join('');
    $$('[data-bus]', box).forEach(btn => btn.onclick = () => seats(st.list.find(b => b.id === btn.dataset.bus)));
  }
  function seats(bus) {
    if (!G.requireLogin(['rider', 'operator', 'admin'])) return;
    const booked = bookedSet(bus), pick = new Set(), me = G.me(), from = G.city(st.from), to = G.city(st.to);
    let rows = '';
    for (let r = 0; r < Math.ceil(bus.seats / 4); r++) {
      const cells = [1, 2, 3, 4].map(i => r * 4 + i).filter(n => n <= bus.seats).map(n => `<button type="button" class="seat ${booked.has(n) ? 'booked' : ''}" data-seat="${n}" ${booked.has(n) ? 'disabled' : ''} aria-label="Seat ${n}${booked.has(n) ? ' booked' : ''}">${n}</button>`);
      rows += `<div class="seat-row">${cells.slice(0, 2).join('')}<span class="gap"></span>${cells.slice(2).join('')}</div>`;
    }
    const m = G.modal(`<h2>${esc(bus.operator)}</h2><p class="muted">${esc(from.name)} → ${esc(to.name)} · ${esc(G.fmtDate(st.date))} · ${bus.dep}–${bus.arr} · ${esc(bus.type)}</p>
      <div class="legend"><span><i></i>Available</span><span><i style="background:var(--signal);border-color:var(--signal-dark)"></i>Selected</span><span><i style="background:var(--rail);border-color:var(--rail)"></i>Booked</span></div>
      <div class="seatmap" aria-label="Seat map">${rows}</div>
      <div class="form-grid"><div class="field"><label for="bp">Boarding point</label><select id="bp">${bus.boarding.map(x => `<option>${esc(x)}</option>`).join('')}</select></div><div class="field"><label for="dp">Dropping point</label><select id="dp">${bus.dropping.map(x => `<option>${esc(x)}</option>`).join('')}</select></div>
      <div class="field"><label for="pn">Passenger name</label><input id="pn" value="${esc(me.name)}"></div><div class="field"><label for="ph">Mobile number</label><input id="ph" inputmode="numeric" maxlength="10" placeholder="10 digit number"></div></div>
      <div class="err" id="sErr2"></div><div class="sumline total"><span id="sSum">Select up to 6 seats</span><span id="sAmt"></span></div>
      <button class="btn btn-primary btn-block" id="sGo" type="button">Continue to payment</button>`, { wide: true });
    const el = m.el, upd = () => { const n = pick.size, fare = n * bus.price, tax = Math.round(fare * .05); $('#sSum', el).textContent = n ? `Seats ${[...pick].sort((a, b) => a - b).join(', ')}` : 'Select up to 6 seats'; $('#sAmt', el).textContent = n ? inr(fare + tax) : ''; };
    $$('.seat', el).forEach(s => { if (s.disabled) return; s.onclick = () => { const n = +s.dataset.seat; if (pick.has(n)) pick.delete(n); else { if (pick.size >= 6) return void ($('#sErr2', el).textContent = 'You can book up to 6 seats at a time.'); pick.add(n); } s.classList.toggle('sel', pick.has(n)); $('#sErr2', el).textContent = ''; upd(); }; });
    $('#sGo', el).onclick = () => {
      const err = $('#sErr2', el), name = $('#pn', el).value.trim(), ph = $('#ph', el).value.trim();
      if (!pick.size) return void (err.textContent = 'Select at least one seat.');
      if (name.length < 2) return void (err.textContent = 'Enter the passenger name.');
      if (!/^[6-9]\d{9}$/.test(ph)) return void (err.textContent = 'Enter a valid 10 digit Indian mobile number.');
      const list = [...pick].sort((a, b) => a - b), fare = list.length * bus.price, tax = Math.round(fare * .05), bp = $('#bp', el).value, dp = $('#dp', el).value;
      m.close();
      G.checkout({ type: 'bus', title: `${bus.operator}: ${from.name} to ${to.name}`, amount: fare + tax,
        lines: [['Route', `${from.name} → ${to.name}`], ['Date', G.fmtDate(st.date)], ['Departs', bus.dep], ['Seats', list.join(', ')], ['Fare', `${list.length} × ${inr(bus.price)}`], ['GST (5%)', inr(tax)]],
        booking: { date: st.date, from: from.name, to: to.name, details: { busId: bus.id, operator: bus.operator, busType: bus.type, dep: bus.dep, arr: bus.arr, seats: list, boarding: bp, dropping: dp, passenger: name, phone: ph } } });
    };
  }
  run();
})();
