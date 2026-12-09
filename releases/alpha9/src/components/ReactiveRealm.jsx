import React, { useEffect, useMemo, useRef, useState } from 'react';
import { contactResponse, createReactiveField, depositReaction, sampleField, stepReactiveField } from '../engine/reactiveEnvironment.js';
import { createPeerAdvertisement, createWorldSnapshot, mergeWorldSnapshots, shouldFuse, WORLD_FUSION_PROTOCOL } from '../network/worldFusion.js';
import { LocalTabTransport, transportCapabilityReport } from '../network/proximityTransport.js';

const W=900,H=500,PEER_RADIUS=175;

function makeNpcs(seed, count=26) {
  return Array.from({length:count},(_,i)=>({
    id:`npc-${seed}-${i}`, x:60+((seed+i*137)%780), y:80+((seed*3+i*79)%360), z:0,
    vx:Math.cos(i*1.7)*.35, vy:Math.sin(i*1.3)*.35,
    hp:25+(i%5)*8, rank:i%11===0?'officer':i%5===0?'elite':'soldier', revision:1, updatedAt:0, authority:'world'
  }));
}

function makeArtifacts(seed) {
  const kinds=['relic','urn','barricade','shrine','supply'];
  return Array.from({length:14},(_,i)=>({
    id:`artifact-${seed}-${i}`,
    kind:kinds[i%kinds.length],
    x:75+((seed*5+i*151)%750), y:105+((seed*7+i*97)%330),
    integrity:i%4===0?2:1, active:true, revision:1
  }));
}

function drawCrow(ctx,p,ghost=false) {
  ctx.save();ctx.translate(p.x,p.y-p.z*.12);
  const s=1+Math.min(.8,p.z/220);ctx.scale(s,s);ctx.globalAlpha=ghost?.72:1;
  ctx.fillStyle=ghost?'#9aa8b6':'#ebe4d6';ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(8,7);ctx.lineTo(0,3);ctx.lineTo(-8,7);ctx.closePath();ctx.fill();
  ctx.strokeStyle=ghost?'#7c8996':'#9b8d77';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-4,0);ctx.lineTo(-15,7);ctx.moveTo(4,0);ctx.lineTo(15,7);ctx.stroke();ctx.restore();
}

function nearestArtifact(artifacts,p,radius=42) {
  let best=null,bestD=Infinity;
  for(const a of artifacts){if(!a.active)continue;const d=Math.hypot(a.x-p.x,a.y-p.y);if(d<bestD&&d<=radius){best=a;bestD=d;}}
  return best;
}

