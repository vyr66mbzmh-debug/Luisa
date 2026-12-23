'use strict';
(()=>{
let activity;
const buildRevision='luisa051';
const $=id=>document.getElementById(id),base='resources/pure-year-1/v11/',assets='resources/pure-year-1/native/',params=new URLSearchParams(location.search),decks=new Map();let index,skill,refs=[],position=0,slide,deck,step=0,counts={},timers=[],running=[],lastPlayed=null;
const flat=xs=>xs.flatMap(x=>[x,...flat(x.children||[])]),find=id=>$('slide-content').querySelector(`[data-shape="${CSS.escape(id)}"]`);
function targets(t){const el=find(t.spid);if(!el)return[];const range=t.paragraph_ranges?.[0];if(range){const [a,b]=[Number(range.st),Number(range.end)];return [...el.querySelectorAll('.lesson-paragraph')].filter((_,i)=>i>=a&&i<=b);}return[el];}
function visibility(a,visible){for(const t of a.targets||[])for(const e of targets(t)){e.classList.toggle('is-hidden',!visible);e.setAttribute('aria-hidden',String(!visible));if(e.classList.contains('lesson-answer-cover')){paintAnswer(t.spid,!visible);e.setAttribute('aria-expanded',String(!visible));for(const s of flat(slide.shapes).filter(s=>s.revealWith===t.spid)){const answer=find(s.id);if(answer)answer.classList.toggle('is-hidden',visible);}}}}
function paintAnswer(id,open){
 const cover=find(id);if(!cover)return;
 cover.classList.toggle('is-hidden',open);cover.setAttribute('aria-expanded',String(open));
 const canvas=cover.closest('.lesson-canvas, .lesson-flow');canvas.querySelectorAll('[data-answer-overlay="'+id+'"]').forEach(e=>e.remove());
 for(const answer of canvas.querySelectorAll('[data-answer-for]')){
  const ids=answer.dataset.answerFor.split(' ');if(!ids.includes(id))continue;
  const visible=ids.every(key=>counts[key]>0);answer.classList.toggle('answer-concealed',!visible);if(visible){for(let parent=answer.parentElement;parent&&parent!==canvas;parent=parent.parentElement)parent.classList.remove('is-hidden');answer.classList.remove('is-hidden');answer.querySelectorAll('.is-hidden').forEach(e=>e.classList.remove('is-hidden'));}answer.classList.toggle('answer-blue',visible&&!answer.hasAttribute('data-supplied-theory'));answer.setAttribute('aria-hidden',String(!visible));
 }
 // Revealed answers remain unobstructed; Reset restores their covers.

}
function later(fn,ms){timers.push(setTimeout(fn,ms));}
function apply(a,instant=false){const duration=instant||matchMedia('(prefers-reduced-motion: reduce)').matches?0:a.duration||0;
 const execute=()=>{if(a.type==='set'&&a.properties.includes('style.visibility')){visibility(a,a.to[0]?.val!=='hidden');return;}
 for(const t of a.targets||[])for(const e of targets(t)){
  if(a.type==='animEffect'){
   const enter=a.attributes.transition==='in';if(enter)visibility({...a,targets:[t]},true);
   const filter=a.attributes.filter||'fade';let frames=[{opacity:enter?0:1},{opacity:enter?1:0}];
   if(filter.startsWith('wipe')){const from=filter.includes('left')?'inset(0 100% 0 0)':filter.includes('right')?'inset(0 0 0 100%)':filter.includes('up')?'inset(100% 0 0 0)':'inset(0 0 100% 0)';frames=enter?[{clipPath:from},{clipPath:'inset(0)'}]:[{clipPath:'inset(0)'},{clipPath:from}];}
   else if(filter.includes('circle')||filter.includes('wheel'))frames=enter?[{clipPath:'circle(0%)'},{clipPath:'circle(150%)'}]:[{clipPath:'circle(150%)'},{clipPath:'circle(0%)'}];
   if(duration){const anim=e.animate(frames,{duration,fill:'none',easing:'linear'});running.push(anim);anim.onfinish=()=>{if(!enter)visibility({...a,targets:[t]},false);};}else if(!enter)visibility({...a,targets:[t]},false);
  }else if(a.type==='animMotion'){
   const nums=(a.attributes.path||'').match(/[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?/g)?.map(Number)||[];let frames=[];
   for(let i=0;i+1<nums.length;i+=2)frames.push({translate:`${nums[i]*deck.width}px ${nums[i+1]*deck.height}px`});
   if(frames.length>1){if(duration)running.push(e.animate(frames,{duration,fill:'forwards',easing:'linear'}));else e.style.translate=frames.at(-1).translate;}
  }else if(a.type==='animClr'){const color=a.to[0]?.val;if(color){const nodes=e.querySelectorAll('.lesson-text,.lesson-paragraph,.lesson-text span');for(const n of nodes)n.style.color='#'+color;}}
  else if(a.type==='animScale'){const vector=a.vectors?.by||a.vectors?.to;if(vector){const value=`${Number(vector.x)/100000} ${Number(vector.y)/100000}`;if(duration)running.push(e.animate([{scale:'1 1'},{scale:value}],{duration,fill:'forwards'}));else e.style.scale=value;}}
  else if(a.type==='tracks'){
   const source=flat(slide.shapes).find(s=>s.id===t.spid),b=source?.box;if(!b)continue;
   const variables={ppt_x:(b.x+b.w/2)/deck.width,ppt_y:(b.y+b.h/2)/deck.height,ppt_w:b.w/deck.width,ppt_h:b.h/deck.height};
   const value=v=>{if(v in variables)return variables[v];if(String(v).startsWith('#')&&String(v).slice(1)in variables)return variables[String(v).slice(1)];if(v==='1+#ppt_h/2')return 1+variables.ppt_h/2;if(v==='0-#ppt_h/2')return-variables.ppt_h/2;if(v==='#ppt_y+.1')return variables.ppt_y+.1;return Number(v);};
   const times=[...new Set(Object.values(a.tracks).flatMap(track=>track.map(v=>v.time)))].sort((a,b)=>a-b),frames=[];
   for(const time of times){let dx=0,dy=0,sx=1,sy=1,rotation=0;for(const[prop,track]of Object.entries(a.tracks)){const record=track.find(v=>v.time===time)||track.at(-1),n=value(record.value);if(!Number.isFinite(n))continue;if(prop==='ppt_x')dx=(n-variables.ppt_x)*deck.width;if(prop==='ppt_y')dy=(n-variables.ppt_y)*deck.height;if(prop==='ppt_w')sx=n/(variables.ppt_w||1);if(prop==='ppt_h')sy=n/(variables.ppt_h||1);if(prop==='style.rotation')rotation=n;}
    frames.push({offset:time,translate:`${dx}px ${dy}px`,scale:`${sx} ${sy}`,rotate:rotation+'deg'});}
   if(frames.length){const animated=a.targetLayer==='picture'?(e.querySelector('.lesson-picture-crop')||e):e;if(duration)running.push(animated.animate(frames,{duration,fill:'forwards',easing:'linear'}));else Object.assign(animated.style,{translate:frames.at(-1).translate,scale:frames.at(-1).scale,rotate:frames.at(-1).rotate});}
  }

 }
 };if(instant)execute();else later(execute,a.delay||0);
}
function settle(){for(const id of timers)clearTimeout(id);timers=[];for(const animation of running)animation.cancel();running=[];if(lastPlayed){const pending=lastPlayed;lastPlayed=null;for(const a of [...pending].sort((a,b)=>(a.delay||0)-(b.delay||0)))apply(a,true);}}
function play(group,instant=false){settle();const processed=[],tracks=new Map();for(const a of group||[]){if(a.type==='anim'&&a.values?.length){const key=JSON.stringify([a.targets,a.delay,a.duration]);if(!tracks.has(key))tracks.set(key,{...a,type:'tracks',tracks:{}});tracks.get(key).tracks[a.properties[0]]=a.values;}else processed.push(a);}processed.push(...tracks.values());lastPlayed=processed;for(const a of processed)apply(a,instant);}
function doTrigger(id){if(slide.covers.includes(id)){counts[id]=counts[id]?0:1;paintAnswer(id,counts[id]>0);if(counts[id]&&slide.afterAnswerActions?.[id])play(slide.afterAnswerActions[id]);updateStatus();return;}const groups=slide.animation.triggers[id];if(!groups)return;const i=counts[id]||0;if(i>=groups.length)return;find(id)?.classList.add('played');play(groups[i]);counts[id]=i+1;updateStatus();}
function nextInteraction(){const order=[...new Set([...(slide.nextActionOrder||slide.answerOrder||slide.covers),...slide.covers,...Object.keys(slide.animation.triggers)])];return order.find(id=>slide.covers.includes(id)?!counts[id]:(counts[id]||0)<(slide.animation.triggers[id]?.length||0));}
function updateStatus(){$('next-step').disabled=activity?activity.complete:step>=slide.animation.steps.length&&!slide.covers.some(id=>!counts[id])&&!Object.keys(slide.animation.triggers).some(id=>!slide.covers.includes(id)&&(counts[id]||0)<slide.animation.triggers[id].length);$('previous').disabled=position===0;$('next').disabled=position===refs.length-1;}
function setupChoices(){if(!slide.quizChoices)return;for(const id of [...slide.quizChoices.correct,...slide.quizChoices.incorrect]){const el=find(id);if(!el)continue;el.setAttribute('role','button');el.tabIndex=0;el.style.cursor='pointer';const choose=()=>{const ok=slide.quizChoices.correct.includes(id);el.style.background=ok?'#dff3e4':'#fce3e3';el.querySelectorAll('.lesson-drawing rect').forEach(r=>r.setAttribute('fill',ok?'#dff3e4':'#fce3e3'));el.dataset.result=ok?'correct':'incorrect';el.setAttribute('aria-label',(ok?'Correct: ':'Try again: ')+el.textContent);};el.onclick=choose;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose();}};}}
// Create the audio context in the prize gesture, even if the artwork is
// still loading. Each screening owns one clock and all of its listeners.
let screening;
function closeScreening(){
 screening?.abort();
 screening=null;
}
window.addEventListener('pagehide',closeScreening);
function playQuietJob(prize,show){
 if(screening)return;
 const ac=new AudioContext();
 ac.resume();
 screening=new AbortController();
 const {signal}=screening;
 const stage=document.createElement('dialog');
 stage.id='quiet-job';
 stage.setAttribute('aria-label','Operation Zero · The Quiet Job. Tap or press Space to pause or resume. Hold for one second or press Escape to return.');
 stage.dataset.state='playing';
 document.body.append(stage);
 stage.showModal();
 function toggle(){
  if(stage.dataset.state==='finished')return closeScreening();
  const pause=stage.dataset.state==='playing';
  stage.dataset.state=pause?'paused':'playing';
  if(pause)ac.suspend();else ac.resume();
  stage.dispatchEvent(new Event('playbackchange'));
 }
 let hold;
 function cancelHold(){clearTimeout(hold)}
 stage.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  stage.setPointerCapture(e.pointerId);
  hold=setTimeout(()=>{
   // The dialog disappears under the pointer. Discard only a synthetic
   // release click, never the next deliberate tap or keyboard action.
   const release=new AbortController();
   const options={capture:true,signal:release.signal};
   for(const event of ['pointerdown','keydown'])window.addEventListener(event,()=>release.abort(),options);
   window.addEventListener('click',click=>{
    if(click.detail){click.preventDefault();click.stopImmediatePropagation()}
    release.abort();
   },options);
   closeScreening();
  },1000);
 },{signal});
 for(const event of ['pointerup','pointercancel','lostpointercapture']){
  stage.addEventListener(event,e=>{if(e.isPrimary)cancelHold()},{signal});
 }
 window.addEventListener('blur',cancelHold,{signal});
 stage.addEventListener('contextmenu',e=>e.preventDefault(),{signal});
 stage.addEventListener('click',toggle,{signal});
 stage.addEventListener('cancel',closeScreening,{signal});
 window.addEventListener('keydown',e=>{
  if(!['Space','Escape','ArrowLeft','ArrowRight'].includes(e.code))return;
  e.preventDefault();e.stopImmediatePropagation();
  if(e.repeat)return;
  if(e.code==='Space')return toggle();
  closeScreening();
  if(e.code==='ArrowLeft')$('previous').click();
  if(e.code==='ArrowRight')$('next').click();
 },{capture:true,signal});
 signal.addEventListener('abort',()=>{
  cancelHold();ac.close();stage.close();stage.remove();
  $('slide-region').focus({preventScroll:true});
 },{once:true});
 show.then(module=>module.start({stage,prize,ac,signal})).catch(error=>{
  if(!signal.aborted){closeScreening();console.error('Unable to play The Quiet Job',error)}
 });
}
function offerQuietJob(){
 if(Number(deck.chapter)!==2||slide.sourceSlide!==50||params.has('still')||matchMedia('print').matches)return;
 const region=$('slide-content'),walk=document.createTreeWalker(region,NodeFilter.SHOW_TEXT);
 let node;
 while((node=walk.nextNode())){
  const start=node.data.indexOf('US$1 million');
  if(start<0||!node.parentElement.closest('.lesson-image-prose'))continue;
  const amount=node.splitText(start);amount.splitText(12);
  const button=document.createElement('button');
  button.type='button';button.title='Play Operation Zero · The Quiet Job';
  button.setAttribute('aria-label','US$1 million. Play Operation Zero');
  button.className='quiet-job-prize';
  amount.replaceWith(button);button.append(amount);
  const show=import('./resources/quiet-job/show.js');
  show.catch(error=>{
   if(button.isConnected)button.replaceWith(amount);
   console.warn('The Quiet Job is unavailable',error);
  });
  button.addEventListener('click',event=>{
   event.stopPropagation();
   playQuietJob(button,show);
  });
  return;
 }
}
function reset(){closeScreening();for(const id of timers)clearTimeout(id);timers=[];for(const animation of running)animation.cancel();running=[];step=0;counts={};lastPlayed=null;
 $('slide-region').classList.toggle('flow-mode',!!slide.flowLayout);
 $('slide-region').classList.toggle('title-mode',!!slide.titlePage);
 $('slide-region').classList.toggle('readable-mode',!!(slide.vectorRebuilt||slide.measuredLayout)&&!slide.titlePage);
 $('slide-region').scrollTop=0;
 activity=LuisaOverview.mount($('slide-content'),slide,index.chapters.find(c=>Number(c.number)===Number(slide.chapter))?.title || deck.title || slide.title) || LuisaChapter14.mount($('slide-content'),slide,updateStatus);
 if(activity){mountLessonMedia(slide,find);updateStatus();resize();return;}
 $('slide-content').innerHTML=slide.flowLayout?FMQ_FLOW.render(slide,deck,{assetBase:assets,assetRevision:buildRevision}):FMQ_FAITHFUL.render(slide,deck,{assetBase:assets,assetRevision:buildRevision});for(const el of $('slide-content').querySelectorAll('[data-math]'))katex.render(el.dataset.math,el,{throwOnError:true,strict:'error',trust:false,displayMode:el.classList.contains('lesson-image-block')});
 if(!slide.flowLayout&&!slide.vectorRebuilt&&!slide.measuredLayout)FMQ_FIT($('slide-content'));
 for(const s of flat(slide.shapes).filter(s=>s.revealWith))find(s.id)?.classList.add('is-hidden');
 for(const t of slide.animation.initialHidden||[])for(const e of targets(t))e.classList.add('is-hidden');
 for(const answer of $('slide-content').querySelectorAll('[data-answer-for]')){answer.classList.add('answer-concealed');answer.setAttribute('aria-hidden','true');}
 for(const id of new Set([...slide.covers,...Object.keys(slide.animation.triggers)])){const e=find(id);if(!e)continue;e.setAttribute('role','button');e.tabIndex=0;if(!e.hasAttribute('aria-label'))e.setAttribute('aria-label','Play this teaching step');e.addEventListener('click',event=>{event.stopPropagation();doTrigger(id);});e.addEventListener('keydown',event=>{if(['Enter',' '].includes(event.key)){event.preventDefault();event.stopPropagation();doTrigger(id);}});}
 mountLessonMedia(slide,find);setupChoices();updateStatus();resize();offerQuietJob();}
