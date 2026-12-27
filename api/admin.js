/* Managers and the owner: numbers, offers, limits, places, staff, exports. */
'use strict';
const { Fail, q, tx, TODAY, settings, audit, sign, qrPath, maskMobile, readCode, endpoint } = require('./_lib/core');
const auth = require('./_lib/auth');

const num = (v, lo, hi, whole = true) => { v = Number(v); if (v === null || !Number.isFinite(v) || v < lo || v > hi || (whole && v % 1)) throw new Fail(400, 'bad_number'); return v; };
const text = (v, max, must) => { v = String(v || '').trim().slice(0, max); if (must && !v) throw new Fail(400, 'missing_text'); return v; };
const date = v => { if (!v) return null; if (!/^\d{4}-\d\d-\d\d$/.test(v) || isNaN(new Date(v))) throw new Fail(400, 'bad_date'); return v; };
const src = (query, set) => ['live', 'demo', 'admin'].includes(query.get('source')) ? query.get('source') : set.mode === 'live' ? 'live' : 'demo';

const summary = { get: true, run: async ({ req, query }) => {
  await auth.need(req, 'manager');
  const set = await settings(), source = src(query, set), days = num(query.get('days') || 14, 1, 366), since = `${TODAY} - ($1::int - 1)`;
  const ist = c => `(${c} at time zone 'Asia/Kolkata')::date`;
  const [byDay, byPlace, totals, golden, counts, shares, repeat] = await Promise.all([
    q(`select d::date as day,
      (select count(*) from booz.coupons where source = $2 and issued_day = d::date) issued,
      (select count(*) from booz.coupons where source = $2 and status = 'redeemed' and ${ist('redeemed_at')} = d::date) redeemed
      from generate_series(${since}, ${TODAY}, interval '1 day') d order by d`, [days, source]),
    q(`select l.id, l.name,
      (select count(*) from booz.coupons where source = $2 and won_location = l.id and issued_day >= ${since}) issued,
      (select count(*) from booz.coupons where source = $2 and redeemed_location = l.id and ${ist('redeemed_at')} >= ${since}) redeemed
      from booz.locations l order by l.sort`, [days, source]),
    q(`select count(*) filter (where issued_day >= ${since}) issued,
      count(*) filter (where status = 'redeemed' and ${ist('redeemed_at')} >= ${since}) redeemed,
      count(*) filter (where status = 'redeemed' and paid_minutes > 0 and ${ist('redeemed_at')} >= ${since}) paid_bookings,
      coalesce(sum(free_minutes) filter (where status = 'redeemed' and ${ist('redeemed_at')} >= ${since}), 0) free_minutes,
      count(*) filter (where issued_day >= ${since} and status = 'active' and expires_at < now()) expired,
      count(*) filter (where issued_day >= ${since} and kind = 'golden') golden_issued,
      count(*) filter (where kind = 'golden' and status = 'redeemed' and ${ist('redeemed_at')} >= ${since}) golden_redeemed
      from booz.coupons where source = $2`, [days, source]),
    q(`select l.id, l.name, l.golden_cap cap, count(c.id) used from booz.locations l left join booz.coupons c
      on c.won_location = l.id and c.kind = 'golden' and c.source = $1 and c.issued_day = ${TODAY} and c.status <> 'cancelled'
      where l.participating group by l.id order by l.sort`, [source]),
    q(`select metric, sum(n)::bigint n from booz.stats where day >= ${since} group by metric`, [days]),
    q(`select count(*) made, coalesce(sum(opens), 0) opens from booz.shares where ${ist('created_at')} >= ${since}`, [days]),
    q(`select count(*) customers, count(*) filter (where n > 1) again from (select count(*) n from booz.coupons
      where source = $1 and status = 'redeemed' group by mobile) x`, [source])
  ]);
  const c = Object.fromEntries(counts.map(r => [r.metric, r.n]));
  return { source, mode: set.mode, days, golden_paused: set.golden_paused === true, byDay, byPlace, totals: totals[0], golden, counts: c, shares: shares[0], repeat: repeat[0] };
} };

const config = { get: true, run: async ({ req }) => {
  const me = await auth.need(req, 'manager');
  return {
    settings: await settings(), locations: await q('select * from booz.locations order by sort'), offers: await q('select * from booz.offers order by active desc, id desc'),
    staff: me.role === 'owner' ? await q('select id, username, name, role, location_id, active, last_login from booz.staff order by active desc, id') : null
  };
} };

