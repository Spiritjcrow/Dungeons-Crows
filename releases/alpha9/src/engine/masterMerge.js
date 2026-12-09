const clone = v => structuredClone(v);
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
export const MASTER_MERGE_SCHEMA = 'dc-master-merge/1';
export const LOOT_POLICIES = Object.freeze(['equal_split','round_robin','need_greed','free_for_all']);

export function createMergePlayer({ id, name, archetype = 'Scavenger', position = {x:0,y:0,z:0}, privateMemory = [], publicFacts = [], stats = {}, inventory = [] }) {
  if (!id) throw new Error('player id required');
  return { id, name:name || id, archetype, position:{x:position.x||0,y:position.y||0,z:position.z||0}, privateMemory:[...privateMemory], publicFacts:[...publicFacts], stats:{...stats}, inventory:[...inventory], sharedHistory:[] };
}

export function distance3(a,b){ return Math.hypot((a.x||0)-(b.x||0),(a.y||0)-(b.y||0),(a.z||0)-(b.z||0)); }

export function createMergeZone({ worldId='black-crown', shardId='local-1', mergeRadius=180, separationRadius=240, lootPolicy='equal_split' }={}) {
  if (!LOOT_POLICIES.includes(lootPolicy)) throw new Error('invalid loot policy');
  return { schema:MASTER_MERGE_SCHEMA, worldId, shardId, mergeRadius, separationRadius, lootPolicy, members:[], active:false, conductorId:null, sharedScene:{ enemies:{}, objectives:{}, loot:[] }, ledger:[], roundRobinIndex:0 };
}

export function eligibleToMerge(players, mergeRadius=180){
  if (!players || players.length < 2) return false;
  for (let i=0;i<players.length;i++) for (let j=i+1;j<players.length;j++) if (distance3(players[i].position, players[j].position)>mergeRadius) return false;
  return true;
}

export function mergeParty(zoneInput, players) {
  const zone=clone(zoneInput);
  if (!eligibleToMerge(players, zone.mergeRadius)) return zone;
  zone.active=true;
  zone.members=players.map(p=>p.id).sort();
  zone.conductorId=`selma-party:${zone.worldId}:${zone.members.join('+')}`;
  zone.ledger.push({eventId:`merge:${zone.members.join('+')}:${zone.ledger.length}`,type:'merge_started',members:[...zone.members]});
  return zone;
}

export function shouldSeparate(zone, players){
  if (!zone.active) return false;
  const members=players.filter(p=>zone.members.includes(p.id));
  for (let i=0;i<members.length;i++) for (let j=i+1;j<members.length;j++) if (distance3(members[i].position,members[j].position)>zone.separationRadius) return true;
  return members.length < zone.members.length;
}

export function separateParty(zoneInput, players) {
  const zone=clone(zoneInput);
  if (!zone.active) return { zone, players:clone(players), summary:null };
  const summary={ conductorId:zone.conductorId, eventIds:zone.ledger.map(e=>e.eventId), sharedScene:clone(zone.sharedScene) };
  const nextPlayers=players.map(p=>({ ...clone(p), sharedHistory:[...(p.sharedHistory||[]), summary] }));
  zone.ledger.push({eventId:`separate:${zone.members.join('+')}:${zone.ledger.length}`,type:'merge_ended',members:[...zone.members]});
  zone.active=false; zone.members=[]; zone.conductorId=null;
  return { zone, players:nextPlayers, summary };
}

export function setLootPolicy(zoneInput, policy){
  if (!LOOT_POLICIES.includes(policy)) throw new Error('invalid loot policy');
  const zone=clone(zoneInput); zone.lootPolicy=policy; zone.ledger.push({eventId:`loot-policy:${zone.ledger.length}`,type:'loot_policy',policy}); return zone;
}

export function setSharedEnemy(zoneInput, enemy){
  const zone=clone(zoneInput); zone.sharedScene.enemies[enemy.id]={...enemy}; return zone;
}

export function damageSharedEnemy(zoneInput,{enemyId,amount,actorId}){
  const zone=clone(zoneInput); if(!zone.active) throw new Error('merge inactive');
  const enemy=zone.sharedScene.enemies[enemyId]; if(!enemy) throw new Error('unknown enemy');
  const applied=clamp(Number(amount)||0,0,Math.max(0,enemy.hp)); enemy.hp-=applied;
  zone.ledger.push({eventId:`damage:${enemyId}:${zone.ledger.length}`,type:'enemy_damage',enemyId,actorId,amount:applied,hp:enemy.hp});
  if(enemy.hp<=0) zone.ledger.push({eventId:`defeat:${enemyId}:${zone.ledger.length}`,type:'enemy_defeated',enemyId,actorId});
  return zone;
}

export function distributeLoot(zoneInput, playersInput, loot) {
  const zone=clone(zoneInput), players=clone(playersInput);
  if(!zone.active) throw new Error('merge inactive');
  const members=players.filter(p=>zone.members.includes(p.id)); if(!members.length) return {zone,players,awards:[]};
  const awards=[];
  if(zone.lootPolicy==='free_for_all') { zone.sharedScene.loot.push({...loot,owner:null}); }
  else if(zone.lootPolicy==='equal_split') {
    const value=Number(loot.value||0), each=Math.floor(value/members.length), rem=value-each*members.length;
    members.forEach((p,i)=>{ const amount=each+(i<rem?1:0); p.stats={...p.stats,crowns:(p.stats?.crowns||0)+amount}; awards.push({playerId:p.id,type:'currency',amount}); });
  } else {
    const idx=zone.lootPolicy==='round_robin' ? zone.roundRobinIndex % members.length : 0;
    const winner=members[idx]; winner.inventory=[...(winner.inventory||[]),loot]; awards.push({playerId:winner.id,type:'item',itemId:loot.id});
    if(zone.lootPolicy==='round_robin') zone.roundRobinIndex=(zone.roundRobinIndex+1)%members.length;
  }
  zone.ledger.push({eventId:`loot:${loot.id}:${zone.ledger.length}`,type:'loot_distributed',policy:zone.lootPolicy,awards});
  return {zone,players,awards};
}
