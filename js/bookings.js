(function () {
  'use strict';
  const G = GoRoute, { $, $$, esc, inr } = G;
  const me = G.requireLogin(); if (!me) return;
  const ICON = { bus: '🚌', cab: '🚖', bike: '🛵' }, newId = new URLSearchParams(location.search).get('new');
  let filter = 'all';
  const mine = () => G.bookings().filter(b => b.userId === me.id).sort((a, b) => b.createdAt - a.createdAt);
  const badge = s => `<span class="badge ${s === 'confirmed' ? 'ok' : 'bad'}">${s}</span>`;
  function draw() {
    const l = mine().filter(b => filter === 'all' || b.type === filter || b.status === filter);
    $$('[data-filter]').forEach(t => t.classList.toggle('active', t.dataset.filter === filter));
    const box = $('#bookingList');
    if (!l.length) { box.innerHTML = `<div class="empty"><div class="big">🎫</div><h3>No bookings here yet</h3><p class="muted">Your tickets and rides will show up here.</p><div class="row" style="justify-content:center"><a class="btn btn-green" href="buses.html">Book a bus</a><a class="btn btn-ghost" href="cabs.html">Book a cab</a><a class="btn btn-ghost" href="bikes.html">Rent a bike</a></div></div>`; return; }
    box.innerHTML = l.map(b => `<article class="card booking" ${b.id === newId ? 'style="outline:3px solid var(--signal)"' : ''}><div class="ico">${ICON[b.type]}</div>
      <div><b>${esc(b.title)}</b> ${badge(b.status)}<div class="small muted">${esc(b.id)} · ${esc(G.fmtDate(b.date))} · ${esc(b.from)} → ${esc(b.to)}</div><div class="small">Paid ${inr(b.amount)} by ${esc(b.payMethod)}${b.refund != null ? ` · refunded ${inr(b.refund)}` : ''}</div></div>
      <div class="actions row"><button class="btn btn-ghost btn-sm" data-view="${b.id}" type="button">View ticket</button>${b.status === 'confirmed' ? `<button class="btn btn-danger btn-sm" data-cancel="${b.id}" type="button">Cancel</button>` : ''}</div></article>`).join('');
    $$('[data-view]', box).forEach(x => x.onclick = () => ticket(x.dataset.view));
    $$('[data-cancel]', box).forEach(x => x.onclick = () => cancel(x.dataset.cancel));
  }
  function cancel(id) {
    const b = G.bookings().find(x => x.id === id), pct = Math.round(G.REFUND[b.type] * 100);
    const m = G.modal(`<h2>Cancel booking?</h2><p>${esc(b.title)}<br><span class="muted">${esc(b.id)}</span></p><p>You will get <b>${inr(Math.round(b.amount * G.REFUND[b.type]))}</b> (${pct}% of ${inr(b.amount)}) back in your wallet${b.payMethod === 'cash' ? '. Cash bookings have nothing to refund' : ''}.</p><div class="row"><button class="btn btn-danger" id="yes" type="button">Yes, cancel</button><button class="btn btn-ghost" id="no" type="button">Keep booking</button></div>`);
    $('#no', m.el).onclick = m.close;
    $('#yes', m.el).onclick = () => { const r = G.cancelBooking(id); m.close(); G.toast(r.ok ? 'Booking cancelled. Refund: ' + inr(r.refund) : r.error, r.ok ? 'ok' : 'bad'); draw(); G.renderNav(); };
  }
  function ticket(id) {
    const b = G.bookings().find(x => x.id === id), dt = b.details || {}; let rows = [];
    if (b.type === 'bus') rows = [['Operator', dt.operator + ' (' + dt.busType + ')'], ['Departs', dt.dep], ['Arrives', dt.arr], ['Seats', (dt.seats || []).join(', ')], ['Boarding', dt.boarding], ['Dropping', dt.dropping], ['Passenger', dt.passenger], ['Mobile', dt.phone]];
    if (b.type === 'cab') rows = [['Driver', dt.driver], ['Cab', dt.vehicle + ' · ' + dt.plate], ['Type', dt.cabType], ['Pickup time', dt.time], ['Distance', dt.km + ' km'], ['Trip', dt.mode === 'out' ? (dt.round ? 'Outstation round trip' : 'Outstation one way') : 'City ride']];
    if (b.type === 'bike') rows = [['Bike', dt.bike], ['Duration', dt.duration + ' ' + dt.unit + (dt.duration > 1 ? 's' : '')], ['Rental', inr(dt.rental)], ['Refundable deposit', inr(dt.deposit)], ['Carry', 'Driving licence and ID']];
    const m = G.modal(`<div class="ticket">${G.qr(b.id)}<h3>${esc(b.title)}</h3><p class="small muted">${esc(b.id)} · ${badge(b.status)}</p>
      <div class="sumline"><span>Date</span><span>${esc(G.fmtDate(b.date))}</span></div><div class="sumline"><span>Route</span><span>${esc(b.from)} → ${esc(b.to)}</span></div>
      ${rows.map(r => `<div class="sumline"><span>${esc(r[0])}</span><span>${esc(r[1])}</span></div>`).join('')}<div class="sumline total"><span>Paid</span><span>${inr(b.amount)}</span></div></div>
      <div class="row no-print" style="margin-top:1rem"><button class="btn btn-green" id="prt" type="button">Print ticket</button><button class="btn btn-ghost" id="cls" type="button">Close</button></div>`);
    $('#prt', m.el).onclick = () => window.print(); $('#cls', m.el).onclick = m.close;
  }
  $$('[data-filter]').forEach(t => t.onclick = () => { filter = t.dataset.filter; draw(); });
  draw(); if (newId) G.toast('Your booking is confirmed. Have a safe trip!', 'ok');
})();
