import assert from "node:assert/strict";
import { activateArtifact, collectRelicFragment, completeHubObjective, createLegacyState, fireClassRelic, relicAssemblyStatus, spendEssence, travelHub } from "../src/engine/legacyMechanics.js";
import { CLASS_RELICS } from "../src/data/legacySystems.js";

let s=createLegacyState("Skyborn");
assert.equal(s.currentHub,"black-rook-bastion");
assert.equal(travelHub(s,"gloam-gate").ok,false);
for(const hubId of ["bellfoundry","floodvault","thorn-chapel"]){
  const moved=travelHub(s,hubId); assert.equal(moved.ok,true); s=moved.state;
  const sealed=completeHubObjective(s,hubId); assert.equal(sealed.ok,true); s=sealed.state;
}
assert.equal(s.seals.length,3);
assert.equal(travelHub(s,"gloam-gate").ok,true);

const sky=activateArtifact(s,"Skyborn","storm-disc");
const bone=activateArtifact(s,"Bonecaller","storm-disc");
assert.equal(sky.ok,true); assert.equal(bone.ok,true); assert.notEqual(sky.effect,bone.effect);

for(const fragment of CLASS_RELICS.Skyborn.fragments) s=collectRelicFragment(s,"Skyborn",fragment).state;
assert.equal(relicAssemblyStatus(s,"Skyborn").ready,true);
s.storm=100; s.gloam=100;
const fired=fireClassRelic(s,"Skyborn"); assert.equal(fired.ok,true); assert.ok(fired.stormCost>0); assert.ok(fired.gloamCost>0);

const oc=spendEssence(createLegacyState("Oracle"),"Oracle",{storm:10,gloam:10});
const nc=spendEssence(createLegacyState("Nightwing"),"Nightwing",{storm:10,gloam:10});
assert.notEqual(oc.gloamCost,nc.gloamCost);
console.log("legacyMechanics.test.mjs: all tests passed");
