'use strict';
/*
 * Greenapple — site + admin backend. Zero dependencies (Node 18+).
 *   node server.js            -> http://localhost:5173  (site)  /admin/ (panel)
 * Storage: data/db.json   Uploads: uploads/   (set DATA_DIR to move both; see DEPLOY.md)
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;

// Optional .env file next to server.js (KEY=value per line). Real environment variables win.
try {
  for (const line of fs.readFileSync(path.join(ROOT, '.env'), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/i);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
} catch { /* no .env file */ }

// Where content and uploads live. Set DATA_DIR to a folder OUTSIDE the app folder in production,
// so redeploys never touch it (db.json, backups, visits, uploads/ all go inside it).
const DATA = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(ROOT, 'data');
const UPLOADS = process.env.UPLOADS_DIR ? path.resolve(process.env.UPLOADS_DIR) : process.env.DATA_DIR ? path.join(DATA, 'uploads') : path.join(ROOT, 'uploads');
const DB_FILE = path.join(DATA, 'db.json');
const SECRET_FILE = path.join(DATA, '.secret');
const CRED_FILE = path.join(DATA, 'admin-credentials.txt');
const PROD = process.env.NODE_ENV === 'production';
// PORT may be a number, or (on some hosts) a socket/pipe name. When a host supplies PORT, listen on all interfaces.
const PORT = /^\d+$/.test(process.env.PORT || '') ? +process.env.PORT : process.env.PORT || 5173;
const HOST = process.env.HOST || (process.env.PORT ? '0.0.0.0' : '127.0.0.1');
// Number of reverse proxies in front of this server (so visitor IPs and rate limits use the real client IP).
const TRUST_PROXY = Math.max(0, +process.env.TRUST_PROXY || 0);
// Set COOKIE_SECURE=1 once the site is served over https.
const COOKIE_SECURE = process.env.COOKIE_SECURE === '1';
const SESSION_MS = 8 * 60 * 60 * 1000;
// The admin is open (no login) when running locally. In production (NODE_ENV=production) the login is ON
// unless you explicitly set ADMIN_OPEN=1. ADMIN_REQUIRE_LOGIN=1 forces the login on anywhere.
const OPEN_ADMIN = process.env.ADMIN_REQUIRE_LOGIN !== '1' && (!PROD || process.env.ADMIN_OPEN === '1');
// Admin account. ADMIN_PASSWORD (set in the host's settings) is the source of truth: the server applies it at every
// start, so changing it there changes the login. ADMIN_USERNAME defaults to "admin" (pick something less guessable).
const ADMIN_USER = (process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase();
const ENV_PW = process.env.ADMIN_PASSWORD || '';
const WINDOW = 15 * 60 * 1000;      // sign-in throttle window
const SESSION_IDLE_MS = 2 * 60 * 60 * 1000; // signed out after 2 h without activity (8 h at most)
if (!/^[a-z0-9._-]{3,40}$/.test(ADMIN_USER)) { console.error('ADMIN_USERNAME must be 3-40 characters: letters, digits, . _ -'); process.exit(1); }
if (!OPEN_ADMIN && ENV_PW && ENV_PW.length < 12) { console.error('ADMIN_PASSWORD must be at least 12 characters. Refusing to start with a weak admin password.'); process.exit(1); }

fs.mkdirSync(DATA, { recursive: true });
fs.mkdirSync(UPLOADS, { recursive: true });
const BACKUPS = path.join(DATA, 'backups');
const DB_COPIES = path.join(DATA, 'db-copies'); // one full copy of db.json per day, last 14 kept
fs.mkdirSync(DB_COPIES, { recursive: true });
fs.mkdirSync(BACKUPS, { recursive: true });
const VISITS_FILE = path.join(DATA, 'visits.jsonl');

/* ------------------------------------------------------------------ db */
let db;
const uid = () => crypto.randomBytes(5).toString('hex');
const now = () => new Date().toISOString();
function save() {
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_FILE);
}
function hashPw(pw, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, hash: crypto.scryptSync(pw, salt, 64).toString('hex') };
}
function checkPw(pw, u) {
  const h = Buffer.from(crypto.scryptSync(pw, u.salt, 64).toString('hex'));
  const a = Buffer.from(u.hash);
  return h.length === a.length && crypto.timingSafeEqual(h, a);
}
const scryptAsync = (pw, salt) => new Promise((ok, no) => crypto.scrypt(pw, salt, 64, (e, k) => (e ? no(e) : ok(k))));
// Async so a flood of sign-in attempts can't block the whole site while hashing.
async function checkPwAsync(pw, u) {
  const k = await scryptAsync(pw, u.salt);
  const a = Buffer.from(u.hash, 'hex');
  return k.length === a.length && crypto.timingSafeEqual(k, a);
}
const DUMMY_USER = { salt: crypto.randomBytes(16).toString('hex'), hash: '00'.repeat(64) }; // same work for unknown usernames
const COPY_RE = /^db-\d{4}-\d{2}-\d{2}\.json$/;
function loadDb() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch (e) {
    for (const f of fs.readdirSync(DB_COPIES).filter((x) => COPY_RE.test(x)).sort().reverse()) {
      try {
        const d = JSON.parse(fs.readFileSync(path.join(DB_COPIES, f), 'utf8'));
        try { fs.copyFileSync(DB_FILE, DB_FILE + '.corrupt-' + Date.now()); } catch { /* keep going */ }
        console.error(`  db.json was unreadable (${e.message}). Restored the copy from ${f}.`);
        return d;
      } catch { /* try an older copy */ }
    }
    console.error(`  db.json is unreadable (${e.message}) and there is no copy to restore. Not starting, so nothing gets overwritten.`);
    process.exit(1);
  }
}
function dailyCopy() {
  try {
    const f = path.join(DB_COPIES, `db-${new Date().toISOString().slice(0, 10)}.json`);
    if (!fs.existsSync(f)) fs.copyFileSync(DB_FILE, f);
    const all = fs.readdirSync(DB_COPIES).filter((x) => COPY_RE.test(x)).sort();
    all.slice(0, Math.max(0, all.length - 14)).forEach((x) => { try { fs.unlinkSync(path.join(DB_COPIES, x)); } catch { /* ignore */ } });
  } catch { /* a failed copy must never stop the site */ }
}
function init() {
  if (fs.existsSync(DB_FILE)) db = loadDb();
  else { db = require('./seed')(); save(); }
  const base = require('./seed')(); let dirty = false;
  for (const k of ['copy', 'seo', 'theme', 'pageUpdated']) if (!db[k]) { db[k] = base[k]; dirty = true; }
  for (const k of Object.keys(base.copy)) if (typeof db.copy[k] !== 'string') { db.copy[k] = base.copy[k]; dirty = true; }
  if (dirty) save();
  if (!db.users.length) {
    const pw = ENV_PW || crypto.randomBytes(12).toString('base64url');
    db.users.push({ username: ADMIN_USER, ...hashPw(pw), pv: 1 });
    save();
    if (!ENV_PW) {
      fs.writeFileSync(CRED_FILE, `username: ${ADMIN_USER}\npassword: ${pw}\n\nChange it in Admin > Settings. This file is deleted when you do.\n`, { mode: 0o600 });
      console.log(`\n  First run — admin login saved to ${CRED_FILE}\n`);
    }
  }
  const u0 = db.users[0];
  if (ENV_PW) { // the server setting wins; changing it signs everyone out
    if (u0.username !== ADMIN_USER) { u0.username = ADMIN_USER; u0.pv++; save(); }
    if (!checkPw(ENV_PW, u0)) { Object.assign(u0, hashPw(ENV_PW)); u0.pv++; save(); try { fs.unlinkSync(CRED_FILE); } catch { /* none */ } }
  } else if (process.env.ADMIN_USERNAME && u0.username !== ADMIN_USER) { u0.username = ADMIN_USER; u0.pv++; save(); }
  if (PROD && !OPEN_ADMIN && !ENV_PW) console.log('  Warning: ADMIN_PASSWORD is not set; using the password stored in the data folder.');
}
init();
dailyCopy(); setInterval(dailyCopy, 6 * 3600 * 1000).unref();
const SECRET = (() => {
  if (!fs.existsSync(SECRET_FILE)) fs.writeFileSync(SECRET_FILE, crypto.randomBytes(32).toString('hex'));
  return fs.readFileSync(SECRET_FILE, 'utf8').trim();
})();