const saveSettings = { run: async ({ req, body }) => {
  const me = await auth.need(req, 'manager'), out = {};
  if ('mode' in body) {
    if (me.role !== 'owner') throw new Fail(403, 'forbidden');
    if (!['demo', 'live'].includes(body.mode)) throw new Fail(400, 'bad_request');
    out.mode = body.mode;
  }
  if ('golden_paused' in body) out.golden_paused = body.golden_paused === true;
  if ('golden_days' in body) out.golden_days = num(body.golden_days, 1, 365);
  if ('device_daily_max' in body) out.device_daily_max = num(body.device_daily_max, 1, 50);
  await tx(async t => {
    for (const k of Object.keys(out)) await t('insert into booz.settings (key, value) values ($1,$2) on conflict (key) do update set value = excluded.value', [k, JSON.stringify(out[k])]);
    await audit(t, me, 'settings', { detail: out });
  });
  return { settings: await settings() };
} };

const saveLocation = { run: async ({ req, body }) => {
  const me = await auth.need(req, 'manager');
  const v = [String(body.id), body.participating === true, num(body.golden_cap, 0, 1000)];
  if (!(await q('update booz.locations set participating = $2, golden_cap = $3 where id = $1 returning id', v)).length) throw new Fail(404, 'not_found');
  await audit(q, me, 'location', { location: v[0], detail: { participating: v[1], golden_cap: v[2] } });
  return { ok: true };
} };

const saveOffer = { run: async ({ req, body }) => {
  const me = await auth.need(req, 'manager');
  if (!['normal', 'golden'].includes(body.kind)) throw new Fail(400, 'bad_request');
  const v = [body.kind, text(body.title, 160, true), text(body.title_gu, 200), num(body.paid_minutes, 0, 600), num(body.free_minutes, 1, 600), num(body.valid_days, 1, 90),
    body.kind === 'golden' ? num(body.chance, 0, 1, false) : 1, body.active === true, date(body.starts_on), date(body.ends_on)];
  if (v[8] && v[9] && v[8] > v[9]) throw new Fail(400, 'bad_date');
  const [o] = body.id
    ? await q(`update booz.offers set title=$2, title_gu=$3, paid_minutes=$4, free_minutes=$5, valid_days=$6, chance=$7, active=$8, starts_on=$9, ends_on=$10 where kind=$1 and id=$11 returning id`, [...v, num(body.id, 1, 1e12)])
    : await q('insert into booz.offers (kind, title, title_gu, paid_minutes, free_minutes, valid_days, chance, active, starts_on, ends_on) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id', v);
  if (!o) throw new Fail(404, 'not_found');
  await audit(q, me, body.id ? 'offer_edit' : 'offer_new', { detail: { id: o.id, title: v[1], paid: v[3], free: v[4], days: v[5], active: v[7] } });
  return { id: o.id };
} };

const search = { run: async ({ req, body }) => {
  await auth.need(req, 'manager');
  const s = String(body.q || '').trim(), digits = s.replace(/\D/g, '');
  let where, val;
  if (/^[+\d\s-]+$/.test(s) && digits.length >= 4 && digits.length !== 6) { where = 'c.mobile like $1'; val = '%' + digits.slice(-10); }
  else { where = 'c.code = $1'; val = readCode(s); }
  const rows = await q(`select c.code, c.kind, c.source, c.mobile, c.status, c.issued_at, c.expires_at, c.redeemed_at, c.cancel_reason, l.name won_at, r.name redeemed_location, s.name redeemed_by
    from booz.coupons c join booz.locations l on l.id = c.won_location left join booz.locations r on r.id = c.redeemed_location left join booz.staff s on s.id = c.redeemed_by
    where ${where} order by c.id desc limit 50`, [val]);
  return { rows: rows.map(r => ({ ...r, mobile: maskMobile(r.mobile), status: r.status === 'active' && new Date(r.expires_at) < new Date() ? 'expired' : r.status })) };
} };
const cancel = { run: async ({ req, body }) => {
  const me = await auth.need(req, 'manager'), code = readCode(body.code), reason = text(body.reason, 200, true);
  return tx(async t => {
    const [c] = await t(`update booz.coupons set status = 'cancelled', cancel_reason = $2 where code = $1 and status = 'active' returning code`, [code, reason]);
    if (!c) throw new Fail(409, 'not_active');
    await audit(t, me, 'cancel', { coupon: code, detail: { reason } });
    return { ok: true };
  });
} };

