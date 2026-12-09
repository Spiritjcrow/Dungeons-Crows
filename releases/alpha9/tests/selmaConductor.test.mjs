import assert from 'node:assert/strict';
import { createIndividualSelma,createPartyConductor,recordPartyEvent,individualizeAfterMerge,selmaNarration } from '../src/engine/selmaConductor.js';
import { createMergePlayer,createMergeZone,mergeParty } from '../src/engine/masterMerge.js';
const p=createMergePlayer({id:'p',name:'Crow',privateMemory:['private'],publicFacts:['public'],position:{x:0,y:0,z:0}});
const q=createMergePlayer({id:'q',name:'Rook',privateMemory:['q-private'],publicFacts:['q-public'],position:{x:1,y:1,z:0}});
const individual=createIndividualSelma(p); const zone=mergeParty(createMergeZone(),[p,q]);
let party=createPartyConductor([p,q],zone); assert.equal(party.publicPlayerContext[0].privateMemory,undefined); party=recordPartyEvent(party,{type:'boss_phase'}); assert.equal(party.sharedMemory.length,1);
const back=individualizeAfterMerge(individual,{eventIds:['x']}); assert.deepEqual(back.privateMemory,['private']); assert.match(selmaNarration({sceneId:'bell_chamber',mode:'party',partySize:2}),/2 of you/);
console.log('selmaConductor.test.mjs: passed');
