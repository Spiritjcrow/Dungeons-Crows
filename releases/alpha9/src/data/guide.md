# Crows Guide

## Welcome
Dungeons & Crows is a deterministic tabletop-inspired adventure wrapped in an AI-style Dungeon Master presentation.

## Core Loop
1. Choose an archetype.
2. Read the current scene.
3. Select an action or type your own command.
4. The rules engine resolves risk, state, inventory, and consequences.
5. The Dungeon Master narrates the outcome from structured game state.

## Archetypes
- **Scavenger** — resourcefulness and salvage.
- **Oracle** — prediction, patterns, and lore.
- **Skyborn** — flight and mobility.
- **Bonecaller** — ancestral magic and wards.
- **Nightwing** — stealth and nocturnal tactics.

## Deterministic Resolution
The game does not let narration silently change stats. Every risky action resolves through the rules engine first, then narration explains the result.

## Voice
Voice input is optional. The game remains fully playable by touch, mouse, and keyboard.

## Alpha Goal
This build is intentionally small: one persistent campaign, procedural rooms, deterministic checks, inventory, combat-ready state, event ledger, and an optional voice-command layer.

## Alpha 2 — Warfront ARPG
The game now has a second real-time mode built around fast loot-action RPG progression and mass medieval battlefield combat.

### Warfront combat
- Move continuously with WASD or arrow keys.
- Primary attack targets the nearest enemy in melee range.
- Class skills hit groups and are designed to break formations.
- Soldiers are numerous; elites are tougher; officers are mini-boss command units.
- Enemy pressure damages the player when hostile units close into melee range.

### Progression
- Enemies award XP and Crowns.
- Leveling grants five stat points and one skill point foundation.
- Skills unlock by class and tier.
- Equipment can drop with Common, Tempered, Rare, Relic, or Mythic rarity.
- Gear uses weapon, head, body, gloves, boots, and charm slots.

### Visual direction
The lightweight Canvas renderer represents a dark medieval warfront: keeps, palisades, formations, officers, lanes, and a hero fighting through large groups. Production 3D will preserve this simulation while replacing the Canvas presentation through SVFE renderer adapters.


## Raven Hub Labyrinth
Alpha 5 adds persistent hub-and-spoke dungeon regions. Recover seals to open deeper gates. Class-reactive artifacts behave differently for every corvid archetype, while Storm and Gloam essence power advanced relic abilities.

Each class can recover three fragments of a signature relic. Once assembled, that relic becomes a costly class-defining ultimate rather than a generic best weapon.


## Fractal Phase Engine
Some world events can temporarily distort the rendered scene through a GPU kaleidoscopic/fractal pass. These transformations are presentation effects layered over stable authoritative world state: navigation coordinates, collision, combat, loot, quests, and multiplayer synchronization do not move merely because the scene appears to fold.

A central clarity region and bounded luminance preserve player orientation while allowing the outer environment to become dramatically surreal.
