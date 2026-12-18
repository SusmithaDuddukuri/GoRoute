(function () {
  'use strict';
  const G = GoRoute, { $, $$, esc } = G;
  $('#couponList').innerHTML = Object.entries(G.COUPONS).map(([code, c]) => `<div class="coupon"><div style="flex:1"><code>${esc(code)}</code><p style="margin:.5rem 0 0">${esc(c.text)}</p>${c.min ? `<span class="small muted">Minimum booking ${G.inr(c.min)}</span>` : ''}</div><button class="btn btn-ghost btn-sm" data-copy="${esc(code)}" type="button">Copy</button></div>`).join('');
  $$('[data-copy]').forEach(b => b.onclick = () => {
    const done = () => G.toast('Code ' + b.dataset.copy + ' copied. Paste it at checkout.', 'ok');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(b.dataset.copy).then(done, done); else done();
  });
})();
