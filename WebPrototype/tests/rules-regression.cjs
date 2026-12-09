// Run against the tsc-compiled rules modules, not a mocked rules implementation.
const assert = require('node:assert/strict');
const path = require('node:path');
const root = process.argv[2];
if (!root) throw new Error('Pass compiled rules directory.');
const { createSessionState, addPlayer, migrateSessionState, resolveTurn } = require(path.join(root, 'game.js'));
const { beginFlight, landFlight, interceptRestrictedFlyer } = require(path.join(root, 'flight.js'));
const { storeCatalog, purchaseStoreItem, equipStoreItem } = require(path.join(root, 'store.js'));
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('PASS ' + name); }
function fresh(seed = 17) { return createSessionState('CROW42', 'Rook', seed).session; }
function intent(s, actionType, extra = {}) {
  return { sessionId: s.code, actorId: s.activeActorId, actorName: 'Rook', actionType, ...extra };
}
function pair(seed = 17) {
  const s = fresh(seed);
  s.chapter = 2;
  s.altarOpened = true;
  Object.assign(s.party[0], { wingsUnlocked: true, flightPermit: 'licensed', flightReputation: 25 });
  return addPlayer(s, 'Ash').session;
}
const restricted = 'ravenwatch-inner-airspace';
const open = 'rookery-skies';

