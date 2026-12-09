export class ShardClient {
  constructor({baseUrl='http://localhost:8787',playerId,name='Crow',archetype='Scavenger'}={}){this.baseUrl=baseUrl.replace(/\/$/,'');this.playerId=playerId;this.name=name;this.archetype=archetype;this.seq=0;this.connected=false;}
  async json(path,init){const r=await fetch(this.baseUrl+path,{...init,headers:{'content-type':'application/json',...(init?.headers||{})}});if(!r.ok)throw new Error((await r.json().catch(()=>({}))).error||`HTTP ${r.status}`);return r.json();}
  async join(){const r=await this.json('/join',{method:'POST',body:JSON.stringify({playerId:this.playerId,name:this.name,archetype:this.archetype})});this.connected=true;return r;}
  async input({moveX=0,moveY=0,moveZ=0,dt=.05,radius=280}={}){this.seq++;return this.json('/input',{method:'POST',body:JSON.stringify({playerId:this.playerId,radius,input:{seq:this.seq,moveX,moveY,moveZ,dt}})});}
  async snapshot(radius=280){return this.json(`/snapshot?playerId=${encodeURIComponent(this.playerId)}&radius=${radius}`);}
}
