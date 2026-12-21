'use strict';
(()=>{
const buildRevision='luisa034';
const bookKey=new URLSearchParams(location.search).get('book')||'further-core-pure-2';
const privateFinance=['quant-finance','quant-finance-intro'].includes(bookKey);
const bookBases={'quant-finance':'quant-finance','quant-finance-intro':'quant-finance-intro','quantitative-finance':'encryption','further-statistics-1':'further-statistics-1','further-mechanics-1':'further-mechanics-1','maths-applied-year-1':'applied-year-1','further-core-pure-1':'core-pure-1','maths-pure-year-2':'pure-year-2','further-core-pure-2':'core-pure-2','maths-applied-year-2':'applied-year-2'};
const resourceBase='resources/teaching/v003/'+(bookBases[bookKey]||'core-pure-2')+'/';
const $=id=>document.getElementById(id),base=resourceBase,assets=resourceBase,params=new URLSearchParams(location.search),decks=new Map();let index,skill,refs=[],position=0,slide,deck,step=0,counts={},timers=[],running=[],lastPlayed=null;
const flat=xs=>xs.flatMap(x=>[x,...flat(x.children||[])]),find=id=>$('slide-content').querySelector(`[data-shape="${CSS.escape(id)}"]`);
function targets(t){const el=find(t.spid);if(!el)return[];const range=t.paragraph_ranges?.[0];if(range){const [a,b]=[Number(range.st),Number(range.end)];return [...el.querySelectorAll('.lesson-paragraph')].filter((_,i)=>i>=a&&i<=b);}return[el];}
function visibility(a,visible){for(const t of a.targets||[])for(const e of targets(t)){if(visible&&e.classList.contains('lesson-answer-cover')&&counts[t.spid])continue;e.classList.toggle('is-hidden',!visible);e.setAttribute('aria-hidden',String(!visible));if(e.classList.contains('lesson-answer-cover')){paintAnswer(t.spid,!visible);e.setAttribute('aria-expanded',String(!visible));for(const s of flat(slide.shapes).filter(s=>s.revealWith===t.spid)){const answer=find(s.id);if(answer)answer.classList.toggle('is-hidden',visible);}}}}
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
function play(group,instant=false){settle();const processed=[],tracks=new Map();for(const a of group||[]){if(a.type==='anim'&&a.values?.length){const key=JSON.stringify([a.targets,a.delay,a.duration]);if(!tracks.has(key))tracks.set(key,{...a,type:'tracks',tracks:{}});tracks.get(key).tracks[a.properties[0]]=a.values;}else processed.push(a);}processed.push(...tracks.values());lastPlayed=processed;
 // Preserve the source order of staggered reveals when pupils request reduced motion.
 if(instant || matchMedia('(prefers-reduced-motion: reduce)').matches){
  for(const action of [...processed].sort((a,b)=>(a.delay||0)-(b.delay||0)))apply(action,true);
 }else for(const action of processed)apply(action);
}
function doTrigger(id){if(slide.covers.includes(id)){counts[id]=counts[id]?0:1;paintAnswer(id,counts[id]>0);if(id==='solution' && slide.solutionPanels)renderSolutionPage(0);LUISA_CALCULUS.reveal(id,!!counts[id]);if(counts[id]&&slide.afterAnswerActions?.[id])play(slide.afterAnswerActions[id]);updateStatus();return;}const groups=slide.animation.triggers[id];if(!groups)return;const i=counts[id]||0;if(i>=groups.length)return;find(id)?.classList.add('played');play(groups[i]);counts[id]=i+1;updateStatus();}
let solutionPage = 0;
function renderSolutionPage(index) {
 const pages = slide.solutionPanels;
 if (!pages?.length) return;
 solutionPage = Math.max(0, Math.min(index, pages.length - 1));
 pages.forEach((ids, i) => ids.forEach(id => {
   const node = find(id);
   if (node) {
     node.classList.toggle('is-hidden', i !== solutionPage || !counts.solution);
     node.setAttribute('aria-hidden', String(i !== solutionPage || !counts.solution));
   }
 }));
 const status=find('working-count');
 if(status){status.textContent=counts.solution?'Step '+(solutionPage+1)+' of '+pages.length:'';status.classList.add('lesson-step-count');}
 for (const [id, offset] of [['working-back', -1], ['working-next', 1]]) {
   const node = find(id);
   if (!node) continue;
   node.classList.toggle('is-hidden', !counts.solution || solutionPage + offset < 0 || solutionPage + offset >= pages.length);
   node.setAttribute('role', 'button');
   node.tabIndex = 0;
   node.onclick = () => { renderSolutionPage(solutionPage + offset); updateStatus(); };
   node.onkeydown = event => {
     if (event.key === 'Enter' || event.key === ' ') {
       event.preventDefault(); event.stopPropagation(); node.click();
     }
   };
 }
}
function moreWorking() {
 return !!(slide.solutionPanels && counts.solution && solutionPage + 1 < slide.solutionPanels.length);
}
function nextInteraction(){const order=[...new Set([...(slide.nextActionOrder||slide.answerOrder||slide.covers),...slide.covers,...Object.keys(slide.animation.triggers)])];return order.find(id=>{
 if(slide.covers.includes(id))return !counts[id];
 const alternatives=slide.alternativeTriggers?.find(group=>group.includes(id));
 if(alternatives?.some(other=>other!==id && counts[other]))return false;
 return (counts[id]||0)<(slide.animation.triggers[id]?.length||0);
 });}
// A local teaching activity occupies its own rectangle inside the slide canvas.
let embeddedFrame;
function mountTeachingActivity() {
 embeddedFrame = null;
 const activity = slide.matrixActivity;
 if (!activity || params.has('printPanels')) return;
 const canvas = $('slide-content').querySelector('.source-slide');
 if (!canvas) return;
 const frame = document.createElement('iframe');
 const url = new URL(activity.asset, new URL(assets, document.baseURI));
 if (url.origin !== location.origin) return;
 url.searchParams.set('mode', activity.mode);
 url.searchParams.set('page', String(refs[position][1]));
 const {x, y, w, h} = activity.box;
 // A full-slide activity uses its own teaching layout in the same Luisa viewport.
 const scale = activity.wholeSlide ? w / 1200 : 1;
 Object.assign(frame.style, {position:'absolute', left:x+'px', top:y+'px',
   width:w/scale+'px', height:h/scale+'px', transform:'scale('+scale+')',
   transformOrigin:'top left', border:'0', background:'white', visibility:'hidden'});
 frame.className = 'embedded-teaching-activity';
 frame.title = activity.title;
 frame.onload = () => {
   if (!frame.isConnected || !frame.contentWindow?.luisaActivity) return;
   const shapes = activity.wholeSlide ? slide.shapes.map(shape => shape.id) : activity.replaces || [];
   for (const id of shapes) {
     const el = find(id);
     if (el) { el.classList.add('activity-print-only'); el.inert = true; }
   }
   embeddedFrame = frame;
   frame.style.visibility = 'visible';
   frame.contentDocument.addEventListener('teaching-step', updateStatus);
   window.luisaWireActivityGestures(frame);
   frame.contentDocument.addEventListener('keydown', event => {
     if (event.defaultPrevented || event.target.closest('input,select,textarea')) return;
     if (event.code === 'Space' && !event.target.closest('button,a')) {
       event.preventDefault(); $('next-step').click();
     }
     if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
       event.preventDefault(); $(event.key === 'ArrowRight' ? 'next' : 'previous').click();
     }
   });
   updateStatus();
 };
 frame.src = url.href;
 canvas.append(frame);
}
function activityProgress() {
 return embeddedFrame?.contentWindow?.luisaActivity?.progress();
}
document.addEventListener('calculus-step-changed', () => updateStatus());
function updateStatus(){
 const progress = activityProgress();
 const full = embeddedFrame && slide.matrixActivity.wholeSlide;
 $('next-step').disabled=full ? progress.current >= progress.total && (!privateFinance || position===refs.length-1) : !(progress && progress.current < progress.total) && !LUISA_CALCULUS.pending()&&step>=slide.animation.steps.length&&!nextInteraction()&&!moreWorking();$('previous').disabled=position===0;$('next').disabled=position===refs.length-1;}
document.addEventListener('click', event => {
 const poster = event.target.closest('.lesson-video-poster');
 if (!poster) return;
 const frame = poster.parentElement.querySelector('iframe[data-video-src]');
 if (!frame) return;
 event.stopPropagation();
 const url = new URL(frame.dataset.videoSrc);
 url.searchParams.set('autoplay', '1');
 frame.allow = 'autoplay; ' + frame.allow;
 frame.src = url.href;
 poster.remove();
 frame.focus();
});
function setupChoices(){if(!slide.quizChoices)return;for(const id of [...slide.quizChoices.correct,...slide.quizChoices.incorrect]){const el=find(id);if(!el)continue;el.setAttribute('role','button');el.tabIndex=0;el.style.cursor='pointer';const choose=()=>{const ok=slide.quizChoices.correct.includes(id);el.style.background=ok?'#dff3e4':'#fce3e3';el.querySelectorAll('.lesson-drawing rect').forEach(r=>r.setAttribute('fill',ok?'#dff3e4':'#fce3e3'));el.dataset.result=ok?'correct':'incorrect';el.setAttribute('aria-label',(ok?'Correct: ':'Try again: ')+el.textContent);};el.onclick=choose;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose();}};}}
function reset(){for(const id of timers)clearTimeout(id);timers=[];for(const animation of running)animation.cancel();running=[];step=0;counts={};lastPlayed=null;
 $('slide-region').classList.toggle('flow-mode',!!slide.flowLayout);
 $('slide-region').classList.toggle('title-mode',!!slide.titlePage);
 $('slide-region').classList.toggle('readable-mode',!!(slide.vectorRebuilt||slide.measuredLayout)&&!slide.titlePage);
 $('slide-region').scrollTop=0;
 $('slide-content').innerHTML=slide.singlePageExercise?LUISA_EXERCISE.render(slide,assets):slide.flowLayout?FMQ_FLOW.render(slide,deck,{assetBase:assets,assetRevision:buildRevision}):FMQ_FAITHFUL.render(slide,deck,{assetBase:assets,assetRevision:buildRevision});for(const el of $('slide-content').querySelectorAll('[data-math]'))katex.render(el.dataset.math,el,{throwOnError:true,strict:'error',trust:false,displayMode:el.classList.contains('lesson-image-block')});
 if(slide.fitSourceText||(!slide.flowLayout&&!slide.vectorRebuilt&&!slide.measuredLayout))FMQ_FIT($('slide-content'));
 for(const s of flat(slide.shapes).filter(s=>s.revealWith))find(s.id)?.classList.add('is-hidden');
 for(const t of slide.animation.initialHidden||[])for(const e of targets(t))e.classList.add('is-hidden');
 for(const answer of $('slide-content').querySelectorAll('[data-answer-for]')){answer.classList.add('answer-concealed');answer.setAttribute('aria-hidden','true');}
 for(const id of new Set([...slide.covers,...Object.keys(slide.animation.triggers)])){const e=find(id);if(!e)continue;e.setAttribute('role','button');e.tabIndex=0;if(!e.hasAttribute('aria-label'))e.setAttribute('aria-label','Play this teaching step');e.addEventListener('click',event=>{event.stopPropagation();doTrigger(id);});e.addEventListener('keydown',event=>{if(['Enter',' '].includes(event.key)){event.preventDefault();event.stopPropagation();doTrigger(id);}});}
 renderSolutionPage(0);mountLessonMedia(slide, find);LUISA_CALCULUS.mount(slide);setupChoices();mountTeachingActivity();updateStatus();resize();
 if(slide.singlePageExercise) LUISA_EXERCISE.fitWhenReady(document.querySelector('.exercise-sheet'));
}
// Each finance deck spans several lessons. Resolve the reading for the
// current slide, including after crossing a lesson boundary or resuming.
function updateChapterLink(c, lesson) {
 const link = $('book-pdf');
 link.style.display = 'none';
 link.removeAttribute('href');
 if (privateFinance) {
  link.textContent = 'Lesson reading';
  const valid = bookKey === 'quant-finance-intro'
   ? lesson === 'T00-L1'
   : /^T(?:0[1-9]|1[0-9]|20)-L[123]$/.test(lesson) && Number(lesson.slice(1,3)) === c;
  if (!valid) return;
  link.href = 'resources/teaching/v003/quant-finance/lesson-pdf/' + lesson.toLowerCase() + '-reading.pdf';
 } else {
  const entry = window.LUISA_TEACHING[bookKey]?.chapters.find(item=>item.number===c);
  if (document.documentElement.dataset.luisaEdition === 'student' ||
      (['further-mechanics-1','further-statistics-1'].includes(bookKey) && !entry?.pdf)) return;
  link.href = base + `textbook/chapter-${String(c).padStart(2,'0')}.pdf`;
 }
 // The pupil toolbar hides this shared slot for textbook chapters.
 // Only a validated Finance lesson may show a reading in its place.
 link.style.display = privateFinance ? 'block' : '';
}
async function show(n){position=n;const [c,s]=refs[n];if(!decks.has(c)){const response=await fetch(base+`chapter-${String(c).padStart(2,'0')}.json?build=${buildRevision}`,{cache:'no-store'});if(!response.ok)throw Error('Unable to open lesson');decks.set(c,await response.json());}deck=decks.get(c);slide=deck.slides[s-1];$('slide-select').value=String(n);const url=new URL(location.href);url.searchParams.set('chapter',c);url.searchParams.set('slide',s);history.replaceState(null,'',url);LUISA_CONTROLS.updateToolbar(slide,deck.slides.length,s);document.title=slide.title+' · Luisa';const assignment=$('exercise-assignment');if(assignment){assignment.hidden=!slide.sourceAssignment;assignment.textContent=(slide.sourceAssignment||'').split('\\par ').join(' · ');}const markingNote=$('marking-note');if(markingNote)markingNote.hidden=!(slide.singlePageExercise||slide.solutionPanels);updateChapterLink(c,slide.lesson);const workedChapter=LUISA_CONTROLS.setChapterDocuments(base+`booklets/chapter-${String(c).padStart(2,'0')}.pdf`);$('worked-solutions').href=bookKey==='further-statistics-1'?LUISA_CONTROLS.workedPanelUrl(slide.solutionsResource,workedChapter,s,document.baseURI):(slide.solutionsResource||'');$('worked-solutions').style.display=slide.solutionsResource?'block':'none';$('chapter-select').value=String(c);reset();}
function resize(){if(!deck)return;if(slide.flowLayout){$('slide-frame').style.width='100%';$('slide-frame').style.height='auto';$('slide-content').style.transform='none';return;}const r=$('slide-region').getBoundingClientRect();const b=FMQ_FAITHFUL.bounds(slide,deck);const padding=getComputedStyle($('slide-region'));const availableWidth=r.width-parseFloat(padding.paddingLeft)-parseFloat(padding.paddingRight),availableHeight=r.height-parseFloat(padding.paddingTop)-parseFloat(padding.paddingBottom);const scale=Math.min(availableWidth/b.w,availableHeight/b.h);$('slide-frame').style.width=b.w*scale+'px';$('slide-frame').style.height=b.h*scale+'px';$('slide-content').style.width=b.w+'px';$('slide-content').style.height=b.h+'px';$('slide-content').style.transform=`scale(${scale})`;}
$('previous').onclick=()=>show(Math.max(0,position-1));$('next').onclick=()=>show(Math.min(refs.length-1,position+1));$('slide-select').onchange=e=>show(Number(e.target.value));$('next-step').onclick=()=>{const activity=embeddedFrame?.contentWindow?.luisaActivity;
 if(activity && (slide.matrixActivity.wholeSlide || !nextInteraction()) && activity.advance())return;
 if(embeddedFrame && slide.matrixActivity.wholeSlide){
  if(privateFinance && activity && position<refs.length-1) $('next').click();
  return;
 }
 if(LUISA_CALCULUS.advance()){updateStatus();return;}if(step<slide.animation.steps.length){play(slide.animation.steps[step++]);updateStatus();}else if(moreWorking()){renderSolutionPage(solutionPage+1);updateStatus();}else{const id=nextInteraction();if(id)doTrigger(id);}};$('reset').onclick=reset;$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{document.body.classList.toggle('board-mode');}resize();};window.addEventListener('resize',resize);document.addEventListener('keydown',e=>{if(['SELECT','BUTTON','A'].includes(document.activeElement.tagName))return;if(e.key==='ArrowRight')$('next').click();if(e.key==='ArrowLeft')$('previous').click();if(e.code==='Space'){e.preventDefault();$('next-step').click();}});
