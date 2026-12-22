import {plotProgression} from './progressions.js';
import {question,trace} from './source-panel.js';
let media={},image,ticket=0,mediaReady=Promise.resolve();
import {setup,construct} from './construction.js';
import {initStudy,plotStudy} from './studies.js';
import {curve} from './functions.js';
import {fmt,round,expression,ink,polynomial} from './parser.js';
import {geometry,plot,preview,clearPlot} from './plot.js';
const $=s=>document.querySelector(s),lab=$('#lab'),gg=$('#gg'),dock=$('#plot');
let api,loading=false,offline=false,latest,choice,q,abc,N,show,active,raf;
function closeGraph(){
 clearScene();lab.hidden=true;parent.postMessage('luisa-model-close',location.origin);
}
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==parent||!e.data?.luisaModel)return;
 const {result,i,d}=e.data.luisaModel;
 choice=result.out;media=result.media||{};
 $('#topic').textContent=d.title;
 const box=$('#choices');box.replaceChildren();
 if(choice.length>1){
  const pick=document.createElement('select');pick.setAttribute('aria-label','Select example');
  choice.forEach((item,j)=>pick.add(new Option(item.label+(item.desc?' · '+item.desc:''),j)));
  pick.value=i;pick.onchange=()=>choose(+pick.value);box.append(pick);
 }
 lab.hidden=false;$('#close').focus();lab.scrollTop=0;
 $('details').open=false;choose(i);load();
} );
function load(){
 if(loading||api)return;
 loading=true;
 const s=document.createElement('script');s.src='https://www.geogebra.org/apps/deployggb.js';
 const error=()=>{offline=true;if(!api){loading=false;$('#connection').textContent='GeoGebra unavailable · check your connection';if(q?.kind)$('#fallback').textContent='Reconnect and reopen the model.'}};
 s.onerror=error;
 const timed=setTimeout(error,24000);
 s.onload=()=>new GGBApplet({id:'luisaPlot',appName:'classic',width:960,height:640,disableAutoScale:true,showToolBar:false,showMenuBar:false,showAlgebraInput:false,enableRightClick:false,enableShiftDragZoom:true,showZoomButtons:false,language:'en',appletOnLoad(x){
  clearTimeout(timed);api=x;offline=false;if(!lab.hidden)paint()
 }},true).inject('mount');
 document.head.append(s);
}
function fit(){
 const scale=Math.min(dock.clientWidth/960,dock.clientHeight/640);
 gg.style.transform='scale('+scale+')';gg.style.left=(dock.clientWidth-960*scale)/2+'px';gg.style.top=(dock.clientHeight-640*scale)/2+'px';
}
new ResizeObserver(fit).observe(dock);
function choose(index){
 clearScene();active=index;q=choice[index];image=question(q,media);if(q.kind){startScene(q);return}abc=q.abc?.slice();show=false;N=8;
 $('#controls').replaceChildren();
 $('#badge').textContent=(q.route==='Teaching example'?'Illustration':'GeoGebra')+' · '+q.label;
 $('#note').textContent=q.note||(q.parameter?'Move '+q.parameter+' and watch the roots change.':q.linear?'Which output do you get when the input is 3?':q.points?'Show features to see the points used in the table.':q.linear?'How does changing the gradient affect the line?':'Can you predict how many times the curve meets the horizontal axis?');
 function bind(label,initial,step,lo,hi,change){
  const el=document.createElement('div');
  el.innerHTML='<div class="slideVal"><span></span><input type="number"></div><input type="range">';
  el.querySelector('span').textContent=label;
  const [field,range]=el.querySelectorAll('input');
  for(const input of [field,range]){
   Object.assign(input,{min:lo,max:hi,step:input===field?'any':step,value:initial});input.setAttribute('aria-label',label);
   input.oninput=()=>{
    const z=input.valueAsNumber;if(!Number.isFinite(z)||z<lo||z>hi||input.validity.stepMismatch)return;
    (input===field?range:field).value=z;change(z);update()
   };
  }
  field.onchange=()=>field.value=range.value;
  $('#controls').append(el);
 }
 if(q.capacity){
  bind('Ticket price (£)',20,1,0,40,v=>q.ticket=v);
  q.ticket=20;
 }
 if(q.special)bind('Terms',N,1,2,40,v=>N=v);
 else if(q.parameter){
  const z=q.parameter;
  bind(z+' in '+q.raw,1,z==='p'?1:z==='k'?.025:.125,z==='s'?.125:-15,15,v=>abc=polynomial(q.raw,q.v,{[z]:v}));
 }else{
  const variable=q.axis||q.v;
  abc.forEach((x,i)=>{
   if(q.capacity||(!i&&q.linear))return;
   let step=Math.abs(x)>1000?100:Math.abs(x)>100?5:Math.abs(x)>20?1:.25;
   if(x&&Math.abs(x)<.1)step=10**Math.floor(Math.log10(Math.abs(x)))/5;
   if(x&&Math.abs(x/step-Math.round(x/step))>1e-9)step=10**(-Math.min(9,(String(x).split('.')[1]||'').length));
   const span=round(Math.ceil(Math.max(Math.abs(x)*2,step*32,step<.01&&Math.abs(x)>.1?6:0)/step)*step);
   bind(['a · '+variable+'²','b · '+variable,'c · constant'][i],x,step,-span,span,v=>abc[i]=v);
  });
 }
 update();
}
function update(){
 latest=geometry(q,abc,show,N);
 const conceal=q.derived&&!show;
 $('#controls').hidden=conceal;
 $('details').hidden=conceal;
 $('#equation').textContent=conceal?(q.route==='Slide text'&&q.raw?q.raw:q.desc||'Explore the graph'):latest.equation;
 if(q.capacity){
  const v=q.ticket,r=v*Math.min(25000,40000-1000*v);
  latest.items.push({name:'Ticket',cmd:'('+v+','+r+')',color:ink,weight:5});
  latest.dots.push([v,r,ink]);latest.stats.unshift(['Revenue','£'+r.toLocaleString('en-GB')]);
 }
 if(!conceal&&q.rearranged)$('#equation').insertAdjacentHTML('beforeend','<p>Rearrange the equation to make y the subject.</p>');
 else if(!conceal&&q.raw?.includes('=')&&!q.raw.endsWith('=')&&!/^(y|r|g|[fg]\(x\))=/.test(q.raw)&&q.raw.split('=')[1]!=='0'&&!q.special){$('#equation').insertAdjacentHTML('beforeend','<p>Graph of the left side minus the right side.</p>');}
 $('#reveal').textContent=show?'Hide features':'Show features';
 $('#answer').innerHTML=show?latest.stats.map(([l,v,c])=>'<div><span>'+l+'</span><strong style="color:'+(c||ink)+'">'+v+'</strong></div>').join(''):'';
 const explanation=$('#explain');
 explanation.textContent=({'Worksheet working':'The worksheet is an image. This graph comes from the corresponding algebra in the teacher’s working.','Worksheet substitution':'The interpreter substitutes the constants from the worked example.','Worksheet coefficients':'The teacher’s working supplies the three coefficients.','Table of values':'The curve was fitted to three table entries and checked against every remaining value.','Teaching example':'A teacher-selected illustration is supplied for this slide.','Worked example':'The equation comes from the worked solution.','Parameter':'An unknown coefficient becomes a slider.','Slide text':'The interpreter reads the mathematical expression from the lesson.'})[q.route]||q.route;
 for(const s of [q.raw,latest.items[0]?.cmd])if(s){const code=document.createElement('code');code.textContent=s;explanation.append(code)}
 explanation.append('The graph is built in this tab. No .ggb file is created.');
 cancelAnimationFrame(raf);
 if(!api){$('#fallback').innerHTML=preview(latest);$('#connection').textContent=offline?'Local graph · GeoGebra unavailable':'Local graph · Opening GeoGebra…'}
 else raf=requestAnimationFrame(paint);
}
function paint(){
 if(lab.hidden)return;
 if(q.kind){drawScene();return}
 try{plot(api,latest);fit();gg.style.visibility='visible';$('#connection').textContent='GeoGebra · Live'}
 catch(e){console.error(e);gg.style.visibility='hidden';$('#fallback').innerHTML=preview(latest);$('#connection').textContent='Local graph · GeoGebra could not draw this example'}
}
$('#reveal').onclick=()=>{if(q.kind){toggleScene();return}show=!show;update()};
$('#reset').onclick=()=>choose(active);

