'use strict';
(()=>{
const courseAssets="resources/teaching/v003/core-pure-2/";
let pages={};
const labelArt={
  "square": [
    29.884158,
    20.318379,
    "resources/teaching/v003/core-pure-2/assets/v112-label-square.svg"
  ],
  "log": [
    25.414788,
    20.318379,
    "resources/teaching/v003/core-pure-2/assets/v112-label-log.svg"
  ],
  "sqrt": [
    33.717014,
    22.64005,
    "resources/teaching/v003/core-pure-2/assets/v112-label-sqrt.svg"
  ],
  "end": [
    55.344194,
    20.408419,
    "resources/teaching/v003/core-pure-2/assets/v112-label-end.svg"
  ],
  "x": [
    5.250311,
    4.513076,
    "resources/teaching/v003/core-pure-2/assets/v112-label-x.svg"
  ],
  "y": [
    4.881694,
    6.445828,
    "resources/teaching/v003/core-pure-2/assets/v112-label-y.svg"
  ],
  "t": [
    3.287671,
    6.346202,
    "resources/teaching/v003/core-pure-2/assets/v112-label-t.svg"
  ],
  "h": [
    5.439601,
    7.023661,
    "resources/teaching/v003/core-pure-2/assets/v112-label-h.svg"
  ],
  "R": [
    7.521793,
    7.023661,
    "resources/teaching/v003/core-pure-2/assets/v112-label-R.svg"
  ]
};
const tex=(s,display=false)=>katex.renderToString(s,{displayMode:display,throwOnError:true,output:'htmlAndMathml'});
const rich=s=>s.replace(/»[.,](?![.\d])/g,'»').replace(/«([^»]+)»/g,(_,m)=>tex(m));
const eq=s=>s?'<div class="eq">'+tex(s,true)+'</div>':'';
const modes={
 split:{x:[-2.15,2.15],y:5,xt:[-2,-1,1,2],yt:[1,2,3,4],v:'h',f:x=>1/(x*x),min:.08,max:.95,formula:'y = 1/x²'},
 tail:{x:[-.7,17.5],y:1.45,xt:[1,4,8,12,16],yt:[.5,1],v:'R',f:x=>1/(x*x),min:1,max:16,formula:'y = 1/x²'},
 log:{x:[-.7,17.5],y:1.45,xt:[1,4,8,12,16],yt:[.5,1],v:'t',f:x=>1/x,min:1,max:16,formula:'y = 1/x'},
 zero:{x:[-.14,1.5],y:8,xt:[.5,1],yt:[2,4,6],v:'t',f:x=>1/(x*x),min:.06,max:.95,formula:'y = 1/x²'},
 sqrt:{x:[-.14,1.5],y:5,xt:[.5,1],yt:[1,2,3,4],v:'t',f:x=>1/Math.sqrt(x),min:.015,max:.95,formula:'y = 1/√x'},
 end:{x:[-.15,2.35],y:5,xt:[1,2],yt:[1,2,3,4],v:'t',f:x=>x/Math.sqrt(4-x*x),min:.1,max:1.995,formula:'y = x/√(4 − x²)'}
};
let seq=0;
function short(n){return String(+n.toFixed(3))}
function mathLabel(key,x,y,size,align='middle'){
 const [w,h,src]=labelArt[key],width=w*size,height=h*size;
 const left=align==='end'?x-width:align==='middle'?x-width/2:x;
 return '<image data-tex-label="'+key+'" x="'+left+'" y="'+(y-height)+'" width="'+width+'" height="'+height+'" href="'+src+'"/>';
}
function graph(kind,v,opt={}){
 const m=modes[kind],id='plot'+(++seq),L=35,R=500,T=50,B=251;
 const X=x=>L+(x-m.x[0])/(m.x[1]-m.x[0])*(R-L),Y=y=>B-y/m.y*(B-T);
 let s='<svg class="plot" role="img" aria-label="'+(opt.blank?'Labelled Cartesian grid for sketching':m.formula+' with the integration region')+'" viewBox="0 0 530 295"><defs><clipPath id="'+id+'"><rect x="'+L+'" y="'+T+'" width="'+(R-L)+'" height="'+(B-T)+'"/></clipPath></defs>';
 const line=(x,y,u,w,col,width=1,extra='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+w+'" stroke="'+col+'" stroke-width="'+width+'" '+extra+'/>';
 const text=(x,y,t,cls='',align='middle')=>'<text x="'+x+'" y="'+y+'" class="'+cls+'" text-anchor="'+align+'">'+t+'</text>';
 const dx=(kind==='tail'||kind==='log')?1:(kind==='split'?.25:.1),dy=m.y<2?.125:(m.y===8?.5:.25);
 for(let i=Math.ceil(m.x[0]/dx);i<=m.x[1]/dx;i++)s+=line(X(i*dx),T,X(i*dx),B,'#e1e8e4');
 for(let i=1;i*dy<m.y;i++)s+=line(L,Y(i*dy),R,Y(i*dy),'#e1e8e4');
 if(!opt.blank){
 const ranges=kind==='split'?[[m.x[0],-.012],[.012,m.x[1]]]:[[kind==='end'?0:.015,kind==='end'?1.9999:m.x[1]]];
 const pts=(a,b)=>{let arr=[];for(let i=0;i<=320;i++){let x=a+(b-a)*i/320;arr.push(X(x).toFixed(2)+','+Y(Math.min(m.y*1.2,m.f(x))).toFixed(2));}return arr.join(' ')};
 const intervals=kind==='split'?[[-1,-(opt.full?.01:v)],[opt.full?.01:v,1]]:kind==='end'?[[0,opt.full?1.9999:v]]:kind==='zero'||kind==='sqrt'?[[opt.full?.012:v,1]]:[[1,opt.full?m.x[1]:v]];
 s+='<g clip-path="url(#'+id+')">';
 for(const [a,b] of intervals)if(a<b)s+='<polygon points="'+X(a)+','+B+' '+pts(a,b)+' '+X(b)+','+B+'" fill="#9bc6b9" opacity=".78"/>';
 for(const [a,b] of ranges)s+='<polyline points="'+pts(a,b)+'" fill="none" stroke="#163c50" stroke-width="3" stroke-linejoin="round"/>';
 if(!opt.full){
 for(const a of kind==='split'?[-v,v]:[v])s+=line(X(a),B,X(a),Y(Math.min(m.y,m.f(a))),'#a36c23',2,'stroke-dasharray="5 3"');
 }
 if(kind==='end')s+=line(X(2),B,X(2),T,'#a36c23',1.5,'stroke-dasharray="4 4"');
 s+='</g>';
 if(!opt.full && opt.mark!==false){
 const name=opt.symbol||m.v,top=T+20;
 s+=line(X(v),top+6,X(v),B,'#ac792e',1.1,'stroke-dasharray="3 5"')+mathLabel(name,X(v)+6,top,1.65,'start');
 s+='<circle cx="'+X(v)+'" cy="'+B+'" r="3.3" fill="#ac792e"/>';
 }

 }
 s+=line(L,B,R+6,B,'#445f69',1.5)+line(X(0),B+4,X(0),T-6,'#445f69',1.5);
 s+='<path d="M'+(R+8)+' '+B+'l-7 -3v6z M'+X(0)+' '+(T-8)+'l-3 7h6z" fill="#445f69"/>';
 for(const a of m.xt)s+=line(X(a),B-3,X(a),B+4,'#445f69')+text(X(a),B+19,a);
 for(const a of m.yt)s+=text(X(0)-7,Y(a)+4,a,'','end');
 s+=text(X(0)-5,B+18,'0','','end')+mathLabel('x',R+19,B+4,2)+mathLabel('y',X(0)+10,T-9,2);
 if(!opt.blank)s+=mathLabel(({split:'square',tail:'square',zero:'square',log:'log',sqrt:'sqrt',end:'end'})[kind],R-2,T-5,1.85,'end');
 if(!opt.blank&&opt.full&&(kind==='tail'||kind==='log'))s+=text(R-1,B+37,'shaded tail continues →','','end');
 return s+'</svg>';
}
function flowText(text){return text.split(/(\\\([\s\S]*?\\\))/g).map(x=>x.startsWith('\\(')?tex(x.slice(2,-2)):x.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')).join('');}
function fitFlow(grid){
 let size=grid.classList.contains('paper')?37:40;
 function fits(){return [...grid.children].every(col=>col.scrollHeight<=col.clientHeight+2 && [...col.querySelectorAll('.lesson-image-tex,.extra-working,.classroom-working')].every(e=>e.scrollWidth<=e.clientWidth+2));}
 do{grid.style.setProperty('--review-font',size+'px');if(fits())break;size--;}while(size>=21);
 grid.dataset.fit=String(fits());grid.dataset.font=size;
}
function buildFlow(s){
 const canvas=document.querySelector('.lesson-canvas'),grid=document.createElement('div');
 grid.className='review-grid'; canvas.append(grid);
 const definitions=Object.fromEntries(s.shapes.map(x=>[x.id,x]));
 const col=()=>{let c=document.createElement('section');grid.append(c);return c;};
 const one=s.reviewColumns.length===1,left=one?col():null,right=one?col():null;
 grid.style.gridTemplateColumns=one?'minmax(0,.95fr) minmax(0,1.05fr)':'repeat('+s.reviewColumns.length+',minmax(0,1fr))';
 for(const group of s.reviewColumns){
  const main=left||col(),head=document.createElement('strong');head.className='question-header';head.textContent=group.header;main.append(head);
  for(const id of group.items){const spec=definitions[id],node=by(id);if(!node)continue;
   node.querySelector(':scope > .lesson-drawing')?.remove();node.classList.add('review-item');
   if(spec.asset){node.classList.add('review-figure');node.replaceChildren(Object.assign(document.createElement('img'),{src:courseAssets+spec.asset,alt:spec.alt||'Graph for '+group.header}));}
   if(!spec.answerFor){main.append(node);if(s.sourceSlide===15){const figure=document.createElement('div');figure.className='review-figure';figure.append(Object.assign(document.createElement('img'),{src:courseAssets+'assets/v112-mean.svg',alt:'A rectangle of mean height has the same area as the region under the curve.'}));main.append(figure);}if(s.sourceSlide===32&&id==='native-1')node.classList.add('standard-result');continue;}
   const cell=document.createElement('div');cell.className='review-answer';(right||main).append(cell);cell.append(node);
   const cover=by(spec.answerFor),label=definitions[spec.answerFor].coverLabel||'Solution';
   cover.replaceChildren(document.createTextNode(label));cell.append(cover);
   cell.dataset.label=label;cell.dataset.workId=id;
   if(spec.asset)cell.classList.add('graphic-cell');
   if(!spec.asset&&s.reviewNotes[id]){
    const note=s.reviewNotes[id];
    const sentence=note;
    const bridge=document.createElement('div');bridge.className='classroom-working';
    bridge.innerHTML=sentence.split('\n').map(flowText).join('<br>');
    if(/^\([a-z]\)$/.test(label)){const part=document.createElement('strong');part.textContent=label+' ';bridge.prepend(part);}
    node.prepend(bridge);
   }
  }
 }
 fitFlow(grid);document.fonts.ready.then(()=>{if(grid.isConnected)fitFlow(grid);});
}
let active=null,states={},current=0,embedded=null;
const by=id=>document.querySelector('[data-shape="'+id+'"]');
function drawAt(i,v,whole) {
 const host=by('work-'+i);
 if(!host)return;
 host.querySelector('.work-graph').innerHTML=graph(pages[i].graph,v,{full:whole,symbol:i===4?'t':modes[pages[i].graph].v});
 const svg=host.querySelector('svg.plot');svg.style.cssText='display:block;width:100%;height:100%';
}
function show(i,k) {
 if(current===6){
  const equations=i===6?[String.raw`\lim_{t\to0^+}\left[-\frac1x\right]_t^1`,String.raw`=\lim_{t\to0^+}\left(\frac1t-1\right)=+\infty`]:[String.raw`\lim_{t\to2^-}\left[-\sqrt{4-x^2}\right]_0^t`,String.raw`=\lim_{t\to2^-}\left(2-\sqrt{4-t^2}\right)=2`];
  states[i]={k:pages[i].steps.length-1};
  by('work-'+i).innerHTML='<div class="lesson-image-tex" style="font-size:36px;color:#1760a6">'+equations.map(eq).join('')+(i===6?'The integral diverges.':'The integral converges to 2.')+'</div>';
  return;
 }
 const p=pages[i],host=by('work-'+i),item=p.steps[k],old=states[i]?.v??p.frames[k],v=p.frames[k],key=Symbol();
 states[i]={k,v,key};
 host.innerHTML='<div class="lesson-image-tex" style="font-size:34px;line-height:1.28;color:#1760a6"><strong>'+item[0]+'.</strong> '+rich(item[1])+(item[2]?eq(item[2]):'')+'</div><div class="work-graph" style="position:absolute;bottom:0;left:0;width:100%;height:49%"></div>';
 const text=host.firstChild;
 const counter=document.createElement('span');counter.className='calculus-step';counter.textContent='Step '+(k+1)+' of '+p.steps.length;
 if (p.steps.length > 1) {
  if (k + 1 < p.steps.length) {
   const next = document.createElement('button');
   next.type = 'button';
   next.className = 'calculus-next-step';
   next.textContent = 'Next ›';
   next.onclick = event => {
    event.stopPropagation();
    active = i;
    show(i, k + 1);
    document.dispatchEvent(new Event('calculus-step-changed'));
   };
   counter.append(' · ', next);
  }
  text.prepend(counter);
 }
 text.querySelectorAll('.katex-display').forEach(e=>e.style.margin='.35em 0');
 while((text.offsetHeight>host.clientHeight*.5||text.scrollWidth>host.clientWidth)&&parseFloat(text.style.fontSize)>25)text.style.fontSize=(parseFloat(text.style.fontSize)-.5)+'px';
 if(k===p.steps.length-1 && !item[2] && k>0){
  text.insertAdjacentHTML('beforeend',eq(p.steps[k-1][2]));
  while((text.offsetHeight>host.clientHeight*.51||text.scrollWidth>host.clientWidth)&&parseFloat(text.style.fontSize)>24)text.style.fontSize=(parseFloat(text.style.fontSize)-.5)+'px';
 }
 const graphHeight=Math.max(0,Math.min(host.clientHeight*.49,host.clientHeight-text.offsetHeight-10));
 host.querySelector('.work-graph').style.height=graphHeight+'px';
 const start=performance.now(),ms=matchMedia('(prefers-reduced-motion: reduce)').matches?0:750;
 function frame(now){if(states[i]?.key!==key||!host.isConnected)return;const t=ms?Math.min(1,(now-start)/ms):1;drawAt(i,old+(v-old)*t*t*(3-2*t),(i===1&&k===0)||k===p.steps.length-1);if(t<1)requestAnimationFrame(frame);}
 frame(start);
}
function closeGeo(){if(embedded){embedded.remove();embedded=null;}}
window.LUISA_CALCULUS={
 mount(s){
  states={};active=null;current=s.calculusReview?s.sourceSlide:0;closeGeo();if(!current)return;pages=s.starterExamples||{};if(s.reviewColumns)buildFlow(s);
  for(const [id,example] of Object.entries(pages)){
   if(current===6 || example.steps.length<2)continue;
   const cover=by('answer-'+id);
   if(cover)cover.textContent=example.name+' · '+example.steps.length+' steps';
  }
  const geo = by('geogebra');
  if (current !== 3 || !geo) return;
  const open = document.createElement('button');
  open.type = 'button';
  open.textContent = 'Show construction';
  open.className = 'calculus-construction-toggle';
  const external = document.createElement('a');
  external.className = 'geogebra-activity-link';
  external.href = 'https://www.geogebra.org/m/qreevwmr';
  external.target = '_blank';
  external.rel = 'noopener noreferrer';
  external.setAttribute('aria-label', 'Open in GeoGebra');
  external.innerHTML = 'Open in <img src="assets/luisa/geogebra-gold.png" alt="">';
  geo.replaceChildren(open, external);
  open.onclick = event => {
   event.stopPropagation();
   if (embedded) {
    closeGeo();
    open.textContent = 'Show construction';
    return;
   }
   embedded = document.createElement('div');
   embedded.className = 'calculus-construction';
   const frame = document.createElement('iframe');
   frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
   frame.src = 'https://www.geogebra.org/material/iframe/id/vpnwpepr/width/900/height/580/stb/false/smb/false/asb/false/ai/false/rc/false/ld/false/sdz/false/sfsb/true';
   frame.allowFullscreen = true;
   frame.title = 'Improper integrals';
   embedded.append(frame);
   by('work-2').parentElement.append(embedded);
   open.textContent = 'Return to the working';
  };
 },
 reveal(key,open){if(!/^answer-\d+$/.test(key)||current<3||current>6)return;const i=Number(key.slice(7));closeGeo();if(open){active=i;show(i,0);}else{delete states[i];active=null;}},
 progress(){if(!current||current===6||!Object.keys(pages).length)return null;const id=active??Object.keys(pages)[0];return {current:states[id]?states[id].k+1:0,total:pages[id].steps.length};},
 pending(){return active!==null&&states[active].k+1<pages[active].steps.length;},
 advance(){if(!this.pending())return false;show(active,states[active].k+1);return true;}
};

})();
