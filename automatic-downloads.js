/* Public owner edition only; AL uses the separately authenticated teacher worker. */
(()=>{
 'use strict';
 if(window!==window.top||!('serviceWorker'in navigator)||location.protocol==='file:')return;
 const root=new URL('.',document.currentScript.src),preference='luisa-automatic-offline-v1';
 const box=document.createElement('aside');box.id='automatic-offline-status';box.setAttribute('role','status');
 box.style.cssText='position:fixed;bottom:8px;right:12px;z-index:9999;background:#fff;color:#183957;border:1px solid #bd9450;border-radius:5px;padding:4px 9px;font:12px system-ui;max-width:calc(100% - 24px)';
 document.body.append(box);let busy=false,pending=false,enabled=false,retry=null;
 try{enabled=localStorage.getItem(preference)==='enabled';}catch{/* Explicit enablement still works for this window. */}
 function prompt(){const button=document.createElement('button');button.type='button';button.textContent='Enable automatic downloads';button.style.cssText='font:inherit;color:inherit;background:none;border:0;padding:3px;cursor:pointer';button.onclick=()=>{enabled=true;try{localStorage.setItem(preference,'enabled');}catch{}update();};box.replaceChildren(button);}
 function text(value){if(box.textContent!==value)box.textContent=value;}
 const registration=()=>navigator.serviceWorker.register(new URL('sw.js',root),{scope:root.pathname});
 function request(worker,type,args={},progress){return new Promise((resolve,reject)=>{const channel=new MessageChannel();let timer;const reset=()=>{clearTimeout(timer);timer=setTimeout(()=>{channel.port1.close();reject(Error('Download paused'));},120000);};reset();channel.port1.onmessage=e=>{reset();if(e.data.type==='progress'){progress?.(e.data);return;}clearTimeout(timer);channel.port1.close();e.data.type==='error'?reject(Error(e.data.message)):resolve(e.data);};worker.postMessage({type,...args},[channel.port2]);});}
 async function update(){
  if(!enabled)return;if(busy){pending=true;return;}busy=true;clearTimeout(retry);
  try{
   if(!navigator.onLine){text('Offline · using downloaded resources');return;}
   text('Checking offline updates…');await navigator.storage?.persist?.();const registered=await registration();
   if(registered.waiting){text('App update ready · close and reopen Luisa');return;}
   const worker=(await navigator.serviceWorker.ready).active;if(!worker)throw Error('Worker unavailable');
   const [snapshot,catalogue]=await Promise.all([request(worker,'status'),request(worker,'catalogue')]);
   if(snapshot.active?.revision===catalogue.catalogue.revision&&snapshot.packs.length===catalogue.catalogue.packs.length&&snapshot.packs.every(p=>p.ready)){text('Ready offline · up to date');return;}
   await request(worker,'download',{ids:[],all:true},p=>text(p.checking?'Checking saved files…':p.filesTotal?'Downloading updates · '+p.filesDone+'/'+p.filesTotal+' files':'Checking saved files…'));
   await request(worker,'cleanup');
   text('Ready offline · latest version downloaded');
  }catch(error){text(/storage|space|quota/i.test(error.message)?'Offline update needs more storage · free space and reopen Luisa':'Offline update paused · will retry while open');retry=setTimeout(update,60000);}
  finally{busy=false;if(pending){pending=false;update();}}
 }
 if(enabled)update();else prompt();
 window.addEventListener('online',update);window.addEventListener('offline',()=>{if(enabled)text('Offline · using downloaded resources');});
 window.addEventListener('storage',e=>{if(e.key===preference&&e.newValue==='enabled'){enabled=true;update();}});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')update();});
 setInterval(update,15*60*1000);
 window.addEventListener('beforeprint',()=>box.hidden=true);window.addEventListener('afterprint',()=>box.hidden=false);
})();
