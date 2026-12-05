/* Approved classroom-only cache. Never cache account, admin or sign-in routes. */
'use strict';
const prefix = new URL(self.registration.scope).pathname;
const metadata = 'luisa-room-metadata-v1-' + prefix;
const marker = new URL('room-cache-state', self.registration.scope).href;
let working = false;
let updateRequested = false;
const pinUrl = id => new URL('room-pin/' + id, self.registration.scope).href;
async function readPin(id) {
  if (!id) return null;
  const response = await (await caches.open(metadata)).match(pinUrl(id));
  return response ? response.text() : null;
}
async function pin(id, name) {
  if (id) await (await caches.open(metadata)).put(pinUrl(id), new Response(name));
}
const forbidden = url => !url.href.startsWith(self.registration.scope) ||
  /^(?:randomiser(?:[/.?-]|$)|admin(?:\/|$)|login(?:\?|$)|logout(?:\?|$)|change-password|preferences|recent-chapters|session-status|room(?:[/?-]|$))/.test(url.href.slice(self.registration.scope.length));
async function inform(text) {
  for (const client of await self.clients.matchAll()) client.postMessage({type: 'room-status', text});
}
async function state() {
  const response = await (await caches.open(metadata)).match(marker);
  return response ? response.json() : null;
}
async function clear() {
  for (const name of await caches.keys()) if (name.startsWith('luisa-room-') && name.endsWith('-' + prefix)) await caches.delete(name);
}
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('message', event => {
  if (event.data?.type === 'room-revoke') event.waitUntil(clear());
  if (event.data?.type === 'room-update') event.waitUntil((async () => {
    const current = await state();
    if (event.source?.id && current && !await readPin(event.source.id)) await pin(event.source.id, current.name);
    await update();
  })());
});
async function update() {
  // An online event and a manual refresh can overlap. Preserve the later
  // request so it checks the newest manifest after the active download ends.
  if (working) { updateRequested = true; return; }
  working = true;
  try {
    const response = await fetch(new URL('room-pack', self.registration.scope), {cache: 'no-store', redirect: 'error'});
    if ([401, 403].includes(response.status)) { await clear(); await inform('Classroom approval required'); return; }
    if (!response.ok) throw Error('manifest');
    const pack = await response.json();
    const current = await state();
    const name = 'luisa-room-' + pack.device + '-' + pack.revision + '-' + prefix;
    if (current?.name === name) { await inform('Ready offline · up to date'); return; }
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
    for (const old of await caches.keys()) if (old.startsWith('luisa-room-') && old.endsWith('-' + prefix) && ![name, current?.name, metadata].includes(old) && !pinned.has(old)) await caches.delete(old);
    const staged = await caches.open(name);
    const entries = Object.entries(pack.files).filter(([path]) => !forbidden(new URL(path, self.registration.scope)));
    const oldCache = current && await caches.open(current.name);
    const estimate = await navigator.storage.estimate();
    const needed = entries.reduce((n, [, info]) => n + info.bytes, 0);
    if (estimate.quota && estimate.quota - estimate.usage < needed * 1.1) {
      await inform(current ? 'Ready offline · more storage needed for update' : 'More storage needed for offline download');
      return;
    }
    let count = 0;
    for (const [path, info] of entries) {
      const url = new URL(path, self.registration.scope);
      if (!await staged.match(url)) {
        const previous = current?.files?.[path];
        if (previous?.sha256 === info.sha256 && oldCache &&
            (!path.endsWith('.html') || current.htmlTransform === pack.htmlTransform)) {
          const reusable = await oldCache.match(url);
          if (reusable) { await staged.put(url, reusable); count++; continue; }
        }
        const asset = await fetch(url, {cache: 'no-store', redirect: 'error'});
        if (!asset.ok) throw Error('download');
        const bytes = await asset.clone().arrayBuffer();
        // HTML is decorated by the authenticated gateway. Other bytes must match the release.
        if (!path.endsWith('.html')) {
          const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(x => x.toString(16).padStart(2, '0')).join('');
          if (hash !== info.sha256 || bytes.byteLength !== info.bytes) throw Error('integrity');
        }
        await staged.put(url, asset);
      }
      count++;
      if (count % 25 === 0) await inform('Downloading offline resources · ' + count + '/' + entries.length);
    }
    // The root URL and index.html are the same content but distinct cache keys.
    const index = await staged.match(new URL('index.html', self.registration.scope));
    if (index) await staged.put(self.registration.scope, index);
    const helperUrl = new URL('room-client.js', self.registration.scope);
    const helper = await fetch(helperUrl, {cache: 'no-store', redirect: 'error'});
    if (!helper.ok) throw Error('client');
    await staged.put(helperUrl, helper);
    await (await caches.open(metadata)).put(marker, new Response(JSON.stringify({name, revision: pack.revision, files: pack.files, htmlTransform: pack.htmlTransform})));
    for (const client of await self.clients.matchAll()) if (!await readPin(client.id)) await pin(client.id, name);
    await inform('Ready offline · latest version downloaded');
    // Keep one previous complete pack so an open older lesson remains self-consistent.
    for (const old of await caches.keys()) if (old.startsWith('luisa-room-') && old.endsWith('-' + prefix) && ![name, current?.name, metadata].includes(old) && !pinned.has(old)) await caches.delete(old);
  } catch {
    await inform(await state() ? 'Ready offline · update will retry' : 'Download incomplete · reconnect to finish');
  } finally {
    working = false;
    if (updateRequested) { updateRequested = false; await update(); }
  }
}
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  if (/^login(?:[?\/]|$)/.test(url.href.slice(self.registration.scope.length))) {
    event.respondWith((async () => { await clear(); return fetch(event.request); })());
    return;
  }
  if (/^logout(?:[?\/]|$)/.test(url.href.slice(self.registration.scope.length))) {
    event.respondWith((async () => {
      try {
        const response = await fetch(event.request);
        if (!(response.redirected && new URL(response.url).pathname.endsWith('/room'))) await clear();
        return response;
      } catch {
        return new Response('Cannot contact Luisa to sign out. Downloaded classroom resources remain available.', {status:503, headers:{'Content-Type':'text/plain'}});
      }
    })());
    return;
  }
  if (event.request.method !== 'GET' || (forbidden(url) && !url.pathname.endsWith('/room-client.js'))) return;
  event.respondWith((async () => {
    const selected = await state();
    if (event.request.mode === 'navigate' && selected) {
      if (event.resultingClientId) await pin(event.resultingClientId, selected.name);
      if (event.clientId) await pin(event.clientId, selected.name);
    }
    if (event.request.mode !== 'navigate') {
      const pinnedName = await readPin(event.clientId);
      const pinnedCache = pinnedName && await caches.open(pinnedName);
      const cached = pinnedCache && await pinnedCache.match(event.request);
      if (cached) return cached;
    }
    try {
      const response = await fetch(event.request);
      if (response.redirected && new URL(response.url).pathname.endsWith('/login')) { await clear(); return response; }
      if (response.status >= 500) throw Error('temporary service failure');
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
      const packName = event.request.mode === 'navigate' ? current?.name : (await readPin(event.clientId) || current?.name);
      const cached = packName && await (await caches.open(packName)).match(url.href.split('#')[0]);
      if (cached) return cached;
      const bare = new URL(url); bare.search = '';
      const resource = packName && await (await caches.open(packName)).match(bare);
      return resource || new Response('This resource has not finished downloading. Reconnect to prepare it.', {status: 503, headers: {'Content-Type':'text/plain'}});
    }
  })());
});
