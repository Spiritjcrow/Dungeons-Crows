import assert from 'node:assert/strict';
import { entitiesInInterest,regionKey } from '../server/interest.mjs';
const es=[{id:'a',x:0,y:0,z:0},{id:'b',x:100,y:0,z:0},{id:'c',x:500,y:0,z:0}];assert.deepEqual(entitiesInInterest(es,{x:0,y:0,z:0},150).map(x=>x.id),['a','b']);assert.equal(regionKey({x:193,y:0,z:0}), '1:0:0');console.log('interest.test.mjs: passed');
