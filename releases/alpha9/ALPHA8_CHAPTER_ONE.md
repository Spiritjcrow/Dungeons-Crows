# Alpha 8 — Chapter One Vertical Slice

## Playable opening sequence
Alpha 8 adds the first complete front-door flow for Dungeons & Crows:

1. Intro story cards
2. Intro credits
3. Title menu
4. New Game / Continue / Options / Credits
5. Player name and archetype selection
6. One of three parallel openings
   - Fortress Gates
   - Iron Mead Hall
   - Village Intrigue District
7. Chapter One: The Bell Beneath Black Rook
8. Origin tutorial -> road -> vault threshold -> Bell Warden -> bell chamber -> return -> chapter close
9. Persistent checkpoint/save state

The portable HTML also contains a live canvas combat loop so this sequence is not only a menu mockup.

## Selma
Selma supplies scene-aware narration throughout the chapter. Browser speech synthesis is available as an offline functional voice fallback. This build does **not** claim that ChatGPT Live/Sol voice is embedded into the offline game runtime.

## Master Merge
The new deterministic Master Merge engine implements:
- merge and separation radii,
- shared party conductor identity,
- authoritative shared enemy HP,
- shared event ledger,
- selectable loot policy,
- equal-split and round-robin distribution primitives,
- separation summaries,
- preservation of private player/Selma memory outside the party conductor.

The portable build includes a local two-player merge simulator so the rules can be exercised immediately. Cross-device transport remains a later networking milestone.
