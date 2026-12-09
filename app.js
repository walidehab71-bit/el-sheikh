'use strict';
/* EL SHEIKH - client app. Menu comes from the server; every price here is re-checked server-side. */

const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const EGP = (n) => n + ' ج.م';

const state = {
  menu: null,
  view: 'build',
  sel: {},
  cart: [],
  type: 'delivery',
  authed: false,
  orders: []
};

/* ------------------------------------------------------------ sandwich art */
const W = 148, L = 96, R = 244, CX = 170;

const ART = {
  bun: (y) => `<rect x="${L}" y="${y}" width="${W}" height="17" rx="8.5" fill="#E7AB63"/><rect x="${L}" y="${y + 10}" width="${W}" height="7" rx="3.5" fill="#D08F45"/>`,
  bunTop: (y) => `<path d="M${L} ${y + 15} q0 -35 74 -35 q74 0 74 35 z" fill="#EDB569"/>
    <path d="M${L} ${y + 15} q0 -35 74 -35 q74 0 74 35" fill="none" stroke="#D08F45" stroke-width="1.1"/>
    <g fill="#FFF3D8" opacity=".95">
      <ellipse cx="140" cy="${y - 6}" rx="3.2" ry="1.8"/><ellipse cx="160" cy="${y - 12}" rx="3.4" ry="1.9"/>
      <ellipse cx="182" cy="${y - 9}" rx="3.2" ry="1.8"/><ellipse cx="200" cy="${y - 4}" rx="3" ry="1.7"/>
      <ellipse cx="170" cy="${y - 2}" rx="3.2" ry="1.8"/><ellipse cx="128" cy="${y + 1}" rx="3" ry="1.7"/>
      <ellipse cx="212" cy="${y + 2}" rx="3" ry="1.7"/>
    </g>`,
  patty: (y) => `<rect x="${L - 4}" y="${y}" width="${W + 8}" height="14" rx="7" fill="#5B3A22"/>
    <path d="M${L + 4} ${y + 4.5} h${W - 8}" stroke="#7A5230" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
    <path d="M${L + 8} ${y + 9} h${W - 16}" stroke="#7A5230" stroke-width="1.4" stroke-linecap="round" opacity=".6"/>`,
  crispy: (y) => `<path d="M${L - 4} ${y + 14} q10 -13 22 -7 q11 6 21 -3 q10 -8 21 1 q10 9 22 0 q11 -8 21 2 q10 8 20 -1 v8 z" fill="#D9A03C"/>
    <path d="M${L - 4} ${y + 14} q10 -13 22 -7 q11 6 21 -3 q10 -8 21 1 q10 9 22 0 q11 -8 21 2 q10 8 20 -1" fill="none" stroke="#B57F26" stroke-width="1"/>`,
  grilled: (y) => `<rect x="${L - 2}" y="${y}" width="${W + 4}" height="13" rx="6" fill="#C98A4B"/>
    <g stroke="#8B5A2B" stroke-width="1.6" opacity=".7"><path d="M${L + 12} ${y + 2} l-7 9"/><path d="M${L + 34} ${y + 2} l-7 9"/><path d="M${L + 56} ${y + 2} l-7 9"/><path d="M${L + 78} ${y + 2} l-7 9"/><path d="M${L + 100} ${y + 2} l-7 9"/><path d="M${L + 122} ${y + 2} l-7 9"/></g>`,
  sausage: (y) => `<g>${[0, 1, 2, 3, 4].map((i) => `<ellipse cx="${L + 22 + i * 26}" cy="${y + 7}" rx="13" ry="7" fill="#A8412C"/><ellipse cx="${L + 22 + i * 26}" cy="${y + 6}" rx="9" ry="4.5" fill="#C4553B"/>`).join('')}</g>`,
  liver: (y) => `<g>${[0, 1, 2].map((i) => `<rect x="${L + 8 + i * 46}" y="${y + 1}" width="42" height="11" rx="5" fill="#6B3B2A"/><rect x="${L + 8 + i * 46}" y="${y + 2}" width="42" height="4" rx="2" fill="#7E4A34"/>`).join('')}</g>`,
  falafel: (y) => `<g>${[0, 1, 2].map((i) => `<circle cx="${L + 34 + i * 40}" cy="${y + 7}" r="14" fill="#7A5230"/><circle cx="${L + 34 + i * 40}" cy="${y + 7}" r="9" fill="#8B6139"/>`).join('')}</g>`,
  cheeseCheddar: (y) => `<path d="M${L - 6} ${y} h${W + 12} v5 q-9 13 -18 2 q-9 -11 -18 3 q-9 13 -18 1 q-9 -12 -18 2 q-9 13 -18 1 q-9 -11 -18 2 q-9 12 -18 -1 v-15 z" fill="#F0B429" opacity=".97"/>`,
  cheeseMozz: (y) => `<path d="M${L - 6} ${y} h${W + 12} v4 q-10 11 -19 1 q-9 -10 -18 3 q-9 12 -18 0 q-9 -11 -18 2 q-9 12 -18 1 q-9 -10 -18 2 v-13 z" fill="#F8EAC0"/>`,
  cheeseRoumy: (y) => `<path d="M${L - 6} ${y} h${W + 12} v5 q-9 11 -18 1 q-9 -10 -18 3 q-9 12 -18 0 q-9 -11 -18 2 q-9 11 -18 1 v-12 z" fill="#EBCB8E"/>`,
  sauceCheese: (y) => `<path d="M${L - 2} ${y + 5} q12 -10 24 0 t24 0 t24 0 t24 0 t24 0" stroke="#F0B429" stroke-width="7" fill="none" stroke-linecap="round" opacity=".95"/>`,
  sauceSheikh: (y) => `<path d="M${L - 2} ${y + 5} q12 -10 24 0 t24 0 t24 0 t24 0 t24 0" stroke="#E07B39" stroke-width="6.5" fill="none" stroke-linecap="round"/>`,
  sauceKetchup: (y) => `<path d="M${L - 2} ${y + 5} q12 -10 24 0 t24 0 t24 0 t24 0 t24 0" stroke="#C0392B" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  sauceMayo: (y) => `<path d="M${L - 2} ${y + 5} q12 -10 24 0 t24 0 t24 0 t24 0 t24 0" stroke="#F3E3B8" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  sauceTahini: (y) => `<path d="M${L - 2} ${y + 5} q12 -10 24 0 t24 0 t24 0 t24 0 t24 0" stroke="#D9C08A" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  sauceHarissa: (y) => `<path d="M${L - 2} ${y + 5} q12 -10 24 0 t24 0 t24 0 t24 0 t24 0" stroke="#D2461F" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  sauceBbq: (y) => `<path d="M${L - 2} ${y + 5} q12 -10 24 0 t24 0 t24 0 t24 0 t24 0" stroke="#6B3A22" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  lettuce: (y) => `<path d="M${L - 8} ${y + 11} q11 -14 23 -7 q11 7 21 -2 q10 -9 21 0 q11 9 22 0 q11 -9 21 2 q10 11 21 -2 v8 z" fill="#6E9E3F"/>
    <path d="M${L - 8} ${y + 11} q11 -14 23 -7 q11 7 21 -2 q10 -9 21 0 q11 9 22 0 q11 -9 21 2 q10 11 21 -2" fill="none" stroke="#4F7A2A" stroke-width="1"/>`,
  tomato: (y) => `<g>${[0, 1, 2].map((i) => `<circle cx="${L + 26 + i * 48}" cy="${y + 7}" r="12.5" fill="#D2402F"/><circle cx="${L + 26 + i * 48}" cy="${y + 7}" r="8.5" fill="#E4574A"/>`).join('')}</g>`,
  onion: (y) => `<g fill="none" stroke="#A05FA0" stroke-width="3">${[0, 1, 2, 3].map((i) => `<ellipse cx="${L + 20 + i * 36}" cy="${y + 7}" rx="17" ry="6"/>`).join('')}</g>`,
  pickle: (y) => `<g>${[0, 1, 2, 3].map((i) => `<ellipse cx="${L + 18 + i * 38}" cy="${y + 7}" rx="15" ry="6.5" fill="#6E8B3D"/>`).join('')}</g>`,
  jalapeno: (y) => `<g>${[0, 1, 2, 3].map((i) => `<ellipse cx="${L + 26 + i * 34}" cy="${y + 7}" rx="11" ry="5" fill="#4E7B2E"/>`).join('')}</g>`,
  olive: (y) => `<g fill="#2E2A26">${[0, 1, 2, 3, 4].map((i) => `<circle cx="${L + 16 + i * 30}" cy="${y + 7}" r="6"/>`).join('')}</g>`,
  fries: (y) => `<g fill="#EFC15A">${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${L + 12 + i * 21}" y="${y}" width="9" height="15" rx="3.5"/>`).join('')}</g>`,
  egg: (y) => `<g><ellipse cx="${CX}" cy="${y + 8}" rx="40" ry="12" fill="#FFFDF4"/><circle cx="${CX}" cy="${y + 8}" r="8" fill="#F2B441"/></g>`
};

function stackSVG(keys, opt) {
  const o = opt || {};
  const list = ['bun'].concat(keys.filter((k) => k && k !== 'bun' && k !== 'bunTop'), ['bunTop']);
  const base = o.base || 196;
  const avail = o.avail || 96;
  const step = Math.min(13, avail / Math.max(1, list.length - 1));
  let out = '';
  for (let i = 0; i < list.length; i++) {
    const y = base - i * step;
    const fn = ART[list[i]] || ART.sauceSheikh;
    const hi = o.hi === i ? ' class="drop"' : '';
    out += `<g${hi}>${fn(y)}</g>`;
  }
  return out;
}

/* ------------------------------------------------------------ helpers */
function el(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; }
function money(n) { return n + ' ج.م'; }
function fmtTime(iso) {
  try {
    return new Date(iso).toLocaleString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch (e) { return iso; }
}
async function api(pathname, opts) {
  const r = await fetch(pathname, Object.assign({ credentials: 'same-origin', headers: { 'content-type': 'application/json' } }, opts || {}));
  let body = null;
  try { body = await r.json(); } catch (e) { body = null; }
  return { ok: r.ok, status: r.status, body: body || {} };
}
function showOffline(on) { $('#offline').hidden = !on; }

/* ------------------------------------------------------------ build view */
function artFor(groupId, itemId) {
  const g = state.menu.build.find((x) => x.id === groupId);
  const it = g && g.items.find((x) => x.id === itemId);
  return it ? it.art : null;
}

function buildPrice() {
  let total = 0;
  for (const g of state.menu.build) {
    const v = state.sel[g.id];
    const ids = g.multi ? (v || []) : (v ? [v] : []);
    for (const id of ids) {
      const it = g.items.find((x) => x.id === id);
      if (it) total += it.price;
    }
  }
  return total;
}
function buildLayers() {
  const layers = [];
  for (const g of state.menu.build) {
    const v = state.sel[g.id];
    const ids = g.multi ? (v || []) : (v ? [v] : []);
    for (const id of ids) { const a = artFor(g.id, id); if (a) layers.push(a); }
  }
  return layers;
}
function buildLabel() {
  const parts = [];
  for (const g of state.menu.build) {
    const v = state.sel[g.id];
    const ids = g.multi ? (v || []) : (v ? [v] : []);
    for (const id of ids) {
      const it = g.items.find((x) => x.id === id);
      if (it) parts.push(it.name);
    }
  }
  return parts.length ? parts.join(' + ') : 'ساندوتش فاضي';
}

let lastLayerKey = '';
let shownPrice = 0;
let tickRaf = 0;
function tickPrice(to) {
  const el = $('#livePrice');
  const from = shownPrice;
  if (from === to) { el.textContent = to; return; }
  shownPrice = to;
  if (tickRaf) cancelAnimationFrame(tickRaf);
  const t0 = performance.now();
  const dur = 320;
  el.classList.remove('ticking');
  void el.offsetWidth;
  el.classList.add('ticking');
  const step = (now) => {
    const k = Math.min(1, (now - t0) / dur);
    const eased = 1 - Math.pow(1 - k, 3);
    el.textContent = Math.round(from + (to - from) * eased);
    if (k < 1) tickRaf = requestAnimationFrame(step);
    else { el.textContent = to; tickRaf = 0; }
  };
  tickRaf = requestAnimationFrame(step);
}
function pulsePrice(delta) {
  const pill = document.querySelector('.pricepill');
  if (!pill) return;
  pill.classList.remove('bump');
  void pill.offsetWidth;
  pill.classList.add('bump');
  if (delta > 0) {
    const chip = document.createElement('span');
    chip.className = 'delta';
    chip.textContent = '+' + delta;
    pill.appendChild(chip);
    setTimeout(() => chip.remove(), 800);
  }
}
function paintStage() {
  const layers = buildLayers();
  const key = layers.join(',');
  const count = layers.length + 2;
  const stack = $('#stack');
  const step = Math.min(13, 96 / Math.max(1, count - 1));
  const added = key !== lastLayerKey && key.length > lastLayerKey.length;
  stack.innerHTML = stackSVG(layers, { hi: added ? count - 2 : -1 });
  if (added) {
    stack.style.setProperty('--settle', step + 'px');
    stack.classList.remove('settle');
    void stack.getBoundingClientRect();
    stack.classList.add('settle');
    const stage = document.querySelector('.stage');
    stage.classList.remove('hit');
    void stage.offsetWidth;
    stage.classList.add('hit');
  }
  lastLayerKey = key;
  const price = buildPrice();
  const prev = shownPrice;
  tickPrice(price);
  if (added && price > prev) pulsePrice(price - prev);
  $('#buildTotal').textContent = money(buildPrice());
  const hasProtein = Boolean(state.sel.protein);
  const hint = !state.sel.bread ? 'ابدأ بالعيش' : (!hasProtein ? 'اختار الحشو' : (layers.length < 3 ? 'زوّد جبنة وخضار' : 'شكله جامد'));
  $('#stageHint').textContent = hint;
  $('#addBuild').disabled = !(state.sel.bread && hasProtein);
}

let groupsPainted = 0;
function renderGroups() {
  const box = $('#groups');
  box.innerHTML = '';
  const stagger = groupsPainted < 1;
  for (const g of state.menu.build) {
    const sec = el(`<div class="grp"><div class="grphead"><h3>${g.title}</h3><span>${g.hint || ''}</span></div><div class="row"></div></div>`);
    const row = sec.querySelector('.row');
    g.items.forEach((it, idx) => {
      const on = g.multi ? (state.sel[g.id] || []).includes(it.id) : state.sel[g.id] === it.id;
      const b = el(`<button class="ing${on ? ' on' : ''}" data-g="${g.id}" data-i="${it.id}" style="--i:${idx}">
        <span><b>${it.name}</b>${it.note ? `<small>${it.note}</small>` : ''}</span>
        <u>${it.price === 0 ? 'مجانًا' : '+' + it.price}</u></button>`);
      if (stagger) b.classList.add('in');
      row.appendChild(b);
    });
    box.appendChild(sec);
  }
  groupsPainted += 1;
}

function toggleIng(gid, iid) {
  const g = state.menu.build.find((x) => x.id === gid);
  if (!g) return;
  if (g.multi) {
    const cur = state.sel[gid] || [];
    const i = cur.indexOf(iid);
    if (i >= 0) cur.splice(i, 1); else cur.push(iid);
    state.sel[gid] = cur;
  } else {
    state.sel[gid] = state.sel[gid] === iid ? null : iid;
  }
  renderGroups();
  paintStage();
}

/* ------------------------------------------------------------ menu view */
const SIDE_ART = {
  r_fries: `<svg viewBox="0 0 100 100"><g fill="#EFC15A"><rect x="34" y="22" width="7" height="34" rx="3"/><rect x="44" y="14" width="7" height="42" rx="3"/><rect x="54" y="20" width="7" height="36" rx="3"/><rect x="63" y="26" width="7" height="30" rx="3"/></g><path d="M29 48h42l-5 34a4 4 0 0 1-4 3H38a4 4 0 0 1-4-3z" fill="#C0392B"/><text x="50" y="71" text-anchor="middle" font-size="7" font-weight="800" fill="#FFF3D8" font-family="system-ui,sans-serif">EL SHEIKH</text></svg>`,
  r_cola: `<svg viewBox="0 0 100 100"><rect x="30" y="22" width="40" height="9" rx="3.5" fill="#C0392B"/><path d="M33 29h34l-6 50a5 5 0 0 1-5 4H44a5 5 0 0 1-5-4z" fill="#FFFBF0" stroke="#E7D6B3"/><rect x="44" y="8" width="6" height="20" rx="3" fill="#E8B04B" transform="rotate(12 47 18)"/><text x="50" y="56" text-anchor="middle" font-size="6.6" font-weight="800" fill="#C0392B" font-family="system-ui,sans-serif">EL SHEIKH</text></svg>`,
  r_water: `<svg viewBox="0 0 100 100"><rect x="41" y="10" width="18" height="11" rx="3" fill="#4A8FBF"/><path d="M38 21h24v51a6 6 0 0 1-6 6H44a6 6 0 0 1-6-6z" fill="#DCEFFA" stroke="#9CC7E0"/><rect x="38" y="42" width="24" height="17" fill="#C0392B"/><text x="50" y="54" text-anchor="middle" font-size="6" font-weight="800" fill="#FFF3D8" font-family="system-ui,sans-serif">EL SHEIKH</text></svg>`
};

function renderMenu() {
  const box = $('#menuList');
  box.innerHTML = '';
  for (const it of state.menu.ready) {
    const thumb = it.layers && it.layers.length
      ? `<svg viewBox="82 86 176 146">${stackSVG(it.layers, {})}</svg>`
      : (SIDE_ART[it.id] || `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="30" fill="#E8B04B" opacity=".35"/></svg>`);
    box.appendChild(el(`<div class="mcard">
      <div class="mthumb">${thumb}</div>
      <div class="minfo"><b>${it.name}${it.badge ? `<span class="badgeline">${it.badge}</span>` : ''}</b><p>${it.desc}</p></div>
      <div class="mprice"><span>${it.price}</span><button class="add" data-ready="${it.id}" aria-label="أضف ${it.name}">+</button></div>
    </div>`));
  }
}

/* ------------------------------------------------------------ combos */
function renderCombos() {
  const box = $('#combos');
  if (!box || !state.menu.combos) return;
  box.innerHTML = '';
  for (const c of state.menu.combos) {
    const save = c.was - c.price;
    const node = el(`<button class="combo" data-combo="${c.id}">
      <span class="cthumbs">${(c.items || []).slice(0, 3).map((id) => {
        const it = state.menu.ready.find((x) => x.id === id);
        return it && it.layers && it.layers.length ? `<svg viewBox="82 96 176 126">${stackSVG(it.layers, {})}</svg>` : (SIDE_ART[id] || '');
      }).join('')}</span>
      <b>${c.name}</b>
      <small>${c.desc}</small>
      <span class="cprice"><b>${c.price}</b><s>${c.was}</s><i>وفّر ${save}</i></span>
    </button>`);
    box.appendChild(node);
  }
}

/* ------------------------------------------------------------ cart */
function cartTotals() {
  const subtotal = state.cart.reduce((s, l) => s + l.price * l.qty, 0);
  return { subtotal, count: state.cart.reduce((s, l) => s + l.qty, 0) };
}
function saveCart() { try { localStorage.setItem('es_cart', JSON.stringify(state.cart)); } catch (e) {} }
function loadCart() { try { const c = JSON.parse(localStorage.getItem('es_cart') || '[]'); if (Array.isArray(c)) state.cart = c; } catch (e) {} }

let lastBadge = 0;
function paintCart() {
  const { count } = cartTotals();
  const badge = $('#cartCount');
  badge.textContent = count;
  badge.hidden = count === 0;
  if (count !== lastBadge) {
    badge.classList.remove('pop');
    void badge.offsetWidth;
    badge.classList.add('pop');
    lastBadge = count;
  }
  const box = $('#cartItems');
  if (!state.cart.length) {
    box.innerHTML = '<p class="empty">السلة فاضية لسه</p>';
  } else {
    box.innerHTML = '';
    state.cart.forEach((line, i) => {
      const node = el(`<div class="citem"><div class="cinfo"><b>${line.label}</b><small>${money(line.price)}</small></div>
        <div class="qty"><button data-dec="${i}">−</button><span>${line.qty}</span><button data-inc="${i}">+</button></div></div>`);
      box.appendChild(node);
    });
  }
  $('#cartSubtotal').textContent = money(cartTotals().subtotal);
  $('#toCheckout').disabled = !state.cart.length;
  saveCart();
}

function addBuild() {
  if (!(state.sel.bread && state.sel.protein)) return;
  const sel = JSON.parse(JSON.stringify(state.sel));
  const price = buildPrice();
  const key = JSON.stringify(sel);
  const same = state.cart.find((l) => l.kind === 'build' && JSON.stringify(l.sel) === key);
  if (same) same.qty += 1;
  else state.cart.push({ kind: 'build', sel, price, label: buildLabel(), qty: 1 });
  paintCart();
  openSheet('cartSheet');
}

/* ------------------------------------------------------------ sheets */
function openSheet(id) { $('#' + id).hidden = false; document.body.style.overflow = 'hidden'; }
function closeSheet(id) { $('#' + id).hidden = true; if (!$$('.sheetwrap').some((s) => !s.hidden)) document.body.style.overflow = ''; }

function paintCheckout() {
  $('#delFee').textContent = state.type === 'delivery' ? money(state.menu.deliveryFee) : '٠';
  const total = cartTotals().subtotal + (state.type === 'delivery' ? state.menu.deliveryFee : 0);
  $('#checkTotal').textContent = money(total);
  $('#addrFld').style.display = state.type === 'delivery' ? '' : 'none';
}

async function submitOrder() {
  const btn = $('#submitOrder');
  const err = $('#checkErr');
  err.hidden = true;
  const payload = {
    type: state.type,
    name: $('#fName').value.trim(),
    phone: $('#fPhone').value.trim(),
    address: $('#fAddr').value.trim(),
    notes: $('#fNotes').value.trim(),
    items: state.cart.map((l) => l.kind === 'build' ? { kind: 'build', qty: l.qty, sel: l.sel } : { kind: l.kind === 'combo' ? 'combo' : 'ready', id: l.id, qty: l.qty })
  };
  if (payload.name.length < 2) { err.textContent = 'اكتب اسمك'; err.hidden = false; return; }
  if (!/^\+?\d{8,15}$/.test(payload.phone.replace(/[^\d+]/g, ''))) { err.textContent = 'رقم الموبايل مش صح'; err.hidden = false; return; }
  if (payload.type === 'delivery' && payload.address.length < 6) { err.textContent = 'اكتب العنوان للتوصيل'; err.hidden = false; return; }
  btn.disabled = true; btn.textContent = 'بنبعت…';
  try {
    const r = await api('/api/order', { method: 'POST', body: JSON.stringify(payload) });
    if (!r.ok) {
      err.textContent = r.body.error || 'حصلت مشكلة، حاول تاني';
      err.hidden = false;
      return;
    }
    showOffline(false);
    $('#doneNo').textContent = '#' + r.body.order_no;
    $('#doneMsg').textContent = payload.type === 'delivery'
      ? 'التوصيل ' + money(r.body.delivery) + ' — الإجمالي ' + money(r.body.total) + '. هنكلمك على ' + payload.phone + '.'
      : 'الاستلام من الفرع — الإجمالي ' + money(r.body.total) + '. هنكلمك على ' + payload.phone + ' لما يجهز.';
    state.cart = [];
    paintCart();
    closeSheet('checkSheet');
    openSheet('doneSheet');
  } catch (e) {
    showOffline(true);
    err.textContent = 'السيرفر مش بيرد. جرّب تاني.';
    err.hidden = false;
  } finally {
    btn.disabled = false; btn.textContent = 'أكّد الطلب';
  }
}

/* ------------------------------------------------------------ owner */
async function ownerStatus() {
  const r = await api('/api/auth');
  state.authed = Boolean(r.body.authed);
  $('#ownerLogin').hidden = state.authed;
  $('#ownerPanel').hidden = !state.authed;
  if (state.authed) await loadOrders();
}
async function loadOrders() {
  const r = await api('/api/orders');
  if (r.status === 401) { state.authed = false; $('#ownerLogin').hidden = false; $('#ownerPanel').hidden = true; return; }
  if (!r.ok) { $('#ordersList').innerHTML = '<p class="empty">مش قادر أجيب الطلبات دلوقتي</p>'; return; }
  state.orders = r.body.orders || [];
  paintOrders();
}
function paintOrders() {
  const list = $('#ordersList');
  const today = new Date().toDateString();
  const todays = state.orders.filter((o) => new Date(o.created_at).toDateString() === today);
  const sum = todays.reduce((s, o) => s + o.total, 0);
  $('#ownerStats').textContent = state.orders.length + ' طلب · النهاردة ' + todays.length + ' · ' + money(sum);
  if (!state.orders.length) { list.innerHTML = '<p class="empty">مفيش طلبات لسه</p>'; return; }
  list.innerHTML = '';
  const names = { new: 'جديد', doing: 'بيتحضر', done: 'خلص', cancel: 'ملغي' };
  for (const o of state.orders) {
    const lines = (o.items || []).map((i) => `<div><span>${i.qty}× ${i.label}</span><span>${money(i.price * i.qty)}</span></div>`).join('');
    const node = el(`<div class="ocard">
      <div class="ohead"><b>#${o.order_no} · ${o.name}</b><small class="st-${o.status}">${names[o.status] || o.status}</small></div>
      <div class="ometa">${fmtTime(o.created_at)} · ${o.type === 'delivery' ? 'توصيل' : 'استلام'} · ${o.phone}</div>
      ${o.address ? `<div class="ometa">${o.address}</div>` : ''}
      <div class="olines">${lines}</div>
      ${o.notes ? `<div class="ometa">ملاحظات: ${o.notes}</div>` : ''}
      <div class="ohead"><small>${o.delivery ? 'توصيل ' + money(o.delivery) : 'بدون توصيل'}</small><b>${money(o.total)}</b></div>
      <div class="ostat">
        ${['new', 'doing', 'done', 'cancel'].map((s) => `<button data-oid="${o.id}" data-st="${s}" class="${o.status === s ? 'on' : ''}">${names[s]}</button>`).join('')}
      </div></div>`);
    list.appendChild(node);
  }
}

/* ------------------------------------------------------------ events */
function bind() {
  $$('.tab').forEach((t) => t.addEventListener('click', () => {
    $$('.tab').forEach((x) => x.classList.toggle('on', x === t));
    state.view = t.dataset.view;
    $('#view-build').hidden = state.view !== 'build';
    $('#view-menu').hidden = state.view !== 'menu';
    $('#bottombar').style.display = state.view === 'build' ? '' : 'none';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }));

  $('#groups').addEventListener('click', (e) => {
    const b = e.target.closest('.ing');
    if (b) toggleIng(b.dataset.g, b.dataset.i);
  });
  $('#combos').addEventListener('click', (e) => {
    const b = e.target.closest('[data-combo]');
    if (!b) return;
    const c = state.menu.combos.find((x) => x.id === b.dataset.combo);
    if (!c) return;
    const same = state.cart.find((l) => l.kind === 'combo' && l.id === c.id);
    if (same) same.qty += 1;
    else state.cart.push({ kind: 'combo', id: c.id, label: c.name, price: c.price, qty: 1 });
    paintCart();
    openSheet('cartSheet');
  });
  $('#menuList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ready]');
    if (!b) return;
    const it = state.menu.ready.find((x) => x.id === b.dataset.ready);
    if (!it) return;
    const same = state.cart.find((l) => l.kind === 'ready' && l.id === it.id);
    if (same) same.qty += 1;
    else state.cart.push({ kind: 'ready', id: it.id, label: it.name, price: it.price, qty: 1 });
    paintCart();
    openSheet('cartSheet');
  });

  $('#addBuild').addEventListener('click', addBuild);
  $('#cartBtn').addEventListener('click', () => { paintCart(); openSheet('cartSheet'); });
  $('#keepShopping').addEventListener('click', () => closeSheet('cartSheet'));
  $('#toCheckout').addEventListener('click', () => { closeSheet('cartSheet'); paintCheckout(); openSheet('checkSheet'); });
  $('#cartItems').addEventListener('click', (e) => {
    const inc = e.target.closest('[data-inc]');
    const dec = e.target.closest('[data-dec]');
    if (inc) { state.cart[+inc.dataset.inc].qty += 1; paintCart(); }
    if (dec) {
      const i = +dec.dataset.dec;
      state.cart[i].qty -= 1;
      if (state.cart[i].qty <= 0) state.cart.splice(i, 1);
      paintCart();
    }
  });
  $('#typeSeg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-type]');
    if (!b) return;
    state.type = b.dataset.type;
    $$('#typeSeg button').forEach((x) => x.classList.toggle('on', x === b));
    paintCheckout();
  });
  $('#submitOrder').addEventListener('click', submitOrder);
  $('#doneOk').addEventListener('click', () => closeSheet('doneSheet'));

  $$('[data-close]').forEach((b) => b.addEventListener('click', () => closeSheet(b.dataset.close)));
  $$('.sheetwrap').forEach((s) => s.addEventListener('click', (e) => { if (e.target === s) closeSheet(s.id); }));

  /* owner: /admin or long-press the brand mark */
  $('#ownerLoginBtn').addEventListener('click', async () => {
    const err = $('#ownerErr');
    err.hidden = true;
    const code = $('#ownerCode').value.trim();
    if (!code) { err.textContent = 'اكتب الكود'; err.hidden = false; return; }
    const r = await api('/api/login', { method: 'POST', body: JSON.stringify({ code }) });
    if (!r.ok) { err.textContent = r.body.error || 'الكود غلط'; err.hidden = false; return; }
    $('#ownerCode').value = '';
    await ownerStatus();
  });
  $('#ownerLogout').addEventListener('click', async () => {
    await api('/api/logout', { method: 'POST', body: '{}' });
    state.authed = false;
    $('#ownerLogin').hidden = false;
    $('#ownerPanel').hidden = true;
  });
  $('#ordersList').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-oid]');
    if (!b) return;
    b.disabled = true;
    await api('/api/orders/' + b.dataset.oid, { method: 'POST', body: JSON.stringify({ status: b.dataset.st }) });
    await loadOrders();
  });
  $('#codeSave').addEventListener('click', async () => {
    const err = $('#codeErr');
    err.hidden = true;
    const r = await api('/api/code', { method: 'POST', body: JSON.stringify({ current: $('#codeCur').value.trim(), next: $('#codeNew').value.trim() }) });
    if (!r.ok) { err.textContent = r.body.error || 'مش عارف أغيّره'; err.hidden = false; return; }
    $('#codeCur').value = ''; $('#codeNew').value = '';
    err.textContent = 'تم'; err.hidden = false;
  });

  let pressTimer = null;
  const brand = $('#brandMark');
  const start = () => { pressTimer = setTimeout(openOwner, 800); };
  const stop = () => { clearTimeout(pressTimer); };
  brand.addEventListener('touchstart', start, { passive: true });
  brand.addEventListener('touchend', stop);
  brand.addEventListener('touchmove', stop);
  brand.addEventListener('mousedown', start);
  brand.addEventListener('mouseup', stop);
  brand.addEventListener('mouseleave', stop);
}

