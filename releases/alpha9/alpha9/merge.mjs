import { randomUUID, randomBytes, randomInt } from 'node:crypto';
const policies = ['equal_split','round_robin','need_greed','free_for_all'];
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const copy = x => structuredClone(x);
const classes = ['Scavenger','Oracle','Skyborn','Bonecaller','Nightwing'];
export class MergeTrial {
  constructor({now=Date.now,roll=()=>randomInt(1,101)}={}) {
    this.now=now; this.roll=roll; this.players=new Map(); this.events=[]; this.party=null; this.epoch=0;
    this.enemy={id:'bell-warden',x:6,y:5,hp:120,maxHp:120}; this.drop=null; this.outsideSince=null;
  }
  event(type,fields={}) { this.events.push({id:this.events.length+1,type,...fields}); }
  join({name,archetype}={}) {
    if(this.players.size>=2) throw Error('Trial is full (two players)');
    if(typeof name!=='string'||!name.trim()||name.length>32||!classes.includes(archetype)) throw Error('Invalid character');
    const p={id:randomUUID(),token:randomBytes(32).toString('hex'),name:name.trim(),archetype,x:2+this.players.size*2,y:5,hp:100,crowns:0,inventory:[],privateMemory:[],history:[],lastSeq:0,lastMove:-Infinity,lastAttack:-Infinity};
    this.players.set(p.id,p); this.event('join',{playerId:p.id}); this.refresh(); return {id:p.id,token:p.token,state:this.snapshot(p)};
  }
  auth(token) { const p=[...this.players.values()].find(p=>p.token===token); if(!p) throw Error('Unauthorized'); return p; }
  refresh() {
    const members=[...this.players.values()], t=this.now();
    if(members.length===2 && !this.party && dist(...members)<=8 && members.every(p=>p.hp>0)) {
      this.party={id:`selma-party-${++this.epoch}`,members:members.map(p=>p.id),votes:{},policy:null,startEvent:this.events.length+1}; this.outsideSince=null;
      this.event('merge',{partyId:this.party.id});
    } else if(this.party) {
      const outside=dist(...members)>12 || members.some(p=>p.hp<=0);
      if(outside) this.outsideSince??=t; else this.outsideSince=null;
      if(this.outsideSince!==null && t-this.outsideSince>=1500) {
        const summary={partyId:this.party.id,from:this.party.startEvent,to:this.events.length+1};
        members.forEach(p=>p.history.push(summary)); this.event('separate',summary); this.party=null; this.outsideSince=null;
      }
    }
    if(this.drop?.mode==='need_greed'&&!this.drop.resolved&&t>=this.drop.deadline) this.resolveBallot();
  }
  resolveBallot() {
    const d=this.drop;if(!d||d.resolved)return;
    const ranked=d.eligible.map(id=>({id,choice:d.votes[id]||'pass',roll:d.rolls[id]})).filter(v=>v.choice!=='pass').sort((a,b)=>(b.choice==='need')-(a.choice==='need')||b.roll-a.roll||a.id.localeCompare(b.id));
    d.resolved=true; if(ranked.length)this.award(ranked[0].id);else this.event('loot_passed',{lootId:d.id});
  }
  award(id) { const d=this.drop;if(d.owner)throw Error('Already awarded');d.owner=id;d.resolved=true;this.players.get(id).inventory.push({id:d.id,name:'Black Rook Crest'});this.event('loot_awarded',{lootId:d.id,playerId:id}); }
  defeat() {
    const ids=[...this.party.members].sort(), mode=this.party.policy;
    this.event('defeat',{enemyId:this.enemy.id});
    for(const [i,id] of ids.entries())this.players.get(id).crowns+=20+(i===0?1:0);
    this.drop={id:'warden-crest-1',mode,eligible:ids,owner:null,resolved:false,votes:{},rolls:{},deadline:this.now()+30000};
    if(mode==='equal_split') { this.drop.resolved=true;this.event('loot_equal_split',{crowns:41}); }
    else if(mode==='round_robin')this.award(ids[0]);
    else if(mode==='need_greed')for(const id of ids)this.drop.rolls[id]=this.roll();
    this.event('loot_created',{lootId:this.drop.id,mode});
  }
  action(p,a) {
    this.refresh();
    if(!a||!Number.isSafeInteger(a.seq)||a.seq<1)throw Error('Invalid sequence');
    if(a.seq<=p.lastSeq)return this.snapshot(p);
    const t=this.now();
    switch(a.type) {
      case 'move': {
        if(p.hp<=0||t-p.lastMove<120)throw Error('Movement cooldown');
        if(![-1,0,1].includes(a.dx)||![-1,0,1].includes(a.dy)||Math.abs(a.dx)+Math.abs(a.dy)!==1)throw Error('Invalid movement');
        p.x=clamp(p.x+a.dx,0,30);p.y=clamp(p.y+a.dy,0,12);p.lastMove=t;break;
      }
      case 'policy': {
        if(!this.party||this.enemy.hp<=0||!policies.includes(a.policy))throw Error('Policy unavailable');
        this.party.votes[p.id]=a.policy; const votes=this.party.members.map(id=>this.party.votes[id]);
        this.party.policy=votes.every(v=>v===a.policy)?a.policy:null;break;
      }
      case 'attack': {
        if(!this.party?.policy||p.hp<=0||this.enemy.hp<=0||dist(p,this.enemy)>4||this.outsideSince!==null||t-p.lastAttack<350)throw Error('Attack unavailable: agree on loot, stay in range, wait for cooldown');
        p.lastAttack=t;this.enemy.hp=Math.max(0,this.enemy.hp-20);p.hp=Math.max(0,p.hp-5);this.event('damage',{actorId:p.id,hp:this.enemy.hp});if(!this.enemy.hp)this.defeat();break;
      }
      case 'vote': {
        const d=this.drop;if(!d||d.mode!=='need_greed'||d.resolved||!d.eligible.includes(p.id)||d.votes[p.id]||!['need','greed','pass'].includes(a.choice))throw Error('Ballot unavailable');
        d.votes[p.id]=a.choice;if(d.eligible.every(id=>d.votes[id]))this.resolveBallot();break;
      }
      case 'pickup': {
        const d=this.drop;if(!d||d.mode!=='free_for_all'||d.resolved||!d.eligible.includes(p.id)||p.hp<=0||dist(p,this.enemy)>2)throw Error('Pickup unavailable');this.award(p.id);break;
      }
      case 'memory': {
        if(typeof a.text!=='string'||!a.text.trim()||a.text.length>200||p.privateMemory.length>=32)throw Error('Invalid private note');p.privateMemory.push(a.text);break;
      }
      default:throw Error('Unknown action');
    }
    p.lastSeq=a.seq;this.refresh();return this.snapshot(p);
  }
  snapshot(p) {
    this.refresh();const publicPlayer=q=>({id:q.id,name:q.name,archetype:q.archetype,x:q.x,y:q.y,hp:q.hp});
    const d=this.drop;const loot=d?{id:d.id,mode:d.mode,eligible:d.eligible,owner:d.owner,resolved:d.resolved,votes:d.votes,deadline:d.deadline}:null;
    return copy({protocol:'dc-merge-trial/1',self:{...publicPlayer(p),crowns:p.crowns,inventory:p.inventory,privateMemory:p.privateMemory,history:p.history,lastSeq:p.lastSeq},players:[...this.players.values()].map(publicPlayer),party:this.party,enemy:this.enemy,loot,events:this.events.slice(-30),selma:{mode:this.party?'party':'individual',line:this.party?(this.enemy.hp?'Two paths, one encounter. Agree on the spoils before striking.':'The Warden has fallen. Settle the spoils before moving on.'):'Your path is your own again.'}});
  }
}
