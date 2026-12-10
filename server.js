'use strict';
/**
 * EL SHEIKH - restaurant ordering site.
 * Plain node:http server. Postgres when DATABASE_URL is set, JSON file otherwise (local dev).
 *
 * Security model:
 *  - Customers can read the menu and place an order. That is all an anonymous visitor can do.
 *  - Orders contain customer names, phones and addresses: every read of them needs a signed-in
 *    owner session (HttpOnly cookie). The owner code is stored as a scrypt hash on the server
 *    and never leaves it.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const zlib = require('node:zlib');
const crypto = require('node:crypto');

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = __dirname;
const DATA_FILE = process.env.DATA_FILE || path.join(os.tmpdir(), 'el-sheikh-data.json');
const ADMIN_CODE = String(process.env.ADMIN_CODE || '1234');
const SESSION_MS = 14 * 24 * 60 * 60 * 1000;

let Pool = null;
try { Pool = require('pg').Pool; } catch (e) { Pool = null; }

/* ------------------------------------------------------------------ menu */
/* One source of truth. The client renders it, the server prices every order from it. */
const MENU = {
  mark: 'EL SHEIKH',
  name: 'الشيخ',
  tagline: 'ساندوتشات على أصولها',
  currency: 'ج.م',
  deliveryFee: 15,
  build: [
    {
      id: 'bread', title: 'العيش', hint: 'اختار واحد', multi: false, required: true,
      items: [
        { id: 'brioche', name: 'بريوش', price: 10, art: 'bun', note: 'طري ودهبي' },
        { id: 'samoon', name: 'صمون', price: 8, art: 'bun', note: 'مقرمش من بره' },
        { id: 'baladi', name: 'عيش بلدي', price: 5, art: 'bun', note: 'الكلاسيك' }
      ]
    },
    {
      id: 'protein', title: 'الحشو', hint: 'اختار واحد', multi: false, required: true,
      items: [
        { id: 'beef', name: 'لحمة برجر', price: 65, art: 'patty', note: 'لحمة بلدي متبلة' },
        { id: 'crispy', name: 'فراخ كرسبي', price: 55, art: 'crispy', note: 'مقرمشة' },
        { id: 'grilled', name: 'فراخ مشوية', price: 60, art: 'grilled', note: 'على الفحم' },
        { id: 'sausage', name: 'سجق شرقي', price: 50, art: 'sausage', note: 'حار شوية' },
        { id: 'liver', name: 'كبدة إسكندراني', price: 45, art: 'liver', note: 'بالشطة والليمون' },
        { id: 'falafel', name: 'فلافل', price: 35, art: 'falafel', note: 'نباتي' }
      ]
    },
    {
      id: 'cheese', title: 'الجبنة', hint: 'ممكن أكتر من واحدة', multi: true,
      items: [
        { id: 'cheddar', name: 'شيدر', price: 10, art: 'cheeseCheddar' },
        { id: 'mozz', name: 'موتزاريلا', price: 12, art: 'cheeseMozz' },
        { id: 'roumy', name: 'رومي', price: 12, art: 'cheeseRoumy' },
        { id: 'sauce_cheese', name: 'صوص شيدر', price: 15, art: 'sauceCheese' }
      ]
    },
    {
      id: 'veg', title: 'الخضار', hint: 'ممكن أكتر من واحدة', multi: true,
      items: [
        { id: 'lettuce', name: 'خس', price: 5, art: 'lettuce' },
        { id: 'tomato', name: 'طماطم', price: 5, art: 'tomato' },
        { id: 'onion', name: 'بصل', price: 5, art: 'onion' },
        { id: 'pickles', name: 'مخلل', price: 5, art: 'pickle' },
        { id: 'jalapeno', name: 'هالبينو', price: 7, art: 'jalapeno' },
        { id: 'olives', name: 'زيتون', price: 6, art: 'olive' }
      ]
    },
    {
      id: 'sauce', title: 'الصوص', hint: 'ممكن أكتر من واحد', multi: true,
      items: [
        { id: 'sheikh', name: 'صوص الشيخ', price: 8, art: 'sauceSheikh' },
        { id: 'ketchup', name: 'كاتشب', price: 5, art: 'sauceKetchup' },
        { id: 'mayo', name: 'مايونيز', price: 5, art: 'sauceMayo' },
        { id: 'tahini', name: 'طحينة', price: 6, art: 'sauceTahini' },
        { id: 'harissa', name: 'شطة', price: 5, art: 'sauceHarissa' },
        { id: 'bbq', name: 'باربكيو', price: 7, art: 'sauceBbq' }
      ]
    },
    {
      id: 'extras', title: 'زيادة', hint: 'لو عايز تعمّلها', multi: true,
      items: [
        { id: 'fries_in', name: 'بطاطس جوه', price: 15, art: 'fries' },
        { id: 'egg', name: 'بيضة', price: 10, art: 'egg' },
        { id: 'patty_extra', name: 'لحمة زيادة', price: 25, art: 'patty' },
        { id: 'sauce_extra', name: 'صوص زيادة', price: 6, art: 'sauceSheikh' }
      ]
    }
  ],
  combos: [
    { id: 'c_sheikh', name: 'الشيخ + بطاطس + كولا', desc: 'ساندوتش الشيخ مع بطاطس وكولا', price: 135, was: 150, items: ['r_sheikh', 'r_fries', 'r_cola'] },
    { id: 'c_crispy', name: 'كرسبي + بطاطس + مياه', desc: 'كرسبي شيخ مع بطاطس ومياه', price: 125, was: 140, items: ['r_crispy', 'r_fries', 'r_water'] },
    { id: 'c_falahy', name: 'فلاحي + بطاطس', desc: 'فلاحي مع بطاطس', price: 80, was: 90, items: ['r_falahy', 'r_fries'] }
  ],
  ready: [
    { id: 'r_sheikh', name: 'ساندوتش الشيخ', price: 95, desc: 'لحمة برجر، شيدر، خس، طماطم، صوص الشيخ', badge: 'الأكثر طلبًا', layers: ['bun', 'patty', 'cheeseCheddar', 'lettuce', 'tomato', 'sauceSheikh', 'bunTop'] },
    { id: 'r_crispy', name: 'كرسبي شيخ', price: 85, desc: 'فراخ كرسبي، مخلل، مايونيز، خس', layers: ['bun', 'crispy', 'pickle', 'lettuce', 'sauceMayo', 'bunTop'] },
    { id: 'r_falahy', name: 'فلاحي', price: 55, desc: 'فلافل، طحينة، خس، طماطم، بصل', badge: 'نباتي', layers: ['bun', 'falafel', 'lettuce', 'tomato', 'onion', 'sauceTahini', 'bunTop'] },
    { id: 'r_sogok', name: 'سجق الشرقي', price: 75, desc: 'سجق شرقي، موتزاريلا، شطة', layers: ['bun', 'sausage', 'cheeseMozz', 'sauceHarissa', 'bunTop'] },
    { id: 'r_grilled', name: 'فراخ مشوية', price: 90, desc: 'فراخ مشوية، رومي، طماطم، طحينة', layers: ['bun', 'grilled', 'cheeseRoumy', 'tomato', 'sauceTahini', 'bunTop'] },
    { id: 'r_liver', name: 'كبدة إسكندراني', price: 65, desc: 'كبدة، بصل، شطة، عيش بلدي', layers: ['bun', 'liver', 'onion', 'sauceHarissa', 'bunTop'] },
    { id: 'r_fries', name: 'بطاطس مقلية', price: 35, desc: 'مقرمشة، بتوابل الشيخ', layers: [] },
    { id: 'r_cola', name: 'كولا', price: 20, desc: 'مثلجة', layers: [] },
    { id: 'r_water', name: 'مياه', price: 10, desc: '٦٠٠ مل', layers: [] }
  ]
};

