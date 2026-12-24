'use strict';
// v0.40 uses descriptive print filenames in chapter packs.
// Offline generations are immutable. One metadata write commits a complete download.
const SCOPE=self.registration.scope;
const PREFIX='luisa-offline-v1-'+encodeURIComponent(new URL(SCOPE).pathname)+'-';
const boardPolicy='luisa-board-online-'+encodeURIComponent(new URL(SCOPE).pathname);
async function boardMode(){
 if(/iiyama|iiware|TE[0-9]{4}MIS/i.test(self.navigator?.userAgent))return true;
 return caches.has ? caches.has(boardPolicy) : false;
}
const META=PREFIX+'meta';
const key=name=>new URL('__offline/'+name,SCOPE).href;
let mutating=false, activeDownload=null, activeSelection=null, liveProgress=null;
const downloadListeners=new Set();
const quotaFailure=error=>error.name==='QuotaExceededError'||/disk full|no space left|out of (?:disk )?space|quota exceeded/i.test(error.message);
const failureMessage=error=>quotaFailure(error)?'Storage is full. Free some space and retry. Verified downloads have been kept.':error.message;
async function publishProgress(message){
 // A fresh worker reconstructs progress from verified staged bytes. Joining
 // clients only need this worker's current count, even when storage is full.
 liveProgress=message.type==='progress'?message:null;
 for(const listener of downloadListeners){try{listener(message);}catch{downloadListeners.delete(listener);}}
 if(liveProgress)for(const client of await self.clients.matchAll())client.postMessage({type:'automatic-progress',progress:message});
}
const canonical=url=>{const u=new URL(url,SCOPE);u.search='';u.hash='';if(u.pathname===new URL(SCOPE).pathname||/^igcse\/(?:9|10|11)-\d+\/$/.test(u.pathname.slice(new URL(SCOPE).pathname.length)))u.pathname+='index.html';else if(!u.pathname.split('/').pop().includes('.'))u.pathname+='.html';return u.href;};
async function read(name){const r=await(await caches.open(META)).match(key(name));return r?r.json():null;}
async function write(name,value){await(await caches.open(META)).put(key(name),new Response(JSON.stringify(value),{headers:{'Content-Type':'application/json'}}));}
function owned(url){const u=new URL(url);return u.origin===new URL(SCOPE).origin&&u.pathname.startsWith(new URL(SCOPE).pathname);}
function safePath(path){if(typeof path!=='string'||path.startsWith('/')||path.includes('\\')||path.split('/').includes('..')||!owned(new URL(path,SCOPE)))throw Error('Invalid download path');return new URL(path,SCOPE).href;}
const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
async function network(path){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),60000);try{const r=await fetch(safePath(path),{cache:'no-store',headers:{'X-Luisa-Offline':'network'},signal:controller.signal});if(!r.ok)throw Error('Could not download '+path+' ('+r.status+')');const bytes=await r.arrayBuffer();return new Response(bytes,{status:r.status,headers:r.headers});}finally{clearTimeout(timer);}}
async function catalog(){const r=await network('offline-catalogue.json');const d=await r.json();if(d.schemaVersion!==1||!Array.isArray(d.packs)||!Array.isArray(d.shared)||!/^[a-f0-9]{64}$/.test(d.revision))throw Error('Offline downloads are not available for this release.');return d;}
// A generation lists its physical cache per file. v1.30 has no bucket
// indexes; its original shell and chapter caches remain valid in place.
const legacyLocations=new WeakMap();
function locationFor(gen,path){
 if(path==='offline-catalogue.json')return gen.catalogue||gen.shell;
 if(gen.buckets)return gen.buckets[gen.sources[path]];
 if(!legacyLocations.has(gen)){
  const map=new Map(gen.shared.map(file=>[file,gen.shell]));
  for(const p of Object.values(gen.packs))for(const file of p.files)if(!map.has(file))map.set(file,p.cache);
  legacyLocations.set(gen,map);
 }
 return legacyLocations.get(gen).get(path);
}
async function inventory(){
 const locations=new Map(),stores=new Map();
 for(const name of await caches.keys()){
  if(name===META||!name.startsWith(PREFIX))continue;
  const cache=await caches.open(name);stores.set(name,cache);
  for(const {url} of await cache.keys()){
   if(!locations.has(url))locations.set(url,[]);
   locations.get(url).push(name);
  }
 }
 return {stores,locations};
}
async function status(active=undefined){
 if(active===undefined)active=await read('active');
 if(!active)return {active:null,packs:[],error:null};
 const {locations}=await inventory();
 const present=path=>locations.get(safePath(path))?.includes(locationFor(active,path));
 const shellOK=active.shared.every(present)&&present('offline-catalogue.json');
 const packs=Object.entries(active.packs).map(([id,p])=>({id,title:p.title,ready:shellOK&&p.files.every(present)}));
 return {active,packs,error:shellOK?null:'Some saved files are missing. Reconnect and download again.'};
}
async function valid(response,info){
 if(!response?.ok)return false;
 try{
  const bytes=await response.arrayBuffer();
  return bytes.byteLength===info.bytes&&await hash(bytes)===info.sha256;
 }catch{return false;}
}
async function download(ids,send,all=false){
 const d=await catalog(),old=await read('active');
 const selected=new Set([...Object.keys(old?.packs||{}).filter(id=>d.packs.some(p=>p.id===id)),...(all?d.packs.map(p=>p.id):ids)]);
 const packs=[...selected].map(id=>{const p=d.packs.find(p=>p.id===id);if(!p)throw Error('A previously downloaded chapter is no longer available. The previous copy has been kept.');return p;});
 const files=[...new Set([...d.shared,...packs.flatMap(p=>p.files)])];
 const checking=checked=>send({type:'progress',checking:true,checked,count:files.length,done:0,total:0,filesDone:0,filesTotal:0});
 await checking(0);
 const {stores,locations}=await inventory(),sources=new Map(),missing=[];
 const prior=await read('pending');
 const signature=await hash(new TextEncoder().encode(packs.map(p=>p.id).sort().join('\n')));
 const continuing=prior?.id!==old?.id&&prior?.revision===d.revision&&prior.signature===signature;
 const staged=new Set(continuing?[prior.shell,...Object.values(prior.packs||{})]:[]);
 let resumed=0,checked=0;
 let unchanged=old?.revision===d.revision&&old.version===d.version&&Object.keys(old.packs).length===packs.length&&packs.every(p=>old.packs[p.id])&&
  locations.get(safePath('offline-catalogue.json'))?.includes(locationFor(old,'offline-catalogue.json'));
 // Include older interrupted stages, even if the user selected more chapters
 // this time. Trust the bytes, never a saved revision or progress counter.
 for(const path of files){
  const url=safePath(path),info=d.files[path];
  if(!Number.isSafeInteger(info?.bytes)||!/^[a-f0-9]{64}$/.test(info.sha256))throw Error('Invalid file inventory');
  const active=old&&locationFor(old,path);
  const candidates=locations.get(url)||[];
  if(active&&candidates.includes(active))candidates.sort((a,b)=>Number(b===active)-Number(a===active));
  for(const name of candidates){
   if(await valid(await stores.get(name).match(url).catch(()=>null),info)){
    sources.set(path,name);
    if(staged.has(name)&&name!==active)resumed++;
    break;
   }
  }
  if(!sources.has(path))missing.push(path);
  if(!active||sources.get(path)!==active)unchanged=false;
  if(++checked%100===0)await checking(checked);
 }
 if(unchanged){
  if(prior)await(await caches.open(META)).delete(key('pending'));
  await send({type:'complete',generation:old.id,status:await status(),catalogue:d});return;
 }
 const id=continuing?prior.id:d.revision+'-'+crypto.randomUUID();
 const shell=continuing?prior.shell:PREFIX+id+'-shell';
 if(!continuing)await write('pending',{id,shell,revision:d.revision,signature});
 const cache=await caches.open(shell);
 const total=missing.reduce((n,p)=>n+d.files[p].bytes,0),filesTotal=missing.length+resumed;
 let done=0,filesDone=resumed;
 if(missing.length)await send({type:'progress',done,total,filesDone,filesTotal});
 for(const path of missing){
  if(await boardMode())throw Error('Classroom board · online only.');
  const url=safePath(path),r=await network(path),bytes=await r.arrayBuffer(),info=d.files[path];
  if(bytes.byteLength!==info.bytes||await hash(bytes)!==info.sha256)throw Error('The release changed or a file was incomplete. Retry when online. Previous downloads are unchanged.');
  const headers=new Headers(r.headers);
  headers.delete('content-encoding');headers.delete('transfer-encoding');headers.set('Content-Length',String(bytes.byteLength));
  try{await cache.put(url,new Response(bytes,{headers}));}
  catch(error){
   if(error.name!=='QuotaExceededError')throw error;
   headers.delete('Vary');
   await cache.put(url,new Response(bytes,{headers}));
  }
  if(!await valid(await cache.match(url),info))throw Error('Download verification failed.');
  sources.set(path,shell);done+=bytes.byteLength;filesDone++;
  await send({type:'progress',done,total,file:path,filesDone,filesTotal});
 }
 // Use compact numeric bucket indexes; a chapter may share a file with
 // other chapters and a new release can reference many older caches.
 const buckets=[...new Set(sources.values())],indexes=new Map(buckets.map((name,i)=>[name,i]));
 const gen={id,revision:d.revision,version:d.version,shell:sources.get(d.shared[0])||shell,shared:d.shared,catalogue:shell,
  buckets,sources:Object.fromEntries(files.map(path=>[path,indexes.get(sources.get(path))])),
  packs:Object.fromEntries(packs.map(p=>[p.id,{cache:sources.get(p.files[0])||shell,files:p.files,title:p.book+' · '+p.chapter+'. '+p.title}]))};
 await cache.put(safePath('offline-catalogue.json'),Response.json(d));
 const result=await status(gen);
 if(result.error||result.packs.some(p=>!p.ready))throw Error('Download verification failed.');
 await write('generation/'+id,gen);
 await write('active',gen);
 await(await caches.open(META)).delete(key('pending')).catch(()=>{});
 await send({type:'complete',generation:id,status:result,catalogue:d});
}
async function remove(id){
 const old=await read('active');if(!old?.packs[id])return;
 const packs={...old.packs};delete packs[id];
 const gen={...old,id:crypto.randomUUID(),packs};
 if(gen.sources){
  const retained=new Set([...gen.shared,...Object.values(packs).flatMap(p=>p.files)]);
  for(const path of Object.keys(gen.sources))if(!retained.has(path))delete gen.sources[path];
 }
 await write('generation/'+gen.id,gen);await write('active',gen);await cleanup();
}
async function cleanup(){
 // Nothing in an interrupted download is disposable until another download
 // completes. An open lesson may still need an older version of one file.
 if(await read('pending'))return;
 const active=await read('active'),keep=new Map(),pins=new Set();
 if(active)pins.add(active.id);
 const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 for(const c of clients){const pin=await read('client/'+c.id);if(pin)pins.add(pin);}
 for(const id of pins){
  const gen=id===active?.id?active:await read('generation/'+id);
  if(!gen)continue;
  for(const path of ['offline-catalogue.json',...gen.shared,...Object.values(gen.packs).flatMap(p=>p.files)]){
   const name=locationFor(gen,path);
   if(!keep.has(name))keep.set(name,new Set());
   keep.get(name).add(safePath(path));
  }
 }
 for(const name of await caches.keys()){
  if(!name.startsWith(PREFIX)||name===META)continue;
  if(!keep.has(name)){await caches.delete(name);continue;}
  const cache=await caches.open(name);
  for(const key of await cache.keys())if(!keep.get(name).has(key.url))await cache.delete(key);
 }
 const meta=await caches.open(META),live=new Set(clients.map(c=>key('client/'+c.id)));
 for(const request of await meta.keys()){
  if(request.url.startsWith(key('client/'))&&!live.has(request.url))await meta.delete(request);
  if(request.url.startsWith(key('generation/'))&&!pins.has(request.url.slice(key('generation/').length)))await meta.delete(request);
 }
}
// A replacement worker waits until existing windows close; it cannot interrupt a download.
self.addEventListener('install',()=>{});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{
 const port=e.ports[0];if(!port||!e.source?.url||!owned(e.source.url))return;
 const send=x=>port.postMessage(e.data.summary&&x.type==='complete'?{type:'complete'}:x);const mutation=['download','remove','cleanup'].includes(e.data?.type);
 const task=async()=>{
  if(await boardMode()){
   if(e.data?.type==='board-clear' && !mutating && !activeDownload){
    try{
     for(const name of await caches.keys())if(name.startsWith(PREFIX))await caches.delete(name);
     if(!(await caches.keys()).some(name=>name.startsWith(PREFIX))){send({type:'board-cleared'});return;}
    }catch{/* Report pending removal. */}
   }
   send({type:'error',message:'Classroom board · use ADA for downloads. Close other windows before removal.'});return;
  }
  if(e.data?.type==='download'&&activeDownload){
   const equivalent=activeSelection?.all===true||(e.data.all!==true&&JSON.stringify([...(e.data.ids||[])].sort())===activeSelection?.ids);
   if(!equivalent){send({type:'error',message:'A different download is in progress. Your full selection will retry after it finishes.'});return;}
   downloadListeners.add(send);if(liveProgress)send(liveProgress);
   try{await activeDownload;}catch(error){send({type:'error',message:failureMessage(error),quota:quotaFailure(error)});}finally{downloadListeners.delete(send);}return;
  }
  if(mutation&&mutating){send({type:'error',message:'Another download or removal is in progress. Wait for it to finish, then retry.'});return;}
  if(mutation)mutating=true;
  try{switch(e.data?.type){
   case 'status':send({type:'status',...(e.data.summary?{active:!!await read('active')}:await status()),progress:activeDownload?liveProgress:null});break;
   case 'catalogue':send({type:'catalogue',catalogue:await catalog()});break;
   case 'download':if(e.data.all!==true&&(!Array.isArray(e.data.ids)||!e.data.ids.length))throw Error('Choose a chapter.');downloadListeners.add(send);activeSelection={all:e.data.all===true,ids:JSON.stringify([...(e.data.ids||[])].sort())};activeDownload=download(e.data.ids||[],publishProgress,e.data.all===true);try{await activeDownload;}finally{activeDownload=null;activeSelection=null;downloadListeners.delete(send);}break;
   case 'remove':await remove(e.data.id);send({type:'status',...await status()});break;
   case 'cleanup':await cleanup();send(e.data.summary?{type:'status'}:{type:'status',...await status()});break;
   default:throw Error('Unknown offline request');
  }}catch(error){const failure={type:'error',message:failureMessage(error),quota:quotaFailure(error)};send(failure);if(e.data?.type==='download')await publishProgress(failure);}finally{if(mutation)mutating=false;}
 };
 e.waitUntil(task());
});
async function rangeResponse(request,response){
 const range=request.headers.get('Range');if(!range)return response;
 const bytes=await response.arrayBuffer(),m=/^bytes=(\d*)-(\d*)$/.exec(range);
 if(!m||(!m[1]&&!m[2]))return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+bytes.byteLength}});
 let start=m[1]?Number(m[1]):Math.max(0,bytes.byteLength-Number(m[2])),end=m[1]?(m[2]?Math.min(Number(m[2]),bytes.byteLength-1):bytes.byteLength-1):bytes.byteLength-1;
 if(start>end||start>=bytes.byteLength)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+bytes.byteLength}});
 const headers=new Headers(response.headers);headers.set('Content-Range',`bytes ${start}-${end}/${bytes.byteLength}`);headers.set('Content-Length',String(end-start+1));headers.set('Accept-Ranges','bytes');
 return new Response(bytes.slice(start,end+1),{status:206,headers});
}
async function recovery(){
 if(mutating)throw Error('A download is in progress. Wait for it to finish before repairing the app.');
 mutating=true;let shell,committed=false;
 try{
  const d=await catalog(),id='repair-'+crypto.randomUUID();shell=PREFIX+id;
  const files=['offline.html','offline.js','offline.css','app-navigation.js','manifest.webmanifest','assets/luisa/icon-192.png','assets/luisa/icon-512.png'];
  const c=await caches.open(shell);
  for(const path of files){const r=await network(path),bytes=await r.arrayBuffer();if(!d.files[path]||bytes.byteLength!==d.files[path].bytes||await hash(bytes)!==d.files[path].sha256)throw Error('The app changed during repair. Reconnect and retry.');const headers=new Headers(r.headers);headers.delete('content-encoding');headers.set('Content-Length',String(bytes.byteLength));await c.put(safePath(path),new Response(bytes,{headers}));}
  await c.put(safePath('offline-catalogue.json'),new Response(JSON.stringify(d),{headers:{'Content-Type':'application/json'}}));
  const gen={id,revision:d.revision,version:d.version,shell,shared:files,packs:{}};
  await write('generation/'+id,gen);committed=true;return gen;
 }finally{if(shell&&!committed)await caches.delete(shell);mutating=false;}
}
function repairMessage(message){return new Response('<!doctype html><meta name="viewport" content="width=device-width"><title>Luisa · Repair downloads</title><h1>Saved files need repair</h1><p>'+message+'</p><p>Existing complete downloads are kept.</p><a href="'+new URL('offline.html?repair=1',SCOPE).href+'">Repair downloads while online</a>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8'}});}
async function bootstrapAutomatic(request,response,path){
 // Previously saved HTML predates the new opt-in control. Add the public helper
 // to the response only; the verified cached bytes remain unmodified.
 if(request.mode!=='navigate'||path.includes('/')||!path.endsWith('.html'))return response;
 const text=await response.clone().text();if(text.includes('automatic-downloads.js')||!text.includes('</head>'))return response;
 const headers=new Headers(response.headers);for(const name of ['Content-Length','Content-Encoding','ETag'])headers.delete(name);
 return new Response(text.replace('</head>','<script defer src="'+new URL('automatic-downloads.js',SCOPE).href+'"></script></head>'),{status:response.status,headers});
}
async function respond(e){
 if(await boardMode())return fetch(e.request);
 const u=new URL(e.request.url),active=await read('active');let gen=active;
 if(e.request.mode==='navigate'&&canonical(u.href)===safePath('offline.html')&&u.searchParams.get('repair')==='1'){
  try{gen=await recovery();if(e.resultingClientId)await write('client/'+e.resultingClientId,gen.id);return(await caches.open(gen.shell)).match(safePath('offline.html'));}
  catch(error){return repairMessage('Reconnect, then retry the repair.');}
 }
 let pinned=e.clientId&&await read('client/'+e.clientId);
 if(pinned&&pinned!==active?.id)gen=await read('generation/'+pinned)||active;
 if(e.request.mode==='navigate'){
  // Already open documents retain their complete generation. A new navigation
  // uses the latest verified copy unless the owner explicitly chose an older one.
  const requested=u.searchParams.get('offlineRelease');
  gen=requested?(await read('generation/'+requested)||active):active;
  if(e.resultingClientId&&gen)await write('client/'+e.resultingClientId,gen.id).catch(()=>{});
 }
 if(gen){
  const url=canonical(u.href);
  const path=decodeURI(new URL(url).pathname.slice(new URL(SCOPE).pathname.length));
  const name=locationFor(gen,path);
  if(name){
   const hit=await(await caches.open(name)).match(url);
   if(hit)return bootstrapAutomatic(e.request,await rangeResponse(e.request,hit),path);
   if(e.request.mode==='navigate')return repairMessage('Reconnect to restore the missing saved files.');
   return new Response('Saved file missing. Reconnect and download this chapter again from Offline downloads.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  }
 }
 try{return await fetch(e.request);}catch(error){
  if(e.request.mode==='navigate')return new Response('<!doctype html><meta name="viewport" content="width=device-width"><title>Luisa · Offline</title><h1>This resource is not downloaded</h1><p>Reconnect to download this chapter. Existing downloads remain available.</p><p><a href="'+new URL('offline.html',SCOPE).href+'">Open offline downloads</a></p>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8'}});
  return new Response('Not downloaded. Reconnect and download this chapter.',{status:503,headers:{'Content-Type':'text/plain'}});
 }
}
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!owned(e.request.url)||e.request.headers.get('X-Luisa-Offline')==='network')return;
 e.respondWith(respond(e));
});
