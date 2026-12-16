/* Automatic classroom downloads; the worker owns resumable verified packs. */
(() => {
  if (!('serviceWorker' in navigator) || window !== window.top) return;
  const root = new URL('.', document.currentScript.src);
  const personal = new URL(document.currentScript.src).searchParams.get('mode') === 'teacher';
  const status = document.createElement('aside');
  status.setAttribute('role', 'status');
  status.style.cssText = 'position:fixed;bottom:8px;right:12px;z-index:9999;background:#fff;color:#183957;border:1px solid #bd9450;border-radius:5px;padding:4px 9px;font:12px system-ui;pointer-events:none';
  status.textContent = 'Restoring download progress…';
  document.body.append(status);
  let retry;
  navigator.serviceWorker.addEventListener('message', event => {
    if (event.data?.type !== 'room-status') return;
    status.textContent = event.data.text;
    clearTimeout(retry);
    if(/retry|incomplete/.test(event.data.text)&&navigator.onLine)retry=setTimeout(update,60000);
  });
  async function update() {
    try {
      try { navigator.storage?.persist?.().catch(() => {}); } catch { /* Persistence is optional. */ }
      const registration = await navigator.serviceWorker.register(new URL('room-sw.js' + (personal ? '?mode=teacher' : ''), root), {scope: root.pathname});
      const ready = await navigator.serviceWorker.ready;
      const worker=ready.active || registration.active || registration.waiting;
      worker?.postMessage({type:'room-status'});
      if(navigator.onLine)worker?.postMessage({type: 'room-update',automatic:true});
    } catch { status.textContent = 'Offline setup needs attention'; }
  }
  navigator.serviceWorker.addEventListener('controllerchange',update);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')update();});
  window.addEventListener('online', update);
  window.addEventListener('offline', () => { status.textContent = 'Offline · using downloaded resources'; });
  update();
  setInterval(update, 15 * 60 * 1000);
  async function permission() {
    try {
      const result = await fetch(new URL(personal ? 'teacher-status' : 'room-status', root), {cache: 'no-store', redirect: 'error'});
      if ([401,403].includes(result.status)) {
        if(!personal||result.status===403)navigator.serviceWorker.controller?.postMessage({type:'room-revoke'});
        location.replace(new URL(personal ? 'login' : 'room', root));
      }
    } catch { /* Connectivity failure keeps the approved offline pack usable. */ }
  }
  // Only rooms support bulk logout. Personal sessions keep their existing
  // lock-and-login flow without racing an explicit sign-in on reconnect.
  if (!personal) {
    window.addEventListener('online', permission);
    window.addEventListener('pageshow', permission);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) permission(); });
  }
  setInterval(permission, 10000);
})();
