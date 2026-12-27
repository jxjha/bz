/* Shared by every endpoint: database, signing, request handling. */
'use strict';
const crypto = require('crypto');
const { Pool, types } = require('pg');
types.setTypeParser(20, Number);              // bigint counts
types.setTypeParser(1700, Number);            // numeric
types.setTypeParser(1082, v => v);            // keep dates as 'YYYY-MM-DD'

class Fail extends Error {                    // an expected "no", sent to the caller as {error:code}
  constructor(status, code, extra) { super(code); this.status = status; this.code = code; this.extra = extra; }
}

/* ---- settings from the environment ---- */
const dbUrl = () => process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
function secret() {
  const s = process.env.BOOZ_SECRET || '';
  if (s.length < 32) throw new Fail(503, 'not_configured');
  return s;
}

/* ---- database ---- */
let pool;
function db() {
  if (pool) return pool;
  if (!dbUrl()) throw new Fail(503, 'not_configured');
  const u = new URL(dbUrl());
  const local = ['localhost', '127.0.0.1'].includes(u.hostname);
  u.search = '';                              // ssl is set below; pooler hints in the URL are not for pg
  pool = new Pool({
    connectionString: u.toString(), max: 3, idleTimeoutMillis: 5000, connectionTimeoutMillis: 8000,
    // always encrypted; set DATABASE_CA to the provider's certificate to verify the server as well
    ssl: local ? false : process.env.DATABASE_CA ? { ca: process.env.DATABASE_CA } : { rejectUnauthorized: false }
  });
  pool.on('error', () => {});                 // a dropped idle connection is replaced on next use
  return pool;
}
const q = async (text, values) => (await db().query(text, values)).rows;
async function tx(fn) {
  const c = await db().connect();
  try {
    await c.query('begin');
    const out = await fn(async (text, values) => (await c.query(text, values)).rows);
    await c.query('commit');
    return out;
  } catch (e) { await c.query('rollback').catch(() => {}); throw e; } finally { c.release(); }
}
const TODAY = `(now() at time zone 'Asia/Kolkata')::date`;
async function settings(run = q) {
  const out = {};
  for (const r of await run('select key, value from booz.settings')) out[r.key] = r.value;
  return out;
}
const audit = (run, me, action, o = {}) => run(
  'insert into booz.audit (staff_id, who, action, coupon, location, detail) values ($1,$2,$3,$4,$5,$6)',
  [me ? me.id : null, me ? me.name : 'player', action, o.coupon || null, o.location || null, JSON.stringify(o.detail || {})]);

/* ---- signing ---- */
const mac = (kind, text) => crypto.createHmac('sha256', secret()).update(kind + '\n' + text).digest('base64url');
const same = (a, b) => { a = Buffer.from(String(a)); b = Buffer.from(String(b)); return a.length === b.length && crypto.timingSafeEqual(a, b); };
/* signed, readable, expiring token: used for admin game links and passes */
function sign(kind, data, seconds) {
  const body = Buffer.from(JSON.stringify({ ...data, x: Math.floor(Date.now() / 1000) + seconds })).toString('base64url');
  return body + '.' + mac(kind, body);
}
function unsign(kind, token) {
  const [body, sig] = String(token || '').split('.');
  if (!body || !sig || !same(sig, mac(kind, body))) return null;
  try { const d = JSON.parse(Buffer.from(body, 'base64url')); return d.x * 1000 > Date.now() ? d : null; } catch (e) { return null; }
}
const sha = t => crypto.createHash('sha256').update(String(t)).digest('hex');

/* ---- short codes: no 0/O, 1/I/L, so they can be read out loud ---- */
const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const random = (n, abc = ABC) => Array.from({ length: n }, () => abc[crypto.randomInt(abc.length)]).join('');
const newCode = () => 'BOOZ-' + random(6);
const qrText = code => code + '.' + mac('qr', code).slice(0, 16);
/* accepts a scanned QR (signature checked) or a typed code in any spacing */
function readCode(input) {
  const text = String(input || '').trim();
  const m = /^(BOOZ-[0-9A-Z]{6})\.([\w-]{16})$/.exec(text);
  if (m) { if (!same(m[2], mac('qr', m[1]).slice(0, 16))) throw new Fail(400, 'bad_qr'); return m[1]; }
  const t = text.toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/^BOOZ/, '');
  if (!/^[0-9A-Z]{6}$/.test(t)) throw new Fail(400, 'bad_code');
  return 'BOOZ-' + t;
}
/* QR as one SVG path, so the phone needs no QR library */
function qrPath(text) {
  const qr = require('qrcode-generator')(0, 'M'); qr.addData(text); qr.make();
  const n = qr.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) {
    let w = 1; while (x + w < n && qr.isDark(y, x + w)) w++;
    d += `M${x} ${y}h${w}v1h-${w}z`; x += w - 1;
  }
  return { n, d };
}

const maskMobile = m => m ? 'xxxxxx' + m.slice(-4) : '';

/* ---- simple counters against abuse ---- */
async function limit(key, max, seconds) {
  const bucket = Math.floor(Date.now() / 1000 / seconds);
  const [r] = await q(`insert into booz.rate (key, bucket, n) values ($1,$2,1)
    on conflict (key, bucket) do update set n = booz.rate.n + 1 returning n`, [key, bucket]);
  if (Math.random() < 0.01) await q('delete from booz.rate where bucket < $1 and key like $2', [bucket - 1, key.split(':')[0] + ':%']);
  if (r.n > max) throw new Fail(429, 'too_many');
}
const ipKey = req => {
  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  return mac('ip', ip).slice(0, 22);          // the address itself is never stored
};

/* ---- request handling: /api/<file>?do=<action> ---- */
async function readBody(req) {
  let b = req.body;                            // already read by Vercel
  if (b === undefined) {
    const parts = []; let size = 0;
    for await (const p of req) { size += p.length; if (size > 100000) throw new Fail(413, 'too_big'); parts.push(p); }
    b = Buffer.concat(parts).toString('utf8');
  }
  if (Buffer.isBuffer(b)) b = b.toString('utf8');
  if (typeof b === 'string') { if (!b) return {}; try { b = JSON.parse(b); } catch (e) { throw new Fail(400, 'bad_request'); } }
  return b && typeof b === 'object' && !Array.isArray(b) ? b : {};
}
function endpoint(actions) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const send = (status, data) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(data)); };
    try {
      const url = new URL(req.url, 'http://x'), name = url.searchParams.get('do') || '';
      const action = Object.hasOwn(actions, name) ? actions[name] : null;
      if (!action) throw new Fail(404, 'not_found');
      if (req.method !== (action.get ? 'GET' : 'POST')) throw new Fail(405, 'method');
      const out = await action.run({ req, res, query: url.searchParams, body: action.get ? {} : await readBody(req) });
      if (out !== undefined) send(200, out);
    } catch (e) {
      if (e instanceof Fail) return send(e.status, { error: e.code, ...e.extra });
      if (e.code === '42P01' || e.code === '3F000') return send(503, { error: 'not_configured' }); // tables not created yet
      console.error(e);
      send(500, { error: 'server' });
    }
  };
}

const close = () => pool && pool.end();
module.exports = { close, Fail, q, tx, TODAY, settings, audit, mac, same, sign, unsign, sha, random, newCode, qrText, readCode, qrPath, maskMobile, limit, ipKey, endpoint };
