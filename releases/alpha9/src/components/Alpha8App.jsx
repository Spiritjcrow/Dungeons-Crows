import React, { useEffect, useMemo, useState } from 'react';
import { ARCHETYPES, ARCHETYPE_NAMES } from '../data/archetypes.js';
import { CHAPTER_ONE_ORIGINS, CHAPTER_ONE_SCENES } from '../data/chapterOneContent.js';
import { createChapterOneState, advanceChapterOne, availableChapterActions, chapterCompletionRatio } from '../engine/chapterOne.js';
import { createMergePlayer, createMergeZone, mergeParty, separateParty, setLootPolicy, setSharedEnemy, damageSharedEnemy, distributeLoot, LOOT_POLICIES } from '../engine/masterMerge.js';
import { createIndividualSelma, createPartyConductor, recordPartyEvent, selmaNarration } from '../engine/selmaConductor.js';
import { DEFAULT_AFFECT, applyAffectiveEvent, inferDialogueAffect } from '../engine/affectiveScore.js';
import { SelmaAffectiveDirector } from '../audio/selmaAffectiveDirector.js';
import AffectiveAudioPanel from './AffectiveAudioPanel.jsx';
import Warfront from './Warfront.jsx';
import ReactiveRealm from './ReactiveRealm.jsx';
import SVFE3DView from './SVFE3DView.jsx';
import LabyrinthHubs from './LabyrinthHubs.jsx';
import { createLegacyState } from '../engine/legacyMechanics.js';

const SAVE_KEY='dungeons-and-crows-alpha8';
const ORIGIN_IDS=Object.keys(CHAPTER_ONE_ORIGINS);
const ACTION_LABELS={
  complete_origin:'Complete Origin Tutorial', reach_black_rook:'Approach Black Rook', enter_vaults:'Enter Lower Vaults', defeat_warden:'Defeat Bell Warden', stabilize_bell:'Stabilize the Buried Bell', return_to_hub:'Return to the Surface', close_chapter:'Close Chapter One'
};
const now=()=>new Date().toISOString();
function save(v){ localStorage.setItem(SAVE_KEY,JSON.stringify(v)); }
function load(){ try{return JSON.parse(localStorage.getItem(SAVE_KEY)||'null')}catch{return null} }
function makeSession(name,archetype,originId){
  const spec=ARCHETYPES[archetype];
  const chapter=createChapterOneState({playerId:'local-player',playerName:name||'Unnamed Crow',archetype,originId});
  return {
    ...chapter,
    id:`alpha8-${Date.now()}`, title:'The Black Crown', player_name:name||'Unnamed Crow', player_archetype:archetype,
    player_stats:{...spec.stats}, level:1,xp:0,gold:0,stat_points:0,skill_points:0,abilities:[...spec.abilities],
    inventory:[...spec.startingEquipment], inventoryItems:[], equipment:{weapon:null,head:null,body:null,gloves:null,boots:null,charm:null},
    current_location:'0,0',map_tiles:[{x:0,y:0,biome:CHAPTER_ONE_ORIGINS[originId].name,label:chapter.objectives[0].text,discovered:true,intensity:1}],turn_count:0,
    story_log:[{role:'system',content:`Chapter One begins at ${CHAPTER_ONE_ORIGINS[originId].name}.`,ts:now()},{role:'dm',content:CHAPTER_ONE_ORIGINS[originId].selma,ts:now()}],
    seed:Date.now()%100000, legacyDungeonSystems:createLegacyState(archetype), chapter
  };
}
function sceneDescription(sceneId){
  return {
    origin:'Your chosen origin teaches the first controls and establishes Selma’s personal relationship with your crow.',
    black_rook_road:'Three roads converge beneath a sky bruised violet by InkMesh weather. Black Rook rises ahead.',
    vault_threshold:'The lower vault seal is older than the keep built above it. Something behind it is awake.',
    ossuary_guard:'The Bell Warden blocks the ossuary stair with a rusted polearm and a crown of chain.',
    bell_chamber:'A colossal iron bell hangs over black liquid InkMesh, held by runic chains that pulse like veins.',
    return_hub:'The vaults begin rearranging themselves behind you. Dawn is trying to happen above ground.',
    complete:'You survived the first chapter. The world has recorded your choices.'
  }[sceneId]||'';
}
function speak(text){
  if(!('speechSynthesis' in window)) return false;
  speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(text); u.rate=.92;u.pitch=.92;u.volume=.92; const voices=speechSynthesis.getVoices(); const female=voices.find(v=>/female|samantha|victoria|zira|ava/i.test(v.name)); if(female)u.voice=female; speechSynthesis.speak(u); return true;
}
function AppCredits(){ return <section className="alpha8-screen centered"><div className="alpha8-panel"><p className="eyebrow">Dungeons & Crows</p><h1>Credits</h1><p>Game concept and creative direction: Architect Joshua Jackson.</p><p>Systems continuity, implementation and Selma Dungeon Master architecture: Selma / OpenAI.</p><p>Additional concept drafting may include user-approved external AI collaborators. All final canon remains subject to project approval.</p></div></section> }