const saveStaff = { run: async ({ req, body }) => {
  const me = await auth.need(req, 'owner');
  const name = text(body.name, 40, true), role = body.role, at = body.location_id || null, active = body.active !== false;
  if (!['owner', 'manager', 'staff'].includes(role)) throw new Fail(400, 'bad_request');
  if (at && !(await q('select 1 from booz.locations where id = $1', [at])).length) throw new Fail(400, 'pick_location');
  if (body.id) {
    if (body.id === me.id && (role !== 'owner' || !active)) throw new Fail(409, 'not_yourself');  // never lock the last owner out
    const pass = body.password ? await auth.hashPassword(auth.cleanPassword(body)) : null;
    await tx(async t => {
      const [s] = await t('update booz.staff set name=$2, role=$3, location_id=$4, active=$5, pass_hash=coalesce($6, pass_hash) where id=$1 returning id', [num(body.id, 1, 1e12), name, role, at, active, pass]);
      if (!s) throw new Fail(404, 'not_found');
      if ((pass || !active) && body.id !== me.id) await t('delete from booz.sessions where staff_id = $1', [s.id]);
      await audit(t, me, 'staff_edit', { detail: { id: s.id, name, role, active, new_password: !!pass } });
    });
    return { ok: true };
  }
  const username = auth.cleanUser(body), pass = await auth.hashPassword(auth.cleanPassword(body));
  const [s] = await q('insert into booz.staff (username, name, role, location_id, pass_hash) values ($1,$2,$3,$4,$5) on conflict (username) do nothing returning id', [username, name, role, at, pass]);
  if (!s) throw new Fail(409, 'username_taken');
  await audit(q, me, 'staff_new', { detail: { id: s.id, username, name, role } });
  return { ok: true };
} };

/* opens the game in admin mode on whichever phone uses the link */
const gameLink = { run: async ({ req, body }) => {
  const me = await auth.need(req, 'manager'), hours = [1, 24, 168].includes(body.hours) ? body.hours : 1;
  const link = (process.env.GAME_URL || '').replace(/\/$/, '') + '/demo/?admin=' + sign('link', { s: me.id }, hours * 3600);
  await audit(q, me, 'game_link', { detail: { hours } });
  const host = req.headers.host || '', base = process.env.GAME_URL ? '' : (/^(localhost|127\.0\.0\.1)(:|$)/.test(host) ? 'http://' : 'https://') + host;
  return { link: base + link, qr: qrPath(base + link) };
} };

const log = { get: true, run: async ({ req, query }) => {
  await auth.need(req, 'manager');
  return { rows: await q('select id, at, who, action, coupon, location, detail from booz.audit where ($1::bigint is null or id < $1) order by id desc limit 100', [query.get('before') ? num(query.get('before'), 1, 1e15) : null]) };
} };

const SHEETS = {
  coupons: `select c.code, c.kind, c.source, case when c.status = 'active' and c.expires_at < now() then 'expired' else c.status end status, c.paid_minutes, c.free_minutes,
    right(c.mobile, 10) mobile, c.won_location, c.issued_at, c.expires_at, c.redeemed_at, c.redeemed_location, s.name redeemed_by, c.cancel_reason
    from booz.coupons c left join booz.staff s on s.id = c.redeemed_by order by c.id`,
  players: `select right(mobile, 10) mobile, marketing_ok, lang, from_share is not null came_from_share, first_seen from booz.players order by first_seen`,
  daily: 'select day, location, metric, n from booz.stats order by day, location, metric',
  log: 'select at, who, action, coupon, location, detail from booz.audit order by id'
};
const cell = v => {
  let s = v == null ? '' : v instanceof Date ? v.toISOString() : typeof v === 'object' ? JSON.stringify(v) : String(v);
  if (/^[=+\-@\t]/.test(s)) s = "'" + s;                                     // a spreadsheet must not run it as a formula
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
const exportCsv = { get: true, run: async ({ req, res, query }) => {
  const what = String(query.get('what'));
  if (!Object.hasOwn(SHEETS, what)) throw new Fail(404, 'not_found');
  const me = await auth.need(req, what === 'daily' ? 'manager' : 'owner');     // the others hold mobile numbers or names
  const rows = await q(SHEETS[what]);
  await audit(q, me, 'export', { detail: { what, rows: rows.length } });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="booz-${what}-${new Date().toISOString().slice(0, 10)}.csv"`);
  const head = rows.length ? Object.keys(rows[0]) : ['empty'];
  res.end('\ufeff' + [head, ...rows.map(r => head.map(h => r[h]))].map(r => r.map(cell).join(',')).join('\r\n'));
} };

module.exports = endpoint({ summary, config, settings: saveSettings, location: saveLocation, offer: saveOffer, search, cancel, staff: saveStaff, link: gameLink, log, export: exportCsv });
