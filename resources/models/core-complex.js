import {model,knob,sym,angle,vec,graph} from './dynamics-tools.js';

const argand=(...args)=>({...model(...args),axes:true});
const trial=(x=1,y=1,r=8)=>[knob('Real part',x,r,-r,.05),knob('Imaginary part',y,r,-r,.05)];
const polarRead=(x,y)=>[['Real part',x],['Imaginary part',y],['Modulus','sqrt(('+x+')^2+('+y+')^2)'],['Argument (radians)','atan2('+y+','+x+')']];
function roots(n){
 const [a,b,c,d,e,x,y]={
  31:[0,1,-12,'@2','@3',5,2],33:[0,2,5,9,-6,.5,0],35:[0,1,4,-15,-68,-4,1],
  37:[0,1,-12,'@2','@3',3,1],39:[0,2,3,3,1,-.5,0],41:[1,-10,71,'@2',442,2,-3],
  32:[0,1,-6,21,-26,2,0],34:[0,2,-4,-5,-3,3,0],36:[0,1,9,33,25,-1,0],
  38:[0,1,-6,28,'@2',2,0],40:[1,2,-1,38,130,2,3]
 }[n];
 const re=a+'*(@0^4-6*@0^2*@1^2+@1^4)+('+b+')*(@0^3-3*@0*@1^2)+('+c+')*(@0^2-@1^2)+('+d+')*@0+('+e+')';
 const im=a+'*(4*@0^3*@1-4*@0*@1^3)+('+b+')*(3*@0^2*@1-@1^3)+2*('+c+')*@0*@1+('+d+')*@1';
 const p=trial(x,y);
 const features=['W=(@0,-@1)','s=Segment(Z,W)'];
 const read=[];
 if(n===31||n===37){
  const h=n===31?2:6;
  p.push(knob('Trial c',0,80,-80,1),knob('Trial d',0,80,-80,1));
  features.push('R=('+h+',0)');
  read.push(['Residual at '+h,h+'^3-12*'+h+'^2+@2*'+h+'+@3']);
 }
 if(n===33||n===39){
  const q=n===33?['-3/2','sqrt(15)/2']:['-1/2','sqrt(3)/2'];
  features.push('A=('+q+')','B=(x(A),-y(A))');
 }
 if(n===35)features.push('A=(4,0)');
 if(n===41){
  p.push(knob('Trial Q',0,300,-300,1));
  features.push('A=(3,5)','B=(3,-5)');
  read.push(['Remaining quadratic at A, real','x(A)^2-y(A)^2-6*x(A)+34'],['Imaginary','2*x(A)*y(A)-6*y(A)']);
 }
 if(n===38)p.push(knob('Constant k',0,80,-80,1));
 return argand('Test a complex root',p,sym(8.5),['Z=(@0,@1)',vec('u','@0','@1')],
  [['Real part of polynomial',re],['Imaginary part',im],['Residual at conjugate','sqrt(('+re+')^2+('+im+')^2)'],...read],
  'Start at the supplied root. Both components must vanish. Compare the reflection in the real axis.',features);
}
function first(n,label,source){
 if(n===4&&label==='Question 1'){
  const commands=['C=(@0,@1)','P_0=(0,0)'];
  for(let i=1;i<=6;i++){
   const p='P_'+(i-1);
   commands.push('P_'+i+'=(x('+p+')^2-y('+p+')^2+@0,2*x('+p+')*y('+p+')+@1)','s'+i+'=Segment('+p+',P_'+i+')');
  }
  return argand('Six Mandelbrot iterations',trial(-.65,.3,2),sym(2.3),commands,[['Last modulus','Distance(P_6,P_0)']],
   'Start at zero. Square the previous complex number and add C. Crossing the radius-two circle proves escape.',['c=Circle(P_0,2)']);
 }
 if(n===4&&label==='Question 2')return argand('Zeta partial sums',[knob('Real part',2,4,1.1),knob('Imaginary part',1,10,-10),knob('Number of terms',12,40,1,1)],sym(4.5),[
  'Z=(Sum(Sequence(k^(-@0)*cos(@1*ln(k)),k,1,@2)),-Sum(Sequence(k^(-@0)*sin(@1*ln(k)),k,1,@2)))','v=Vector((0,0),Z)'],
  polarRead('x(Z)','y(Z)'),'Z is the finite sum of reciprocal powers of the positive integers. The real part of the exponent stays above one.');
 if(n===7&&source.includes('9i'))return argand('Difference of two complex numbers',[knob('a',1,14,-14),knob('b',2,14,-14)],[-16,16,-16,16],
  ['A=(@0,9)','B=(-3,@1)','v=Vector(A,B)',vec('w',7,2)],[['Real difference','-3-@0'],['Imaginary difference','@1-9']],'Match the arrow from A to B with the target vector.');
 if([22,27,28].includes(n)){
  const p=trial(1,2,5),cmd=['A=(@0,@1)','B=(@0,-@1)'];
  if(n>22){p.push(knob('Third root',-3,5,-5));cmd.push('C=(@2,0)')}
  if(n===28){p.push(knob('Fourth root',3,5,-5));cmd.push('D=(@3,0)')}
  return argand('Conjugate pair and real coefficients',p,sym(6),cmd,[['Pair sum','2*@0'],['Pair product','@0^2+@1^2']],
   'Vary the imaginary part. When it reaches zero the two roots coincide on the real axis.',['s=Segment(A,B)']);
 }
 if(n===11)return [[2,-3,2],[1,1,3]].map(([a,b,k])=>argand('Raise to power '+k,trial(a,b,4),sym(k===2?15:5),
  ['Z=(@0,@1)','s=Vector((0,0),Z)'],k===2?polarRead('x(A)','y(A)'):polarRead('x(B)','y(B)'),'',
  ['A=(@0^2-@1^2,2*@0*@1)','p=Vector((0,0),A)',...(k===3?['B=(@0*x(A)-@1*y(A),@1*x(A)+@0*y(A))','q=Vector((0,0),B)']:[])]));
 if(n===15)return [graph('Compare two real recurrences',[knob('Index',4,12,1,1)],[-1,13,-1,25],
  ['s=Sequence((j,2*(j-1)),j,1,12)','t=Sequence((j,10*(1-2^(1-j))),j,1,12)','l: x=@0'],
  [['First recurrence','2*(@0-1)'],['Second recurrence','10*(1-2^(1-@0))']]),
  ...[[1,0],[0,1]].map(([x,y])=>({...first(4,'Question 1',''),params:trial(x,y,2),bounds:sym(x?6:2.3)}))];
 if(n===18)return quotient(12,-5,3,2);
 if(n===20)return [quotient(5,2,2,-1),argand('Equation with conjugate',trial(),sym(11),
  ['Z=(@0,@1)','A=(3*@0-3*@1,@0-3*@1)','B=(9,-1)'],
  [['Real residual','x(A)-9'],['Imaginary residual','y(A)+1']],'A is the left side and B is the target.',['C=(@0,-@1)','s=Segment(A,B)'])];
 if(n===37)return roots(label==='Question 7'?39:37);
 if(n>=31&&n<=41&&n!==39)return roots(n);
}
function circle(x,y,r,a=0,b=0){
 const v=1.25*Math.max(Math.abs(x)+r,Math.abs(y)+r,Math.abs(a),Math.abs(b));
 return argand('Explore a circle locus',[angle('Angle at centre',40)],sym(v),
  ['C=('+x+','+y+')','c=Circle(C,'+r+')','Z=(x(C)+'+r+'*cos(@0°),y(C)+'+r+'*sin(@0°))','O=(0,0)','s=Segment(O,Z)',...(a||b?['A=('+a+','+b+')','t=Segment(A,Z)']:[])],
  [['Modulus','Distance(Z,O)'],['Argument from '+(a||b?'A':'O')+' (radians)','atan2(y(Z)-('+b+'),x(Z)-('+a+'))']]);
}
function bisector(x,y,u,v){
 const r=Math.max(Math.abs(x),Math.abs(y),Math.abs(u),Math.abs(v))*1.4;
 return argand('Equidistant complex numbers',[knob('Distance along bisector',1,r,-r)],sym(r),
  ['A=('+x+','+y+')','B=('+u+','+v+')','M=Midpoint(A,B)','l=PerpendicularBisector(A,B)',
   'Z=(x(M)+@0*(y(B)-y(A))/Distance(A,B),y(M)+@0*(x(A)-x(B))/Distance(A,B))','s=Segment((0,0),Z)'],
  [['Real part','x(Z)'],['Imaginary part','y(Z)'],['Modulus','sqrt(x(Z)^2+y(Z)^2)']], '',
  ['a=Segment(A,Z)','b=Segment(B,Z)']);
}
function region(r,cmd,conditions,x,y){
 return argand('Test a point against every boundary',trial(x,y,r),sym(r*1.1),[...cmd,'Z=(@0,@1)'],
  conditions.map((expr,i)=>['Condition '+(i+1)+' met','If('+expr+',1,0)']),
  'Move Z to test the intersection. Each condition returns one when satisfied and zero otherwise. An argument is undefined at its vertex.');
}
function quotient(a,b,c,d){
 const r=1.3*Math.max(Math.hypot(a,b),Math.hypot(c,d),Math.hypot(a,b)/Math.hypot(c,d));
 return argand('Divide in Cartesian form',trial(c,d,r),sym(r),['A=('+[a,b]+')','B=(@0,@1)','s=Vector((0,0),A)','t=Vector((0,0),B)'],
  polarRead('x(Q)','y(Q)'),'Vary the nonzero denominator B.',['u=@0^2+@1^2','Q=((x(A)*@0+y(A)*@1)/u,(y(A)*@0-x(A)*@1)/u)','v=Vector((0,0),Q)']);
}
function loci(n,label){
 if(n===15&&label==='Question 1')return [[2,2],[0,3],[-3,4],[1,-Math.sqrt(3)],[-2,-5],[-20,0],[7,-24],[-5,5]].map(([a,b])=>{
  const r=Math.hypot(a,b)*1.3;
  return argand('Modulus and argument',trial(a,b,r),sym(r),['Z=(@0,@1)','s=Vector((0,0),Z)'],polarRead('@0','@1'),'',['c=Circle((0,0),Z)']);
 });
 if(n===15&&label==='Question 2')return [quotient(3,0,1,Math.sqrt(3)),quotient(1,0,2,-1),quotient(1,1,1,-1)];
 if(n===15&&label==='Question 3')return [[5,90],[.5,30],[6,150],[3,-120],[2*Math.SQRT2,-45],[4,390]].map(a=>power(...a));
 if(n===17)return label==='Question 5'?power(7,330):label==='Question 6'?power(5,-240):power(4,120);
 if(n===20&&label==='Question 4'){
  const variable=(a,b)=>argand('Subtract arguments',[theta()],sym(1.5),[point('A',1,a+'*@0'),point('B',1,b+'*@0'),'c=Circle((0,0),1)'],
   polarRead('x(Q)','y(Q)'),'',[point('Q',1,'('+a+'-'+b+')*@0'),'v=Vector((0,0),Q)']);
  return [variable(5,2),combine(Math.SQRT2,90,.5,45,true),combine(3,60,4,150,true),variable(-2,3)];
 }

 if(n===12)return argand('Direction of the vector sum',[knob('Modulus of z',1,9)],[-1,10,-1,12],
  ['W=(5*cos(18°),5*sin(18°))','Z=(@0*cos(72°),@0*sin(72°))','S=(x(W)+x(Z),y(W)+y(Z))','a=Vector((0,0),W)','b=Vector(W,S)','c=Ray((0,0),(cos(36°),sin(36°)))'],
  [['Argument of sum (radians)','atan2(y(S),x(S))'],['Target argument','pi/5']]);
 if(n===19)return combine(Math.SQRT2,15,2,150,true);
 const circles={22:[0,0,3],27:[5,3,3],28:[12,5,3],31:[4,3,8],32:[-2,2*Math.sqrt(3),2],35:[-6,-6,4,4,-2]};
 if(circles[n])return circle(...circles[n]);
 if(n===26||n===29)return bisector(3,0,0,-1);
 if(n===33)return bisector(3,0,0,6);
 if(n===34)return bisector(-3,-3,9,5);
 if(n===36)return region(7,['c=Circle((4,2),2)','l=PerpendicularBisector((4,0),(6,0))','a=Ray((2,2),(3,2))','b=Ray((2,2),(3,3))'],
  ['(@0-4)^2+(@1-2)^2≤4','@0<5','@0>2&&@1≥2&&@1≤@0'],4,3);
 if(n===38&&label==='Question 2')return region(6,['c=Circle((0,0),5)','l=PerpendicularBisector((0,0),(0,6))'],['@0^2+@1^2≤25','@1≤3'],3,2);
 if(n===38&&label==='Question 3')return region(3,['c=Circle((-1,1),1)','a=Ray((0,0),(1,0))','b=Ray((0,0),(-1,1))'],['(@0+1)^2+(@1-1)^2≤1','@1≥0&&@1≥-@0&&@0^2+@1^2>0'],-.5,1);
 if(n===39)return region(4,['c=Circle((0,0),3)','a=Ray((-3,0),(-2,1))','b=Ray((-3,0),(-4,0))'],['@0^2+@1^2≤9','@1≥0&&@1≥@0+3&&(@0+3)^2+@1^2>0'],-2,1);
 if(n===40)return region(9,['l=PerpendicularBisector((2,0),(6,8))','a=Ray((4,2),(5,2))','b=Ray((4,2),(4,3))'],['(@0-2)^2+@1^2≤(@0-6)^2+(@1-8)^2','@0≥4&&@1≥2&&(@0-4)^2+(@1-2)^2>0'],5,3);
 if(n===41)return region(11,['l=PerpendicularBisector((-10,0),(6,4*sqrt(2)))','c=Circle((-1,0),3)'],['(@0+10)^2+@1^2≤(@0-6)^2+(@1-4*sqrt(2))^2','(@0+1)^2+@1^2≤9'],-2,1);
}
const rad=(name,v)=>knob(name,v,1800,-1800,.1);
const point=(name,r,a)=>name+'=(('+r+')*cos('+a+'),('+r+')*sin('+a+'))';
function combine(r,a,s,b,divide=false){
 const t=divide?'@0/@2':'@0*@2',u=divide?'(@1-@3)°':'(@1+@3)°';
 return argand(divide?'Complex division':'Complex multiplication',[knob('First modulus',r,r*1.5,.1),rad('First angle (degrees)',a),knob('Second modulus',s,s*1.5,.1),rad('Second angle (degrees)',b)],
  sym(1.35*Math.max(r,s,divide?r/s:r*s)),[point('A','@0','@1°'),point('B','@2','@3°'),'a=Vector((0,0),A)','b=Vector((0,0),B)'],
  polarRead('x(Z)','y(Z)'),'Change the two moduli and arguments. Reveal Z for the result.',[point('Z',t,u),'zv=Vector((0,0),Z)']);
}
function power(r,a,n=1){
 const p=[knob('Modulus',r,Math.max(2,r*1.2),.5),rad('Angle (degrees)',a)];
 if(n<0)p.push(knob('n',-n,6,1,1));
 const z=n<0?point('Z','@0^(-@2)','-@2*@1°'):point('Z','@0','@1°');
 return argand(n<0?'Negative integer powers':'Principal argument',p,sym(1.25*Math.max(r,2)),
  [point('A','@0','@1°'),'a=Vector((0,0),A)','c=Circle((0,0),@0)'],polarRead('x(Z)','y(Z)'),
  'Read the principal argument in radians.',[z,'b=Vector((0,0),Z)']);
}
const theta=()=>knob('Angle (radians)',.65,Math.PI-.01,.01);
function series(n){
 const p=[theta()],start=n===43?1:0;
 if(n!==47)p.push(knob(n===46?'Last power':'n',n===48?4:7,n===48?7:16,1,1));
 const weight=n===46?'(1/3)^k':n===48?'nCr(@1,k)':'1';
 const sum=fn=>'Sum(Sequence('+weight+'*'+fn+'(k*@0),k,'+start+','+(n===47?'12':'@1')+'))';
 const r=n===46?1.7:n===48?18:14;
 return argand('Complex sum and its components',p,sym(r),[point('A',1,'@0'),'c=Circle((0,0),1)','Z=('+sum('cos')+','+sum('sin')+')','v=Vector((0,0),Z)'],
  [['Cosine sum','x(Z)'],['Sine sum','y(Z)'],...(n===46?[['Limiting real part','(9-3*cos(@0))/(10-6*cos(@0))'],['Limiting imaginary part','3*sin(@0)/(10-6*cos(@0))']]:[])],
  n===46?'Compare the finite partial sum with the limit.':'A has argument θ. Z is the sum through the given power.',
  ['a=Segment(Z,(x(Z),0))','b=Segment(Z,(0,y(Z)))']);
}
function second(n,label){
 if(n===9)return [[1,60],[4,180],[3*Math.SQRT2,45],[8,30],[3,-90],[1,150]].map(v=>power(...v));
 if(n===30||n===35){
  const trig=n===30?'sin':'cos',end=n===30?2*Math.PI:Math.PI;
  return graph('Compare third and fifth harmonics',[knob('Angle',.5,end)],[-.1,end+.1,-5.5,5.5],
   ['f(x)='+trig+'(5*x)','g(x)='+(n===30?'5':'-5')+'*'+trig+'(3*x)','P=(@0,f(@0))','Q=(@0,g(@0))'],
   [['Difference','f(@0)-g(@0)'],['Fifth power identity','16*'+trig+'(@0)^5-20*'+trig+'(@0)^3+5*'+trig+'(@0)']],
   'Look for equal heights in the specified half-open interval.',['s=Segment(P,Q)']);
 }
 if(n===44||n===49){
  const sum=fn=>'Sum(Sequence('+(n===49?'(-1/2)^k*':'')+fn+'(k*@0),k,'+(n===49?'0,20':'1,8')+'))';
  return argand(n===44?'Sum eight rotations':'Alternating complex series',[theta()],sym(n===44?9:2.5),
   ['Z=('+sum('cos')+','+sum('sin')+')','v=Vector((0,0),Z)'],
   n===44?[['P','x(Z)'],['Q','y(Z)'],['Ratio','y(Z)/x(Z)'],['Closed form ratio','tan(9*@0/2)']]:
   [['Partial C','x(Z)'],['Partial S','-y(Z)'],['Limiting C','(4+2*cos(@0))/(5+4*cos(@0))'],['Limiting S','2*sin(@0)/(5+4*cos(@0))']],
   n===44?'Z is the sum of the eight given unit vectors.':'Z represents C − iS through power 20.',
   n===44?[point('A','sin(4*@0)/sin(@0/2)','9*@0/2')]:['A=((4+2*cos(@0))/(5+4*cos(@0)),-2*sin(@0)/(5+4*cos(@0)))']);
 }

 if(n===2&&label==='Question 1'||n===11)return [combine(2,35,1.5,80),combine(2,35,1.5,80,true)];
 if(n===2&&label==='Question 4')return series(43);
 if(n===5||n===7)return argand('Euler’s formula',[angle('Angle',45)],sym(1.5),
  ['c=Circle((0,0),1)',point('A',1,'@0°'),point('B',1,'-@0°'),'v=Vector((0,0),A)','w=Vector((0,0),B)'],
  [['Average real part','(x(A)+x(B))/2'],['Average imaginary part','(y(A)+y(B))/2'],['Cosine','cos(@0°)']],'',['M=Midpoint(A,B)','s=Segment(A,B)']);
 if(n===10)return [power(1,16*180/13),power(4,17*180/5),power(5,-9*180/8)];
 if(n===12){
  if(label==='Question 1')return combine(3,75,4,15);
  if(label==='Question 2')return combine(2,12,3,-72);
  if(label==='Question 3')return combine(2,15,Math.SQRT2,150,true);
 }
 if(n===14)return argand('Add and subtract arguments',[theta()],sym(1.5),['c=Circle((0,0),1)',point('A',1,'9*@0'),point('B',1,'4*@0'),point('C',1,'7*@0')],
  polarRead('x(Z)','y(Z)'),'Compare the product of A and B divided by C with the angle 6θ.',[point('Z',1,'(9+4-7)*@0'),'v=Vector((0,0),Z)']);
 if(n===21&&label==='Question 1')return combine(1,5*9*180/17,1,-3*2*180/17,true);
 if(n===27)return power(1.2,30,-3);
 if([32,34,36].includes(n)){
  const [f,g,end]={
   32:['cos(x)^5','(cos(5*x)+5*cos(3*x)+10*cos(x))/16'],
   34:['sin(x)^4','(cos(4*x)-4*cos(2*x)+3)/8','pi/2'],
   36:['cos(x)^6','(cos(6*x)+6*cos(4*x)+15*cos(2*x)+10)/32','pi/6']
  }[n];
  return graph('Compare the power with its harmonics',[theta()],[-3.2,3.2,-1.4,1.4],['f(x)='+f,'P=(@0,f(@0))'],
   [['Power','f(@0)'],['Harmonic sum','g(@0)'],...(end?[['Integral','area']]:[])],'',['g(x)='+g,...(end?['area=Integral(f,0,'+end+')']:[])]);
 }
 if(n===42)return [[3,0,2],[4,1,4],[1,0,1/3]].map(([r,a,b])=>argand('Half-angle quotient',[theta()],sym(5),[point('A',r,a+'*@0'),'B=(cos('+b+'*@0)-1,sin('+b+'*@0))','a=Vector((0,0),A)','b=Vector((0,0),B)'],
  polarRead('x(Z)','y(Z)'),'A is the numerator. B is the denominator. The quotient is undefined when B is zero.',
  ['Z=((x(A)*x(B)+y(A)*y(B))/(x(B)^2+y(B)^2),(y(A)*x(B)-x(A)*y(B))/(x(B)^2+y(B)^2))','zv=Vector((0,0),Z)']));
 if([43,46,47,48].includes(n))return series(n);
 if(n===61)return argand('Equilateral triangle on an Argand diagram',[angle('Rotation step',75)],sym(2.6),['O=(0,0)','P=(sqrt(3),1)','c=Circle(O,2)','Q=Rotate(P,@0°,O)','R=Rotate(Q,@0°,O)','t=Polygon(P,Q,R)'],
  [['Real part of Q','x(Q)'],['Imaginary part of Q','y(Q)'],['Real part of R','x(R)'],['Imaginary part of R','y(R)'],['Area','Area(t)']],'Adjust the rotation step until all three sides are equal.');
}
export function complex(group,n,label,source){
 if(group==='a1')return first(n,label,source);
 if(group==='a2')return loci(n,label);
 return second(n,label);
}
