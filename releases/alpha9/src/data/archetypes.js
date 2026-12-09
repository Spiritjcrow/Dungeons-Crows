export const ARCHETYPES = {
  Scavenger: {
    tagline: "Resourceful frontline raider who turns battlefield salvage into weapons.",
    stats: { vitality: 13, wit: 11, flight: 8, feathers: 3, shiny_trinkets: 2 },
    abilities: ["Hook Sweep", "Scrap Bomb", "Crowd Ripper"],
    startingEquipment: ["Bent lockpick", "Patchwork satchel", "Copper charm"]
  },
  Oracle: {
    tagline: "Battle-seer who pierces formations with omens and destructive fate magic.",
    stats: { vitality: 9, wit: 15, flight: 9, feathers: 3, shiny_trinkets: 1 },
    abilities: ["Omen Bolt", "Fate Ring", "Foreseen Step"],
    startingEquipment: ["Bone runes", "Ink-thread map", "Glass eye token"]
  },
  Skyborn: {
    tagline: "Aerial shock fighter built for dives, mobility, and breaking massed infantry.",
    stats: { vitality: 11, wit: 9, flight: 15, feathers: 4, shiny_trinkets: 0 },
    abilities: ["Dive Cleave", "Gale Lance", "Wingstorm"],
    startingEquipment: ["Hooked talon blade", "Wing wraps", "Signal whistle"]
  },
  Bonecaller: {
    tagline: "War-necromancer who summons ancestral ranks and controls space with bonecraft.",
    stats: { vitality: 11, wit: 14, flight: 8, feathers: 3, shiny_trinkets: 1 },
    abilities: ["Bone Scythe", "Grave Host", "Ossuary Wall"],
    startingEquipment: ["Carved femur wand", "Ash pouch", "Ancestor bead"]
  },
  Nightwing: {
    tagline: "High-speed executioner who chains attacks through officers and elite units.",
    stats: { vitality: 10, wit: 12, flight: 14, feathers: 3, shiny_trinkets: 1 },
    abilities: ["Talon Flurry", "Shadow Fan", "Night Dash"],
    startingEquipment: ["Blackglass dagger", "Softstep wraps", "Night lantern"]
  }
};

export const ARCHETYPE_NAMES = Object.keys(ARCHETYPES);
