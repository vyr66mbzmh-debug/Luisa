/* Approved classroom-only cache. Never cache account, admin or sign-in routes. */
'use strict';
const prefix = new URL(self.registration.scope).pathname;
const personal = new URL(self.location.href).searchParams.get('mode') === 'teacher';
const family = personal ? 'luisa-teacher-' : 'luisa-room-';
const metadata = family + 'metadata-v1-' + prefix;
const marker = new URL('room-cache-state', self.registration.scope).href;
let working = false, revoked = false;
let updateRequested = false;
let admissionEpoch = 0, requestedEpoch = 0;
const pinUrl = id => new URL('room-pin/' + id, self.registration.scope).href;
async function readPin(id) {
  if (!id) return null;
  if (!(await caches.keys()).includes(metadata)) return null;
  const response = await (await caches.open(metadata)).match(pinUrl(id));
  return response ? response.text() : null;
}
async function pin(id, name) {
  if (id) await (await caches.open(metadata)).put(pinUrl(id), new Response(name));
}
const forbidden = url => !url.href.startsWith(self.registration.scope) ||
  (url.pathname !== new URL('room-client.js',self.registration.scope).pathname &&
  /^(?:maths-challenges(?:[/?]|$)|randomiser(?:[/.?-]|$)|admin(?:\/|$)|login(?:[/?]|$)|logout(?:[/?]|$)|change-password|preferences|paper-history|exam-classes|recent-chapters|session-status|teacher-(?:pack|status)|room(?:[/?-]|$))/.test(url.href.slice(self.registration.scope.length)));
