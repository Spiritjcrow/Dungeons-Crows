export const CHAPTER_ONE_ORIGINS = Object.freeze({
  fortress_gates: {
    id: 'fortress_gates',
    name: 'Fortress Gates',
    subtitle: 'Warborn Opening',
    location: 'Ravenwatch Keep — Outer Gate',
    intro: 'Ash drifts across the murder-holes while the portcullis groans above a road full of wounded soldiers.',
    tutorial: ['movement', 'combat', 'officer-reading'],
    selma: 'The gate is not protecting you. It is deciding whether you are worth letting inside.'
  },
  iron_mead_hall: {
    id: 'iron_mead_hall',
    name: 'The Iron Mead Hall',
    subtitle: 'Ravenband Opening',
    location: 'Ravenwatch Encampment — Mead Hall',
    intro: 'Firelight catches on dented helms, spilled mead and old blood while mercenaries argue over tomorrow’s dead.',
    tutorial: ['dialogue', 'inventory', 'contracts'],
    selma: 'Listen before you boast. Half the room is lying, and the other half has not been paid yet.'
  },
  village_intrigue: {
    id: 'village_intrigue',
    name: 'Village Intrigue District',
    subtitle: 'Underworld Opening',
    location: 'Valewatch Foothills — Lantern Quarter',
    intro: 'Fog folds itself between crooked timber houses, hidden cellars and a pleasure house that hears more confessions than the chapel.',
    tutorial: ['stealth', 'social', 'secrets'],
    selma: 'Every shutter has an eye behind it. Try not to become the evening’s most interesting rumor.'
  }
});

export const CHAPTER_ONE_SCENES = Object.freeze({
  origin: { id: 'origin', title: 'First Omen' },
  black_rook_road: { id: 'black_rook_road', title: 'Road to Black Rook' },
  vault_threshold: { id: 'vault_threshold', title: 'The Lower Vaults' },
  ossuary_guard: { id: 'ossuary_guard', title: 'Ossuary Guard' },
  bell_chamber: { id: 'bell_chamber', title: 'The Bell Beneath Black Rook' },
  return_hub: { id: 'return_hub', title: 'Ashes at Dawn' },
  complete: { id: 'complete', title: 'Chapter One Complete' }
});

export const CHAPTER_ONE_REWARDS = Object.freeze({
  black_rook_crest: { id: 'quest.black_rook_crest', name: 'Black Rook Crest', type: 'quest-key', level: 1 },
  bellbound_shard: { id: 'relic.bellbound_shard', name: 'Bellbound Shard', type: 'relic-fragment', level: 3 },
  rook_vault_cache: { id: 'cache.rook_vault', name: 'Rook Vault Cache', type: 'loot-cache', level: 3 }
});
