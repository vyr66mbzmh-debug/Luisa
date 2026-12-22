const graphical=[
 ['6+x-x^2','0','-6',[-3.5,4.5,-8,8]],['x^2-4*x+3','0','8',[-2,6,-3,10]],
 ['8+2*x-x^2','5','8-x',[-3,5,-3,10]],['x^3-3*x','1','x+1',[-3.5,3.5,-2.5,3.5]]
];
// Curve fits from the supplied grid. The printed questions give graphs,
// not formulae, so the tangent readings are explicitly estimates.
const tangent=[
 ['x^2/2',2,-1,[-3,3,-.5,4.5]],['4-x^2',-1.5,1,[-2.5,2.5,-1,4.5]],
 ['0.2*2^x',2,4,[-.5,6,-.5,5.5]],['-x^3/6+x/2-0.5',2,-1,[-3,3,-2.5,3]]
];
const mappings=[
 ['(x^3-4*x)/3','f(x)-2','@0'],['(x+2)*(x+1)','-f(x)','@0'],['sin(x°)','3*f(x)','@0'],
 ['2-x^2','f(x+1)','@0-1'],['abs(x)-2','f(2*x)','@0/2'],['cos(x°)','2*f(x)-1','@0']
];
function turning(i){
 const m={kind:'construction',axes:true,independentAxes:true,bounds:[-6,6,-17,16],desc:'Fit a turning point',
  note:'Place the turning point at the required coordinates and check any additional point.'};
 if(i<12){
  m.params=[['Trial a',1,-8,8,.25],['Trial b',1,-15,15,.25]];
  m.commands=i===10?['f(x)=x^2+6*x+@1','T=(@0,-13)']:['f(x)=x^2+@0*x-7/4','T=(-3/2,@1)'];
 }else{
  const [x,y,c]=[[2,3,7],[-1,6,8],[1,11,9]][i-12];
  m.params=[['Trial leading coefficient',.5,-6,6,.25]];
  m.commands=['T=('+x+','+y+')','P=(0,'+c+')','f(x)=@0*(x-x(T))^2+y(T)'];
  m.readouts=[['Intercept','f(0)']];
 }
 m.features=['A=(x(T),f(x(T)))','u=Tangent(A,f)'];return m;
}
function transform(i){
 const [f,g,x]=mappings[i],degrees=i===2||i===5;
 return {kind:'construction',desc:'Trace the transformed curve',axes:true,independentAxes:degrees,
  params:[degrees?['Input (°)',0,-180,180,1]:['Input',0,-4,4,.1]],bounds:degrees?[-195,195,-4,4]:[-5,5,-5,5],
  commands:['f(x)='+f,'P=(@0,f(@0))'],features:['g(x)='+g,'Q=('+x+',g('+x+'))'],
  readouts:[['Image x','x(Q)'],['Image y','y(Q)']],
  note:'Follow one point of the original grid curve. Predict its new position, then reveal the transformed curve. The drawing follows the plotted landmarks.'};
}
function identify(i){
 const degrees=i===1||i===7;
 const [params,commands]={
  0:[[['Trial a',1,-5,5,.5]],['f(x)=abs(x)-2','h(x)=abs(x)+1','g(x)=f(x)+@0']],
  1:[[['Trial b',2,-5,5,.5]],['f(x)=sin(x°)','h(x)=4*sin(x°)','g(x)=@0*f(x)']],
  6:[[['Vertical factor',1,-4,4,.5],['Translation',0,-5,5,.5]],['h(x)=4-x^2','g(x)=@0*x^2+@1']],
  7:[[['Input multiplier',1,1,5,1],['Translation',0,-4,4,.5]],['h(x)=cos(3*x°)+1','g(x)=cos(@0*x°)+@1']]
 }[i];
 return {kind:'construction',desc:'Match the printed graph',params,commands,axes:true,independentAxes:degrees,
  bounds:degrees?[-195,195,-5,5]:[-5,5,-4,6],note:'Change the trial transformation. Check where its turning points and intercepts match the printed target.'};
}
function point(i,free=false){
 const [a,b,images]=free?[2,1,[[['@0','-@1']],[['@0+4','@1']],[['@0/2','@1']],[['-@0','@1']]][i-2]]:[
  [1,-1,[['@0','@1+3']]],[3,2,[['@0','-@1']]],[-2,2,[['@0/2','@1'],['@0-5','@1']]],
  [0,3,[['@0','@1/2'],['-@0','@1']]],[1,1,[['-@0','@1+2']]],[3,-2,[['@0-1','-@1-2']]]
 ][i];
 return {kind:'construction',desc:'Transform a point',axes:true,bounds:[-10,9,-7,7],params:[['Original x',a,-5,5,.1],['Original y',b,-5,5,.1]],
  commands:['P=(@0,@1)'],features:images.map(([x,y],k)=>'QR'[k]+'=('+x+','+y+')'),
  readouts:images.flatMap(([x,y],k)=>[['QR'[k]+' x',x],['QR'[k]+' y',y]]),
  note:(free?'Choose any point P on a graph. ':'Start at the stated point P. ')+(images.length===1?'Predict its image Q before revealing.':'Compare the two images Q and R in the printed order.')};
}
export function worksheetGraphs(id,i,sheet){
 if(id==='2.11.05'&&i>=10)return turning(i);
 const j=sheet.endsWith('-2.svg')?i+2:i;
 if(id==='2.11.12'){
  const [f,g,h,bounds]=graphical[j];
  return {kind:'construction',desc:'Read both sets of intersections',axes:true,independentAxes:true,bounds,
   params:[['Trial x',0,bounds[0],bounds[1],.01]],commands:['f(x)='+f,'g(x)='+g,'h(x)='+h,'P=(@0,f(@0))'],
   readouts:[['Curve','f(@0)'],['Part (a) line','g(@0)'],['Part (b) line','h(@0)']],
   note:'Trace the curve. Check where its height agrees with each of the two lines.'};
 }
 if(id==='2.11.13'){
  const [f,a,b,bounds]=tangent[j];
  return {kind:'construction',desc:'Estimate two gradients',axes:true,independentAxes:true,bounds,
   params:[['First x',a,bounds[0],bounds[1],.05],['Second x',b,bounds[0],bounds[1],.05]],
   commands:['f(x)='+f,'A=(@0,f(@0))','B=(@1,f(@1))'],features:['u=Tangent(A,f)','v=Tangent(B,f)'],
   readouts:[['Estimated gradient at A','(f(@0+0.001)-f(@0-0.001))/0.002'],['Estimated gradient at B','(f(@1+0.001)-f(@1-0.001))/0.002']],
   note:'Estimate rise over run at each marked point. The curve is fitted to the printed grid, so readings are approximate.'};
 }
 if(id==='2.11.15')return transform(i);
 if(id==='2.11.16')return i>=2&&i<6?point(i,true):identify(i);
 if(id==='2.11.17')return point(i);
}
