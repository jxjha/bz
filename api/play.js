/* Everything the public game asks for. Called only after a win, on a share,
   when the player opens "Coupons", or as the page closes - never while loading or riding. */
'use strict';
const { Fail, q, tx, TODAY, settings, audit, sign, unsign, sha, random, newCode, qrText, qrPath, limit, ipKey, endpoint } = require('./_lib/core');

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const int = (v, lo, hi) => { v = Math.round(Number(v)); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo; };
const uuid = v => { if (!UUID.test(String(v))) throw new Fail(400, 'bad_request'); return String(v).toLowerCase(); };
const PASS_DAYS = 30;

function indianMobile(v) {
  const d = String(v || '').replace(/\D/g, '').replace(/^0+/, '').replace(/^91(?=\d{10}$)/, '');
  if (!/^[6-9]\d{9}$/.test(d)) throw new Fail(400, 'bad_mobile');
  return '91' + d;
}
/* a browser can always lie, so this only stops the lazy ones; the daily limits are the real guard */
function checkRun(r) {
  r = r && typeof r === 'object' ? r : {};
  const run = { time: Number(r.time), d: Number(r.d), rings: int(r.rings, 0, 8), over: int(r.over, 0, 99), bell: int(r.bell, 0, 99), score: int(r.score, 0, 1e6), model: String(r.model || '').slice(0, 10) };
  if (!(run.time >= 5 && run.time < 3600) || !(run.d >= 0 && run.d <= 1700) || run.d / run.time > 45) throw new Fail(400, 'bad_run');
  return run;
}
/* the staff member behind an admin pass, if they still work here */
async function passHolder(token) {
  const p = token ? unsign('pass', token) : null;
  if (!p) return null;
  return (await q(`select id, name from booz.staff where id = $1 and active and role in ('owner','manager')`, [p.s]))[0] || null;
}

const COUPON = `select c.*, o.title, o.title_gu from booz.coupons c join booz.offers o on o.id = c.offer_id`;
async function view(c, run = q) {
  const where = await run('select name, name_gu from booz.locations where participating order by sort');
  return {
    code: c.code, kind: c.kind, source: c.source, title: c.title, title_gu: c.title_gu, paid: c.paid_minutes, free: c.free_minutes,
    expires: c.expires_at, state: c.status === 'active' && new Date(c.expires_at) < new Date() ? 'expired' : c.status,
    where: where.map(w => w.name), where_gu: where.map(w => w.name_gu || w.name), qr: qrPath(qrText(c.code))
  };
}

