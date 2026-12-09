export const ENTITY_TYPES = {
  Character: {
    fields: ["id","campaign_id","name","archetype","level","xp","stats","abilities","equipment","reputation"]
  },
  Campaign: {
    fields: ["id","title","seed","status","current_world_tile_id","turn_count","created_at"]
  },
  Quest: {
    fields: ["id","campaign_id","title","status","objectives","rewards","branch_flags"]
  },
  Encounter: {
    fields: ["id","campaign_id","world_tile_id","type","participants","round","initiative","conditions","resolved"]
  },
  NPC: {
    fields: ["id","campaign_id","name","faction_id","disposition","memory","stats","alive"]
  },
  Inventory: {
    fields: ["id","character_id","items","capacity"]
  },
  WorldTile: {
    fields: ["id","campaign_id","x","y","biome","label","discovered","intensity","encounter_ids"]
  },
  Faction: {
    fields: ["id","campaign_id","name","reputation","goals","relationships"]
  },
  Artifact: {
    fields: ["id","campaign_id","world_tile_id","kind","position","integrity","active","revision"]
  },
  ReactiveSurface: {
    fields: ["id","world_tile_id","material","ink","moisture","deformation","heat","revision"]
  },
  PlayerPeer: {
    fields: ["id","world_id","shard_id","position","region","capabilities","authority","last_seen"]
  }
};

export function emptyWorldState() {
  return {
    Character: [],
    Campaign: [],
    Quest: [],
    Encounter: [],
    NPC: [],
    Inventory: [],
    WorldTile: [],
    Faction: [],
    Artifact: [],
    ReactiveSurface: [],
    PlayerPeer: []
  };
}
