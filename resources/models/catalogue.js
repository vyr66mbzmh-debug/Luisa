import {resolve} from './source.js';
import {inputs,indices} from './inputs.js';
import {chapter,example,supplied} from './topics.js';
import {study} from './studies.js';
import {revisionSolids} from './revision-solids.js';
import {curve} from './functions.js';
import {analyse,clean,polynomial,expression} from './parser.js';
// Models use the viewer's live page, band and target IDs rather than a viewport-specific slide number.
function scenes({code,s,targets}){
 const out=[],p=s.page;
 if(location.search.includes('practice='))return out;
 function add(label,kind,desc,data={},idx){out.push({label,kind,desc,...data,idx})}
 const duo=['I do','We do'];
 if(code==='10-14'){
  const prism=(b,h,l,right=false,unit='cm')=>['Triangular prism',b,h,l,right,unit];
  const cyl=(r,h,u='cm',diam=false)=>['Cylinder',r,h,u,diam];
  const cone=(r,h,u='cm',diam=false)=>['Cone',r,h,u,diam];
  const ball=(r,u='cm',diam=false)=>['Sphere',r,u,diam];
  const sets={
   2:[prism(10,12,30),prism(8,6,12,true),prism(7,8,20),['Pentagonal prism',6,15],['Trapezoidal prism',10,20,12,30,'mm'],prism(12,9,8,true),prism(8.5,8.5,10,true)],
   3:[cyl(4,15),cyl(8,6),cyl(1.1,3.8,'m',true),cyl(7,25,'cm',true),cyl(4.5,12.5),cyl(13,70,'mm',true),cyl(6,2036/(36*Math.PI)),cyl(10,2670/(100*Math.PI),'mm'),cyl(Math.sqrt(763/(12*Math.PI)),12),cyl(2.5,38/(5*Math.PI),'m',true),cyl(452/(32*Math.PI),16)],
   6:[cone(6,8),cone(3.5,8.5),cone(.5,1.2,'m',true),cone(7,24,'mm'),cone(12,16),cone(5,10,'cm',true),cone(9,1103/(27*Math.PI)),cone(2,Math.sqrt(4.2**2-4)),cone(10,24),cone(8.5,3*1059/(Math.PI*8.5**2))],
   7:[ball(9),ball(24,'mm'),ball(2.4,'m',true),ball(12.5,'cm',true),['Hemisphere',7,'cm'],['Hemisphere',21,'mm',true],ball(9),ball(Math.sqrt(4072/(4*Math.PI))),['Hemisphere',Math.cbrt(1725/Math.PI),'cm'],['Cylinder with a hemisphere',26,230000/(676*Math.PI)-52/3]],
   10:[['L-shaped prism',4],['Compound prism',7],['Two cuboids',7],['Prism with a cube',4],['Rectangular opening',6],['Triangular opening',11]]
  };
  function solid(label,row,t,unknown=[]){
   if(!row)return;
   const [name,...dims]=row;
   // Dimensions calculated from a supplied area or volume belong to the reveal.
   if(t)unknown=({
    2:{5:[1],6:[0,1]},3:{6:[1],7:[1],8:[0],9:[1],10:[0]},
    6:{6:[1],8:[0,1],9:[1]},7:{6:[0],7:[0],8:[0],9:[1]},10:{3:[0]}
   })[p]?.[t.idx]||[];
   add(label,'solid',name,{name,dims,unknown,printedSide:p===2&&t?.idx===2?8.7:undefined,impossible:p===6&&t?.idx===7,approx:p===2&&t?.idx===3,band:t?.colour},t?.idx)
  }
  if(s.original)for(const t of targets)solid(tag(t),sets[p]?.[t.idx],t);
  else if(s.d){
   const examples={'Stack identical slices':prism(4,3,4),'Prisms and cylinders':prism(6,4,10),'Filling a cylinder':['Cone inside a cylinder',3,6],'A sphere inside a cylinder':['Inscribed sphere',5],'Tiny pyramids on a ball':ball(3),'Cones and spheres':['Cone inside a cylinder',3,6],'Which faces disappear?':['Joined cubes',3],'Unroll a tin':cyl(3,5),'Open a cone along its side':cone(3,Math.sqrt(27)),'Adding exposed faces':['Joined cubes',2]};
   solid(s.d.title,examples[s.d.title]);
  }else if(s.ids){
   const qs={1:prism(4,3,7,true),2:cone(4,Math.sqrt(65)),4:['Cube',Math.sqrt(40/6),'ft'],5:ball(Math.sqrt(10/Math.PI),'ft')};
   for(const k of s.ids){let n=parseInt(s.p.qs[k][0]);solid('Question '+n,qs[n],null,({2:[1],4:[0],5:[0]})[n])}
  }else ({1:[prism(6,3,10),cyl(.9,3,'m',true)],5:[ball(8),ball(8)],9:[cyl(5,12,'cm',true),cone(5,12)]}[p]||[]).forEach((r,i)=>solid(duo[i],r,null,p===9&&i===1?[1]:[]))
 }
 if(code==='11-28'){
  function circle(label,type,value,desc,idx){add(label,'circle',desc,{type,value},idx)}
  const lengths=(label,desc,data,idx)=>add(label,'power',desc,{data},idx);
  if(s.ids?.length>1)return s.ids.flatMap(k=>scenes({code,s:{...s,ids:[k]},targets}));
  if(s.ids){
   const k=s.ids[0],n=parseInt(s.p.qs[k][0].replace(/^No diagrams.*?\n/,'')),label='Question '+n;
   if(p===13&&!s.p.qs[k][0].startsWith('No diagrams')){
    if(n===1){circle('1(a)','same',23,'Find angle p');circle('1(b)','same',53,'Find angle q')}
    if(n===2){circle('2(a)','diameter',28,'Find angle r');circle('2(c)','cyclic',62,'Find angle s')}
    if(n===4)circle(label,'same',71,'Same segment');
   }else if(s.p.qs[k][0].startsWith('No diagrams')){
    if(n===1)lengths(label,'Equal tangents',['tangents',8,17]);
    else circle(label,'tangent',40,'Alternate segment');
   }else{
    const ex={1:[5,22,4,27.5],2:[3,5,1.5,10,true],3:[18,50,30,30],5:[16,30,15,32]}[n];
    if(ex)lengths(label,n===2?'Intersecting chords':'Products of lengths',ex)
   }
  }else if(s.original&&p===11){
   const models=[null,['centre',74],['diameter',28],['same',71],['tangent',79],['centre',136],['centre',127],null,['diameter',45],['centre',100],null,['centre',100]];
   for(const t of targets){const m=models[t.idx];
    if(m)circle(tag(t),...m,'Theorem illustration',t.idx);
    else if(t.idx===0)circle(tag(t),'tangent',48,'Radius, chord and tangent',t.idx);
    else if(t.idx===7)lengths(tag(t),'Intersecting chords',[4,10,5,8,true],t.idx);
    else {const x=2+Math.sqrt(29);lengths(tag(t),'Two secants',[x,x+6,5,5+2*x],t.idx)}
   }
  }else if(s.original){
   const vals=p===3?[75,110,88,91,90,64,105,68,96,81,66,82]:[100,70,82,208,36,100,88,118,212,136,120,90];
   for(const t of targets)circle(tag(t),p===3?'cyclic':'centre',vals[t.idx],p===3?'Opposite angles':'Angle at the centre',t.idx)
  }else if(s.d){
   const [type,v]=({'A moving vertex':['diameter',45],'Opposite corners':['cyclic',80],'Diameters and cyclic quadrilaterals':['cyclic',78],'Double the view':['centre',70],'Keep the chord still':['centre',100],'Angles from a chord':['same',50],'Tangent meets chord':['tangent',30]})[s.d.title]||[];
   if(type)circle(s.d.title,type,v,'Drag a point');
   else {
    const data={'Sliding a line past a circle':['line',5,3],'Two routes to a circle':['tangents',3,5],'Tangents and equal chords':['tangents',3,5],'Rotate a line through a fixed point':[2,8,4,4,true],'Outside the circle':[2,8,4,4],'Products of lengths':[3,8,4,6,true]}[s.d.title];
    if(data)lengths(s.d.title,'Explore',data)
   }
  }else{
   if(p===10){lengths('I do','Eg 1. Find w.',[10,26,13,20]);lengths('We do','Eg 2. Find w.',[6,21,7,18])}
   const rows={2:[['diameter',33],['cyclic',70]],5:[['same',23],['same',65]],8:[['tangent',44],['tangent',50]]};
   rows[p]?.forEach(([type,v],i)=>circle(duo[i],type,v,s.p[i?'we':'i'][0].split('<svg')[0]))
  }
 }
 if(code==='fm-11-18'){
  const I=[1,0,0,1],S=[0,1,1,0],R=[0,-1,1,0],U=[[0,0],[1,0],[1,1],[0,1]],A=[1,0,2,-1],B=[-2,1,3,0];
  function mat(label,desc,m,shape=U,n=null,labels='OABC'){add(label,'matrix',desc,{m,shape,n,labels})}
  const roman=['i','ii','iii','iv','v','vi','vii','viii'];
  if(p===1&&s.d){mat('A row meets a column','(1, 0)',[2,3,0,0],[[1,0]],null,'P');mat('A row meets a column','(1, 2)',[2,3,0,0],[[1,2]],null,'P');for(const v of out)v.rowOnly=true}
  if(p===1&&!s.d)duo.forEach((label,i)=>mat(label,i?'Apply A to (2, −1)':'Apply A to (4, 2)',[2,3,1,-1],[i?[2,-1]:[4,2]],null,'P'));
  if(p===2){
   const pairs=[[[1,2,-3,0],[2,1]],[[4,2,-1,3],[1,5,0,-2]],[[4,1,5,-2],[2,-3]],[[-2,5,-1,4],[3,-1,-2,1]],[[6,5,4,3],[1,-2]],[[3,0,4,-1],[2,1,-4,0]],[[8,-6,3,-2],[-1,-4]],[[0,5,3,2],[-2,4,1,-3]]];
   pairs.forEach(([m,b],j)=>mat('1 ('+roman[j]+')',j%2?'Matrix × matrix':'Matrix × column',m,j%2?U:[b],j%2?b:null,j%2?'OABC':'P'))
  }
  if(p===3){mat('2 (i)','5A',[5,0,0,5],U,A);mat('2 (ii)','−2B',[-2,0,0,-2],U,B);mat('2 (iii)','AB',A,U,B);mat('2 (iv)','BA',B,U,A)}
  if(p===4){mat('Question 3','AB',[3,1,1,2],U,[6,2,4,1]);mat('Question 3','BA',[6,2,4,1],U,[3,1,1,2])}
  if(p===5)mat('Question 4','PQ',[3,1,1,2],U,[2,1,-1,1]);
  if(p===6){const a=[1+Math.sqrt(3),0,1,Math.sqrt(3)];mat('5 (i)','AB',a,U,[1-Math.sqrt(3),1,1,Math.sqrt(3)]);mat('5 (ii)','Explore AC',a,U,I)}
  if(p===7)[2,3,10].forEach((n,i)=>{mat('6 ('+roman[i]+')',['M²','M³','M¹⁰'][i],S);out.at(-1).power=n});
  if(p===8){
   if(s.d)mat('Follow the axes','Quarter turn',R);
   else{mat('I do','Reflection then enlargement',[2,0,0,2],[[1,1],[3,1],[1,2]],S,'ABC');mat('We do','Rotation then reflection',[1,0,0,-1],[[1,1],[3,1],[1,2]],R,'ABC')}
  }
  if(p===9){mat('1 (i)','Unit square',[-.5,0,0,-.5]);mat('1 (ii)','Unit square',[0,-1,-1,0])}
  if(p===10)mat('Question 2','Rectangle ABCD',[1,0,-2,1],[[3,1],[3,3],[6,3],[6,1]],null,'ABCD');
  if(p===11)mat('Question 3','Square PQRS',[4,3,-3,-2],[[0,0],[1,1],[0,2],[-1,1]],null,'PQRS');
  if(p===12)mat('Question 4','P followed by Q',[0,1,-1,0],[[1,1],[3,1],[1,2]],[-1,0,0,1],'ABC');
  if(p===13)for(const [i,m] of [[1,[1,-1,1,1]],[2,[-1,1,-1,-1]]])mat('Question 5','Example '+i,m);
  if(p===14)mat('Question 6','Point (1, −2)',[5,2,4,1],[[1,-2]],null,'P');
  if(p===15)for(const t of targets){
   const m=[[3,0,-4,-4],[0,3,2,-1],[0,0,4,7],I,I,I,[2.5,-2,-.5,2],[-1,0,0,1],I,I][t.idx];
   const pair={3:[[1,-2,-7,1],[3,2,7,5]],4:[[4,-1,-7,2],[2,1,1,4]],7:[I,[3,-2,4,-3]],8:[[-5,3,3,-2],I],9:[[1,.5,-2,1],[1,1,-2/3,-4/9]]}[t.idx];
   if(pair)mat(tag(t),'Make the identity',pair[0],U,pair[1]);
   else mat(tag(t),['B + C = I','D − A = I','B + 2I = E','','','I²','2A + I²'][t.idx],m);
   if([0,1,2,6].includes(t.idx))out.at(-1).derived=true;
  }
  if(p===17){mat('Question 1','Matrix product',[1,2,3,4],U,S);mat('Question 2','Two reflections',[1,0,0,-1],U,S)}
 }
 return out
}
function approved(d){
 if(d.ig&&d.ig.code!=='10-41')return {out:scenes(d.ig)};
 const r=analyse(d);if(r.media)return r;
 const pureLabels={
 4:['19'],17:['4','5'],47:['2'],48:['3'],49:['4'],6:['Solving without expanding','Quadratics in disguise'],7:['1','2'],8:['3(i)','3(h)','4'],9:['2(h)','3(e)','3(f)'],
 16:['1(a)','1(b)','1(c)','1(d)','1(e)','2(a)','2(b)','2(c)','2(d)','2(e)'],23:['1','2','3','4'],25:['2','6','8'],33:['2(a)','2(b)','2(c)','2(d)'],34:['MAT · Curve 1','MAT · Curve 2','MAT · Curve 3','3'],35:['1','2','3'],39:['1','2','3','4','5','6'],41:['2','3'],42:['4','5'],43:['6','7']
 };
 for(const [j,x] of r.out.entries()){
  const formula=(x.raw||'').replaceAll('^2','²').replaceAll('-','−').replaceAll('*','×').replace(/=$/,'');
  const ref=pureLabels[d.n]?.[j];
  if(!d.ig&&ref)x.label=/^\d/.test(ref)?'Question '+ref:ref;
  if(['Graph','Explore','Parameter'].includes(x.label))x.label=formula||d.title;
  if(x.idx!=null){const t=d.ig.targets.find(t=>t.idx===x.idx);x.label=tag(t);x.desc='Explore the graph'}
  if(x.idx==null&&x.label!==formula&&!x.special&&x.route!=='Worked example')x.desc=formula||expression(x.abc,x.v)
 }
 return r
}
function tag(t){return (t.colour?t.colour[0].toUpperCase()+t.colour.slice(1)+'  ':'')+t.label}