function openOwner() {
  openSheet('ownerSheet');
  ownerStatus().catch(() => {});
}

/* ------------------------------------------------------------ boot */
async function boot() {
  loadCart();
  paintCart();
  bind();
  try {
    const r = await api('/api/menu');
    if (!r.ok || !r.body.build) throw new Error('menu');
    state.menu = r.body;
    for (const g of state.menu.build) state.sel[g.id] = g.multi ? [] : null;
    state.sel.bread = state.menu.build.find((g) => g.id === 'bread').items[0].id;
    renderGroups();
    renderMenu();
    renderCombos();
    paintStage();
    showOffline(false);
  } catch (e) {
    showOffline(true);
  }
  if (location.pathname.replace(/\/$/, '') === '/admin' || location.hash === '#admin') openOwner();
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
  }
}

boot();

/* ------------------------------------------------------------ drag to build */
(function dragToBuild() {
  const HOLD = 180, MOVE = 9;
  let press = null, drag = null, suppress = false;

  const styleEl = document.createElement('style');
  styleEl.textContent = [
    '.ing{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;touch-action:manipulation}',
    '.dragghost{position:fixed;left:0;top:0;z-index:9999;pointer-events:none;margin:0;transition:none!important;box-shadow:0 18px 34px -12px rgba(0,0,0,.65);border-color:var(--red2);background:#3A211D}',
    '.dragghost u{color:#FFD79A}',
    'body.dragging .stage{outline:2px dashed rgba(192,57,43,.8);outline-offset:4px}',
    'body.over .stage{outline-style:solid;outline-width:3px}',
    '.drophint{color:var(--muted);font-size:12.5px;margin:2px 2px 8px;display:flex;gap:6px;align-items:center}',
    '.drophint::before{content:"↕";font-size:14px;color:var(--gold)}'
  ].join('');
  document.head.appendChild(styleEl);

  const stageEl = () => document.querySelector('.stage');

  function addHint() {
    const box = document.querySelector('#groups');
    if (!box || document.querySelector('.drophint')) return;
    const p = document.createElement('p');
    p.className = 'drophint';
    p.textContent = 'اسحب المكوّن لفوق على الساندوتش، أو دوس عليه';
    box.parentNode.insertBefore(p, box);
  }

  function overStage(x, y) {
    const s = stageEl();
    if (!s) return false;
    const r = s.getBoundingClientRect();
    return x > r.left - 20 && x < r.right + 20 && y > r.top - 50 && y < r.bottom + 50;
  }

  function move(x, y) {
    if (!drag) return;
    drag.ghost.style.left = (x - drag.ox) + 'px';
    drag.ghost.style.top = (y - drag.oy) + 'px';
    drag.ghost.style.transform = 'scale(1.03) rotate(-2.5deg)';
    document.body.classList.toggle('over', overStage(x, y));
  }

  function begin(x, y) {
    if (!press) return;
    const btn = press.btn;
    const r = btn.getBoundingClientRect();
    const g = btn.cloneNode(true);
    g.classList.add('dragghost');
    g.style.width = r.width + 'px';
    g.style.height = r.height + 'px';
    g.setAttribute('aria-hidden', 'true');
    document.body.appendChild(g);
    drag = { btn, gid: btn.dataset.g, iid: btn.dataset.i, ox: x - r.left, oy: y - r.top, ghost: g };
    document.body.classList.add('dragging');
    btn.style.opacity = '.35';
    move(x, y);
    const s = stageEl();
    if (s) {
      const sr = s.getBoundingClientRect();
      if (sr.bottom < 80 || sr.top > window.innerHeight - 140) s.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    if (navigator.vibrate) { try { navigator.vibrate(8); } catch (e) {} }
  }

  function dropIng(gid, iid) {
    const g = state.menu && state.menu.build.find((x) => x.id === gid);
    if (!g) return;
    if (g.multi) {
      const cur = state.sel[gid] || [];
      if (!cur.includes(iid)) cur.push(iid);
      state.sel[gid] = cur;
    } else {
      state.sel[gid] = iid;
    }
    renderGroups();
    paintStage();
  }

  function finish(x, y) {
    if (!drag) return;
    const d = drag;
    const over = overStage(x, y);
    drag = null;
    document.body.classList.remove('dragging');
    document.body.classList.remove('over');
    d.btn.style.opacity = '';
    d.ghost.style.transition = 'transform .18s ease, opacity .18s ease';
    d.ghost.style.opacity = '0';
    if (over) dropIng(d.gid, d.iid);
    setTimeout(() => d.ghost.remove(), 220);
    suppress = true;
    setTimeout(() => { suppress = false; }, 420);
  }

  function clearPress() {
    if (press && press.timer) clearTimeout(press.timer);
    press = null;
  }

  document.addEventListener('pointerdown', (e) => {
    const btn = e.target.closest ? e.target.closest('.ing') : null;
    if (!btn) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    clearPress();
    press = { btn, x: e.clientX, y: e.clientY };
    press.timer = setTimeout(() => { if (press && !drag) begin(press.x, press.y); }, HOLD);
  }, { passive: true });

  document.addEventListener('pointermove', (e) => {
    if (drag) {
      move(e.clientX, e.clientY);
      if (e.clientY < 90) window.scrollBy(0, -18);
      else if (e.clientY > window.innerHeight - 90) window.scrollBy(0, 18);
      return;
    }
    if (!press) return;
    const dx = e.clientX - press.x, dy = e.clientY - press.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d > MOVE) {
      if (Math.abs(dx) > Math.abs(dy) + 4) begin(e.clientX, e.clientY);
      else if (d > 16) clearPress();
    }
  }, { passive: true });

  document.addEventListener('pointerup', (e) => {
    if (drag) { finish(e.clientX, e.clientY); clearPress(); return; }
    clearPress();
  }, { passive: true });

  document.addEventListener('pointercancel', () => {
    if (drag) finish(-999, -999);
    clearPress();
  }, { passive: true });

  document.addEventListener('touchmove', (e) => { if (drag) e.preventDefault(); }, { passive: false });

  document.addEventListener('click', (e) => {
    if (!suppress) return;
    suppress = false;
    e.stopPropagation();
    e.preventDefault();
  }, true);

  const t = setInterval(() => { if (document.querySelector('#groups')) { addHint(); clearInterval(t); } }, 400);
  setTimeout(addHint, 1500);
})();
