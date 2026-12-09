import assert from 'node:assert/strict';
import { MergeTrial } from './merge.mjs';
function scenario(mode){let t=0;let rolls=[13,99];const m=new MergeTrial({now:()=>t,roll:()=>rolls.shift()});const a=m.join({name:'A',archetype:'Oracle'}),b=m.join({name:'B',archetype:'Skyborn'});const pa=m.auth(a.token),pb=m.auth(b.token);let seqs=new Map();function act(p,x){t+=400;const seq=(seqs.get(p.id)||0)+1;seqs.set(p.id,seq);return m.action(p,{seq,...x});}assert(m.party);assert.throws(()=>m.auth('fake'));act(pa,{type:'memory',text:'secret A'});assert(!JSON.stringify(m.snapshot(pb)).includes('secret A'));act(pa,{type:'policy',policy:mode});assert.equal(m.party.policy,null);assert.throws(()=>act(pa,{type:'attack'}));act(pb,{type:'policy',policy:mode});assert.equal(m.party.policy,mode);assert.throws(()=>act(pa,{type:'move',dx:99,dy:0}));for(let i=0;i<6;i++)act(i%2?pb:pa,{type:'attack',amount:999});assert.equal(m.enemy.hp,0);assert.equal(pa.crowns+pb.crowns,41);assert.equal(m.events.filter(e=>e.type==='defeat').length,1);assert.throws(()=>act(pa,{type:'attack'}));assert.equal(m.events.filter(e=>e.type==='defeat').length,1);return {m,pa,pb,act,advance:n=>{t+=n;m.refresh()}};}
{
const {m,pa,pb,act,advance}=scenario('need_greed');act(pa,{type:'vote',choice:'need'});act(pb,{type:'vote',choice:'greed'});assert.equal(m.drop.owner,pa.id);assert.equal(pa.inventory.length,1);assert.throws(()=>act(pb,{type:'vote',choice:'need'}));for(let i=0;i<16;i++)act(pb,{type:'move',dx:1,dy:0});advance(1501);assert.equal(m.party,null);assert.equal(pa.history.length,1);assert.equal(pb.history.length,1);assert.equal(m.snapshot(pa).selma.mode,'individual');assert.equal(m.snapshot(pa).self.privateMemory[0],'secret A');
}
{
const {m,pa,pb,act}=scenario('free_for_all');assert.throws(()=>act(pa,{type:'pickup'}));act(pb,{type:'pickup'});assert.throws(()=>act(pb,{type:'pickup'}));assert.equal(m.drop.owner,pb.id);assert.equal(pa.inventory.length+pb.inventory.length,1);
}
{const {m}=scenario('equal_split');assert(m.drop.resolved);assert.equal(m.drop.owner,null);}
{const {m,pa,pb}=scenario('round_robin');assert(m.drop.resolved);assert.equal(pa.inventory.length+pb.inventory.length,1);}
{const {m,advance}=scenario('need_greed');advance(30001);assert(m.drop.resolved);assert.equal(m.drop.owner,null);}
console.log('Alpha 9: authentication, private memory, consensus, server damage, four loot modes, replay protection and separation passed');
