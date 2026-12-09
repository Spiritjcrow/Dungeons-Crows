export function distance3(a,b){return Math.hypot((a?.x||0)-(b?.x||0),(a?.y||0)-(b?.y||0),(a?.z||0)-(b?.z||0));}
export function regionKey(p,size=192){return `${Math.floor((p?.x||0)/size)}:${Math.floor((p?.y||0)/size)}:${Math.floor((p?.z||0)/size)}`;}
export function entitiesInInterest(entities, center, radius=260){
  return entities.filter(e => !e.tombstone && distance3(e,center) <= radius);
}
