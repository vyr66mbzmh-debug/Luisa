/* Public owner edition only; AL uses the separately authenticated teacher worker. */
(async()=>{
 'use strict';
 if(window!==window.top||!('serviceWorker'in navigator)||location.protocol==='file:')return;
 const root=new URL('.',document.currentScript.src),preference='luisa-automatic-offline-v1';
 // Board registration is site-specific. Never infer physical identity
 // from a room login, orientation or the number of pixels on a desktop.
 const policy='luisa-board-online-'+encodeURIComponent(root.pathname);
 const model=/iiyama|iiware|TE[0-9]{4}MIS/i;
 async function onBoard(){
  if(model.test(navigator.userAgent))return true;

  if(/Android/i.test(navigator.userAgent)){
   try{if(model.test((await navigator.userAgentData?.getHighEntropyValues(['model']))?.model))return true;}catch{}
   if(Math.max(screen.width,screen.height)>=1800 && navigator.maxTouchPoints>0)return true;
  }
  try{return localStorage.getItem(policy)==='yes' || await caches.has(policy);}catch{return true;}
 }
 async function useBoard(){
  enabled=false;clearTimeout(retry);
  try{
   try{localStorage.setItem(policy,'yes');localStorage.removeItem(preference);}catch{}
   await caches.open(policy);
   const reg=await navigator.serviceWorker.register(new URL('sw.js',root),{scope:root.pathname});
   if(reg.waiting || reg.installing)await navigator.serviceWorker.ready;
   text('Classroom · online only. Use ADA for downloads.');
   if(/\/offline(?:\.html)?$/.test(location.pathname)){
    const main=document.querySelector('main');
    if(!main)return;
    const title=document.createElement('h1');title.textContent='Classroom board · online only';
    const info=document.createElement('p');
    info.textContent='Use ADA for offline lessons. Check each browser and profile separately.';
    const remove=document.createElement('button');remove.textContent='Remove Luisa downloads from this site';
    remove.onclick=async()=>{
     remove.disabled=true;
     try{
      if(reg.waiting)throw Error();
      const worker=(await navigator.serviceWorker.ready).active;
      const result=await request(worker,'board-clear');
      if(result.type!=='board-cleared')throw Error();
      info.textContent='Luisa downloads cleared for this site in this browser. Check other browsers separately.';
     }catch{info.textContent='Removal unconfirmed. Close all Luisa windows, reopen this page and try again.';remove.disabled=false;}
    };
    for(const child of main.children)child.hidden=true;
    main.prepend(title,info,remove);
   }
  }catch{text('Online only · board storage settings unavailable. Check this site manually.');}
 }
 const box=document.createElement('aside');box.id='automatic-offline-status';box.setAttribute('role','status');
 box.style.cssText='position:fixed;bottom:8px;right:12px;z-index:9999;background:#fff;color:#183957;border:1px solid #bd9450;border-radius:5px;padding:4px 9px;font:12px system-ui;max-width:calc(100% - 24px);pointer-events:none';
 document.body.append(box);let busy=false,pending=false,enabled=false,retry=null;
 try{enabled=localStorage.getItem(preference)==='enabled';}catch{/* Explicit enablement still works for this window. */}
 // Keep the one-time interactive choice clear of lesson controls. Once
 // enabled, the counter is passive and never intercepts writing/navigation.
 let placementFrame=0;
 function place(){
  placementFrame=0;box.style.bottom='8px';if(enabled)return;
  const controls=[...document.querySelectorAll('button,a,input,select,textarea,[role="button"]')].filter(n=>!box.contains(n));
  for(let pass=0;pass<12;pass++){
   const r=box.getBoundingClientRect();let top=r.bottom;
   for(const node of controls){const c=node.getBoundingClientRect();if(c.width&&c.height&&c.left<r.right&&c.right>r.left&&c.top<r.bottom&&c.bottom>r.top)top=Math.min(top,c.top);}
   if(top===r.bottom)break;
   box.style.bottom=Math.min(innerHeight-box.offsetHeight-8,innerHeight-top+8)+'px';
  }
 }
 function schedulePlacement(){if(!placementFrame)placementFrame=requestAnimationFrame(place);}
 new MutationObserver(changes=>{if(changes.some(c=>!box.contains(c.target)))schedulePlacement();}).observe(document.body,{childList:true,subtree:true});
 new ResizeObserver(schedulePlacement).observe(box);
 window.addEventListener('resize',schedulePlacement);window.addEventListener('scroll',schedulePlacement,{passive:true});
 function prompt(){const button=document.createElement('button');button.type='button';button.textContent='Enable automatic downloads';button.style.cssText='font:inherit;color:inherit;background:none;border:0;padding:3px;cursor:pointer;pointer-events:auto';button.onclick=()=>{enabled=true;try{localStorage.setItem(preference,'enabled');}catch{}update();};box.replaceChildren(button);schedulePlacement();}
 function progressText(p){if(p.type==='complete'){text('Ready offline · latest version downloaded');return;}if(p.checking){if(!box.textContent.includes('Downloading updates'))text('Checking saved files…');}else if(p.filesTotal)text('Downloading updates · '+p.filesDone+'/'+p.filesTotal+' files');}
 navigator.serviceWorker.addEventListener('message',e=>{if(enabled&&e.data?.type==='automatic-progress'&&e.data.progress?.type==='progress')progressText(e.data.progress);});
 function text(value){if(box.textContent!==value)box.textContent=value;}
 const registration=()=>navigator.serviceWorker.register(new URL('sw.js',root),{scope:root.pathname});
 function request(worker,type,args={},progress){return new Promise((resolve,reject)=>{const channel=new MessageChannel();let timer;const reset=()=>{clearTimeout(timer);timer=setTimeout(()=>{channel.port1.close();reject(Error('Download paused'));},120000);};reset();channel.port1.onmessage=e=>{reset();if(e.data.type==='progress'){progress?.(e.data);return;}clearTimeout(timer);channel.port1.close();e.data.type==='error'?reject(Object.assign(Error(e.data.message),{quota:e.data.quota})):resolve(e.data);};worker.postMessage({type,...args},[channel.port2]);});}
 async function update(){
  if(!enabled||await onBoard())return;if(busy){pending=true;return;}busy=true;clearTimeout(retry);schedulePlacement();
  try{
   if(!navigator.onLine){text('Offline · using downloaded resources');return;}
   if(!box.textContent.includes('Downloading updates'))text('Checking offline updates…');
   try{navigator.storage?.persist?.().catch(()=>{});}catch{/* Persistence is optional. */}
   const registered=await registration();
   if(registered.waiting){text('App update ready · close and reopen Luisa');return;}
   const worker=(await navigator.serviceWorker.ready).active;if(!worker)throw Error('Worker unavailable');
   const saved=await request(worker,'status',{summary:true});if(saved.progress&&saved.progress.type!=='complete')progressText(saved.progress);else text(saved.active?'Checking saved files…':'Checking offline updates…');
   await request(worker,'download',{ids:[],all:true,summary:true},progressText);
   // Another open page may already be pruning old generations. A completed,
   // verified download remains ready; cleanup can retry on the next check.
   await request(worker,'cleanup',{summary:true}).catch(()=>{});
   text('Ready offline · latest version downloaded');
  }catch(error){text(error.quota||error.name==='QuotaExceededError'?'Offline update needs more storage · free space and reopen Luisa':'Offline update paused · will retry while open');retry=setTimeout(update,60000);}
  finally{busy=false;if(pending){pending=false;update();}}
 }
 if(await onBoard()){await useBoard();return;}
 if(/\/offline(?:\.html)?$/.test(location.pathname)){
  const action=document.createElement('button');
  action.textContent='Use this browser as a classroom board';
  action.onclick=()=>{if(confirm('Keep this site online only and use ADA for classroom downloads?'))useBoard();};
  document.querySelector('main')?.append(action);
 }
 if(enabled)update();else prompt();
 window.addEventListener('online',update);window.addEventListener('offline',()=>{if(enabled)text('Offline · using downloaded resources');});
 window.addEventListener('storage',e=>{if(e.key===policy&&e.newValue==='yes'){useBoard();return;}if(e.key===preference&&e.newValue==='enabled'){enabled=true;update();}});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')update();});
 setInterval(update,15*60*1000);
 window.addEventListener('beforeprint',()=>box.hidden=true);window.addEventListener('afterprint',()=>box.hidden=false);
})();
