/* Approved classroom-only cache. Never cache account, admin or sign-in routes. */
'use strict';
const prefix = new URL(self.registration.scope).pathname;
const personal = new URL(self.location.href).searchParams.get('mode') === 'teacher';
const family = personal ? 'luisa-teacher-' : 'luisa-room-';
const metadata = family + 'metadata-v1-' + prefix;
const journal = new URL('room-active-attempt',self.registration.scope).href;
const checkpoint = new URL('room-verified-prefix',self.registration.scope).href;
let terminalAttempt;
const marker = new URL('room-cache-state', self.registration.scope).href;
let working = false, revoked = false;
let updateRequested = false;
let admissionEpoch = 0, requestedEpoch = 0;
// Quota can also block tiny pin and progress writes. Keep them available
// to open pages while this worker is alive, even when persistence fails.
const livePins = new Map();
let liveProgress, activeBoard, boardFetch, removing;
const belongs = name => (name.startsWith('luisa-room-')||name.startsWith('luisa-teacher-')) && name.endsWith('-' + prefix);
const invalid = new Set();
let cachedState,blockedMessage;
// Track all metadata opens outside the update loop. A late open after a
// storage reset would otherwise recreate an empty metadata cache.
const writes = new Set();
async function remember(key, response) {
  if (revoked) return;
  const work = caches.open(metadata).then(cache => {if(!revoked)return cache.put(key,response);});
  writes.add(work);
  try { await work; } finally { writes.delete(work); }
}
const pinUrl = id => new URL('room-pin/' + id, self.registration.scope).href;
// A read must never recreate a cache deleted by a concurrent sign-out.
// CacheStorage.match is read-only even if the named bucket no longer exists.
const lookup = (cacheName, key) => caches.match(key, {cacheName});
async function readPin(id) {
  if (!id) return null;
  if (livePins.has(id)) return livePins.get(id);
  const response = await lookup(metadata, pinUrl(id));
  return response ? response.text() : null;
}
async function pin(id, name) {
  if (!id || revoked) return;
  livePins.set(id,name);
  try {
    await remember(pinUrl(id),new Response(name));
    if(livePins.get(id)===name)livePins.delete(id);
  }
  catch { /* Keep the in-memory pin. */ }
}
const forbidden = url => !url.href.startsWith(self.registration.scope) ||
  (url.pathname !== new URL('room-client.js',self.registration.scope).pathname &&
  /^(?:igcse(?:[/?]|$)|finance-course\.html(?:[?]|$)|resources\/teaching\/v003\/quant-finance(?:-intro)?\/|maths-challenges(?:[/?]|$)|randomiser(?:[/.?-]|$)|admin(?:\/|$)|login(?:[/?]|$)|logout(?:[/?]|$)|change-password|preferences|paper-history|class-activity(?:\.html|[/?]|$)|exam-classes|recent-chapters|session-status|teacher-(?:pack|status)|room(?:[/?-]|$))/.test(url.href.slice(self.registration.scope.length)));
