(function () {
  'use strict';
  const G = GoRoute, { $, $$, esc, inr } = G;
  const tabs = $$('.tab'), panels = { bus: $('#busForm'), cab: $('#cabForm'), bike: $('#bikeForm') };
  const show = k => { if (!panels[k]) k = 'bus'; tabs.forEach(t => { const on = t.dataset.tab === k; t.classList.toggle('active', on); t.setAttribute('aria-selected', on); }); Object.keys(panels).forEach(p => panels[p].classList.toggle('hidden', p !== k)); };
  tabs.forEach(t => t.onclick = () => { show(t.dataset.tab); history.replaceState(null, '', '#' + t.dataset.tab); });
  show(location.hash.slice(1));
  addEventListener('hashchange', () => show(location.hash.slice(1)));

  G.fillCities($('#bFrom'), 'From city', 'delhi'); G.fillCities($('#bTo'), 'To city', 'jaipur');
  G.fillCities($('#cFrom'), 'Pickup city', 'bengaluru'); G.fillCities($('#cTo'), null); $('#cTo').insertAdjacentHTML('afterbegin', '<option value="">Local ride (within the city)</option>'); $('#cTo').value = '';
  G.fillCities($('#kCity'), 'Select city', 'goa');
  ['bDate', 'cDate', 'kDate'].forEach(id => { const e = $('#' + id); e.min = G.today(); e.value = G.addDays(1); });

  $('#bSwap').onclick = () => { const a = $('#bFrom'), b = $('#bTo'); [a.value, b.value] = [b.value, a.value]; };
  $('#busForm').onsubmit = e => {
    e.preventDefault(); const f = $('#bFrom').value, t = $('#bTo').value, err = $('#bErr');
    if (!f || !t) return void (err.textContent = 'Choose both a starting city and a destination.');
    if (f === t) return void (err.textContent = 'Origin and destination must be different cities.');
    location.href = `buses.html?from=${f}&to=${t}&date=${$('#bDate').value}`;
  };
  $('#cabForm').onsubmit = e => {
    e.preventDefault(); const f = $('#cFrom').value, t = $('#cTo').value, err = $('#cErr');
    if (!f) return void (err.textContent = 'Choose a pickup city.');
    if (f === t) return void (err.textContent = 'Pickup and drop cities must be different for outstation trips.');
    location.href = `cabs.html?from=${f}${t ? '&to=' + t : ''}&date=${$('#cDate').value}`;
  };
  $('#bikeForm').onsubmit = e => {
    e.preventDefault(); const c = $('#kCity').value;
    if (!c) return void ($('#kErr').textContent = 'Choose the city where you want to rent.');
    location.href = `bikes.html?city=${c}&date=${$('#kDate').value}&days=${$('#kDays').value}`;
  };

  const popular = [['delhi', 'jaipur'], ['mumbai', 'pune'], ['bengaluru', 'chennai'], ['hyderabad', 'vijayawada'], ['chennai', 'puducherry'], ['ahmedabad', 'surat'], ['kolkata', 'bhubaneswar'], ['pune', 'goa']];
  const pr = $('#popularRoutes'), date = G.addDays(1);
  pr.innerHTML = popular.map(([a, b]) => `<a class="card route-card" href="buses.html?from=${a}&to=${b}&date=${date}"><b>${esc(G.city(a).name)} → ${esc(G.city(b).name)}</b><div class="muted small">${G.dist(a, b)} km · multiple departures daily</div><div class="price">from ${inr(Math.round(G.dist(a, b) * 1.05 / 10) * 10 + 30)}</div></a>`).join('');
  $('#cityChips').innerHTML = G.cities().map(c => `<a class="chip" href="bikes.html?city=${c.slug}&date=${date}&days=1">${esc(c.name)}</a>`).join('');
  $('#statCities').textContent = G.cities().length; $('#statRoutes').textContent = (G.cities().length * (G.cities().length - 1)).toLocaleString('en-IN');
})();