export default function ReactiveRealm({session}) {
  const canvasRef=useRef(null), keys=useRef(new Set()), transportRef=useRef(null), snapshotRef=useRef(null), peerRef=useRef(null);
  const playerRef=useRef({x:450,y:350,z:0,vx:0,vy:0,heading:0});
  const fieldRef=useRef(createReactiveField({width:W,height:H,cellSize:20,seed:session.seed}));
  const npcsRef=useRef(makeNpcs(session.seed));
  const artifactsRef=useRef(makeArtifacts(session.seed));
  const [telemetry,setTelemetry]=useState(()=>({player:{...playerRef.current},material:'stone',friction:1,peerCount:0,networkMode:'standalone'}));
  const [message,setMessage]=useState('Reactive Realm online. Ground contact changes friction and leaves a persistent ink-like reaction field.');
  const peerId=useMemo(()=>`peer-${session.id}`, [session.id]);
  const caps=useMemo(()=>transportCapabilityReport(globalThis),[]);

  useEffect(()=>{
    const t=new LocalTabTransport(`dc-alpha3:${session.id}`);transportRef.current=t;
    let mode='standalone';
    const off=t.onMessage(msg=>{
      if(msg?.type==='peer-ad'&&msg.data?.peerId!==peerId){
        const local=createPeerAdvertisement({peerId,worldId:session.id,position:playerRef.current,capabilities:['reactive-field','world-fusion']});
        if(shouldFuse(local,msg.data,PEER_RADIUS)){
          peerRef.current=msg.data;mode='fused-neighborhood';
          setTelemetry(old=>({...old,peerCount:1,networkMode:mode}));
        }
      }
      if(msg?.type==='world-snapshot'&&msg.data?.authority!==peerId) snapshotRef.current=mergeWorldSnapshots(snapshotRef.current,msg.data);
    });
    if(t.start())mode='local-tab-ready';
    setTelemetry(old=>({...old,networkMode:mode}));
    const timer=setInterval(()=>{
      t.send({type:'peer-ad',data:createPeerAdvertisement({peerId,worldId:session.id,position:playerRef.current,capabilities:['reactive-field','world-fusion']})});
    },650);
    return()=>{clearInterval(timer);off();t.stop();};
  },[peerId,session.id]);

  useEffect(()=>{
    const down=e=>{const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','q','e'].includes(k)){e.preventDefault();keys.current.add(k);}if(k==='f'){e.preventDefault();interact();}};
    const up=e=>keys.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);
    return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);};
  },[]);

  useEffect(()=>{
    let raf=0,last=performance.now(),broadcastClock=0,uiClock=0;
    const loop=now=>{
      const dt=Math.min(.04,(now-last)/1000);last=now;
      const p=playerRef.current,k=keys.current,field=fieldRef.current;
      let dx=0,dy=0,dz=0;
      if(k.has('w')||k.has('arrowup'))dy--;if(k.has('s')||k.has('arrowdown'))dy++;
      if(k.has('a')||k.has('arrowleft'))dx--;if(k.has('d')||k.has('arrowright'))dx++;
      if(k.has('e'))dz++;if(k.has('q'))dz--;
      const len=Math.hypot(dx,dy)||1,contact=contactResponse(field,p.x,p.y,Math.hypot(p.vx,p.vy),p.z),accel=190*contact.friction;
      p.vx+=dx/len*accel*dt;p.vy+=dy/len*accel*dt;
      const drag=Math.pow(contact.grounded?0.16+contact.friction*.72:0.92,dt*8);p.vx*=drag;p.vy*=drag;
      const speed=Math.hypot(p.vx,p.vy),max=contact.grounded?125*contact.friction:175;
      if(speed>max){p.vx=p.vx/speed*max;p.vy=p.vy/speed*max;}
      p.x=Math.max(18,Math.min(W-18,p.x+p.vx*dt));p.y=Math.max(72,Math.min(H-20,p.y+p.vy*dt));p.z=Math.max(0,Math.min(240,p.z+dz*95*dt));
      if(dx||dy)p.heading=(Math.atan2(dx,-dy)*180/Math.PI+360)%360;
      if(contact.footprint>0&&speed>8)fieldRef.current=depositReaction(fieldRef.current,{x:p.x,y:p.y,ink:contact.footprint,impulse:.04+speed/900,radius:1});

      npcsRef.current=npcsRef.current.map((n,i)=>{
        const localContact=contactResponse(fieldRef.current,n.x,n.y,Math.hypot(n.vx,n.vy),0);
        const d=Math.hypot(p.x-n.x,p.y-n.y);let vx=n.vx,vy=n.vy;
        if(d<130&&p.z<65){vx+=(p.x-n.x)/(d||1)*.012;vy+=(p.y-n.y)/(d||1)*.012;}
        else{vx+=Math.sin(now*.001+i)*.002;vy+=Math.cos(now*.0013+i)*.002;}
        vx*=0.985+localContact.friction*.01;vy*=0.985+localContact.friction*.01;
        const m=Math.hypot(vx,vy)||1,maxNpc=.75*localContact.friction;if(m>maxNpc){vx=vx/m*maxNpc;vy=vy/m*maxNpc;}
        let x=n.x+vx*dt*60,y=n.y+vy*dt*60;if(x<20||x>W-20)vx*=-1;if(y<75||y>H-20)vy*=-1;
        x=Math.max(20,Math.min(W-20,x));y=Math.max(75,Math.min(H-20,y));
        if(d<25&&p.z<20)fieldRef.current=depositReaction(fieldRef.current,{x,y,ink:.08,impulse:.06,radius:1});
        return{...n,x,y,vx,vy,revision:n.revision+1,updatedAt:Math.floor(now),authority:'world'};
      });
      fieldRef.current=stepReactiveField(fieldRef.current,dt);

      broadcastClock+=dt;
      if(broadcastClock>.4){broadcastClock=0;
        const entities=[{id:peerId,kind:'player',...p,revision:Math.floor(now/400),updatedAt:Date.now(),authority:peerId},...npcsRef.current.slice(0,8),...artifactsRef.current.slice(0,6)];
        const snap=createWorldSnapshot({worldId:session.id,authority:peerId,revision:Math.floor(now/400),entities,events:[],reactivePatches:[]});
        snapshotRef.current=mergeWorldSnapshots(snapshotRef.current,snap);transportRef.current?.send({type:'world-snapshot',data:snap});
      }

      draw();
      uiClock+=dt;if(uiClock>.12){uiClock=0;const c=contactResponse(fieldRef.current,p.x,p.y,Math.hypot(p.vx,p.vy),p.z);setTelemetry(old=>({...old,player:{...p},material:sampleField(fieldRef.current,p.x,p.y).material,friction:c.friction,peerCount:peerRef.current?1:0}));}
      raf=requestAnimationFrame(loop);
    };
    raf=requestAnimationFrame(loop);return()=>cancelAnimationFrame(raf);
  },[peerId,session.id]);

  function draw(){
    const c=canvasRef.current;if(!c)return;const ctx=c.getContext('2d'),field=fieldRef.current,p=playerRef.current;
    ctx.fillStyle='#0e0d0b';ctx.fillRect(0,0,W,H);const cs=field.cellSize;
    for(const cell of field.cells){
      const base=cell.material==='water'?'31,52,61':cell.material==='mud'?'56,44,32':cell.material==='moss'?'45,58,42':cell.material==='ash'?'65,61,57':'55,52,47';
      ctx.fillStyle=`rgba(${base},${.33+cell.height*.12})`;ctx.fillRect(cell.gx*cs,cell.gy*cs,cs+1,cs+1);
      if(cell.ink>.025){ctx.fillStyle=`rgba(22,18,28,${Math.min(.78,cell.ink*.8)})`;ctx.beginPath();ctx.arc(cell.gx*cs+cs/2,cell.gy*cs+cs/2,3+cell.ink*15+cell.deformation*5,0,Math.PI*2);ctx.fill();}
    }
    ctx.fillStyle='#332c24';ctx.fillRect(0,42,W,34);for(let x=12;x<W;x+=34)ctx.fillRect(x,20,18,42);
    ctx.strokeStyle='rgba(220,199,160,.13)';for(let y=105;y<H;y+=55){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}

    for(const a of artifactsRef.current){if(!a.active)continue;ctx.save();ctx.translate(a.x,a.y);ctx.fillStyle=a.kind==='relic'?'#8f8069':a.kind==='shrine'?'#6e6572':'#5d5141';
      if(a.kind==='barricade'){ctx.fillRect(-10,-5,20,10);}else{ctx.beginPath();ctx.rect(-5,-7,10,14);ctx.fill();}ctx.restore();}
    for(const n of npcsRef.current){ctx.fillStyle=n.rank==='officer'?'#a75b49':n.rank==='elite'?'#99754f':'#71695b';ctx.beginPath();ctx.arc(n.x,n.y,n.rank==='officer'?7:n.rank==='elite'?5:3.6,0,Math.PI*2);ctx.fill();}
    const peer=peerRef.current;if(peer){drawCrow(ctx,{x:peer.position.x,y:peer.position.y,z:peer.position.z},true);ctx.strokeStyle='rgba(154,168,182,.25)';ctx.beginPath();ctx.arc(peer.position.x,peer.position.y,PEER_RADIUS,0,Math.PI*2);ctx.stroke();}
    ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(p.x,p.y,14*Math.max(.35,1-p.z/320),6*Math.max(.35,1-p.z/320),0,0,Math.PI*2);ctx.fill();drawCrow(ctx,p,false);
    const a=nearestArtifact(artifactsRef.current,p);if(a){ctx.strokeStyle='rgba(230,216,184,.65)';ctx.beginPath();ctx.arc(a.x,a.y,16,0,Math.PI*2);ctx.stroke();}
  }

  function pulse(){const p=playerRef.current;fieldRef.current=depositReaction(fieldRef.current,{x:p.x,y:p.y,ink:.9,impulse:.7,heat:.2,radius:3});setMessage('Inkfield pulse: terrain reaction propagated through the local contact field.');}
  function interact(){const p=playerRef.current,a=nearestArtifact(artifactsRef.current,p);if(!a){setMessage('Interact: no artifact within reach.');return;}a.revision++;
    if(a.kind==='urn'){a.integrity--;fieldRef.current=depositReaction(fieldRef.current,{x:a.x,y:a.y,ink:.55,impulse:.8,radius:2});if(a.integrity<=0)a.active=false;setMessage(a.active?'The urn cracks and stains the ground.':'The urn shatters; fragments and ink settle into the reactive field.');}
    else if(a.kind==='relic'||a.kind==='shrine'){fieldRef.current=depositReaction(fieldRef.current,{x:a.x,y:a.y,ink:.75,impulse:.35,heat:.5,radius:3});setMessage(`${a.kind} awakened: its environmental reaction is now shared world state.`);}
    else setMessage(`${a.kind} inspected. Its revision is now ${a.revision}.`);
  }
  function fakeNeighbor(){const p=playerRef.current;const neighbor={protocol:WORLD_FUSION_PROTOCOL,peerId:'neighbor-demo',worldId:session.id,shardId:'public-1',position:{x:Math.min(W-30,p.x+95),y:Math.max(90,p.y-45),z:p.z},region:'demo',capabilities:['world-fusion'],ts:Date.now()};peerRef.current=neighbor;setTelemetry(old=>({...old,peerCount:1,networkMode:'simulated-neighbor-fused'}));setMessage('Neighbor simulation fused into the same area-of-interest. Production transport uses server/LAN/WebRTC and optional consented nearby discovery.');}
  const hold=(k,on)=>()=>on?keys.current.add(k):keys.current.delete(k);
  const p=telemetry.player;

  return <section className="reactiveRealm card">
    <div className="warfrontHeader"><div><p className="eyebrow">Alpha 3 · InkMesh Reactive World + Neighborhood Fusion</p><h2>The Living Rooklands</h2></div><div className="battleCounters"><span>Material <b>{telemetry.material}</b></span><span>Friction <b>{telemetry.friction.toFixed(2)}</b></span><span>Altitude <b>{Math.round(p.z)}</b></span><span>Peers <b>{telemetry.peerCount}</b></span></div></div>
    <canvas ref={canvasRef} width={W} height={H} className="battleCanvas" />
    <div className="realmTelemetry">X {p.x.toFixed(1)} · Y {p.y.toFixed(1)} · Z {p.z.toFixed(1)} · World fusion: {telemetry.networkMode}</div>
    <div className="mobileRealmControls" aria-label="Free roam controls">
      <div className="miniDpad"><span/><button onPointerDown={hold('w',true)} onPointerUp={hold('w',false)} onPointerCancel={hold('w',false)}>▲</button><span/><button onPointerDown={hold('a',true)} onPointerUp={hold('a',false)} onPointerCancel={hold('a',false)}>◀</button><button onClick={interact}>F</button><button onPointerDown={hold('d',true)} onPointerUp={hold('d',false)} onPointerCancel={hold('d',false)}>▶</button><span/><button onPointerDown={hold('s',true)} onPointerUp={hold('s',false)} onPointerCancel={hold('s',false)}>▼</button><span/></div>
      <div className="altitudeControls"><button onPointerDown={hold('e',true)} onPointerUp={hold('e',false)} onPointerCancel={hold('e',false)}>Ascend</button><button onPointerDown={hold('q',true)} onPointerUp={hold('q',false)} onPointerCancel={hold('q',false)}>Descend</button></div>
    </div>
    <div className="battleActions"><button onClick={pulse}>Inkfield Pulse</button><button className="ghost" onClick={interact}>Interact</button><button className="ghost" onClick={fakeNeighbor}>Simulate Neighbor Device</button></div>
    <div className="battleHelp">WASD/arrows roam · E ascends · Q descends · F interacts. Ground materials modify friction for the player and NPCs. Contact, artifacts, and impacts modify the same reactive field. Browser Alpha 3 can test same-origin tab synchronization; real cross-device discovery is an opt-in transport adapter.</div>
    <div className="battleMessage" aria-live="polite">{message}</div>
    <div className="capabilityStrip"><span>WebSocket {caps.webSocket?'✓':'—'}</span><span>WebRTC {caps.webRtc?'✓':'—'}</span><span>WebTransport {caps.webTransport?'✓':'—'}</span><span>Local-tab channel {caps.broadcastChannel?'✓':'—'}</span></div>
  </section>;
}
