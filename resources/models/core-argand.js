import {model,knob,sym} from './dynamics-tools.js';

const argand=(...args)=>({...model(...args),axes:true});
const rt=Math.sqrt,pi=Math.PI;
const xy=(a,b,r)=>[knob('Real part',a,r,-r,.01),knob('Imaginary part',b,r,-r,.01)];
const plot=['Z=(@0,@1)','v=Vector((0,0),Z)'];
const measures=(z,prefix='')=>[[prefix+'Real part','x('+z+')'],[prefix+'Imaginary part','y('+z+')'],
 [prefix+'Modulus','Distance((0,0),'+z+')'],[prefix+'Argument in radians','atan2(y('+z+'),x('+z+'))']];
function given(a,b){
 const r=Math.max(2,Math.hypot(a,b)*1.3);
 return argand('Cartesian and polar form',xy(a,b,r),sym(r),plot,measures('Z'),
  'Read the modulus and principal argument of Z. The argument of zero is undefined.',['c=Circle((0,0),Z)','s=Segment(Z,(@0,0))']);
}
function image(desc,a,b,x,y,r,extra=[],read=[]){
 return argand(desc,xy(a,b,Math.max(2,Math.hypot(a,b)*1.3)),sym(r),[...plot,...extra],[...measures('W'),...read],
  'Change Z and compare the components of the result W.',['W=('+x+','+y+')','w=Vector((0,0),W)']);
}
function conjugate(a,b,quadratic=false){
 const m=given(a,b);
 m.desc=quadratic?'Quadratic from a non-real root':'Sum and product with the conjugate';
 m.features=['C=(@0,-@1)','s=Segment(Z,C)'];
 m.readouts=[['Conjugate real part','x(C)'],['Conjugate imaginary part','y(C)'],['Sum','2*@0'],['Product','@0^2+@1^2']];
 if(quadratic)m.readouts.push(['Linear coefficient','-2*@0'],['Constant term','@0^2+@1^2']);
 m.note=quadratic?'For a non-real root of a real monic quadratic, compare the reflected pair with its coefficients.':'Reflect Z in the real axis and compare the sum and product.';
 return m;
}
function power(a,b,n,variable=false){
 const r=Math.hypot(a,b),scale=Math.max(r,Math.pow(r,n),1)*1.3;
 const m=given(a,b);
 m.desc='Complex power '+n;
 m.bounds=sym(scale);
 m.params.push(knob('Exponent',n,Math.max(16,n),variable?-12:1,1));
 m.features=['W=((@0^2+@1^2)^(@2/2)*cos(@2*atan2(@1,@0)),(@0^2+@1^2)^(@2/2)*sin(@2*atan2(@1,@0)))','w=Vector((0,0),W)'];
 m.readouts=[...measures('Z','Base '),...measures('W','Power ')];
 m.note='Compare the moduli and arguments of Z and its integer power W. Use a nonzero base for negative exponents.';
 return m;
}
function squareEquation(h,k){
 const r=Math.max(Math.abs(h),Math.sqrt(k))*1.6;
 return argand('Square about a real centre',xy(h,1,r),sym(r),[...plot,'H=('+h+',0)'],
  [['Real residual','(@0-('+h+'))^2-@1^2+'+k],['Imaginary residual','2*(@0-('+h+'))*@1']],
  'Test the real and imaginary parts after completing the square. Both residuals must be zero.',
  ['A=('+h+',sqrt('+k+'))','B=('+h+',-sqrt('+k+'))','s=Segment(A,B)']);
}
function quartic(n,q){
 const [x,y,c,d,e,f,more]=n===29?[3,1,-1.5,-19.5,60,-25,['A=(3,-1)','B=(.5,0)','C=(-5,0)']]:
  n===30?[0,1,-2,21,-8,68,['A=(0,2)','B=(0,-2)','C=(1,4)','D=(1,-4)']]:
  q===9?[1,1,0,0,0,-16,['A=(2,0)','B=(-2,0)','C=(0,2)','D=(0,-2)']]:
  [2,1,-12,31,108,-360,['A=(3,0)','B=(-3,0)','C=(6,2)','D=(6,-2)']];
 const re='@0^4-6*@0^2*@1^2+@1^4+('+c+')*(@0^3-3*@0*@1^2)+('+d+')*(@0^2-@1^2)+('+e+')*@0+('+f+')';
 const im='4*@0^3*@1-4*@0*@1^3+('+c+')*(3*@0^2*@1-@1^3)+2*('+d+')*@0*@1+('+e+')*@1';
 return argand('Test all four roots',xy(x,y,8),sym(8),plot,[['Real residual',re],['Imaginary residual',im]],
  'Move Z to make both residuals zero. The residuals use the monic form of the given polynomial.',more);
}
function arithmetic(n,q){
 switch(n){
 case 5:return [36,4,7].map(v=>argand('Square root of −'+v,[knob('Radicand',-v,0,-40)],sym(7),['O=(0,0)','l: x=0'],
  [['Principal imaginary component','sqrt(-@0)'],['Square','-y(A)^2']],'Use the principal square root.',['A=(0,sqrt(-@0))','s=Vector(O,A)']))
  .concat([image('Add 4 + i',2,3,'@0+4','@1+1',8,['A=(4,1)']),image('Subtract three copies from i',2,-1,'-3*@0','1-3*@1',8,['A=(0,1)']),image('Divide by two',10,4,'@0/2','@1/2',12)]);
 case 6:return [squareEquation(0,25),squareEquation(-1.5,2.75)];
 case 7:if(q===4)return [image('Divide by √2',4,-2,'@0/sqrt(2)','@1/sqrt(2)',6),image('Divide by 1 + √3',2,-6,'@0/(1+sqrt(3))','@1/(1+sqrt(3))',8)];break;
 case 8:if(q===7)return [['Difference','@0-7','@1+3'],['Four times the second number','4*x(A)','4*y(A)'],['Linear combination','2*@0+5*x(A)','2*@1+5*y(A)']].map(([name,x,y],i)=>image(name,4,1,x,y,[9,32,48][i],['A=(7,-3)']));
  return argand('Sum and difference of a conjugate pair',xy(2,3,4),sym(9),[...plot,'C=(@0,-@1)'],[['Sum, real','x(S)'],['Sum, imaginary','y(S)'],['Difference, real','x(D)'],['Difference, imaginary','y(D)']],'',['S=(2*@0,0)','D=(0,2*@1)']);
 case 9:if(q===2)return [squareEquation(3,7),squareEquation(7,12),squareEquation(-1,9/16)];
  return argand('Real or conjugate roots',[knob('Linear coefficient',2,10,-10)],sym(11),['Z=(-@0/2,0)'],[['Discriminant','@0^2-44']],
   'Vary the linear coefficient. Watch where the two roots meet on the real axis.',
   ['A=((-@0+sqrt((@0^2-44+abs(@0^2-44))/2))/2,sqrt((44-@0^2+abs(@0^2-44))/2)/2)','B=(-@0-x(A),-y(A))']);
 case 10:if(q===1)return image('Multiply by 3 − 2i',2,3,'3*@0+2*@1','3*@1-2*@0',15,['A=(3,-2)']);
  if(q===2)return power(5,-3,2);
  return [power(0,1,3),power(0,1,4),power(0,1,101),power(0,3,5)];
 case 12:return argand('Match the complex product',[knob('a',1,50,-50,.1),knob('b',1,20,-20,.1)],sym(50),['A=(@0,3)','B=(1,@1)','T=(25,-39)','P=(@0-3*@1,3+@0*@1)'],
  [['Real residual','x(P)-25'],['Imaginary residual','y(P)+39']],'Find two pairs of values bringing P to T.',['s=Segment(P,T)']);
 case 13:return power(1,1,6);
 case 14:if(q===7)return [[0,2],[3,-6]].map(([a,b])=>image('Evaluate the quadratic',a,b,'2*(@0^2-@1^2)-@0+8','4*@0*@1-@1',b===2?4:90));
  return argand('Test the proposed root',xy(1,-4,6),sym(7),plot,[['Real residual','@0^2-@1^2-2*@0+17'],['Imaginary residual','2*@0*@1-2*@1']]);
 case 16:return [argand('Two real surd conjugates',[knob('Radicand',2,9)],[-1,7,-2,2],['A=(3+sqrt(@0),0)','B=(3-sqrt(@0),0)'],[['Sum','x(A)+x(B)'],['Product','x(A)*x(B)']]),conjugate(3,2)];
 case 17:return image('Divide by 2 − 3i',5,4,'(2*@0-3*@1)/13','(3*@0+2*@1)/13',7,['A=(2,-3)']);
 case 19:if(q===2)return [[6,-3],[10,5],[.75,.25],[rt(5),-3*rt(5)]].map(v=>conjugate(...v));
  return image('Square and divide by 1 + i',3,-4,'(@0^2-@1^2+2*@0*@1)/2','(2*@0*@1-@0^2+@1^2)/2',20,['A=(1,1)']);
 case 21:return conjugate(3,4,true);
 case 23:return conjugate(7,2,true);
 case 24:return conjugate(2,-4,true);
 case 25:return q===3?conjugate(2,3,true):conjugate(5,-1,true);
 case 26:return q===5?conjugate(-5,4,true):conjugate(1,2,true);
 case 29:case 30:case 39:return quartic(n,q);
 }
}
function plane(n,q){
 switch(n){
 case 5:return given(4,3);
 case 6:return given(...[[5,12],[-1,1],[0,-2],[-1,-3]][q-1]);
 case 7:return power(2,-3,2);
 case 8:return q===3?given(-40,-9):power(3,4,2);
 case 9:if(q===5)return image('Divide by 1 + i',4,6,'(@0+@1)/2','(@1-@0)/2',8,['A=(1,1)']);
  return image('Divide 26 by Z and square',2,-3,'26*@0/(@0^2+@1^2)','-26*@1/(@0^2+@1^2)',10,[],[
   ['Square, real','x(W)^2-y(W)^2'],['Square, imaginary','2*x(W)*y(W)'],['Argument of square','atan2(2*x(W)*y(W),x(W)^2-y(W)^2)']]);
 case 10:return argand('Multiply Z by the ratio of A and B',xy(1,2,10),sym(11),
  [...plot,'A=(4,2)','B=(2,4)','W=((4*@0+3*@1)/5,(4*@1-3*@0)/5)','T=(21/5,-22/5)'],
  [['Modulus of sum','sqrt((x(A)+x(B))^2+(y(A)+y(B))^2)'],...measures('W'),['Distance from target','Distance(W,T)']],
  'Z is the third number. Match W to T.',['S=(6,6)','s=Segment(W,T)']);
 case 11:if(q===9)return argand('Direction of the shifted point',[knob('λ',0,10,-10,.05)],sym(18),['W=(6,3)','P=(@0+6,8)','l=Ray((0,0),(1,1))'],
  [...measures('W'),['Argument of shifted point','atan2(y(P),x(P))']],'Compare the shifted point with the ray at π/4.');
  return argand('Direction of a complex sum',[knob('k',.5,3,-3,.001)],sym(12),['W=(@0,1)','Z=(-4,5*@0)','S=(@0-4,1+5*@0)','l=Ray((0,0),(-1,sqrt(3)))'],
   [['Argument of sum','atan2(y(S),x(S))'],['Target','2*pi/3']],'Bring the sum onto the ray.');
 case 13:return given(3,2);
 case 14:return q===1?given(-rt(3),1):given(-1,-rt(3));
 case 21:return [given(-9,3*rt(3)),given(rt(3)*Math.cos(7*pi/12),rt(3)*Math.sin(7*pi/12)),
  image('Product with w',-9,3*rt(3),'@0*x(A)-@1*y(A)','@0*y(A)+@1*x(A)',21,['A=(sqrt(3)*cos(7*pi/12),sqrt(3)*sin(7*pi/12))']),
  image('Divide by w',-9,3*rt(3),'(@0*x(A)+@1*y(A))/3','(@1*x(A)-@0*y(A))/3',12,['A=(sqrt(3)*cos(7*pi/12),sqrt(3)*sin(7*pi/12))'])];
 case 23:return argand('Circle about a complex point',[knob('a',2,3,-3),knob('b',-1,3,-3),knob('Radius',2,4,.1),knob('Angle',1,2*pi)],sym(8),
  ['C=(@0,@1)','c=Circle(C,@2)','Z=(@0+@2*cos(@3),@1+@2*sin(@3))','s=Segment(C,Z)'],[['Distance from C','Distance(C,Z)']]);
 }
}
export function argandTasks(group,n,label,suffix){
 const q=Number(label.match(/^Question (\d+)/)?.[1]);
 if(group==='a1')return arithmetic(n,q);
 if(group==='b1')return second(n,q,suffix);
 if(group==='a2')return plane(n,q);
 if(group==='a4'&&n===18)return argand('Third root and missing coefficient',xy(3,-1,5),sym(6),plot,
  [['Sum of roots','2*@0+x(R)'],['Pair products','@0^2+@1^2+2*@0*x(R)'],['Value of k','2*(@0^2+@1^2)*x(R)']],
  'Use the sum of the three roots to locate the real root. Compare the pair products with the given linear coefficient.',
  ['C=(@0,-@1)','R=(5-2*@0,0)']);
 if(group==='a4'&&n===48)return argand('Centroid of equally spaced roots',[knob('Degree',4,12,2,1),knob('Modulus',2,4,.1),knob('Argument',1,pi,-pi)],sym(5),
  ['L=Sequence((@1^(1/@0)*cos((@2+2*pi*j)/@0),@1^(1/@0)*sin((@2+2*pi*j)/@0)),j,0,@0-1)'],
  [['Real mean','x(G)'],['Imaginary mean','y(G)']],'Compare the centroid with the origin.',
  ['G=(Sum(Sequence(@1^(1/@0)*cos((@2+2*pi*j)/@0),j,0,@0-1))/@0,Sum(Sequence(@1^(1/@0)*sin((@2+2*pi*j)/@0),j,0,@0-1))/@0)']);
}

