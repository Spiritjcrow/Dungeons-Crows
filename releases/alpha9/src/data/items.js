export const RARITIES = [
  { id: 'common', label: 'Common', weight: 58, power: 1.0 },
  { id: 'tempered', label: 'Tempered', weight: 25, power: 1.15 },
  { id: 'rare', label: 'Rare', weight: 11, power: 1.35 },
  { id: 'relic', label: 'Relic', weight: 5, power: 1.65 },
  { id: 'mythic', label: 'Mythic', weight: 1, power: 2.05 }
];

const BASE_ITEMS = [
  { slot: 'weapon', names: ['Hooked Falchion','Raven Pike','Blacksteel Axe','Ossuary Mace','Crowbill Spear'] },
  { slot: 'head', names: ['Iron Beak Helm','Mail Coif','Rookguard Sallet','Bone-Crest Helm'] },
  { slot: 'body', names: ['Brigandine Coat','Rookplate Harness','Chain Hauberk','Feathered Lamellar'] },
  { slot: 'gloves', names: ['Talon Gauntlets','Rivet Gloves','Gravewrap Grips'] },
  { slot: 'boots', names: ['Marching Greaves','Nightstep Boots','Spurclaw Sabatons'] },
  { slot: 'charm', names: ['Ashen Sigil','Moon Coin','Crow-King Token','Red Wax Reliquary'] }
];

function pickWeighted(seed) {
  const n = Math.abs(seed % 100);
  let cursor = 0;
  for (const rarity of RARITIES) {
    cursor += rarity.weight;
    if (n < cursor) return rarity;
  }
  return RARITIES[0];
}

export function rollLoot(seed, level = 1) {
  const pool = BASE_ITEMS[Math.abs(seed * 17 + level * 13) % BASE_ITEMS.length];
  const rarity = pickWeighted(seed * 29 + level * 7);
  const name = pool.names[Math.abs(seed * 31 + level) % pool.names.length];
  const base = 2 + level * 2;
  const power = Math.max(1, Math.round(base * rarity.power));
  const affixes = [];
  if (rarity.power >= 1.15) affixes.push(`+${Math.max(1, Math.round(power * .35))} Might`);
  if (rarity.power >= 1.35) affixes.push(`+${Math.max(1, Math.round(power * .2))}% Crit`);
  if (rarity.power >= 1.65) affixes.push(`+${Math.max(1, Math.round(power * .25))}% Flight speed`);
  if (rarity.power >= 2) affixes.push('Crowstorm proc');
  return {
    id: `${rarity.id}-${pool.slot}-${Math.abs(seed)}`,
    name,
    slot: pool.slot,
    rarity: rarity.id,
    rarityLabel: rarity.label,
    power,
    affixes
  };
}

export const EQUIPMENT_SLOTS = ['weapon','head','body','gloves','boots','charm'];
