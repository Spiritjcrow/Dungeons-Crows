import assert from 'node:assert/strict';
import { server } from './server.mjs';
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url=`http://127.0.0.1:${server.address().port}`;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function request(path,body,token){const r=await fetch(url+path,{method:body?'POST':'GET',headers:{'content-type':'application/json',...(token?{authorization:`Bearer ${token}`}:{})},...(body?{body:JSON.stringify(body)}:{})});return {code:r.status,value:await r.json()};}
try {
 assert.equal((await fetch(url+'/')).status,200);assert.equal((await fetch(url+'/campaign')).status,200);
 assert.equal((await request('/state')).code,401);
 const a=(await request('/join',{name:'Rook',archetype:'Oracle'})).value,b=(await request('/join',{name:'Wren',archetype:'Skyborn'})).value;
 assert(a.token&&b.token&&a.token!==b.token);let sa=0,sb=0;
 const actA=body=>request('/action',{seq:++sa,...body},a.token),actB=body=>request('/action',{seq:++sb,...body},b.token);
 assert.equal((await request('/join',{name:'Third',archetype:'Oracle'})).code,400);
 await actA({type:'memory',text:'A private secret'});assert(!JSON.stringify((await request('/state',null,b.token)).value).includes('A private secret'));
 await actA({type:'policy',policy:'need_greed'});await actB({type:'policy',policy:'need_greed'});
 for(let i=0;i<6;i++){const res=await (i%2?actB:actA)({type:'attack',amount:100000});assert.equal(res.code,200);await pause(180);}
 const x=(await request('/state',null,a.token)).value,y=(await request('/state',null,b.token)).value;assert.equal(x.enemy.hp,0);assert.equal(y.enemy.hp,0);assert.equal(x.self.crowns+y.self.crowns,41);
 await actA({type:'vote',choice:'need'});await actB({type:'vote',choice:'greed'});assert.equal((await request('/state',null,a.token)).value.self.inventory.length,1);assert.equal((await request('/state',null,b.token)).value.self.inventory.length,0);
 assert.equal((await request('/action',{seq:sa,type:'attack'},a.token)).code,200);assert.equal((await request('/state',null,a.token)).value.self.inventory.length,1);
 console.log('PASS: actual HTTP listener, two independent authenticated clients, shared HP, need/greed, replay, privacy, and campaign route.');
} finally {await new Promise(resolve=>server.close(resolve));}
