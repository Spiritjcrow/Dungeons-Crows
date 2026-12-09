import { ARTIFACTS, CLASS_RELICS, CLASS_RESOURCE_PROFILES, HUBS } from "../data/legacySystems.js";

export function createLegacyState(archetype) {
  return {
    currentHub:"black-rook-bastion",
    visited:["black-rook-bastion"],
    seals:[],
    storm:35,gloam:35,maxStorm:100,maxGloam:100,
    relicFragments:[],
    artifacts:["storm-disc","rook-ward","wayglass","murmuration-hex"],
    artifactCharges:{"storm-disc":3,"rook-ward":2,"wayglass":2,"murmuration-hex":2},
    activeEffects:[],
    classProfile:CLASS_RESOURCE_PROFILES[archetype] || CLASS_RESOURCE_PROFILES.Scavenger
  };
}
export function hubById(id){ return HUBS.find(h=>h.id===id)||null; }
export function accessibleHubs(state){
  const sealCount=state?.seals?.length||0;
  return HUBS.filter(h=>(h.requiredSeals||0)<=sealCount);
}
export function travelHub(state,hubId){
  const target=hubById(hubId);
  if(!target) return {ok:false,reason:"Unknown destination.",state};
  if((target.requiredSeals||0)>(state.seals?.length||0)) return {ok:false,reason:`Requires ${target.requiredSeals} seals.`,state};
  const next=structuredClone(state);
  next.currentHub=hubId;
  if(!next.visited.includes(hubId)) next.visited.push(hubId);
  return {ok:true,state:next,message:`Travelled to ${target.name}.`};
}
export function completeHubObjective(state,hubId){
  const hub=hubById(hubId);
  if(!hub?.rewardSeal) return {ok:false,reason:"This location has no seal objective.",state};
  const next=structuredClone(state);
  if(!next.seals.includes(hub.rewardSeal)) next.seals.push(hub.rewardSeal);
  return {ok:true,state:next,seal:hub.rewardSeal};
}
export function gainEssence(state,storm=0,gloam=0){
  const next=structuredClone(state);
  next.storm=Math.min(next.maxStorm||100,Math.max(0,(next.storm||0)+storm));
  next.gloam=Math.min(next.maxGloam||100,Math.max(0,(next.gloam||0)+gloam));
  return next;
}
export function spendEssence(state,archetype,baseCost){
  const profile=CLASS_RESOURCE_PROFILES[archetype]||CLASS_RESOURCE_PROFILES.Scavenger;
  const stormCost=Math.max(0,Math.ceil((baseCost?.storm||0)*profile.stormEfficiency));
  const gloamCost=Math.max(0,Math.ceil((baseCost?.gloam||0)*profile.gloamEfficiency));
  if((state.storm||0)<stormCost||(state.gloam||0)<gloamCost) return {ok:false,state,stormCost,gloamCost,reason:"Not enough essence."};
  const next=structuredClone(state); next.storm-=stormCost; next.gloam-=gloamCost;
  return {ok:true,state:next,stormCost,gloamCost};
}
export function collectRelicFragment(state,archetype,fragmentId){
  const relic=CLASS_RELICS[archetype];
  if(!relic||!relic.fragments.includes(fragmentId)) return {ok:false,state,reason:"Fragment does not belong to this class relic."};
  const next=structuredClone(state);
  if(!next.relicFragments.includes(fragmentId)) next.relicFragments.push(fragmentId);
  return {ok:true,state:next,ready:relic.fragments.every(f=>next.relicFragments.includes(f))};
}
export function relicAssemblyStatus(state,archetype){
  const relic=CLASS_RELICS[archetype];
  if(!relic) return {found:0,total:0,ready:false,missing:[]};
  const found=relic.fragments.filter(f=>state.relicFragments?.includes(f));
  return {found:found.length,total:relic.fragments.length,ready:found.length===relic.fragments.length,missing:relic.fragments.filter(f=>!found.includes(f))};
}
export function fireClassRelic(state,archetype){
  const relic=CLASS_RELICS[archetype];
  const assembly=relicAssemblyStatus(state,archetype);
  if(!relic||!assembly.ready) return {ok:false,state,reason:"Relic is incomplete."};
  const spent=spendEssence(state,archetype,relic.cost);
  if(!spent.ok) return spent;
  return {ok:true,state:spent.state,relic:relic.name,role:relic.role,stormCost:spent.stormCost,gloamCost:spent.gloamCost};
}
export function activateArtifact(state,archetype,artifactId){
  const artifact=ARTIFACTS[artifactId];
  if(!artifact) return {ok:false,state,reason:"Unknown artifact."};
  const charges=state.artifactCharges?.[artifactId]||0;
  if(charges<=0) return {ok:false,state,reason:`${artifact.name} has no charges.`};
  const next=structuredClone(state);
  next.artifactCharges[artifactId]=charges-1;
  const effect=artifact.effects[archetype]||artifact.effects.Scavenger;
  next.activeEffects=[...(next.activeEffects||[]).slice(-4),{artifactId,name:artifact.name,effect,turns:artifactId==="wayglass"?0:3}];
  if(artifactId==="wayglass") next.currentHub="black-rook-bastion";
  return {ok:true,state:next,artifact:artifact.name,effect};
}
export function tickLegacyEffects(state){
  const next=structuredClone(state);
  next.activeEffects=(next.activeEffects||[]).map(e=>({...e,turns:Math.max(0,(e.turns||0)-1)})).filter(e=>e.turns>0);
  return next;
}
