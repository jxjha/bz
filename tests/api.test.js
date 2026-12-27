/* End-to-end tests against a real Postgres. They create and drop their own database.
   TEST_DATABASE_URL=postgres://user:pass@localhost:5432/postgres npm test */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), crypto = require('crypto');
const { Client } = require('pg');
const ADMIN_URL = process.env.TEST_DATABASE_URL;
const NAME = 'booz_test_' + crypto.randomBytes(4).toString('hex');
let server, base, sql;
const uuid = () => crypto.randomUUID();
const RUN = { time: 92, d: 1500, rings: 4, over: 2, bell: 5, score: 4000, model: 'gov1' };
let phone = 9800000000; const mobile = () => String(++phone);

async function call(path, body, cookie, headers = {}) {
  const r = await fetch(base + path, { method: body === undefined ? 'GET' : 'POST', headers: { 'x-booz': '1', ...(cookie ? { cookie } : {}), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text(); let data; try { data = JSON.parse(text); } catch (e) { data = text; }
  return { status: r.status, data, cookie: (r.headers.get('set-cookie') || '').split(';')[0], headers: r.headers };
}
let visitor = 0;
const claim = (o, ip) => call('/api/play?do=claim', { claim: uuid(), device: uuid(), mobile: mobile(), level: 'sabarmati', run: RUN, ...o }, null, { 'x-real-ip': ip || '10.0.0.' + ++visitor });
const signin = async (username, password) => (await call('/api/staff?do=login', { username, password })).cookie;
let owner, manager, staff;

test.before(async () => {
  assert.ok(ADMIN_URL, 'set TEST_DATABASE_URL to a Postgres you can create databases on');
  const c = new Client(ADMIN_URL); await c.connect(); await c.query('create database ' + NAME); await c.end();
  const u = new URL(ADMIN_URL); u.pathname = '/' + NAME;
  Object.assign(process.env, { DATABASE_URL: u.toString(), BOOZ_SECRET: 't'.repeat(40), SETUP_KEY: 'setup-key-for-tests' });
  sql = new Client(u.toString()); await sql.connect();
  server = require('../tools/dev-server.js')(); await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = 'http://127.0.0.1:' + server.address().port;
});
test.after(async () => {
  if (server) server.close();
  if (sql) await sql.end();
  await require('../api/_lib/core').close();
  const c = new Client(ADMIN_URL); await c.connect(); await c.query(`drop database if exists ${NAME} with (force)`); await c.end();
});

test('before setup the game gets a clear "not ready" answer', async () => {
  const r = await claim({}); assert.equal(r.status, 503); assert.equal(r.data.error, 'not_configured');
});
test('setup: wrong key refused, right key makes the owner once', async () => {
  const b = { username: 'janmesh', name: 'Owner', password: 'owner-pass-123' };
  assert.equal((await call('/api/staff?do=setup', { ...b, key: 'nope' })).status, 403);
  assert.equal((await call('/api/staff?do=setup', { ...b, key: 'setup-key-for-tests' })).status, 200);
  assert.equal((await call('/api/staff?do=setup', { ...b, username: 'second', key: 'setup-key-for-tests' })).data.error, 'already_set_up');
  assert.equal((await call('/api/staff?do=setup', { ...b, password: 'owner-pass-456', key: 'setup-key-for-tests' })).status, 200);
  assert.equal(await signin('janmesh', 'owner-pass-123'), '');
  owner = await signin('janmesh', 'owner-pass-456'); assert.match(owner, /^booz_staff=/);
});
test('roles: staff can only scan, managers cannot manage people or go live', async () => {
  for (const [username, role] of [['meena', 'manager'], ['raj', 'staff']])
    assert.equal((await call('/api/admin?do=staff', { username, name: username, role, password: 'long-enough-1' }, owner)).status, 200);
  manager = await signin('meena', 'long-enough-1'); staff = await signin('raj', 'long-enough-1');
  for (const a of ['summary', 'config', 'log', 'export&what=coupons']) assert.equal((await call('/api/admin?do=' + a, undefined, staff)).status, 403, a);
  for (const a of ['settings', 'offer', 'cancel', 'location', 'search', 'link', 'staff']) assert.equal((await call('/api/admin?do=' + a, {}, staff)).status, 403, a);
  assert.equal((await call('/api/admin?do=staff', { username: 'x12', name: 'x', role: 'owner', password: 'long-enough-1' }, manager)).status, 403);
  assert.equal((await call('/api/admin?do=settings', { mode: 'live' }, manager)).status, 403);
  assert.equal((await call('/api/admin?do=export&what=players', undefined, manager)).status, 403);
  assert.equal((await call('/api/admin?do=config', undefined, manager)).data.staff, null);
  assert.equal((await call('/api/admin?do=summary')).status, 401);
  assert.equal((await call('/api/admin?do=settings', { golden_paused: true }, manager, { 'x-booz': '' })).status, 403, 'cross-site post');
  assert.equal((await call('/api/admin?do=staff', { id: 1, name: 'Owner', role: 'staff' }, owner)).data.error, 'not_yourself');
});
test('a new system starts in demo mode', async () => {
  const r = await claim({}); assert.equal(r.status, 200); assert.equal(r.data.coupon.source, 'demo');
  assert.equal((await call('/api/admin?do=settings', { mode: 'live' }, owner)).data.settings.mode, 'live');
  assert.equal((await claim({})).data.coupon.source, 'live');
});
test('normal coupon: 30 paid + 10 free, 7 days, ends at midnight in India', async () => {
  const { coupon: c } = (await claim({})).data;
  assert.match(c.code, /^BOOZ-[2-9A-HJKMNP-Z]{6}$/); assert.deepEqual([c.paid, c.free, c.kind, c.state], [30, 10, 'normal', 'active']);
  assert.match(new Date(c.expires).toISOString(), /T18:29:59/);
  const days = (new Date(c.expires) - Date.now()) / 864e5; assert.ok(days >= 7 && days <= 8, String(days));
  assert.deepEqual(c.where, ['Sabarmati Riverfront']); assert.ok(c.qr.n >= 21 && c.qr.d.length > 100);
});
test('one coupon per mobile per day, whatever the format, and no leak to another phone', async () => {
  const m = mobile(), device = uuid(), a = await claim({ mobile: m, device });
  for (const v of ['+91 ' + m, '0' + m, '91' + m]) {
    const r = await claim({ mobile: v }); assert.equal(r.status, 409); assert.equal(r.data.error, 'mobile_used_today'); assert.equal(r.data.coupon, undefined);
  }
  const again = await claim({ mobile: m, device }); assert.equal(again.data.already, true); assert.equal(again.data.coupon.code, a.data.coupon.code);
});
test('same request twice, or ten at once, makes one coupon', async () => {
  const b = { claim: uuid(), device: uuid(), mobile: mobile() };
  assert.equal(new Set((await Promise.all([claim(b), claim(b), claim(b)])).map(r => r.data.coupon.code)).size, 1);
  const m = mobile(), many = await Promise.all(Array.from({ length: 10 }, () => claim({ mobile: m })));
  assert.equal(many.filter(r => r.status === 200).length, 1);
});
test('one phone cannot collect for many numbers', async () => {
  const device = uuid(), out = []; for (let i = 0; i < 4; i++) out.push((await claim({ device })).status);
  assert.deepEqual(out, [200, 200, 200, 409]);
});
test('bad input is refused', async () => {
  for (const o of [{ mobile: '12345' }, { mobile: '5800000000' }, { level: 'nowhere' }, { claim: 'x' }, { device: '' }, { run: {} }, { run: { time: 10, d: 1500 } }, { run: { time: 'NaN', d: 1 } }])
    assert.equal((await claim(o)).status, 400, JSON.stringify(o));
  assert.equal((await call('/api/play?do=constructor', {})).status, 404);
  assert.equal((await call('/api/play?do=claim')).status, 405);
});
test('redeem: once only, even with two scanners at the same moment', async () => {
  const m = mobile(), { code } = (await claim({ mobile: m })).data.coupon;
  const look = (await call('/api/staff?do=lookup', { code: code.toLowerCase().replace('-', ' ') }, staff)).data.coupon;
  assert.equal(look.state, 'active'); assert.equal(look.mobile, 'xxxxxx' + m.slice(-4)); assert.ok(!JSON.stringify(look).includes(m));
  const r = await Promise.all(Array.from({ length: 6 }, () => call('/api/staff?do=redeem', { code, location: 'sabarmati' }, staff)));
  assert.equal(r.filter(x => x.status === 200).length, 1);
  const no = r.find(x => x.status === 409); assert.equal(no.data.coupon.state, 'redeemed'); assert.equal(no.data.coupon.redeemed_by, 'raj');
  assert.equal((await call('/api/staff?do=redeem', { code, location: 'sabarmati' })).status, 401);
});
test('redeem is refused at a place that is switched off, and when expired', async () => {
  const { code } = (await claim({})).data.coupon;
  assert.equal((await call('/api/staff?do=redeem', { code, location: 'kankaria' }, staff)).data.error, 'location_off');
  assert.equal((await call('/api/staff?do=redeem', { code, location: '' }, staff)).data.error, 'pick_location');
  await sql.query(`update booz.coupons set expires_at = now() - interval '1 minute' where code = $1`, [code]);
  assert.equal((await call('/api/staff?do=redeem', { code, location: 'sabarmati' }, staff)).data.coupon.state, 'expired');
});
test('QR: real one accepted, forged one refused', async () => {
  const { code } = (await claim({})).data.coupon, { qrText } = require('../api/_lib/core');
  assert.equal((await call('/api/staff?do=lookup', { code: qrText(code) }, staff)).data.coupon.code, code);
  assert.equal((await call('/api/staff?do=lookup', { code: code + '.AAAAAAAAAAAAAAAA' }, staff)).data.error, 'bad_qr');
  assert.equal((await call('/api/staff?do=lookup', { code: 'BOOZ-222222' }, staff)).data.error, 'no_coupon');
});
test('staff tied to one place always redeem there', async () => {
  await call('/api/admin?do=location', { id: 'atal', participating: true, golden_cap: 1 }, owner);
  await call('/api/admin?do=staff', { username: 'atal1', name: 'Atal desk', role: 'staff', location_id: 'atal', password: 'long-enough-1' }, owner);
  const c = await signin('atal1', 'long-enough-1'), { code } = (await claim({})).data.coupon;
  assert.equal((await call('/api/staff?do=redeem', { code, location: 'sabarmati' }, c)).data.coupon.redeemed_location, 'Atal Sarovar, Rajkot');
});
test('Golden: cap holds under a rush, needs the find, stops when paused, once in 30 days', async () => {
  const gold = (await call('/api/admin?do=config', undefined, owner)).data.offers.find(o => o.kind === 'golden');
  assert.equal((await call('/api/admin?do=offer', { ...gold, chance: 1 }, owner)).status, 200);
  assert.equal((await claim({ level: 'sabarmati' })).data.coupon.kind, 'normal', 'not found in the ride');
  assert.equal((await claim({ level: 'kankaria', golden: true })).data.coupon.kind, 'normal', 'place switched off');
  const winner = mobile(), first = (await claim({ level: 'sabarmati', golden: true, mobile: winner })).data.coupon;
  assert.deepEqual([first.kind, first.paid, first.free], ['golden', 0, 30]);
  const rush = await Promise.all(Array.from({ length: 12 }, () => claim({ level: 'sabarmati', golden: true })));
  assert.ok(rush.every(r => r.status === 200)); assert.equal(rush.filter(r => r.data.coupon.kind === 'golden').length, 2, 'cap 3 a day');
  await call('/api/admin?do=location', { id: 'sabarmati', participating: true, golden_cap: 50 }, manager);
  await sql.query(`update booz.coupons set issued_day = issued_day - 5 where mobile = $1`, ['91' + winner]);
  assert.equal((await claim({ golden: true, mobile: winner })).data.coupon.kind, 'normal', 'won 5 days ago');
  await call('/api/admin?do=settings', { golden_paused: true }, manager);
  assert.equal((await claim({ golden: true })).data.coupon.kind, 'normal', 'paused');
  await call('/api/admin?do=settings', { golden_paused: false }, manager);
  assert.equal((await claim({ golden: true })).data.coupon.kind, 'golden');
  assert.ok(!/chance|probab/.test(JSON.stringify((await claim({ golden: true })).data)), 'the odds are never sent to players');
});
test('admin mode: link becomes a pass; test coupons have no limits and never count', async () => {
  assert.equal((await call('/api/admin?do=link', { hours: 1 }, staff)).status, 403);
  const { link, qr } = (await call('/api/admin?do=link', { hours: 1 }, manager)).data; assert.ok(qr.n);
  const { pass } = (await call('/api/play?do=pass', { link: link.split('admin=')[1] })).data;
  const before = (await call('/api/admin?do=summary&source=live', undefined, owner)).data.totals.issued;
  const m = mobile(), device = uuid();
  for (let i = 0; i < 6; i++) { const c = (await claim({ mobile: m, device, pass, level: 'unity', golden: i % 2 === 0 })).data.coupon; assert.equal(c.source, 'admin'); assert.equal(c.kind, i % 2 ? 'normal' : 'golden'); }
  assert.equal((await call('/api/admin?do=summary&source=live', undefined, owner)).data.totals.issued, before);
  assert.equal((await claim({ pass: pass + 'x' })).status, 401);
  assert.equal((await call('/api/play?do=pass', { link: pass })).status, 401, 'a pass is not a link');
  await call('/api/admin?do=staff', { id: 2, name: 'meena', role: 'manager', active: false }, owner);
  assert.equal((await claim({ pass })).status, 401, 'pass ends with the account');
  assert.equal((await call('/api/admin?do=summary', undefined, manager)).status, 401);
  await call('/api/admin?do=staff', { id: 2, name: 'meena', role: 'manager', active: true }, owner); manager = await signin('meena', 'long-enough-1');
});
test('share: friend gets the run, names are cleaned, opens are counted', async () => {
  const ghost = Array.from({ length: 180 }, (_, i) => [i % 200 - 100, i * 8]);
  const { id } = (await call('/api/play?do=share', { level: 'nagoa', model: 'gov1', name: '<img src=x onerror=1>', score: 4321, time: 88.4, ghost })).data;
  const g = (await call('/api/play?do=ghost&s=' + id)).data; assert.equal(g.score, 4321); assert.equal(g.level, 'nagoa'); assert.equal(g.ghost.length, 180); assert.doesNotMatch(g.name, /[<>="]/);
  assert.equal((await call('/api/play?do=ghost&s=zzzzzzzz')).status, 404);
  assert.equal((await call('/api/play?do=share', { level: 'nagoa', ghost: [] })).status, 400);
});
test('coupon refresh works only from the phone that owns it', async () => {
  const device = uuid(), { code } = (await claim({ device })).data.coupon;
  assert.equal((await call('/api/play?do=coupons', { device, codes: [code] })).data.coupons.length, 1);
  assert.equal((await call('/api/play?do=coupons', { device: uuid(), codes: [code] })).data.coupons.length, 0);
});
test('counters: only known names, capped per message', async () => {
  await call('/api/play?do=stats', { ev: [{ m: 'ride', l: 'sabarmati', n: 9999 }, { m: 'evil', n: 5 }, null, { m: 'open', l: '<x>', n: 1 }] });
  const { counts } = (await call('/api/admin?do=summary', undefined, owner)).data; assert.equal(counts.ride, 50); assert.equal(counts.open, 1); assert.equal(counts.evil, undefined);
});
test('search, cancel, summary, export', async () => {
  const m = mobile(), { code } = (await claim({ mobile: m })).data.coupon;
  assert.equal((await call('/api/admin?do=search', { q: m }, manager)).data.rows[0].code, code);
  assert.equal((await call('/api/admin?do=search', { q: code }, manager)).data.rows.length, 1);
  assert.equal((await call('/api/admin?do=cancel', { code }, manager)).data.error, 'missing_text');
  assert.equal((await call('/api/admin?do=cancel', { code, reason: '=fraud' }, manager)).status, 200);
  assert.equal((await call('/api/staff?do=redeem', { code, location: 'sabarmati' }, staff)).data.coupon.state, 'cancelled');
  const s = (await call('/api/admin?do=summary&days=7', undefined, manager)).data; assert.equal(s.byDay.length, 7); assert.equal(s.byDay.at(-1).issued + s.byDay.at(-6).issued, s.totals.issued); assert.ok(s.totals.redeemed >= 2);
  const csv = await call('/api/admin?do=export&what=coupons', undefined, owner); assert.match(csv.headers.get('content-type'), /csv/); assert.ok(csv.data.includes(m)); assert.ok(csv.data.includes("'=fraud"));
  const actions = (await call('/api/admin?do=log', undefined, manager)).data.rows.map(r => r.action); for (const a of ['cancel', 'export', 'redeem', 'issue', 'settings']) assert.ok(actions.includes(a) || actions.length === 100, a);
});
test('offers: edits are checked and never change coupons already won', async () => {
  const { code } = (await claim({})).data.coupon, o = (await call('/api/admin?do=config', undefined, owner)).data.offers.find(x => x.kind === 'normal');
  assert.equal((await call('/api/admin?do=offer', { ...o, free_minutes: -5 }, manager)).status, 400);
  assert.equal((await call('/api/admin?do=offer', { ...o, free_minutes: 15 }, manager)).status, 200);
  assert.equal((await claim({})).data.coupon.free, 15); assert.equal((await call('/api/staff?do=lookup', { code }, staff)).data.coupon.free, 10);
  await call('/api/admin?do=offer', { ...o, active: false }, manager); assert.equal((await claim({})).data.error, 'offers_paused');
});
test('the game is told only about places where Golden is really on', async () => {
  const at = async () => (await call('/api/play?do=offer')).data.golden;
  await call('/api/admin?do=offer', { ...(await call('/api/admin?do=config', undefined, owner)).data.offers.find(x => x.kind === 'normal'), active: true }, manager);
  await call('/api/admin?do=settings', { golden_paused: false }, manager);
  assert.ok((await at()).includes('sabarmati')); assert.ok(!(await at()).includes('devka'));
  await call('/api/admin?do=settings', { golden_paused: true }, manager); assert.deepEqual(await at(), []);
});
test('one connection cannot claim without end', async () => {
  const out = []; for (let i = 0; i < 61; i++) out.push((await claim({ mobile: '1' }, '10.9.9.9')).status);
  assert.equal(out[0], 400); assert.equal(out[60], 429);
});
test('password guessing is stopped', async () => {
  let last; for (let i = 0; i < 12; i++) last = await call('/api/staff?do=login', { username: 'raj', password: 'wrong' + i }); assert.equal(last.status, 429);
});
test('the web server does not hand out private files', async () => {
  for (const p of ['/.env', '/.git/config', '/node_modules/pg/package.json', '/..%2f..%2fetc/passwd']) assert.equal((await fetch(base + p)).status, 404, p);
});