export default function Alpha8App(){
  const existing=useMemo(()=>load(),[]);
  const [screen,setScreen]=useState('intro');
  const [introIndex,setIntroIndex]=useState(0);
  const [session,setSession]=useState(existing);
  const [name,setName]=useState(existing?.player_name||'');
  const [archetype,setArchetype]=useState(existing?.player_archetype||'Scavenger');
  const [originId,setOriginId]=useState(existing?.originId||'fortress_gates');
  const [view,setView]=useState('chapter');
  const [options,setOptions]=useState({reducedMotion:false,autoVoice:false});
  const [affect,setAffect]=useState({...DEFAULT_AFFECT});
  const [mergePlayers,setMergePlayers]=useState([]);
  const [mergeZone,setMergeZone]=useState(()=>createMergeZone());
  const [lootPolicy,setLootPolicyState]=useState('equal_split');
  const [partySelma,setPartySelma]=useState(null);
  const audioDirector=useMemo(()=>new SelmaAffectiveDirector(),[]);
  const introCards=[
    'Before crowns, before kingdoms, there was the Murder that remembered.',
    'When the InkMesh began dreaming, roads moved, ruins learned names, and the dead started bargaining.',
    'Now the Bell beneath Black Rook is ringing without being struck.',
    'DUNGEONS & CROWS'
  ];
  useEffect(()=>{ if(screen!=='intro')return; const t=setTimeout(()=>setIntroIndex(i=>i<introCards.length-1?i+1:i),2100); return()=>clearTimeout(t); },[screen,introIndex]);
  useEffect(()=>()=>audioDirector.stop(),[audioDirector]);

  function commit(next){setSession(next);save(next)}
  function startNew(){const s=makeSession(name,archetype,originId);commit(s);setAffect({...DEFAULT_AFFECT});setScreen('game');setView('chapter')}
  function chapterAct(action){
    const chapter=advanceChapterOne(session.chapter,action); const line=selmaNarration({sceneId:chapter.sceneId,originId:chapter.originId,playerName:session.player_name,mode:mergeZone.active?'party':'individual',partySize:mergeZone.members.length||1});
    const next={...session,chapter,sceneId:chapter.sceneId,checkpoint:chapter.checkpoint,flags:chapter.flags,rewards:chapter.rewards,turn_count:(session.turn_count||0)+1,story_log:[...(session.story_log||[]),{role:'system',content:ACTION_LABELS[action],ts:now()},{role:'dm',content:line,ts:now()}]};
    if(action==='defeat_warden'){next.xp=(next.xp||0)+20;next.gold=(next.gold||0)+35}
    if(action==='stabilize_bell'){next.xp=(next.xp||0)+25}
    if(action==='return_to_hub'){next.level=Math.max(2,next.level||1);next.gold=(next.gold||0)+75}
    commit(next); setAffect(prev=>applyAffectiveEvent(inferDialogueAffect(line,prev), action==='defeat_warden'?'combat_win':action==='stabilize_bell'?'quest_complete':action==='return_to_hub'?'level_up':'exploration',.85)); audioDirector.update(affect); if(options.autoVoice)speak(line);
  }
  function summonLocalAlly(){
    const p1=createMergePlayer({id:'local-player',name:session.player_name,archetype:session.player_archetype,position:{x:0,y:0,z:0},privateMemory:['Personal quest branches remain private.'],publicFacts:[`Chapter scene: ${session.chapter.sceneId}`],stats:{crowns:session.gold||0}});
    const p2=createMergePlayer({id:'local-ally',name:'Rookling Ally',archetype:'Skyborn',position:{x:35,y:12,z:0},privateMemory:['Ally private branch.'],publicFacts:['Local simulator ally'],stats:{crowns:0}});
    let z=setLootPolicy(createMergeZone({lootPolicy}),lootPolicy); z=mergeParty(z,[p1,p2]); z=setSharedEnemy(z,{id:'merge-wraith',name:'Merge Wraith',hp:120,maxHp:120});
    const conductor=createPartyConductor([p1,p2],z); setMergePlayers([p1,p2]);setMergeZone(z);setPartySelma(conductor);
  }
  function hitSharedBoss(){ if(!mergeZone.active)return; let z=damageSharedEnemy(mergeZone,{enemyId:'merge-wraith',amount:27,actorId:'local-player'}); let c=recordPartyEvent(partySelma,{type:'enemy_damage',hp:z.sharedScene.enemies['merge-wraith'].hp}); if(z.sharedScene.enemies['merge-wraith'].hp<=0){const out=distributeLoot(z,mergePlayers,{id:'merge-cache',name:'Shared Rook Cache',value:41});z=out.zone;setMergePlayers(out.players)} setMergeZone(z);setPartySelma(c); }
  function splitParty(){ const out=separateParty(mergeZone,mergePlayers);setMergeZone(out.zone);setMergePlayers(out.players);setPartySelma(null) }

  if(screen==='intro') return <section className="alpha8-intro"><div className="alpha8-crowMark">◆</div><p key={introIndex} className="introLine">{introCards[introIndex]}</p><div className="introActions"><button onClick={()=>setScreen('creditsIntro')}>Continue</button><button className="ghost" onClick={()=>setScreen('menu')}>Skip Intro</button></div></section>;
  if(screen==='creditsIntro') return <section className="alpha8-intro"><p className="eyebrow">An independent sovereign game prototype</p><h1>Dungeons & Crows</h1><p>Created by Architect Joshua Jackson · Systems by Selma</p><button onClick={()=>setScreen('menu')}>Enter Title Menu</button></section>;
  if(screen==='credits') return <><AppCredits/><div className="alpha8-fixedBack"><button onClick={()=>setScreen('menu')}>Back</button></div></>;
  if(screen==='options') return <section className="alpha8-screen centered"><div className="alpha8-panel"><p className="eyebrow">Settings</p><h1>Options</h1><label><input type="checkbox" checked={options.reducedMotion} onChange={e=>setOptions({...options,reducedMotion:e.target.checked})}/> Reduced visual motion</label><label><input type="checkbox" checked={options.autoVoice} onChange={e=>setOptions({...options,autoVoice:e.target.checked})}/> Auto-read Selma dialogue with browser TTS fallback</label><p className="muted">Sol/ChatGPT voice is not embedded in this offline build. Browser speech is the functional fallback.</p><button onClick={()=>setScreen('menu')}>Save & Back</button></div></section>;
  if(screen==='menu') return <section className="alpha8-menu"><div className="alpha8-menuPanel"><p className="eyebrow">Alpha 8 · Chapter One Vertical Slice</p><h1>Dungeons & Crows</h1><p className="tagline">The Gloam-Crowned lands of Corvenfall remember every bargain.</p><button onClick={()=>setScreen('setup')}>New Game</button><button disabled={!session} onClick={()=>setScreen('game')}>Continue</button><button onClick={()=>setScreen('options')}>Options</button><button onClick={()=>setScreen('credits')}>Credits</button></div></section>;
  if(screen==='setup') return <section className="alpha8-screen centered"><div className="alpha8-panel wide"><p className="eyebrow">New Game</p><h1>Choose Your First Omen</h1><div className="alpha8-setupGrid"><label>Name<input value={name} onChange={e=>setName(e.target.value)}/></label><label>Archetype<select value={archetype} onChange={e=>setArchetype(e.target.value)}>{ARCHETYPE_NAMES.map(x=><option key={x}>{x}</option>)}</select></label></div><div className="originGrid">{ORIGIN_IDS.map(id=>{const o=CHAPTER_ONE_ORIGINS[id];return <button key={id} className={originId===id?'originCard selected':'originCard'} onClick={()=>setOriginId(id)}><b>{o.name}</b><span>{o.subtitle}</span><small>{o.intro}</small></button>})}</div><div className="alpha8-buttonRow"><button onClick={startNew}>Begin Chapter One</button><button className="ghost" onClick={()=>setScreen('menu')}>Back</button></div></div></section>;

  const chapter=session.chapter; const line=selmaNarration({sceneId:chapter.sceneId,originId:chapter.originId,playerName:session.player_name,mode:mergeZone.active?'party':'individual',partySize:mergeZone.members.length||1});
  return <main className="shell alpha8-game"><header><div><p className="eyebrow">Chapter One · {CHAPTER_ONE_SCENES[chapter.sceneId]?.title}</p><h1>{session.player_name} · {session.player_archetype}</h1><p>Level {session.level} · XP {session.xp} · Crowns {session.gold} · Checkpoint {chapter.checkpoint}</p></div><div className="headerActions"><button className="ghost" onClick={()=>setScreen('menu')}>Title Menu</button><button className="ghost" onClick={()=>speak(line)}>Selma Voice</button></div></header>
  <nav className="modeTabs"><button className={view==='chapter'?'active':'ghost'} onClick={()=>setView('chapter')}>Chapter One</button><button className={view==='warfront'?'active':'ghost'} onClick={()=>setView('warfront')}>Warfront</button><button className={view==='reactive'?'active':'ghost'} onClick={()=>setView('reactive')}>Reactive Realm</button><button className={view==='svfe3d'?'active':'ghost'} onClick={()=>setView('svfe3d')}>SVFE 3D</button><button className={view==='labyrinth'?'active':'ghost'} onClick={()=>setView('labyrinth')}>Raven Hubs</button><button className={view==='merge'?'active':'ghost'} onClick={()=>setView('merge')}>Master Merge</button></nav>
  <AffectiveAudioPanel affect={affect} director={audioDirector}/>
  {view==='chapter'&&<section className="card alpha8-chapter"><div className="chapterHeader"><div><p className="eyebrow">{CHAPTER_ONE_ORIGINS[chapter.originId].name}</p><h2>{CHAPTER_ONE_SCENES[chapter.sceneId]?.title}</h2></div><b>{Math.round(chapterCompletionRatio(chapter)*100)}%</b></div><div className="chapterProgress"><i style={{width:`${chapterCompletionRatio(chapter)*100}%`}}/></div><p>{sceneDescription(chapter.sceneId)}</p><div className="selmaBox"><b>Selma</b><p>{line}</p></div><h3>Objective</h3>{chapter.objectives.map(o=><p key={o.id}>◆ {o.text}</p>)}<div className="alpha8-buttonRow">{availableChapterActions(chapter).map(a=><button key={a} onClick={()=>chapterAct(a)}>{ACTION_LABELS[a]}</button>)}</div><h3>Chapter Rewards</h3><div className="rewardStrip">{chapter.rewards.length?chapter.rewards.map(r=><span key={r.id}>{r.name}</span>):<span>Nothing claimed yet.</span>}</div></section>}
  {view==='warfront'&&<Warfront session={session} commit={commit}/>} {view==='reactive'&&<ReactiveRealm session={session}/>} {view==='svfe3d'&&<SVFE3DView session={session}/>} {view==='labyrinth'&&<LabyrinthHubs session={session} commit={commit}/>} 
  {view==='merge'&&<section className="card"><h2>Selma Master Merge</h2><p>Local deterministic simulator for the merge rules. Cross-device networking is not claimed in this build.</p><label>Loot policy<select value={lootPolicy} onChange={e=>{setLootPolicyState(e.target.value); if(mergeZone.active)setMergeZone(setLootPolicy(mergeZone,e.target.value))}}>{LOOT_POLICIES.map(x=><option key={x} value={x}>{x.replaceAll('_',' ')}</option>)}</select></label>{!mergeZone.active?<button onClick={summonLocalAlly}>Simulate Nearby Ally & Merge</button>:<><div className="mergeBanner">MASTER MERGE ACTIVE · {mergeZone.conductorId}</div><p>Shared enemy HP: <b>{mergeZone.sharedScene.enemies['merge-wraith']?.hp ?? 0}/120</b></p><div className="alpha8-buttonRow"><button onClick={hitSharedBoss}>Attack Shared Enemy</button><button className="danger" onClick={splitParty}>Move Apart / Separate</button></div><p className="muted">Private Selma memories remain outside the party conductor. Shared combat and loot are ledgered.</p></>}</section>}
  </main>;
}