function logAct(user, text, snap) {
  db.activity.unshift({ t: now(), u: user, a: text, ...(snap ? { snap } : {}) });
  db.activity.length = Math.min(db.activity.length, 200);
}

/* Every content edit keeps the previous state in data/backups/ so it can be undone from the dashboard. */
const CONTENT_KEYS = ['products', 'projects', 'testimonials', 'stats', 'settings', 'copy', 'seo', 'theme', 'pageUpdated'];
const content = () => JSON.parse(JSON.stringify(Object.fromEntries(CONTENT_KEYS.map((k) => [k, db[k]]))));
function commit(who, text, fn) {
  const before = content();
  const result = fn();
  const id = Date.now().toString(36) + uid();
  fs.writeFileSync(path.join(BACKUPS, id + '.json'), JSON.stringify({ id, t: now(), u: who, label: text, data: before }));
  logAct(who, text, id);
  const files = fs.readdirSync(BACKUPS).filter((f) => f.endsWith('.json')).sort();
  files.slice(0, Math.max(0, files.length - 150)).forEach((f) => { try { fs.unlinkSync(path.join(BACKUPS, f)); } catch { /* ignore */ } });
  save();
  return result;
}
const backupExists = (id) => /^[a-z0-9]+$/.test(id || '') && fs.existsSync(path.join(BACKUPS, id + '.json'));

/* ------------------------------------------------------------- helpers */
class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const bad = (m) => new HttpError(400, m);

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', ...headers });
  res.end(body);
}
function json(res, status, obj) {
  send(res, status, JSON.stringify(obj), { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
}
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []; let n = 0, over = false;
    req.on('data', (c) => { if (over) return; n += c.length; if (n > limit) { over = true; chunks.length = 0; } else chunks.push(c); });
    req.on('end', () => (over ? reject(new HttpError(413, 'Payload too large')) : resolve(Buffer.concat(chunks))));
    req.on('error', reject);
  });
}
async function readJson(req, limit = 1e6) {
  const buf = await readBody(req, limit);
  if (!buf.length) return {};
  try { const v = JSON.parse(buf.toString('utf8')); if (v && typeof v === 'object') return v; } catch { /* fall through */ }
  throw bad('Invalid JSON body');
}
const hits = new Map();
function limited(key, max, windowMs) {
  const t = Date.now(); let h = hits.get(key);
  if (!h || h.reset < t) h = { n: 0, reset: t + windowMs };
  h.n++; hits.set(key, h);
  return h.n > max;
}
setInterval(() => { const t = Date.now(); for (const [k, v] of hits) if (v.reset < t) hits.delete(k); }, 60000).unref();
const ipOf = (req) => {
  if (TRUST_PROXY) { // the proxy appends the address it saw; count back from the right so clients can't spoof it
    const f = String(req.headers['x-forwarded-for'] || '').split(',').map((x) => x.trim()).filter(Boolean);
    if (f.length) return f[Math.max(0, f.length - TRUST_PROXY)];
  }
  return req.socket.remoteAddress || '';
};

