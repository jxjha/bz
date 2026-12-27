# BOOZ — Ride the City

Playable Booz Mobility scooter game. Ride Sabarmati Riverfront, Kankaria Lake,
Devka Beach, Atal Sarovar Rajkot and
Nagoa Beach Diu at sunset, plus Nadabet, Parul University and the
Vibrant Gujarat Expo in the realistic look. Installable PWA (root service worker,
offline shell cache).

Static site, no build step. Deployed on Vercel from this repo.

- `index.html` — game
- `assets/three.min.js` — Three.js
- `sw.js` — service worker (root scope)
- `manifest.webmanifest` — PWA manifest

## Which version opens at the main address

`/` forwards to `/demo/` (the realistic look) through the redirect in `vercel.json`. `/?classic=1` opens the earlier look.

Keep editing the root `index.html`: it is the source for both. After each change run `python3 tools/build-demo.py` and commit `demo/`, otherwise players will not see the change.

## Places that exist only in the realistic look

Nadabet, Parul University and the Vibrant Gujarat Expo are not in the root `index.html`. Their words, music and route data are in `tools/places.json`; their models are in `demo/look/<id>.js`, built with the shared parts in `demo/look/kit.js`. A place's files download only when a player opens it.
