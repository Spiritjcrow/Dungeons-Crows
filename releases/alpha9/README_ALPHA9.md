# Dungeons & Crows Alpha 9: Master Merge network trial

2026-12-09. Additive upgrade to the recovered Alpha 8 source and approved visual canon. The repository's independent November world-design documents remain untouched. This is a two-client technical gameplay test, not a deployed MMO.

## Play now (Node.js 22 recommended, no npm dependencies required for this trial)

From the extracted release folder:

```sh
node alpha9/server.mjs
```

Open http://127.0.0.1:8788 in a normal browser. Open a separate browser profile or private window for a second player (sessionStorage identifies a player per tab). Enter names and choose classes, then join. Both players vote on the same loot rule. Move using arrow keys or directional buttons, and strike the Bell Warden while close enough. Shared HP changes on both clients. Need/Greed/Pass becomes available after defeat if that rule was selected. A private note is visible only to its author. Move more than 12 grid units apart and remain apart for 1.5 seconds to end the merge. The original single-player Chapter One is available via the `/campaign` link and retains its independent local save. The trial does not modify that save.

For two trusted devices on the same local network, start the server with `HOST=0.0.0.0 node alpha9/server.mjs` (PowerShell: `$env:HOST='0.0.0.0'; node alpha9/server.mjs`). Visit `http://<server-LAN-IP>:8788` from each device. This is a local HTTP development listener with no TLS; do not publish it to the internet. No actual physical-device/LAN test has been performed. The server defaults to loopback. Restart it to reset the trial; reconnect from the same tab uses the session token until server restart. There is no durable account/database or disconnect reclamation yet.

## Implemented and tested

- Server-generated per-player bearer tokens; no client-supplied player IDs accepted as credentials.
- Shared authoritative 120 HP Warden, bounded movement, distance checks, server-defined 20 damage, cooldowns, monotonically increasing input sequences.
- Proximity enter radius 8, leave radius 12, 1.5 second separation grace period; individual and party scripted Selma lines and private per-player memory.
- Both players must agree on loot policy. Every victory awards 41 crowns split 20/21. Equal split is currency-only; round robin is a first-recipient single-item demonstration (not yet a multi-drop rotation); Need/Greed/Pass uses a 30-second ballot, server-generated rolls and Need priority; free-for-all requires proximity and grants the unique crest at most once.
- An independent HTTP trial interface; the original Alpha 8 campaign, renderer, procedural affective score and canon remain preserved separately.

## Verification

`npm test` runs the inherited 13 suites and the 2 new Node test scripts. The new HTTP suite opens an actual local listener, uses two independent tokens, tests shared HP, loot, replay, privacy and campaign HTTP route. Browser UI runtime, physical LAN devices, native mobile/console builds and Vite production build are not certified. The trial is in-memory and polling-based; no persistent production MMO, live Sol voice integration, final art or real soundtrack stems are claimed.

## Next engineering gate

Persistent transactional world journal, join/leave/reconnect, multiple independent merge zones, campaign integration, real soundtrack files with verified licensing and state-synchronized mixing, then deployed two-device testing.
