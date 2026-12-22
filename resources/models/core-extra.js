import {model,graph,knob,angle,sym} from './dynamics-tools.js';
const plane=(...args)=>({...model(...args),axes:true});
const variable=(name,v=1,r=4)=>knob(name,v,r,-r,.05);
const xy=()=>[variable('x',2),variable('y',1)];
const coords=p=>[['x of '+p,'x('+p+')'],['y of '+p,'y('+p+')']];
function discs(outer,inner,start,end,bounds){
 const sq='('+outer+')^2-('+inner+')^2';
 return plane('Cross-sections about the x-axis',[knob('Slice x',(start+end)/2,end,start)],bounds,
  ['f(x)='+outer,'g(x)='+inner,'l: x='+start,'m: x='+end,'P=(@0,f(@0))','Q=(@0,g(@0))','s=Segment(P,Q)'],
  [['Outer radius','y(P)'],['Inner radius','y(Q)'],['Slice area','pi*h(@0)'],['Volume','pi*Integral(h,'+start+','+end+')']],
  'The slice runs between the two radii. The reflected boundaries show the lower profile on rotation.',
  ['a(x)=-f(x)','b(x)=-g(x)','d=Segment((@0,-y(P)),(@0,-y(Q)))','h(x)='+sq]);
}
function volumes(n,t){
 if(n===8)return t.includes('sqrt')?discs('3-x^(1/3)','0',1,8,[-1,9,-3,4]):discs('5+4*x-x^2','0',0,5,[-2,7,-10,10]);
 if(n===11)return discs('sqrt((x^3+2*x-3)/5)','0',1,4,[-1,6,-5,5]);
 if(n===29)return discs('x^(1/3)','x',0,1,[-.2,1.3,-1.2,1.2]);
 if(n===34)return plane('Cylinder with a hemispherical cavity',[knob('Slice height',1,3)],[-4,4,-1,4],
  ['p=Polyline((-2,0),(-3,0),(-3,3),(3,3),(3,0),(2,0))','c=Curve(2*cos(t),2*sin(t),t,0,pi)','A=(sqrt((4-@0^2+abs(4-@0^2))/2),@0)','s=Segment(A,(3,@0))','t=Segment((-x(A),@0),(-3,@0))'],
  [['Inner radius','x(A)'],['Slice area','pi*(9-x(A)^2)'],['Volume','pi*(27-4*2+2^3/3)']],'The cavity extends as far as y = 2.');
}
function transforms(n,t,suffix){
 if(n===12||n===30){
  const both=n===12,rotation=t.includes('90')&&!both;
  const steps=both?[['Reflection in y = x','@1,@0','0,1','1,0'],['Rotation by 270°','@1,-@0','0,-1','1,0']]:
   rotation?[['Rotate then reflect','-@1,@0','1,0','0,-1','@0,-@1']]:[['Reflect then stretch','@1,@0','0,1','4,0','4*@1,@0']];
  return steps.map(([desc,b,u,v,c])=>plane(desc,xy(),sym(both?5:9),['O=(0,0)','A=(@0,@1)','a=Vector(O,A)',...(desc.startsWith('Rotation')?[]:['l: y=x'])],
   [...coords('U'),...coords('V'),...coords(c?'C':'B')],'U and V are the final images of the unit basis vectors.',
   ['B=('+b+')','s=Segment(A,B)',...(c?['C=('+c+')','j=Segment(B,C)']:[]),'U=('+u+')','V=('+v+')','u=Vector(O,U)','v=Vector(O,V)']));
 }
 if(n===14)return [
  plane('Invariant lines under reflection',[variable('Intercept',2),variable('x',3)],sym(7),['l: y=x','m: y=-x+@0','A=(@1,-@1+@0)','P=(@1,@1)'],
   [['Image distance from line','Distance(B,m)'],['Point displacement','Distance(A,B)']],'',['B=(y(A),x(A))','s=Segment(A,B)']),
  plane('Invariant lines under rotation',[angle('Angle',180),variable('Gradient',.5)],sym(5),['O=(0,0)','A=(1,@1)','l=Line(O,A)'],
   [['Deviation from line','Distance(B,l)']],'',['B=Rotate(A,@0°,O)','m=Line(O,B)'])];
 if(n===26&&suffix==='-11'){
  // Only the area is specified. Use a variable pentagon of area 12.
  const vertices=['0,0','4,0','4,2','@0,4','0,2'];
  return plane('Area under a linear map',[knob('Top vertex x',2,3.9,.1)],[-8,8,-11,6],
   [...vertices.map((v,i)=>'A'+i+'=('+v+')'),'p=Polygon(A0,A1,A2,A3,A4)'],
   [['Original area','Area(p)'],['Determinant','(-1)*(-1)-sqrt(2)*(-sqrt(2))'],['Image area','Area(q)']],
   'The pentagon has the given area. Vary its shape while preserving that area.',
   [...vertices.map((_,i)=>'B'+i+'=(-x(A'+i+')+sqrt(2)*y(A'+i+'),-sqrt(2)*x(A'+i+')-y(A'+i+'))'),'q=Polygon(B0,B1,B2,B3,B4)']);
 }
 if(n===43&&t.includes('x=0'))return plane('Successive plane reflections',[...xy(),variable('z',3)],sym(5),
  ['P=(@0,@1)','l: x=0','m: y=0'],[...coords('Q'),['z of Q','@2'],...coords('R'),['z of R','@2']],
  'Plan view. Both reflections leave height z unchanged. Q follows the first reflection and R follows the second.',
  ['Q=(-@0,@1)','R=(-@0,-@1)','s=Polyline(P,Q,R)']);
}
export function extra(group,n,label,t,suffix){
 const direct=sums(group,n)||moreCalculus(group,n);if(direct)return direct;
 if(group==='a4'&&n===28)return plane('Pair of real roots and conjugates',[variable('First real root',-2),variable('Second real root',1)],sym(5),
  ['G=(3,1)','D=(3,-1)','A=(@0,0)','B=(@1,0)'],
  [['Sum condition','4*(@0+@1)+5'],['Product condition','4*@0*@1-1'],['Quadratic coefficient','4*(10+6*(@0+@1)+@0*@1)'],['Linear coefficient','4*(-10*(@0+@1)-6*@0*@1)']],
  'The given conjugate pair contributes the factor x² − 6x + 10. Test both remaining coefficients.');
 if(group==='a5')return volumes(n,t)||revolving(n);
 if(group==='b4'&&n!==7)return parametric(n);
 if(group==='a7')return transforms(n,t,suffix);
 if(group==='b1'&&n===64&&t.includes('hexagon'))return plane('Hexagon in the Argand plane',[angle('Additional rotation',0)],sym(14),
  ['O=(0,0)','P=Rotate((8,8),@0°,O)','k=Circle(O,P)'],[...'ABCDE'].flatMap(coords),'Read horizontal coordinates as real parts and vertical coordinates as imaginary parts.',
  [...[...'ABCDE'].map((p,i)=>p+'=Rotate(P,'+(60*(i+1))+'°,O)'),'h=Polygon(P,A,B,C,D,E)']);
 if(group==='b2'&&n===22)return graph('Derivatives at the origin',[...'abcd'].map((p,i)=>variable(p,[1,2,1,-1][i])),[-3,3,-8,8],
  ['f(x)=@0+@1*x+@2*x^2+@3*x^3','P=(0,f(0))'],[['Value','f(0)'],['First derivative','g(0)'],['Second derivative','h(0)'],['Third derivative','6*@3']],'',
  ['g(x)=@1+2*@2*x+3*@3*x^2','h(x)=2*@2+6*@3*x','Q=(0,g(0))','R=(0,h(0))']);
 if(group==='b2'&&n===23)return graph('Arctangent near the origin',[variable('Input',1,1)],[-1.1,1.1,-1.1,1.1],
  ['f(x)=atan(x)','g(x)=x-x^3/3+x^5/5','P=(@0,f(@0))','Q=(@0,g(@0))'],[['Arctangent','f(@0)'],['First three terms','g(@0)'],['Error','f(@0)-g(@0)']]);
 if(group==='b3'&&n===17)return graph('Cooling over 800 seconds',[knob('Final temperature reading',32,80,0,.5)],[-40,850,-2,90],
  ['A=(0,80)','B=(800,@0)','s=Segment(A,B)'],[['Average gradient','(@0-80)/800'],['Rate of decrease','(80-@0)/800']],
  'Read the endpoint from the source graph. The segment is the secant between the readings.');
 if(group==='b4'&&n===7)return discs('sqrt((4*x+3)/((x+2)*(2*x-1)))','0',1,4,[-.2,5,-2,2]);
}

