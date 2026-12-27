# Handover guide

For the person who runs the game, and for Booz when it takes over. Never put passwords or keys in this file, in chat or in GitHub. Use a password manager.

## 1. First launch (about 30 minutes)

1. **Database.** Create a Supabase project in the **Mumbai** region. Open *Connect* and copy the **Transaction pooler** address (port 6543).
2. **Settings.** In the Vercel project that serves the game, open *Settings > Environment Variables* and add the three required values from the table below, for Production.
3. **Deploy.** Merge the code into `main`, or press *Redeploy* if it is already there. New variables work only after a new deploy.
4. **Owner account.** Open `/admin/`, choose first-time setup, and enter the setup key with the name and password you want. This also creates the tables.
5. **Try it in demo mode.** Play one ride, win a coupon, scan it at `/admin/`. Demo coupons say DEMO and are worth nothing.
6. **Set the offer** under *Offers*, and choose the locations under *Places*.
7. **Go live** under *Offers*, once Booz has approved the offer and the terms. Only the owner can do this. Coupons won in demo mode stay worthless.

| Variable | Required | What it is |
|---|---|---|
| `DATABASE_URL` | Yes, unless the Supabase integration added `POSTGRES_URL` | Database address |
| `BOOZ_SECRET` | Yes | Random text, 32+ characters. Signs QR codes and admin links |
| `SETUP_KEY` | Yes | Random text, 16+ characters. Creates the owner and resets a lost owner password |
| `DATABASE_CA` | No | The database's certificate. Without it the connection is encrypted but the server's identity is not checked |
| `GAME_URL` | No | Address of the game, only if the staff app has its own address |

To make random text: `openssl rand -hex 32`.

**Check the plans before launch.** To our knowledge, Vercel's free Hobby plan is for non-commercial use, and Supabase pauses free projects after about a week without activity. Confirm both on their pricing pages. A business launch should expect to pay for both.

## 2. Who can do what

| | Staff | Manager | Owner |
|---|:-:|:-:|:-:|
| Scan and redeem coupons | ✓ | ✓ | ✓ |
| See reports, find or cancel a coupon | | ✓ | ✓ |
| Change offers, limits and places, pause Golden | | ✓ | ✓ |
| Play as admin | | ✓ | ✓ |
| Go live, manage the team, export mobile numbers | | | ✓ |

Give every person their own login. Staff can be fixed to one location. When someone leaves, switch them off under *Team*.

## 3. At the counter

1. Open `/admin/` on a phone and sign in.
2. Scan the customer's QR, or type the code under it.
3. Read the offer aloud and check the booking: 30 paid minutes for a normal coupon.
4. Press *Redeem*. It works once. A second try shows when and where it was used.

If a coupon says DEMO or TEST, do not give a free ride.

## 4. Offer rules

| | Mission coupon | Golden coupon |
|---|---|---|
| How | Finish the mission: bell, overtake and photo rings | Find the Golden Scooter, finish the mission, then a server draw |
| Starting offer | Book 30 minutes, get 10 free | 30 minutes free, no purchase |
| Limit | One per mobile number per day | Daily number per location, one per person in 30 days |
| Valid | 7 days | 7 days (the plan allows up to 14) |
| Where it can be won | Every place in the game | Only places switched on under *Places* |

- Every coupon can be used at all places that are switched on.
- Changing an offer never changes coupons already won.
- Days follow India time.
- Never publish the Golden chance. Public wording: "Golden Scooter appears randomly. Limited number every day."

## 5. Common jobs

| Job | Where |
|---|---|
| **Pause Golden at once** | *Report > Pause Golden now*, or *Offers > Limits* |
| Stop all new coupons | *Offers*, edit the mission offer and switch it off. Do the same for Golden |
| Change Golden per day | *Places* |
| Cancel a coupon | *Find coupon* |
| See who did what | *History* |
| Lost staff password | *Team > Edit* |
| Lost owner password | First-time setup again, with the setup key and the **same username** |

**Admin mode in the game.** *Play as admin* makes a private link. Open it on a phone and the game shows an ADMIN button: all ten places open (Resort Escape included), Night Glow available, instant win, Golden on demand, no crashes, no coupon limits. Its coupons say TEST and never count in reports. The link works for the time you choose, and the phone then keeps admin mode for up to 30 days. Do not share the link publicly.

**What players unlock.**

| Extra | How a player gets it |
|---|---|
| Resort Escape, the stunt round | One ride without a hit in each of the other 8 places |
| Night Glow | All 9 passport stamps. The switch is in the pause menu and the Passport |

Night Glow is a look, not a place. It works in every place and adds no downloads.

**Admin mode on a preview.** On a Vercel branch preview (addresses that start with `booz-game-`) add `/demo/?admin=preview` to open every place and Night Glow without the database. There are no coupons there. It does nothing on the public address. If you rename the Vercel project, change `PREVIEW` in `demo/play/rewards.js`.

## 6. Backup and deletion

- **Weekly:** *Report > Export*, all four files. Coupons and Players contain full mobile numbers, so keep them private.
- **Full backup:** `pg_dump "$DATABASE_URL" --schema=booz > booz-backup.sql`. Use Supabase's direct or session address for this, not port 6543.
- **Move to another database:** restore that file, change `DATABASE_URL`, redeploy. Nothing depends on Supabase itself.
- **A player asks to be deleted:** run this in the Supabase SQL editor with their number.

```sql
begin;
update booz.coupons set mobile = null where mobile = '91XXXXXXXXXX';
delete from booz.players where mobile = '91XXXXXXXXXX';
commit;
```

After an update that changes `api/_lib/schema.sql`, run first-time setup again with the same owner username. It adds what is missing and keeps all data.

## 7. Transfer to Booz

1. Booz creates its own GitHub, Vercel and Supabase accounts and pays for them.
2. Transfer the GitHub repository, the Vercel project and the Supabase project to those accounts.
3. Create an owner login for Booz under *Team*, then switch off the old owner.
4. Change every key: database password, `BOOZ_SECRET`, `SETUP_KEY`. Redeploy.
   A new `BOOZ_SECRET` voids QR codes already on phones. Their typed codes still work, so tell staff to type for a week.
5. Play, win, scan and redeem one coupon on the new accounts.
6. Remove everyone who no longer needs access from all three accounts.

**Staff app on its own address (optional).** Create a second Vercel project from the same repository with `admin` as its root directory. If the game moves, change the game address in `admin/vercel.json`. Set `GAME_URL` on the game's project. This setup has not been tried on Vercel yet.

## 8. Known limits

- The server cannot prove that a ride was really played. Limits and the staff check are what protect the offer.
- Mobile numbers are not verified by OTP, because each SMS costs money. If misuse appears, add it.
- The Gujarati text, above all the terms, needs a check by a native speaker.
- The terms need approval from Booz before going live.
