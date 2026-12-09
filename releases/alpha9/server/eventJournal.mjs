import fs from 'node:fs';
import path from 'node:path';

export class EventJournal {
  constructor(filePath=null){this.filePath=filePath;this.events=[];if(filePath)fs.mkdirSync(path.dirname(filePath),{recursive:true});}
  append(event){const e={...event,ts:event.ts||Date.now()};this.events.push(e);if(this.filePath)fs.appendFileSync(this.filePath,JSON.stringify(e)+'\n');return e;}
  since(tick=0,limit=256){return this.events.filter(e=>(e.tick||0)>tick).slice(-limit);}
}