const progressKey = new URL('room-progress', self.registration.scope).href;
async function savedProgress() {
  if(!(await caches.keys()).includes(metadata))return null;
  const r=await(await caches.open(metadata)).match(progressKey);return r?await r.json():null;
}
async function inform(text) {
  if(!revoked)await(await caches.open(metadata)).put(progressKey,new Response(JSON.stringify({text})));
  for (const client of await self.clients.matchAll()) client.postMessage({type: 'room-status', text});
}
async function state() {
  if (!(await caches.keys()).includes(metadata)) return null;
  const response = await (await caches.open(metadata)).match(marker);
  return response ? response.json() : null;
}
async function clear() {
  admissionEpoch++;revoked=true;
  for (const name of await caches.keys()) if ((name.startsWith('luisa-room-')||name.startsWith('luisa-teacher-')) && name.endsWith('-' + prefix)) await caches.delete(name);
}
async function lockPersonal() {
  admissionEpoch++;
  const current=await state();
  if(current)await(await caches.open(metadata)).put(marker,new Response(JSON.stringify({...current,locked:true})));
}
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil((async()=>{
  const other=personal?'luisa-room-':'luisa-teacher-';
  for(const name of await caches.keys())if(name.startsWith(other)&&name.endsWith('-'+prefix))await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('message', event => {
  if (event.data?.type === 'room-status') event.waitUntil((async()=>{
    const progress=await savedProgress(),current=await state();
    event.source?.postMessage({type:'room-status',text:current?.locked?'Sign in to unlock saved resources':progress?.text||(current?'Ready offline · saved resources':'Preparing offline resources…')});
  })());
  if (event.data?.type === 'room-revoke') event.waitUntil(clear());
  if (event.data?.type === 'room-update') event.waitUntil((async () => {
    const current = await state();
    if (event.source?.id && current && !await readPin(event.source.id)) await pin(event.source.id, current.name);
    await update(event.data.automatic!==true);
  })());
});
async function update(queue=true) {
  // An online event and a manual refresh can overlap. Preserve the later
  // request so it checks the newest manifest after the active download ends.
  if (working) { if(queue){updateRequested=true;requestedEpoch=admissionEpoch;}return; } // Page attachment does not queue a scan; explicit refresh intent is retained.
  working = true;
  const epoch = admissionEpoch;
  let stagedName = null;
  try {
    const response = await fetch(new URL(personal?'teacher-pack':'room-pack', self.registration.scope), {cache: 'no-store', redirect: 'error'});
    if ([401, 403].includes(response.status)) {
      if(personal&&response.status===401)await lockPersonal();else await clear();
      await inform(personal?'Sign in to prepare offline resources':'Classroom approval required');return;
    }
    if (!response.ok) throw Error('manifest');
    const pack = await response.json();
    if (epoch !== admissionEpoch) return;
    revoked=false;
    const current = await state();
    const name = family + pack.device + '-' + pack.revision + '-' + (pack.htmlTransform || 'legacy').slice(0,12) + '-' + prefix;
    // Retain the active complete pack while preparing its replacement. Remove older
    // rollback packs first so later updates never require three full libraries.
    const live = new Set((await self.clients.matchAll()).map(client => client.id));
    const pinned = new Set();
    const metadataCache = await caches.open(metadata);
    for (const key of await metadataCache.keys()) if (key.url.includes('/room-pin/')) {
      const id = key.url.split('/').pop();
      if (live.has(id)) pinned.add(await (await metadataCache.match(key)).text());
      else await metadataCache.delete(key);
    }
    // Interrupted previous releases can still hold unchanged verified assets.
    // Keep them until the new complete pack is committed.
    const previousStages=(await caches.keys()).filter(old=>old.startsWith(family)&&old.endsWith('-'+prefix)&&![name,current?.name,metadata].includes(old));
    const staged = await caches.open(name);
    stagedName = name;
    const entries = Object.entries(pack.files).filter(([path]) => !forbidden(new URL(path, self.registration.scope)));
    const oldCache = current && await caches.open(current.name);
    const reusable = new Map();
    const present = new Set((await staged.keys()).map(key=>key.url));
    // Cached non-HTML bytes, including an interrupted stage, must still match
    // the manifest. HTML is authenticated/decorated and keyed by htmlTransform.
    async function valid(cache,url,path,info){
      const response=await cache.match(url);if(!response)return false;
      if(path.endsWith('.html'))return true;
      const bytes=await response.arrayBuffer();
      if(bytes.byteLength!==info.bytes)return false;
      const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
      return hash===info.sha256;
    }
    let examined=0;
    for(const[path,info]of entries){
      if(epoch!==admissionEpoch)throw Error('admission changed');
      const url=new URL(path,self.registration.scope);
      if(present.has(url.href)&&!await valid(staged,url,path,info)){await staged.delete(url);present.delete(url.href);}
      if(!present.has(url.href)&&current?.files?.[path]?.sha256===info.sha256&&oldCache&&(!path.endsWith('.html')||current.htmlTransform===pack.htmlTransform)&&await valid(oldCache,url,path,info))reusable.set(path,current.name);
      if(!present.has(url.href)&&!reusable.has(path)&&!path.endsWith('.html'))for(const candidate of previousStages){if(await valid(await caches.open(candidate),url,path,info)){reusable.set(path,candidate);break;}}
      if(++examined%100===0)await inform('Checking saved files…');
    }
    if(epoch!==admissionEpoch)throw Error('admission changed');
    // Repair the PWA start URL on every check, including unchanged releases.
    const savedIndex=await staged.match(new URL('index.html',self.registration.scope));
    if(savedIndex)await staged.put(self.registration.scope,savedIndex);
    if(current?.name===name&&entries.every(([path])=>present.has(new URL(path,self.registration.scope).href))){
      if(current.locked)await(await caches.open(metadata)).put(marker,new Response(JSON.stringify({...current,locked:false})));
      await inform('Ready offline · up to date');return;
    }
    const operationKey=new URL('room-operation',self.registration.scope).href;
    const oldOperationResponse=await metadataCache.match(operationKey);
    let operation=oldOperationResponse?await oldOperationResponse.json():null;
    let transferTotal=entries.filter(([path])=>!present.has(new URL(path,self.registration.scope).href)&&!reusable.has(path)).length,transferred=0;
    if(operation?.name===name){transferred=operation.transferred||0;transferTotal+=transferred;}
    operation={name,transferred,total:transferTotal};
    await metadataCache.put(operationKey,new Response(JSON.stringify(operation)));
    const estimate = await navigator.storage.estimate();
    // Charge only additional destinations, including local copies. Verified
    // staged bytes already consume storage and must not be charged a second time.
    const needed = entries.reduce((n,[path,info])=>n+(present.has(new URL(path,self.registration.scope).href)?0:info.bytes),0);
    if (estimate.quota && estimate.quota - estimate.usage < needed * 1.1) {
      await inform(current ? 'Ready offline · more storage needed for update' : 'More storage needed for offline download');
      return;
    }
    await inform(transferTotal?'Downloading updates · '+transferred+'/'+transferTotal+' files':'Checking saved files…');
    for (const [path, info] of entries) {
      if (epoch !== admissionEpoch) throw Error('admission changed');
      const url = new URL(path, self.registration.scope);
      if (!await staged.match(url)) {
        if (reusable.has(path)) {
          const reusableResponse = await(await caches.open(reusable.get(path))).match(url);
          if (reusableResponse) {
            const bytes=await reusableResponse.clone().arrayBuffer();
            const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
            if(path.endsWith('.html')||(hash===info.sha256&&bytes.byteLength===info.bytes)){await staged.put(url,reusableResponse);continue;}
          }
          transferTotal++;
        }
        const asset = await fetch(url, {cache: 'no-store', redirect: 'error', headers: {'X-Luisa-Offline-Pack': '1'}});
        if (!asset.ok) throw Error('download');
        const bytes = await asset.clone().arrayBuffer();
        // HTML is decorated by the authenticated gateway. Other bytes must match the release.
        if (!path.endsWith('.html')) {
          const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(x => x.toString(16).padStart(2, '0')).join('');
          if (hash !== info.sha256 || bytes.byteLength !== info.bytes) throw Error('integrity');
        }
        if (epoch !== admissionEpoch) throw Error('admission changed');
        await staged.put(url, asset);
        transferred++;
        await metadataCache.put(operationKey,new Response(JSON.stringify({name,transferred,total:transferTotal})));
        await inform('Downloading updates · '+transferred+'/'+transferTotal+' files');
      }
    }
    // The root URL and index.html are the same content but distinct cache keys.
    const index = await staged.match(new URL('index.html', self.registration.scope));
    if (index) await staged.put(self.registration.scope, index);
    if (epoch !== admissionEpoch) throw Error('admission changed');
    await (await caches.open(metadata)).put(marker, new Response(JSON.stringify({name, revision: pack.revision, files: pack.files, htmlTransform: pack.htmlTransform})));
    if(epoch!==admissionEpoch){await caches.delete(name);await caches.delete(metadata);return;}
    for (const client of await self.clients.matchAll()) if (!await readPin(client.id)) await pin(client.id, name);
    await metadataCache.delete(operationKey);
    await inform('Ready offline · latest version downloaded');
    // Keep one previous complete pack so an open older lesson remains self-consistent.
    for (const old of await caches.keys()) if (old.startsWith(family) && old.endsWith('-' + prefix) && ![name, current?.name, metadata].includes(old) && !pinned.has(old)) await caches.delete(old);
  } catch {
    if(epoch!==admissionEpoch){if(stagedName)await caches.delete(stagedName);return;}
    await inform(await state() ? 'Ready offline · update will retry' : 'Download incomplete · reconnect to finish');
  } finally {
    working = false;
    if (updateRequested) { const retry=requestedEpoch===admissionEpoch;updateRequested = false;if(retry)await update(); }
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
  if (event.request.method !== 'GET' || (forbidden(url) && !url.pathname.endsWith('/room-client.js'))) return;
  event.respondWith((async () => {
    let selected = await state();
    if(selected?.locked)selected=null;
    if (event.request.mode === 'navigate' && selected) {
      if (event.resultingClientId) await pin(event.resultingClientId, selected.name);
      if (event.clientId) await pin(event.clientId, selected.name);
    }
    if (event.request.mode !== 'navigate') {
      const pinnedName = await readPin(event.clientId);
      const pinnedCache = selected && pinnedName && await caches.open(pinnedName);
      const cached = pinnedCache && await pinnedCache.match(event.request);
      if (cached) return cached;
    }
    try {
      const response = await fetch(event.request);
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
      if (url.pathname === new URL('extensions.html', self.registration.scope).pathname) return response;
      if (event.request.mode === 'navigate' && response.ok && selected) {
        const releaseCache = await caches.open(selected.name);
        const pageUrl = new URL(url); pageUrl.search = '';
        const complete = await releaseCache.match(url.href) || await releaseCache.match(pageUrl);
        if (complete) {
          const oldText = await complete.text();
          const freshText = await response.clone().text();
          const pattern = /<meta name="room-session" data-csrf="([A-Za-z0-9_-]+)" data-scope="([a-f0-9]+)" data-ticket="([a-f0-9]+)">/;
          const previous = oldText.match(pattern), fresh = freshText.match(pattern);
          if (!previous || !fresh) return response;
          let rebound = oldText;
          for (let i=1; i<=3; i++) rebound = rebound.split(previous[i]).join(fresh[i]);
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
      const cached = packName && await (await caches.open(packName)).match(url.href.split('#')[0]);
      if (cached) return cached;
      const bare = new URL(url); bare.search = '';
      const resource = packName && await (await caches.open(packName)).match(bare);
      return resource || new Response('This resource has not finished downloading. Reconnect to prepare it.', {status: 503, headers: {'Content-Type':'text/plain'}});
    }
  })());
});
