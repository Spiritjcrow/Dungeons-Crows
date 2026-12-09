import { entitiesInInterest } from './interest.mjs';
import { EventJournal } from './eventJournal.mjs';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export class AuthoritativeWorld {
  constructor({worldId='black-crown',shardId='public-1',journal=null}={}){
    this.worldId=worldId;this.shardId=shardId;this.tick=0;this.players=new Map();this.entities=new Map();this.journal=journal||new EventJournal();
    for(let i=0;i<48;i++)this.entities.set(`npc-${i}`,{id:`npc-${i}`,kind:'npc',x:70+(i*137)%760,y:95+(i*83)%360,z:0,hp:30+(i%7)*4,rank:i%13===0?'officer':i%5===0?'elite':'soldier',revision:1});
  }
  join({playerId,name='Crow',archetype='Scavenger'}){
    if(!playerId)throw new Error('playerId required');
    const p=this.players.get(playerId)||{id:playerId,kind:'player',name,archetype,x:450,y:330,z:0,hp:100,revision:0,lastInputSeq:0};
    this.players.set(playerId,p);this.journal.append({eventId:`join:${playerId}:${this.tick}`,tick:this.tick,type:'join',playerId});return p;
  }
  input(playerId,input={}){
    const p=this.players.get(playerId);if(!p)throw new Error('unknown player');
    const seq=Number(input.seq||0);if(seq<=p.lastInputSeq)return p;
    const dt=clamp(Number(input.dt||0.05),0.01,0.12),mx=clamp(Number(input.moveX||0),-1,1),my=clamp(Number(input.moveY||0),-1,1),mz=clamp(Number(input.moveZ||0),-1,1);
    const speed=105,flight=80;p.x=clamp(p.x+mx*speed*dt,0,900);p.y=clamp(p.y+my*speed*dt,55,500);p.z=clamp(p.z+mz*flight*dt,0,260);p.lastInputSeq=seq;p.revision++;return p;
  }
  step(){
    this.tick++;
    for(const [id,e] of this.entities){
      const phase=this.tick*.025+Number(id.split('-').pop());e.x=clamp(e.x+Math.sin(phase)*.22,12,888);e.y=clamp(e.y+Math.cos(phase*.9)*.18,70,488);e.revision++;
    }
  }
  snapshot(playerId,radius=280){
    const p=this.players.get(playerId);if(!p)throw new Error('unknown player');
    const all=[...this.entities.values(),...this.players.values()];
    return {protocol:'dc-shard/1',worldId:this.worldId,shardId:this.shardId,tick:this.tick,player:{...p},entities:entitiesInInterest(all,p,radius),events:this.journal.since(Math.max(0,this.tick-80))};
  }
}