function vertical(radius,lo,hi,bounds,inner='0',custom=[]){
 const point=s=>s.replaceAll(/\bt\b/g,'@0'),sq='('+radius+')^2-('+inner+')^2';
 const curve=(s,r)=>'Curve('+s+'('+r+'),t,t,'+lo+','+hi+')';
 return graph('Cross-sections about the y-axis',[knob('Slice height',(lo+hi)/2,hi,lo)],bounds,
  ['f='+curve('',radius),'l: y='+lo,'m: y='+hi,'P=('+point(radius)+',@0)','Q=('+point(inner)+',@0)','s=Segment(P,Q)',...(inner==='0'?[]:['j='+curve('',inner)])],
  [['Outer radius','x(P)'],['Inner radius','x(Q)'],['Slice area','pi*h(@0)'],['Volume','pi*Integral(h,'+lo+','+hi+')'],...custom],
  'The height is the integration variable. The horizontal segment joins the inner and outer radii.',
  ['g='+curve('-',radius),...(inner==='0'?[]:['k='+curve('-',inner)]), 'h(x)='+sq.replaceAll(/\bt\b/g,'x')]);
}
function revolving(n){
 if(n===12)return plane('Move the lower limit',[knob('a',1,1.99,.01,.01)],[-.5,2.5,-2.5,2.5],
  ['f(x)=x*sqrt(4-x^2)','l: x=@0','P=(@0,f(@0))','s=Segment(P,(@0,0))'],
  [['Volume','pi*Integral(h,@0,2)'],['Target','657*pi/160']],'',['g(x)=-f(x)','h(x)=4*x^2-x^4']);
 if(n===17)return [vertical('t/2+1',2,5,[-4,4,0,6]),vertical('t^2/4',0,1,[-.3,.3,-.1,1.1]),
  vertical('1/t',1,3,[-1.3,1.3,0,4]),vertical('sqrt((t+4)/2)',46,238,[-12,12,0,260])];
 if(n===21)return vertical('sqrt((t-5)/2)',5,10,[-2,2,4,11]);
 if(n===22)return vertical('1+sqrt(t)',1,9,[-5,5,0,10]);
 if(n===35)return vertical('sqrt(25-5*t)',0,5,[-6,6,-1,6],'((4-t+abs(4-t))/2)');
 if(n===36)return discs('4*(x-1)/3','sqrt((x^3-4*x+abs(x^3-4*x))/12)',1,4,[0,5,-5,5]);
 if(n===37)return discs('4-x^2','x^(1/3)',0,1,[-.5,2,-4.5,4.5]);
 if(n===38)return discs('sqrt(11-x^2)','x^2+1',-Math.SQRT2,Math.SQRT2,[-4,4,-4,4]);
 if(n===45)return vertical('(50*t)^(1/3)',0,18,[-11,11,-1,19],'0',
  [['Diameter','2*900^(1/3)'],['Paddle area','Integral((50*x)^(1/3),0,12)'],['Paddle sweep volume','pi*Integral(h,0,12)'],['Swept fraction','(12/18)^(5/3)']]);
}
function parametric(n){
 if(n===9)return discs('x*exp(-x)','x/4',0,Math.log(4),[-.2,2,-.55,.55]);
 if(n===17)return [graph('Fifth sine power',[knob('Angle',1,Math.PI)],[-.1,3.3,-.1,1.1],
  ['f(x)=sin(x)^5','P=(@0,f(@0))'],[['Power','f(@0)'],['Harmonic sum','g(@0)']],'',['g(x)=(10*sin(x)-5*sin(3*x)+sin(5*x))/16']),
  vertical('sin(t)^2*sqrt(abs(sin(t)))',Math.PI/4,Math.PI,[-1.2,1.2,0,3.3])];
 if(n===20)return plane('Rotate a parametric arc',[knob('Parameter',1,2,-2)],[-5,5,-1,5],
  ['c=Curve(2*t,t^2,t,-2,2)','P=(-4,4)','Q=(4,4)','s=Segment(P,Q)','A=(2*@0,@0^2)','d=Segment(A,(-2*@0,@0^2))'],
  [['Squared radius','x(A)^2'],['Volume','pi*Integral(8*x^3,0,2)']],'Integrate the right-hand half only. Rotation already includes the reflected half.');
 if(n===21)return graph('Choose the upper limit',[knob('a',1,3,.01,.001)],[-1.2,1.2,-.1,3.2],
  ['c=Curve(exp(-t),t,t,0,3)','l: y=@0','P=(exp(-@0),@0)','s=Segment(P,(0,@0))'],
  [['Parameter at P','exp(@0)/2'],['Volume','pi*Integral(exp(-2*x),0,@0)'],['Target','24*pi/49']],'',['d=Curve(-exp(-t),t,t,0,@0)']);
 if(n===29)return plane('Silver earring',[knob('Angle',1,Math.PI)],[-2.5,2.5,-.5,3.5],
  ['c=Curve(2*sin(2*t),3*sin(t),t,0,pi)','P=(2*sin(2*@0),3*sin(@0))','s=Segment(P,(-x(P),y(P)))'],
  [['Radius squared','x(P)^2'],['Cartesian form','16*y(P)^2*(9-y(P)^2)/81'],['Volume in mm³','v'],['Whole earrings','floor(300/v)']],
  'The volume calculation assumes a solid casting.',['v=pi*Integral(16*x^2*(9-x^2)/81,0,3)']);
}

