/* luisa-recovery-v1.54 Automatic classroom downloads; the worker owns resumable verified packs. */
(() => {
  if (!('serviceWorker' in navigator) || window !== window.top) return;
  const root = new URL('.', document.currentScript.src);
  const personal = new URL(document.currentScript.src).searchParams.get('mode') === 'teacher';
  const status = document.createElement('aside');
  status.setAttribute('role', 'status');
  status.style.cssText = 'position:fixed;bottom:8px;right:12px;z-index:9999;background:#fff;color:#183957;border:1px solid #bd9450;border-radius:5px;padding:4px 9px;font:12px system-ui;pointer-events:none;max-width:calc(100vw - 44px)';
  status.textContent = 'Restoring download progress…';
  document.body.append(status);
  const button=document.createElement('button');
  button.type='button';
  button.textContent='Retry download';
  button.style.cssText='pointer-events:auto;cursor:pointer;margin-left:6px;background:#183957;color:white;border:0;border-radius:4px;padding:6px 9px;font:inherit';
  button.addEventListener('click',()=>update(false));
  let retry, previous, stopped=false, lastProgress=Date.now(), failures=0;
  const boardScreen=/iiyama|iiware|TE[0-9]{4}MIS/i.test(navigator.userAgent) ||
    (/Android/i.test(navigator.userAgent) && Math.max(screen.width,screen.height)>=1800 && navigator.maxTouchPoints>0);
  if(personal && boardScreen){
    status.textContent='Online only · Use a registered room account for board downloads.';
    return;
  }
  navigator.serviceWorker.addEventListener('message', event => {
    if (event.data?.type !== 'room-status') return;
    status.textContent = event.data.text;
    lastProgress=Date.now();
    if(!personal)stopped=event.data.text.startsWith('Online only');
    clearTimeout(retry);
    if(!personal && event.data.text.startsWith('Ready offline'))failures=0;
    if(!personal && event.data.text.startsWith('Download paused')){
      retry=setTimeout(()=>{if(navigator.onLine&&!stopped)update();},Math.min(300000,15000*2**Math.min(5,failures++)));
    }else if(event.data.retryable)status.append(button);
    else if(personal && /retry|incomplete/.test(event.data.text)&&navigator.onLine)retry=setTimeout(update,60000);
  });
  async function update(automatic=true) {
    // Event handlers pass the event itself. Only the button queues a manual retry.
    automatic=automatic!==false;
    try {
      try { navigator.storage?.persist?.().catch(() => {}); } catch { /* Persistence is optional. */ }
      const registration = await navigator.serviceWorker.register(new URL('room-sw.js' + (personal ? '?mode=teacher' : ''), root), {scope: root.pathname});
      const ready = await navigator.serviceWorker.ready;
      const worker=ready.active || registration.active || registration.waiting;
      if(automatic && (personal || !navigator.onLine))worker?.postMessage({type:'room-status'});
      if(navigator.onLine && (!stopped || !automatic))worker?.postMessage({type:'room-update',automatic});
      else if(!navigator.onLine && !stopped)status.textContent='Offline · reconnect to check downloads';
    } catch { status.textContent = 'Offline setup needs attention'; }
  }
  navigator.serviceWorker.addEventListener('controllerchange',update);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')update();});
  window.addEventListener('online', update);
  window.addEventListener('offline', () => { if(!stopped)status.textContent = 'Offline · check downloaded resources'; });
  update();
  setInterval(update, 15 * 60 * 1000);
  async function permission() {
    try {
      const result = await fetch(new URL(personal ? 'teacher-status' : 'room-status', root), {cache: 'no-store', redirect: 'error'});
      if(!personal && result.ok){
        const state=result.headers.get('X-Luisa-Board');
        if(state==='blocked' && previous!=='blocked')navigator.serviceWorker.controller?.postMessage({type:'room-stop'});
        // A killed worker leaves no timer behind. A visible tab can wake
        // its successor. Active transfers ignore duplicate automatic wakes.
        if(state==='checking' && Date.now()-lastProgress>45000){
          lastProgress=Date.now();
          navigator.serviceWorker.controller?.postMessage({type:'room-update',automatic:true});
        }
        if(state==='enabled' && (stopped || previous==='blocked' || previous==='unassigned' || previous==='cleared')){
          stopped=false;update();
        }
        previous=state;
      }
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