const claim = { run: async ({ req, body }) => {
  await limit('claim:' + ipKey(req), 60, 3600);
  const id = uuid(body.claim), device = sha(uuid(body.device)), mobile = indianMobile(body.mobile), run = checkRun(body.run);
  const level = String(body.level || '');
  const admin = body.pass ? await passHolder(body.pass) : null;
  if (body.pass && !admin) throw new Fail(401, 'pass_ended');

  return tx(async t => {
    await t(`select pg_advisory_xact_lock(hashtext($1))`, [mobile]);         // one claim per mobile at a time
    const [old] = await t(COUPON + ' where c.claim_id = $1', [id]);           // same request again (lost signal)
    if (old) { if (old.device_hash !== device) throw new Fail(400, 'bad_request'); return { coupon: await view(old, t) }; }

    const [loc] = await t('select * from booz.locations where id = $1', [level]);
    if (!loc) throw new Fail(400, 'bad_request');
    const set = await settings(t), source = admin ? 'admin' : set.mode === 'live' ? 'live' : 'demo';

    if (!admin) {
      const [today] = await t(COUPON + ` where c.mobile = $1 and c.source = $2 and c.issued_day = ${TODAY}`, [mobile, source]);
      if (today) {                                                            // the code is shown again only on the phone that won it
        if (today.device_hash === device) return { coupon: await view(today, t), already: true };
        throw new Fail(409, 'mobile_used_today');
      }
      const [{ n }] = await t(`select count(*) n from booz.coupons where device_hash = $1 and source = $2 and issued_day = ${TODAY}`, [device, source]);
      if (n >= Number(set.device_daily_max || 3)) throw new Fail(409, 'phone_used_today');
    }

    const offers = await t(`select * from booz.offers where active and (starts_on is null or starts_on <= ${TODAY})
      and (ends_on is null or ends_on >= ${TODAY}) order by id desc`);
    const normal = offers.find(o => o.kind === 'normal'), gold = offers.find(o => o.kind === 'golden');
    let offer = normal;
    if (gold && admin && body.golden) offer = gold;
    else if (gold && !admin && body.golden === true && loc.participating && set.golden_paused !== true && Math.random() < gold.chance) {
      await t('select 1 from booz.locations where id = $1 for update', [level]); // count and insert as one step per place
      const [g] = await t(`select
        (select count(*) from booz.coupons where kind = 'golden' and source = $1 and won_location = $2 and issued_day = ${TODAY} and status <> 'cancelled') today,
        (select count(*) from booz.coupons where kind = 'golden' and source = $1 and mobile = $3 and issued_day > ${TODAY} - $4::int) mine`,
        [source, level, mobile, Number(set.golden_days || 30)]);
      if (g.today < loc.golden_cap && g.mine === 0) offer = gold;
    }
    if (!offer) throw new Fail(409, 'offers_paused');

    const share = /^[0-9A-Za-z]{8}$/.test(String(body.share)) ? body.share : null;
    await t(`insert into booz.players (mobile, marketing_ok, lang, from_share) values ($1,$2,$3,$4)
      on conflict (mobile) do update set marketing_ok = booz.players.marketing_ok or excluded.marketing_ok, lang = excluded.lang`,
      [mobile, body.marketing === true, body.lang === 'gu' ? 'gu' : 'en', share]);
    let made;
    for (let i = 0; !made && i < 5; i++) [made] = await t(`insert into booz.coupons
      (code, claim_id, device_hash, source, kind, offer_id, paid_minutes, free_minutes, mobile, won_location, issued_day, expires_at, run)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10, ${TODAY}, (${TODAY} + $11::int + 1)::timestamp at time zone 'Asia/Kolkata' - interval '1 second', $12)
      on conflict (code) do nothing returning *`,
      [newCode(), id, device, source, offer.kind, offer.id, offer.paid_minutes, offer.free_minutes, mobile, level, offer.valid_days, JSON.stringify(run)]);
    if (!made) throw new Error('no free code');
    await audit(t, admin, 'issue', { coupon: made.code, location: level, detail: { kind: made.kind, source } });
    return { coupon: await view({ ...made, title: offer.title, title_gu: offer.title_gu }, t) };
  });
} };

/* what the reward card promises, asked for only when a mission has just been won */
const offer = { get: true, run: async ({ req }) => {
  await limit('offer:' + ipKey(req), 300, 3600);
  const [o] = await q(`select title, title_gu, paid_minutes paid, free_minutes free, valid_days days from booz.offers where kind = 'normal' and active
    and (starts_on is null or starts_on <= ${TODAY}) and (ends_on is null or ends_on >= ${TODAY}) order by id desc limit 1`);
  if (!o) throw new Fail(409, 'offers_paused');
  const set = await settings();
  /* where a Golden find can really win today, so the game never promises it elsewhere */
  const gold = set.golden_paused === true ? [] : await q(`select id from booz.locations where participating and golden_cap > 0 and exists (select 1 from booz.offers
    where kind = 'golden' and active and (starts_on is null or starts_on <= ${TODAY}) and (ends_on is null or ends_on >= ${TODAY})) order by id`);
  return { ...o, demo: set.mode !== 'live', golden: gold.map(l => l.id) };
} };