async function show(n){position=n;const [c,s]=refs[n];if(!decks.has(c)){const response=await fetch(base+`chapter-${String(c).padStart(2,'0')}.json?build=${buildRevision}`,{cache:'no-store'});if(!response.ok)throw Error('Unable to open lesson');decks.set(c,await response.json());}deck=decks.get(c);slide=deck.slides[s-1];$('slide-select').value=String(n);const url=new URL(location.href);url.searchParams.set('chapter',c);url.searchParams.set('slide',s);history.replaceState(null,'',url);LUISA_CONTROLS.updateToolbar(slide,deck.slides.length,s);document.title=slide.title+' · Luisa';$('book-pdf').href=`resources/pure-year-1/chapters/chapter-${String(c).padStart(2,'0')}.pdf`;LUISA_CONTROLS.setChapterDocuments(base+`booklets/chapter-${String(c).padStart(2,'0')}.pdf`);$('worked-solutions').href=slide.solutionsResource||'';$('worked-solutions').style.display=slide.solutionsResource?'block':'none';$('chapter-select').value=String(c);reset();}
function resize(){if(!deck)return;if(slide.flowLayout){$('slide-frame').style.width='100%';$('slide-frame').style.height='auto';$('slide-content').style.transform='none';return;}const r=$('slide-region').getBoundingClientRect();const b=activity?{w:1200,h:660}:FMQ_FAITHFUL.bounds(slide,deck);const padding=getComputedStyle($('slide-region'));const availableWidth=r.width-parseFloat(padding.paddingLeft)-parseFloat(padding.paddingRight),availableHeight=r.height-parseFloat(padding.paddingTop)-parseFloat(padding.paddingBottom);const scale=Math.min(availableWidth/b.w,availableHeight/b.h);$('slide-frame').style.width=b.w*scale+'px';$('slide-frame').style.height=b.h*scale+'px';$('slide-content').style.width=b.w+'px';$('slide-content').style.height=b.h+'px';$('slide-content').style.transform=`scale(${scale})`;}
$('previous').onclick=()=>show(Math.max(0,position-1));$('next').onclick=()=>show(Math.min(refs.length-1,position+1));$('slide-select').onchange=e=>show(Number(e.target.value));$('next-step').onclick=()=>{if(activity){activity.next();return;}if(step<slide.animation.steps.length){play(slide.animation.steps[step++]);updateStatus();}else{const id=nextInteraction();if(id)doTrigger(id);}};$('reset').onclick=reset;$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{document.body.classList.toggle('board-mode');}resize();};window.addEventListener('resize',resize);document.addEventListener('keydown',e=>{if(['SELECT','BUTTON','A'].includes(document.activeElement.tagName))return;if(e.key==='ArrowRight')$('next').click();if(e.key==='ArrowLeft')$('previous').click();if(e.code==='Space'){e.preventDefault();$('next-step').click();}});
async function openChapter(c,n=1){if(![1,2,3,4,5,6,7,8,9,10,11,12,13,14].includes(c)){location.href=`lesson-viewer.html?chapter=${c}&slide=${n}`;return;}if(!decks.has(c)){const r=await fetch(base+`chapter-${String(c).padStart(2,'0')}.json?build=${buildRevision}`,{cache:'no-store'});if(!r.ok)throw Error('Chapter unavailable');decks.set(c,await r.json());}refs=decks.get(c).slides.map((_,i)=>[c,i+1]);$('slide-select').innerHTML=decks.get(c).slides.map((s,i)=>`<option value="${i}">${i+1}. ${FMQ_SLIDE_RENDERER.escape(s.title)}</option>`).join('');await show(Math.max(0,refs.findIndex(r=>r[1]===n)));}
window.FMQ_TEST={openChapter,show,reset,reveal:id=>doTrigger(id),getState:()=>({slide,deck,counts,step}),revealAll:()=>{if(activity){activity.all();return;}for(const group of slide.animation.steps)play(group,true);step=slide.animation.steps.length;for(const [id,groups] of Object.entries(slide.animation.triggers)){if(!slide.covers.includes(id)){for(const group of groups)play(group,true);counts[id]=groups.length;}}for(const id of slide.covers){counts[id]=1;paintAnswer(id,true);for(const action of slide.afterAnswerActions?.[id]||[])apply(action,true);}updateStatus();},next:()=>$('next-step').click()};
$('chapter-select').onchange=e=>openChapter(Number(e.target.value));
(async()=>{index=await(await fetch('resources/pure-year-1/web/index.json?v=12')).json();const code=params.get('skill')||'1.01';skill=index.skills[code];const topic=Object.entries(index.topics).find(([,t])=>t.skills.includes(code));$('chapter-select').innerHTML=index.chapters.map(c=>`<option value="${c.number}">${c.number}. ${c.title}</option>`).join('');await document.fonts.ready;await openChapter(Number(params.get('chapter'))||skill?.primaryChapter||1,Number(params.get('slide'))||1);})().catch(e=>{$('status').textContent='Unable to open teaching slides: '+e.message;console.error(e);});
})();
