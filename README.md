# BOOZ — Ride the City

Playable Booz Mobility scooter game. Ride Sabarmati Riverfront, Kankaria Lake,
Devka Beach, Atal Sarovar Rajkot and
Nagoa Beach Diu at sunset. Installable PWA (root service worker,
offline shell cache).

Static site, no build step. Deployed on Vercel from this repo.

- `index.html` — game
- `assets/three.min.js` — Three.js
- `sw.js` — service worker (root scope)
- `manifest.webmanifest` — PWA manifest

## Which version opens at the main address

`/` forwards to `/demo/` (the realistic look) through the redirect in `vercel.json`. `/?classic=1` opens the earlier look.

Keep editing the root `index.html`: it is the source for both. After each change run `python3 tools/build-demo.py` and commit `demo/`, otherwise players will not see the change.