/* fresh state of the coupons saved on this phone */
const coupons = { run: async ({ req, body }) => {
  await limit('coupons:' + ipKey(req), 120, 3600);
  const codes = (Array.isArray(body.codes) ? body.codes : []).slice(0, 20).map(String);
  const rows = await q(COUPON + ' where c.code = any($1) and c.device_hash = $2', [codes, sha(uuid(body.device))]);
  return { coupons: await Promise.all(rows.map(c => view(c))) };
} };

/* a run a friend can race against */
const share = { run: async ({ req, body }) => {
  await limit('share:' + ipKey(req), 60, 3600);
  const level = String(body.level || '');
  if (!(await q('select 1 from booz.locations where id = $1', [level])).length) throw new Fail(400, 'bad_request');
  const ghost = (Array.isArray(body.ghost) ? body.ghost : []).slice(0, 1200)
    .map(p => Array.isArray(p) ? [int(p[0], -2000, 2000), int(p[1], 0, 1600)] : [0, 0]);   // [cm from centre, metres]
  if (ghost.length < 8) throw new Fail(400, 'bad_request');
  const name = String(body.name || '').replace(/[^\p{L}\p{M}\p{N} ]/gu, '').trim().slice(0, 14) || 'Rider';
  const id = random(8, '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz');
  await q('insert into booz.shares (id, level, model, name, score, seconds, ghost) values ($1,$2,$3,$4,$5,$6,$7)',
    [id, level, String(body.model || '').replace(/\W/g, '').slice(0, 10), name, int(body.score, 0, 1e6), Math.max(0, Math.min(3600, Number(body.time) || 0)), JSON.stringify(ghost)]);
  if (Math.random() < 0.02) await q(`delete from booz.shares where created_at < now() - interval '90 days'`);
  return { id };
} };
const ghost = { get: true, run: async ({ req, query }) => {
  await limit('ghost:' + ipKey(req), 300, 3600);
  const [s] = await q('update booz.shares set opens = opens + 1 where id = $1 returning id, level, model, name, score, seconds, ghost', [query.get('s') || '']);
  if (!s) throw new Fail(404, 'not_found');
  return s;
} };

/* totals counted on the phone and sent once, as the page closes */
const METRICS = ['open', 'ride', 'finish', 'crash', 'mission', 'share_new'];
const stats = { run: async ({ req, body }) => {
  await limit('stats:' + ipKey(req), 240, 3600);
  const places = new Set((await q('select id from booz.locations')).map(r => r.id));
  const sum = {};
  for (const e of (Array.isArray(body.ev) ? body.ev : []).slice(0, 40)) {
    if (!e || !METRICS.includes(e.m)) continue;
    const k = JSON.stringify([places.has(e.l) ? e.l : '', e.m]); sum[k] = Math.min(50, (sum[k] || 0) + int(e.n, 0, 50));
  }
  const keys = Object.keys(sum).sort();                                       // fixed order: no deadlocks
  for (const k of keys) { const [l, m] = JSON.parse(k); await q(`insert into booz.stats (day, location, metric, n) values (${TODAY},$1,$2,$3)
    on conflict (day, location, metric) do update set n = booz.stats.n + excluded.n`, [l, m, sum[k]]); }
  return { ok: true };
} };

/* admin mode in the game: the link made in the admin app becomes a 30-day pass on this phone */
const pass = { run: async ({ req, body }) => {
  await limit('pass:' + ipKey(req), 60, 3600);
  const l = unsign('link', body.link);
  const [who] = l ? await q(`select id, name from booz.staff where id = $1 and active and role in ('owner','manager')`, [l.s]) : [];
  if (!who) throw new Fail(401, 'link_ended');
  return { pass: sign('pass', { s: who.id }, PASS_DAYS * 86400), name: who.name, days: PASS_DAYS };
} };

module.exports = endpoint({ claim, offer, coupons, share, ghost, stats, pass });
