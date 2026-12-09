export const SKILL_TREES = {
  Scavenger: [
    { id:'hook-sweep', name:'Hook Sweep', tier:1, cooldown:2, description:'Wide melee sweep; bonus damage against crowds.' },
    { id:'scrap-bomb', name:'Scrap Bomb', tier:1, cooldown:5, description:'Thrown shrapnel burst that staggers a pack.' },
    { id:'crowd-ripper', name:'Crowd Ripper', tier:2, cooldown:7, description:'Charge through a line of enemies.' },
    { id:'king-of-scrap', name:'King of Scrap', tier:3, cooldown:14, description:'Temporary damage, armor, and loot-find surge.' }
  ],
  Oracle: [
    { id:'omen-bolt', name:'Omen Bolt', tier:1, cooldown:1, description:'Piercing arcane projectile.' },
    { id:'fate-ring', name:'Fate Ring', tier:1, cooldown:5, description:'Circular blast centered on the caster.' },
    { id:'foreseen-step', name:'Foreseen Step', tier:2, cooldown:6, description:'Blink and gain brief evasion.' },
    { id:'doom-script', name:'Doom Script', tier:3, cooldown:15, description:'Marks officers; marked deaths explode.' }
  ],
  Skyborn: [
    { id:'dive-cleave', name:'Dive Cleave', tier:1, cooldown:2, description:'Dive into a group and cleave on impact.' },
    { id:'gale-lance', name:'Gale Lance', tier:1, cooldown:4, description:'Fast line attack with knockback.' },
    { id:'wingstorm', name:'Wingstorm', tier:2, cooldown:8, description:'Rotating aerial strikes around the player.' },
    { id:'sky-tyrant', name:'Sky Tyrant', tier:3, cooldown:16, description:'Flight damage and mobility become overwhelming briefly.' }
  ],
  Bonecaller: [
    { id:'bone-scythe', name:'Bone Scythe', tier:1, cooldown:2, description:'Sweeping spectral blade.' },
    { id:'grave-host', name:'Grave Host', tier:1, cooldown:7, description:'Summon ancestral fighters for a short time.' },
    { id:'ossuary-wall', name:'Ossuary Wall', tier:2, cooldown:9, description:'Raises a defensive barrier that disrupts formations.' },
    { id:'ancestor-march', name:'Ancestor March', tier:3, cooldown:17, description:'Summons a spectral warband that advances through enemies.' }
  ],
  Nightwing: [
    { id:'talon-flurry', name:'Talon Flurry', tier:1, cooldown:2, description:'Rapid close-range multihit combo.' },
    { id:'shadow-fan', name:'Shadow Fan', tier:1, cooldown:4, description:'Fan of blades against clustered enemies.' },
    { id:'night-dash', name:'Night Dash', tier:2, cooldown:5, description:'High-speed dash through targets.' },
    { id:'murder-in-darkness', name:'Murder in Darkness', tier:3, cooldown:15, description:'Chain strikes among nearby enemies.' }
  ]
};

export function getUnlockedSkills(archetype, level) {
  const tree = SKILL_TREES[archetype] || [];
  return tree.filter(s => level >= (s.tier === 1 ? 1 : s.tier === 2 ? 5 : 10));
}