const progressKey = new URL('room-progress', self.registration.scope).href;
async function savedProgress() {
  if(liveProgress)return liveProgress;
  const r=await lookup(metadata, progressKey);return r?await r.json():null;
}
async function inform(text,retryable=false,persist=true) {
  const progress={text,retryable};
  if(!revoked){
    liveProgress=progress;
    try { if(persist)await remember(progressKey,Response.json(progress)); }
    catch { /* Report the original failure even when metadata cannot be opened. */ }
  }
  for (const client of await self.clients.matchAll()) client.postMessage({type:'room-status',...progress});
}
async function state(fresh=false) {
  if (!personal && revoked) return null;
  if (!personal && !fresh && cachedState) return cachedState;
  const response = await lookup(metadata, marker);
  const result=response ? await response.json() : null;
  if(!personal && !revoked && !fresh)cachedState=result;
  return revoked && !personal ? null : result;
}
async function clear() {
  admissionEpoch++;revoked=true;updateRequested=false;livePins.clear();liveProgress=null;
  cachedState=null;invalid.clear();boardFetch?.abort();
  if(removing)return removing;
  removing=(async()=>{
    await Promise.allSettled([...writes]);
    for(const name of await caches.keys())if(belongs(name))await caches.delete(name);
    if((await caches.keys()).some(belongs))throw Error('Removal incomplete');
  })();
  try { await removing; } finally { removing=null; }
}
async function boardResult(control,action){
  const r=await fetch(new URL('room-offline',scope),{method:'POST',cache:'no-store',redirect:'error',
    body:new URLSearchParams({_csrf:control.csrf,action,attempt:control.attempt,journal:'1'})});
  if(!r.ok)throw Error('Board registration changed');
  control.attempt=(await r.json()).attempt;
}
async function stopBoard(control,reason){
  // Erasing the attempt journal before removal also prevents silent retries
  // if the failure POST cannot reach ADA and there is no space for a write.
  if(control?.state==='checking'){
    terminalAttempt=control.attempt;
    await (await caches.open(metadata).catch(()=>null))?.delete(journal).catch(()=>{});
  }
  let removed=false;
  try{await clear();removed=true;}catch{/* Keep the admission closed. */}
  if(control?.state==='checking'){
    try{await boardResult(control,'failed');control.state='blocked';}catch{/* Server remains locked. */}
  }
  if(removed && control?.state==='blocked'){
    try{await boardResult(control,'cleared');control.state='cleared';}catch{/* Repeat acknowledgement when online. */}
  }
  const detail=removed?'This browser cleared.':'Removal incomplete in this browser.';
  const text='Online only · '+reason+' '+detail;
  blockedMessage=text;liveProgress={text,retryable:false};
  await inform(text,false,false);
}
async function capacity(bytes){
  const {quota,usage}=await navigator.storage.estimate();
  // Leave room for metadata, response overhead and normal browser use.
  if(!Number.isFinite(quota-usage))throw Error('Storage estimate unavailable');
  if(quota-usage < bytes*1.12+128*1024*1024)throw Error('Insufficient site headroom');
}
async function lockPersonal() {
  admissionEpoch++;
  const current=await state();
  if(current && !revoked){
    const meta=await caches.open(metadata);
    // A full cache must never prevent locking an expired session. Removing
    // the pointer denies access while preserving bytes for re-admission.
    try{await meta.put(marker,Response.json({...current,locked:true}));}
    catch{await meta.delete(marker);}
  }
}
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil((async()=>{
  const other=personal?'luisa-room-':'luisa-teacher-';
  for(const name of await caches.keys())if(name.startsWith(other)&&name.endsWith('-'+prefix))await caches.delete(name);
  // A v1.53 page may have stopped sending updates altogether. Releasing
  // its abandoned attempt lets its existing permission poll resume it.
  if(!personal && (await self.clients.matchAll({includeUncontrolled:true})).some(c=>c.url.startsWith(self.registration.scope))){
    try{
      const response=await fetch(new URL('room-status',scope),{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(5000)});
      if(response.headers.get('X-Luisa-Board')==='checking' && !working){
        await recoverCheck({state:'checking',attempt:response.headers.get('X-Luisa-Attempt'),
          csrf:response.headers.get('X-Luisa-Recovery')});
      }
    }catch{ /* A new room page will also handle recovery. */ }
  }
  await self.clients.claim();
})()));
self.addEventListener('message', event => {
  if (event.data?.type === 'room-status') event.waitUntil((async()=>{
    if(!personal && blockedMessage){event.source?.postMessage({type:'room-status',text:blockedMessage});return;}
    const progress=await savedProgress().catch(()=>null),current=await state().catch(()=>null);
    event.source?.postMessage({type:'room-status',retryable:!current?.locked&&progress?.retryable,text:current?.locked?'Sign in to unlock saved resources':progress?.text||(current?'Ready offline · saved resources':'Preparing offline resources…')});
  })());
  if (!personal && event.data?.type === 'room-stop') event.waitUntil((async()=>{
    if(working){
      await clear().catch(()=>{});
      if(working){updateRequested=true;requestedEpoch=admissionEpoch;return;}
    }
    await update(false);
  })());
  if (event.data?.type === 'room-revoke') event.waitUntil(clear());
  if (event.data?.type === 'room-update') event.waitUntil((async () => {
    const current = personal ? await state().catch(()=>null) : null;
    if (event.source?.id && current && !await readPin(event.source.id).catch(()=>null)) await pin(event.source.id, current.name);
    await update(event.data.automatic!==true);
  })());
});
const scope=self.registration.scope;
const manifestKey=name=>new URL('room-generation/'+encodeURIComponent(name),scope).href;
const digest=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
const locationFor=(gen,path)=>gen.buckets?.[gen.files[path]?.bucket]||gen.name;
const quotaRefusal = error => error.name==='QuotaExceededError'||/quota exceeded/i.test(error.message);
async function putVerified(cache,url,asset,bytes,admitted){
 // A streamed network response can fail while writing to the browser cache.
 // Retry once from already hashed bytes. Never repeat the HTTP request.
 try { await cache.put(url,asset); }
 catch(error){
  if(!quotaRefusal(error))throw error;
  admitted();
  const headers=new Headers(asset.headers);
  for(const key of ['Content-Encoding','Transfer-Encoding','Vary'])headers.delete(key);
  headers.set('Content-Length',String(bytes.byteLength));
  await cache.put(url,new Response(bytes,{headers}));
 }
}
async function storageDetail(error,info,savedCount,count){
 const details=[savedCount+' of '+count+' files verified'];
 if(error.name==='QuotaExceededError')details.push(error.name);
 if(info)details.push(info.bytes+' bytes requested', 'ref '+info.sha256.slice(0,10));
 try{
  const {usage,quota}=await navigator.storage.estimate();
  if(Number.isFinite(usage)&&Number.isFinite(quota))details.push('site estimate '+Math.round(usage/1048576)+' / '+Math.round(quota/1048576)+' MiB');
 }catch{/* Storage estimates are optional. Never use them to block an update. */}
 return details.join(' · ')+'.';
}
function storageFailure(error,operation){
 const message=error.message||'';
 if(/disk (?:is )?full|no space left on device|out of disk space|ENOSPC/i.test(message))
  return 'Disk full while '+operation+'. Free disk space and retry.';
 if(quotaRefusal(error))
  return 'Browser storage limit reached while '+operation+'. Saved files kept. Retry to resume.';
 return 'Browser could not finish '+operation+'. Check site storage permissions and retry.';
}
async function generation(current,name){
 if(!current||current.locked)return null;
 if(!name||name===current.name)return current;
 const previous=await lookup(metadata,manifestKey(name));
 // Older clients pinned v1.30 caches directly, without a generation record.
 return previous?previous.json():{name,files:{}};
}
async function saved(gen,url){
 if(!gen)return null;
 const key=new URL(url);key.search='';key.hash='';
 const path=decodeURI(key.pathname.slice(prefix.length))||'index.html';
 if(gen.buckets&&!gen.files[path])return null;
 const result=await lookup(locationFor(gen,path),new URL(path,scope));
 if(!personal && gen.files[path] && !await verified(result?.clone(),path,gen.files[path],gen.htmlTransform,gen.files[path]).catch(()=>false)){
   invalid.add(path);return null;
 }
 return result;
}
async function pins(meta){
 const live=new Set((await self.clients.matchAll()).map(client=>client.id)),names=new Set();
 for(const [id,name] of livePins){
  if(live.has(id)){names.add(name);await pin(id,name);}
  else livePins.delete(id);
 }
 for(const key of await meta.keys())if(key.url.startsWith(pinUrl(''))){
  const id=key.url.split('/').pop();
  if(live.has(id))names.add(await(await meta.match(key)).text());
  else await meta.delete(key);
 }
 return names;
}
async function cleanup(meta,active,sources,stage,admitted){
 const pinned=await pins(meta),keep=new Map([[stage,new Set()]]),unknown=new Set();
 // A lock or missing pointer can hide the mapping of a still-open page.
 if(active?.locked||(!active&&pinned.size))return;
 if(active)pinned.add(active.name);
 // Never collect a verified, reusable file from an interrupted release.
 for(const [path,bucket] of sources){
  if(!keep.has(bucket))keep.set(bucket,new Set());
  keep.get(bucket).add(new URL(path,scope).href);
 }
 for(const name of pinned){
  const gen=await generation(active,name);
  if(!Object.keys(gen.files).length){unknown.add(name);continue;}
  keep.set(name,keep.get(name)||new Set());
  keep.get(name).add(scope);
  for(const path of Object.keys(gen.files)){
   const bucket=locationFor(gen,path);
   if(!keep.has(bucket))keep.set(bucket,new Set());
   keep.get(bucket).add(new URL(path,scope).href);
  }
 }
 for(const name of await caches.keys()){
  if(!name.startsWith(family)||!name.endsWith('-'+prefix)||name===metadata||unknown.has(name))continue;
  admitted();
  if(!keep.has(name)){await caches.delete(name);continue;}
  const cache=await caches.open(name);
  for(const key of await cache.keys())if(!keep.get(name).has(key.url))await cache.delete(key);
 }
 const retained=new Set([...pinned].map(manifestKey));
 for(const key of await meta.keys())if(key.url.startsWith(manifestKey(''))&&!retained.has(key.url))await meta.delete(key);
}
// HTML contains the gateway's authenticated decorations. Bind its actual
// digest to both the static source and the transform, even in a partial pack.
async function verified(response,path,info,transform,legacy,body){
 if(!response?.ok)return false;
 const bytes=body||await response.arrayBuffer();
 if(!path.endsWith('.html'))return bytes.byteLength===info.bytes&&await digest(bytes)===info.sha256;
 if(!new TextDecoder().decode(bytes).includes('<meta name="room-session"'))return false;
 const hash=await digest(bytes);
 const savedHash=response.headers.get('X-Luisa-Offline-Digest');
 if(savedHash)return hash===savedHash&&response.headers.get('X-Luisa-Offline-Source')===info.sha256&&response.headers.get('X-Luisa-Offline-Transform')===transform;
 // v1.30 stored decorated HTML with no digest. Only adopt a recognised
 // response from the same admitted device/source/transform.
 if(!legacy)return false;
 if(legacy.digest)return legacy.digest===hash;
 info.digest=hash;
 return true;
}
async function recoverCheck(c){
  // If a terminal failure erased its journal, report the failure only.
  // Never infer permission to transfer from a lost failure acknowledgement.
  if(c.attempt===terminalAttempt || (c.attempt.startsWith('v2-') &&
     await (await lookup(metadata,journal))?.text()!==c.attempt)){
    await stopBoard(c,'The previous download could not be saved.');
    return false;
  }
  await boardResult(c,'pause');
  return true;
}
// The lock belongs to the worker, not a tab. Termination automatically
// releases it, including when a browser dies before it can record a pause.
async function update(queue=true) {
  if(!personal && !working && navigator.locks?.request){
    return navigator.locks.request('luisa-room-transfer:'+prefix,{ifAvailable:true},
      lock=>lock ? runUpdate(queue) : undefined);
  }
  return runUpdate(queue);
}
async function runUpdate(queue) {
  if (working) { if(queue){updateRequested=true;requestedEpoch=admissionEpoch;}return; }
  if(removing)await removing.catch(()=>{});
  if(working)return;
  working = true;
  const epoch = admissionEpoch;
  let operation,failedFile,verifiedCount=0,packCount=0;
  const admitted=()=>{if(epoch!==admissionEpoch)throw Error('admission changed');};
  try {
    const response = await fetch(new URL(personal?'teacher-pack':'room-pack',scope),{cache:'no-store',redirect:'error',headers:personal?{}:{'X-Luisa-Board':'1'}});
    admitted();
    if ([401,403].includes(response.status)) {
      if(personal&&response.status===401)await lockPersonal();else await clear();
      // A stale tab can wake a new worker after logout. A rejected
      // admission must not recreate storage just to report status.
      await inform(personal?'Sign in to prepare offline resources':'Classroom approval required',false,false);return;
    }
    if (!response.ok) throw Error('manifest');
    const pack=await response.json();
    admitted();
    if(!personal){
      const c=pack.control;
      if(c?.state==='checking'){
        // No running update owns this registration. Close only this
        // attempt, then fetch the current manifest. Stop and revoke win
        // via the server's binding and attempt checks.
        if(await recoverCheck(c)){
          admitted();updateRequested=true;requestedEpoch=admissionEpoch;
        }
        return;
      }
      if(c?.state!=='enabled')return await stopBoard(c,'Downloads stopped.');
      blockedMessage=null;
      // Prewrite the next token so a lost begin response or a killed
      // worker cannot turn an ordinary interruption into a storage failure.
      let journalFailure;
      try{await (await caches.open(metadata)).put(journal,new Response('v2-'+c.attempt));}
      catch(error){journalFailure=error;}
      admitted();
      await boardResult(c,'begin');
      activeBoard=c;c.state='checking';boardFetch=new AbortController();
      admitted();
      if(journalFailure){
        operation='recording this download';
        throw journalFailure;
      }
    }
    revoked=false;
    const device=family+pack.device+'-',transform=pack.htmlTransform||'legacy';
    operation='checking saved files';
    const current=await state(true);
    admitted();
    if(current&&!current.name.startsWith(device)){
      // Do not let a new room/device inherit any earlier admission.
      if(!personal)throw Error('Different installation');
      await clear();updateRequested=true;requestedEpoch=admissionEpoch;return;
    }
    const meta=await caches.open(metadata),pinned=await pins(meta);
    const entries=Object.entries(pack.files).filter(([path])=>!forbidden(new URL(path,scope)));
    if(!personal && (!pack.files['index.html'] || !entries.every(([,f])=>Number.isSafeInteger(f.bytes)&&f.bytes>=0&&/^[a-f0-9]{64}$/.test(f.sha256))))throw Error('invalid inventory');
    packCount=entries.length;
    const same=current?.revision===pack.revision&&current.htmlTransform===pack.htmlTransform&&
      entries.length===Object.keys(current.files).length&&entries.every(([p,i])=>i.sha256===current.files[p]?.sha256);
    let name=same?current.name:device+pack.revision+'-'+transform.slice(0,12)+'-'+prefix;
    // Server-provided helpers may change independently of the static release.
    if(!same){
      const reserved=new Set([current?.name,...(current?.buckets||[]),...pinned]);
      for(const pin of pinned){
        const gen=await generation(current,pin);
        for(const bucket of gen?.buckets||[])reserved.add(bucket);
      }
      if(reserved.has(name))name=device+crypto.randomUUID()+'-'+prefix;
    }
    const locations=new Map(),stores=new Map();
    for(const candidate of await caches.keys()){
      if(!candidate.startsWith(device)||!candidate.endsWith('-'+prefix))continue;
      admitted();
      const cache=await caches.open(candidate);stores.set(candidate,cache);
      for(const {url} of await cache.keys()){
        if(!locations.has(url))locations.set(url,[]);
        locations.get(url).push(candidate);
      }
    }
    const positions=new Map(entries.map(([path],index)=>[path,index]));
    const sources=new Map(),missing=[];
    let examined=0,transferred=0,unchanged=same&&!!current.buckets;
    // Complete generations already passed read-back verification. Inventory
    // keys and rotate a bounded byte audit. Always validate partial entries,
    // changed files and actual resource reads before trusting them.
    const cursor=current?.cursor||0;
    let budget=8*1024*1024, audited=0;
    // A worker can be terminated mid-pack. Inventory still verifies presence,
    // but do not hash the whole partial download again on every launch.
    const prior=!personal && !same && await (await meta.match(checkpoint))?.json().catch(()=>null);
    const resume=prior && prior.name===name && prior.revision===pack.revision &&
        prior.transform===transform ? prior.through : 0;
    const saveThrough=through=>meta.put(checkpoint,Response.json({
      name,revision:pack.revision,transform,through
    }));
    await inform('Checking saved files…');
    for(const [path,info] of entries){
      admitted();
      const url=new URL(path,scope),previous=current?.files[path],active=previous&&locationFor(current,path);
      const candidates=locations.get(url.href)||[];
      candidates.sort((a,b)=>Number(b===active)-Number(a===active));
      for(const candidate of candidates){
        const old=active===candidate&&current.htmlTransform===pack.htmlTransform&&previous.sha256===info.sha256?previous:null;
        if(path.endsWith('.html')&&candidate===active&&!old)continue;
        if(!personal && old && current.buckets && !invalid.has(path)){
          if(examined!==cursor+audited || audited>=24 || (audited && info.bytes>budget)){
            sources.set(path,candidate);
            if(old.digest)info.digest=old.digest;
            break;
          }
          budget-=info.bytes;audited++;
        }
        if(candidate===name && examined<resume && !invalid.has(path)){
          sources.set(path,candidate);
          break;
        }
        const asset=await stores.get(candidate).match(url);
        if(await verified(asset,path,info,transform,old)){
          sources.set(path,candidate);
          if(personal&&candidate===name&&candidate!==active)transferred++;
          if(old?.digest)info.digest=old.digest;
          break;
        }
      }
      if(!sources.has(path))missing.push([path,info]);
      else verifiedCount++;
      if(!personal && !same && !missing.length && examined>=resume && (examined+1)%256===0){
        await saveThrough(examined+1);
      }
      if(!active||sources.get(path)!==active)unchanged=false;
      if(++examined%500===0)await inform('Checking saved files · '+examined+'/'+packCount,false,false);
    }
    admitted();
    // Reclaim obsolete entries before a write can fail. Only do this
    // after inventory and verification have identified all partial progress.
    const nextCursor=(cursor+audited)%Math.max(entries.length,1);
    if(!personal && unchanged && locations.get(scope)?.includes(name)){
      operation='recording the file check';
      if(stores.size>current.buckets.length || stores.size>1){
        operation='removing obsolete files';
        await cleanup(meta,current,sources,name,admitted);
        admitted();
      }
      cachedState={...current,cursor:nextCursor};
      await meta.put(marker,Response.json(cachedState));
      admitted();
      operation=null;
      await boardResult(activeBoard,'complete');activeBoard=null;
      return await inform('Ready offline · '+packCount+' files checked · 0 bytes downloaded');
    }
    operation='clearing obsolete files';
    await cleanup(meta,current,sources,name,admitted);
    admitted();
    operation='opening the download cache';
    const staged=await caches.open(name);
    let remaining=missing.reduce((sum,[,file])=>sum+file.bytes,0),received=0;
    const total=transferred+missing.length;
    if(missing.length)await inform('Downloading updates · '+transferred+'/'+total+' files');
    for(const [path,info] of missing){
      admitted();
      const url=new URL(path,scope);
      if(!personal && (transferred%20===0 || info.bytes>1048576)){
        operation='checking available storage';
        await capacity(remaining);
        admitted();
      }
      operation=null;
      let asset=await fetch(url,{cache:'no-store',redirect:'error',signal:boardFetch?.signal,headers:{'X-Luisa-Offline-Pack':'1'}});
      if(!personal && [401,403].includes(asset.status)){
        await clear();
        await inform('Online only · Check classroom approval.',false,false);
        return;
      }
      if(!asset.ok){
        if(!personal && asset.status<500 && ![401,403,408,429].includes(asset.status))operation='downloading a file (HTTP '+asset.status+')';
        throw Error('download');
      }
      // Require the gateway's source, transformer and delivered-byte digest.
      // A proxy can return a successful HTTP status with an error page.
      const bytes=await asset.clone().arrayBuffer();
      if(!personal)operation='verifying the transfer';
      if(!await verified(asset,path,info,transform,null,bytes))throw Error('integrity');
      admitted();
      operation='saving file '+(transferred+1)+' of '+total;
      failedFile=info;
      await putVerified(staged,url,asset,bytes,admitted);
      failedFile=null;
      operation='checking the downloaded file';
      const valid=await verified(await staged.match(url),path,info,transform);
      operation=null;
      if(!valid){if(!personal)operation='verifying the saved file';throw Error('integrity');}
      invalid.delete(path);remaining-=info.bytes;received+=bytes.byteLength;
      sources.set(path,name);
      admitted();
      verifiedCount++;transferred++;
      if(!personal && !same && transferred%128===0){
        operation='recording verified files';
        await saveThrough(positions.get(path)+1);
        admitted();
      }
      // Keep every visible tick, but avoid one additional disk write per asset.
      if(personal||transferred%10===0||transferred===total)
        await inform('Downloading updates · '+transferred+'/'+total+' files'+(personal?'':' · '+(received/1048576).toFixed(1)+' MiB verified'),false,transferred%100===0||transferred===total);
    }
    // Retain the installed app's start alias for older clients.
    operation='saving the start page';
    const index=sources.get('index.html');
    if(index&&(!unchanged||!await staged.match(scope))){
      const page=await lookup(index,new URL('index.html',scope));
      admitted();
      await staged.put(scope,page);
    }
    admitted();
    operation='unlocking saved files';
    if(personal&&unchanged){
      if(current.locked)await meta.put(marker,Response.json({...current,locked:false}));
      await inform('Ready offline · up to date');
      return;
    }
    // Publish one pointer only after all writes succeed. A pinned page retains
    // its previous file mapping without duplicating the body of each resource.
    const buckets=[...new Set(sources.values())],indexes=new Map(buckets.map((bucket,i)=>[bucket,i]));
    for(const [path,info] of entries)info.bucket=indexes.get(sources.get(path));
    const next={name,revision:pack.revision,buckets,files:Object.fromEntries(entries),htmlTransform:pack.htmlTransform};
    if(!personal)next.cursor=nextCursor;
    operation='preserving the previous version';
    if(current&&current.name!==name)await meta.put(manifestKey(current.name),Response.json(current));
    admitted();
    operation='checking the saved update';
    const present=new Map();
    for(const bucket of buckets){
      admitted();
      const keys=await(await caches.open(bucket)).keys();
      present.set(bucket,new Set(keys.map(key=>key.url)));
    }
    for(const [path,bucket] of sources)if(!present.get(bucket).has(new URL(path,scope).href))throw Error('incomplete');
    admitted();
    operation='activating the update';
    await meta.put(marker,Response.json(next));
    admitted();
    operation='tracking open pages';
    for(const client of await self.clients.matchAll()){
      admitted();
      if(!await readPin(client.id)){
        admitted();
        await pin(client.id,name);
      }
    }
    admitted();
    if(!personal){
      operation='verifying the saved index';
      const confirmed=await state(true);
      if(confirmed?.name!==name || Object.keys(confirmed.files).length!==packCount)throw Error('incomplete');
      admitted();cachedState=confirmed;
      await meta.delete(checkpoint);
      operation=null;
      await boardResult(activeBoard,'complete');activeBoard=null;
    }
    admitted();
    await inform(personal?'Ready offline · latest version downloaded':'Ready offline · '+verifiedCount+' files verified · '+transferred+' downloaded');
  } catch(error) {
    if(!personal){
      if(epoch!==admissionEpoch)return;
      if(activeBoard && operation){
        const cause=quotaRefusal(error)?'Site quota reached':error.message==='integrity'?'File mismatch':
          error.message==='Insufficient site headroom'?error.message:error.name;
        await stopBoard(activeBoard,'Stopped while '+operation+' ('+cause+').');
      }else{
        if(activeBoard){
          try{await boardResult(activeBoard,'pause');}
          catch{ /* The next worker can recover this attempt even without storage. */ }
        }
        await inform('Download paused · will resume automatically',false,false);
      }
      return;
    }
    if(epoch!==admissionEpoch)return;
    const current=await state().catch(()=>null);
    if(operation){
      const detail=quotaRefusal(error)?' '+await storageDetail(error,failedFile,verifiedCount,packCount):'';
      if(epoch===admissionEpoch)await inform((current&&!current.locked?'Ready offline · ':'')+storageFailure(error,operation)+detail,true);
    }
    else if(epoch===admissionEpoch)await inform(current&&!current.locked?'Ready offline · update will retry':'Download incomplete · reconnect to finish',false,Boolean(current));
  } finally {
    activeBoard=null;boardFetch=null;
    if(!personal && revoked && !liveProgress && epoch!==admissionEpoch){
      const checkStop=updateRequested && requestedEpoch===admissionEpoch;
      await clear().catch(()=>{});
      if(checkStop){updateRequested=true;requestedEpoch=admissionEpoch;}
    }
    working = false;
    if (updateRequested) { const retry=requestedEpoch===admissionEpoch;updateRequested = false;if(retry)await runUpdate(true); }
  }
}
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  if (/^login(?:[?\/]|$)/.test(url.href.slice(self.registration.scope.length))) {
    event.respondWith((async () => {
      if(!personal){await clear();return fetch(event.request);}
      // Expired AL sessions retain fingerprint-matched bytes, but none can be
      // served while locked. A different successful login clears them entirely.
      await lockPersonal();const response=await fetch(event.request);
      if(event.request.method==='POST'&&response.ok){
        const identity=response.headers.get('X-Luisa-Offline-Identity');
        if(identity==='other')await clear();
        else if(!identity&&!(await response.clone().text()).includes('<meta name="personal-offline" content="AL">')){
          const admission=await fetch(new URL('teacher-status',self.registration.scope),{cache:'no-store',redirect:'error'});
          if(admission.status===403)await clear();
        }
      }
      return response;
    })());
    return;
  }
  if (/^logout(?:[?\/]|$)/.test(url.href.slice(self.registration.scope.length))) {
    event.respondWith((async () => {
      try {
        const response = await fetch(event.request);
        if (personal || !(response.redirected && new URL(response.url).pathname.endsWith('/room'))) await clear();
        return response;
      } catch {
        return new Response('Cannot contact Luisa to sign out. Downloaded resources remain available.', {status:503, headers:{'Content-Type':'text/plain'}});
      }
    })());
    return;
  }
  if(event.request.mode==='navigate' && /^igcse\//.test(url.pathname.slice(prefix.length))){
    event.respondWith(fetch(event.request).catch(()=>new Response('IGCSE teaching slides need a connection. Reconnect and try again.',
      {status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})));
    return;
  }
  if (event.request.method !== 'GET' || (forbidden(url) && !url.pathname.endsWith('/room-client.js'))) return;
  event.respondWith((async () => {
    let selected = await state().catch(()=>null);
    if(selected?.locked)selected=null;
    if (event.request.mode === 'navigate' && selected) {
      if (event.resultingClientId) await pin(event.resultingClientId, selected.name);
      if (event.clientId) await pin(event.clientId, selected.name);
    }
    if (event.request.mode !== 'navigate') {
      const pinnedName = await readPin(event.clientId);
      const cached = pinnedName && await saved(await generation(selected,pinnedName),url);
      // An old pack can be unable to finish its own upgrade. Fetch just
      // the recovery client online if the pinned one predates automatic recovery.
      // Network failure falls through to the pinned copy below.
      if (cached) {
        if (url.pathname !== new URL('room-client.js',scope).pathname ||
            (await cached.clone().text()).startsWith('/* luisa-recovery-v1.54')) return cached;
      }
    }
    try {
      const response = url.pathname === new URL('room-client.js',scope).pathname ?
        await fetch(event.request,{cache:'no-store'}) : await fetch(event.request);
      if (response.redirected && new URL(response.url).pathname.endsWith('/login')) { if(personal)await lockPersonal();else await clear();return response; }
      if (response.status >= 500) throw Error('temporary service failure');
      if(personal&&event.request.mode==='navigate'&&response.ok&&response.headers.get('Content-Type')?.includes('text/html')){
        const identity=response.headers.get('X-Luisa-Offline-Identity');
        // A wrapper lacking a course marker is not evidence of a different login.
        if(identity==='other'){await clear();return response;}
        if(!identity&&!(await response.clone().text()).includes('<meta name="personal-offline" content="AL">')){
          const admission=await fetch(new URL('teacher-status',self.registration.scope),{cache:'no-store',redirect:'error'});
          if(admission.status===403){await clear();return response;}
          if(admission.status===401){await lockPersonal();return response;}
        }
      }
      if (['extensions.html', 'quantitative-finance.html'].some(path => url.pathname === new URL(path, scope).pathname)) return response;
      // PDF navigations can return the gateway's HTML wrapper. Only rebind
      // a recognised lesson document, never a wrapper, image or binary.
      if (event.request.mode === 'navigate' && response.ok && selected &&
          (url.pathname===prefix || url.pathname.endsWith('.html')) &&
          response.headers.get('Content-Type')?.includes('text/html')) {
        const complete = await saved(selected,url);
        if (complete) {
          const oldText = await complete.text();
          const freshText = await response.clone().text();
          const pattern = /<meta name="room-session" data-csrf="([A-Za-z0-9_-]+)" data-scope="([a-f0-9]+)" data-ticket="([a-f0-9]+)">/;
          const previous = oldText.match(pattern), fresh = freshText.match(pattern);
          if(!personal && (!fresh || freshText.includes('name="personal-offline"'))){await clear();return response;}
          if (!previous || !fresh) return response;
          let rebound = oldText;
          for (let i=1; i<=3; i++) rebound = rebound.split(previous[i]).join(fresh[i]);
          // Keep the pinned entrance and scripts together. The account and
          // current class belong only to this online response, never to the pack.
          if (url.pathname === prefix || url.pathname === prefix + 'index.html') {
            const access = /<meta name="igcse-access" content="(?:teacher|reader)" data-classes="[A-Z0-9,]*" data-scope="[a-f0-9]{32}">/;
            const current = freshText.match(access);
            rebound = rebound.replace(access, '');
            if (current) rebound = rebound.replace('</head>', current[0] + '</head>');
          }
          const headers = new Headers(response.headers);
          for (const key of ['Content-Length','Content-Encoding','ETag']) headers.delete(key);
          return new Response(rebound, {status:200, headers});
        }
      }
      return response;
    } catch {
      const current = await state();
      if(current?.locked)return new Response('Sign in to unlock the saved personal library.',{status:503,headers:{'Content-Type':'text/plain'}});
      const packName = event.request.mode === 'navigate' ? current?.name : (await readPin(event.clientId) || current?.name);
      const resource=await saved(await generation(current,packName),url);
      return resource || new Response('This resource has not finished downloading. Reconnect to prepare it.', {status: 503, headers: {'Content-Type':'text/plain'}});
    }
  })());
});
