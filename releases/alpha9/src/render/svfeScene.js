export function buildSVFEScene({seed=1,player={x:0,y:0,z:0},count=72}={}){
  const objects=[];
  for(let i=0;i<count;i++)objects.push({id:`crowd-${i}`,kind:i%11===0?'officer':'npc',x:-34+((seed*7+i*17)%68),y:0,z:-28+((seed*11+i*23)%56),scale:i%11===0?1.6:1});
  return {version:'svfe-scene/1',player:{...player},objects,terrain:{size:96,resolution:24,seed},atmosphere:{fog:.045,wind:.2}};
}
