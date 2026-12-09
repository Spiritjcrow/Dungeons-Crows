import assert from 'node:assert/strict';
import { AuthoritativeWorld } from '../server/worldState.mjs';
const w=new AuthoritativeWorld();w.join({playerId:'p1'});const p0=w.players.get('p1').x;w.input('p1',{seq:1,moveX:1,dt:.1});assert.ok(w.players.get('p1').x>p0);const duplicate=w.players.get('p1').x;w.input('p1',{seq:1,moveX:1,dt:.1});assert.equal(w.players.get('p1').x,duplicate);w.step();const s=w.snapshot('p1',150);assert.equal(s.protocol,'dc-shard/1');assert.ok(s.entities.some(e=>e.id==='p1'));console.log('shard.test.mjs: authoritative input and AOI passed');