async function openChapter(c,n=1){if(!decks.has(c)){const r=await fetch(base+`chapter-${String(c).padStart(2,'0')}.json?build=${buildRevision}`,{cache:'no-store'});if(!r.ok)throw Error('Chapter unavailable');decks.set(c,await r.json());}refs=decks.get(c).slides.map((_,i)=>[c,i+1]);$('slide-select').innerHTML=decks.get(c).slides.map((s,i)=>`<option value="${i}">${i+1}. ${FMQ_SLIDE_RENDERER.escape(s.navigationTitle||s.title)}</option>`).join('');await show(Math.max(0,refs.findIndex(r=>r[1]===n)));}
window.FMQ_TEST={openChapter,show,reset,reveal:id=>doTrigger(id),getState:()=>({slide,deck,counts,step}),revealAll:()=>{for(const group of slide.animation.steps)play(group,true);step=slide.animation.steps.length;for(const [id,groups] of Object.entries(slide.animation.triggers)){if(!slide.covers.includes(id)){for(const group of groups)play(group,true);counts[id]=groups.length;}}for(const id of slide.covers){counts[id]=1;paintAnswer(id,true);for(const action of slide.afterAnswerActions?.[id]||[])apply(action,true);}renderSolutionPage(0);updateStatus();},next:()=>$('next-step').click()};
$('chapter-select').onchange=e=>openChapter(Number(e.target.value));
(async()=>{index=await(await fetch(base+'index.json?v=003')).json();if(bookKey==='quantitative-finance'||privateFinance){
  const link=$('library');
  link.href='quantitative-finance.html';
  link.title='Back to Quantitative Finance';
  link.setAttribute('aria-label',link.title);
  window.LUISA_TEACHING[bookKey]||={chapters:index.chapters};
 }
 const code=params.get('skill')||'1.01';skill=index.skills[code];const topic=Object.entries(index.topics).find(([,t])=>t.skills.includes(code));$('chapter-select').innerHTML=index.chapters.map(c=>`<option value="${c.number}">${c.number}. ${c.title}</option>`).join('');await LUISA_CONTROLS.loadBoardFonts();await openChapter(Number(params.get('chapter'))||skill?.primaryChapter||1,Number(params.get('slide'))||1);})().catch(e=>{$('status').textContent='Unable to open teaching slides: '+e.message;console.error(e);});
})();
