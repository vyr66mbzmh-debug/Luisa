/* Temporary, per-slide teaching ink. Never stored in accounts or exported to print. */
(() => {
  'use strict';
  const region = document.getElementById('slide-region');
  const next = document.getElementById('next-step');
  const actions = document.querySelector('.slide-actions,header .controls');
  if (!region || !next || !actions || document.getElementById('slide-pen')) return;
  const pen = document.createElement('button');
  pen.id = 'slide-pen'; pen.className = 'slide-icon'; pen.type = 'button';
  pen.setAttribute('aria-label', 'Write on slide'); pen.title = 'Write on slide';
  pen.setAttribute('aria-pressed', 'false');
  pen.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m12 3 7 11-7 7-7-7 7-11Zm0 0v9m-3 6h6"/><circle cx="12" cy="13" r="1.5"/></svg>';
  const download = actions.querySelector('a[aria-label="Offline downloads"]');
  if (download) download.replaceWith(pen); else actions.insertBefore(pen, actions.querySelector('#slide-calculator') || null);
  const layer = document.createElement('canvas');
  layer.className = 'slide-ink'; layer.setAttribute('aria-label', 'Handwriting layer');
  const tools = document.createElement('div'); tools.className = 'ink-tools'; tools.hidden = true;
  tools.setAttribute('role','group'); tools.setAttribute('aria-label','Pen settings');
  tools.innerHTML = '<label>Colour <select aria-label="Pen colour"><option value="#183957">Navy</option><option value="#171717">Black</option><option value="#1955b5">Blue</option><option value="#b5272d">Red</option><option value="#277146">Green</option><option value="#a47b32">Gold</option></select></label><label>Width <select aria-label="Pen width"><option value="2">Fine</option><option value="4" selected>Medium</option><option value="7">Broad</option></select></label><button type="button" data-ink="eraser" aria-pressed="false">Eraser</button><button type="button" data-ink="undo">Undo</button><button type="button" data-ink="clear">Clear ink</button><button type="button" data-ink="all">Clear all slides</button>';
  region.append(layer, tools);
  const ctx=layer.getContext('2d'), pages=new Map();
  let writing=false, erasing=false, current=null, pointer=null;
  const key=()=>location.pathname+location.search+location.hash+'|'+(document.getElementById('slide-select')?.value || document.getElementById('slide-number')?.textContent || '0');
  let pageKey=key();
  const strokes=()=>{if(!pages.has(pageKey))pages.set(pageKey,[]);return pages.get(pageKey);};
  function redraw(){
    const w=region.clientWidth,h=region.clientHeight,dpr=Math.min(devicePixelRatio||1,3);
    layer.width=Math.round(w*dpr);layer.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
    for(const s of strokes()){
      ctx.strokeStyle=s.colour;ctx.fillStyle=s.colour;ctx.lineCap='round';ctx.lineJoin='round';
      if(s.points.length===1){const p=s.points[0];ctx.beginPath();ctx.arc(p.x*w,p.y*h,s.width/2,0,Math.PI*2);ctx.fill();}
      for(let i=1;i<s.points.length;i++){
        const a=s.points[i-1],b=s.points[i],dx=(b.x-a.x)*w,dy=(b.y-a.y)*h;
        const angle=Math.atan2(dy,dx), nib=.38+.82*Math.abs(Math.sin(angle-Math.PI/4));
        const pressure=b.pressure>0?Math.max(.5,Math.min(1.5,.55+b.pressure)):1;
        const speed=Math.hypot(dx,dy)/Math.max(1,b.t-a.t);
        ctx.lineWidth=s.width*nib*pressure/(1+Math.min(speed,3)*.10);
        ctx.beginPath();ctx.moveTo(a.x*w,a.y*h);ctx.lineTo(b.x*w,b.y*h);ctx.stroke();
      }
    }
  }
  function mode(on){writing=on;current=null;pointer=null;layer.classList.toggle('writing',on);tools.hidden=!on;pen.setAttribute('aria-pressed',String(on));pen.setAttribute('aria-label',on?'Clear writing and reveal next step':'Write on slide');pen.title=on?'Clear writing and reveal next step':'Write on slide';redraw();}
  pen.addEventListener('click',()=>{if(writing){pages.set(pageKey,[]);mode(false);if(!next.disabled)next.click();}else mode(true);});
  function point(e){const r=layer.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height,pressure:e.pointerType==='pen'?e.pressure:0,t:e.timeStamp};}
  function erase(p){const w=layer.clientWidth,h=layer.clientHeight;const near=(a,b)=>{const dx=(b.x-a.x)*w,dy=(b.y-a.y)*h;const len=dx*dx+dy*dy;const t=len?Math.max(0,Math.min(1,((p.x-a.x)*w*dx+(p.y-a.y)*h*dy)/len)):0;return Math.hypot((p.x-a.x)*w-t*dx,(p.y-a.y)*h-t*dy)<15;};pages.set(pageKey,strokes().filter(s=>!s.points.some((v,i)=>near(s.points[Math.max(0,i-1)],v))));}
  // Capture before the players' tap/swipe listeners: writing never navigates or reveals.
  for(const name of ['pointerdown','pointermove','pointerup','pointercancel','click','dblclick','touchstart','touchmove','touchend','wheel','contextmenu']){
    document.addEventListener(name,e=>{
      if(e.target!==layer)return;e.preventDefault();e.stopImmediatePropagation();
      if(!writing)return;
      if(name==='pointerdown'&&e.button===0&&pointer===null){pointer=e.pointerId;layer.setPointerCapture(pointer);const p=point(e);if(erasing)erase(p);else{current={colour:tools.querySelector('[aria-label="Pen colour"]').value,width:Number(tools.querySelector('[aria-label="Pen width"]').value),points:[p]};strokes().push(current);}redraw();}
      if(name==='pointermove'&&e.pointerId===pointer){for(const v of (e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e])){const p=point(v);if(erasing)erase(p);else current?.points.push(p);}redraw();}
      if((name==='pointerup'||name==='pointercancel')&&e.pointerId===pointer){if(layer.hasPointerCapture(pointer))layer.releasePointerCapture(pointer);current=null;pointer=null;}
    },{capture:true,passive:false});
  }
  document.addEventListener('keydown',e=>{if(writing&&!e.target.closest('button,a,summary,select,input,textarea')&&['Space','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();}},true);
  tools.addEventListener('click',e=>{const action=e.target.dataset.ink;if(!action)return;if(action==='eraser'){erasing=!erasing;e.target.setAttribute('aria-pressed',String(erasing));}if(action==='undo')strokes().pop();if(action==='clear')pages.set(pageKey,[]);if(action==='all')pages.clear();redraw();});
  const changed=()=>{const newKey=key();if(newKey!==pageKey){pageKey=newKey;mode(false);}};
  document.getElementById('slide-select')?.addEventListener('change',()=>queueMicrotask(changed));
  for(const id of ['previous','next'])document.getElementById(id)?.addEventListener('click',()=>queueMicrotask(changed));
  document.getElementById('reset')?.addEventListener('click',()=>{pages.set(pageKey,[]);mode(false);});
  new MutationObserver(changed).observe(document.getElementById('slide-content')||region,{childList:true});
  window.addEventListener('hashchange',changed);new ResizeObserver(redraw).observe(region);
})();
