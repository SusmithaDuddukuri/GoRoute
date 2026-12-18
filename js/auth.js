(function () {
  'use strict';
  const G = GoRoute, { $, $$ } = G, page = document.body.dataset.page;
  const next = G.safeNext(new URLSearchParams(location.search).get('next'));
  if (G.me()) { location.replace(next); return; }
  $$('[data-eye]').forEach(b => b.onclick = () => { const i = $('#' + b.dataset.eye); i.type = i.type === 'password' ? 'text' : 'password'; b.textContent = i.type === 'password' ? 'Show' : 'Hide'; });
  const err = $('#authErr');
  if (page === 'login') {
    $$('[data-demo]').forEach(b => b.onclick = () => { $('#email').value = b.dataset.demo; $('#password').value = 'demo123'; err.textContent = ''; });
    $('#loginForm').onsubmit = e => {
      e.preventDefault(); const r = G.login($('#email').value, $('#password').value);
      if (!r.ok) return void (err.textContent = r.error);
      G.toast('Welcome back, ' + r.user.name.split(' ')[0] + '!', 'ok'); setTimeout(() => location.replace(next), 500);
    };
  } else {
    $('#signupForm').onsubmit = e => {
      e.preventDefault();
      if ($('#password').value !== $('#confirm').value) return void (err.textContent = 'Passwords do not match.');
      const r = G.signup({ name: $('#name').value, email: $('#email').value, password: $('#password').value, role: $('input[name=role]:checked').value });
      if (!r.ok) return void (err.textContent = r.error);
      G.toast('Account created. Welcome to GoRoute!', 'ok'); setTimeout(() => location.replace(next), 600);
    };
  }
})();
