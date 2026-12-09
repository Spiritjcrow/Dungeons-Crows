import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { MergeTrial } from './merge.mjs';
const trial=new MergeTrial();
const ui=new URL('./trial.html',import.meta.url);
const campaign=new URL('../portable/DungeonsAndCrows_Alpha8_Portable.html',import.meta.url);
const json=(res,code,value)=>{res.writeHead(code,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify(value));};
async function body(req){let s='';for await(const c of req){s+=c;if(s.length>8192)throw Error('Request too large');}return JSON.parse(s||'{}');}
export const server=http.createServer(async(req,res)=>{
  try{
    const path=new URL(req.url,'http://localhost').pathname;
    if(req.method==='GET'&&['/','/campaign'].includes(path)){const content=await readFile(path==='/'?ui:campaign);res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});return res.end(content);}
    if(req.method==='GET'&&path==='/health')return json(res,200,{ok:true,protocol:'dc-merge-trial/1'});
    if(req.method==='POST'&&path==='/join')return json(res,201,trial.join(await body(req)));
    if(!['/state','/action'].includes(path))return json(res,404,{error:'Not found'});
    const p=trial.auth((req.headers.authorization||'').replace(/^Bearer /,''));
    if(req.method==='GET'&&path==='/state')return json(res,200,trial.snapshot(p));
    if(req.method==='POST'&&path==='/action')return json(res,200,trial.action(p,await body(req)));
    return json(res,405,{error:'Method not allowed'});
  }catch(e){return json(res,e.message==='Unauthorized'?401:400,{error:e.message});}
});
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)server.listen(Number(process.env.PORT||8788),process.env.HOST||'127.0.0.1',()=>console.log('D&C Alpha 9 trial: http://'+(process.env.HOST||'127.0.0.1')+':'+server.address().port));