/* ---------------------------------------------------------------- auth */
// Throttle: `max` attempts per window, then a block that doubles on every repeat (15 min, 30 min ... up to 24 h).
const guards = new Map();
const secsLeft = (g) => Math.max(0, Math.ceil((g.until - Date.now()) / 1000));
function guardHit(key, max, windowMs) { // call at the START of an attempt (so parallel floods are counted too); returns seconds blocked, or 0
  const t = Date.now(); let g = guards.get(key);
  if (!g) g = { n: 0, reset: t + windowMs, strikes: 0, until: 0, seen: t };
  g.seen = t; guards.set(key, g);
  if (g.until > t) return secsLeft(g);
  if (g.reset < t) { g.n = 0; g.reset = t + windowMs; }
  if (++g.n > max) { g.strikes++; g.until = t + Math.min(15 * 60 * 1000 * 2 ** (g.strikes - 1), 24 * 3600 * 1000); g.n = 0; return secsLeft(g); }
  return 0;
}
function guardBlock(key) { const t = Date.now(); const g = guards.get(key) || { n: 0, reset: t, strikes: 0, until: 0, seen: t }; g.strikes++; g.until = t + Math.min(15 * 60 * 1000 * 2 ** (g.strikes - 1), 24 * 3600 * 1000); g.seen = t; guards.set(key, g); }
function guardClear(key) { const g = guards.get(key); if (g) { g.n = 0; g.strikes = 0; g.until = 0; } }
setInterval(() => { const t = Date.now(); for (const [k, g] of guards) if (g.until < t && g.seen < t - 24 * 3600 * 1000) guards.delete(k); }, 10 * 60 * 1000).unref();
const tooMany = (secs) => new HttpError(429, secs >= 7200 ? `Too many attempts. Try again in ${Math.ceil(secs / 3600)} hours.` : `Too many attempts. Try again in ${Math.max(1, Math.ceil(secs / 60))} minutes.`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Sign-in events (data/security.log) so you can see who is trying to get in.
const SEC_LOG = path.join(DATA, 'security.log');
let secWrites = 0;
function secEvent(ev, ip, user) {
  const line = JSON.stringify({ t: now(), ev, ip, ...(user ? { user: String(user).slice(0, 40) } : {}) });
  if (ev !== 'login') console.log('  [security]', line);
  try {
    fs.appendFileSync(SEC_LOG, line + '\n');
    if (++secWrites % 50 === 0 && fs.statSync(SEC_LOG).size > 512 * 1024) fs.renameSync(SEC_LOG, SEC_LOG + '.1');
  } catch { /* logging must never break sign-in */ }
}
function secRecent(n) {
  try { return fs.readFileSync(SEC_LOG, 'utf8').trim().split('\n').slice(-n).reverse().map((l) => JSON.parse(l)); } catch { return []; }
}

// Server-side sessions: signing out (or "sign out everywhere") really ends them; restarting the server ends them all.
const SESSIONS = new Map(); // sid -> { exp, seen }
setInterval(() => { const t = Date.now(); for (const [k, v] of SESSIONS) if (v.exp < t || v.seen < t - SESSION_IDLE_MS) SESSIONS.delete(k); }, 5 * 60 * 1000).unref();
function sign(p) {
  const b = Buffer.from(JSON.stringify(p)).toString('base64url');
  return b + '.' + crypto.createHmac('sha256', SECRET).update(b).digest('base64url');
}
function readTok(tok) {
  if (!tok || !tok.includes('.')) return null;
  const [b, sig] = tok.split('.');
  const want = crypto.createHmac('sha256', SECRET).update(b).digest('base64url');
  if (!sig || sig.length !== want.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null;
  try { const p = JSON.parse(Buffer.from(b, 'base64url').toString()); return p && p.exp > Date.now() ? p : null; } catch { return null; }
}
function verify(tok) {
  const p = readTok(tok); if (!p) return null;
  const sess = SESSIONS.get(p.sid); const t = Date.now();
  if (!sess || sess.exp < t || sess.seen < t - SESSION_IDLE_MS) { SESSIONS.delete(p.sid); return null; }
  const u = db.users.find((x) => x.username === p.u);
  if (!u || u.pv !== p.pv) return null;
  sess.seen = t;
  return u;
}
function cookie(req, name) {
  const m = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(name + '='));
  return m ? m.slice(name.length + 1) : '';
}
const sessionCookie = (v, maxAge) => `ga_sid=${v}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${COOKIE_SECURE ? '; Secure' : ''}`;
function startSession(res, u) {
  const sid = crypto.randomBytes(16).toString('hex'); const exp = Date.now() + SESSION_MS;
  SESSIONS.set(sid, { exp, seen: Date.now() });
  if (SESSIONS.size > 50) for (const k of SESSIONS.keys()) { if (SESSIONS.size <= 50) break; SESSIONS.delete(k); } // oldest first
  res.setHeader('Set-Cookie', sessionCookie(sign({ u: u.username, pv: u.pv, sid, exp }), SESSION_MS / 1000));
}
// Cross-site request check for changes: if the browser says where a request came from, it must be this site.
function checkOrigin(req) {
  const o = req.headers.origin; if (!o) return;
  const ok = [req.headers.host, String(req.headers['x-forwarded-host'] || '').split(',')[0].trim(), process.env.PUBLIC_HOST].filter(Boolean);
  let host = ''; try { host = new URL(o).host; } catch { /* invalid */ }
  if (!ok.includes(host)) throw new HttpError(403, 'Request blocked (wrong origin)');
}

/* ---------------------------------------------------------- validation */
const IMG_PATH = /^(img|uploads)\/[\w.\-]+\.(webp|png|jpe?g)$/i;
const str = (max, req = false) => ({ t: 's', max, req });
const imgf = () => ({ t: 'i' });
const boolf = (def = true) => ({ t: 'b', def });
const SPECS = {
  products: { name: str(80, true), category: str(60, true), description: str(400), image: imgf(), featured: boolf(false), published: boolf() },
  projects: { name: str(80, true), location: str(80), published: boolf() },
  testimonials: { name: str(80, true), role: str(80), firm: str(120), quote: str(600, true), photo: imgf(), published: boolf() }
};
function clean(spec, body) {
  const out = {};
  for (const [k, f] of Object.entries(spec)) {
    const v = body[k];
    if (f.t === 'b') { out[k] = v === undefined ? f.def : !!v; continue; }
    const s = v == null ? '' : String(v).trim();
    if (f.req && !s) throw bad(`${k[0].toUpperCase() + k.slice(1)} is required`);
    if (f.t === 's') {
      if (s.length > f.max) throw bad(`${k} must be at most ${f.max} characters`);
      if (/[<>]/.test(s)) throw bad(`${k} can't contain < or > characters`);
      out[k] = s;
    } else {
      if (s && !IMG_PATH.test(s)) throw bad('Invalid image path');
      out[k] = s;
    }
  }
  return out;
}

/* ------------------------------------------------------------ pages / time */
const DAY = 864e5, IST = 19800000;                       // dates are shown in India time
const dayIdx = (t) => Math.floor((t + IST) / DAY);
const DEFAULT_THEME = require('./seed')().theme;
const COPY = {
  note: ['Hero note', 120, 1], intro: ['Intro paragraph', 300, 3], card1: ['Card: Engineered Durability', 200, 2], card2: ['Card: Five Factories', 200, 2],
  card3: ['Card: Precision Installation', 200, 2], vision: ['Vision', 300, 3], mission: ['Mission', 300, 3], values: ['Values', 300, 3],
  projects: ['Projects intro', 200, 2], about_lead: ['Hero paragraph', 300, 3], story1: ['Story, paragraph 1', 500, 4], story2: ['Story, paragraph 2', 500, 4], leaders: ['Leadership intro', 300, 3]
};
const SHARED = ['vision', 'mission', 'values'];
const PAGES = {
  home: { title: 'Home', url: '/', fields: ['note', 'intro', 'card1', 'card2', 'card3', 'vision', 'mission', 'values', 'projects'] },
  about: { title: 'About', url: '/about.html', fields: ['about_lead', 'story1', 'story2', 'vision', 'mission', 'values', 'leaders'] }
};

/* ------------------------------------------------------------ visitor tracker */
let visits = [];
try { visits = fs.readFileSync(VISITS_FILE, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { /* none yet */ }
const VISIT_KEEP_MS = 120 * 864e5, VISIT_MAX = 300000; // analytics only looks back 90 days
function pruneVisits() {
  const cut = Date.now() - VISIT_KEEP_MS, before = visits.length;
  visits = visits.filter((r) => r.t >= cut);
  if (visits.length === before) return;
  try { const tmp = VISITS_FILE + '.tmp'; fs.writeFileSync(tmp, visits.map((r) => JSON.stringify(r)).join('\n') + (visits.length ? '\n' : '')); fs.renameSync(tmp, VISITS_FILE); } catch { /* keep the old file */ }
}
pruneVisits(); setInterval(pruneVisits, 24 * 3600 * 1000).unref();
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|curl|wget|python|monitor|lighthouse|pingdom|uptime|scan|http-client|axios|node-fetch/i;
function trackVisit(req, res, pagePath) {
  if (req.method !== 'GET' || !req.headers['user-agent'] || BOT.test(req.headers['user-agent'])) return;
  if (/prefetch|prerender/i.test(req.headers['sec-purpose'] || req.headers.purpose || '')) return;
  if (/[?&]adminpreview=1\b/.test(req.url)) return;          // the admin's page preview is not a visit
  if (verify(cookie(req, 'ga_sid'))) return;                 // the admin's own visits are left out
  if (visits.length >= VISIT_MAX || limited('vis:' + ipOf(req), 300, 3600 * 1000)) return; // a flood can't fill the disk or skew the stats
  let vid = cookie(req, 'ga_v');
  if (!/^[a-f0-9]{16}$/.test(vid)) { vid = crypto.randomBytes(8).toString('hex'); res.setHeader('Set-Cookie', `ga_v=${vid}; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000${COOKIE_SECURE ? '; Secure' : ''}`); }
  let ref = '';
  try { const u = new URL(req.headers.referer || ''); if (u.host !== req.headers.host) ref = u.host.replace(/^www\./, '').slice(0, 80); } catch { /* no referrer */ }
  const row = { t: Date.now(), v: vid, p: pagePath, r: ref };
  visits.push(row);
  fs.appendFile(VISITS_FILE, JSON.stringify(row) + '\n', () => {});
}
function visitStats(days) {
  const today = dayIdx(Date.now()), from = today - (days - 1);
  const rows = visits.filter((r) => dayIdx(r.t) >= from);
  const byV = new Map();
  for (const r of rows) { if (!byV.has(r.v)) byV.set(r.v, []); byV.get(r.v).push(r.t); }
  let sessions = 0;
  for (const ts of byV.values()) { ts.sort((a, b) => a - b); sessions++; for (let i = 1; i < ts.length; i++) if (ts[i] - ts[i - 1] > 30 * 60 * 1000) sessions++; }
  const per = new Map();
  for (const r of rows) { const d = dayIdx(r.t); if (!per.has(d)) per.set(d, { v: new Set(), n: 0 }); const e = per.get(d); e.v.add(r.v); e.n++; }
  const perDay = [];
  for (let d = from; d <= today; d++) { const e = per.get(d); perDay.push({ date: new Date(d * DAY).toISOString().slice(0, 10), visitors: e ? e.v.size : 0, views: e ? e.n : 0 }); }
  const tally = (f) => { const m = new Map(); rows.forEach((r) => { const k = f(r); m.set(k, (m.get(k) || 0) + 1); }); return [...m].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, n]) => ({ name, n })); };
  const t = perDay[perDay.length - 1];
  return {
    days, visitors: byV.size, visits: sessions, views: rows.length, perVisit: sessions ? +(rows.length / sessions).toFixed(1) : 0,
    todayViews: t.views, todayVisitors: t.visitors, perDay, pages: tally((r) => r.p), sources: tally((r) => r.r || 'Direct'),
    live: new Set(visits.filter((r) => r.t > Date.now() - 5 * 60 * 1000).map((r) => r.v)).size,
    lastView: visits.length ? new Date(visits[visits.length - 1].t).toISOString() : null
  };
}

