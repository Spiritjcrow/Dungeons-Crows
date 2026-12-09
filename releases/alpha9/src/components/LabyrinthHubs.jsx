import React, { useMemo, useState } from "react";
import { ARTIFACTS, CLASS_RELICS, HUBS } from "../data/legacySystems.js";
import { accessibleHubs, activateArtifact, collectRelicFragment, completeHubObjective, createLegacyState, fireClassRelic, gainEssence, relicAssemblyStatus, travelHub } from "../engine/legacyMechanics.js";

function ensureLegacy(session){ return session.legacyDungeonSystems || createLegacyState(session.player_archetype); }

export default function LabyrinthHubs({session,commit}){
  const legacy=ensureLegacy(session);
  const [message,setMessage]=useState("The Bastion remembers every seal, fragment, and route.");
  const relic=CLASS_RELICS[session.player_archetype];
  const assembly=relicAssemblyStatus(legacy,session.player_archetype);
  const available=useMemo(()=>accessibleHubs(legacy),[legacy.seals?.length]);

  function commitLegacy(nextLegacy,text){
    const next=structuredClone(session);
    next.legacyDungeonSystems=nextLegacy;
    next.story_log=next.story_log||[];
    next.story_log.push({role:"system",content:text,ts:new Date().toISOString()});
    commit(next); setMessage(text);
  }
  function travel(id){ const r=travelHub(legacy,id); if(!r.ok)return setMessage(r.reason); commitLegacy(r.state,r.message); }
  function claimSeal(){ const r=completeHubObjective(legacy,legacy.currentHub); if(!r.ok)return setMessage(r.reason); commitLegacy(r.state,`Recovered hub seal: ${r.seal}.`); }
  function useArtifact(id){ const r=activateArtifact(legacy,session.player_archetype,id); if(!r.ok)return setMessage(r.reason); commitLegacy(r.state,`${r.artifact}: ${r.effect}.`); }
  function findFragment(){ const missing=assembly.missing[0]; if(!missing)return setMessage("Your class relic is already complete."); const r=collectRelicFragment(legacy,session.player_archetype,missing); if(!r.ok)return setMessage(r.reason); commitLegacy(r.state,`Recovered relic fragment: ${missing}.`); }
  function fireRelic(){ const r=fireClassRelic(legacy,session.player_archetype); if(!r.ok)return setMessage(r.reason); commitLegacy(r.state,`${r.relic} unleashed — ${r.role}.`); }
  function gatherEssence(){ commitLegacy(gainEssence(legacy,12,12),"Recovered 12 Storm essence and 12 Gloam essence."); }

  return <section className="card labyrinthSystems">
    <div className="labyrinthHeader">
      <div><p className="eyebrow">Classic dungeon DNA · original D&C implementation</p><h2>Raven Hub Labyrinth</h2><p className="muted">Interconnected regions, persistent puzzle state, asymmetric class artifacts, dual essence, and a multipart signature relic.</p></div>
      <div className="essenceReadout"><span>Storm <b>{legacy.storm}</b></span><span>Gloam <b>{legacy.gloam}</b></span><button className="ghost" onClick={gatherEssence}>Gather essence</button></div>
    </div>
    <div className="hubLayout">
      <div className="hubMap">
        {HUBS.map(h=>{
          const unlocked=available.some(a=>a.id===h.id), current=legacy.currentHub===h.id, cleared=h.rewardSeal&&legacy.seals.includes(h.rewardSeal);
          return <button key={h.id} className={`hubNode ${current?"current":""} ${cleared?"cleared":""}`} disabled={!unlocked} onClick={()=>travel(h.id)} title={!unlocked?`Requires ${h.requiredSeals} seals`:h.name}><b>{h.name}</b><small>{cleared?"seal claimed":h.kind}</small></button>;
        })}
      </div>
      <div className="labyrinthPanel">
        <h3>Current location</h3><p>{HUBS.find(h=>h.id===legacy.currentHub)?.name}</p>
        <div className="quick"><button onClick={claimSeal}>Resolve local objective</button><button className="ghost" onClick={findFragment}>Search relic fragment</button></div>
        <h3>Signature relic</h3><p><b>{relic.name}</b> — {relic.role}</p>
        <div className="relicTrack">{relic.fragments.map(f=><span key={f} className={legacy.relicFragments.includes(f)?"found":""}>{legacy.relicFragments.includes(f)?"◆":"◇"} {f}</span>)}</div>
        <button className="skillButton" disabled={!assembly.ready} onClick={fireRelic}>Unleash relic</button>
      </div>
    </div>
    <h3>Class-reactive artifacts</h3>
    <div className="artifactGrid">{Object.entries(ARTIFACTS).map(([id,a])=><button key={id} className="artifactCard" onClick={()=>useArtifact(id)}><b>{a.name}</b><span>{a.effects[session.player_archetype]}</span><small>charges: {legacy.artifactCharges?.[id]||0}</small></button>)}</div>
    <p className="battleMessage" aria-live="polite">{message}</p>
  </section>;
}
