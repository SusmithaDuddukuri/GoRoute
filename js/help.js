(function () {
  'use strict';
  const G = GoRoute, { $ } = G, f = $('#contactForm');
  if (f) f.onsubmit = e => {
    e.preventDefault(); const err = $('#cfErr'), name = $('#cfName').value.trim(), email = $('#cfEmail').value.trim(), msg = $('#cfMsg').value.trim();
    if (name.length < 2) return void (err.textContent = 'Enter your name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return void (err.textContent = 'Enter a valid email address.');
    if (msg.length < 10) return void (err.textContent = 'Tell us a bit more (at least 10 characters).');
    G.store.set('messages', G.store.get('messages', []).concat({ name, email, msg, ts: Date.now() }));
    err.textContent = ''; f.reset(); G.toast('Message sent. We reply within one working day.', 'ok');
  };
})();
