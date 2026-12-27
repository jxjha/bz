# Booz Game — Engineer Takeover Guide (simple version)

For the Booz engineer who will run, change, or move this game later.
Read this first. For full detail, read `docs/HANDOVER.md` in this repo.

**Golden rule: never put passwords or keys in GitHub, chat, or this file.**
Use a password manager. This guide only lists key *names*, never values.

---

## 1. What you are taking over

| Thing | Where it lives now |
|---|---|
| Game (players) | https://booz-game.vercel.app |
| Staff / admin app | https://booz-game.vercel.app/admin/ |
| Code | GitHub repo `jxjha/bz`, branch `main` |
| Hosting | Vercel project `booz-game` (auto-deploys from `main`) |
| Database | Supabase (Mumbai region), connected to Vercel Production |

How it fits together, in one line:

**Player plays game → finishes mission → server gives coupon (QR + code) → staff scans at counter → coupon used once, then dead.**

- Normal coupon: book 30 minutes, get 10 extra free (ride 40).
- Golden Scooter coupon: 30 minutes free, rare, limited per day per location.
- Share/race link for friends is separate from the coupon. Never merge them.
- The game itself is static files. The coupon/admin part is small server code
  (`api/`) + Postgres database. The backend is only called after a win,
  when a share link opens, or when staff scans — so the game stays fast.

## 2. First day checklist (30–60 minutes)

1. Get access to: GitHub repo, Vercel project, Supabase project.
   (Owner invites you; do not share passwords.)
2. Clone the repo and read `README.md` + `docs/HANDOVER.md`.
3. Open the live game on your phone. Play one ride.
4. Open `/admin/`, sign in with your own login (owner creates it under *Team*).
   Roles: **Staff** = scan/redeem only. **Manager** = offers/reports.
   **Owner** = everything, including go-live and team.
5. In demo mode: win a coupon, scan it in admin, redeem it.
   Demo coupons say DEMO and are worth nothing. Never give a free ride for one.
6. Confirm you know where the environment variables are:
   Vercel → project `booz-game` → *Settings → Environment Variables*.
   Required names: `POSTGRES_URL` (or `DATABASE_URL`), `BOOZ_SECRET`, `SETUP_KEY`.
   Do not copy values into files or chat.

If first-time setup has not been done yet: open `/admin/`, choose first-time
setup, paste the `SETUP_KEY` value (owner copies it from Vercel env page),
and create the owner username + password. This also creates the DB tables.
The system starts in **demo mode**. Only the owner switches it live under
*Offers*, after Booz approves the offer and terms.

## 3. How to make a change safely

1. Create a branch. Never edit `main` directly for big changes.
2. Change code, test locally / on the Vercel preview link for that branch.
3. Test on a real phone (Android + iPhone): game loads, ride plays,
   coupon wins, staff scan redeems.
4. Merge to `main`. Vercel auto-deploys Production.
5. After deploy, open the live game and `/admin/` once to confirm.
6. If you changed environment variables, you must redeploy for them to work.

Small docs-only changes (like this file) do not affect the game.

## 4. Everyday jobs

| Job | Where |
|---|---|
| Pause Golden Scooter now | Admin → *Report → Pause Golden now* |
| Stop all new coupons | Admin → *Offers*, switch mission + Golden offers off |
| Change Golden limit per day | Admin → *Places* |
| Cancel a bad coupon | Admin → *Find coupon* |
| See who did what | Admin → *History* |
| Add/remove staff login | Admin → *Team* (one login per person; switch off leavers) |
| Weekly backup | Admin → *Report → Export* (keep private: contains mobile numbers) |

At the counter: staff opens `/admin/`, scans QR or types the code,
checks the booking (30 paid minutes for a normal coupon), presses *Redeem*.
It works once. A second scan shows when/where it was used.

## 5. Transfer everything to Booz (when Janmesh/CEO says go)

Do this in order. Nothing here needs the game to stop.

1. **Accounts first.** Booz creates its own GitHub, Vercel, and Supabase
   accounts (business/paid plans — check current pricing; free tiers have
   limits, e.g. Vercel Hobby is non-commercial, Supabase free pauses when idle).
2. **GitHub.** Transfer repo `jxjha/bz` to the Booz GitHub account/org
   (repo *Settings → Transfer ownership*), or add Booz as owner.
   Code + history move together.
3. **Vercel.** Transfer project `booz-game` to the Booz Vercel team,
   or create a new Vercel project from the transferred repo.
   Point the custom domain (e.g. `play.booz…`) at it when ready.
4. **Supabase.** Transfer the Supabase project to the Booz organisation,
   or export the database and restore it under Booz's account:
   `pg_dump "$DATABASE_URL" --schema=booz > booz-backup.sql`
   (use direct/session address, not the port-6543 pooler), restore, then
   update `DATABASE_URL`/`POSTGRES_URL` in Vercel and redeploy.
5. **Rotate every secret.** New database password, new `BOOZ_SECRET`,
   new `SETUP_KEY`. Redeploy after changing them.
   Note: a new `BOOZ_SECRET` voids QR codes already on players' phones;
   their typed codes still work — tell staff to type codes for about a week.
6. **People.** Create Booz owner login under *Team*, switch off old owner,
   remove everyone who no longer needs access from GitHub, Vercel, Supabase.
7. **Prove it works.** On Booz accounts: play → win coupon → scan → redeem.
   Check game + admin on a real phone. Only then announce the move.

Janmesh will confirm before transfer starts. Until then, keep running as-is.

## 6. If Booz uses a different stack (not Vercel/Supabase)

No problem. The game is static files + small API calls; the database is
plain Postgres. To move:

1. Host the static game files anywhere (any web host / CDN).
2. Run the `api/` server code on your own server, or rewrite those few
   endpoints in your stack — keep the same coupon rules (single-use,
   one normal coupon per mobile per day, Golden daily caps, staff login,
   audit log).
3. Export the database (step 5.4 above) and import into your Postgres.
4. Point the game/admin at the new API address, set the same env variable
   names with new secret values, test end-to-end, then switch DNS.

You do not need to rebuild the game to change hosting or database.

## 7. Known limits — do not be surprised

- The server cannot prove a ride was really played. Daily limits + staff
  check protect the offer. Watch reports for misuse.
- Mobile numbers are not OTP-verified (SMS costs money). Add OTP if fraud appears.
- Gujarati text, especially terms, needs a native-speaker check before launch.
- Offer terms need Booz approval before going live from demo mode.
- Never publish the Golden Scooter chance/probability. Public wording only:
  "Golden Scooter appears randomly. Limited number every day."

## 8. Who owns what after takeover

- **Booz owner:** offer rules, Golden caps, locations, go-live decision, staff.
- **Engineer:** code, deploys, backups, key rotation, watching reports.
- **Staff at points:** scan/redeem only, own login each.

Keep this file and `docs/HANDOVER.md` updated when anything above changes.
