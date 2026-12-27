/* Staff accounts: scrypt passwords, server-side sessions, three roles. */
'use strict';
const crypto = require('crypto');
const { promisify } = require('util');
const { Fail, q, same, sha } = require('./core');
const scrypt = promisify(crypto.scrypt);
const DAYS = 14, COOKIE = 'booz_staff';
const RANK = { staff: 1, manager: 2, owner: 3 };

async function hashPassword(p) {
  const salt = crypto.randomBytes(16);
  return salt.toString('base64url') + '.' + (await scrypt(p, salt, 32)).toString('base64url');
}
async function checkPassword(p, stored) {
  const [salt, hash] = (stored || 'AAAA.AAAA').split('.');     // unknown user: same work, same time
  return same((await scrypt(String(p), Buffer.from(salt, 'base64url'), 32)).toString('base64url'), hash);
}
function cleanUser(b) {
  const username = String(b.username || '').trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) throw new Fail(400, 'bad_username');
  return username;
}
function cleanPassword(b) {
  const p = String(b.password || '');
  if (p.length < 10 || p.length > 200) throw new Fail(400, 'bad_password');
  return p;
}

const cookie = (req, value, age) => {
  const local = /^(localhost|127\.0\.0\.1)(:|$)/.test(req.headers.host || '');
  return `${COOKIE}=${value}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${age}${local ? '' : '; Secure'}`;
};
const token = req => (new RegExp('(?:^|; )' + COOKIE + '=([\\w-]+)').exec(req.headers.cookie || '') || [])[1];

async function startSession(req, res, id) {
  const t = crypto.randomBytes(32).toString('base64url');
  await q('delete from booz.sessions where expires_at < now()');
  await q(`insert into booz.sessions (token_hash, staff_id, expires_at) values ($1,$2, now() + $3 * interval '1 day')`, [sha(t), id, DAYS]);
  await q('update booz.staff set last_login = now() where id = $1', [id]);
  res.setHeader('Set-Cookie', cookie(req, t, DAYS * 86400));
}
async function endSession(req, res) {
  const t = token(req);
  if (t) await q('delete from booz.sessions where token_hash = $1', [sha(t)]);
  res.setHeader('Set-Cookie', cookie(req, '', 0));
}
/* the signed-in person, or a 401/403. The custom header stops other sites from posting with the cookie. */
async function need(req, role = 'staff') {
  if (req.method !== 'GET' && req.headers['x-booz'] !== '1') throw new Fail(403, 'forbidden');
  const t = token(req);
  const [me] = t ? await q(`select s.id, s.username, s.name, s.role, s.location_id from booz.sessions x
    join booz.staff s on s.id = x.staff_id where x.token_hash = $1 and x.expires_at > now() and s.active`, [sha(t)]) : [];
  if (!me) throw new Fail(401, 'signed_out');
  if (RANK[me.role] < RANK[role]) throw new Fail(403, 'forbidden');
  return me;
}
module.exports = { hashPassword, checkPassword, cleanUser, cleanPassword, startSession, endSession, need };
