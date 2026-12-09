# Season 1 rules hardening checkpoint — 2026-12-09

## Implemented
- Initialize joined adventurers with complete canonical inventory, Cawforge Coin, and flight fields; grant earned chapter-appropriate flight unlocks to late joiners.
- Preserve fallen state and earned flight unlocks during legacy migration; apply a legacy completed chapter's progression once; use the original party order when selecting the next living actor.
- Reject unknown actions and mismatched Hunt IDs at the rules boundary.
- Enforce active-campaign, living-player, explicit restricted-entry, and no-repeat-launch checks; clear flight state on death and terminal campaigns.
- Permit grounded Chapter II+ interceptors; reject self-interception, lawful targets, fallen participants, and mismatched airborne zones.
- Limit bounty and reputation rewards to one interception of a given target per chapter; repeat legal grounding remains possible without new rewards. The first zero-balance target bounty remains deterministic in the inclusive 10–500 range; funded bounties transfer up to 500 coins without minting.
- Prohibit equipping premium-preview items even if a malformed legacy ownership list contains them; wing cosmetics confer no flight permission.
- Add standalone executable rules regression script and wire it into the protocol workflow with corrected push/PR path coverage.

## Executed evidence
Independent local Node 22.16.0 and TypeScript 5.8.3, strict compilation, ES2022/CommonJS. Exact source Git blob hashes were checked against connector readback:
- game.ts: 210d3c6348076ac178ab9e6a6907e2b1bcdc7a95
- flight.ts: ff03765b1995bc105d5a880c607220490ab30844
- store.ts: 16cb941194db9d9f57761053261db47e337c62c9

PASS: eight independent campaign/flight regression groups, including 1,000 complete victory campaigns and 1,000 deterministic bounded-bounty cases with repeat rewards prevented.
PASS: four independent store regression groups (11 catalog entries; purchase/equip; preview-only lock; wing unlock separation).
The committed 16-group regression suite is configured for CI but was not executed in full as a single file during this checkpoint. No GitHub Actions success, deployed v3 API success, Unity Editor compilation, or physical flight simulation is asserted.

## Release blockers and next implementation
- P0: authenticated player identity and mutation authorization, plus atomic/versioned persistence and replay/idempotency controls. Current public actor IDs are not credentials; concurrent load/modify/save operations require conflict-safe persistence before a public economy or voice service is release-ready.
- P0: real Unity editor compile, EditMode/PlayMode verification and web/Unity protocol integration. GitHub runner admission was previously blocked; fresh successful execution is still required.
- P1: authoritative spatial position/zone and interception validation (the current flight rules are session-level, not simulated 3D air combat); browser/Unity controls and state convergence; voice media transport verification.
- P1: live v3 publication remains subject to free hosting capacity and explicit approval if payment is required.
- P1: finished, licensed production assets, real gameplay capture, accessibility and multiplayer playtests.
- Hold premium checkout, paid renders, plan upgrades, global release, and PR merge for owner approval. No spend authorized or incurred by this checkpoint.
