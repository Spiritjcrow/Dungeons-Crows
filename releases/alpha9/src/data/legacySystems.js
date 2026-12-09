export const HUBS = [
  { id:"black-rook-bastion", name:"Black Rook Bastion", kind:"hub", requiredSeals:0, branches:["bellfoundry","floodvault","thorn-chapel"] },
  { id:"bellfoundry", name:"The Bellfoundry", kind:"branch", requiredSeals:0, rewardSeal:"iron-bell-seal" },
  { id:"floodvault", name:"The Floodvault", kind:"branch", requiredSeals:0, rewardSeal:"drowned-eye-seal" },
  { id:"thorn-chapel", name:"Thorn Chapel", kind:"branch", requiredSeals:0, rewardSeal:"briar-crown-seal" },
  { id:"gloam-gate", name:"The Gloam Gate", kind:"gate", requiredSeals:3, branches:["ashen-seminary","royal-ossuary"] },
  { id:"ashen-seminary", name:"Ashen Seminary", kind:"branch", requiredSeals:3, rewardSeal:"ember-script-seal" },
  { id:"royal-ossuary", name:"Royal Ossuary", kind:"branch", requiredSeals:3, rewardSeal:"bone-orbit-seal" }
];

export const ARTIFACTS = {
  "storm-disc": {
    name:"Storm Disc",
    description:"A reusable spatial-control relic whose effect changes by archetype.",
    effects:{
      Scavenger:"violent knockback plus scrap shrapnel",
      Oracle:"knockback plus briefly revealed enemy intentions",
      Skyborn:"radial airburst that launches the user upward",
      Bonecaller:"repulsion ring that leaves a temporary bone ward",
      Nightwing:"silent displacement pulse followed by a short dash window"
    }
  },
  "rook-ward": {
    name:"Rook Ward",
    description:"Emergency defensive artifact with class-specific behavior.",
    effects:{
      Scavenger:"heavy damage reduction and stagger immunity",
      Oracle:"brief probability veil that causes attacks to miss",
      Skyborn:"projectile deflection while airborne",
      Bonecaller:"ancestral shell that absorbs damage for nearby allies",
      Nightwing:"partial concealment plus projectile phasing"
    }
  },
  "wayglass": {
    name:"Wayglass",
    description:"Returns the player to the last attuned hub without losing persistent world state.",
    effects:{
      Scavenger:"returns to hub and repairs one low-durability item",
      Oracle:"returns to hub and reveals one unresolved hub clue",
      Skyborn:"returns to hub with a short movement buff",
      Bonecaller:"returns to hub and restores one summoned companion charge",
      Nightwing:"returns to hub and preserves combo momentum for the next encounter"
    }
  },
  "murmuration-hex": {
    name:"Murmuration Hex",
    description:"Temporarily transforms vulnerable foes into harmless shadow-crows.",
    effects:{
      Scavenger:"transformed foes can be scavenged for crafting scraps after recovery",
      Oracle:"transformation exposes resistances and hidden affiliations",
      Skyborn:"transformed foes are pulled into an aerial vortex",
      Bonecaller:"transformed foes leave a temporary ancestral echo",
      Nightwing:"transformed foes become valid chain-dash anchors"
    }
  }
};

export const CLASS_RELICS = {
  Scavenger:{ name:"Crown-Sunder Engine", fragments:["gear-heart","hook-crown","furnace-tooth"], cost:{storm:14,gloam:8}, role:"wide close-range breaker with battlefield salvage effects" },
  Oracle:{ name:"Script of the Last Omen", fragments:["glass-sigil","ink-orbit","seer-spine"], cost:{storm:10,gloam:16}, role:"long-range fate lattice that chains through marked enemies" },
  Skyborn:{ name:"Tempest Talon", fragments:["storm-keel","sky-claw","thunder-pin"], cost:{storm:18,gloam:6}, role:"high-speed aerial relic that converts altitude into damage" },
  Bonecaller:{ name:"Ossuary Standard", fragments:["ancestor-ring","grave-staff","marrow-banner"], cost:{storm:7,gloam:18}, role:"summoning relic that advances a spectral formation" },
  Nightwing:{ name:"Nocturne Fang", fragments:["blackglass-edge","moon-hilt","silent-eye"], cost:{storm:12,gloam:12}, role:"execution relic that chains between officers and elites" }
};

export const CLASS_RESOURCE_PROFILES = {
  Scavenger:{ stormEfficiency:.9, gloamEfficiency:1, freeFallback:"heavy improvised melee" },
  Oracle:{ stormEfficiency:1, gloamEfficiency:.78, freeFallback:"weak piercing omen dart" },
  Skyborn:{ stormEfficiency:.72, gloamEfficiency:1.1, freeFallback:"talon and dive attacks" },
  Bonecaller:{ stormEfficiency:1.12, gloamEfficiency:.72, freeFallback:"bone scythe" },
  Nightwing:{ stormEfficiency:.88, gloamEfficiency:.88, freeFallback:"fast blade combo" }
};
