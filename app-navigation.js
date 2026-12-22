/* Shared PDF reader and installed-app lesson navigation. */
(()=>{'use strict';
 const script=document.currentScript,base=new URL('./',script.src),standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;

// A Magic Mouse keeps sending wheel events during momentum. Share the latch
// between the page and any embedded activity, including after a slide change.
function pageSwipe(move) {
  let last=-Infinity, total=0, turned=-Infinity, direction=0;
  let previous=0, low=-Infinity, accelerating=0;
  return event => {
    if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.altKey||
       document.querySelector('dialog[open],iframe[role="dialog"],#luisa-picker:not([hidden]),.ink-active,.resources[open],.luisa-model-menu,.luisa-model-expanded')||
       Math.abs(event.deltaX)<=1.5*Math.abs(event.deltaY))return;
    const now=event.timeStamp||performance.now(),gap=now-last;
    const dx=event.deltaX*(event.deltaMode===1?16:event.deltaMode===2?innerWidth:1);
    const speed=Math.abs(dx),sign=Math.sign(dx);
    if(event.cancelable)event.preventDefault();
    // A decaying Mac gesture may run for over a second. A new finger
    // contact can cancel that tail with only a single low-speed sample.
    // Require renewed acceleration, a direction change or a quiet gap.
    if(gap>180){total=direction=accelerating=0;low=-Infinity}
    if(direction&&now-turned>165){
      if(speed<=6){low=now;accelerating=0}
      if(now-low<130&&speed>previous&&speed>6)accelerating++;
      if(sign!==direction&&speed>=12 ||
         now-low<130&&(accelerating>=2||speed>=45) ||
         gap>=65&&speed>Math.max(35,previous*2.5)){
        total=direction=accelerating=0;low=-Infinity;
      }
    }
    last=now;previous=speed;
    if(direction)return;
    if(total*dx<0)total=0;
    total+=dx;
    if(Math.abs(total)>=45){
      direction=Math.sign(total);turned=now;low=-Infinity;accelerating=0;
      move(direction);
    }
  };
}

 // Make the lesson a keyboard and gesture target immediately. In particular
 // an embedded viewer can otherwise leave focus on the surrounding page.
 // Never pull focus out of a menu, text field or another active control.
 function focusLesson(region){
   const focus=()=>{
     if(!region?.isConnected||document.hidden||document.querySelector('dialog[open],.luisa-model-menu'))return;
     if(!document.activeElement||document.activeElement===document.body)
       region.focus({preventScroll:true});
   };
   focus();
   window.addEventListener('pageshow',focus);
   document.addEventListener('visibilitychange',focus);
 }
 function courseStyle() {
   const sheet=document.createElement('link');
   sheet.rel='stylesheet';
   sheet.href=new URL('courses/course-header.css',base);
   document.head.append(sheet);
 }
 if(/document-viewer(?:\.html)?\/?$/.test(location.pathname)){
   const params=new URLSearchParams(location.search);
   const file=local(params.get('file')||'');
   if(params.has('handout')||file&&/^(?:courses\/pupils|igcse)\//.test(file.pathname.slice(base.pathname.length))){
     courseStyle();
     document.querySelector('header').classList.add('course-header','course-reader');
     const main=document.querySelector('main');
     const swipe=pageSwipe(dir=>document.getElementById(dir>0?'next':'previous').click());
     // Keep horizontal panning for magnified PDFs.
     main.addEventListener('wheel',e=>{if(main.scrollWidth<=main.clientWidth+1)swipe(e)},{passive:false});
   }
   return;
 }
 if(document.documentElement.dataset.year){
   courseStyle();
   const menu=document.createElement('script');
   menu.src=new URL('resources/models/menu.js',base);
   document.head.append(menu);
   document.addEventListener('DOMContentLoaded',()=>{
     const tabs=document.querySelector('.slide-toolbar :is(#years,.year-links)');
     if(!tabs)return;
     tabs.closest('header').classList.add('course-header');
     tabs.setAttribute('aria-label','Courses');
     // Each viewer owns one pageSwipe handler shared with its embedded activities.
   },{once:true});
 }
 let overlay=null,previousFocus=null,oldOverflow='',closing=false,inerted=[];
 function local(value){try{const u=new URL(value,location.href);return u.origin===base.origin&&u.pathname.startsWith(base.pathname)&&!u.username&&!u.password?u:null;}catch{return null;}}
 function remove(){if(!overlay)return;overlay.remove();overlay=null;for(const [node,wasInert] of inerted)node.inert=wasInert;inerted=[];document.body.style.overflow=oldOverflow;previousFocus?.focus();}
 function close(){if(!overlay||closing)return;closing=true;if(window.history.state?.luisaDocument){window.history.back();}else{remove();closing=false;}}
 function openDocument(value,title='Document'){
  const url=local(value);if(!url||!url.pathname.toLowerCase().endsWith('.pdf'))return false;
  return showReader('file',url.href,title);
 }
 function openHandout(id,page,title){
  if(!/^\d+\.\d+\.\d+$/.test(id)||!document.getElementById('sheet-'+id+'.pdf'))return false;
  return showReader('handout',id+'#page='+Number(page),title);
 }
 function showReader(kind,value,title){
  if(overlay)return true;previousFocus=document.activeElement;oldOverflow=document.body.style.overflow;
  const reader=new URL('document-viewer.html',base);reader.searchParams.set(kind,value);reader.searchParams.set('return',location.href);reader.searchParams.set('title',title);
  overlay=document.createElement('iframe');overlay.src=reader.href;overlay.title=title;overlay.setAttribute('role','dialog');overlay.setAttribute('aria-label',title);overlay.style.cssText='position:fixed;inset:0;width:100%;height:100%;height:100dvh;border:0;background:white;z-index:2147483647';
  const host=document.querySelector('dialog:modal')||document.fullscreenElement||document.body;
  inerted=[...host.children].map(node=>[node,node.inert]);for(const [node] of inerted)node.inert=true;host.append(overlay);document.body.style.overflow='hidden';window.history.pushState({...window.history.state,luisaDocument:true},'',location.href);overlay.focus();return true;
 }
 window.LUISA_NAVIGATION={openDocument,openHandout,pageSwipe,focusLesson};
 addEventListener('popstate',()=>{remove();closing=false;});
 addEventListener('message',e=>{if(e.origin===base.origin&&overlay&&e.source===overlay.contentWindow&&e.data?.type==='luisa-close-document')close();});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&overlay)close();});
 document.addEventListener('click',e=>{if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;const a=e.target.closest?.('a[href]');if(!a||a.hasAttribute('download'))return;const u=local(a.href);if(!u)return;if(openDocument(u.href,a.textContent.trim()||'Document')){e.preventDefault();return;}if(standalone()&&/(?:lesson|native)-viewer\.html$/.test(u.pathname)){try{sessionStorage.setItem('luisa-lesson-return',JSON.stringify({viewer:u.pathname,book:u.searchParams.get('book')||'',chapter:u.searchParams.get('chapter')||'1',returnTo:location.href}));}catch{}a.target='_self';}},true);
 if(standalone()&&/(?:lesson|native)-viewer\.html$/.test(location.pathname)){
  const back=document.getElementById('library')||document.querySelector('header a');
  if(back){back.textContent='← Back to library';back.setAttribute('aria-label','Back to library');back.style.minHeight='44px';back.style.display='inline-flex';back.style.alignItems='center';
   back.addEventListener('click',e=>{try{const saved=JSON.parse(sessionStorage.getItem('luisa-lesson-return'));const u=local(saved?.returnTo);if(saved?.viewer===location.pathname&&saved.book===(new URL(location.href).searchParams.get('book')||'')&&saved.chapter===(new URL(location.href).searchParams.get('chapter')||'1')&&u&&u.pathname!==location.pathname){e.preventDefault();location.href=u.href;}}catch{}});
  }
 }
})();
