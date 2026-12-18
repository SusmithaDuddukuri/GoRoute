/* GoRoute core: storage, auth, navigation, modal, toast, coupons, checkout. */
(function (w, d) {
  'use strict';
  const G = (w.GoRoute = {});
  const $ = (s, r = d) => r.querySelector(s);
  const $$ = (s, r = d) => Array.from(r.querySelectorAll(s));
  Object.assign(G, { $, $$ });

  G.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  G.inr = n => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
  G.uid = p => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  G.hash = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  G.fmtDur = m => Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'm';

  /* ---------- dates ---------- */
  const iso = dt => dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
  G.today = () => iso(new Date());
  G.addDays = (n, from) => { const x = from ? new Date(from + 'T00:00:00') : new Date(); x.setDate(x.getDate() + n); return iso(x); };
  G.fmtDate = s => { if (!s) return ''; const x = new Date(s + 'T00:00:00'); return isNaN(x) ? s : x.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); };

  /* ---------- storage (safe wrapper) ---------- */
  const mem = {};
  G.store = {
    get(k, f) { try { const v = w.localStorage.getItem('gr_' + k); return v == null ? f : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : f; } },
    set(k, v) { mem[k] = v; try { w.localStorage.setItem('gr_' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
  };
  const S = G.store;

  /* ---------- cities ---------- */
  G.cities = () => w.CITIES || [];
  G.city = slug => G.cities().find(c => c.slug === slug);
  G.fillCities = (sel, placeholder, value) => {
    sel.innerHTML = (placeholder != null ? `<option value="">${G.esc(placeholder)}</option>` : '') +
      G.cities().map(c => `<option value="${c.slug}">${G.esc(c.name)}, ${G.esc(c.state)}</option>`).join('');
    if (value) sel.value = value;
  };
  G.dist = (a, b) => {
    const A = G.city(a), B = G.city(b); if (!A || !B) return 0;
    const r = x => x * Math.PI / 180, dp = r(B.lat - A.lat), dl = r(B.lng - A.lng);
    const h = Math.sin(dp / 2) ** 2 + Math.cos(r(A.lat)) * Math.cos(r(B.lat)) * Math.sin(dl / 2) ** 2;
    return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * 1.22);
  };
  G.loadData = (kind, slug, cb) => {
    const key = kind + '/' + slug; w.GR_DATA = w.GR_DATA || {};
    if (w.GR_DATA[key]) return cb(w.GR_DATA[key]);
    const s = d.createElement('script'); s.src = 'data/' + key + '.js';
    s.onload = () => cb(w.GR_DATA[key] || null); s.onerror = () => cb(null); d.head.appendChild(s);
  };

  /* ---------- users & auth ---------- */
  const SEED = [
    { id: 'u_demo_rider', name: 'Riya Sharma', email: 'rider@demo.com', password: 'demo123', role: 'rider', wallet: 5000 },
    { id: 'u_demo_op', name: 'Sai Travels', email: 'operator@demo.com', password: 'demo123', role: 'operator', wallet: 0 },
    { id: 'u_demo_admin', name: 'GoRoute Admin', email: 'admin@demo.com', password: 'demo123', role: 'admin', wallet: 0 },
  ];
  if (!S.get('seeded')) { S.set('users', SEED.map(u => Object.assign({ created: Date.now(), banned: false }, u))); S.set('seeded', 1); }
  G.users = () => S.get('users', []);
  G.saveUsers = u => S.set('users', u);
  G.me = () => { const id = S.get('session', null); const u = G.users().find(x => x.id === id); return u && !u.banned ? u : null; };
  G.updateUser = (id, patch) => { const us = G.users(); const u = us.find(x => x.id === id); if (u) { Object.assign(u, patch); G.saveUsers(us); } return u; };
  G.login = (email, password) => {
    const u = G.users().find(x => x.email.toLowerCase() === String(email).trim().toLowerCase());
    if (!u || u.password !== password) return { ok: false, error: 'Email or password is incorrect.' };
    if (u.banned) return { ok: false, error: 'This account is suspended. Contact support.' };
    S.set('session', u.id); return { ok: true, user: u };
  };
  G.signup = ({ name, email, password, role }) => {
    name = String(name || '').trim(); email = String(email || '').trim().toLowerCase();
    if (name.length < 2) return { ok: false, error: 'Enter your full name.' };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, error: 'Enter a valid email address.' };
    if (String(password || '').length < 6) return { ok: false, error: 'Password needs at least 6 characters.' };
    if (G.users().some(u => u.email === email)) return { ok: false, error: 'An account with this email already exists. Log in instead.' };
    const u = { id: G.uid('u'), name, email, password, role: role === 'operator' ? 'operator' : 'rider', wallet: role === 'operator' ? 0 : 500, created: Date.now(), banned: false };
    G.saveUsers(G.users().concat(u)); S.set('session', u.id);
    if (u.wallet) G.txn(u.id, u.wallet, 'Welcome bonus');
    return { ok: true, user: u };
  };
  G.logout = () => { S.set('session', null); G.toast('You have been logged out.', 'ok'); setTimeout(() => { location.href = 'index.html'; }, 500); };
  G.safeNext = n => (n && /^[a-z0-9\-]+\.html(\?[\w=&%\-.]*)?$/i.test(n)) ? n : 'dashboard.html';
  G.requireLogin = roles => {
    const u = G.me();
    if (!u) { location.replace('login.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search)); return null; }
    if (roles && !roles.includes(u.role)) { G.toast('Your account cannot open that page.', 'bad'); setTimeout(() => location.replace('dashboard.html'), 700); return null; }
    return u;
  };

  /* ---------- wallet transactions ---------- */
  G.txn = (userId, amount, text) => S.set('txns', S.get('txns', []).concat({ id: G.uid('t'), userId, amount, text, ts: Date.now() }));
  G.txns = userId => S.get('txns', []).filter(t => t.userId === userId).sort((a, b) => b.ts - a.ts);

  /* ---------- bookings & listings ---------- */
  G.bookings = () => S.get('bookings', []);
  G.saveBookings = b => S.set('bookings', b);
  G.listings = () => S.get('listings', []);
  G.saveListings = l => S.set('listings', l);
  G.approvedListings = (kind, city) => G.listings().filter(l => l.kind === kind && l.city === city && l.status === 'approved');
  G.REFUND = { bus: 0.85, cab: 1, bike: 0.9 };
  G.cancelBooking = id => {
    const all = G.bookings(); const b = all.find(x => x.id === id);
    if (!b || b.status !== 'confirmed') return { ok: false, error: 'This booking cannot be cancelled.' };
    b.status = 'cancelled'; const refund = Math.round(b.amount * G.REFUND[b.type]); b.refund = refund; G.saveBookings(all);
    if (b.payMethod !== 'cash' && refund > 0) { const u = G.users().find(x => x.id === b.userId); if (u) { G.updateUser(u.id, { wallet: (u.wallet || 0) + refund }); G.txn(u.id, refund, 'Refund for ' + b.id); } }
    return { ok: true, refund };
  };

  /* ---------- toast & modal ---------- */
  G.toast = (msg, type) => {
    let box = $('#toasts'); if (!box) { box = d.createElement('div'); box.id = 'toasts'; box.setAttribute('aria-live', 'polite'); d.body.appendChild(box); }
    const t = d.createElement('div'); t.className = 'toast ' + (type || ''); t.textContent = msg; box.appendChild(t); setTimeout(() => t.remove(), 3800);
  };
  G.modal = (html, opts) => {
    const o = d.createElement('div'); o.className = 'modal-overlay';
    o.innerHTML = `<div class="modal ${opts && opts.wide ? 'wide' : ''}" role="dialog" aria-modal="true"><button class="modal-x" aria-label="Close" type="button">&times;</button><div class="modal-body">${html}</div></div>`;
    d.body.appendChild(o); d.body.classList.add('no-scroll');
    const close = () => { o.remove(); if (!$('.modal-overlay')) d.body.classList.remove('no-scroll'); d.removeEventListener('keydown', onKey); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    d.addEventListener('keydown', onKey);
    o.addEventListener('click', e => { if (e.target === o || e.target.closest('.modal-x')) close(); });
    return { el: $('.modal-body', o), close };
  };

  /* ---------- coupons ---------- */
  G.COUPONS = {
    FIRST100: { text: 'Flat ₹100 off on your first booking', kind: 'flat', value: 100, min: 300, first: true },
    BUS10: { text: '10% off bus tickets, up to ₹200', kind: 'pct', value: 10, max: 200, only: 'bus', min: 500 },
    CAB50: { text: 'Flat ₹50 off on any cab ride', kind: 'flat', value: 50, only: 'cab', min: 150 },
    BIKE15: { text: '15% off bike rentals, up to ₹300', kind: 'pct', value: 15, max: 300, only: 'bike', min: 400 },
    ROUTE20: { text: '20% off on bookings above ₹1,500, up to ₹500', kind: 'pct', value: 20, max: 500, min: 1500 },
  };
  G.applyCoupon = (code, amount, type, user) => {
    const c = G.COUPONS[String(code || '').trim().toUpperCase()];
    if (!c) return { ok: false, error: 'That coupon code is not valid.' };
    if (c.only && c.only !== type) return { ok: false, error: 'This coupon works only on ' + c.only + ' bookings.' };
    if (c.min && amount < c.min) return { ok: false, error: 'Add ' + G.inr(c.min - amount) + ' more to use this coupon.' };
    if (c.first && G.bookings().some(b => b.userId === user.id && b.status === 'confirmed')) return { ok: false, error: 'This coupon is only for your first booking.' };
    const off = c.kind === 'flat' ? c.value : Math.min(c.max || 1e9, Math.round(amount * c.value / 100));
    return { ok: true, discount: Math.min(off, amount), code: code.trim().toUpperCase() };
  };

  /* ---------- checkout ---------- */
  G.checkout = ({ type, title, lines, amount, booking, allowCash }) => {
    const user = G.requireLogin(); if (!user) return;
    let discount = 0, coupon = '';
    const m = G.modal(`
      <h2>Review &amp; pay</h2><p class="muted">${G.esc(title)}</p>
      <div id="coLines">${lines.map(l => `<div class="sumline"><span>${G.esc(l[0])}</span><span>${G.esc(l[1])}</span></div>`).join('')}</div>
      <div class="row" style="margin:.8rem 0 .2rem"><input id="coCode" placeholder="Coupon code" style="flex:1" aria-label="Coupon code"><button class="btn btn-ghost btn-sm" id="coApply" type="button">Apply</button></div>
      <div class="err" id="coMsg"></div>
      <div id="coTotals"></div>
      <h4 style="margin-top:1rem">Payment method</h4>
      <label class="pay-opt"><input type="radio" name="pm" value="wallet" checked> <span>GoRoute wallet <span class="muted">(balance ${G.inr(user.wallet)})</span></span></label>
      <label class="pay-opt"><input type="radio" name="pm" value="upi"> <span>UPI</span></label>
      <label class="pay-opt"><input type="radio" name="pm" value="card"> <span>Credit / debit card</span></label>
      ${allowCash ? '<label class="pay-opt"><input type="radio" name="pm" value="cash"> <span>Pay on arrival (cash)</span></label>' : ''}
      <div id="pmUpi" class="hidden field"><label for="upiId">UPI ID</label><input id="upiId" placeholder="name@bank" autocomplete="off"></div>
      <div id="pmCard" class="hidden form-grid"><div class="field" style="grid-column:1/-1"><label for="cardNo">Card number</label><input id="cardNo" inputmode="numeric" placeholder="4111 1111 1111 1111" maxlength="23"></div>
        <div class="field"><label for="cardExp">Expiry (MM/YY)</label><input id="cardExp" placeholder="08/29" maxlength="5"></div><div class="field"><label for="cardCvv">CVV</label><input id="cardCvv" type="password" inputmode="numeric" maxlength="4" placeholder="123"></div></div>
      <div class="err" id="coErr"></div>
      <button class="btn btn-primary btn-block" id="coPay" type="button"></button>
      <p class="small muted" style="margin-top:.7rem">Demo payments only: no real money moves and no card details are stored.</p>`);
    const el = m.el, total = () => amount - discount;
    const paint = () => {
      $('#coTotals', el).innerHTML = `<div class="sumline"><span>Fare</span><span>${G.inr(amount)}</span></div>` +
        (discount ? `<div class="sumline"><span>Coupon ${G.esc(coupon)}</span><span>− ${G.inr(discount)}</span></div>` : '') +
        `<div class="sumline total"><span>Total</span><span>${G.inr(total())}</span></div>`;
      $('#coPay', el).textContent = (($('input[name=pm]:checked', el) || {}).value === 'cash' ? 'Confirm booking · ' : 'Pay ') + G.inr(total());
    };
    paint();
    $('#coApply', el).onclick = () => {
      const r = G.applyCoupon($('#coCode', el).value, amount, type, user), msg = $('#coMsg', el);
      if (!r.ok) { discount = 0; coupon = ''; msg.style.color = ''; msg.textContent = r.error; } else { discount = r.discount; coupon = r.code; msg.style.color = 'var(--ok)'; msg.textContent = 'Coupon applied. You save ' + G.inr(discount) + '.'; }
      paint();
    };
    $$('input[name=pm]', el).forEach(r => r.onchange = () => {
      $('#pmUpi', el).classList.toggle('hidden', r.value !== 'upi' || !r.checked);
      $('#pmCard', el).classList.toggle('hidden', r.value !== 'card' || !r.checked);
      $('#coErr', el).textContent = ''; paint();
    });
    $('#cardNo', el).oninput = e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim(); };
    $('#cardExp', el).oninput = e => { let v = e.target.value.replace(/\D/g, '').slice(0, 4); if (v.length > 2) v = v.slice(0, 2) + '/' + v.slice(2); e.target.value = v; };
    $('#coPay', el).onclick = ev => {
      const method = $('input[name=pm]:checked', el).value, err = $('#coErr', el); err.textContent = '';
      if (method === 'upi' && !/^[\w.\-]{2,}@[a-z]{2,}$/i.test($('#upiId', el).value.trim())) return void (err.textContent = 'Enter a valid UPI ID, like name@bank.');
      if (method === 'card') {
        const n = $('#cardNo', el).value.replace(/\s/g, ''), e = $('#cardExp', el).value, c = $('#cardCvv', el).value;
        if (!/^\d{13,19}$/.test(n)) return void (err.textContent = 'Enter a valid card number.');
        const mm = /^(\d{2})\/(\d{2})$/.exec(e); if (!mm || +mm[1] < 1 || +mm[1] > 12) return void (err.textContent = 'Enter the expiry as MM/YY.');
        if (!/^\d{3,4}$/.test(c)) return void (err.textContent = 'Enter the 3 or 4 digit CVV.');
      }
      const fresh = G.me(); if (!fresh) return void (location.href = 'login.html');
      if (method === 'wallet' && fresh.wallet < total()) return void (err.textContent = 'Wallet balance is too low. Add money from your dashboard or choose another method.');
      const btn = ev.currentTarget; btn.disabled = true; btn.textContent = 'Processing…';
      setTimeout(() => {
        if (method === 'wallet') { G.updateUser(fresh.id, { wallet: fresh.wallet - total() }); G.txn(fresh.id, -total(), 'Paid for ' + title); }
        const id = 'GR' + type[0].toUpperCase() + String(Math.floor(100000 + Math.random() * 900000));
        const rec = Object.assign({ id, userId: fresh.id, userName: fresh.name, type, title, status: 'confirmed', amount: total(), discount, coupon, payMethod: method, createdAt: Date.now() }, booking);
        G.saveBookings(G.bookings().concat(rec)); m.close(); G.toast('Booking confirmed: ' + id, 'ok');
        setTimeout(() => { location.href = 'bookings.html?new=' + id; }, 700);
      }, 800);
    };
  };

  /* ---------- nav & footer ---------- */
  G.renderNav = () => {
    const root = $('#nav-root'); if (!root) return;
    const me = G.me(), page = d.body.dataset.page || '';
    const a = (href, label, key) => `<a href="${href}" class="${page === key ? 'active' : ''}"${page === key ? ' aria-current="page"' : ''}>${label}</a>`;
    const right = me ? `<div class="user-wrap"><button class="link" id="userBtn" aria-haspopup="true" aria-expanded="false" type="button">👤 ${G.esc(me.name.split(' ')[0])} ▾</button>
        <div class="user-menu" id="userMenu"><div class="who"><b>${G.esc(me.name)}</b><br><span class="small muted">${G.esc(me.email)} · ${G.esc(me.role)}</span></div>
        <a href="dashboard.html">Dashboard</a><a href="bookings.html">My bookings</a><button type="button" id="logoutBtn">Log out</button></div></div>`
      : `${a('login.html', 'Log in', 'login')}<a href="signup.html" class="btn btn-primary btn-sm">Sign up</a>`;
    root.innerHTML = `<header class="nav"><div class="container nav-in"><a class="brand" href="index.html"><span class="mark">➜</span>GoRoute</a>
      <button class="nav-toggle" id="navToggle" aria-label="Menu" aria-expanded="false" type="button">☰</button>
      <nav class="nav-links" id="navLinks" aria-label="Main">${a('index.html', 'Home', 'home')}${a('buses.html', 'Buses', 'buses')}${a('cabs.html', 'Cabs', 'cabs')}${a('bikes.html', 'Bikes', 'bikes')}${a('offers.html', 'Offers', 'offers')}${a('help.html', 'Help', 'help')}${right}</nav></div></header>`;
    $('#navToggle').onclick = e => { const o = $('#navLinks').classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', o); };
    if (me) {
      const btn = $('#userBtn'), menu = $('#userMenu');
      btn.onclick = e => { e.stopPropagation(); const o = menu.classList.toggle('open'); btn.setAttribute('aria-expanded', o); };
      d.addEventListener('click', e => { if (!e.target.closest('.user-wrap')) menu.classList.remove('open'); });
      $('#logoutBtn').onclick = G.logout;
    }
  };
  G.renderFooter = () => {
    const f = $('#footer-root'); if (!f) return;
    f.innerHTML = `<footer class="footer"><div class="container"><div class="footer-grid">
      <div><h4>GoRoute</h4><p class="small">One app for intercity buses, city &amp; outstation cabs and bike rentals across ${G.cities().length} cities.</p></div>
      <div><h4>Book</h4><a href="buses.html">Bus tickets</a><a href="cabs.html">Cabs</a><a href="bikes.html">Bike rentals</a></div>
      <div><h4>Account</h4><a href="login.html">Log in</a><a href="signup.html">Sign up</a><a href="dashboard.html">Dashboard</a><a href="bookings.html">My bookings</a></div>
      <div><h4>Company</h4><a href="about.html">About</a><a href="offers.html">Offers</a><a href="help.html">Help &amp; contact</a></div></div>
      <p class="small center" style="margin-top:1.5rem;opacity:.8">© ${new Date().getFullYear()} GoRoute. Demo project: bookings and payments are simulated in your browser.</p></div></footer>`;
  };
  G.qr = seed => { // deterministic pseudo-QR for tickets
    let cells = '', h = G.hash(seed);
    for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) { h = Math.imul(h ^ (x * 31 + y * 17), 16777619) >>> 0; const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13); const on = finder ? (x % 14 % 6 === 0 || y % 14 % 6 === 0 || (x % 14 > 1 && x % 14 < 5 && y % 14 > 1 && y % 14 < 5)) : (h & 1); if (on) cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`; }
    return `<svg class="qr" viewBox="-1 -1 23 23" role="img" aria-label="Ticket code"><rect x="-1" y="-1" width="23" height="23" fill="#fff"/><g fill="#111">${cells}</g></svg>`;
  };

  const boot = () => { G.renderNav(); G.renderFooter(); if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {}); };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
})(window, document);