$('#close').onclick=closeGraph;
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeGraph()});

const custom=kind=>['progression','construction','study','histogram','triangle','wave','curve','axis','distribution','energy','impulse'].includes(kind);
const navy='#183c59',sea='#008784',berry='#b03358',gold='#b77418';
let demo,watch,initialView;
const controls=$('#controls'),ans=$('#answer'),eq=$('#equation'),note=$('#note'),rev=$('#reveal');
function clearScene(){
 ticket++;
 cancelAnimationFrame(raf);clearInterval(watch);watch=null;demo=null;show=false;
 controls.hidden=false;gg.style.visibility='hidden';$('details').hidden=false;
 if(api)api.setRepaintingActive(true);
}
function drawSoon(){
 if(api){cancelAnimationFrame(raf);raf=requestAnimationFrame(drawScene)}
}
function switcher(labels,current,act){
 const div=document.createElement('div');div.className='switch';
 labels.forEach((text,i)=>{
  const b=document.createElement('button');b.textContent=text;b.classList.toggle('on',i===current);
  b.onclick=()=>{[...div.children].forEach(el=>el.classList.toggle('on',el===b));act(i)};
  div.append(b)
 });controls.append(div)
}
function slider(label,value,lo,hi,step,act){
 const row=document.createElement('div');
 row.innerHTML='<div class="slideVal"><span></span><output></output></div><input type="range">';
 const input=row.querySelector('input'),val=row.querySelector('output');
 row.querySelector('span').textContent=label;
 // Anchor the steps to the exact initial value, including derived measures.
 const min=lo+Math.max(0,(value-lo)-Math.floor((value-lo)/step+1e-9)*step);
 Object.assign(input,{min,max:hi,step,value});input.setAttribute('aria-label',label);
 val.textContent=fmt(value,9);
 input.oninput=()=>{val.textContent=fmt(+input.value,9);act(+input.value)};
 controls.append(row)
}
function stats(rows){
 ans.replaceChildren();
 for(const [label,value,c] of rows){
  const row=document.createElement('div');const a=document.createElement('span'),b=document.createElement('strong');
  a.textContent=label;b.textContent=value;b.style.color=c||navy;row.append(a,b);ans.append(row)
 }
}
function startScene(item){
 demo=structuredClone(item);
 controls.replaceChildren();ans.replaceChildren();eq.replaceChildren();note.textContent='';
 $('#badge').textContent=(q.route==='Teaching example'?'Illustration':({progression:'Sequences',space:'Space coordinates',source:'Drawing tools',construction:'Construction',study:'Explore',solid:'3D',circle:'Circle theorems',power:'Hundred · Circle theorems',matrix:'Matrices',distribution:'Distribution',energy:'Illustration',impulse:'Impulse',triangle:'Cosine rule',histogram:'Histogram',wave:'Trigonometry',curve:'Explore the graph',axis:'Straight lines'})[q.kind])+' · '+q.label;
 $('details').hidden=true;$('#fallback').textContent='Opening GeoGebra…';
 $('#connection').textContent=offline?'Reconnect for GeoGebra':'';
 if(item.kind==='source'){
  demo.mode=0;
  switcher(['Angle','Normal','Circle'],0,i=>{demo.mode=i;drawSoon()});
  note.textContent='Drag A, B and C onto the drawing. Measurements apply only to the drawing. Use the printed values for your calculation.';
  rev.textContent='Show measurements';
 }
 if(custom(item.kind))initConstruction();
 if(item.kind==='solid')initSolid();
 if(item.kind==='space'){
  demo.view=0;rev.textContent='Show distances';
  switcher(['3D','Plan','Side'],0,i=>{demo.view=i;rotateView()});
  demo.values.forEach((v,i)=>slider(q.labels[Math.floor(i/3)]+' · '+'xyz'[i%3],v,Math.min(-10,v*2),Math.max(10,v*2),.1,x=>{demo.values[i]=x;drawSoon()}));
  note.textContent='Rotate the view or vary one coordinate. Which distances change?';
 }
 if(item.kind==='matrix')initMatrix();
 if(item.kind==='circle')initCircle();
 if(item.kind==='power')initPower();
 drawSoon()
}
function toggleScene(){
 show=!show;
 if(q.kind==='source'){rev.textContent=show?'Hide measurements':'Show measurements';drawSoon()}
 if(custom(q.kind)){rev.textContent=show?'Hide features':'Show features';drawSoon()}
 for(const row of controls.querySelectorAll('[data-derived]'))row.hidden=!show;
 if(q.kind==='space'){rev.textContent=show?'Hide distances':'Show distances';drawSoon()}
 if(q.kind==='solid'){
  rev.textContent=show?'Hide measures':'Show measures';drawSoon()}
 if(q.kind==='matrix'){rev.textContent=show?'Hide working':'Show working';matrixStats()}
 if(q.kind==='power'){rev.textContent=show?'Hide lengths':'Show lengths';drawSoon()}
 if(q.kind==='circle'){rev.textContent=show?'Hide angles':'Show angles';if(api)circleStats()}
}
function drawScene(){
 if(!demo||lab.hidden||!api)return;
 clearInterval(watch);
 try{
  api.setRepaintingActive(false);const space=q.kind==='solid'||q.kind==='space';clearPlot(api,space?'T':'G');
  if(q.kind==='space')spacePlot();else if(q.kind==='solid'){
   api.setAxesVisible(3,false,false,false);api.setGridVisible(3,false);api.setVisible('xOyPlane',false);
   solidPlot()
  }else{
   let axes=q.axes===true||q.kind==='matrix'||q.type!=='bag'&&['study','histogram','wave','curve','axis','distribution','energy','impulse'].includes(q.kind);api.setAxesVisible(axes,axes);api.setGridVisible(axes);
   const stamp=++ticket;
   mediaReady=Promise.resolve();
   if(q.kind==='source'){
    const current=()=>stamp===ticket;
    mediaReady=trace(api,image,q.box,demo.mode,show,stats,colour,current).catch(e=>{
     if(current()){$('#connection').textContent='Could not load the question';console.error(e)}
    });
   }else if(custom(q.kind))drawConstruction();else if(axes)matrixPlot();else if(q.kind==='power')powerPlot();else circlePlot();
  }
  $('#connection').textContent='GeoGebra · '+(q.kind==='solid'?'3D':'Live');
  fit();gg.style.visibility='visible'
 }catch(e){console.error(e);$('#connection').textContent='Could not load this model';$('#fallback').textContent='Please reopen the model.'}
 finally{api.setRepaintingActive(true)}
}
function colour(n,c,width=5,opacity){
 api.setColor(n,...c.slice(1).match(/../g).map(h=>parseInt(h,16)));api.setLineThickness(n,width);
 if(opacity!=null)api.setFilling(n,opacity)
}
function obj(n,cmd,c=navy,width=5,opacity){
 if(!api.evalCommand(n+'='+cmd)||!api.exists(n))throw Error('GeoGebra rejected '+n+' = '+cmd);
 api.setLabelVisible(n,false);colour(n,c,width,opacity);return n
}
function pt(n,loc,c=navy,drag=false){
 obj(n,typeof loc==='string'?loc:'('+loc.join(',')+')',c);
 api.setPointSize(n,drag?8:4);api.setFixed(n,!drag,drag);api.setLabelVisible(n,true)
}
function initSolid(){
 const {dims:d,name}=demo;
 rev.textContent='Show measures';eq.textContent=demo.hideName?'Explore the solid':name;
 const isPrism=name.includes('prism'),isBall=['Sphere','Hemisphere','Inscribed sphere'].includes(name);
 const units=demo.u=d.find(v=>typeof v==='string')||'cm';
 demo.view=0;demo.scale=1;
 let noteText='Drag the solid to rotate it. Use the scroll wheel or pinch to zoom.';
 if(demo.printedSide)noteText='The worksheet rounds each sloping edge to 8.7 cm. Change the base or height to use the new calculated lengths.';
 if(demo.approx)noteText='The diagram is illustrative. Use the printed end area of 50 cm² for the calculation.';
 if(demo.unknown?.length)noteText='Use Show measures to see the missing dimensions. Reset restores the original solid.';
 if(demo.impossible)noteText='A slant length of 4.2 cm cannot give the printed curved area. This is a comparison cone with a fixed slant length.';
 note.textContent=noteText;
 switcher(['Perspective','End view','Side view'],0,i=>{demo.view=i;rotateView()});
 const unit=' ('+units+')';
 const bind=(label,i,m=1)=>{
  const orig=d[i]*m,inc=orig<.25?orig/20:orig<3?.05:orig<10?.1:.5;
  slider(label+unit,orig,inc,name==='Prism with a cube'?6:Math.ceil(orig*2.2/inc)*inc,inc,v=>{d[i]=v/m;drawSoon()});
  if(demo.unknown?.includes(i)){
   const row=controls.lastElementChild;
   row.dataset.derived='';row.hidden=true;
  }
 };
 if(demo.vary){
  const volume=demo.vary==='volume';
  eq.textContent=volume?'(x + 1)(3 − x)(2x + 5)':'(12 − 3x) × x × x';
  slider('x',1,.05,volume?2.95:3.95,.05,x=>{
   demo.dims=volume?[x+1,3-x,2*x+5]:[12-3*x,x,x];drawSoon();
  });
 }else if(name==='Tetrahedron'){
  bind('Base edge',0);
  if(demo.apex)slider('Apex angle (°)',d[1],10,110,1,v=>{d[1]=v;drawSoon()});
 }else if(demo.vectorsCase){
  bind('a',0);bind('b',1);bind('c',2);
  if(demo.vectorsCase===17)slider('Shear',1,-2,2,.1,v=>{demo.shear=v;drawSoon()});
  note.textContent='The vectors are symbolic. Vary the edge lengths to test the stated ratios.';
 }else if(demo.givenDiagonal){
  slider('AB',d[0],1,8,.1,v=>{d[0]=v;drawSoon()});
  slider('BC',d[1],1,4,.1,v=>{d[1]=v;drawSoon()});
  slider('AG',d[2],9,20,.1,v=>{d[2]=v;drawSoon()});
 }else if(name==='Cuboid'||name==='Pyramid'){
  bind(demo.square?'Side':'Width',0);if(!demo.square)bind('Depth',1);bind('Height',2);
 }else if(name==='Frustum'){
  bind('Base radius',0);bind('Full cone height',1);
  slider('Removed height ÷ full height',d[2],.01,.99,.01,v=>{d[2]=v;drawSoon()});
  if(demo.unknown?.includes(2)){controls.lastElementChild.dataset.derived='';controls.lastElementChild.hidden=true}
 }else if(name==='Hollow sphere'){bind('Inner radius',0);bind('Thickness',1)}
 else if(name==='Triangular prism'){bind('Base',0);bind('Perpendicular height',1);bind('Length',2)}
 else if(name==='Trapezoidal prism'){bind('Top',0);bind('Base',1);bind('Height',2);bind('Length',3)}
 else if(isPrism)bind('Length',name==='Pentagonal prism'?1:0);
 else if(name==='Joined cubes')slider('Number of cubes',d[0],1,7,1,v=>{d[0]=v;drawSoon()});
 else if(name==='Cube')bind('Edge',0);
 else if(name.endsWith('opening'))bind('Height',0);
 else if(name==='Two cuboids')bind('Tower height',0);
 else if(name==='Prism with a cube')bind('Cube edge',0);
 else if(demo.impossible)slider('Radius (cm)',d[0],.1,4.1,.1,v=>{d[0]=v;d[1]=Math.sqrt(4.2**2-v*v);drawSoon()});
 else{
  const diam=d.at(-1)===true;bind(diam?'Diameter':'Radius',0,diam?2:1);
  if(!isBall)bind('Vertical height',1)
 }
}
function rotateView(){
 if(!api||!demo)return;
 const dir=demo.view===0?'(-4,7,-3.6)':demo.view===1?(demo.name?.includes('prism')?'(0,1,0)':'(0,0,-1)'):'(1,0,0)';
 api.evalCommand('SetViewDirection(Vector('+dir+'),false)')
}
function solidPlot(){
 const {dims:d,name,u}=demo,[x,depth,third]=d,z=demo.givenDiagonal?Math.sqrt(third**2-x**2-depth**2):third,pi=Math.PI,y=demo.square?x:depth;
 const point=(x,y,z)=>'('+[x,y,z].map(round).join(',')+')';
 let size,V,S,extra=[],i=0;
 const paint=(cmd,col=sea,op=.42)=>{
  const before=new Set(api.getAllObjectNames());
  obj('solid'+(++i),cmd,col,5,op);
  for(const n of api.getAllObjectNames())if(!before.has(n)){
   api.setLabelVisible(n,false);
   const type=api.getObjectType(n).toLowerCase();
   if(type.includes('point'))api.setVisible(n,false);
   else colour(n,type.includes('segment')?navy:col,4,op)
  }
 };
 const prism=(pts,l,offset=0,col=sea)=>{
  const row=pts.map(([r,h])=>point(r,offset-l/2,h));
  paint('Prism(Polygon('+row.join(',')+'),'+point(pts[0][0],offset+l/2,pts[0][1])+')',col);
  if(show)paint('Polygon('+row.join(',')+')',gold,.72)
 };
 const block=(w,l,h,cx,cz,col)=>prism([[cx-w/2,cz-h/2],[cx+w/2,cz-h/2],[cx+w/2,cz+h/2],[cx-w/2,cz+h/2]],l,0,col);
 if(name==='Tetrahedron'){
  const edge=demo.apex?x/(2*Math.sin(depth*pi/360)):x,r=x/Math.sqrt(3),h=Math.sqrt(edge**2-r**2);
  const base=[0,1,2].map(i=>point(r*Math.cos(i*2*pi/3),r*Math.sin(i*2*pi/3),-h/2));
  const top=point(0,0,h/2);
  paint('Pyramid(Polygon('+base.join(',')+'),'+top+')');
  if(show)paint('Segment('+top+','+point(0,0,-h/2)+')',gold);
  size=2*Math.max(r,h);V=x*x*Math.sqrt(3)*h/12;S=x*x*Math.sqrt(3)/4+1.5*x*Math.hypot(h,r/2);
  extra.push(['Height',fmt(h,4)],['Sloping edge',fmt(edge,4)],['Edge to base',fmt(Math.atan2(h,r)*180/pi,3)+'°'],['Face to base',fmt(Math.atan2(h,r/2)*180/pi,3)+'°']);
 }else if(name==='Cuboid'){
  if(demo.givenDiagonal)extra.push(['Height',fmt(z,4)+' '+u]);
  if(demo.vectorsCase){
   const shear=demo.vectorsCase===17?(demo.shear??1):0;
   const at=(a,b,c)=>point((a-.5)*x+shear*(c-.5),(b-.5)*y,(c-.5)*z);
   const O=at(0,0,0),A=at(1,0,0),B=at(0,1,0),C=at(0,0,1),E=at(1,1,1);
   paint('Prism(Polygon('+[O,A,at(1,1,0),B].join(',')+'),'+C+')');
   paint('Segment('+O+','+E+')',berry);
   const other=demo.vectorsCase===15?[B,at(1,0,1)]:demo.vectorsCase===17?[A,at(0,1,1)]:[A,at(2/3,1,1)];
   paint('Segment('+other.join(',')+')',gold);
   if(show)pt('M',demo.vectorsCase===18?[x/4,y/4,z/4]:[0,0,0]);
  }else if(demo.mast){
   const a=point(-x/2,-y/2,-z/2),b=point(x/2,-y/2,-z/2),t=point(-x/2,-y/2,z/2);
   paint('Polygon('+[a,b,point(x/2,y/2,-z/2),point(-x/2,y/2,-z/2)].join(',')+')');
   paint('Segment('+a+','+t+')',navy);paint('Segment('+b+','+t+')',gold);
   extra.push(['Elevation from B',fmt(Math.atan2(z,x)*180/pi,3)+'°']);
  }else block(x,y,z,0,0,sea);
  size=Math.hypot(x,y,z);V=x*y*z;S=2*(x*y+x*z+y*z)
 }else if(name==='Pyramid'){
  const base=[[-x,-y],[x,-y],[x,y],[-x,y]].map(([a,b])=>point(a/2,b/2,-z/2));
  paint('Pyramid(Polygon('+base.join(',')+'),'+point(0,0,z/2)+')');
  size=Math.hypot(x,y,z);V=x*y*z/3;S=x*y+x*Math.hypot(y/2,z)+y*Math.hypot(x/2,z)
 }else if(name==='Half cylinder'){
  paint('Surface('+x+' cos(u),v,'+x+' sin(u),u,0,pi,v,'+(-y/2)+','+y/2+')');
  for(const a of [-y/2,y/2])paint('Surface(u cos(v),'+a+',u sin(v),u,0,'+x+',v,0,pi)',gold);
  paint('Polygon('+[[-x,-y],[x,-y],[x,y],[-x,y]].map(([a,b])=>point(a,b/2,0)).join(',')+')');
  size=Math.hypot(2*x,y);V=pi*x*x*y/2;S=pi*x*(x+y)+2*x*y;
 }else if(name==='Frustum'){
  const h=y*(1-z),r=x*z;
  paint('Surface(('+x+'-'+(x-r)+' v) cos(u),('+x+'-'+(x-r)+' v) sin(u),'+h+' (v-0.5),u,0,2pi,v,0,1)');
  for(const [a,b] of [[x,-h/2],[r,h/2]])paint('Surface(u cos(v),u sin(v),'+b+',u,0,'+a+',v,0,2pi)',gold);
  size=Math.hypot(2*x,h);V=pi*h*(x*x+r*x+r*r)/3;S=pi*(x*x+r*r+(x+r)*Math.hypot(x-r,h));
  extra.push(['Height',fmt(h,3)+' '+u],['Top radius',fmt(r,3)+' '+u])
 }else if(name==='Hollow sphere'){
  paint('Sphere((0,0,0),'+(x+y)+')',sea,.15);paint('Sphere((0,0,0),'+x+')',gold);
  size=2*(x+y);V=4*pi*((x+y)**3-x**3)/3;S=4*pi*((x+y)**2+x*x);
  extra.push(['Thickness',fmt(y*100,4)+' cm'])
 }else if(name==='Triangular prism'){
  const t=d[3]?-x/2:0;
  prism([[-x/2,-y/2],[x/2,-y/2],[t,y/2]],z);
  size=Math.hypot(x,y,z);V=x*y*z/2;S=x*y+z*(x+Math.hypot(t+x/2,y)+Math.hypot(x/2-t,y));
  if(demo.printedSide&&x===q.dims[0]&&y===q.dims[1]){
   S=x*y+z*(x+2*demo.printedSide);
   extra.push(['Printed sloping side',demo.printedSide+' '+u]);
  }
  extra.push(['End area',fmt(x*y/2,3)+' '+u+'²',gold]);
 }else if(name==='Trapezoidal prism'){
  const shift=demo.right?(x-y)/2:0;
  prism([[-y/2,-z/2],[y/2,-z/2],[x/2+shift,z/2],[-x/2+shift,z/2]],d[3]);
  size=Math.hypot(Math.max(x,y),z,d[3]);V=(x+y)*z*d[3]/2;
  const legs=demo.right?z+Math.hypot(z,y-x):2*Math.hypot(z,(y-x)/2);
  S=(x+y)*z+(x+y+legs)*d[3]
 }else if(name==='Pentagonal prism'){
  const r=x/(2*Math.sin(pi/5));prism(Array.from({length:5},(_,k)=>[r*Math.sin(2*pi*k/5),r*Math.cos(2*pi*k/5)]),y);size=Math.hypot(2*r,y);V=50*y;S=100+5*x*y
 }else if(['L-shaped prism','Compound prism'].includes(name)){
  const L=name==='L-shaped prism';prism(L?[[-4,-2.5],[4,-2.5],[4,-.5],[-1,-.5],[-1,2.5],[-4,2.5]]:[[-5,-3],[5,-3],[5,0],[1,0],[-3,3],[-3,0],[-5,0]],x);
  size=Math.hypot(11,x);V=(L?25:36)*x;S=L?50+26*x:72+30*x
 }else if(name==='Two cuboids'){
  block(6,8,3,0,-x/2,sea);block(3,2,x,0,1.5,gold);size=Math.hypot(10,x+3);V=144+6*x;S=180+10*x
 }else if(name==='Prism with a cube'){
  prism([[-9,-5],[9,-5],[3,3],[-3,3]],15);block(x,x,x,0,3+x/2,gold);size=24;V=1440+x**3;S=852+4*x*x
 }else if(name.endsWith('opening')){
  const tri=name==='Triangular opening',w=tri?11:9,l=tri?11:5;
  const outer=[[-w/2,-l/2],[w/2,-l/2],[w/2,l/2],[-w/2,l/2]];
  const inner=tri?[[-2.5,-1.5],[2.5,-1.5],[0,2.5*Math.sqrt(3)-1.5]]:[[-1,-1.5],[1,-1.5],[1,1.5],[-1,1.5]];
  const face=(list,col)=>paint('Polygon('+list.map(([u,v,z])=>point(u,v,z)).join(',')+')',col);
  for(const ring of [outer,inner])ring.forEach((a,j)=>{
   const b=ring[(j+1)%ring.length];face([[...a,-x/2],[...b,-x/2],[...b,x/2],[...a,x/2]],ring===outer?sea:gold)
  });
  for(const h of [-x/2,x/2])for(let j=0;j<4;j++){
   const patch=[outer[j],outer[(j+1)%4]];
   if(!tri||j!==2)patch.push(inner[j===3?0:j+1]);
   patch.push(inner[Math.min(j,inner.length-1)]);
   face(patch.map(pt=>[...pt,h]),sea)
  }
  const area=w*l-(tri?25*Math.sqrt(3)/4:6);size=Math.hypot(w,l,x);V=area*x;S=2*area+(2*(w+l)+(tri?15:10))*x
 }else if(name==='Joined cubes'||name==='Cube'){
  const n=name==='Cube'?1:x,l=name==='Cube'?x:1;
  for(let j=0;j<n;j++)block(l,l,l,l*(j-(n-1)/2),0,j%2?gold:sea);
  size=Math.hypot(n*l,l,l);V=n*l**3;S=(4*n+2)*l*l
 }else if(['Sphere','Inscribed sphere','Hemisphere'].includes(name)){
  size=2*x;V=4*pi*x**3/3;S=4*pi*x*x;
  if(name==='Hemisphere'){
   paint('Surface('+x+' cos(u) cos(v),'+x+' sin(u) cos(v),'+x+' sin(v),u,0,2pi,v,0,pi/2)');
   paint('Surface(u cos(v),u sin(v),0,u,0,'+x+',v,0,2pi)',gold);V/=2;S*=.75;
  }else paint('Sphere((0,0,0),'+x+')');
  if(name==='Inscribed sphere'){paint('Cylinder((0,0,'+(-x)+'),(0,0,'+x+'),'+x+')',navy,.1);extra=[['Cylinder volume',fmt(2*pi*x**3,2)+' cm³']]}
  if(show)paint('Segment((0,0,0),('+x+',0,0))',gold)
 }else{
  const a=point(0,0,-y/2),b=point(0,0,y/2),r=point(x,0,-y/2),cone=name.includes('Cone');
  size=Math.hypot(2*x,y);
  if(name==='Cone inside a cylinder'){paint('Cylinder('+a+','+b+','+x+')',navy,.12);extra=[['Cylinder volume',fmt(pi*x*x*y,2)+' '+u+'³']]}
  paint((cone?'Cone':'Cylinder')+'('+a+','+b+','+x+')');
  V=pi*x*x*y/(cone?3:1);const slant=Math.hypot(x,y),curved=pi*x*(cone?slant:2*y);S=curved+pi*x*x*(cone?1:2);
  if(name==='Cylinder with a hemisphere'){
   paint('Surface('+x+' cos(u) cos(v),'+x+' sin(u) cos(v),'+(y/2)+'+'+x+' sin(v),u,0,2pi,v,0,pi/2)',gold);V+=2*pi*x**3/3;S+=pi*x*x;size+=x*2
  }else{
   if(cone)extra.push(['Slant height',fmt(slant,3)+' '+u]);
   extra.push(['Curved area',fmt(curved,3)+' '+u+'²']);
  }
  if(show){paint('Segment('+a+','+r+')',gold);paint('Segment('+a+','+b+')',navy);if(cone)paint('Segment('+r+','+b+')',berry)}
 }
 if(demo.diagonal){
  const pyramid=name==='Pyramid',run=Math.hypot(x,y)/(pyramid?2:1);
  const a=point(x/2,y/2,-z/2),b=point(pyramid?0:-x/2,pyramid?0:-y/2,-z/2),c=point(pyramid?0:-x/2,pyramid?0:-y/2,z/2);
  paint('Segment('+a+','+c+')',berry);
  if(show)paint('Polygon('+[a,b,c].join(',')+')',gold,.48);
  extra.push(['Horizontal run',fmt(run,4)+' '+u],['Sloping length',fmt(Math.hypot(run,z),4)+' '+u],['Elevation',fmt(Math.atan2(z,run)*180/pi,3)+'°']);
 }
 const t=size*(name.includes('prism')?.416:.47);
 api.evalCommand('ZoomIn('+[-t,-t,-t,t,t,t].join(',')+')');rotateView();
 stats(demo.vectorsCase?[]:show&&demo.diagonal?extra:show?[...extra,['Volume',fmt(V,3)+' '+u+'³',sea],['Surface area',fmt(S,3)+' '+u+'²']]:[])
}
function initCircle(){
 const type=q.type;
 eq.textContent=({diameter:'Angle in a semicircle',centre:'Angle at the centre',same:'Angles in the same segment',cyclic:'Opposite angles',tangent:'Alternate segment'})[type];
 note.textContent=type==='diameter'?'Drag P along the semicircle. Which of the three angles never changes?':type==='cyclic'?'Drag P or Q. What happens when you add the two opposite angles?':type==='same'?'Drag P and Q along the same arc. What do you notice about the two angles?':type==='tangent'?'Drag P on the far arc. Compare the angle at P with the angle between the tangent and chord AB.':'Drag P along the arc. How does the angle at P compare with the angle at O?';
 rev.textContent='Show angles';
 if(type!=='diameter')slider('Arc AB (degrees)',q.value*(type==='centre'?1:2),20,type==='tangent'?176:320,1,v=>{demo.value=v/(type==='centre'?1:2);drawSoon()});
 if(demo.derived&&type!=='diameter'){
  const row=controls.lastElementChild;row.dataset.derived='';row.hidden=true;
 }
 if(q.route==='Teaching example')note.textContent='Theorem illustration. '+note.textContent;
 const cap=document.createElement('div');cap.className='keys';cap.innerHTML='<span style="color:'+sea+'">Drag the teal point'+(['cyclic','same'].includes(type)?'s':'')+'</span>';controls.append(cap)
}
function circlePlot(){
 const {type,value}=demo;
 api.setCoordSystem(-7.8,7.8,-5.2,5.2);
 const pos=t=>[+((4*Math.cos(t*Math.PI/180)).toFixed(9)),+((4*Math.sin(t*Math.PI/180)).toFixed(9))];
 const arc=type==='diameter'?180:type==='centre'?value:2*value;
 const a=type==='tangent'?270:270-arc/2,b=a+arc;
 pt('O',[0,0]);pt('A',pos(a));pt('B',pos(b));obj('rim','Circle(O,4)',navy,4);
 api.setLabelVisible('O',type==='centre'||type==='diameter');
 api.setVisible('O',type==='centre'||type==='diameter');
 function movable(n,from,to,start){
  obj('arc'+n,'CircularArc(O,'+from+','+to+')');
  api.setVisible('arc'+n,false);
  pt(n,'Point(arc'+n+')',sea,true);api.setCoords(n,...pos(from==='B'?b+start*(360-arc):a+start*arc))
 }
 const seg=(u,v,c)=>obj('seg'+u+v,'Segment('+u+','+v+')',c,5);
 movable('P','B','A',type==='diameter'?value/90:type==='same'?.72:type==='tangent'?.39:.49);
 seg('A','P',sea);seg('P','B',sea);
 const angle=(n,abc,c)=>{obj(n,'Angle('+abc+')',c,5,.32);api.setLabelVisible(n,false)};
 angle('firstAngle','A,P,B',sea);
 if(q.desc==='Radius, chord and tangent'){api.setVisible('O',true);api.setLabelVisible('O',true);seg('O','A',navy)}
 if(type==='diameter'){
  seg('A','B',navy);angle('otherAngle','B,A,P',gold);angle('thirdAngle','P,B,A',berry)
 }else if(type==='centre'){
  seg('O','A',gold);seg('O','B',gold);angle('otherAngle','A,O,B',gold)
 }else if(type==='tangent'){
  pt('T',[4.4,-4],gold);obj('tangentLine','Line(A,T)',gold,4);seg('A','B',navy);angle('otherAngle','T,A,B',gold)
 }else{
  if(type==='cyclic')movable('Q','A','B',.51);else movable('Q','B','A',.28);
  seg('A','Q',gold);seg('Q','B',gold);angle('otherAngle',type==='cyclic'?'B,Q,A':'A,Q,B',gold)
 }
 circleStats();watch=setInterval(circleStats,100)
}
function circleStats(){
 if(!demo||demo.kind!=='circle'||!api)return;
 const type=q.type,get=n=>api.getValue(n)*180/Math.PI;
 const a=get('firstAngle'),b=get('otherAngle'),degree=n=>Number.isFinite(n)?fmt(n,1)+'°':'—';
 const newKey=[show,degree(a),degree(b)].join();
 if(newKey===demo.last)return;demo.last=newKey;
 const rows=[['∠APB',degree(a),sea],[({centre:'∠AOB',diameter:'∠BAP',cyclic:'∠BQA',same:'∠AQB',tangent:'∠TAB'})[type],degree(b),gold]];
 if(type==='diameter')rows.push(['∠PBA',degree(get('thirdAngle')),berry]);
 if(type==='cyclic')rows.push(['Opposite angles',degree(a+b)]);
 if(type==='centre')rows.push(['Twice ∠APB',degree(2*a)]);
 stats(show?rows:[])
}
const times=(m,[x,y])=>[round(m[0]*x+m[1]*y),round(m[2]*x+m[3]*y)];
function product(a,b){
 const [e,g]=times(a,[b[0],b[2]]),[f,h]=times(a,[b[1],b[3]]);return [e,f,g,h]
}
function matrixValue(){if(demo.power){let r=[1,0,0,1];for(let i=0;i<demo.power;i++)r=product(demo.m,r);return r}return demo.n?(demo.stage===1?demo.n:product(demo.m,demo.n)):demo.m}
const mstr=m=>'['+fmt(m[0],3)+'   '+fmt(m[1],3)+' ]  [ '+fmt(m[2],3)+'   '+fmt(m[3],3)+']';
function initMatrix(){
 const {m,n}=demo;
 demo.stage=n?2:1;
 eq.textContent=q.desc;rev.textContent='Show working';
 const field=(a,title)=>{
  const name=document.createElement('div');name.textContent=title;controls.append(name);
  const box=document.createElement('div');box.className='matrix';
  a.forEach((v,i)=>{
   if(demo.rowOnly&&i>=2)return;
   const f=document.createElement('input');f.type='number';f.min=-30;f.max=30;f.step='any';f.value=v;
   f.setAttribute('aria-label',title+', row '+(1+(i>>1))+', column '+(1+(i%2)));
   f.oninput=()=>{if(f.value!==''&&f.validity.valid){a[i]=+f.value;drawSoon()}};
   f.onchange=()=>f.value=a[i];box.append(f)
  });controls.append(box);
  if(demo.derived)for(const el of [name,box]){el.dataset.derived='';el.hidden=true}
 };
 if(n){switcher(['First step','Both steps'],1,i=>{demo.stage=i+1;drawSoon()});field(n,'First matrix')}
 field(m,n?'Second matrix':demo.rowOnly?'Price row':demo.power?'Matrix M':'Transformation matrix');
 const cap=document.createElement('div');cap.className='keys';cap.innerHTML='<span style="color:'+navy+'">Original</span><span style="color:'+sea+'">Image</span>';controls.append(cap);
 note.textContent=demo.derived?'Predict the matrix from the images of the two unit vectors. Show working to check and edit its entries.':demo.rowOnly?'The horizontal coordinate of the teal point is the row multiplied by the column.':demo.power?'Track the unit square as you apply M repeatedly.':n?'Apply the right-hand matrix first. Switch between the first step and both steps to see the effect of the order.':q.shape.length===1?'Change an entry and compare the two coordinates.':'Change an entry in the matrix. Which images preserve the area?';
}
function matrixStats(){
 const m=matrixValue(),points=demo.shape.map(p=>times(m,p));
 const det=m[0]*m[3]-m[1]*m[2],xy=p=>'('+p.map(n=>fmt(n,3)).join(', ')+')';
 const rows=points.map((p,i)=>[q.labels[i]+' '+xy(q.shape[i]),q.labels[i]+'′ '+xy(p),sea]);
 if(demo.n&&demo.stage===2||demo.power)rows.unshift(['Product',mstr(m),navy]);
 if(demo.rowOnly)rows.splice(0,1,['Total',fmt(points[0][0]),sea]);
 if(points.length>1)rows.push(['Area scale factor',fmt(Math.abs(det),3)]);
 stats(show?rows:[]);
 if(show&&rows[0]?.[0]==='Product'){
  const box=ans.querySelector('strong');box.replaceChildren();box.className='product';
  for(const x of m){const cell=document.createElement('span');cell.textContent=fmt(x,3);box.append(cell)}
 }
}
function matrixPlot(){
 const {shape,labels}=demo;
 const m=matrixValue(),images=shape.map(p=>times(m,p)),all=[[0,0],...shape,...images];
 const bounds=i=>[Math.min(...all.map(p=>p[i])),Math.max(...all.map(p=>p[i]))];
 const [l,r]=bounds(0),[b,t]=bounds(1),cx=(l+r)/2,cy=(b+t)/2,half=Math.max(1.5,(r-l)/3,(t-b)/2)*1.35;
 api.setCoordSystem(cx-half*1.5,cx+half*1.5,cy-half,cy+half);
 function polygon(arr,c,suffix){
  const names=arr.map((p,i)=>{
   const name=labels[i]+suffix;
   pt(name,p,c);
   if(!p[0]&&!p[1])api.setLabelVisible(name,false);
   return name
  });
  if(arr.length===1)obj(suffix?'imageVector':'originalVector','Vector((0,0),'+names[0]+')',c,6);
  else{
   const before=api.getAllObjectNames();
   obj(suffix?'imageShape':'originalShape','Polygon('+names.join(',')+')',c,5,.2);
   for(const n of api.getAllObjectNames())if(!before.includes(n)){colour(n,c,5,.23);api.setLabelVisible(n,false)}
  }
 }
 polygon(shape,navy,'');polygon(images,sea,"'");
 for(let i=0;i<shape.length;i++)if(images.some(p=>p[0]===shape[i][0]&&p[1]===shape[i][1]))api.setLabelVisible(labels[i],false);
 matrixStats()
}
function initPower(){
 eq.textContent=q.desc==='Explore'?q.label:q.desc;
 rev.textContent='Show lengths';
 const [a,b,c,d,inside]=demo.data;
 if(typeof a==='number'){
  const k=a*b;
  demo.dist=inside?Math.max(Math.abs(a-b),Math.abs(c-d))/2+1:Math.max(a+b,c+d)/2+1;
  demo.radius=Math.sqrt(demo.dist**2+(inside?1:-1)*k);
  const angle=Math.acos(Math.min(1,(d+(inside?-c:c))/(2*demo.dist)))*180/Math.PI;
  demo.angle=angle;
  slider('Rotate the second line (°)',angle,0,inside?90:Math.asin(demo.radius/demo.dist)*180/Math.PI,'any',v=>{demo.angle=v;drawSoon()});
  note.textContent='Move the second line. Compare the two products as its lengths change.'
 }else{
  slider(a==='line'?'Distance from the centre':'OP',c,a==='line'?0:b+.1,a==='line'?b+1:b*3,.1,v=>{demo.data[2]=v;drawSoon()});
  note.textContent=a==='line'?'How many intersections can you see?':'Compare the lengths of the two tangents.'
 }
}
function powerPlot(){
 const [a,b,c,d,inside]=demo.data,dist=demo.dist||c,r=demo.radius||b;
 const left=-r,right=a==='line'?r:Math.max(r,dist),cx=(left+right)/2,h=Math.max(r*1.34,(right-left)*.42);
 api.setCoordSystem(cx-1.5*h,cx+1.5*h,-h,h);
 pt('O',[0,0]);obj('rim','Circle(O,'+r+')',navy,4);
 let rows=[];
 const seg=(u,v,col)=>obj('seg'+u+v,'Segment('+u+','+v+')',col,5);
 if(a==='line'){
  obj('straight','Line((0,'+c+'),(1,'+c+'))',sea,5);
  rows=[['Intersections',c>b?'0':c===b?'1':'2']];
  if(c<=b)rows.push(['Half chord',fmt(Math.sqrt(b*b-c*c),2)])
 }else{
  pt('P',[dist,0]);
  if(a==='tangents'){
   const x=r*r/dist,y=Math.sqrt(r*r-x*x);
   pt('S',[x,y]);pt('T',[x,-y]);seg('S','P',sea);seg('T','P',gold);seg('O','S',navy);seg('O','T',navy);
   rows=[['PS',fmt(Math.hypot(dist-x,y),3),sea],['PT',fmt(Math.hypot(dist-x,y),3),gold]]
  }else{
   api.setLabelVisible('O',false);
   const draw=(k,v,u,w,col)=>{
    const cosine=Math.cos(k),sine=Math.sin(k),offset=dist*cosine,half=Math.sqrt(Math.max(0,r*r-dist*dist*sine*sine));
    const near=offset-half,far=offset+half;
    pt(u,[dist-near*cosine,near*v*sine],col);pt(w,[dist-far*cosine,far*v*sine],col);
    if(inside)seg(u,w,col);else seg('P',w,col);
    rows.push(['P'+u+' × P'+w,fmt(Math.abs(near),2)+' × '+fmt(far,2),col])
   };
   draw(Math.acos((b+(inside?-a:a))/(2*dist)),1,'A','B',sea);
   draw(demo.angle*Math.PI/180,-1,'C','D',gold);
   rows.push(['Common product',fmt(a*b,3)])
  }
 }
 stats(show?rows:[])
}

