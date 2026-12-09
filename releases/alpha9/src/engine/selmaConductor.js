const clone=v=>structuredClone(v);
export function createIndividualSelma(player){
  return { schema:'dc-selma/1', mode:'individual', playerId:player.id, relationship:{trust:0.45,rapport:0.35}, privateMemory:[...(player.privateMemory||[])], publicMemory:[...(player.publicFacts||[])], sharedHistory:[...(player.sharedHistory||[])] };
}
export function createPartyConductor(players, mergeZone){
  if(!mergeZone.active) throw new Error('merge zone inactive');
  return { schema:'dc-selma/1', mode:'party', id:mergeZone.conductorId, members:[...mergeZone.members], publicPlayerContext:players.filter(p=>mergeZone.members.includes(p.id)).map(p=>({id:p.id,name:p.name,archetype:p.archetype,publicFacts:[...(p.publicFacts||[])]})), sharedMemory:[], sceneState:clone(mergeZone.sharedScene) };
}
export function recordPartyEvent(conductorInput,event){ const c=clone(conductorInput); c.sharedMemory.push(clone(event)); c.sharedMemory=c.sharedMemory.slice(-128); return c; }
export function individualizeAfterMerge(selmaInput, summary){ const s=clone(selmaInput); s.mode='individual'; s.sharedHistory=[...(s.sharedHistory||[]),clone(summary)]; return s; }
export function selmaNarration({sceneId,originId,mode='individual',playerName='Crow',partySize=1}={}){
  const shared=mode==='party' ? `There are ${partySize} of you in my keeping now. Try to make that an advantage.` : `${playerName}, this part belongs to you.`;
  const lines={
    origin:`${shared} The first omen is rarely kind enough to introduce itself.`,
    black_rook_road:`${shared} Black Rook is ahead. The road is pretending to be empty.`,
    vault_threshold:`${shared} The seal recognizes the crest-shaped absence where a key should be.`,
    ossuary_guard:`${shared} The Warden has heard us. I recommend disappointing it.`,
    bell_chamber:`${shared} Do not strike the bell. It has been waiting centuries for someone foolish enough.`,
    return_hub:`${shared} Back to the surface. Keep what you learned and lie about how frightened you were.`,
    complete:`${shared} Chapter One closes. Corvenfall has noticed you.`
  };
  return lines[sceneId] || `${shared} The dungeon is thinking.`;
}
