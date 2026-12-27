# BOOZ: Ride the City

A 3D scooter game for Booz Mobility. Players finish a mission, win a coupon and use it at a Booz location. Staff check and redeem coupons in a small staff app.

| Part | Address | Folder |
|---|---|---|
| Game | `/demo/` (`/` forwards there) | `demo/` |
| Staff and admin app | `/admin/` | `admin/` |
| API | `/api/play`, `/api/staff`, `/api/admin` | `api/` |
| Earlier look, kept for reference | `/?classic=1` | root `index.html` |

It runs on Vercel with a Postgres database (Supabase, or any other). There is no build step.

**Going live, daily use and transfer to Booz: [docs/HANDOVER.md](docs/HANDOVER.md)**

## Run it on your computer

You need Node 20 or newer and a Postgres database.

```sh
npm install
cp .env.example .env          # fill in the three values
set -a; . ./.env; set +a
npm run dev                   # game: localhost:3000/demo/   staff app: localhost:3000/admin/
```

The game also plays without a database. Only coupons, sharing and the staff app need it.

## Test

Use an empty throwaway database: the tests delete what is in it.

```sh
TEST_DATABASE_URL=postgres://localhost/booz_test npm test
```

## Change the game

1. Edit files in `demo/` directly. `demo/index.html` is the real source.
2. Run `npm run stamp`. It renews the version marks so that returning players get your change.
3. Commit and push. Vercel deploys the main branch.

Do not run `tools/build-demo.py`. It rebuilds `demo/` from the earlier look and would wipe later work, so it stops unless it is forced.

## How it fits together

- **The game calls the server only after a mission is won, when sharing, when opening a race link and when the page closes.** Nothing is requested while the game loads or during a ride. Please keep it that way.
- The server decides every reward. The game only reports a finished ride, so a changed game cannot choose Golden or skip the limits.
- One coupon per mobile number per day is enforced by the database itself, as is single use.
- `api/_lib/` holds shared code: `schema.sql` (tables and starting data), `core.js` (database, signing, limits), `auth.js` (staff sign-in).
- `demo/play/rewards.js` holds coupons, sharing and admin mode. `demo/play/i18n.js` holds the Gujarati text.
- Resort Escape has its own route: turns, heights, forks and ramps are in `demo/look/path.js`, the scenery in `demo/look/resort.js`. Night Glow is `demo/look/night.js`.
- A place's 3D files download only when a player opens it. Nadabet, Parul University and the Expo keep their words and route data in `tools/places.json` and `demo/index.html`.

Licences of third-party assets and code: [docs/ASSETS.md](docs/ASSETS.md).
