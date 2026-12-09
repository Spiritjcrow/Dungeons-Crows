# Dungeons & Crows — Alpha 6: Raven Hub Labyrinth

Alpha 5 builds on the sovereign Alpha 4 runtime with an original classic-dungeon expansion layer.

## New systems
- Interconnected persistent hub-and-spoke regions
- Seal objectives and deeper gated rings
- Five-way class-reactive artifacts
- Storm/Gloam dual-resource economy with class-specific efficiency
- Three-fragment signature relic for every archetype
- Spatial-control mechanics: knockback, defense, recall, transformation, launch, barriers, concealment, ally protection
- Backward-compatible Alpha 4 save handling
- New **Raven Hubs** UI tab
- Deterministic test coverage in `tests/legacyMechanics.test.mjs`

## Existing sovereign stack retained
GPU/CPU InkMesh, self-hostable authoritative shard, AOI interest management, SVFE WebGL2 preview, Warfront combat, world-fusion protocol, and no Base44 runtime dependency.

See `HEXEN_SALVAGE_DESIGN.md`.


## Alpha 6 — Fractal Phase Engine

The SVFE renderer now has a dedicated GPU post-processing stage for sudden surreal world transitions.

The effect can fold scenery kaleidoscopically, generate iterative ink-fractal structures, spiral and domain-warp the scene, and add bounded chromatic separation. It is intentionally separated from authoritative physics: the visual world can appear to fold, bloom, mirror, or liquefy while the actual collision map, player coordinates, NPC positions, combat hit tests, loot, quests, and network state remain stable.

Readability protections are built in:
- a central clarity anchor around the player's primary focus region,
- bounded intensity,
- smoothed attack/release instead of rapid flashing,
- luminance preservation,
- reduced-motion intensity limiting,
- all HUD/UI rendered outside the distorted 3D framebuffer.

Initial presets:
- Ink Cathedral
- Thorn Spiral
- Mirror Murder
- Gloam Bloom

Next: synchronize these phase events with boss stages, portals, corruption zones, relic ultimates, large MMO world events, and the audio engine.

## Alpha 6.1 — Visual Canon Lock

The previously approved Dungeons&Crows concept image is now preserved inside the project as the visual north star.

The Fractal Phase Engine is explicitly subordinate to that canon: it may make the world bend, mirror, tessellate, bloom, liquefy, or fracture during selected gameplay events, but it cannot replace the medieval corvid art direction or compromise combat/navigation readability.

This is a flat-screen project for PC, console, mobile, Chromebook/browser, and streamed clients. VR is not required or targeted.

See `VISUAL_CANON_LOCK.md` and `SVFE_VISUAL_POLICY.json`.

## Alpha 7 — Selma Affective Score
This build adds a functioning adaptive-audio control layer driven by Selma dialogue intent and gameplay events.

Implemented:
- continuous affect state: valence, arousal, tension, trust, wonder, sorrow, reward, dominance;
- dialogue-to-affect inference for Selma narration;
- game-event bindings for exploration, combat, boss phases, loot, level-up, discovery, rest, and grief;
- browser Web Audio director with smooth parameter ramps;
- user-controlled adaptive intensity, mute, and reduced-stimulation mode;
- reward-stinger cooldown so reward audio corresponds to earned events rather than repetitive engagement loops;
- Master Merge audio architecture documented for shared-party scenes;
- soundtrack manifest carrying the three generated soundtrack candidates already established for the project.

Design boundary: the system is intended to support immersion and emotional clarity. It does not claim to manipulate or reliably raise dopamine, serotonin, endorphins, oxytocin, or other neurochemicals.

## Alpha 9 — Master Merge network trial (2026-12-09)

Run `npm run start:merge` (or `node alpha9/server.mjs`, without installing packages) to start the new two-player local HTTP encounter at http://127.0.0.1:8788. See `README_ALPHA9.md` for instructions, verified scope, and limitations. All previous systems and the visual canon are retained. This trial is independent of the original campaign save and is not yet a production MMO.