/* ------------------------------------------------------------ public API */
function publicContent() {
  const pub = (a) => a.filter((x) => x.published);
  return {
    products: pub(db.products).map(({ id, name, category, description, image, featured }) => ({ id, name, category, description, image, featured })),
    projects: pub(db.projects).map(({ id, name, location }) => ({ id, name, location })),
    testimonials: pub(db.testimonials).map(({ id, name, role, firm, photo, quote }) => ({ id, name, role, firm, photo, quote })),
    stats: db.stats.map(({ key, value, suffix }) => ({ key, value, suffix })),
    settings: db.settings,
    copy: db.copy
  };
}
// Runs before main.js: exposes content + binds [data-stat] / [data-bind] / [data-tid] elements.
const RUNTIME = `
(function(C){
  window.GA_CONTENT=C;
  var $=function(s){return [].slice.call(document.querySelectorAll(s))};
  (C.stats||[]).forEach(function(s){$('[data-stat="'+s.key+'"]').forEach(function(el){
    el.dataset.count=s.value;el.dataset.suffix=s.suffix||'';
    el.textContent=Number(s.value).toLocaleString('en-IN')+(s.suffix||'');});});
  var cp=C.copy||{};
  $('[data-copy]').forEach(function(el){var v=cp[el.dataset.copy];if(typeof v==='string'&&v)el.textContent=v;});
  var st=C.settings||{};
  $('[data-bind]').forEach(function(el){
    var k=el.dataset.bind,v=st[k];if(!v)return;el.textContent=v;
    if(k==='email')el.href='mailto:'+encodeURIComponent(v).replace('%40','@');
    if(k==='phone')el.href='tel:'+v.replace(/[^\\d+]/g,'');
    if(k==='instagram')el.href='https://instagram.com/'+v.replace(/[^\\w.]/g,'');});
  (C.testimonials||[]).forEach(function(t){
    $('[data-tid="'+t.id+'"]').forEach(function(a){
      var q=a.querySelector('q'),b=a.querySelector('footer b'),sp=a.querySelectorAll('footer span'),im=a.querySelector('img');
      if(q)q.textContent=t.quote;if(b)b.textContent=t.name;
      if(sp[0])sp[0].textContent=t.role||'';if(sp[1])sp[1].textContent=t.firm||'';
      if(im&&t.photo){im.src=t.photo;im.alt=t.name;}});});
})(`;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
async function handleEnquiry(req, res) {
  const ip = ipOf(req);
  if (limited('enq:' + ip, 5, 60 * 60 * 1000) || limited('enq:all', 60, 60 * 60 * 1000)) throw new HttpError(429, 'Too many enquiries. Please try again later.');
  if (!/^application\/json/.test(req.headers['content-type'] || '')) throw bad('Expected JSON');
  const b = await readJson(req, 20000);
  if (b.website) return json(res, 200, { ok: true }); // honeypot: pretend success
  const name = String(b.name || '').trim().slice(0, 100);
  const email = String(b.email || '').trim().slice(0, 150);
  const phone = String(b.phone || '').trim().slice(0, 30);
  const company = String(b.company || '').trim().slice(0, 120);
  const product = String(b.product || '').trim().slice(0, 80);
  const message = String(b.message || '').trim().slice(0, 2000);
  if (!name) throw bad('Please enter your name');
  if (!email && !phone) throw bad('Please enter an email or phone number');
  if (email && !EMAIL_RE.test(email)) throw bad('Please enter a valid email');
  if (!message) throw bad('Please write a short message');
  db.enquiries.unshift({ id: uid(), name, email, phone, company, product, message, status: 'new', note: '', createdAt: now() });
  while (db.enquiries.length > 5000) { // keep the inbox bounded: drop the oldest archived one first
    let i = db.enquiries.length - 1; while (i > 0 && db.enquiries[i].status !== 'archived') i--;
    db.enquiries.splice(db.enquiries[i].status === 'archived' ? i : db.enquiries.length - 1, 1);
  }
  save();
  json(res, 201, { ok: true });
}

