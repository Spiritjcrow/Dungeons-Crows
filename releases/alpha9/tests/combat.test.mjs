import assert from 'node:assert/strict';
import { armorMitigation, createWarfront, hitEnemy, levelXpRequired, playerCombatStats, rewardsForKill } from '../src/engine/combat.js';
import { rollLoot } from '../src/data/items.js';
import { getUnlockedSkills } from '../src/data/skills.js';

const session = {
  id:'test-campaign', turn_count:3, level:5,
  player_archetype:'Skyborn',
  player_stats:{ vitality:11, wit:9, flight:15, feathers:4, shiny_trinkets:0 },
  equipment:{ weapon:null, head:null, body:null, gloves:null, boots:null, charm:null }
};

assert.equal(armorMitigation(0), 0);
assert(armorMitigation(50) > 0 && armorMitigation(50) < 1);
assert(levelXpRequired(6) > levelXpRequired(5));
const stats = playerCombatStats(session);
assert(stats.maxHp > 100 && stats.damage > 10);
const warfront = createWarfront(session, 96);
assert.equal(warfront.enemies.length, 96);
assert(warfront.enemies.some(e => e.rank === 'officer'));
assert(warfront.enemies.some(e => e.rank === 'elite'));
const target = warfront.enemies[0];
const hit = hitEnemy({ session, enemy:target, skillMultiplier:2, attackIndex:1 });
assert(hit.damage > 0);
const reward = rewardsForKill(session, target, warfront.seed, 1);
assert(reward.xp > 0);
const loot = rollLoot(1234, 5);
assert(loot.name && loot.slot && loot.rarity);
assert(getUnlockedSkills('Skyborn', 5).length >= 3);
console.log('combat.test.mjs: all tests passed');
