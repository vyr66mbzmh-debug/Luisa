// Only the projection is annotated. Printing always reuses the blank worksheet.
const completed=new Set(),progress=new Map();
function clearAnswers(){completed.clear();progress.clear()}
const direct=q=>!!q&&[10,16,18,45].includes(q.set);
const part=(root,id)=>root.querySelector('[data-ref="'+id+'"]');
function inlineBar(q){
 const step=solutionStep,done=step===q.steps.length;
 let text='';
 if(q.set===16&&q.level<4){
  text=step===1?'Gradient '+math('m='+number(q.m)):q.c==='0'?'The '+math('y')+'-intercept is 0, so the line passes through the origin '+math('(0,0)')+'.':'The '+math('y')+'-intercept is '+math(number(q.c))+', so the line passes through '+math('(0,'+number(q.c)+')')+'.';
 }else if(q.set===10){
  text=math(q.steps[step-1]);
 }else if(q.set===18){
  text=q.steps.slice(0,Math.min(step,2)).map(math).join(' &nbsp; ')+(done?' &nbsp; '+math(q.steps[2]):'');
 }
 return '<div class="inlineBar"><div aria-live="polite">'+text+'</div><button data-reveal '+(done?'disabled':'')+'>Reveal</button><button id="close" aria-label="Close working">✕</button></div>';
}
const inkText=t=>String(t).replace(/\\d?frac\{(-?\d+)\}\{(\d+)\}/g,'$1/$2').replace(/\\frac(\d)(\d)/g,'$1/$2').replace(/\\text\{([^}]+)\}/g,'$1').replace(/\\[, ]|\\quad/g,' ').replace(/(\d+\/\d+)x/g,'($1)x').replace(/-/g,'−');
function pen(host,t,cls=''){
 const node=document.createElement('span');
 node.className='redInk '+cls;
 node.textContent=inkText(t);
 host.append(node);
 return node;
}
function fill(host,t){
 if(!host)throw Error('Missing answer cell for '+t);
 host.replaceChildren();
 host.classList.add('filled');
 pen(host,t);
}
function under(el,lines){
 const pad=el.querySelector('.writeHere,.hwRules');
 const ruled=pad.querySelectorAll('i');
 if(ruled.length>=lines.length)lines.forEach((t,i)=>pen(ruled[i],t));
 else lines.forEach((t,i)=>{
  const ink=pen(pad,t);
  ink.style.top=(i*100/lines.length)+'%';ink.style.height=(100/lines.length)+'%';
 });
}
function readOff(el,q,step){
 const {m,c}=q,back=q.level===3,zero=c==='0';
 const ring=(t,show,extra)=>'<span class="'+(show?'inkRing ':'')+(extra?'added':'')+'">'+math(t)+'</span>';
 const coeff=ring((back&&frac(m)>0?'+':'')+number(m),true,Math.abs(frac(m))===1)+math('x');
 const constant=zero&&step<2?'':ring((!back&&frac(c)>=0?'+':'')+number(c),step>1,zero);
 el.querySelector('.taskText').innerHTML=math('y=')+(back?constant+coeff:coeff+constant);
 under(el,step===1?['m = '+m]:['m = '+m,'c = '+c+' → (0, '+c+')'+(zero?'  origin':'')]);
}
const red='#b21c33';
function svgLayer(host,w,h,markup,cls=''){
 host.insertAdjacentHTML('beforeend','<svg class="inkLayer '+cls+'" viewBox="0 0 '+w+' '+h+'" aria-hidden="true">'+markup+'</svg>');
}
function drawSegment(canvas,q,step,live){
 const [x,y,u,v]=q.segment,X=a=>29.5+31.75*a,Y=a=>392.2-31.75*a;
 const a=X(x),b=Y(y),c=X(u),d=Y(v);
 const dot=(i,j)=>'<circle cx="'+i+'" cy="'+j+'" r="5.2" stroke="white" stroke-width="1.4" fill="'+red+'"/>';
 let content=dot(a,b);
 if(live&&step<4)content+='<path d="M'+a+' '+b+'H'+c+(step>=2?'V'+d:'')+'" stroke="#276694" stroke-width="3.5" stroke-dasharray="7 4" fill="none"/>';
 if(step>=3)content+=dot(c,d);
 if(step===4)content+='<line x1="'+a+'" y1="'+b+'" x2="'+c+'" y2="'+d+'" stroke="'+red+'" stroke-width="4.2"/><text x="'+((a+c)/2+4)+'" y="'+((b+d)/2-7)+'" fill="'+red+'" stroke="white" stroke-width="4" paint-order="stroke" font-size="18" font-weight="bold">'+q.label+'</text>';
 svgLayer(canvas,677,416,content,'segmentTrace');
}
// Letter centres and grid axes measured on the original, unscaled diagrams.
const matchGeometry=[
 [357,415,27,391,31.75,31.75,[75,26,234,58,107,121,297,217,43,344]],
 [360,414,31.5,391,15.875,15.875,[269,26,79,122,238,153,143,248,301,344]],
 [356,415,28.5,391,31.75,15.875,[298,89,76,121,203,184,76,311,235,311]],
 [358,415,30,391,15.875,31.75,[46,89,204,26,331,184,78,248,236,344]]
];
function matchSpot(q,i){
 const [w,h,,,,,centres]=matchGeometry[i];
 const k='ABCDEFGH IJKLMNPQRSTU'.replace(' ','').indexOf(q.letter)%5;
 return '<span class="matchSpot" data-ref="'+q.id+'" style="left:'+centres[2*k]*100/w+'%;top:'+centres[2*k+1]*100/h+'%"></span>';
}
function traceMatch(root,q,step){
 const other=q.result.split(' ')[0];
 for(const z of [q.letter,...(step>=2?[other]:[])]){
  const item=QUESTIONS.find(v=>v.set===18&&v.letter===z),spot=part(root,item.id),canvas=spot.parentElement;
  const [w,h,ox,oy,dx,dy]=matchGeometry[+canvas.dataset.plot-1];
  const [x,y,X,Y]=item.ends,a=ox+x*dx,b=oy-y*dy,c=ox+X*dx,d=oy-Y*dy;
  spot.classList.add('matched');
  svgLayer(canvas,w,h,'<path d="M'+a+' '+b+'H'+c+'V'+d+'" fill="none" stroke="#b67919" stroke-width="3" stroke-dasharray="6 4"/><path d="M'+a+' '+b+'L'+c+' '+d+'" stroke="#124e84" stroke-width="5" stroke-linecap="round"/>');
 }
}
function pairs(root){
 const cells=root.querySelectorAll('.matches18>span');
 const seen=new Set();
 for(const id of completed){
  if(!id.startsWith('18-'))continue;
  const q=QUESTIONS.find(v=>v.id===id),[b,m]=q.result.split(' '),key=[q.letter,b].sort().join('');
  if(seen.has(key))continue;
  seen.add(key);
  [q.letter,b,m].forEach((v,i)=>fill(cells[11*i+seen.size],v));
  for(const letter of key)part(root,'18-0-'+letter).classList.add('paired');
 }
}
function onGrid(img,vb,markup){
 const wrap=document.createElement('span');
 img.replaceWith(wrap);wrap.append(img);wrap.className='drawingGrid';
 svgLayer(wrap,...vb,markup);
}
// The same field map is used for individual reveals, restored work and Reveal all.
// Step numbers are one-based and refer to the worked lines in solutions.py.
function tableAnswers(el,q,step){
 const [pair,a,b]=q.result.split(' '),[m,c]=pair.split(','),last=q.steps.length;
 if(q.set===13){
  const cells=el.querySelectorAll('.miniGrid>span:not(.drawingGrid)');
  let from=q.values[3]?2:3;
  for(let i=0;i<3;i++)if(!q.values[i]){
   if(step>=from)fill(cells[i+2],q.steps[from-1]);
   from++;
  }
  if(!q.values[3]&&step>=2)fill(cells[6],pair);
  if(+q.letter>2&&step>=(q.values[3]?1:2)&&!el.querySelector('.drawingGrid')){
   const [k,t]=q.axis;
   const p=k==='x'?[t,-5,t,5]:k==='y'?[-5,t,5,t]:[-5,-5*t,5,5*t];
   onGrid(el.querySelector('img'),[370,372],'<line x1="'+(176+32.7*p[0])+'" y1="'+(195-32.7*p[1])+'" x2="'+(176+32.7*p[2])+'" y2="'+(195-32.7*p[3])+'" stroke="'+red+'" stroke-width="4"/>');
  }
  return;
 }
 const nodes=el.querySelectorAll('.fields>span');
 const write=(i,when,val)=>{
  if(when&&step>=when&&(!q.values[i]||q.values[i].includes('square')))fill(nodes[i],val);
 };
 if(q.set===21&&q.section==='Complete'){
  write(1,2,q.steps[1]);write(0,last,pair);return;
 }
 const eq=equation(m,c),intercept='(0,'+c+')';
 if(q.set===19){
  write(0,last,eq);write(1,last-2,m);write(2,last,intercept);return;
 }
 if(q.set===21){
  write(1,last-3,eq);write(2,last-2,m);write(3,last,intercept);return;
 }
 // Equation, sketch, gradient, y-intercept and two partially given points.
 const stages=[
  [0,2,2,2,3,5],[0,2,2,2,3,5],[2,2,0,0,4,6],
  [3,3,0,2,0,5],[3,0,1,2,4,6],[4,4,1,3,0,0]
 ][Number(q.letter)-1];
 [eq,null,m,intercept,a,b].forEach((v,i)=>{if(v)write(i,stages[i],v)});
 if(stages[1]&&step>=stages[1]&&!nodes[1].querySelector('.drawingGrid')){
  const y=x=>110-27.1*(frac(m)*x+frac(c));
  onGrid(nodes[1].querySelector('img'),[222,220],'<path d="M2 '+y(-4)+'L218 '+y(4)+'" stroke="'+red+'" stroke-width="3.2"/>');
 }
}
function spiderAnswers(el,q,step){
 const [pair,r,a,b,standard]=q.result.split(' '),[m,c]=pair.split(',');
 const start=q.steps.findIndex(t=>t.startsWith('m='))+1;
 const wrap=document.createElement('span');wrap.className='spiderOverlay';el.append(wrap);
 const coords=[[20,21],[78,21],[20,64],[80,55],[37,87],[72,83]];
 const stages=[start+3,start+1,start+4,start+5,start,standard?q.steps.length:start-1];
 ['('+r+',0)','(0,'+c+')',a,b,m,standard||equation(m,c)].forEach((t,i)=>{
  if(step<stages[i])return;
  const label=pen(wrap,t,'spoke');
  label.style.left=coords[i][0]+'%';label.style.top=coords[i][1]+'%';
 });
 if(step>=start+3){
  const mini=document.createElement('div');mini.className='miniSketch';mini.innerHTML=quickSketch(q);wrap.append(mini);
 }
}
function revisionPlot(el,step){
 // Same 12-unit grid as revisionGrid. The line through (2,5) and (4,11)
 // is y = 3x - 1. Extend it to the two edges of the 0 <= y <= 12 window.
 const grid=el.querySelector('.hwWork svg');
 grid.insertAdjacentHTML('beforeend','<g class="revisionPlot" stroke="'+red+'" stroke-width="1.7" fill="none">'+
  '<line x1="20" y1="149" x2="68" y2="5"/>'+
  '<path d="M40 89H64'+(step>=2?'V17':'')+'" stroke="#26638c" stroke-dasharray="3 2"/>'+
  '<circle cx="40" cy="89" r="2" fill="'+red+'"/><circle cx="64" cy="17" r="2" fill="'+red+'"/>'+
  '<g stroke="white" stroke-width="2.5" paint-order="stroke" font-size="9" fill="#144870"><text x="52" y="99">+2</text>'+
  (step>=2?'<text x="74" y="56">+6</text>':'')+'</g></g>');
}
function paintStep(root,q,step){
 const el=part(root,q.id);
 if(!el||!step||el.dataset.solved)return;
 const s=q.set,result=q.result,[m,c]=result.split(','),last=q.steps.at(-1);
 const end=q.steps.length,done=step===end;
 if(done)el.dataset.solved='true';
 if(s===10){drawSegment(root.querySelector('.segmentCanvas'),q,step,!done);return}
 if(s===18)return;
 if(s===16&&q.level<4)return readOff(el,q,step);
 if(s===45||s===16)return under(el,s===45?q.steps.slice(0,step):[q.steps[step-1]]);
 if([13,19,21,24].includes(s))return tableAnswers(el,q,step);
 // Only replace annotations in the current box. Leave prompts and tap targets intact.
 el.querySelectorAll('.redInk,.spiderOverlay,.revisionPlot').forEach(e=>e.remove());
 if([34,35].includes(s))return spiderAnswers(el,q,step);
 if(s===14){
  if(q.pic){
   const cells=el.querySelectorAll('.filmTable>span');
   q.steps.slice(0,step).forEach((t,j)=>{fill(cells[2*j+2],t.split('\\')[0]);fill(cells[2*j+3],result[j])});
  }else if(done){el.querySelector('.taskText').textContent='The name of the film is ';pen(el.querySelector('.taskText'),result,'filmInk')}
  return;
 }
 if(s===23&&q.table){
  const cells=el.querySelectorAll('.xy>span');
  const answers=result.split(','),first=end-answers.length;
  answers.forEach((v,j)=>{if(step>=first+j)fill(cells[5+j],v)});return;
 }
 if(s===17){
  const [letter,gradient]=result.split(' ');
  if(step>=end-1)under(el,['m = '+gradient+(done?'  →  '+letter:'')]);
  if(done)fill(root.querySelectorAll('.matches17>span')[11+Number(q.letter)],letter);return;
 }
 if(s===20&&q.level>=3||s===25&&q.level===4){
  const lines=[];
  if(step>=end-3)lines.push(equation(m,c));
  if(step>=end-2)lines.push('m = '+m+(done?'   (0, '+c+')':''));
  return under(el,lines);
 }
 if(s===47&&q.letter==='d'){
  revisionPlot(el,step);
  return under(el,['run = 2','rise = 6','m = rise/run','m = 6/2 = '+result].slice(0,step));
 }
 if(s===47&&q.level===1){
  if(step>=end-2)under(el,done?['m = '+m,'c = '+c+' → (0, '+c+')']:['m = '+m]);
  return;
 }
 if(s===11||s===12||s===47){
  const grad=q.m??m,intercept=q.c??c;
  if(step>=end-2)under(el,['m = '+grad+(step>=end-1?'    c = '+intercept:''),...(done?[last]:[])]);
  return;
 }
 if(!done)return;
 if(s===22){el.querySelectorAll('.options>span')['ABC'.indexOf(result)].classList.add('oddAnswer');return}
 if(s===23)return under(el,[['11','36'].includes(q.letter)?last:result]);
 if(s===44)return under(el,[q.level===2?last:result]);
 under(el,[s===8||s===9?'m = '+result:last]);
}
function paintAnswers(root){
 const q=selectedWork();
 for(const item of booklet.sheets.get(current().num)){
  const step=completed.has(item.id)?item.steps.length:progress.get(item.id);
  if(step)paintStep(root,item,step);
 }
 if(sheet===18){
  pairs(root);
  if(q){
   traceMatch(root,q,solutionStep);
   if(!answered(q)){
    const cells=root.querySelectorAll('.matches18>span');
    const column=1+root.querySelectorAll('.matches18 .filled').length/3;
    fill(cells[column],q.letter);
    if(solutionStep>=2)fill(cells[11+column],q.result.split(' ')[0]);
   }
  }
 }
}