test('new member has complete canonical economy and flight state', () => {
  const s = pair(), p = s.party[1];
  assert.equal(p.cawforgeCoins, 0);
  assert.deepEqual(p.ownedItemIds, ['starter-iron-feathers']);
  assert.deepEqual(p.equippedItemIds, ['starter-iron-feathers']);
  assert.equal(p.essence, 4);
  assert.equal(p.wingsUnlocked, true);
  assert.equal(p.flightPermit, 'licensed');
  assert.equal(p.flightReputation, 25);
  assert.equal(p.isFlying, false);
});
test('legacy migration preserves dead state and earned chapter unlocks', () => {
  const s = pair();
  for (const key of ['wingsUnlocked','flightPermit','flightReputation']) delete s.party[0][key];
  Object.assign(s.party[1], { hp: 0, maxHp: 12, isFlying: true, currentFlightZoneId: open });
  const m = migrateSessionState(s);
  assert.equal(m.party[0].wingsUnlocked, true);
  assert.equal(m.party[0].flightReputation, 25);
  assert.equal(m.party[1].hp, 0);
  assert.equal(m.party[1].isFlying, false);
  assert.equal(m.party[1].currentFlightZoneId, '');
  assert.deepEqual(migrateSessionState(m), m);
});
test('legacy chapter transition grants progression exactly once', () => {
  const s = fresh();
  s.altarOpened = true; s.enemy.hp = 0;
  const m = migrateSessionState(s);
  assert.equal(m.chapter, 2);
  assert.equal(m.party[0].cawforgeCoins, 25);
  assert.equal(m.party[0].wingsUnlocked, true);
  assert.deepEqual(migrateSessionState(m), m);
});
test('invalid action and wrong session reject without mutation', () => {
  const s = fresh(), before = structuredClone(s);
  assert.equal(resolveTurn(s, intent(s, 'unknown')).accepted, false);
  assert.equal(resolveTurn(s, intent(s, 'attack', {sessionId:'OTHER1'})).accepted, false);
  assert.deepEqual(s, before);
});
test('out-of-turn and terminal combat cannot advance', () => {
  const s = pair();
  assert.equal(resolveTurn(s, intent(s, 'attack', {actorId:s.party[1].id})).accepted, false);
  s.campaignStatus = 'victory';
  assert.equal(resolveTurn(s, intent(s, 'attack')).accepted, false);
  assert.throws(() => beginFlight(s,s.party[0].id,open));
});
test('invoke spends exactly two essence; insufficient essence rejects', () => {
  const s = fresh(), p = s.party[0];
  p.essence = 2;
  const r = resolveTurn(s,intent(s,'invoke'));
  assert.equal(r.accepted,true);
  assert.equal(r.state.party[0].essence,0);
  assert.equal(s.party[0].essence,2);
  assert.equal(resolveTurn(r.state,intent(r.state,'invoke')).accepted,false);
});
test('store purchase is bounded and cannot modify combat stats', () => {
  const s = fresh(), p = s.party[0]; p.cawforgeCoins = 200;
  const r = purchaseStoreItem(s,p.id,'ashen-talons-armor').session;
  assert.equal(r.party[0].cawforgeCoins,50);
  assert.equal(s.party[0].cawforgeCoins,200);
  assert.throws(() => purchaseStoreItem(r,p.id,'ashen-talons-armor'));
  assert.throws(() => purchaseStoreItem(r,p.id,'nightwind-wing-skin'));
  assert.throws(() => purchaseStoreItem(s,p.id,'founder-obsidian-regalia'));
  const equipped = equipStoreItem(r,p.id,'ashen-talons-armor').session.party[0];
  assert.deepEqual(equipped.equippedItemIds,['ashen-talons-armor']);
  for (const k of ['hp','maxHp','essence','maxEssence','defense','flightReputation','wingsUnlocked']) assert.equal(equipped[k],p[k]);
  assert.ok(storeCatalog().every(x => x.gameplayStatImpact === false));
});
test('preview ownership cannot bypass checkout lock', () => {
  const s = fresh(), p = s.party[0];
  p.ownedItemIds.push('founder-obsidian-regalia');
  assert.throws(() => equipStoreItem(s,p.id,'founder-obsidian-regalia'));
});
test('wing cosmetic cannot unlock flight', () => {
  const s = fresh(), p = s.party[0]; p.cawforgeCoins = 125;
  const r = purchaseStoreItem(s,p.id,'ember-wing-skin').session;
  assert.equal(r.party[0].wingsUnlocked,false);
  assert.throws(() => equipStoreItem(r,p.id,'ember-wing-skin'));
  assert.throws(() => beginFlight(r,p.id,open));
});
test('restricted entry requires explicit opt-in; airborne entry cannot repeat', () => {
  const s = pair(), p = s.party[1];
  assert.throws(() => beginFlight(s,p.id,restricted));
  const r = beginFlight(s,p.id,restricted,true);
  assert.equal(r.lawful,false);
  assert.equal(r.session.party[1].airspaceViolations,1);
  assert.throws(() => beginFlight(r.session,p.id,restricted,true));
  const landed = landFlight(r.session,p.id).session;
  assert.equal(landed.party[1].isFlying,false);
  assert.throws(() => landFlight(landed,p.id));
});
test('lawful flyers cannot be intercepted', () => {
  const s = pair(), [a,b] = s.party;
  const airborne = beginFlight(s,b.id,open).session;
  assert.throws(() => interceptRestrictedFlyer(airborne,a.id,b.id));
});
test('grounded interception pays bounded fallback once per target per chapter', () => {
  const s = pair(), [a,b] = s.party;
  const airborne = beginFlight(s,b.id,restricted,true).session;
  const r = interceptRestrictedFlyer(airborne,a.id,b.id);
  assert.ok(r.bounty >= 10 && r.bounty <= 500);
  assert.equal(r.session.party[0].cawforgeCoins,r.bounty);
  assert.equal(r.session.party[1].isFlying,false);
  assert.equal(r.session.party[0].flightReputation,30);
  assert.deepEqual(interceptRestrictedFlyer(airborne,a.id,b.id),r);
  const again = beginFlight(r.session,b.id,restricted,true).session;
  const second = interceptRestrictedFlyer(again,a.id,b.id);
  assert.equal(second.bounty,0);
  assert.equal(second.session.party[0].cawforgeCoins,r.bounty);
  assert.equal(second.session.party[0].flightReputation,30);
  assert.equal(second.session.party[1].isFlying,false);
});
test('funded bounty transfers coins without minting', () => {
  const s = pair(), [a,b] = s.party;
  b.cawforgeCoins = 650;
  const r = interceptRestrictedFlyer(beginFlight(s,b.id,restricted,true).session,a.id,b.id);
  assert.equal(r.bounty,500);
  assert.equal(r.source,'target');
  assert.equal(r.session.party[0].cawforgeCoins + r.session.party[1].cawforgeCoins,650);
});
test('fallen or self-interceptors rejected', () => {
  const s = pair(), [a,b] = s.party;
  const airborne = beginFlight(s,b.id,restricted,true).session;
  assert.throws(() => interceptRestrictedFlyer(airborne,b.id,b.id));
  airborne.party[0].hp = 0;
  assert.throws(() => interceptRestrictedFlyer(airborne,a.id,b.id));
});
test('fallback bounty deterministic and bounded across 1000 seeds', () => {
  for (let seed = 0; seed < 1000; seed++) {
    const s = pair(seed);
    // Freeze identity so each seed is independently reproducible.
    s.party[1].id = 'CROW42-p2';
    const [a,b] = s.party;
    const airborne = beginFlight(s,b.id,restricted,true).session;
    const r = interceptRestrictedFlyer(airborne,a.id,b.id);
    assert.ok(r.bounty >= 10 && r.bounty <= 500);
    assert.deepEqual(r, interceptRestrictedFlyer(airborne,a.id,b.id));
  }
});
test('1000 campaign seeds reach a valid victory using legal actions', () => {
  for (let seed = 0; seed < 1000; seed++) {
    let s = fresh(seed);
    for (let step = 0; step < 500 && s.campaignStatus === 'active'; step++) {
      const p = s.party[0];
      const objective = s.chapter === 1 ? s.altarOpened : s.chapter === 2 ? s.rookeryPurified : s.crownBroken;
      const action = p.hp <= 10 ? 'defend' : !objective ? 'interact' : s.enemy.hp > 0 ? (p.essence >= 2 ? 'invoke' : 'attack') : 'defend';
      const r = resolveTurn(s,intent(s,action,{targetId:s.chapter === 1 ? 'altar' : s.chapter === 2 ? 'rookery' : 'crown'}));
      assert.equal(r.accepted,true,'seed '+seed+' action '+action);
      s = r.state;
    }
    assert.equal(s.campaignStatus,'victory','seed '+seed);
    assert.equal(s.party[0].cawforgeCoins,175);
    assert.equal(s.relics.length,3);
  }
});
console.log('PASS all '+passed+' regression groups (including 2000 seeded cases)');