function partial(term,lo,hi,expected,n=4,r=12){
 const tiny=term.includes('/'),top=tiny?(term.startsWith('3/')?.14:2):term==='j'?r+1:term.includes('j^3')?r**3:term.includes('j^2*')?(2*r)**3:(3*r+3)**2;
 const right=hi.includes('3*')?3*r:hi.includes('2*')?2*r:r;
 return graph('Compare a finite sum',[knob('n',n,r,1,1)],[-1,right+1,-.05*top,top],
  ['s=Sequence((j,'+term+'),j,'+lo+','+hi+')'],
  [['Finite sum','Sum(Sequence('+term+',j,'+lo+','+hi+'))'],['Comparison',expected]],
  'Compare the sum of the displayed terms with the proposed expression.');
}
function sums(group,n){
 if(group==='a3'){
  if(n===5)return [[1,10],[1,99],[11,20],[100,200]].map(([a,b])=>graph('Inclusive sum',[knob('Last integer',b,b,a,1)],[-1,b+1,-1,b+1],
   ['s=Sequence((j,j),j,'+a+',@0)'],[['Total','(@0-'+a+'+1)*(@0+'+a+')/2']]));
  if(n===19)return partial('j^2','@0+1','2*@0','@0*(2*@0+1)*(7*@0+1)/6',1);
  if(n===20)return [partial('(j+2)*(j+3)',1,'@0','@0*(@0^2+9*@0+26)/3'),partial('(j+2)*(j+3)','@0+1','3*@0','2*@0*(13*@0^2+36*@0+26)/3')];
  if(n===26)return [partial('j^2*(j-1)',1,'@0','@0*(@0+1)*(3*@0^2-@0-2)/12'),partial('j^2*(j-1)',1,'2*@0-1','@0*(2*@0-1)*(6*@0^2-7*@0+1)/3')];
  if(n===30)return [partial('j^3-j^2',1,'@0','@0*(@0+1)*(@0-1)*(3*@0+2)/12'),partial('j^3-j^2',1,'@0','7*@0*(@0+1)/2')];
 }
 if(group==='a8'&&(n===2||n===16))return partial('j',1,'@0',n===2?'@0*(@0+1)/2':'(@0^2+@0+1)/2',n===2?3:1);
 if(group==='b2'){
  if(n===16)return [partial('(j+1)^2-(j-1)^2',1,'@0','2*@0*(@0+1)'),partial('3/((3*j+1)*(3*j+4))',1,'@0','1/4-1/(3*@0+4)'),partial('3/((3*j+1)*(3*j+4))','@0','2*@0','3*(@0+1)/(2*(3*@0+1)*(3*@0+2))')];
  if(n===17)return partial('(2*j+1)/(j*(j+1))',1,'@0','1-1/(@0+1)');
  if(n===18)return partial('1/(j*(j+2))',1,'@0','3/4-(2*@0+3)/(2*(@0+1)*(@0+2))');
  const approximations={
   35:[['cos(x-pi/4)','(1+x-x^2/2-x^3/6+x^4/24)/sqrt(2)']],
   37:[['3*sin(x)-4*x*cos(x)+x','3*x^3/2-17*x^5/120'],['(3*sin(x)-4*x*cos(x)+x)/x^3','3/2-17*x^2/120']],
   39:[['tan(x)','x+x^3/3+2*x^5/15']],
   43:[['ln((1+x)/(1-x))','2*(x+x^3/3+x^5/5)'],['ln(sqrt((1+x)/(1-x)))','x+x^3/3+x^5/5']],
   45:[['cos(2*x)','1-2*x^2+2*x^4/3-4*x^6/45+2*x^8/315'],['sin(x)^2','x^2-x^4/3+2*x^6/45-x^8/315']],
   47:[['sin(x)/(1-x)^2','x+2*x^2+17*x^3/6+11*x^4/3']],
   50:[['exp(x-ln(x))*sin(x)','1+x+x^2/3']],
   51:[['sin(2*x)-cos(2*x)','-1+2*x+2*x^2-4*x^3/3-2*x^4/3']]
  }[n];
  if(approximations)return approximations.map(([f,g])=>graph('Compare the Maclaurin polynomial',[knob('x',n===43?-.2:.1,.99,n===50?.01:-.99,.001)],[-1,1,-2.5,3],
   ['f(x)='+f,'P=(@0,f(@0))'],[['Original','f(@0)'],['Approximation','g(@0)'],['Difference','f(@0)-g(@0)']],'',['g(x)='+g,'Q=(@0,g(@0))']));
 }
}
function moreCalculus(group,n){
 if(group==='b3'&&(n===16||n===20)){
  const rows=n===16?[['4/sqrt(2+3*x)',2,6],['4/(1+exp(x))','ln(2)','ln(6)'],['4/(1+exp(x))+4','ln(2)','ln(6)'],['-4/(1+exp(x))','ln(2)','ln(6)']]:
   [['5*x/((2*x-1)*(x+2))',1,5],['5*x/((2*x-1)*(x+2))+ln(@1)',1,5]];
  return rows.map(([f,a,b])=>graph('Mean value over the interval',[knob('Fraction across',.5,1),...(f.includes('@1')?[knob('k',2,5,.1)]:[])],[0,7,-3,7],
   ['f(x)='+f,'a='+a,'b='+b,'P=(a+@0*(b-a),f(a+@0*(b-a)))','l: x=a','m: x=b'],
   [['Integral','u'],['Mean value','u/(b-a)']],'',['u=Integral(f,a,b)','h: y=u/(b-a)']));
 }
 if(group==='b5'&&n===15)return plane('Signed radii over four turns',[knob('Angle in radians',2,8*Math.PI)],sym(1.2),
  ['c=Curve(cos(3*t/4)*cos(t),cos(3*t/4)*sin(t),t,0,8*pi)','P=(cos(3*@0/4)*cos(@0),cos(3*@0/4)*sin(@0))','s=Segment((0,0),P)'],
  [['Signed radius','cos(3*@0/4)']],'Negative radii place points in the opposite direction.');
 if(group==='b5'&&n===30)return plane('Area of the polar curve',[knob('a',4,10,.1,.1)],sym(13),
  ['p=Curve((@0+3*cos(t))*cos(t),(@0+3*cos(t))*sin(t),t,0,2*pi)'],
  [['Area integral','pi*(@0^2+9/2)'],['Target','107*pi/2']],'The integral counts both loops if the curve crosses itself.');
 if(group!=='b6')return;
 if(n===36)return [graph('Differentiate the inverse hyperbolic sine',[knob('x',1,4,.01)],[0,4,-.1,3],
  ['f(x)=ln(sqrt(x)+sqrt(x+1))','P=(@0,f(@0))'],[['Derivative','1/(2*sqrt(@0)*sqrt(1+@0))']],'',['l=Tangent(P,f)']),
  graph('Square the inverse hyperbolic cosine',[knob('x',1,3,.34)],[0,3,0,12],
   ['f(x)=ln(3*x+sqrt(9*x^2-1))^2','P=(@0,f(@0))'],
   [['First derivative','g(@0)'],['First identity residual','(9*@0^2-1)*g(@0)^2-36*f(@0)'],['Second identity','(9*@0^2-1)*h(@0)+9*@0*g(@0)']],'',
   ['g(x)=6*ln(3*x+sqrt(9*x^2-1))/sqrt(9*x^2-1)','h(x)=(18-9*x*g(x))/(9*x^2-1)'])];
 if(n===69)return graph('Squared hyperbolic cosine',[knob('Upper limit',Math.log(2),2,0)],[-.1,2,0,3],
  ['f(x)=cosh(x/2)^2','l: x=@0'],[['Integral','u'],['Printed comparison','(3+ln(16))/8']],'',['u=Integral(f,0,@0)']);
 if(n===72)return graph('Hyperbolic substitution',[knob('u',1,1.5)],[-.1,5,0,8],
  ['f(x)=sqrt(x^2-4)','P=(2*cosh(@0),2*sinh(@0))'],[['Integral from 2','Integral(f,2,x(P))'],['Antiderivative','x(P)*y(P)/2-2*@0']]);
 if(n===80)return discs('sinh(x)','0',0,1,[-.2,1.2,-1.4,1.4]);
}
