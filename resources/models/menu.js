// One catalogue per viewer. Read the active question again for every opening.
(()=>{
 if(window.LuisaModelsInstalled||new URLSearchParams(location.search).has('still'))return;
 window.LuisaModelsInstalled=true;
 const base=new URL('./',document.currentScript.src);
 let viewer;
 const selector='a[href*="geogebra.org/classic"]:not([role=menuitem])';
 let trigger,panel,modal,restore,focus,waitingForSlide=false,request=0;
 const make=(tag,text)=>{const el=document.createElement(tag);if(text)el.textContent=text;return el};
 function dismiss(returnFocus=false){
  waitingForSlide=false;
  request++;panel?.remove();panel=null;
  trigger?.setAttribute('aria-expanded','false');
  if(returnFocus)trigger?.focus({preventScroll:true});
 }
 function close(){
  if(modal){modal.close();modal.remove();modal=null}
  if(restore){restore();restore=null}
  focus?.focus({preventScroll:true});focus=null;
 }
 function launch(out,i,title){
  dismiss();close();focus=trigger;
  modal=make('dialog');modal.className='luisa-construction';
  modal.setAttribute('aria-label','GeoGebra');
  const media={};
  if(out[i].sheet){
   const data=document.getElementById('sheet-'+out[i].sheet)?.textContent;
   if(data)media.sheet='data:image/svg+xml;base64,'+data.replace(/\s/g,'');
  }
  if(out[i].book)media.book=document.querySelector('#prompt img')?.src;
  if(out[i].figures){
   media.byId=Object.create(null);
   for(const id of new Set(out.flatMap(m=>m.figures||[]))){
    const img=document.querySelector('.lesson-shape[data-shape="'+CSS.escape(id)+'"] .lesson-picture-crop img');
    if(!img||!img.complete||!img.naturalWidth||!img.getClientRects().length||getComputedStyle(img).visibility==='hidden')continue;
    const canvas=document.createElement('canvas');
    const frame=img.closest('.lesson-picture-crop').getBoundingClientRect(),rect=img.getBoundingClientRect();
    if(!rect.width||!rect.height)continue;
    const left=Math.max(0,frame.left-rect.left)*img.naturalWidth/rect.width;
    const top=Math.max(0,frame.top-rect.top)*img.naturalHeight/rect.height;
    const width=Math.min(img.naturalWidth-left,frame.width*img.naturalWidth/rect.width);
    const height=Math.min(img.naturalHeight-top,frame.height*img.naturalHeight/rect.height);
    if(width<1||height<1)continue;
    canvas.width=Math.round(width);canvas.height=Math.round(height);
    try{canvas.getContext('2d').drawImage(img,left,top,width,height,0,0,canvas.width,canvas.height);media.byId[id]=canvas.toDataURL()}catch{}
   }
  }
  // The school page retains its own script policy. Only the public model
  // document loads the external runtime, isolated from the signed-in page.
  const school=!!document.querySelector('.luisa-signout');
  viewer=school?new URL('https://luisa-geometry-lab.pages.dev/resources/models/'):new URL('index.html',base);
  const frame=make('iframe');frame.title='GeoGebra · '+out[i].label;
  if(school){
   frame.referrerPolicy='no-referrer';
   frame.sandbox='allow-scripts allow-same-origin';
  }
  frame.addEventListener('load',()=>frame.contentWindow.postMessage({luisaModel:{result:{out,media},i,d:{title}}},viewer.origin),{once:true});
  frame.src=viewer.href;
  modal.append(frame);document.body.append(modal);
  modal.addEventListener('cancel',close);modal.showModal();frame.focus();
 }
 function embedded(frame){
  dismiss();close();focus=trigger;
  // Do not move the iframe. Reparenting would reload it and discard dragged points.
  const container=frame.closest('.lesson-worksheet-dock')||frame.parentElement;
  const back=make('button','Back to lesson ×');back.className='luisa-model-back';
  const chain=[];
  for(let node=container.parentElement;node&&node!==document.body;node=node.parentElement){
   chain.push(node);node.classList.add('luisa-model-parent');
  }
  const old=frame.style.cssText;
  const fit=()=>{
   const scale=Math.min(innerWidth/frame.offsetWidth,(innerHeight-56)/frame.offsetHeight);
   frame.style.cssText=old+';position:absolute;left:50%;top:50%;transform-origin:50% 50%;transform:translate(-50%,-50%) scale('+scale+')';
  };
  container.classList.add('luisa-model-expanded');
  document.body.append(back);back.onclick=close;back.focus();
  const observer=new ResizeObserver(()=>requestAnimationFrame(()=>{if(back.isConnected)fit()}));
  observer.observe(container);fit();
  restore=()=>{
   observer.disconnect();back.remove();container.classList.remove('luisa-model-expanded');
   chain.forEach(n=>n.classList.remove('luisa-model-parent'));frame.style.cssText=old;
  };
 }
 function read(){
  const ig=window.LuisaModelPage?.(),revision=window.LuisaRevisionQuestion?.();
  const slide=window.LuisaCurrentSlide?.()||window.FMQ_TEST?.getState()?.slide;
  const n=slide?.sourceSlide;
  const title=ig?.s.d?.title||ig?.s.p.title||revision?.topic||slide?.title||document.title;
  return {ig,revision,slide,n,title,line:window.LuisaLineModels?.(),pure:/pure1-native-viewer/.test(location.pathname)&&Number(slide?.chapter??new URLSearchParams(location.search).get('chapter'))===2};
 }
 async function items(){
  const {models}=await import(new URL('catalogue.js',base));
  const page=read();
  return {...page,out:models(page)};
 }
 function positionMenu(){
  if(!panel)return;
  const rect=trigger.getBoundingClientRect();
  panel.style.top=rect.bottom+5+'px';panel.style.right=Math.max(5,innerWidth-rect.right-8)+'px';
  panel.style.maxHeight=Math.max(92,innerHeight-rect.bottom-12)+'px';
 }
 async function open(button){
  if(panel){dismiss(true);return}
  trigger=button;trigger.setAttribute('aria-expanded','true');
  const token=++request;
  panel=make('section');panel.className='luisa-model-menu';panel.setAttribute('role','menu');panel.setAttribute('aria-label','GeoGebra');
  const heading=make('div','GeoGebra'),list=make('div'),blank=make('a','Open blank GeoGebra ↗');
  blank.target='_blank';blank.rel='noopener noreferrer';blank.href='https://www.geogebra.org/classic?lang=en';
  blank.setAttribute('role','menuitem');blank.onclick=()=>dismiss(true);
  for(const event of ['click','pointerdown','pointerup','touchstart','touchend'])panel.addEventListener(event,e=>e.stopPropagation());
  panel.append(heading,list,blank);document.body.append(panel);
  positionMenu();
  const add=(name,note,action)=>{
   const b=make('button',name);b.type='button';b.setAttribute('role','menuitem');
   if(note)b.append(make('span',note));b.onclick=action;list.append(b);return b;
  };
  // The toolbar can be interactive while the first chapter is still downloading.
  if(window.LUISA_CONTROLS&&!window.LuisaCurrentSlide){
   waitingForSlide=true;
   heading.textContent='Loading lesson…';
   return;
  }
  const frames=document.querySelectorAll('iframe[src*="geogebra.org/"][src*="material"],iframe[data-luisa-material]');
  for(const f of frames)add(f.title||'Embedded model','Open in place',()=>embedded(f));
  let selected;
  try{
   const {title,out,ig,revision}=await items();
   if(token!==request)return;
   heading.textContent=revision?'Question '+revision.number+' · '+title:ig?'Page '+ig.s.page+' · '+title:title;
   if(!frames.length)out.forEach((m,i)=>{
    const b=add(m.label,m.desc,()=>launch(out,i,title));
    if(m.idx!=null&&m.idx===ig?.s.active){selected=b;b.classList.add('selected')}
   });
   if(!list.childElementCount)heading.textContent='No prepared model for this page';
  }catch(error){
   if(token!==request)return;
   console.warn('GeoGebra catalogue unavailable',error);heading.textContent='Models unavailable';
  }
  (selected||list.firstChild||blank).focus({preventScroll:true});
  selected?.scrollIntoView({block:'nearest'});
 }
 function ready(){
  const css=make('link');css.rel='stylesheet';css.href=new URL('menu.css',base);document.head.append(css);
  const prepare=()=>document.querySelectorAll(selector).forEach(a=>{
   a.title='GeoGebra';a.setAttribute('aria-label','GeoGebra');a.setAttribute('aria-haspopup','menu');
   a.setAttribute('role','button');a.setAttribute('aria-expanded','false');
  });
  prepare();document.addEventListener('revisionchange',prepare);
  document.addEventListener('click',e=>{
   const a=e.target.closest(selector);
   if(a){e.preventDefault();e.stopImmediatePropagation();open(a)}
  },true);
  document.addEventListener('pointerdown',e=>{if(panel&&!panel.contains(e.target)&&!e.target.closest(selector))dismiss()},true);
  window.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&(panel||modal||restore)){e.stopImmediatePropagation();e.preventDefault();dismiss(true);close();return}
   if(e.target.closest?.(selector)&&[' ','ArrowDown'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();open(e.target.closest(selector));return}
   if(!panel)return;
   e.stopImmediatePropagation();
   const all=[...panel.querySelectorAll('[role=menuitem]')],i=all.indexOf(document.activeElement);
   if(['ArrowDown','ArrowUp','Home','End','Tab'].includes(e.key)){
    e.preventDefault();all[e.key==='Home'?0:e.key==='End'?all.length-1:(i+(e.key==='ArrowUp'||e.shiftKey?-1:1)+all.length)%all.length].focus();
   }
  },true);
  window.addEventListener('message',e=>{if(modal&&viewer&&e.origin===viewer.origin&&e.source===modal.firstChild.contentWindow&&e.data==='luisa-model-close')close()});
  window.addEventListener('luisa-slide',()=>{
   const pending=waitingForSlide&&trigger;
   if(!pending){dismiss();close();return}
   // updateToolbar signals the new slide before its embedded frames are rendered.
   waitingForSlide=false;
   const token=request;
   requestAnimationFrame(()=>{
    if(token!==request)return;
    dismiss();
    if(pending.isConnected)open(pending);
   });
  },true);
  for(const type of ['luisa-changed','revisionchange','pagehide'])window.addEventListener(type,()=>{dismiss();close()},true);
  window.addEventListener('resize',positionMenu);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();