function initConstruction(){
 rev.textContent='Show features';
 const control=(label,v,lo,hi,step,apply)=>slider(label,v,lo,hi,step,x=>{apply(x);drawSoon()});
 if(q.kind==='progression'){
  note.textContent='Each dot is one term. Show features to compare the terms with their running totals.';
  eq.textContent=q.desc;
  return setup({...demo,params:demo.params.filter(p=>p[2]!==p[3])},control);
 }
 if(q.kind==='construction'){
  note.textContent=q.note||'';eq.textContent=q.desc;
  return setup(demo,control);
 }
 if(q.kind==='study'){
  note.textContent=q.note;eq.textContent=q.desc;return initStudy(demo,control,controls);
 }
 if(['energy','impulse','distribution'].includes(q.kind))return initApplied(control);
 if(q.kind==='axis'){
  control('Position',Number(demo.value),-15,15,.5,x=>demo.value=x);
  if(demo.concealed){controls.lastElementChild.dataset.derived='';controls.lastElementChild.hidden=true}
  note.textContent='Which coordinate stays fixed along this line?';
 }else if(q.kind==='curve'){
  demo.trace=1;demo.extent=6;
  control(q.time?'Time (s)':'Input x',1,q.time?0:-12,12,.05,x=>demo.trace=x);
  control('Window',6,2,24,1,x=>demo.extent=x);
  note.textContent=q.time?'Move the point along the displacement–time graph. When is its tangent horizontal?':'Move the point along the curve. Predict its height before showing the coordinates.';
 }else if(q.kind==='wave'){
  demo.angle=q.angle??30;
  switcher(['Degrees','Radians'],demo.degrees?0:1,i=>{demo.degrees=!i;drawSoon()});
  control('Angle (°)',demo.angle,Math.min(-360,demo.angle-90),Math.max(720,demo.angle+90),1,x=>demo.angle=x);
  note.textContent='Move the point along the curve. How far apart are matching points?';
 }else if(q.kind==='triangle'){
  if(q.angleUnknown){
   const [b,c,a]=demo.sides;
   control('Side BC',a,Math.abs(b-c)+.01,b+c-.01,.1,x=>demo.sides[2]=x);
   note.textContent='Keep AB and AC fixed. How does the angle at A change when BC gets longer?';return;
  }
  demo.sides.forEach((v,i)=>control(['Side AB','Side AC','Angle BAC (°)'][i],v,i===2?1:0.1,i===2?179:Math.max(v*2,10),i===2?1:.1,x=>demo.sides[i]=x));
  if(q.missing){
   const input=controls.children[1];input.dataset.derived='';input.hidden=true;
   note.textContent='Use the hypotenuse and the known side to predict the other length.';return;
  }
  note.textContent='Keep the two sides fixed. How does the third side change as the angle increases?';
 }else{
  demo.bins.forEach(([a,b,n],i)=>{
   control(demo.party?a+' ≤ age < '+b:a+' to '+b,n,0,Math.max(20,n*2),1,x=>demo.bins[i][2]=x);
   if(demo.party)controls.lastElementChild.style.borderLeft='5px solid '+(i?'#b57619':'#137c79');
  });
  note.textContent='Each slider sets a frequency. How does class width affect the height of a bar?';
 }
}
function drawConstruction(){
 ans.replaceChildren();
 if(q.kind==='progression')return plotProgression(demo,{api,obj,pt,stats,show,fmt,sea,gold,berry});
 if(q.kind==='construction')return construct(demo,{api,colour,show,stats,fmt,sea,navy,berry,gold});
 if(demo.type==='geometric')eq.textContent=demo.values[1]===1?'Geometric distribution':'Negative binomial distribution';
 if(q.kind==='study')return plotStudy(demo,{api,obj,pt,stats,fmt,sea,berry,navy,gold,show});
 if(['energy','impulse','distribution'].includes(q.kind))return drawApplied();
 if(q.kind==='axis'){
  const w=Math.max(10,Math.abs(demo.value)+2);
  api.setCoordSystem(-w,w,-w,w);
  const v=Number(demo.value);
  obj('axisline',demo.dir==='x'?'Line(('+v+',0),('+v+',1))':'Line((0,'+v+'),(1,'+v+'))',sea);
  eq.textContent=show?demo.dir+' = '+demo.value:'Parallel to an axis';
 }else if(q.kind==='curve'){
  const f=curve(q.source),x=demo.trace,y=f.at(x),w=Math.max(demo.extent,Math.abs(x)*1.15);
  const h=Math.max(w,Number.isFinite(y)?Math.min(1e5,Math.abs(y)*1.15):0);
  api.setCoordSystem(-w,w,-h,h);
  obj('f',q.time?'If(x>=0,'+f.cmd+')':f.cmd,sea);
  if(Number.isFinite(y)&&Math.abs(y)<=h)pt('P',[x,y],berry);
  eq.textContent=q.desc;
  if(show)stats([[q.time?'Time (s)':'x',fmt(x)],[q.time?'Displacement (m)':'y',Number.isFinite(y)?fmt(y):'Undefined']]);
 }else if(q.kind==='wave'){
  const period=demo.degrees?360:2*Math.PI,x=demo.angle/360*period;
  api.setCoordSystem(Math.min(-period*1.05,x-period/4),Math.max(period*2.05,x+period/4),-3.2,3.2);
  obj('f',demo.wave+'(x'+(demo.degrees?'*pi/180':'')+')',sea);
  const y=Math[demo.wave](demo.angle*Math.PI/180),pole=demo.wave==='tan'&&Math.abs(demo.angle%180)===90;
  if(!pole)pt('P',[x,y],berry);
  eq.textContent='y = '+demo.wave+' x';
  if(show)stats([['x',fmt(x)+(demo.degrees?'°':' rad')],['y',pole?'Undefined':fmt(y)],['Period',fmt(period/(demo.wave==='tan'?2:1))+(demo.degrees?'°':' rad')]]);
 }else if(q.kind==='triangle'){
  const [b,c,value]=demo.sides;
  const a=q.angleUnknown?Math.acos((b*b+c*c-value*value)/(2*b*c)):value*Math.PI/180,X=c*Math.cos(a),Y=c*Math.sin(a);
  const l=Math.min(0,X),r=Math.max(b,X),m=Math.max(r-l,Y)*.16;
  const half=Math.max(r-l+2*m,1.5*(Y+2*m))/2;
  api.setCoordSystem((l+r)/2-half,(l+r)/2+half,Y/2-half/1.5,Y/2+half/1.5);
  pt('A',[0,0]);pt('B',[b,0]);pt('C',[X,Y]);
  obj('p','Polygon(A,B,C)',sea,4,.17);obj('angleA','Angle(B,A,C)',gold);
  if(q.angleUnknown){
   eq.textContent='AB = '+fmt(b)+'   AC = '+fmt(c)+'   BC = '+fmt(value);
   if(show)stats([['∠BAC',fmt(a*180/Math.PI,3)+'°']]);
   return;
  }
  eq.textContent='AB = '+fmt(b,3)+'   '+(q.missing&&!show?'BC = '+fmt(Math.hypot(X-b,Y),3):'AC = '+fmt(c,3))+'   ∠BAC = '+value+'°';
  if(show)stats([['BC',fmt(Math.hypot(X-b,Y))]]);
 }else{
  const bins=demo.bins,hi=Math.max(1,...bins.map(([a,b,n])=>n/(b-a))),w=bins.at(-1)[1]-bins[0][0];
  api.setCoordSystem(bins[0][0]-.08*w,bins.at(-1)[1]+.05*w,-.1*hi,1.18*hi);
  bins.forEach(([a,b,n],i)=>{const h=n/(b-a);if(n)obj('bar'+i,'Polygon(('+a+',0),('+b+',0),('+b+','+h+'),('+a+','+h+'))',demo.party&&i?gold:sea,3,.35)});
  eq.textContent='Frequency density';
  if(show)stats(bins.map(([a,b,n])=>[a+' to '+b,fmt(n/(b-a))]));
 }
}
function initApplied(control){
 if(q.kind==='distribution'){
  const [a,b]=demo.params;
  if(q.type==='N'){
   control('Mean',a,a-3*b,a+3*b,b/10,x=>demo.params[0]=x);
   control('Standard deviation',b,b/10,3*b,b/10,x=>demo.params[1]=x);
   note.textContent='Change the standard deviation. Which part of the curve stays in the same place?';
  }else if(q.type==='B'){
   control('Trials',a,1,250,1,x=>demo.params[0]=x);
   control('Probability',b,0,1,.001,x=>demo.params[1]=x);
   note.textContent='How does the distribution change as the probability of success increases?';
  }else{
   control('Mean',a,.1,30,.1,x=>demo.params[0]=x);
   note.textContent='Compare the centre and spread as you increase the mean.';
  }
 }else if(q.kind==='impulse'){
  control('Force (N)',demo.force,0,demo.force*2,.1,x=>demo.force=x);
  control('Time (s)',demo.duration,0,demo.duration*2,.01,x=>demo.duration=x);
  note.textContent='What does the area under a force–time graph measure?';
 }else{
  control('Mass (kg)',demo.mass,0,demo.mass*2,.01,x=>demo.mass=x);
  control('Speed (m/s)',demo.speed,0,demo.speed*2,.01,x=>demo.speed=x);
  note.textContent='Use the given mass and speed to explore kinetic energy. What happens if the speed doubles?';
 }
}
function drawApplied(){
 if(q.kind==='energy'){
  const {mass:m,speed:v}=demo,e=m*v*v/2;
  api.setCoordSystem(-q.speed*.2,q.speed*2.2,-.2*q.mass*q.speed**2,4.4*q.mass*q.speed**2);
  obj('f','Function('+m+'*x^2/2,0,'+q.speed*2+')',sea);
  pt('P',[v,e],berry);eq.textContent='Speed (m/s) and kinetic energy (J)';
  if(show)stats([['½mv²',fmt(e)+' J']]);
 }else if(q.kind==='impulse'){
  const {duration:t,force:f}=demo;
  api.setCoordSystem(-q.duration*.2,q.duration*2.2,-q.force*.2,q.force*2.2);
  if(t*f)obj('region','Polygon((0,0),('+t+',0),('+t+','+f+'),(0,'+f+'))',sea,4,.3);
  eq.textContent='Time (s) and force (N)';
  if(show)stats([['Impulse',fmt(t*f)+' N s']]);
 }else{
  const [a,b]=demo.params;
  if(q.type==='N'){
   api.setCoordSystem(a-4*b,a+4*b,-.03/b,.5/b);
   obj('f','exp(-((x-('+a+'))/'+b+')^2/2)/('+b+'*sqrt(2*pi))',sea);
   eq.textContent='Normal density';
   if(show)stats([['Mean',fmt(a)],['Variance',fmt(b*b)]]);
   return;
  }
  const bin=q.type==='B',mean=bin?a*b:a,variance=bin?mean*(1-b):a;
  const lo=Math.max(0,Math.floor(mean-4*Math.sqrt(variance))-1);
  const hi=Math.min(bin?a:Infinity,Math.ceil(mean+4*Math.sqrt(variance))+1);
  let value=bin?(1-b)**a:Math.exp(-a);
  const values=[];
  // Compute binomial weights in log space to avoid underflow in the tails.
  for(let k=0;k<=hi;k++){
   if(bin){
    let log=0;
    for(let j=1;j<=k;j++)log+=Math.log((a-j+1)/j);
    value=b===1?Number(k===a):b===0?Number(k===0):Math.exp(log+k*Math.log(b)+(a-k)*Math.log1p(-b));
   }else if(k)value*=a/k;
   if(k>=lo)values.push(value);
  }
  const top=Math.max(...values);api.setCoordSystem(lo-1,hi+1,-.12*top,1.2*top);
  values.forEach((p,j)=>{const x=lo+j;if(p>1e-8)obj('bar'+j,'Segment(('+x+',0),('+x+','+p.toFixed(9)+'))',sea,7)});
  eq.textContent=bin?'Binomial probabilities':'Poisson probabilities';
  if(show)stats([['Mean',fmt(mean)],['Variance',fmt(variance)]]);
 }
}

function spacePlot(){
 const {values:v,labels,connect}=demo;
 api.setAxesVisible(3,true,true,true);api.setGridVisible(3,false);api.setVisible('xOyPlane',false);
 const rows=[];
 for(let i=0;i<labels.length;i++){
  const name=labels[i],xyz=v.slice(i*3,i*3+3);
  pt(name,xyz);
  if(!i)continue;
  if(connect)obj('seg'+i,(demo.vectors?'Vector(':'Segment(')+labels[0]+','+name+')',sea);
  rows.push([labels[0]+name,fmt(Math.hypot(...xyz.map((x,j)=>x-v[j])),4)]);
 }
 const t=1.3*Math.max(2,...v.map(Math.abs));
 api.evalCommand('ZoomIn('+[-t,-t,-t,t,t,t].join(',')+')');rotateView();
 stats(show?rows:[]);
}
