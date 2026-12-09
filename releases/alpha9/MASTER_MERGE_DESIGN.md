# Selma Master Merge Contract — dc-master-merge/1

Individual Selma instances own player-private RPG context. When in-world player positions enter the configured merge radius, the authoritative session may create one temporary Selma Party Conductor.

The Party Conductor may receive public player facts and the authoritative shared scene. It does not receive private memory arrays. Shared scene state includes enemy health, objectives, shared loot state and an event ledger.

Supported loot modes in the engine are equal split, round robin, need/greed and free-for-all. Equal split is implemented for currency. Round robin is implemented for items. Need/greed currently resolves deterministically to the first eligible member and is therefore a protocol placeholder for a later interactive roll UI; it is not presented as complete multiplayer UX.

On separation, the shared scene summary is appended to each player's shared history while private memory remains unchanged. Network transport is deliberately independent from the merge logic.
