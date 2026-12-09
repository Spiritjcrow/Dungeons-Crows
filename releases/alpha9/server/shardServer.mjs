import http from 'node:http';
import { URL } from 'node:url';
import { AuthoritativeWorld } from './worldState.mjs';
import { EventJournal } from './eventJournal.mjs';

const PORT=Number(process.env.PORT||8787);
const journal=new EventJournal(process.env.DC_JOURNAL||'./data/shard-events.jsonl');
const world=new AuthoritativeWorld({journal});
const tick=setInterval(()=>world.step(),50);tick.unref?.();
function send(res,status,data){res.writeHead(status,{'content-type':'application/json','access-control-allow-origin':'*','access-control-allow-headers':'content-type'});res.end(JSON.stringify(data));}
async function body(req){let s='';for await(const c of req){s+=c;if(s.length>1_000_000)throw new Error('body too large');}return s?JSON.parse(s):{};}
const server=http.createServer(async(req,res)=>{
  try{
    if(req.method==='OPTIONS')return send(res,204,{});
    const u=new URL(req.url,`http://${req.headers.host||'localhost'}`);
    if(req.method==='GET'&&u.pathname==='/health')return send(res,200,{ok:true,protocol:'dc-shard/1',tick:world.tick,players:world.players.size});
    if(req.method==='POST'&&u.pathname==='/join'){const b=await body(req);return send(res,200,{player:world.join(b),snapshot:world.snapshot(b.playerId)});}
    if(req.method==='POST'&&u.pathname==='/input'){const b=await body(req);world.input(b.playerId,b.input);return send(res,200,world.snapshot(b.playerId,Number(b.radius||280)));}
    if(req.method==='GET'&&u.pathname==='/snapshot'){const id=u.searchParams.get('playerId');return send(res,200,world.snapshot(id,Number(u.searchParams.get('radius')||280)));}
    return send(res,404,{error:'not found'});
  }catch(error){return send(res,400,{error:error?.message||String(error)});}
});
server.listen(PORT,()=>console.log(`D&C authoritative shard listening on :${PORT}`));
