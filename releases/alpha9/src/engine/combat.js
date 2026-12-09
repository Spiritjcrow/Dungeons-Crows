import { hashString } from './rules.js';
import { rollLoot } from '../data/items.js';

export function armorMitigation(armor) {
  const a = Math.max(0, armor || 0);
  return a / (a + 100);
}

export function levelXpRequired(level) {
  return Math.round(40 + Math.pow(level, 1.42) * 34);
}

export function createWarfront(session, size = 90) {
  const seed = hashString(`${session.id}:${session.turn_count}:warfront`);
  const enemies = Array.from({ length: size }, (_, i) => {
    const officer = i % 17 === 0;
    const elite = !officer && i % 11 === 0;
    const rank = officer ? 'officer' : elite ? 'elite' : 'soldier';
    const hpBase = 15 + session.level * 5;
    const hp = Math.round(hpBase * (officer ? 5.5 : elite ? 2.6 : 1));
    return {
      id: `enemy-${seed}-${i}`,
      rank,
      x: 120 + ((i * 67 + seed) % 690),
      y: 70 + ((i * 41 + seed * 3) % 350),
      hp,
      maxHp: hp,
      damage: Math.round((3 + session.level * .9) * (officer ? 1.9 : elite ? 1.45 : 1)),
      armor: officer ? 35 : elite ? 20 : 6,
      alive: true
    };
  });
  return { seed, enemies, kills: 0, officerKills: 0, loot: [], wave: 1 };
}

export function playerCombatStats(session) {
  const stats = session.player_stats || {};
  const weapon = session.equipment?.weapon;
  const gearPower = Object.values(session.equipment || {}).reduce((s, item) => s + (item?.power || 0), 0);
  return {
    maxHp: 80 + (stats.vitality || 10) * 9 + session.level * 12,
    damage: 8 + (stats.wit || 10) * .65 + (stats.flight || 10) * .35 + session.level * 2 + (weapon?.power || 0) * 1.7,
    armor: 8 + gearPower * 1.15,
    critChance: Math.min(.35, .06 + (stats.wit || 10) * .004),
    moveSpeed: 2.5 + (stats.flight || 10) * .035
  };
}

export function hitEnemy({ session, enemy, skillMultiplier = 1, attackIndex = 0 }) {
  const p = playerCombatStats(session);
  const roll = hashString(`${session.id}:${session.turn_count}:${enemy.id}:${attackIndex}`) % 10000 / 10000;
  const crit = roll < p.critChance;
  const raw = p.damage * skillMultiplier * (crit ? 1.8 : 1);
  const damage = Math.max(1, Math.round(raw * (1 - armorMitigation(enemy.armor))));
  return { damage, crit };
}

export function rewardsForKill(session, enemy, warfrontSeed, killIndex) {
  const xp = Math.round((enemy.rank === 'officer' ? 24 : enemy.rank === 'elite' ? 10 : 3) * (1 + session.level * .08));
  const lootChance = enemy.rank === 'officer' ? .95 : enemy.rank === 'elite' ? .38 : .07;
  const roll = (hashString(`${warfrontSeed}:loot:${killIndex}`) % 1000) / 1000;
  return {
    xp,
    loot: roll < lootChance ? rollLoot(hashString(`${warfrontSeed}:item:${killIndex}`), session.level) : null
  };
}