/* ------------------------------------------------------------------ helpers */
function json(res, code, body, extra) {
  const s = JSON.stringify(body);
  res.writeHead(code, Object.assign({
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff'
  }, extra || {}));
  res.end(s);
}
function readBody(req, limit = 32 * 1024) {
  return new Promise((resolve, reject) => {
    let n = 0; const chunks = [];
    req.on('data', (c) => {
      n += c.length;
      if (n > limit) { reject(new Error('too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}
function clean(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
}
function hashCode(code) {
  const salt = crypto.randomBytes(16);
  const dk = crypto.scryptSync(String(code), salt, 32);
  return 'scrypt$' + salt.toString('hex') + '$' + dk.toString('hex');
}
function verifyCode(code, stored) {
  try {
    const [alg, saltHex, hashHex] = String(stored).split('$');
    if (alg !== 'scrypt' || !saltHex || !hashHex) return false;
    const dk = crypto.scryptSync(String(code), Buffer.from(saltHex, 'hex'), 32);
    const want = Buffer.from(hashHex, 'hex');
    return dk.length === want.length && crypto.timingSafeEqual(dk, want);
  } catch (e) { return false; }
}
const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');

/* ------------------------------------------------------------------ storage */
class FileStore {
  constructor(file) { this.file = file; this.data = { orders: [], auth: null, sessions: {} }; }
  load() {
    try { this.data = JSON.parse(fs.readFileSync(this.file, 'utf8')); } catch (e) { /* fresh */ }
    this.data.orders = this.data.orders || [];
    this.data.sessions = this.data.sessions || {};
  }
  save() { try { fs.writeFileSync(this.file, JSON.stringify(this.data)); } catch (e) { console.error('save failed', e.message); } }
  async init() { this.load(); if (!this.data.auth) { this.data.auth = hashCode(ADMIN_CODE); this.save(); } }
  async getAuthHash() { return this.data.auth; }
  async setAuthHash(h) { this.data.auth = h; this.save(); }
  async createSession(t, exp) { this.data.sessions[t] = exp; this.save(); }
  async getSession(t) {
    const exp = this.data.sessions[t];
    if (!exp || exp < Date.now()) return null;
    return { exp };
  }
  async deleteSession(t) { delete this.data.sessions[t]; this.save(); }
  async deleteOtherSessions(t) {
    for (const k of Object.keys(this.data.sessions)) if (k !== t) delete this.data.sessions[k];
    this.save();
  }
  async addOrder(o) {
    const max = this.data.orders.reduce((m, x) => Math.max(m, x.order_no), 1000);
    o.order_no = max + 1;
    this.data.orders.push(o);
    this.save();
    return o;
  }
  async listOrders(limit) {
    return this.data.orders.slice().sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, limit);
  }
  async setOrderStatus(id, status) {
    const o = this.data.orders.find((x) => x.id === id);
    if (!o) return null;
    o.status = status; this.save(); return o;
  }
}

class PgStore {
  constructor(url) {
    this.pool = new Pool({ connectionString: url, ssl: url.includes('localhost') ? false : { rejectUnauthorized: false }, max: 4 });
  }
  async init() {
    await this.pool.query(`CREATE TABLE IF NOT EXISTS es_orders_v1 (
      id text PRIMARY KEY, order_no integer NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
      type text, name text, phone text, address text, notes text,
      items jsonb NOT NULL, subtotal integer NOT NULL, delivery integer NOT NULL, total integer NOT NULL,
      status text NOT NULL DEFAULT 'new')`);
    await this.pool.query(`CREATE TABLE IF NOT EXISTS es_auth_v1 (id text PRIMARY KEY, code_hash text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())`);
    await this.pool.query(`CREATE TABLE IF NOT EXISTS es_sessions_v1 (token_hash text PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL)`);
    const r = await this.pool.query('SELECT 1 FROM es_auth_v1 WHERE id=$1', ['owner']);
    if (!r.rowCount) await this.pool.query('INSERT INTO es_auth_v1 (id, code_hash) VALUES ($1,$2)', ['owner', hashCode(ADMIN_CODE)]);
  }
  async getAuthHash() {
    const r = await this.pool.query('SELECT code_hash FROM es_auth_v1 WHERE id=$1', ['owner']);
    return r.rowCount ? r.rows[0].code_hash : null;
  }
  async setAuthHash(h) {
    await this.pool.query('INSERT INTO es_auth_v1 (id, code_hash, updated_at) VALUES ($1,$2,now()) ON CONFLICT (id) DO UPDATE SET code_hash=$2, updated_at=now()', ['owner', h]);
  }
  async createSession(t, exp) {
    await this.pool.query('INSERT INTO es_sessions_v1 (token_hash, expires_at) VALUES ($1,$2)', [t, new Date(exp)]);
    await this.pool.query('DELETE FROM es_sessions_v1 WHERE expires_at < now()');
  }
  async getSession(t) {
    const r = await this.pool.query('SELECT expires_at FROM es_sessions_v1 WHERE token_hash=$1 AND expires_at > now()', [t]);
    return r.rowCount ? { exp: new Date(r.rows[0].expires_at).getTime() } : null;
  }
  async deleteSession(t) { await this.pool.query('DELETE FROM es_sessions_v1 WHERE token_hash=$1', [t]); }
  async deleteOtherSessions(t) { await this.pool.query('DELETE FROM es_sessions_v1 WHERE token_hash<>$1', [t]); }
  async addOrder(o) {
    const r = await this.pool.query(
      `INSERT INTO es_orders_v1 (id, order_no, type, name, phone, address, notes, items, subtotal, delivery, total, status)
       SELECT $1, COALESCE(MAX(order_no),1000)+1, $2,$3,$4,$5,$6,$7,$8,$9,$10,'new' FROM es_orders_v1
       RETURNING order_no, created_at`,
      [o.id, o.type, o.name, o.phone, o.address, o.notes, JSON.stringify(o.items), o.subtotal, o.delivery, o.total]
    );
    o.order_no = r.rows[0].order_no;
    o.created_at = new Date(r.rows[0].created_at).toISOString();
    return o;
  }
  async listOrders(limit) {
    const r = await this.pool.query(
      `SELECT id, order_no, created_at, type, name, phone, address, notes, items, subtotal, delivery, total, status
       FROM es_orders_v1 ORDER BY created_at DESC LIMIT $1`, [limit]);
    return r.rows.map((x) => Object.assign({}, x, { created_at: new Date(x.created_at).toISOString() }));
  }
  async setOrderStatus(id, status) {
    const r = await this.pool.query('UPDATE es_orders_v1 SET status=$2 WHERE id=$1 RETURNING id, status', [id, status]);
    return r.rowCount ? r.rows[0] : null;
  }
}

const store = process.env.DATABASE_URL && Pool ? new PgStore(process.env.DATABASE_URL) : new FileStore(DATA_FILE);

/* ------------------------------------------------------------------ rate limit */
const hits = new Map();
function limited(key, max, windowMs) {
  const now = Date.now();
  const rec = hits.get(key);
  if (!rec || rec.reset < now) { hits.set(key, { n: 1, reset: now + windowMs }); return false; }
  rec.n += 1;
  return rec.n > max;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
}, 60000).unref();

/* ------------------------------------------------------------------ pricing */
function priceSelection(sel) {
  const parts = [];
  const layers = [];
  let price = 0;
  for (const g of MENU.build) {
    const raw = sel ? sel[g.id] : null;
    const ids = g.multi ? (Array.isArray(raw) ? raw.slice(0, g.items.length) : []) : (raw ? [raw] : []);
    if (g.required && ids.length !== 1) return { error: 'اختار ' + g.title };
    for (const id of ids) {
      const item = g.items.find((i) => i.id === id);
      if (!item) return { error: 'اختيار مش معروف: ' + id };
      price += item.price;
      parts.push(item.name);
      if (item.art) layers.push(item.art);
    }
  }
  if (!parts.length) return { error: 'الساندوتش فاضي' };
  return { price, parts, layers };
}

/* ------------------------------------------------------------------ static */
const staticCache = new Map();
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.webp': 'image/webp' };
function loadStatic(name) {
  if (staticCache.has(name)) return staticCache.get(name);
  const file = path.join(PUBLIC_DIR, name);
  let buf;
  try { buf = fs.readFileSync(file); } catch (e) { staticCache.set(name, null); return null; }
  const entry = { buf, gz: zlib.gzipSync(buf, { level: 9 }), type: TYPES[path.extname(name)] || 'application/octet-stream', etag: '"' + sha256(buf).slice(0, 16) + '"' };
  staticCache.set(name, entry);
  return entry;
}
function serveStatic(req, res, name, cache) {
  const e = loadStatic(name);
  if (!e) return json(res, 404, { error: 'not found' });
  if (req.headers['if-none-match'] === e.etag) { res.writeHead(304, { etag: e.etag, 'cache-control': cache }); return res.end(); }
  const gz = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  res.writeHead(200, {
    'content-type': e.type,
    'content-length': gz ? e.gz.length : e.buf.length,
    'content-encoding': gz ? 'gzip' : 'identity',
    'cache-control': cache,
    etag: e.etag,
    vary: 'Accept-Encoding',
    'x-content-type-options': 'nosniff'
  });
  res.end(gz ? e.gz : e.buf);
}

/* ------------------------------------------------------------------ cookies */
function parseCookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach((p) => {
    const i = p.indexOf('=');
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}
function isHttps(req) {
  return (req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https' || Boolean(req.socket.encrypted);
}
function setSessionCookie(req, res, token, maxAgeSec) {
  const bits = ['es_session=' + token, 'Path=/', 'HttpOnly', 'SameSite=Strict', 'Max-Age=' + maxAgeSec];
  if (isHttps(req)) bits.push('Secure');
  res.setHeader('set-cookie', bits.join('; '));
}
function clearSessionCookie(req, res) {
  const bits = ['es_session=', 'Path=/', 'HttpOnly', 'SameSite=Strict', 'Max-Age=0'];
  if (isHttps(req)) bits.push('Secure');
  res.setHeader('set-cookie', bits.join('; '));
}
async function authed(req) {
  const t = parseCookies(req).es_session;
  if (!t || t.length < 20) return null;
  const h = sha256(t);
  const s = await store.getSession(h);
  return s ? { tokenHash: h } : null;
}

/* ------------------------------------------------------------------ routes */
const SEC = {
  'x-frame-options': 'DENY',
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
  'content-security-policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  'permissions-policy': 'geolocation=(), microphone=(), camera=()'
};
function head(res, extra) { for (const k in SEC) res.setHeader(k, SEC[k]); if (extra) for (const k in extra) res.setHeader(k, extra[k]); }

const server = http.createServer(async (req, res) => {
  head(res);
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || 'unknown';
  try {
    if (p === '/' || p === '/index.html') return serveStatic(req, res, 'index.html', 'no-cache');
    if (p === '/admin' || p === '/admin/') return serveStatic(req, res, 'admin.html', 'no-cache');
    if (p === '/styles.css' || p === '/app.js' || p === '/admin.js' || p === '/sw.js' || p === '/manifest.webmanifest' || /^\/sheikh-(256|512)\.webp$/.test(p)) {
      return serveStatic(req, res, p.slice(1), p === '/sw.js' ? 'no-cache' : 'public, max-age=600');
    }
    if (p === '/healthz') return json(res, 200, { ok: true });

    if (p === '/api/menu') return json(res, 200, MENU, { 'cache-control': 'public, max-age=60' });

    if (p === '/api/order' && req.method === 'POST') {
      if (limited('order:' + ip, 12, 10 * 60 * 1000)) return json(res, 429, { error: 'استنى شوية وحاول تاني' });
      let body;
      try { body = JSON.parse(await readBody(req)); } catch (e) { return json(res, 400, { error: 'الطلب مش مظبوط' }); }
      const type = body.type === 'delivery' ? 'delivery' : 'pickup';
      const name = clean(body.name, 60);
      const phone = clean(body.phone, 24).replace(/[^\d+]/g, '');
      const address = clean(body.address, 200);
      const notes = clean(body.notes, 200);
      if (name.length < 2) return json(res, 400, { error: 'اكتب اسمك' });
      if (!/^\+?\d{8,15}$/.test(phone)) return json(res, 400, { error: 'رقم الموبايل مش مظبوط' });
      if (type === 'delivery' && address.length < 5) return json(res, 400, { error: 'اكتب العنوان بالتفصيل' });
      const rawItems = Array.isArray(body.items) ? body.items.slice(0, 20) : [];
      if (!rawItems.length) return json(res, 400, { error: 'السلة فاضية' });
      const items = [];
      let subtotal = 0;
      for (const it of rawItems) {
        const qty = Math.max(1, Math.min(20, Number(it && it.qty) || 1));
        if (it && it.kind === 'build') {
          const r = priceSelection(it.sel);
          if (r.error) return json(res, 400, { error: r.error });
          items.push({ kind: 'build', label: 'ساندوتش: ' + r.parts.join(' + '), layers: r.layers, qty, price: r.price });
          subtotal += r.price * qty;
        } else if (it && it.kind === 'combo') {
          const c = MENU.combos.find((x) => x.id === it.id);
          if (!c) return json(res, 400, { error: 'عرض مش موجود' });
          items.push({ kind: 'combo', id: c.id, label: c.name, qty, price: c.price });
          subtotal += c.price * qty;
        } else if (it && it.kind === 'ready') {
          const m = MENU.ready.find((x) => x.id === it.id);
          if (!m) return json(res, 400, { error: 'صنف مش موجود' });
          items.push({ kind: 'ready', id: m.id, label: m.name, qty, price: m.price });
          subtotal += m.price * qty;
        } else {
          return json(res, 400, { error: 'حاجة في السلة مش مظبوطة' });
        }
      }
      const delivery = type === 'delivery' ? MENU.deliveryFee : 0;
      const order = {
        id: crypto.randomBytes(9).toString('hex'),
        created_at: new Date().toISOString(),
        type,
        name,
        phone,
        address: type === 'delivery' ? address : '',
        notes,
        items, subtotal, delivery, total: subtotal + delivery, status: 'new'
      };
      const saved = await store.addOrder(order);
      return json(res, 201, {
        ok: true, order_no: saved.order_no, total: saved.total, delivery: saved.delivery,
        subtotal: saved.subtotal, type, created_at: saved.created_at
      });
    }

    if (p === '/api/auth') {
      const a = await authed(req);
      return json(res, 200, { authed: Boolean(a) });
    }

    if (p === '/api/login' && req.method === 'POST') {
      if (limited('login:' + ip, 8, 10 * 60 * 1000)) return json(res, 429, { error: 'محاولات كتير. استنى ١٠ دقايق' });
      let body;
      try { body = JSON.parse(await readBody(req)); } catch (e) { return json(res, 400, { error: 'bad body' }); }
      const code = clean(body.code, 64);
      const stored = await store.getAuthHash();
      if (!code || !stored || !verifyCode(code, stored)) return json(res, 401, { error: 'الكود غلط' });
      const token = crypto.randomBytes(32).toString('hex');
      await store.createSession(sha256(token), Date.now() + SESSION_MS);
      setSessionCookie(req, res, token, Math.floor(SESSION_MS / 1000));
      return json(res, 200, { ok: true });
    }

    if (p === '/api/logout' && req.method === 'POST') {
      const t = parseCookies(req).es_session;
      if (t) await store.deleteSession(sha256(t));
      clearSessionCookie(req, res);
      return json(res, 200, { ok: true });
    }

    if (p === '/api/orders' && req.method === 'GET') {
      const a = await authed(req);
      if (!a) return json(res, 401, { error: 'auth required' });
      const orders = await store.listOrders(200);
      return json(res, 200, { orders });
    }

    const mStatus = p.match(/^\/api\/orders\/([a-f0-9]{18})$/);
    if (mStatus && req.method === 'POST') {
      const a = await authed(req);
      if (!a) return json(res, 401, { error: 'auth required' });
      let body;
      try { body = JSON.parse(await readBody(req)); } catch (e) { return json(res, 400, { error: 'bad body' }); }
      const status = ['new', 'doing', 'done', 'cancel'].includes(body.status) ? body.status : null;
      if (!status) return json(res, 400, { error: 'status?' });
      const r = await store.setOrderStatus(mStatus[1], status);
      if (!r) return json(res, 404, { error: 'not found' });
      return json(res, 200, { ok: true, id: r.id, status: r.status });
    }

    if (p === '/api/code' && req.method === 'POST') {
      const a = await authed(req);
      if (!a) return json(res, 401, { error: 'auth required' });
      let body;
      try { body = JSON.parse(await readBody(req)); } catch (e) { return json(res, 400, { error: 'bad body' }); }
      const current = clean(body.current, 64);
      const next = clean(body.next, 64);
      if (next.length < 6) return json(res, 400, { error: 'الكود الجديد ٦ حروف أو أرقام على الأقل' });
      const stored = await store.getAuthHash();
      if (!verifyCode(current, stored)) return json(res, 401, { error: 'الكود الحالي غلط' });
      await store.setAuthHash(hashCode(next));
      await store.deleteOtherSessions(a.tokenHash);
      return json(res, 200, { ok: true });
    }

    return json(res, 404, { error: 'not found' });
  } catch (err) {
    console.error('handler error', err && err.message);
    return json(res, 500, { error: 'حصلت مشكلة، حاول تاني' });
  }
});

(async () => {
  try { await store.init(); } catch (e) { console.error('store init failed', e.message); }
  /* the ADMIN_CODE env var in the dashboard is the owner code: if it changed there,
     re-seed the stored hash so the new code takes effect on deploy */
  try {
    const stored = await store.getAuthHash();
    if (process.env.ADMIN_CODE && !verifyCode(process.env.ADMIN_CODE, stored)) {
      await store.setAuthHash(hashCode(process.env.ADMIN_CODE));
      console.log('owner code re-seeded from ADMIN_CODE');
    }
  } catch (e) { console.error('owner code seed failed', e.message); }
  server.listen(PORT, () => console.log('EL SHEIKH listening on ' + PORT + ' (' + (store instanceof PgStore ? 'postgres' : 'file store') + ')'));
})();
