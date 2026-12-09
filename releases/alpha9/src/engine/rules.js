export function hashString(input) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function seededRoll(seedText, sides = 20) {
  return (hashString(seedText) % sides) + 1;
}

export function abilityModifier(score) {
  return Math.floor((score - 10) / 2);
}

export function resolveCheck({ sessionId, turn, action, statValue, difficulty = 12 }) {
  const roll = seededRoll(`${sessionId}:${turn}:${action}`);
  const mod = abilityModifier(statValue);
  const total = roll + mod;
  return {
    roll,
    mod,
    total,
    difficulty,
    success: total >= difficulty,
    critical: roll === 20,
    fumble: roll === 1
  };
}

export function applyDamage(vitality, damage) {
  return Math.max(0, vitality - Math.max(0, damage));
}

export function addUniqueItem(inventory, item) {
  return inventory.includes(item) ? inventory : [...inventory, item];
}
