import {model} from './book-geometry.js';

// Scaled silhouettes follow the booklet drawings. A sketch supplies only
// a profile. Its measurements come from the stated scale relationship.
const vase=[[.16,1],[.135,.82],[.2,.66],[.34,.5],[.39,.33],[.36,.15],[.25,0]];
const profiles={
 9:[[.48,1],[.32,0]],10:vase,12:vase,
 11:[[.13,1],[.13,.82],[.15,.74],[.21,.65],[.22,.55],[.22,.03],[.17,0]],
 14:[[.1,1],[.1,.95],[.27,.86],[.3,.65],[.2,.28],[.17,.03],[.1,0]],
 16:[[.08,1],[.14,.75],[.19,.45],[.2,.2],[.17,.05],[.1,.015],[0,0]],
 18:[[0,1],[.528,.75],[.528,.306],[0,0]],
 21:[[.12,1],[.12,.86],[.14,.81],[.24,.76],[.26,.7],[.26,.03],[.2,0]]
};
const towers=[
 [[-.25,0],[-.1,1],[-.05,1.5],[-.05,3.4],[0,3.9],[.05,3.4],[.05,1.5],[.1,1],[.25,0]],
 [[-.2,0],[-.1,1],[-.05,2.4],[0,3.2],[.05,2.4],[.1,1],[.2,0]]
];
const statue=[[-.55,0],[-.55,.1],[-.45,.1],[-.46,.3],[-.35,.46],[-.2,.5],[-.23,.7],[-.11,1.02],
 [-.12,1.2],[-.11,1.34],[-.02,1.4],[.07,1.36],[.17,1.33],[.07,1.31],[0,1.2],[.01,1.04],[-.02,.82],
 [.05,.55],[.32,.5],[.5,.3],[.38,.14],[.25,.1],[.55,.1],[.55,0]];
function profile(n,h,x,i){
 const half=profiles[n];
 const points=n===5?towers[i]:n===22?statue:[...half,...half.map(([x,y])=>[-x,y]).reverse()].filter(([x],j)=>x||j<half.length);
 const height=n===5?[3.9,3.2][i]:n===22?1.4:1;
 const size='('+h+')/'+height;
 const point=([a,b])=>'('+x+'+('+a+')*'+size+','+b+'*'+size+')';
 const commands=['outline'+i+'=Polygon('+points.map(point).join(',')+')'];
 if(n===5){
  const circles=i===0?[[1.8,.28],[2.55,.2]]:[[2.7,.25]];
  circles.forEach(([y,r],j)=>commands.push('tank'+i+j+'=Circle('+point([0,y])+','+r+'*'+size+')'));
 }
 if(n===18){
  const faces=[[0,1],[-.306,.722],[.306,.722],[0,1],[.528,.75],[.306,.722],[0,.25],[-.306,.722],[-.528,.75]];
  commands.push('face'+i+'=Polyline('+faces.map(point).join(',')+')');
 }
 return commands;
}
export function compareSolids(n,base){
 const ratio=n===17?'sqrt(@2/@0)':n===22?'(1-@0/100)^(1/3)':[9,18].includes(n)?'(@1/@0)^(1/3)':
  [11,13,14,19,20].includes(n)?'sqrt(@1/@0)':'@1/@0';
 const k='('+ratio+')';
 const readouts=[...base.readouts,['Length factor',k],['Area factor',k+'^2'],['Volume factor',k+'^3']];
 if(n===10)readouts.push(['Volume A / V','1/'+k+'^3']);
 if(!profiles[n]&&n!==5&&n!==22){
  const commands=['f(x)=If(x>=0,x^2)','g(x)=If(x>=0,x^3)','guide=Line(('+k+',0),('+k+',1))'];
  if(n===13)commands.push('other=Line(((@3/@2)^(1/3),0),((@3/@2)^(1/3),1))');
  return {...model(base.desc,base.params,[-.2,2.4,-.5,10],commands,[],
   'The horizontal axis measures length factor. Compare area and volume factors at the marked ratio'+(n===13?'s from A to B and B to C.':'.'),true),
   readouts,independentAxes:true};
 }
 const h=n===5?'@2/90':n===21?'@0/30':n===10?'@0/36':n===12?'@0/15':n===16?'@0/13':[9,11,18].includes(n)?'.72':'1';
 const commands=[...profile(n,h,0,0),...profile(n,h+'*'+k,1.55,1),'labelA=Text("A",(-0.05,-0.17))','labelB=Text("B",(1.5,-0.17))'];
 return {...model(base.desc,base.params,[-.65,2.25,-.28,1.55],commands,[],
  n===5?'Compare the two water towers on the model scale.':'Compare the scaled profiles. Shape B uses the length factor from A to B.'),readouts};
}
export function measureShape(n,base){
 // Keep the face areas in the same order throughout the trial.
 if(n===25)for(const p of base.params.slice(1)){p[2]=p[1]-.3;p[3]=p[1]+.3;}
 const boxes={
  4:['@0','@1',null,3],19:['@4','@3','@2',11],20:['@1','@0/(@1*@2)',null,1.8],
  21:['@0','@0',null,2],25:['@1','@3','@2',8],26:['sqrt(@0/@1)','sqrt(@0/@1)','sqrt(@0/@1)',35]
 };
 const cylinders={
  18:['sqrt(@0/(pi*@1))','@1',28],24:['@0',null,4],
  27:['@0','@1/(pi*@0^2)',21],28:['(@0/2)','@1',23],
  29:['@0','@1/(@2*pi*@0^2)',27],30:['@0','@1',20]
 };
 let size,commands;
 if(boxes[n]){
  const [a,b,c,s]=boxes[n];
  size=s;
  commands=['A=(0,0)','B=('+a+',0)','C=('+a+','+b+')','D=(0,'+b+')','front=Polygon(A,B,C,D)'];
  if(c)commands.push(...Array.from('EFGH',(p,i)=>p+'='+'ABCD'[i]+'+(0.45*'+c+',0.35*'+c+')'),
   'back=Polygon(E,F,G,H)',...Array.from('ABCD',(p,i)=>'s'+i+'=Segment('+p+','+'EFGH'[i]+')'));
 }else if(cylinders[n]){
  const [r,h,s]=cylinders[n];
  size=s;
  commands=h?['O=(0,0)','A=('+r+',0)','B=(x(A),'+h+')','C=(-x(A),'+h+')','D=(-x(A),0)','cut=Polygon(A,B,C,D)','axis=Segment(O,(0,y(B)))']:
   ['O=(0,0)','A=('+r+',0)','s=Segment(O,A)','disk=Circle(O,A)'];
 }else return base;
 const bounds=boxes[n]?[-.25*size,1.15*size,-.2*size,size]:n===24?[-2.2,2.2,-2.2,2.2]:[-size,size,-.2*size,size];
 return {...model(base.desc,base.params,bounds,commands,[],boxes[n]?(boxes[n][2]?'Compare the faces of the solid.':'View the contact face from above.'):
  'The section passes through the centre.'),readouts:base.readouts};
}
