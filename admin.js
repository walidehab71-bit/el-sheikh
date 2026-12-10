(function () {
  const $ = (s) => document.querySelector(s);
  const state = { authed: false, orders: [], filter: 'all' };
  const NAMES = { new: 'جديد', doing: 'بيتحضّر', done: 'خلص', cancel: 'ملغي' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function money(n) { return Number(n || 0) + ' ج.م'; }
  function fmtTime(iso) {
    try {
      return new Date(iso).toLocaleString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    } catch (e) { return iso; }
  }
  async function api(path, opts) {
    const r = await fetch(path, Object.assign({ credentials: 'same-origin', headers: { 'content-type': 'application/json' } }, opts || {}));
    let body = {};
    try { body = await r.json(); } catch (e) {}
    return { ok: r.ok, status: r.status, body };
  }

  function paint() {
    const list = $('#aOrders');
    const today = new Date().toDateString();
    const todays = state.orders.filter((o) => new Date(o.created_at).toDateString() === today);
    $('#sToday').textContent = todays.length;
    $('#sMoney').textContent = money(todays.reduce((s, o) => s + Number(o.total || 0), 0));
    $('#sNew').textContent = state.orders.filter((o) => o.status === 'new').length;
    const shown = state.filter === 'all' ? state.orders : state.orders.filter((o) => o.status === state.filter);
    if (!shown.length) { list.innerHTML = '<div class="acard aempty">مفيش طلبات هنا لسه</div>'; return; }
    list.innerHTML = shown.map((o) => {
      const lines = (o.items || []).map((i) =>
        `<div><span>${esc(i.qty)}× ${esc(i.label)}</span><span>${money(Number(i.price || 0) * Number(i.qty || 0))}</span></div>`).join('');
      const tel = String(o.phone || '').replace(/[^\d+]/g, '');
      return `<div class="acard ocard">
        <div class="ohead"><b>#${esc(o.order_no)} · ${esc(o.name)}</b><small class="st-${esc(o.status)}">${NAMES[o.status] || esc(o.status)}</small></div>
        <div class="ometa">${fmtTime(o.created_at)} · ${o.type === 'delivery' ? 'توصيل' : 'استلام من الفرع'}</div>
        <div class="ometa">${tel ? `<a class="ophone" href="tel:${esc(tel)}" dir="ltr">${esc(o.phone)}</a>` : 'مفيش رقم'}</div>
        ${o.address ? `<div class="ometa">${esc(o.address)}</div>` : ''}
        <div class="olines">${lines}</div>
        ${o.notes ? `<div class="ometa">ملاحظات: ${esc(o.notes)}</div>` : ''}
        <div class="ohead" style="margin-top:8px"><small>${o.delivery ? 'توصيل ' + money(o.delivery) : 'بدون توصيل'}</small><b>${money(o.total)}</b></div>
        <div class="ostat">${['new', 'doing', 'done', 'cancel'].map((s) =>
          `<button data-oid="${esc(o.id)}" data-st="${s}" class="${o.status === s ? 'on' : ''}">${NAMES[s]}</button>`).join('')}</div>
      </div>`;
    }).join('');
  }

  async function load() {
    const r = await api('/api/orders');
    if (r.status === 401) { signedOut(); return; }
    if (!r.ok) return;
    state.orders = r.body.orders || [];
    paint();
  }
  function signedOut() {
    state.authed = false;
    $('#aLogin').hidden = false;
    $('#aPanel').hidden = true;
    $('#aLogout').hidden = true;
  }
  async function boot() {
    const r = await api('/api/auth');
    if (r.body && r.body.authed) {
      state.authed = true;
      $('#aLogin').hidden = true;
      $('#aPanel').hidden = false;
      $('#aLogout').hidden = false;
      await load();
    } else signedOut();
  }

  $('#aLoginBtn').addEventListener('click', async () => {
    const err = $('#aErr');
    err.hidden = true;
    const code = $('#aCode').value.trim();
    if (!code) { err.textContent = 'اكتب الكود'; err.hidden = false; return; }
    const r = await api('/api/login', { method: 'POST', body: JSON.stringify({ code }) });
    if (!r.ok) { err.textContent = r.body.error || 'الكود غلط'; err.hidden = false; return; }
    $('#aCode').value = '';
    await boot();
  });
  $('#aLogout').addEventListener('click', async () => {
    await api('/api/logout', { method: 'POST', body: '{}' });
    signedOut();
  });
  $('#aFilters').addEventListener('click', (e) => {
    const b = e.target.closest('[data-f]');
    if (!b) return;
    state.filter = b.dataset.f;
    document.querySelectorAll('#aFilters button').forEach((x) => x.classList.toggle('on', x === b));
    paint();
  });
  $('#aOrders').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-oid]');
    if (!b) return;
    const o = state.orders.find((x) => x.id === b.dataset.oid);
    if (!o) return;
    const r = await api('/api/orders/' + o.id, { method: 'POST', body: JSON.stringify({ status: b.dataset.st }) });
    if (r.ok) { o.status = b.dataset.st; paint(); }
  });
  setInterval(() => { if (state.authed && !document.hidden) load(); }, 15000);
  document.addEventListener('visibilitychange', () => { if (state.authed && !document.hidden) load(); });
  boot();
})();
