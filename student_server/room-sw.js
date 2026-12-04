/* Approved classroom-only cache. Never cache account, admin or sign-in routes. */
'use strict';
const prefix = new URL(self.registration.scope).pathname;
const metadata = 'luisa-room-metadata-v1-' + prefix;
const marker = new URL('room-cache-state', self.registration.scope).href;
let working = false;
const forbidden = url => !url.href.startsWith(self.registration.scope) ||
  /^(?:admin(?:\/|$)|login(?:\?|$)|logout(?:\?|$)|change-password|preferences|recent-chapters|session-status|room(?:[/?-]|$))/.test(url.href.slice(self.registration.scope.length));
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
  if (event.data?.type === 'room-update') event.waitUntil(update());
});
async function update() {
  if (working) return;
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
    for (const old of await caches.keys()) if (old.startsWith('luisa-room-') && old.endsWith('-' + prefix) && ![name, current?.name, metadata].includes(old)) await caches.delete(old);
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
        if (previous?.sha256 === info.sha256 && oldCache) {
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
    await (await caches.open(metadata)).put(marker, new Response(JSON.stringify({name, revision: pack.revision, files: pack.files})));
    await inform('Ready offline · latest version downloaded');
    // Keep one previous complete pack so an open older lesson remains self-consistent.
    for (const old of await caches.keys()) if (old.startsWith('luisa-room-') && old.endsWith('-' + prefix) && ![name, current?.name, metadata].includes(old)) await caches.delete(old);
  } catch {
    await inform(await state() ? 'Ready offline · update will retry' : 'Download incomplete · reconnect to finish');
  } finally { working = false; }
}
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  if (/^(?:login|logout)(?:[?\/]|$)/.test(url.href.slice(self.registration.scope.length))) {
    event.respondWith((async () => { await clear(); return fetch(event.request); })());
    return;
  }
  if (event.request.method !== 'GET' || (forbidden(url) && !url.pathname.endsWith('/room-client.js'))) return;
  event.respondWith((async () => {
    try {
      const response = await fetch(event.request);
      if (response.redirected && new URL(response.url).pathname.endsWith('/login')) await clear();
      return response;
    } catch {
      const current = await state();
      const cached = current && await (await caches.open(current.name)).match(url.href.split('#')[0]);
      if (cached) return cached;
      const bare = new URL(url); bare.search = '';
      const resource = current && await (await caches.open(current.name)).match(bare);
      return resource || new Response('This resource has not finished downloading. Reconnect to prepare it.', {status: 503, headers: {'Content-Type':'text/plain'}});
    }
  })());
});
