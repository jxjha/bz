-- BOOZ coupon backend. Plain Postgres 14+, no vendor features.
-- Safe to run again: it only adds what is missing.
-- Everything lives in its own schema, which Supabase's public API does not expose.
create schema if not exists booz;

create table if not exists booz.settings (
  key   text primary key,
  value jsonb not null
);

create table if not exists booz.locations (
  id            text primary key,          -- same id the game uses
  name          text not null,
  name_gu       text not null default '',
  participating boolean not null default false,
  golden_cap    int not null default 3 check (golden_cap between 0 and 1000),
  sort          int not null default 100
);

create table if not exists booz.staff (
  id          bigint generated always as identity primary key,
  username    text not null unique,
  name        text not null,
  role        text not null check (role in ('owner','manager','staff')),
  location_id text references booz.locations(id),   -- null = may work at any location
  pass_hash   text not null,
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  last_login  timestamptz
);

create table if not exists booz.sessions (
  token_hash text primary key,
  staff_id   bigint not null references booz.staff(id) on delete cascade,
  expires_at timestamptz not null
);

create table if not exists booz.offers (
  id           bigint generated always as identity primary key,
  kind         text not null check (kind in ('normal','golden')),
  title        text not null,
  title_gu     text not null default '',
  paid_minutes int not null check (paid_minutes between 0 and 600),
  free_minutes int not null check (free_minutes between 1 and 600),
  valid_days   int not null check (valid_days between 1 and 90),
  chance       numeric not null default 1 check (chance >= 0 and chance <= 1), -- golden only, never shown to players
  active       boolean not null default true,
  starts_on    date,
  ends_on      date,
  created_at   timestamptz not null default now()
);

create table if not exists booz.players (
  mobile       text primary key,           -- 91XXXXXXXXXX
  marketing_ok boolean not null default false,
  lang         text not null default 'en',
  from_share   text,
  first_seen   timestamptz not null default now()
);

create table if not exists booz.shares (
  id         text primary key,
  level      text not null,
  model      text not null,
  name       text not null,
  score      int not null,
  seconds    numeric not null,
  ghost      jsonb not null,
  opens      int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists booz.coupons (
  id            bigint generated always as identity primary key,
  code          text not null unique,
  claim_id      uuid not null unique,      -- made on the phone: a repeated request returns the same coupon
  device_hash   text not null,
  source        text not null check (source in ('live','demo','admin')), -- only 'live' is worth a real ride
  kind          text not null check (kind in ('normal','golden')),
  offer_id      bigint not null references booz.offers(id),
  paid_minutes  int not null,              -- copied, so later offer edits never change a coupon already won
  free_minutes  int not null,
  mobile        text references booz.players(mobile) on update cascade,
  won_location  text not null references booz.locations(id),
  issued_day    date not null,             -- India date
  issued_at     timestamptz not null default now(),
  expires_at    timestamptz not null,
  status        text not null default 'active' check (status in ('active','redeemed','cancelled')),
  redeemed_at   timestamptz,
  redeemed_by   bigint references booz.staff(id),
  redeemed_location text references booz.locations(id),
  cancel_reason text,
  run           jsonb not null default '{}'
);
-- the database itself refuses a second coupon for one mobile on one day
create unique index if not exists coupons_one_a_day on booz.coupons (mobile, issued_day, source) where source <> 'admin';
create index if not exists coupons_day on booz.coupons (source, issued_day);
create index if not exists coupons_redeemed on booz.coupons (redeemed_at) where status = 'redeemed';
create index if not exists coupons_device on booz.coupons (device_hash, issued_day);

create table if not exists booz.stats (
  day      date not null,
  location text not null default '',
  metric   text not null,
  n        bigint not null default 0,
  primary key (day, location, metric)
);

create table if not exists booz.audit (
  id        bigint generated always as identity primary key,
  at        timestamptz not null default now(),
  staff_id  bigint references booz.staff(id),
  who       text not null,                 -- name at the time, or 'player'
  action    text not null,
  coupon    text,
  location  text,
  detail    jsonb not null default '{}'
);
create index if not exists audit_at on booz.audit (at desc);

create table if not exists booz.rate (
  key    text not null,
  bucket bigint not null,
  n      int not null default 0,
  primary key (key, bucket)
);

-- Row level security with no policies: even if this schema is ever exposed,
-- only the server's own database login can read it.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'booz' loop
    execute format('alter table booz.%I enable row level security', t);
  end loop;
end $$;
revoke all on schema booz from public;

-- ---- starting values (kept if already there) ----
insert into booz.settings (key, value) values
  ('mode', '"demo"'),             -- demo = coupons are marked DEMO; the owner switches to live
  ('golden_paused', 'false'),
  ('golden_days', '30'),          -- one Golden per mobile in this many days
  ('device_daily_max', '3')       -- coupons per phone per day (families share phones)
on conflict (key) do nothing;

insert into booz.locations (id, name, name_gu, participating, sort) values
  ('sabarmati', 'Sabarmati Riverfront', 'સાબરમતી રિવરફ્રન્ટ', true, 1),
  ('kankaria', 'Kankaria Lakefront', 'કાંકરિયા લેકફ્રન્ટ', false, 2),
  ('nagoa', 'Nagoa Beach, Diu', 'નાગોઆ બીચ, દીવ', false, 3),
  ('expo', 'Vibrant Gujarat Expo', 'વાઇબ્રન્ટ ગુજરાત એક્સ્પો', false, 4),
  ('parul', 'Parul University', 'પારુલ યુનિવર્સિટી', false, 5),
  ('nadabet', 'Nadabet Seema Darshan', 'નડાબેટ સીમા દર્શન', false, 6),
  ('devka', 'Devka Beach', 'દેવકા બીચ', false, 7),
  ('atal', 'Atal Sarovar, Rajkot', 'અટલ સરોવર, રાજકોટ', false, 8),
  ('resort', 'Resort Escape', 'રિસોર્ટ એસ્કેપ', false, 9),
  ('unity', 'Statue of Unity', 'સ્ટેચ્યુ ઓફ યુનિટી', false, 10)
on conflict (id) do nothing;

insert into booz.offers (kind, title, title_gu, paid_minutes, free_minutes, valid_days, chance)
select * from (values
  ('normal', 'Book 30 minutes and get 10 extra minutes free.', '30 મિનિટનું બુકિંગ કરો અને 10 મિનિટ વધારાની મફત મેળવો.', 30, 10, 7, 1.0),
  ('golden', 'Golden Scooter: 30-minute ride free.', 'ગોલ્ડન સ્કૂટર: 30 મિનિટની રાઇડ મફત.', 0, 30, 7, 0.1)
) v
where not exists (select 1 from booz.offers);