/* ------------------------------------------------------------ admin API */
function listMedia() {
  const out = [];
  const scan = (dir, prefix, source) => {
    if (!fs.existsSync(dir)) return;
    for (const f of fs.readdirSync(dir)) {
      if (!/\.(webp|png|jpe?g)$/i.test(f) || /^logo/i.test(f)) continue;
      const st = fs.statSync(path.join(dir, f));
      out.push({ path: `${prefix}/${f}`, name: f, size: st.size, source, mtime: st.mtimeMs });
    }
  };
  scan(path.join(ROOT, 'img'), 'img', 'site');
  scan(UPLOADS, 'uploads', 'upload');
  return out.sort((a, b) => (a.source === b.source ? b.mtime - a.mtime : a.source === 'upload' ? -1 : 1));
}
function sniff(buf) {
  if (buf.length > 12 && buf.slice(0, 4).toString('latin1') === 'RIFF' && buf.slice(8, 12).toString('latin1') === 'WEBP') return 'webp';
  if (buf.length > 8 && buf[0] === 0x89 && buf.slice(1, 4).toString('latin1') === 'PNG') return 'png';
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  return null;
}
const csvCell = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
};
function imageInUse(p) {
  return db.products.some((x) => x.image === p) || db.testimonials.some((x) => x.photo === p);
}