// Extract only numeric coefficients and points. Source text never becomes an
// executable GeoGebra command. Prefer the printed prompt over any working.
function straight(src){
 // Only a sum of signed, numeric x, y and constant terms on each side.
 const halves=clean(src).split('=');
 if(halves.length!==2||!halves.join('').includes('y'))return;
 const c={x:0,y:0,'':0};
 for(const [i,side] of halves.entries()){
  if(!side)return;
  let rest=side;
  while(rest){
   const m=rest.match(/^([+-]?)(\d+(?:\.\d+)?)?([xy]?)/);
   if(!m[2]&&!m[3])return;
   c[m[3]]+=(i?-1:1)*(m[1]==='-'?-1:1)*Number(m[2]||1);
   rest=rest.slice(m[0].length);
   if(rest&&!/^[+-]/.test(rest))return;
  }
 }
 if(c.y&&c.x)return [0,-c.x/c.y,-c['']/c.y];
}
function lineQuestions(line){
 return line.flatMap(q=>{
  if(!q.task)return q.abc?.every(Number.isFinite)?[q]:[];
  const {task:t,label}=q;
  function make(m,c){
   const num=v=>{const [a,b]=String(v).split('/');return Number(a)/Number(b||1)};
   const abc=[0,num(m),num(c)];
   if(!abc.every(Number.isFinite))return [];
   return [{label,abc,linear:true,v:'x',route:'Worksheet working',desc:'Explore the line'}];
  }
  if(t.set===45&&['45-0-A','45-0-B','45-0-F'].includes(t.id)){
   const intercept=t.id==='45-0-A',compare=t.id==='45-0-F';
   return [{kind:'construction',label,desc:'Family of lines',axes:true,prompt:t.ask,
    params:[[intercept||compare?'Gradient':'Intercept',compare?1.5:0,-8,8,.1]],
    commands:compare?['f(x)=1+3*x/2','g(x)=1+@0*x']:[intercept?'f(x)=@0*x+3':'f(x)=4*x+@0'],
    bounds:[-9,9,-6,6],features:compare?['P=(1,f(1))','Q=(1,g(1))']:['P=(0,f(0))'],
    readouts:[['Gradient',intercept||compare?'@0':'4'],['Intercept',intercept?'3':compare?'1':'@0']],
    note:compare?'Compare the size of each gradient. Can a falling line also be steeper?':'Change the free value. Which property stays fixed?'}];
  }
  if(t.m!=null&&t.c!=null)return make(t.m,t.c);
  if(t.sketch)return make(...t.sketch);
  if(t.segment){
   const [x,y,u,v]=t.segment,m=(v-y)/(u-x);
   return make(m,y-m*x);
  }
  if(t.axis?.[0]==='m')return make(t.axis[1],0);
  if(t.axis)return [{label,kind:'axis',dir:t.axis[0],value:t.axis[1],desc:'Parallel to an axis'}];
  if(t.set===18&&t.ends)return [{label,...study('gradient',t.ends)}];
  if([8,9,17].includes(t.set)){
   const ends=Array.from(t.ask.matchAll(/\((-?[\d.]+),\s*~?(-?[\d.]+)\)/g),m=>[+m[1],+m[2]]).flat();
   if(ends.length===4)return [{label,...study('gradient',ends)}];
   const steps=t.steps[0].match(/Delta x=(-?\d+).*Delta y=(-?\d+)/);
   if(steps)return [{label,...study('gradient',[0,0,+steps[1],+steps[2]],{note:'Slide the gradient triangle to the origin. Its rise and run stay the same.'})}];
  }
  if([19,20,21,25,45,47].includes(t.set)&&t.result.includes(',')){
   const [m,c]=t.result.split(',');return make(m,c);
  }
  if(t.options)return t.options.flatMap((s,i)=>graphs(s,label+' · '+['Left','Middle','Right'][i]));
  if(t.set===23||t.set===47){
   const pts=(t.ask+' '+t.steps[0]).replace(/[\s$~]/g,'').matchAll(/\((-?\d+),(-?\d+)\)/g);
   const [a,b]=[...pts];
   if(a&&b&&/gradient/i.test(t.ask)&&a[1]!==b[1]){
    const m=(b[2]-a[2])/(b[1]-a[1]);return make(m,+a[2]-m*a[1])
   }
   const axis=t.steps.at(-1).match(/^([xy])=(-?\d+)$/);
   if(axis&&t.ask.includes('equation of this line'))return [{label,kind:'axis',dir:axis[1],value:+axis[2],desc:'Parallel to an axis'}];
  }
  if(t.set===23){
   const pairs=str=>Array.from(str.matchAll(/\((-?\d+),\s*(-?\d+)\)/g),m=>[+m[1],+m[2]]).flat();
   const given=pairs(t.ask),v=given.length?given:pairs(t.result);
   if(v.length)return [{label,...study('points',v,{concealed:!given.length})}];
  }
  if(t.id==='14-0-2')return t.steps.flatMap((step,i)=>{
   const label='2 · Line '+(i+1),axis=step.match(/^([xy])=(-?\d+)/);
   return axis?[{label,kind:'axis',dir:axis[1],value:+axis[2],concealed:true,desc:'Read the equation'}]:
    [{...make(step.startsWith('y=-')?-1:1,0)[0],label}];
  });
  if(t.set===14)return (t.choices||[]).flatMap(([l,s])=>{
   const a=clean(s).match(/^([xy])=(-?\d+)$/);
   return a?[{label:'Choices · '+l,kind:'axis',dir:a[1],value:Number(a[2]),desc:'Parallel to an axis'}]:graphs(s,'Choices · '+l);
  });
  for(const text of [t.ask,...(t.values||[]),...(t.steps||[])]){
   const r=graphs(text,label,undefined,'Worksheet working');
   if(r.length)return r;
  }
  return [];
 });
}
function graphs(text,label,idx,route='Slide text',numbered=false){
 const out=[];
 const source=String(text??'').split('<svg')[0].replace(/\\(?:dfrac|tfrac)/g,'\\frac')
  .replace(/\\(?:left|right|mathrm|displaystyle|,|!|;|:| )/g,'').replace(/−/g,'-');
 const question=numbered?source.match(/^\s*(?:\\textbf\{)?(\d+(?:\s*\([a-z]+\)|\s*[a-z]\b)?)(?:[} )\\]|\.(?!\d))/):null;
 if(question)label='Question '+question[1];
 const parts=source.split(/\\(?:text\{[^}]*\}|qquad|quad|par\b|Rightarrow|therefore|begin\{[^}]*\}|end\{[^}]*\}|[()[\]])|\\\\|[,$;\n]/);
 let part='';
 for(let bit of parts){
  bit=bit.trim().replace(/^(?:Sketch|Solve|Plot|Expand|Factorise|Differentiate|Integrate|Simplify|Find|Write down)\s+/i,'');
  if(numbered){
   const sub=bit.match(/^(?:\\textbf\{|\()?([a-h]|[ivx]{2,4})[})]$/);
   if(sub){part=' ('+sub[1]+')';continue}
  }
  if(!bit.includes('x'))continue;
  const prefix=bit.match(/^\s*(\d+\s*\([a-z]\)|\([a-z]\)|\d+\.(?!\d))\s*/);
  if(prefix)bit=bit.slice(prefix[0].length);
  const src=bit.replace(/^(?:.*?\s)?((?:y|[fgh]\s*\(x\))\s*&?=)/,'$1').replace(/[.?!]$/,'');
  if(/^x=/.test(clean(src))||/(?:[<>]|\\(?:le|ge|neq|approx))/.test(src))continue;
  const name=prefix?label+' '+prefix[1]:label+part;
  const trig=clean(src).match(/^(?:y=|[fgh]\(x\)=)?\\?(sin|cos|tan)x(?:\^\\circ)?$/);
  if(trig){out.push({label:name,idx,kind:'wave',wave:trig[1],degrees:/circ|°/.test(bit),desc:trig[1]+' x'});continue}
  const explicit=/^(?:y|[fgh]\(x\))=/.test(clean(src));
  if(!explicit&&!/[+*^\-=]|²/.test(src))continue;
  if(numbered&&!explicit&&!src.includes('=')&&!/expand|factoris|simplif|sketch|plot|differentiat|integrat|graph/i.test(source+' '+label))continue;
  try{
   if(/\^\s*\{(?!2\})|\\frac(?!\s*(?:\d|\{-?\d+(?:\.\d+)?\})(?:\d|\{\d+(?:\.\d+)?\}))/.test(src))throw Error();
   const line=straight(src),abc=line||polynomial(src);
   if(!abc[0]&&!abc[1]||abc.some(x=>Math.abs(x)>1e7))continue;
   if(out.some(q=>q.label===name&&String(q.abc)===String(abc)))continue;
   out.push({label:name,idx,abc,v:'x',linear:!abc[0],raw:clean(src),rearranged:!!line&&!clean(src).startsWith('y='),route,desc:route==='Slide text'?clean(src).replaceAll('^2','²').replaceAll('-','−').replaceAll('*','×'):'Explore the graph'});
  }catch{
   if(!explicit||route!=='Slide text'||!curve(src))continue;
   const desc=src.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g,'($1)/($2)').replace(/\\frac([0-9])([a-z0-9])/g,'$1/$2')
    .replace(/\\frac([0-9])\{([^{}]+)\}/g,'$1/($2)').replace(/\\frac\{([^{}]+)\}([0-9])/g,'($1)/$2')
    .replace(/\{x\}/g,'x').replace(/\^(?:\{2\}|2(?!\d))/g,'²').replace(/\^(?:\{3\}|3(?!\d))/g,'³').replace(/\\sqrt/g,'√').replace(/\\([a-z]+)/g,'$1').replace(/[{}]/g,t=>t==='{'?'(':')');
   out.push({label:name,idx,kind:'curve',source:src,desc:desc.includes('frac')?'y = '+curve(src).cmd:desc});
  }
 }
 return out;
}
function transcribed(row,label,idx){
 if(!row)return [];
 const [kind,...values]=row;
 if(kind==='points'&&typeof values[0]==='string'){
  const labels=values.shift();
  return [{...study(kind,values,{labels}),label,idx}];
 }
 if(kind==='units'){
  const [from,to,value,scale]=values;
  return [{...study('conversion',[value],{scale,desc:from+' → '+to,controls:[from],to}),label,idx}];
 }
 if(kind==='signed'){
  const [op,a,b]=values;
  return [{...study(kind,[a,b],{op,desc:'Signed numbers ('+op+')'}),label,idx}];
 }
 if(kind==='rounding'){
  const [value,unit]=values;
  return [{...study(kind,[value],{unit,desc:'Nearest '+unit}),label,idx}];
 }
 if(kind==='graph')return graphs(values[0],label,idx);
 return [{...study(kind,values),label,idx,concealed:kind==='sequence'}];
}
function fromWorksheet(t,sheet){
 if(sheet==='1.6.21-1.svg'){
  const [base,target,factor=1,offset=0,reciprocal=false]=indices[t.idx];
  const negative=base<0;
  const exponent=reciprocal?'−1/x':(factor===1?'':factor===-1?'−':factor)+'x'+(offset?' + '+offset:'');
  const desc='Compare exponents · base '+(base===2/3?'2/3':base===4/9?'4/9':base);
  return [{...study('index',[reciprocal?1:0],{base,target,factor,offset,reciprocal,negative,desc}),label:tag(t),idx:t.idx,
   note:'The teal graph shows the exponent '+exponent+'. Rewrite the other side using the same base, then reveal its index and compare.'}];
 }
 if(sheet==='6.0.12-1.svg'){
  const item={idx:t.idx,label:tag(t)};
  const illustration={...item,route:'Teaching example'};
  const conversion=(scale,value,from,to)=>({...item,...study('direct',[scale,value],{
   desc:from+' to '+to,controls:['Conversion factor','Input ('+from+')'],note:'Follow the point from the input in '+from+' to the output in '+to+'.'
  })});
  const solid=(name,dims)=>({...illustration,kind:'solid',name,dims,desc:'Rotate the solid',hideName:true});
  const choices=[solid('Cylinder',[3,5]),conversion(.01,720,'cm','m'),{...item,...study('polygon',[5])},
   {...illustration,...study('sector',[4,65],{desc:'Shaded region'})},solid('Cuboid',[4,3,2]),
   conversion(1000,5.4,'kg','g'),solid('Triangular prism',[4,3,6]),{...item,...study('points',[0,0,4.2,0]),desc:'Endpoints 4.2 units apart'},
   conversion(.001,2700,'ml','litres'),{...illustration,...study('sector',[4,120],{desc:'Measure an angle'})},
   {...item,...study('turn',[205,90])},{...illustration,kind:'triangle',sides:[4,4,75],desc:'Compare the sides'}];
  return choices[t.idx]?[choices[t.idx]]:[];
 }
 const source=transcribed(inputs[sheet]?.[t.idx],tag(t),t.idx);
 if(source.length)return source;
 const label=tag(t),work=(t.work||[]).filter(x=>typeof x==='string'&&!x.includes('<svg'));
 const rows=work.map(x=>x.match(/^\$(\d+(?:\.\d+)?)\\div\((\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)\)=(\d+(?:\.\d+)?)\$$/)).filter(Boolean);
 if(rows.length>1&&rows.every(([,n,b,a,h],j)=>+b>+a&&Math.abs(+n/(b-a)-h)<1e-7&&(!j||+a===+rows[j-1][2]))){
  return [{label,kind:'histogram',bins:rows.map(([,n,b,a])=>[+a,+b,+n]),idx:t.idx,desc:'Class intervals'}]
 }
 for(const line of work){
  const cosine=line.match(/\\cos\s*[a-z]=\\frac\{([\d.]+)\^2\+([\d.]+)\^2-([\d.]+)\^2\}\{2\\times\s*\1\\times\s*\2\}/i);
  if(cosine){
   const [b,c,a]=cosine.slice(1).map(Number);
   if(a>Math.abs(b-c)&&a<b+c)return [{label,idx:t.idx,kind:'triangle',sides:[b,c,a],angleUnknown:true,desc:'Three known sides'}];
  }
  const legs=line.match(/^\$[a-z]\^2=(\d+(?:\.\d+)?)\^2\+(\d+(?:\.\d+)?)\^2\$$/i);
  if(legs&&+legs[1]>0&&+legs[2]>0)return [{label,idx:t.idx,kind:'triangle',sides:[+legs[1],+legs[2],90],desc:'Right-angled triangle'}];
  const missing=line.match(/^\$[a-z]\^2\+(\d+(?:\.\d+)?)\^2=(\d+(?:\.\d+)?)\^2\$$/i);
  if(missing&&+missing[2]>+missing[1]&&+missing[1]>0)return [{label,idx:t.idx,kind:'triangle',sides:[+missing[1],Math.sqrt(missing[2]**2-missing[1]**2),90],missing:true,desc:'Right-angled triangle'}];
  const match=line.match(/=\s*(\d+(?:\.\d+)?)\^2\+(\d+(?:\.\d+)?)\^2-2\\times\s*[\d.]+\\times\s*[\d.]+\\cos\s*(\d+(?:\.\d+)?)\^/);
  if(match&&+match[3]>0&&+match[3]<180)return [{label,idx:t.idx,kind:'triangle',sides:match.slice(1).map(Number),desc:'Included angle'}];
  if(/\\(?:Rightarrow|therefore|implies)|\^\{[^}]*[a-z]/.test(line))continue;
  const r=graphs(line,label,t.idx,'Worksheet working');
  if(r.length&&(!/^x=/.test(r[0].raw)||r[0].abc?.[0]))return r;
 }
 return [];
}
function classroom(ig){
 const {s,targets,code}=ig,p=s.p;
 function options(text,label,idx){
  const raw=String(text).split('<svg')[0];
  const length=raw.match(/segment \$?([\d.]+)\$? cm long/i);
  if(length&&/perpendicular bisector/i.test(text))return [{label,idx,...study('bisector',[+length[1],.72])}];
  const units=raw.match(/^Convert ([\d.]+)\s*(cm|mm|m|km)([²³]?) (?:into|to) (cm|mm|m|km)\3(?![a-z²³])/);
  if(units){
   const [,value,from,power,to]=units,scale={km:1000,m:1,cm:.01,mm:.001};
   return transcribed(['units',from+power,to+power,+value,(scale[from]/scale[to])**(power==='³'?3:power==='²'?2:1)],label,idx);
  }
  if(code==='10-62'){
   if(text.includes('7 reds and 3 greens'))return [{label,...study('bag',[7,3,0])}];
   if(text.includes('4 girls are left-handed'))return [{label,...study('bag',[4,19,0],{outcomes:'LR',controls:['Left-handed','Right-handed']})}];
   if(text.includes('two red and one blue'))return [{label,...study('bag',[2,1,0],{outcomes:'RB',controls:['Red','Blue']})}];
   if(text.includes('four red and two green'))return [{label,...study('bag',[4,2,0])}];
  }
  if(code==='fm-11-38'&&p.ref==='E15.7')return [{kind:'wave',label,idx,wave:'tan',degrees:true,angle:132,desc:'tan 132°'}];
  if(code==='fm-11-38'){
   const prompt=String(text).split('<svg')[0];
   const angle=prompt.match(/(-?\d+)(?:°|\^\\circ)/);
   const waves=['sin','cos','tan'].filter(w=>prompt.includes(w));
   if(waves.length)return waves.map(wave=>({kind:'wave',label,idx,wave,degrees:true,angle:angle?+angle[1]:30,desc:'y = '+wave+' x'}));
  }
  const models=[...graphs(text,label,idx),...supplied(text,label,idx)];
  return models.length?models:example(label,p.title,code,idx);
 }
 if(s.original)return targets.flatMap(t=>{
  const models=fromWorksheet(t,p.sheet);
  return models.length?models:example(tag(t),p.title,code,t.idx);
 });
 if(s.d){
  const d=s.d;
  if(code==='10-26'&&d.interactive)return [{label:d.title,kind:'histogram',bins:[[15,20,15],[20,50,15]],party:true,desc:'Guests by age'}];
  if(code==='10-62'&&d.interactive)return [{label:d.title,...study('bag',[4,2,d.part===0?1:0])}];
  if(code==='fm-11-38'&&d.interactive)return ['sin','cos','tan'].map(wave=>({label:'y = '+wave+' x',kind:'wave',wave,degrees:true}));
  return options([d.lead,d.ask,...(d.headers||[])].join('$'),d.title);
 }
 if(s.set){
  const counts=new Map();
  return p.items.flatMap(q=>{
   const index=(counts.get(q.band)||0)+1;
   counts.set(q.band,index);
   if(!s.full&&!(s.only!=null?q.band===s.only:Number(q.band>=p.cut)===s.half))return [];
   return options(q.prompt,tag({label:q.label||'Item '+index,colour:p.bands[q.band].colour}));
  });
 }
 if(s.ids)return s.ids.flatMap(i=>options(p.qs[i][0],'Question '+((p.start||0)+i+1)));
 if(p.theory)return ['i','we'].flatMap(k=>p[k]?.[0]?options(p[k][0],k==='i'?'I do':'We do'):[]);
 return [];
}
function extract(shapes){
 return (shapes||[]).flatMap(shape=>{
  if(shape.answerFor||shape.revealWith)return [];
  const source=shape.transcription?.tex||shape.text?.paragraphs?.map(p=>p.parts?.map(x=>x.text||x.tex||'').join('')).join('\n');
  return [source,...extract(shape.children)].filter(Boolean);
 });
}
function extraModels(text,title){
 const out=[];
 const src=text.replace(/\\(?:left|right|,|!|;|:| )/g,'').replace(/\\mathrm\{(Po|m|s|kg|N)\}/g,'$1');
 const ref=src.match(/^\s*(?:\\textbf\{)?(\d{1,2}(?:\([a-z]\))?)(?:[ }\\]|\.(?!\d))/);
 const label=ref?'Question '+ref[1]:title;
 for(const [raw,type,a,b] of src.matchAll(/\\sim\s*(Po|B|N)\(\s*(\d+(?:\.\d+)?)\s*(?:,\s*(\d+(?:\.\d+)?(?:\^2)?|\\[td]?frac\d\d))?\s*\)/g)){
  const v=Number(a);
  const u=!b?0:b.includes('frac')?+b.at(-2)/+b.at(-1):b.endsWith('^2')?Number(b.slice(0,-2)):type==='N'?Math.sqrt(+b):Number(b);
  if(type==='Po'?v>0&&v<=30&&!b:type==='B'?v>0&&v<=250&&Number.isInteger(v)&&b&&u>0&&u<1:u>0&&Number.isFinite(u))
   out.push({kind:'distribution',label,type,params:[v,u],desc:raw.replace(/\\sim\s*/,'').replace(/\\[td]?frac(\d)(\d)/,'$1/$2').replace('^2','²')});
 }
 for(const [,a,b,c,d] of src.matchAll(/\\begin\{pmatrix\}\s*(-?\d+)\s*&\s*(-?\d+)\s*\\\\\s*(-?\d+)\s*&\s*(-?\d+)\s*\\end\{pmatrix\}/g)){
  const m=[a,b,c,d].map(Number);
  if(m.every(x=>Math.abs(x)<=30))out.push({kind:'matrix',label,m,shape:[[0,0],[1,0],[1,1],[0,1]],labels:'OABC',desc:'Unit square · ['+a+', '+b+' / '+c+', '+d+']',route:'Teaching example'});
 }
 const motion=src.replace(/\\[()[\]]|[$~{}]|\s/g,'');
 const impulse=motion.match(/forceof(\d+(?:\.\d+)?)N(?:isexertedonanobject)?for(\d+(?:\.\d+)?)s/i);
 if(impulse)out.push({kind:'impulse',label,desc:'Force and time',force:+impulse[1],duration:+impulse[2]});
 const energy=motion.match(/mass(?:of)?(\d+(?:\.\d+)?)kg.{0,95}?speed(?:of)?(\d+(?:\.\d+)?)ms\^-1/i);
 if(energy&&+energy[1]>0&&+energy[2]>0)out.push({kind:'energy',label,desc:'Speed and kinetic energy',mass:+energy[1],speed:+energy[2],route:'Teaching example'});
 return out;
}
function available(d){
 const {ig,slide,revision,line}=d;
 if(line)return lineQuestions(line);
 if(revision){
  // The time variable in the particle questions is t, not the graph's x.
  if(revision.topic==='Calculus'){
   const rule=revision.maths.find(x=>/^s=[-+0-9t^]+$/.test(x)&&x.includes('t^3'));
   const source=rule?.replace('s=','y=').replaceAll('t','x');
   if(source&&curve(source))return [{label:'Question '+revision.number,kind:'curve',source,time:true,
    desc:rule.replaceAll('^3','³').replaceAll('^2','²').replaceAll('-','−')}];
  }
  const solids=revisionSolids(revision);if(solids.length)return solids;
  // A dimension printed beside a shape is not a request to plot a line.
  // Keep the expressions for graph and algebra tasks, plus explicit equations.
  const algebra=/algebra|equations|graphs|inequalities|calculus|functions?|indices|formulae|powers/i.test(revision.topic||'');
  const all=revision.maths.filter(text=>algebra||text.includes('=')).flatMap(text=>graphs(text,'Question '+revision.number));
  if(all.length)return all.filter((m,i)=>all.findIndex(q=>q.desc===m.desc)===i);
  const label='Question '+revision.number;
  const rows=inputs[revision.id];
  if(rows)return rows.flatMap((row,i)=>transcribed(row,label+(rows.length>1?' · '+(i+1):'')));
  const exact=supplied(revision.maths.filter(text=>!/tikz|\\(?:draw|node|path|begin|end|coordinate)/.test(text)).join(' '),label)
   .filter(m=>m.type!=='sequence'||/sequence|series|nth term/i.test(revision.topic+' '+(revision.skills||[]).join(' ')));
  if(exact.length)return exact;
  // A secondary skill such as rounding should not replace a trigonometry model.
  const skills=(revision.skills||[]).join(' ');
  const subject={
   'Calculus':'tangent','Vectors':'vectors','Set language and notation':'sets',
   'Trigonometry':'right','Advanced trigonometry':/bearing/i.test(skills)?'bearing':'triangle',
   'Statistical measures':'data','Graphical representation of Data':/histogram|density/i.test(skills)?'histogram':'data',
   'Geometry':/parallel lines/i.test(skills)?'angles':null,
   'Area and perimeter':/parallel lines/i.test(skills)?'rectangle':null,
   'Proportion':/inverse/i.test(skills)?'inverse':'direct',
   'Circle properties':/surds|square root/i.test(skills)?'circle':null,
   'Ratio and proportion':'ratio','Inequalities':/quadratic/i.test(skills)?'quadratic':'line'
  }[revision.topic];
  return subject?example(label,'',subject):example(label,revision.topic+' '+skills);
 }
 if(ig){
  if(ig.code==='10-41'||(!location.search.includes('practice=')&&['10-14','11-28','fm-11-18'].includes(ig.code))){
   const {out}=approved(d);
   if(out.length){
    if(ig.s.original&&out.every(m=>m.idx!=null))return ig.targets.flatMap(t=>{
     const linked=out.filter(m=>m.idx===t.idx);
     return linked.length?linked:classroom({...ig,targets:[t]});
    });
    return out;
   }
  }
  return classroom(ig);
 }
 if(!slide)return [];
 if(d.pure){const {out}=approved(d);if(out.length)return out}
 const answers=new Set([...(slide.covers||[]),...(slide.animation?.initialHidden||[]).map(t=>t.spid)]);
 const math=extract((slide.shapes||[]).filter(s=>!answers.has(s.id)));
 const unit=chapter(slide),title=slide.title||'Explore';
 const numbered=math.map(text=>text.trim().match(/^Question\s+(\d+[a-z]?)$/i)?.[1]).filter(Boolean);
 const parent=numbered.length===1?'Question '+numbered[0]:title;
 if(unit==='geometric'&&!slide.titlePage&&/^fs1-/.test(slide.id)){
  const n=+slide.sourceSlide;
  const success=({2:1/6,4:1/6,5:.6,10:1/6,13:.15,14:.12,23:.5})[n];
  if(success)return [{label:parent,...study('geometric',[success,n===23?6:1])}];
  if(n>=17&&n<=28)return [{label:parent,...study('geometric',[.5,3]),route:'Teaching example'}];
 }
 const out=math.flatMap(text=>{
  const ref=text.match(/^\s*(?:\\textbf\{|Question\s+)(\d{1,2}(?:\s*\([a-z]\))?)(?:[}\\]|\.(?!\d)|\s|$)/i);
  const label=ref?'Question '+ref[1]:parent;
  const exact=[...graphs(text,parent,undefined,'Slide text',true),...extraModels(text,parent),...supplied(text,label)];
  if(exact.length||!ref||!unit||slide.titlePage)return exact;
  return example(label,'',unit);
 });
 if(!out.length&&unit&&!slide.titlePage&&!/^(?:chapter |course )?overview|^contents$|^references$|^credits$|^would you like \$1,000,000/i.test(title))return example(title,'',unit);
 return out.filter((m,i)=>out.findIndex(n=>n.label===m.label&&n.desc===m.desc)===i&&
  (m.route!=='Teaching example'||!out.some(n=>n.label===m.label&&n.route!=='Teaching example')));
}

export function models(d){
 const ig=d.ig;
 const hidePartner=ig?.s.label==='I do · We do'&&ig.s.n<ig.s.p.i.length;
 return resolve(d,available(d),extract).filter(m=>!hidePartner||!m.label.startsWith('We do')).map(m=>{
  if(m.kind==='circle'&&ig?.s.original){
   m.derived=true;

  }
  if(!m.kind&&!m.special&&!m.parameter&&!m.capacity){
   // A coefficient can be the answer, even if it came from a supplied equation.
   m.derived=true;
   if(!['Slide text','Teaching example'].includes(m.route)&&m.idx!=null)m.desc='Explore the graph';
  }
  return m;
 });
}
