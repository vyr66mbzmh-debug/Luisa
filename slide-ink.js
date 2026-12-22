/* Session-only teaching ink: never enters accounts, downloads or print. */
(()=>{
'use strict';
const revision=document.getElementById('revision-board');
const region=revision||document.getElementById('slide-region'),next=document.getElementById('next-step'),actions=document.querySelector('.revision-tools,.slide-actions,header .controls'),title=revision?document.querySelector('.revision-header h1'):document.getElementById('lesson-title');
if(!region||(!revision&&!next)||!actions||!title||document.getElementById('slide-pen'))return;
const header=title.closest('header'),geometry=window.LuisaInkGeometry;
const pen=document.createElement('button');pen.id='slide-pen';pen.className='slide-icon';pen.type='button';pen.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m12 3 7 11-7 7-7-7 7-11Zm0 0v9m-3 6h6"/><circle cx="12" cy="13" r="1.5"/></svg>';
const download=actions.querySelector('a[aria-label="Offline downloads"]');if(download)download.replaceWith(pen);else actions.insertBefore(pen,actions.querySelector('#slide-calculator'));
const tools=document.createElement('div');tools.className='ink-tools';tools.hidden=true;tools.setAttribute('role','group');tools.setAttribute('aria-label','Writing tools');
const choices=[['undo','Undo writing',''],['eraser','Rubber',''],['pen','Black pen','#171b20'],['pen','Red pen','#c43142'],['pen','Blue pen','#2974ad'],['pen','Green pen','#258456'],['highlight','Yellow highlighter','#f1e50b'],['highlight','Green highlighter','#72ed40'],['highlight','Cyan highlighter','#32dfe4'],['clear','Clear page',''],['laser','Laser','']];
for(const[kind,label,colour]of choices){const b=document.createElement('button');b.type='button';b.className='ink-tool';b.dataset.ink=kind;b.setAttribute('aria-label',label);b.title=label;if(!['clear','undo'].includes(kind))b.setAttribute('aria-pressed',String(label==='Black pen'));if(colour)b.style.setProperty('--ink-colour',colour);const pic=document.createElement('span');pic.className='ink-picture ink-'+kind;pic.setAttribute('aria-hidden','true');if(kind==='undo')pic.textContent='↶';if(kind==='clear')pic.innerHTML='<span class="ink-paper"></span><span class="ink-small-rubber"></span>';b.append(pic);tools.append(b);}
title.after(tools);
const layer=document.createElement('canvas');layer.className='slide-ink';layer.setAttribute('aria-label','Handwriting layer');const laserLayer=document.createElement('canvas');laserLayer.className='slide-laser';laserLayer.setAttribute('aria-hidden','true');const notice=document.createElement('span');notice.className='ink-notice';notice.setAttribute('role','status');region.append(layer,laserLayer,notice);
const ctx=layer.getContext('2d'),laserCtx=laserLayer.getContext('2d'),pages=new Map(),histories=new Map();
const widthMenu=document.createElement('div');widthMenu.className='ink-width-menu';widthMenu.hidden=true;
const slider=document.createElement('input');slider.type='range';slider.setAttribute('aria-label','Stroke thickness');widthMenu.append(slider);document.body.append(widthMenu);
const shapeKey='luisa.ink.shape-assistance.v1';let shapeAssistance=75;
try{const saved=localStorage.getItem(shapeKey);if(saved!==null&&Number.isFinite(Number(saved)))shapeAssistance=Math.max(0,Math.min(100,Number(saved)));}catch{}
const shapePanel=document.createElement('div');shapePanel.className='ink-shape-settings';
const shapeLabel=document.createElement('label');shapeLabel.textContent='Shape assistance';
const shapeSlider=document.createElement('input');shapeSlider.type='range';shapeSlider.min=0;shapeSlider.max=100;shapeSlider.step=1;shapeSlider.value=shapeAssistance;shapeSlider.setAttribute('aria-label','Shape assistance');shapeLabel.append(shapeSlider);
const shapeValue=document.createElement('output'),shapeHelp=document.createElement('p');shapeHelp.textContent='Hold for half a second. More assistance tidies rougher sketches.';
shapePanel.append(shapeLabel,shapeValue,shapeHelp);widthMenu.append(shapePanel);
function updateShapeSetting(){shapeValue.textContent=shapeAssistance===0?'Off':shapeAssistance+'% · '+(shapeAssistance<40?'Precise':shapeAssistance<70?'Balanced':'Forgiving');shapeSlider.setAttribute('aria-valuetext',shapeValue.textContent);}
shapeSlider.addEventListener('input',()=>{shapeAssistance=Number(shapeSlider.value);updateShapeSetting();try{localStorage.setItem(shapeKey,String(shapeAssistance));}catch{}});updateShapeSetting();
const widths=new Map();let selectedButton=tools.querySelector('[aria-label="Black pen"]'),eraserMode='stroke';
const undoButton=tools.querySelector('[data-ink=undo]');
function updateUndo(){undoButton.disabled=!(histories.get(pageKey)?.length);}
function saveAction(){const history=histories.get(pageKey)||[];// Completed strokes are immutable; copy only the live stroke for shape Undo.
const snapshot=strokes().map(s=>s===current?{...s,points:s.points.slice()}:s);history.push(snapshot);if(history.length>100)history.shift();histories.set(pageKey,history);updateUndo();}
function closeWidth(){widthMenu.hidden=true;}
function showWidth(button){const kind=button.dataset.ink,r=button.getBoundingClientRect();slider.min=kind==='pen'?1:8;slider.max=kind==='pen'?8:36;slider.step=kind==='pen'?.5:1;slider.value=widths.get(button)|| (kind==='pen'?3:18);const menuWidth=kind==='pen'?230:74;widthMenu.classList.toggle('with-shapes',kind==='pen');shapePanel.hidden=kind!=='pen';widthMenu.style.left=Math.max(4,Math.min(innerWidth-menuWidth-4,r.left+r.width/2-24))+'px';widthMenu.style.top=(r.bottom+4)+'px';widthMenu.hidden=false;slider.focus();}
slider.addEventListener('input',()=>widths.set(selectedButton,Number(slider.value)));
document.addEventListener('pointerdown',e=>{if(!widthMenu.contains(e.target)&&!tools.contains(e.target))closeWidth();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeWidth();});
let writing=false,tool='pen',colour='#171b20',pointer=null,current=null,holdTimer=null,frame=null,laserStroke=null,penSeen=false,lasers=[],lastMotion=null;
const key=()=>revision?document.body.dataset.id:location.pathname+location.search+location.hash+'|'+(document.getElementById('slide-select')?.value||document.getElementById('slide-number')?.textContent||'0');
let pageKey=key(),chapterKey=new URLSearchParams(location.search).get('chapter')||document.getElementById('chapter-select')?.value;
const strokes=()=>{if(!pages.has(pageKey))pages.set(pageKey,[]);return pages.get(pageKey);};
const size=()=>({w:region.clientWidth,h:region.clientHeight});
function fit(canvas,c){const{w,h}=size(),ratio=Math.max(2,window.devicePixelRatio||1),width=Math.max(1,Math.round(w*ratio)),height=Math.max(1,Math.round(h*ratio));if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}c.setTransform(width/Math.max(w,1),0,0,height/Math.max(h,1),0,0);return{w,h};}
function path(c,p,w,h,smooth=true){if(!p.length)return;c.moveTo(p[0].x*w,p[0].y*h);if(p.length===1){c.lineTo(p[0].x*w+.01,p[0].y*h);return;}if(smooth){for(let i=1;i<p.length-1;i++)c.quadraticCurveTo(p[i].x*w,p[i].y*h,(p[i].x+p[i+1].x)*w/2,(p[i].y+p[i+1].y)*h/2);c.lineTo(p.at(-1).x*w,p.at(-1).y*h);}else for(const q of p.slice(1))c.lineTo(q.x*w,q.y*h);}
// In a revision booklet the two panes scroll independently and an earlier
// answer can be inserted above a later one. Keep each stroke in the local
// coordinates of its artwork, so hiding, moving or scaling it moves the ink.
let anchor,areas;
function measureAreas(){
 const root=region.getBoundingClientRect();
 const rect=node=>{
  const r=node.getBoundingClientRect();
  return {x:r.left-root.left,y:r.top-root.top,w:r.width,h:r.height};
 };
 const panes=['.paper-scroll','#pane'].map(q=>rect(region.querySelector(q)));
 const bounds=panes.map(p=>'M'+p.x+' '+p.y+'h'+p.w+'v'+p.h+'h-'+p.w+'Z');
 layer.style.clipPath=laserLayer.style.clipPath='path("'+bounds.join(' ')+'")';
 const result=new Map();
 for(const node of region.querySelectorAll('[data-ink-anchor]')){
  const box=rect(node);
  if(!box.w||!box.h)continue;
  // Combined diagrams open below the partial working. Project the ink
  // using the unchanged full drawing scale, clipping hidden lines.
  const aspect=Number(node.dataset.inkAspect);
  if(aspect){box.visible=box.h;box.h=aspect*box.w;}
  result.set(node.dataset.inkAnchor,{...box,pane:panes[node.closest('#pane')?1:0]});
 }
 result.set('left',panes[0]);result.set('right',panes[1]);
 return result;
}
function anchorAt(e){
 areas=measureAreas();
 const r=region.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
 const inside=p=>x>=p.x&&x<=p.x+p.w&&y>=p.y&&y<=p.y+(p.visible||p.h);
 let selected;
 for(const [name,box] of areas)if(inside(box)&&(!box.pane||inside(box.pane))){
  if(!selected||box.pane)selected=name;
 }
 return selected;
}
function setupStroke(c,s){
 if(!revision)return true;
 const box=areas.get(s.anchor);
 if(!box)return false;
 const p=box.pane||box;
 c.save();c.beginPath();c.rect(p.x,p.y,p.w,p.h);c.clip();
 if(box.visible){c.beginPath();c.rect(p.x,box.y,p.w,box.visible);c.clip();}
 c.translate(box.x,box.y);
 return true;
}
function draw(){
 frame=null;if(revision)areas=measureAreas();const{w,h}=fit(layer,ctx);ctx.clearRect(0,0,w,h);ctx.lineCap='round';ctx.lineJoin='round';
 for(const s of strokes()){if(!setupStroke(ctx,s))continue;const surface=areas?.get(s.anchor)||size();ctx.globalCompositeOperation=s.kind==='eraser'?'destination-out':'source-over';ctx.globalAlpha=s.kind==='highlight'?.3:1;ctx.strokeStyle=s.colour;ctx.lineWidth=s.width||(s.kind==='highlight'?18:s.kind==='eraser'?34:3);ctx.beginPath();if(s.shape?.kind==='circle')ctx.arc(s.shape.x*surface.w,s.shape.y*surface.h,s.shape.radius*Math.min(surface.w,surface.h),0,Math.PI*2);else if(s.shape){path(ctx,s.shape.points,surface.w,surface.h,false);if(s.shape.kind!=='line')ctx.closePath();}else path(ctx,s.points,surface.w,surface.h);ctx.stroke();if(revision)ctx.restore();}
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';const l=fit(laserLayer,laserCtx);laserCtx.clearRect(0,0,l.w,l.h);const now=performance.now();lasers=lasers.filter(s=>s.expires>now);
 for(const s of lasers){if(!setupStroke(laserCtx,s))continue;const surface=areas?.get(s.anchor)||size();laserCtx.lineCap='round';laserCtx.lineJoin='round';laserCtx.globalAlpha=s.expires===Infinity?1:Math.min(1,(s.expires-now)/200);laserCtx.strokeStyle='#ff1739';laserCtx.lineWidth=9;laserCtx.shadowColor='#ff1739';laserCtx.shadowBlur=12;laserCtx.beginPath();path(laserCtx,s.points,surface.w,surface.h);laserCtx.stroke();laserCtx.shadowBlur=0;laserCtx.strokeStyle='#fff';laserCtx.lineWidth=3;laserCtx.beginPath();path(laserCtx,s.points,surface.w,surface.h);laserCtx.stroke();if(revision)laserCtx.restore();}
 laserCtx.globalAlpha=1;if(lasers.length)requestDraw();
}
function requestDraw(){if(frame===null)frame=requestAnimationFrame(draw);}
function end(){clearTimeout(holdTimer);if(pointer!==null&&layer.hasPointerCapture(pointer))layer.releasePointerCapture(pointer);if(laserStroke)laserStroke.expires=performance.now()+1000;pointer=null;current=null;laserStroke=null;requestDraw();}
function mode(on){end();closeWidth();writing=on;layer.classList.toggle('writing',on);header.classList.toggle('ink-active',on);tools.hidden=!on;if(!revision)title.hidden=on;pen.setAttribute('aria-pressed',String(on));pen.setAttribute('aria-label',on?(revision?'Hide writing tools':'Clear writing and reveal next step'):'Write on slide');pen.title=pen.getAttribute('aria-label');notice.textContent='';updateUndo();if(frame!==null){cancelAnimationFrame(frame);frame=null;}draw();window.dispatchEvent(new Event('resize'));}
pen.addEventListener('click',()=>{if(revision){mode(!writing);return;}if(writing){pages.set(pageKey,[]);histories.delete(pageKey);lasers=[];mode(false);if(!next.disabled)next.click();}else mode(true);});
const localSize=()=>areas?.get(anchor)||size();
function point(e){const r=layer.getBoundingClientRect();const box=areas?.get(anchor);if(box)return{x:(e.clientX-r.left-box.x)/box.w,y:(e.clientY-r.top-box.y)/box.h};return{x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};}
function armHold(){clearTimeout(holdTimer);if(!current||current.kind!=='pen'||!geometry||shapeAssistance===0)return;const s=current,holdLength=s.points.length;holdTimer=setTimeout(()=>{if(current!==s||pointer===null)return;const{w,h}=localSize(),shape=geometry.recognise(s.points.slice(0,holdLength).map(p=>({x:p.x*w,y:p.y*h})),shapeAssistance);if(!shape)return;saveAction();s.shape=shape.kind==='circle'?{kind:'circle',x:shape.x/w,y:shape.y/h,radius:shape.r/Math.min(w,h)}:{kind:shape.kind,points:shape.points.map(p=>({x:p.x/w,y:p.y/h}))};notice.textContent=shape.kind.charAt(0).toUpperCase()+shape.kind.slice(1)+' tidied';requestDraw();},500);}
function eraseStroke(p){const{w,h}=localSize(),q={x:p.x*w,y:p.y*h};pages.set(pageKey,strokes().filter(s=>{if(s.kind==='eraser'||(revision&&s.anchor!==anchor))return true;let points=s.shape?.points||s.points;if(s.shape?.kind==='circle'){const c=s.shape;const d=Math.hypot((p.x-c.x)*w,(p.y-c.y)*h);return Math.abs(d-c.radius*Math.min(w,h))>17+(s.width||3)/2;}points=points.map(v=>({x:v.x*w,y:v.y*h}));if(s.shape&&s.shape.kind!=='line')points.push(points[0]);return !points.some((v,i)=>{const a=points[Math.max(0,i-1)],dx=v.x-a.x,dy=v.y-a.y,t=Math.max(0,Math.min(1,((q.x-a.x)*dx+(q.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(q.x-a.x-t*dx,q.y-a.y-t*dy)<=17+(s.width||3)/2;});}));}
function inputTool(e){if(tool==='eraser'||tool==='laser')return tool;if(e.pointerType==='pen'){penSeen=true;return tool==='highlight'?'highlight':'pen';}if(e.pointerType==='touch'){if(Math.max(e.width||1,e.height||1)>=35&&Math.min(e.width||1,e.height||1)>=18)return'eraser';if(penSeen)return'highlight';}return tool;}
for(const name of ['pointerdown','pointermove','pointerup','pointercancel','click','dblclick','touchstart','touchmove','touchend','wheel','contextmenu'])document.addEventListener(name,e=>{
 if(e.target!==layer)return;e.preventDefault();e.stopImmediatePropagation();if(!writing)return;
 if(name==='pointerdown'&&e.button===0){closeWidth();if(pointer!==null){if(e.pointerType!=='pen')return;end();}if(revision)anchor=anchorAt(e);pointer=e.pointerId;layer.setPointerCapture(pointer);const p=point(e),kind=inputTool(e);if(e.pointerType==='touch')notice.textContent=kind==='eraser'?'Hand eraser':kind==='highlight'?'Finger highlighter':'Touch uses the selected tool';lastMotion=p;if(kind!=='laser')saveAction();if(kind==='eraser'&&eraserMode==='stroke'){current={kind:'stroke-eraser'};eraseStroke(p);}else if(kind==='laser'){laserStroke={anchor,points:[p],expires:Infinity};lasers.push(laserStroke);}else{current={anchor,kind,width:kind==='eraser'?34:kind==='highlight'?(tool==='highlight'?(widths.get(selectedButton)||18):18):(widths.get(selectedButton)||3),colour:kind==='highlight'?(tool==='highlight'?colour:'#f1e50b'):colour,points:[p]};strokes().push(current);armHold();}requestDraw();}
 if(name==='pointermove'&&e.pointerId===pointer){const events=e.getCoalescedEvents?.();for(const v of events?.length?events:[e]){const p=point(v);if(laserStroke)laserStroke.points.push(p);else if(current?.kind==='stroke-eraser'){eraseStroke(p);}else if(current){const{w,h}=localSize();
 if(current.shape?.kind==='circle'){
  const c=current.shape;
  const radius=Math.max(1,Math.hypot((p.x-c.x)*w,(p.y-c.y)*h));
  c.radius=radius/Math.min(w,h);
  continue;
 }
 current.points.push(p);
 if(Math.hypot((p.x-lastMotion.x)*w,(p.y-lastMotion.y)*h)>(3+shapeAssistance*.08)){current.shape=null;notice.textContent='';armHold();lastMotion=p;}}}requestDraw();}
 if((name==='pointerup'||name==='pointercancel')&&e.pointerId===pointer)end();
},{capture:true,passive:false});
document.addEventListener('keydown',e=>{if(writing&&!e.target.closest('button,a,summary,select,input,textarea')&&['Space','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();}},true);
tools.addEventListener('click',e=>{const b=e.target.closest('[data-ink]');if(!b)return;end();const kind=b.dataset.ink;if(kind==='undo'){const previous=histories.get(pageKey)?.pop();if(previous)pages.set(pageKey,previous);notice.textContent='Writing undone';updateUndo();}else if(kind==='clear'){saveAction();pages.set(pageKey,[]);lasers=[];notice.textContent='Page cleared';}else{if(b===selectedButton&&['pen','highlight'].includes(kind)){if(widthMenu.hidden)showWidth(b);else closeWidth();return;}closeWidth();if(kind==='eraser'&&tool==='eraser')eraserMode=eraserMode==='stroke'?'area':'stroke';selectedButton=b;tool=kind;colour=b.style.getPropertyValue('--ink-colour')||colour;for(const c of tools.querySelectorAll('[aria-pressed]'))c.setAttribute('aria-pressed',String(c===b));notice.textContent=kind==='eraser'?(eraserMode==='stroke'?'Stroke eraser':'Normal eraser'):b.getAttribute('aria-label');if(kind==='eraser'){b.dataset.mode=eraserMode;b.title=notice.textContent+' · tap to switch';}}requestDraw();});
function discard(){end();pages.clear();histories.clear();closeWidth();lasers=[];if(frame!==null){cancelAnimationFrame(frame);frame=null;}draw();}
const changed=()=>{const c=new URLSearchParams(location.search).get('chapter')||document.getElementById('chapter-select')?.value;if(c!==chapterKey){pages.clear();histories.clear();chapterKey=c;}const k=key();if(k!==pageKey){pageKey=k;lasers=[];mode(false);}};
if(revision){
 region.addEventListener('scroll',requestDraw,true);
 region.addEventListener('load',requestDraw,true);
 document.addEventListener('revisionrender',requestDraw);
 document.addEventListener('revisionchange',()=>{changed();requestDraw();});
 document.addEventListener('revisionreset',()=>{
  pages.delete(pageKey);histories.delete(pageKey);lasers=[];mode(false);
 });
}
document.getElementById('slide-select')?.addEventListener('change',()=>queueMicrotask(changed));document.getElementById('chapter-select')?.addEventListener('change',discard);for(const id of ['previous','next'])document.getElementById(id)?.addEventListener('click',()=>queueMicrotask(changed));document.getElementById('library')?.addEventListener('click',discard);document.getElementById('reset')?.addEventListener('click',()=>{pages.set(pageKey,[]);histories.delete(pageKey);lasers=[];mode(false);});new MutationObserver(changed).observe(document.getElementById('slide-content')||region,{childList:true});window.addEventListener('hashchange',changed);window.addEventListener('pagehide',discard);window.addEventListener('pageshow',e=>{if(e.persisted){discard();mode(false);}});new ResizeObserver(requestDraw).observe(region);mode(false);
})();