// Extracting roots uses the argument of the supplied complex number, with
// integer branches added before division. No control represents the unit i.
function rootsOf(a,b,k,{shift=0,exponent=1,excludeOne=false,midpoints=false}={}){
 const r=Math.hypot(a,b),v=Math.pow(r,exponent/k),names='ABCDEFGH';
 const params=xy(a,b,Math.max(r*1.4,2));
 const start=excludeOne?1:0;
 const features=['c=Circle(('+shift+',0),(@0^2+@1^2)^('+exponent+'/'+2*k+'))'];
 const entries=[];
 const read=[['Given modulus','sqrt(@0^2+@1^2)'],['Given argument','atan2(@1,@0)'],['Circle radius','(@0^2+@1^2)^('+exponent+'/'+2*k+')']];
 for(let j=start;j<k;j++){
  const angle='('+exponent+'*atan2(@1,@0)+2*pi*'+j+')/'+k;
  const radius='(@0^2+@1^2)^('+exponent+'/'+2*k+')';
  features.push(names[j]+'=('+shift+'+'+radius+'*cos('+angle+'),'+radius+'*sin('+angle+'))');
  entries.push(names[j]);
 }
 if(entries.length>2)features.push('p=Polyline('+entries.join(',')+(excludeOne?'':','+entries[0])+')');
 read.push(['Argument of '+entries[0],'atan2(y('+entries[0]+'),x('+entries[0]+'))']);
 if(midpoints){
  features.push('M=Midpoint(A,B)','N=Midpoint(B,C)','P=Midpoint(C,D)','Q=Midpoint(D,A)','s=Polyline(M,N,P,Q,M)');
  read.push(['Fourth power of M, real','x(M)^4-6*x(M)^2*y(M)^2+y(M)^4'],['Fourth power of M, imaginary','4*x(M)*y(M)*(x(M)^2-y(M)^2)']);
 }
 return argand('Complex roots of degree '+k,params,sym(1.3*(v+Math.abs(shift))),['O=(0,0)','u=Vector(O,(@0/sqrt(@0^2+@1^2),@1/sqrt(@0^2+@1^2)))'],
  read,'The unit arrow shows the direction of the supplied nonzero number. Reveal the roots and compare successive arguments.',features);
}
const cis=(r,t)=>[r*Math.cos(t),r*Math.sin(t)];
const theta=()=>knob('Angle (radians)',.7,pi,-pi,.01);
function second(n,q,suffix){
 switch(n){
 case 3:return given(2,1);
 case 4:return [[-1,0],[0,1],[1,1],[-rt(3),1]].map(v=>given(...v));
 case 6:return [[-1,0],[2,-3],cis(rt(2),pi/10),[-1,1],cis(2,3*pi/5)].map(v=>given(...v));
 case 8:return [[-3,0],[0,6],[-2*rt(3),-2]].map(v=>given(...v));
 case 13:return [given(5*rt(3),-5),image('Divide w by Z',5*rt(3),-5,'(x(A)*@0+y(A)*@1)/(@0^2+@1^2)','(y(A)*@0-x(A)*@1)/(@0^2+@1^2)',11,['A=(sqrt(2),sqrt(2))'])];
 case 15:return argand('Imaginary quotient with fixed modulus',[theta(),knob('Trial modulus',1,4,.05,.01)],sym(5),['Z=(1,sqrt(3))','W=(@1*cos(@0),@1*sin(@0))','Q=((-2*cos(@0)+2*sqrt(3)*sin(@0))/@1,(2*cos(@0)+2*sqrt(3)*sin(@0))/@1)'],
  [['Real part of quotient','x(Q)'],['Modulus of quotient','Distance((0,0),Q)'],['Target modulus','Distance((0,0),Z)']],
  'Change W until the quotient Q lies on the imaginary axis and has the required modulus.',['c=Circle((0,0),Z)']);
 case 16:return [power(1,1,2),power(1,1,16)];
 case 18:case 19:case 20:return power(1,.5,3,n===18);
 case 21:if(q===2)return power(1,rt(3),7);break;
 case 22:return power(-8,8*rt(3),3);
 case 23:{
  const m=power(3,rt(3),5);
  m.readouts.push(['Coefficient of i√3','y(W)/sqrt(3)']);
  return m;
 }
 case 24:return suffix==='-q7'?power(...cis(rt(3),-3*pi/4),6):power(rt(3),1,4);
 case 25:return argand('Powers of a quotient',[knob('Exponent',1,12,1,1)],sym(2.4),['A=(1,sqrt(3))','B=(1,-sqrt(3))','c=Circle((0,0),1)'],
  [...measures('Q','Quotient '),...measures('W','Power ')],'Compare the first positive power on the positive real axis.',
  ['Q=((x(A)*x(B)+y(A)*y(B))/4,(y(A)*x(B)-x(A)*y(B))/4)','W=(cos(@0*atan2(y(Q),x(Q))),sin(@0*atan2(y(Q),x(Q))))']);
 case 26:{
  const m=power(1,.5,3,true);
  m.desc='Powers of a conjugate pair';
  m.commands=[...m.commands,'C=(@0,-@1)'];
  m.features.push('P=(x(W),-y(W))','S=(x(P)+x(W),y(P)+y(W))');
  m.readouts.push(['Real part of sum','x(S)'],['Imaginary part of sum','y(S)']);
  return m;
 }
 case 31:return argand('A unit number and its reciprocal',[theta()],sym(2.5),
  ['c=Circle((0,0),1)','Z=(cos(@0),sin(@0))','W=(cos(@0),-sin(@0))'],
  [['Real sum','x(S)'],['Imaginary sum','y(S)'],['Real difference','x(D)'],['Imaginary difference','y(D)']],'',
  ['S=(x(Z)+x(W),y(Z)+y(W))','D=(x(Z)-x(W),y(Z)-y(W))']);
 case 40:return argand('Complex geometric series',[theta(),knob('Ratio modulus',.7,1.15,.1),knob('Terms',8,16,1,1),knob('First term, real',1,2,-2),knob('First term, imaginary',.5,2,-2)],sym(6),
  ['Z=(@1*cos(@0),@1*sin(@0))','W=(@3,@4)','c=Circle((0,0),1)'],[...measures('S','Sum '),['Ratio modulus','@1']],
  'Compare the partial sums as the modulus of the common ratio approaches one.',
  ['S=(Sum(Sequence(@1^j*(@3*cos(j*@0)-@4*sin(j*@0)),j,0,@2-1)),Sum(Sequence(@1^j*(@3*sin(j*@0)+@4*cos(j*@0)),j,0,@2-1)))']);
 case 41:return argand('Sum rotations through π/n',[knob('n',5,16,1,1)],[-1.5,4,-1.5,12],
  ['Z=(cos(pi/@0),sin(pi/@0))','c=Circle((0,0),1)'],[['Real sum','x(S)'],['Imaginary sum','y(S)'],['Cotangent','cos(pi/(2*@0))/sin(pi/(2*@0))']],
  'Include the initial term one and stop at power n − 1.',['S=(Sum(Sequence(cos(j*pi/@0),j,0,@0-1)),Sum(Sequence(sin(j*pi/@0),j,0,@0-1)))']);
 case 50:return rootsOf(1,0,3);
 case 51:return argand('Roots of unity',[knob('Degree n',4,16,2,1)],sym(1.5),['c=Circle((0,0),1)','A=(1,0)'],
  [['Real sum','x(S)'],['Imaginary sum','y(S)']],'Vary the degree and compare the sum of the roots.',
  ['L=Sequence((cos(2*pi*j/@0),sin(2*pi*j/@0)),j,0,@0-1)','S=(Sum(Sequence(cos(2*pi*j/@0),j,0,@0-1)),Sum(Sequence(sin(2*pi*j/@0),j,0,@0-1)))']);
 case 52:return rootsOf(2,2*rt(3),4);
 case 53:return rootsOf(-2,2*rt(3),4);
 case 54:return rootsOf(-1,0,3,{shift:-1});
 case 55:return rootsOf(-2,-2*rt(3),4);
 case 56:return rootsOf(2,-2*rt(3),4);
 case 57:return rootsOf(rt(6),rt(2),3,{exponent:4});
 case 58:return rootsOf(1,0,8,{excludeOne:true});
 case 59:return [rootsOf(1,0,6),argand('Transfer the nontrivial roots',[knob('Branch k',1,5,1,1)],sym(1.6),['c=Circle((0,0),1)','U=(cos(2*pi*@0/6),sin(2*pi*@0/6))'],
  measures('Z'),'Use the ratio (z + 1)/z. The root 1 is excluded.',['Z=((x(U)-1)/((x(U)-1)^2+y(U)^2),-y(U)/((x(U)-1)^2+y(U)^2))'])];
 case 62:return argand('Equilateral triangles on OA',xy(rt(3),-rt(3),3),sym(4),['O=(0,0)','A=(@0,@1)','s=Segment(O,A)'],
  [...measures('B','First '),...measures('C','Second ')],'Compare the two possible orientations.',
  ['B=Rotate(A,60°,O)','C=Rotate(A,-60°,O)','p=Polyline(O,B,A,C,O)']);
 case 63:return rootsOf(0,-12,4,{midpoints:true});
 }
}
