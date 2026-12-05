/* Automatic classroom downloads; the worker owns resumable verified packs. */
(() => {
  if (!('serviceWorker' in navigator) || window !== window.top) return;
  const root = new URL('.', document.currentScript.src);
  const personal = new URL(document.currentScript.src).searchParams.get('mode') === 'teacher';
  const status = document.createElement('aside');
  status.setAttribute('role', 'status');
  status.style.cssText = 'position:fixed;bottom:8px;right:12px;z-index:9999;background:#fff;color:#183957;border:1px solid #bd9450;border-radius:5px;padding:4px 9px;font:12px system-ui;pointer-events:none';
  status.textContent = 'Preparing offline resources…';
  document.body.append(status);
  navigator.serviceWorker.addEventListener('message', event => {
    if (event.data?.type !== 'room-status') return;
    status.textContent = event.data.text;
  });
  async function update() {
    try {
      await navigator.storage?.persist?.();
      const registration = await navigator.serviceWorker.register(new URL('room-sw.js' + (personal ? '?mode=teacher' : ''), root), {scope: root.pathname});
      await navigator.serviceWorker.ready;
      (registration.active || registration.waiting)?.postMessage({type: 'room-update'});
    } catch { status.textContent = 'Offline setup needs attention'; }
  }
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
  setInterval(permission, 10000);
})();
