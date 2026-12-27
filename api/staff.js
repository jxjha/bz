/* The counter: sign in, look up a coupon, redeem it. Plus first-time setup. */
'use strict';
const fs = require('fs'), path = require('path');
const { Fail, q, tx, TODAY, audit, same, readCode, maskMobile, limit, ipKey, settings, endpoint } = require('./_lib/core');
const auth = require('./_lib/auth');

/* Creates the tables and the owner account. With the same key it later re-applies
   the schema after an update, and resets a forgotten owner password. */
const setup = { run: async ({ req, res, body }) => {
  const key = process.env.SETUP_KEY || '';
  if (key.length < 16) throw new Fail(503, 'not_configured');
  await new Promise(r => setTimeout(r, 400));                                  // no table to count tries in yet
  if (!same(body.key || '', key)) throw new Fail(403, 'bad_key');
  const username = auth.cleanUser(body), pass = await auth.hashPassword(auth.cleanPassword(body));
  const me = await tx(async t => {
    await t(`select pg_advisory_xact_lock(hashtext('booz-setup'))`);
    await t(fs.readFileSync(path.join(__dirname, '_lib', 'schema.sql'), 'utf8'));
    const [any] = await t('select count(*) n from booz.staff');
    const [old] = await t('select id, role from booz.staff where username = $1', [username]);
    if (any.n > 0 && (!old || old.role !== 'owner')) throw new Fail(409, 'already_set_up');
    const [s] = old
      ? await t('update booz.staff set pass_hash = $2, active = true where id = $1 returning id, name', [old.id, pass])
      : await t(`insert into booz.staff (username, name, role, pass_hash) values ($1,$2,'owner',$3) returning id, name`, [username, String(body.name || username).trim().slice(0, 40), pass]);
    if (old) await t('delete from booz.sessions where staff_id = $1', [s.id]);
    await audit(t, s, old ? 'owner_password_reset' : 'setup');
    return s;
  });
  await auth.startSession(req, res, me.id);
  return { ok: true };
} };

const login = { run: async ({ req, res, body }) => {
  if (req.headers['x-booz'] !== '1') throw new Fail(403, 'forbidden');
  const username = String(body.username || '').trim().toLowerCase().slice(0, 40);
  await limit('login:' + ipKey(req) + username, 10, 900);
  await limit('loginall:' + username, 60, 900);
  const [s] = await q('select id, pass_hash from booz.staff where username = $1 and active', [username]);
  if (!(await auth.checkPassword(body.password || '', s && s.pass_hash)) || !s) throw new Fail(401, 'bad_login');
  await auth.startSession(req, res, s.id);
  return { ok: true };
} };
const logout = { run: async ({ req, res }) => { await auth.endSession(req, res); return { ok: true }; } };

const me = { get: true, run: async ({ req }) => {
  const m = await auth.need(req);
  return { me: m, locations: await q('select id, name, participating from booz.locations order by sort'), mode: (await settings()).mode };
} };

const LOOK = `select c.*, l.name won_name, r.name redeemed_name, s.name redeemed_who from booz.coupons c join booz.locations l on l.id = c.won_location
  left join booz.locations r on r.id = c.redeemed_location left join booz.staff s on s.id = c.redeemed_by where c.code = $1`;
function view(c) {
  return {
    code: c.code, kind: c.kind, source: c.source, paid: c.paid_minutes, free: c.free_minutes, mobile: maskMobile(c.mobile), won_at: c.won_name, issued: c.issued_at, expires: c.expires_at,
    state: c.status === 'active' && new Date(c.expires_at) < new Date() ? 'expired' : c.status,
    redeemed_at: c.redeemed_at, redeemed_location: c.redeemed_name, redeemed_by: c.redeemed_who, cancel_reason: c.cancel_reason
  };
}
const lookup = { run: async ({ req, body }) => {
  const m = await auth.need(req);
  await limit('lookup:' + m.id, 600, 3600);
  const code = readCode(body.code), [c] = await q(LOOK, [code]);
  if (!c) { await audit(q, m, 'unknown_code', { detail: { code } }); throw new Fail(404, 'no_coupon'); }
  return { coupon: view(c) };
} };

const redeem = { run: async ({ req, body }) => {
  const m = await auth.need(req);
  await limit('redeem:' + m.id, 600, 3600);
  const code = readCode(body.code), at = m.location_id || String(body.location || '');
  const [loc] = await q('select id, participating from booz.locations where id = $1', [at]);
  if (!loc) throw new Fail(400, 'pick_location');
  if (!loc.participating) throw new Fail(409, 'location_off');
  return tx(async t => {
    // one statement decides it: two scanners at the same moment cannot both win
    const [done] = await t(`update booz.coupons set status = 'redeemed', redeemed_at = now(), redeemed_by = $2, redeemed_location = $3
      where code = $1 and status = 'active' and expires_at > now() returning id`, [code, m.id, at]);
    const [c] = await t(LOOK, [code]);
    if (!c) throw new Fail(404, 'no_coupon');
    if (!done) throw new Fail(409, 'not_valid', { coupon: view(c) });
    await audit(t, m, 'redeem', { coupon: code, location: at, detail: { kind: c.kind, source: c.source } });
    return { coupon: view(c) };
  });
} };
const recent = { get: true, run: async ({ req }) => {
  const m = await auth.need(req);
  return { rows: await q(`select code, kind, source, paid_minutes paid, free_minutes free, redeemed_at from booz.coupons
    where redeemed_by = $1 and (redeemed_at at time zone 'Asia/Kolkata')::date = ${TODAY} order by redeemed_at desc limit 50`, [m.id]) };
} };
const password = { run: async ({ req, res, body }) => {
  const m = await auth.need(req);
  await limit('password:' + m.id, 10, 900);
  const [s] = await q('select pass_hash from booz.staff where id = $1', [m.id]);
  if (!(await auth.checkPassword(body.old || '', s.pass_hash))) throw new Fail(401, 'bad_login');
  await q('update booz.staff set pass_hash = $2 where id = $1', [m.id, await auth.hashPassword(auth.cleanPassword(body))]);
  await q('delete from booz.sessions where staff_id = $1', [m.id]);
  await auth.startSession(req, res, m.id);
  await audit(q, m, 'password_changed');
  return { ok: true };
} };

module.exports = endpoint({ setup, login, logout, me, lookup, redeem, recent, password });