async function admin(req, res, pathname, method) {
  const sub = pathname.slice('/api/admin'.length);

  if (method !== 'GET' && method !== 'HEAD') checkOrigin(req);
  if (sub === '/login' && method === 'POST') {
    const ip = ipOf(req);
    const wait = guardHit('ip:' + ip, 8, WINDOW); // counted before any hashing; cleared on success
    if (wait) { secEvent('blocked', ip); throw tooMany(wait); }
    const b = await readJson(req, 2000);
    if (b.website) { guardBlock('ip:' + ip); secEvent('bot', ip); await sleep(500); throw new HttpError(401, 'Wrong username or password'); } // hidden trap field: only bots fill it
    const name = String(b.username || '').trim().toLowerCase().slice(0, 60);
    const pw = String(b.password || '').slice(0, 256);
    const u = db.users.find((x) => x.username === name);
    if (u) { const w = guardHit('acct:' + u.username, 10, WINDOW); if (w) { secEvent('locked', ip, name); throw tooMany(w); } }
    const ok = (await checkPwAsync(pw, u || DUMMY_USER)) && u;
    if (!ok) { secEvent('failed', ip, name); await sleep(300 + Math.random() * 300); throw new HttpError(401, 'Wrong username or password'); }
    guardClear('ip:' + ip); guardClear('acct:' + u.username);
    startSession(res, u);
    secEvent('login', ip, u.username);
    logAct(u.username, 'Signed in'); save();
    return json(res, 200, { user: u.username });
  }
  if (sub === '/logout' && method === 'POST') {
    const p = readTok(cookie(req, 'ga_sid')); if (p) SESSIONS.delete(p.sid);
    res.setHeader('Set-Cookie', sessionCookie('', 0));
    return json(res, 200, { ok: true });
  }

  const user = verify(cookie(req, 'ga_sid')) || (OPEN_ADMIN ? db.users[0] : null);
  if (sub === '/me' && method === 'GET') return json(res, 200, { user: user ? user.username : null, open: OPEN_ADMIN, pwManaged: !!ENV_PW });
  if (!user) throw new HttpError(401, 'Not signed in');
  if (method !== 'GET' && req.headers['x-ga'] !== '1') throw new HttpError(403, 'Missing header');
  const who = user.username;
  let m;

  if (sub === '/summary' && method === 'GET') {
    const byStatus = { new: 0, read: 0, replied: 0, archived: 0 };
    db.enquiries.forEach((e) => { byStatus[e.status] = (byStatus[e.status] || 0) + 1; });
    const today = dayIdx(Date.now());
    const days = [];
    for (let d = today - 13; d <= today; d++) days.push({ date: new Date(d * DAY).toISOString().slice(0, 10), n: db.enquiries.filter((e) => dayIdx(Date.parse(e.createdAt)) === d).length });
    const vs = visitStats(7);
    return json(res, 200, {
      pages: Object.keys(PAGES).length,
      media: listMedia().length,
      enquiries: { total: db.enquiries.length, today: db.enquiries.filter((e) => dayIdx(Date.parse(e.createdAt)) === today).length, ...byStatus },
      products: { total: db.products.length, live: db.products.filter((x) => x.published).length, featured: db.products.filter((x) => x.featured && x.published).length },
      projects: { total: db.projects.length, live: db.projects.filter((x) => x.published).length },
      testimonials: { total: db.testimonials.length, live: db.testimonials.filter((x) => x.published).length },
      editsToday: db.activity.filter((a) => a.snap && dayIdx(Date.parse(a.t)) === today).length,
      recentEdits: db.activity.filter((a) => a.snap && backupExists(a.snap)).slice(0, 6),
      visitors: { week: vs.visitors, views: vs.views, live: vs.live },
      days, recent: db.enquiries.slice(0, 5), activity: db.activity.slice(0, 12)
    });
  }

  /* undo: restore the content as it was before a given edit (enquiries and users are never touched) */
  if ((m = sub.match(/^\/restore\/([a-z0-9]+)$/)) && method === 'POST') {
    if (!backupExists(m[1])) throw new HttpError(404, 'That backup is no longer available');
    const snap = JSON.parse(fs.readFileSync(path.join(BACKUPS, m[1] + '.json'), 'utf8'));
    commit(who, `Undo to before “${snap.label}”`, () => { for (const k of CONTENT_KEYS) if (snap.data[k] !== undefined) db[k] = snap.data[k]; });
    return json(res, 200, { ok: true });
  }

  /* pages: editable copy + SEO */
  if (sub === '/pages' && method === 'GET') {
    return json(res, 200, Object.entries(PAGES).map(([id, pg]) => ({ id, title: pg.title, url: pg.url, fields: pg.fields.length, updated: db.pageUpdated[id] || null })));
  }
  if ((m = sub.match(/^\/pages\/(\w+)$/)) && PAGES[m[1]]) {
    const id = m[1], pg = PAGES[id], defaults = require('./seed')().copy;
    if (method === 'GET') {
      return json(res, 200, { id, title: pg.title, url: pg.url, seo: db.seo[id], fields: pg.fields.map((k) => ({ key: k, label: COPY[k][0], max: COPY[k][1], rows: COPY[k][2], shared: SHARED.includes(k) ? Object.keys(PAGES).filter((x) => x !== id).map((x) => PAGES[x].title) : [], value: db.copy[k], default: defaults[k] })) });
    }
    if (method === 'PUT') {
      const b = await readJson(req, 50000);
      const copy = {};
      for (const k of pg.fields) {
        if (b.copy && b.copy[k] !== undefined) {
          const v = String(b.copy[k]).trim();
          if (!v) throw bad(`${COPY[k][0]} can't be empty`);
          if (v.length > COPY[k][1]) throw bad(`${COPY[k][0]} must be at most ${COPY[k][1]} characters`);
          copy[k] = v;
        }
      }
      const seo = { title: String((b.seo || {}).title ?? db.seo[id].title).trim(), description: String((b.seo || {}).description ?? db.seo[id].description).trim() };
      if (!seo.title || seo.title.length > 120) throw bad('Page title is required (max 120 characters)');
      if (seo.description.length > 300) throw bad('Description must be at most 300 characters');
      commit(who, `Edited ${pg.title} page`, () => { Object.assign(db.copy, copy); db.seo[id] = seo; db.pageUpdated[id] = now(); });
      return json(res, 200, { ok: true });
    }
  }

  /* theme colours */
  if (sub === '/theme') {
    if (method === 'GET') return json(res, 200, { vars: db.theme, defaults: DEFAULT_THEME });
    if (method === 'PUT') {
      const vars = (await readJson(req, 5000)).vars || {};
      const next = {};
      for (const k of Object.keys(DEFAULT_THEME)) {
        const v = String(vars[k] ?? db.theme[k]).trim();
        if (!/^#[0-9a-f]{6}$/i.test(v)) throw bad(`${k}: use a colour like #A8CF45`);
        next[k] = v.toUpperCase();
      }
      commit(who, 'Changed theme colours', () => { db.theme = next; });
      return json(res, 200, { vars: db.theme });
    }
  }

  /* visitors */
  if (sub === '/visitors' && method === 'GET') {
    const d = [7, 30, 90].includes(+new URL(req.url, 'http://x').searchParams.get('days')) ? +new URL(req.url, 'http://x').searchParams.get('days') : 30;
    return json(res, 200, visitStats(d));
  }

  /* collections: products / projects / testimonials */
  if ((m = sub.match(/^\/(products|projects|testimonials)(?:\/([\w-]+))?$/))) {
    const [, coll, id] = m; const list = db[coll]; const spec = SPECS[coll]; const one = coll.slice(0, -1);
    if (!id && method === 'GET') return json(res, 200, list);
    if (!id && method === 'POST') {
      const item = { id: uid(), ...clean(spec, await readJson(req)) };
      commit(who, `Added ${one} “${item.name}”`, () => list.push(item));
      return json(res, 201, item);
    }
    if (id === 'reorder' && method === 'POST') {
      const ids = (await readJson(req)).ids;
      if (!Array.isArray(ids) || ids.length !== list.length || new Set(ids).size !== ids.length) throw bad('Invalid order');
      const map = new Map(list.map((x) => [x.id, x]));
      if (!ids.every((i) => map.has(i))) throw bad('Invalid order');
      commit(who, `Reordered ${coll}`, () => { db[coll] = ids.map((i) => map.get(i)); });
      return json(res, 200, db[coll]);
    }
    const idx = list.findIndex((x) => x.id === id);
    if (idx < 0) throw new HttpError(404, 'Not found');
    if (method === 'PUT') {
      const next = { id, ...clean(spec, { ...list[idx], ...(await readJson(req)) }) };
      commit(who, `Edited ${one} “${next.name}”`, () => { list[idx] = next; });
      return json(res, 200, next);
    }
    if (method === 'DELETE') {
      commit(who, `Deleted ${one} “${list[idx].name}”`, () => { list.splice(idx, 1); });
      return json(res, 200, { ok: true });
    }
  }

  /* enquiries */
  if (sub === '/enquiries' && method === 'GET') return json(res, 200, db.enquiries);
  if (sub === '/enquiries.csv' && method === 'GET') {
    const head = ['Date', 'Status', 'Name', 'Email', 'Phone', 'Company', 'Product', 'Message', 'Note'];
    const rows = db.enquiries.map((e) => [e.createdAt, e.status, e.name, e.email, e.phone, e.company, e.product, e.message, e.note]);
    const csv = [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
    return send(res, 200, csv, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="greenapple-enquiries.csv"', 'Cache-Control': 'no-store' });
  }
  if ((m = sub.match(/^\/enquiries\/(\w+)$/))) {
    const idx = db.enquiries.findIndex((x) => x.id === m[1]);
    if (idx < 0) throw new HttpError(404, 'Not found');
    if (method === 'PUT') {
      const b = await readJson(req, 20000);
      const e = db.enquiries[idx];
      if (b.status !== undefined) {
        if (!['new', 'read', 'replied', 'archived'].includes(b.status)) throw bad('Invalid status');
        e.status = b.status;
      }
      if (b.note !== undefined) e.note = String(b.note).slice(0, 1000);
      save();
      return json(res, 200, e);
    }
    if (method === 'DELETE') {
      const [gone] = db.enquiries.splice(idx, 1);
      logAct(who, `Deleted enquiry from ${gone.name}`); save();
      return json(res, 200, { ok: true });
    }
  }

  /* stats */
  if (sub === '/stats') {
    if (method === 'GET') return json(res, 200, db.stats);
    if (method === 'PUT') {
      const items = (await readJson(req)).items;
      if (!Array.isArray(items)) throw bad('Invalid stats');
      const next = db.stats.map((x) => ({ ...x }));
      for (const it of items) {
        const s = next.find((x) => x.key === it.key);
        if (!s) throw bad('Unknown stat');
        const v = Number(it.value);
        if (!Number.isInteger(v) || v < 0 || v > 1e7) throw bad(`${s.label}: enter a whole number`);
        const label = String(it.label ?? s.label).trim().slice(0, 40);
        if (!label) throw bad('Label is required');
        s.value = v; s.label = label; s.suffix = it.suffix === '+' ? '+' : '';
      }
      commit(who, 'Updated site statistics', () => { db.stats = next; });
      return json(res, 200, db.stats);
    }
  }

  /* settings + password */
  if (sub === '/settings') {
    if (method === 'GET') return json(res, 200, db.settings);
    if (method === 'PUT') {
      const b = await readJson(req, 10000);
      const s = {};
      for (const [k, max] of [['email', 120], ['phone', 30], ['instagram', 60], ['corporate', 300], ['display', 300]]) {
        s[k] = String(b[k] ?? '').trim();
        if (s[k].length > max) throw bad(`${k} is too long`);
      }
      if (!EMAIL_RE.test(s.email)) throw bad('Enter a valid email');
      commit(who, 'Updated contact details', () => { db.settings = s; });
      return json(res, 200, s);
    }
  }
  if (sub === '/password' && method === 'POST') {
    if (ENV_PW) throw bad('The password is set on the server (ADMIN_PASSWORD). Change it in your hosting settings.');
    const wait = guardHit('pwchg:' + who, 5, WINDOW); if (wait) throw tooMany(wait);
    const b = await readJson(req, 2000);
    if (!(await checkPwAsync(String(b.current || '').slice(0, 256), user))) { secEvent('pw-failed', ipOf(req), who); await sleep(400); throw bad('Current password is wrong'); }
    const next = String(b.next || '').slice(0, 256);
    if (next.length < 12) throw bad('New password must be at least 12 characters');
    Object.assign(user, hashPw(next)); user.pv++; guardClear('pwchg:' + who);
    logAct(who, 'Changed password'); save(); secEvent('pw-changed', ipOf(req), who);
    try { fs.unlinkSync(CRED_FILE); } catch { /* already gone */ }
    startSession(res, user); // every other session is now signed out
    return json(res, 200, { ok: true });
  }
  if (sub === '/logout-all' && method === 'POST') {
    user.pv++; logAct(who, 'Signed out of all devices'); save(); secEvent('logout-all', ipOf(req), who);
    startSession(res, user);
    return json(res, 200, { ok: true });
  }
  if (sub === '/security' && method === 'GET') return json(res, 200, secRecent(30));

  if (sub === '/diagnostics' && method === 'GET') {
    const socketIp = req.socket.remoteAddress || '';
    const xff = String(req.headers['x-forwarded-for'] || '');
    const xffList = xff.split(',').map((x) => x.trim()).filter(Boolean);
    const proto = TRUST_PROXY ? String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() : '';
    const https = !!req.socket.encrypted || proto === 'https';
    const peerPrivate = /^(::1$|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::ffff:(127|10|192\.168)\.|f[cd][0-9a-f]{2}:|fe80:)/i.test(socketIp);
    const rel = path.relative(ROOT, DATA);
    const writable = (d) => { try { const f = path.join(d, '.w' + uid()); fs.writeFileSync(f, 'x'); fs.unlinkSync(f); return true; } catch { return false; } };
    const local = /^(127\.|::1$|::ffff:127\.)/.test(ipOf(req));
    const checks = [];
    const add = (level, title, detail) => checks.push({ level, title, detail });
    // login
    if (!OPEN_ADMIN) add('ok', 'Admin login is on', 'Sign-in is required, with throttling and server-side sessions.');
    else add(local && !PROD ? 'warn' : 'bad', 'Admin is open (no login)', local && !PROD ? 'Fine on your own computer. On a live server set NODE_ENV=production.' : 'Anyone can edit the site and read enquiries. Set NODE_ENV=production and restart.');
    add(ENV_PW ? 'ok' : 'warn', ENV_PW ? 'Password comes from the server settings' : 'Password is stored in the data folder', ENV_PW ? 'Change it in your hosting settings (ADMIN_PASSWORD) and restart.' : 'Set ADMIN_PASSWORD (12+ characters) in your hosting settings so you control it there.');
    if (ADMIN_USER === 'admin') add('warn', 'Username is "admin"', 'Attackers try this name first. Set ADMIN_USERNAME to something else.');
    // storage
    const inside = rel && !rel.startsWith('..') && !path.isAbsolute(rel);
    add(writable(DATA) ? (inside && PROD ? 'warn' : 'ok') : 'bad', writable(DATA) ? 'Data folder is writable' : 'Data folder is NOT writable', `${DATA}${inside && PROD ? ' — this is inside the app folder, so a redeploy could wipe it. Set DATA_DIR to a folder outside the app.' : ''}`);
    add(writable(UPLOADS) ? 'ok' : 'bad', writable(UPLOADS) ? 'Uploads folder is writable' : 'Uploads folder is NOT writable', UPLOADS);
    try { const n = fs.readdirSync(DB_COPIES).filter((x) => COPY_RE.test(x)).length; add(n ? 'ok' : 'warn', 'Daily copies of the database', n ? `${n} kept (one per day, last 14).` : 'None yet; the first is made at start-up.'); } catch { /* skip */ }
    // https
    if (https) add(COOKIE_SECURE ? 'ok' : 'warn', COOKIE_SECURE ? 'HTTPS and secure cookies' : 'HTTPS is on but COOKIE_SECURE is not set', COOKIE_SECURE ? 'The sign-in cookie only travels over https.' : 'Set COOKIE_SECURE=1 and restart so the sign-in cookie is https-only.');
    else add(PROD ? 'warn' : 'ok', 'This page was not opened over https', PROD ? 'Turn on SSL in your hosting, then set COOKIE_SECURE=1.' : 'Fine on your own computer.');
    // proxy / visitor address
    if (!TRUST_PROXY && xffList.length) add('bad', 'A proxy is in front but TRUST_PROXY is 0', `Every visitor looks like ${socketIp}, so one person's wrong passwords (or 5 contact-form messages) can block everyone, and visitor stats are wrong. Set TRUST_PROXY=${xffList.length} and restart.`);
    else if (!TRUST_PROXY) add('ok', 'No proxy detected', 'Visitors are identified by their own connecting address.');
    else if (!xffList.length) add('warn', `TRUST_PROXY is ${TRUST_PROXY} but no X-Forwarded-For header arrived`, 'The app falls back to the connecting address, which is safe. If your host does use a proxy, check the number; if there is none, set TRUST_PROXY=0.');
    else if (xffList.length < TRUST_PROXY) add('warn', 'Fewer proxy addresses than TRUST_PROXY', `The header has ${xffList.length} address(es) but TRUST_PROXY is ${TRUST_PROXY}. Lower it to ${xffList.length}.`);
    else add(xffList.length > TRUST_PROXY ? 'warn' : 'ok', xffList.length > TRUST_PROXY ? `Header has ${xffList.length} addresses, TRUST_PROXY is ${TRUST_PROXY}` : 'Visitor address detection works', `Your address as the app sees it: ${ipOf(req)}. Compare it with your real public IP (search "what is my IP"). ${xffList.length > TRUST_PROXY ? 'If it shows a proxy address instead of yours, raise TRUST_PROXY to ' + xffList.length + '.' : ''}`);
    if (TRUST_PROXY && !peerPrivate && !local) add('warn', 'The proxy connects from a public address', `Connecting address: ${socketIp}. Normal for a hosting provider, but if the app is ever reachable directly, set TRUST_PROXY=0 so visitors can't fake their address.`);
    add(PROD ? 'ok' : 'warn', PROD ? 'Production mode' : 'Not in production mode', PROD ? 'NODE_ENV=production.' : 'Set NODE_ENV=production on the live server.');
    return json(res, 200, { ip: ipOf(req), socket: socketIp, forwardedFor: xff, trustProxy: TRUST_PROXY, checks });
  }

  /* media */
  if (sub === '/media' && method === 'GET') return json(res, 200, listMedia());
  if (sub === '/media' && method === 'POST') {
    const buf = await readBody(req, 8 * 1024 * 1024);
    const ext = sniff(buf);
    if (!ext) throw bad('Only WEBP, PNG or JPG images are allowed');
    let base = 'image';
    try { base = decodeURIComponent(String(req.headers['x-filename'] || 'image')); } catch { /* keep default */ }
    base = base.replace(/\.[^.]*$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'image';
    const name = `${base}-${Date.now().toString(36)}.${ext}`;
    fs.writeFileSync(path.join(UPLOADS, name), buf);
    logAct(who, `Uploaded ${name}`); save();
    return json(res, 201, { path: `uploads/${name}`, name, size: buf.length, source: 'upload' });
  }
  if ((m = sub.match(/^\/media\/([\w.\-]+)$/)) && method === 'DELETE') {
    const p = `uploads/${m[1]}`;
    const file = path.join(UPLOADS, m[1]);
    if (!fs.existsSync(file)) throw new HttpError(404, 'Not found (only uploaded files can be deleted)');
    if (imageInUse(p)) throw new HttpError(409, 'This image is used by a product or testimonial');
    fs.unlinkSync(file); logAct(who, `Deleted ${m[1]}`); save();
    return json(res, 200, { ok: true });
  }

  throw new HttpError(404, 'Not found');
}

/* -------------------------------------------------------------- static */
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2'
};
const PRIVATE = new Set(['server.js', 'seed.js', 'package.json']);
// Top-level folders that are never served (plus the data folder, if it sits inside the app folder).
const BLOCKED_TOP = new Set(['data', 'node_modules']);
{ const r = path.relative(ROOT, DATA); if (r && !r.startsWith('..') && !path.isAbsolute(r)) BLOCKED_TOP.add(r.split(path.sep)[0]); }
const ADMIN_CSP = "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; frame-ancestors 'none'";

const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function servePage(req, res, id, file, pagePath) {
  fs.readFile(path.join(ROOT, file), 'utf8', (err, html) => {
    if (err) return send(res, 404, 'Not found');
    const seo = db.seo[id] || {};
    if (seo.title) html = html.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(seo.title)}</title>`);
    if (seo.description) html = html.replace(/<meta name="description" content="[^"]*">/, () => `<meta name="description" content="${esc(seo.description)}">`);
    const changed = Object.keys(DEFAULT_THEME).filter((k) => String(db.theme[k]).toUpperCase() !== DEFAULT_THEME[k].toUpperCase() && /^#[0-9a-f]{6}$/i.test(db.theme[k]));
    if (changed.length) html = html.replace('</head>', () => `<style>:root{${changed.map((k) => `--${k}:${db.theme[k]}`).join(';')}}</style>\n</head>`);
    trackVisit(req, res, pagePath);
    send(res, 200, req.method === 'HEAD' ? '' : html, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
  });
}

function serveStatic(req, res, pathname) {
  let rel;
  try { rel = decodeURIComponent(pathname); } catch { return send(res, 400, 'Bad request'); }
  if (rel.endsWith('/')) rel += 'index.html';
  rel = rel.replace(/^\/+/, '');
  const parts = rel.split('/');
  if (parts.some((p) => p.startsWith('.') || p === '..' || p.includes('\0') || p.includes('\\')) || PRIVATE.has(rel) || BLOCKED_TOP.has(parts[0])) {
    return send(res, 404, 'Not found');
  }
  const ext = path.extname(rel).toLowerCase();
  const type = MIME[ext];
  const base = parts[0] === 'uploads' && parts.length > 1 ? UPLOADS : ROOT; // uploads may live outside the app folder
  const file = base === UPLOADS ? path.join(UPLOADS, parts.slice(1).join('/')) : path.join(ROOT, rel);
  if (!type || !file.startsWith(base + path.sep)) return send(res, 404, 'Not found');
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'Not found');
    const h = { 'Content-Type': type, 'Content-Length': st.size, 'Cache-Control': /^image\//.test(type) ? 'public, max-age=3600' : 'no-cache' };
    if (parts[0] === 'admin') { h['Content-Security-Policy'] = ADMIN_CSP; h['X-Frame-Options'] = 'DENY'; }
    res.writeHead(200, { 'X-Content-Type-Options': 'nosniff', ...h });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}

/* --------------------------------------------------------------- server */
let proxyHinted = false;
function proxyHint(req) { // one log line if TRUST_PROXY looks wrong; details in Admin > Settings > Deployment check
  if (proxyHinted) return; proxyHinted = true;
  const has = !!req.headers['x-forwarded-for'];
  if (!TRUST_PROXY && has) console.warn('  [setup] X-Forwarded-For is present but TRUST_PROXY=0: visitors will all look like one address. Set TRUST_PROXY=1.');
  else if (TRUST_PROXY && !has) console.warn(`  [setup] TRUST_PROXY=${TRUST_PROXY} but no X-Forwarded-For header on the first request. Check the number.`);
}
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    const p = url.pathname, method = req.method;
    if (COOKIE_SECURE) res.setHeader('Strict-Transport-Security', 'max-age=15552000');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN'); // public pages can't be framed by other sites (admin pages send DENY)
    if (p !== '/healthz') proxyHint(req);
    if (p === '/admin' || p.startsWith('/admin/') || p.startsWith('/api/admin/')) { res.setHeader('X-Robots-Tag', 'noindex, nofollow'); res.setHeader('Referrer-Policy', 'no-referrer'); }
    if (p === '/healthz') return send(res, 200, 'ok', { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' });
    if (p === '/content.js') {
      return send(res, 200, RUNTIME + JSON.stringify(publicContent()) + ');', { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'no-cache' });
    }
    if (p === '/api/content' && method === 'GET') return json(res, 200, publicContent());
    if (p === '/api/enquiries' && method === 'POST') return await handleEnquiry(req, res);
    if (p.startsWith('/api/admin/') ) return await admin(req, res, p, method);
    if (p.startsWith('/api/')) throw new HttpError(404, 'Not found');
    if (p === '/admin') return send(res, 302, '', { Location: '/admin/' });
    if (method !== 'GET' && method !== 'HEAD') throw new HttpError(405, 'Method not allowed');
    if (p === '/' || p === '/index.html') return servePage(req, res, 'home', 'index.html', '/');
    if (p === '/about.html') return servePage(req, res, 'about', 'about.html', '/about.html');
    { // any other top-level page (products.html, projects.html, contact.html ...) also gets theme colours + visitor tracking
      const pg = p.match(/^\/([a-z0-9-]+)\.html$/);
      if (pg && fs.existsSync(path.join(ROOT, pg[1] + '.html'))) return servePage(req, res, pg[1], pg[1] + '.html', p);
    }
    serveStatic(req, res, p);
  } catch (e) {
    const status = e.status || 500;
    if (status === 500) console.error(e);
    if (!res.headersSent) json(res, status, { error: status === 500 ? 'Server error' : e.message });
  }
});
server.headersTimeout = 20000;   // slow-loris protection: headers must arrive within 20 s
server.requestTimeout = 120000;  // a whole request (an 8 MB upload) within 2 min
server.keepAliveTimeout = 5000;
process.on('unhandledRejection', (e) => console.error('unhandledRejection', e));
process.on('uncaughtException', (e) => console.error('uncaughtException', e)); // keep serving; state is file-backed and written synchronously
const where = typeof PORT === 'number' ? `http://localhost:${PORT}` : `socket ${PORT}`;
const started = () => {
  console.log(`  Greenapple site   ${where}/`);
  console.log(`  Admin panel       ${where}/admin/   ${OPEN_ADMIN ? '(OPEN — no login; set NODE_ENV=production or ADMIN_REQUIRE_LOGIN=1 to enable it)' : '(login required)'}`);
  console.log(`  Data folder       ${DATA}\n  Uploads folder    ${UPLOADS}`);
};
if (typeof PORT === 'number') server.listen(PORT, HOST, started); else server.listen(PORT, started);
