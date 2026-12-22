import {model,graph,knob,sym} from './dynamics-tools.js';

const plane=(...args)=>({...model(...args),axes:true});
const pair=['Z=(@0,@1)','C=(@0,-@1)','s=Segment(Z,C)'];
function conjugates(n){
 const [x,y]={11:[2,3],12:[-3,1],15:[1,-2],16:[2,-3],23:[-2,4]}[n];
 const p=[knob('Real part',x,5,n===11?.1:-5,.1),knob('Imaginary part',y,5,n===12||n===23?.1:-5,.1)];
 const read=[['Pair sum','2*@0'],['Pair product','@0^2+@1^2']];
 const cmd=pair.slice(),features=[];
 let note='Compare the sum and product of the conjugate pair with the supplied coefficients.';
 if(n===11){
  read.push(['Leading coefficient a','-8/(2*@0)'],['Constant c','-8*(@0^2+@1^2)/(2*@0)']);
  note='The printed imaginary term is 3i, so the imaginary coordinate is 3. The coefficient of x is fixed at 8.';
 }
 if(n===12){
  read.push(['Coefficient p','-8*@0'],['Constant q','4*(@0^2+@1^2)'],['Excluded limit of q','4*@0^2']);
  note='Approach the real axis from above. The imaginary part must remain nonzero.';
 }
 if(n===15){
  p.push(knob('Real root',2,5,-5,.1),knob('Leading coefficient',1,6,1,1));
  cmd.push('R=(@2,0)');
  read.push(['Coefficient b','-@3*(2*@0+@2)'],['Coefficient c','@3*(@0^2+@1^2+2*@0*@2)'],['Constant d','-@3*(@0^2+@1^2)*@2']);
 }
 if(n===16){
  features.push('R=(13/(2*(@0^2+@1^2)),0)');
  read.push(['Third root','x(R)'],['Sum of pair products','@0^2+@1^2+2*@0*x(R)'],['Target pair sum','30/2'],
   ['Product','(@0^2+@1^2)*x(R)'],['Coefficient k','2*(2*@0+x(R))']);
 }
 if(n===23){
  features.push('h=-2-2*@0','k=-60/(@0^2+@1^2)','A=((h+sqrt(h^2-4*k))/2,0)','B=((h-sqrt(h^2-4*k))/2,0)');
  read.push(['Remaining sum','h'],['Remaining product','k'],['First real root','x(A)'],['Second real root','x(B)'],
   ['Coefficient p','@0^2+@1^2+2*@0*h+k'],['Coefficient q','-2*@0*k-(@0^2+@1^2)*h']);
 }
 return plane('Coefficients from conjugate roots',p,sym(7),cmd,read,note,features);
}
function shift(coeff,scale,translation,diagram=false){
 const d=coeff.length-1;
 // For u = ax+b the new polynomial is a^d f((u-b)/a).
 const expanded=coeff.map((c,j)=>'('+c+')*@0^'+j+(j===d?'':'*(x-@1)^'+(d-j))).join('+');
 const choose=(n,r)=>r===0?1:choose(n-1,r-1)*n/r;
 const read=coeff.map((_,k)=>['Coefficient of degree '+(d-k),coeff.slice(0,k+1).map((c,j)=>
  '('+c*choose(d-j,k-j)+')*@0^'+j+(k===j?'':'*(-@1)^'+(k-j))).join('+')]);
 const p=[knob('Root multiplier',scale,4,.5,.5),knob('Translation',translation,4,-4,.5)];
 if(diagram){
  // Two real roots and a conjugate pair, shown to the precision of the diagram.
  const roots=[[-.893500039128203,0],[1.9281590725108,0],[.232670483308702,1.29892471614678],[.232670483308702,-1.29892471614678]];
  const cmd=roots.map(([x,y],i)=>'P_'+i+'=('+x+','+y+')');
  const features=roots.flatMap((_,i)=>['Q_'+i+'=(@0*x(P_'+i+')+@1,@0*y(P_'+i+'))','s'+i+'=Segment(P_'+i+',Q_'+i+')']);
  return plane('Transform the four roots',p,sym(7),cmd,read,'The original roots are plotted numerically. Compare the transformed points with the new coefficients.',features);
 }
 return graph('Linear transformation of roots',p,[-12,12,-90,90],
  ['f(x)='+coeff.map((c,i)=>'('+c+')*x^'+(d-i)).join('+')],read,
  'Compare the original polynomial and the polynomial with transformed roots. The leading coefficient is preserved.',['g(x)='+expanded]);
}
function locus(n){
 if(n===36)return plane('Circular region between two rays',[knob('Angle (radians)',-.4,0,-Math.PI/4,.001),knob('Fraction of radius',.7,1,0,.01)],
  [-2,12,-9,4],['O=(0,0)','C=(4,-3)','c=Circle(C,5)','r=8*cos(@0)-6*sin(@0)','P=(r*cos(@0),r*sin(@0))','Z=(@1*x(P),@1*y(P))','s=Segment(O,P)','u=Segment(O,(8,0))','v=Segment(O,(7,-7))'],
  [['Polar radius','r'],['Distance from centre','Distance(C,Z)'],['Area swept from −π/4','25*(@0+pi/4)+7*(sin(2*@0)+1)/2+12*cos(2*@0)'],['Area of the region','25*pi/4+7/2+12']],
  'The radius starts at the pole and ends on the circle. Vary the angle within the stated bounds.',
  ['a=Curve((8*cos(t)-6*sin(t))*cos(t),(8*cos(t)-6*sin(t))*sin(t),t,-pi/4,0)']);
 const [x,y,r]=n===20?[3,4,5]:[12,5,13];
 const phi=Math.atan2(y,x);
 return plane('Circle through the pole',[knob('Angle (radians)',0,phi+Math.PI/2,phi-Math.PI/2,.001)],[-r,2.4*r,-r,2.4*r],
  ['O=(0,0)','C=('+x+','+y+')','c=Circle(C,'+r+')','s=Ray(O,(cos(@0),sin(@0)))'],
  [['Polar radius','r'],['Distance from centre','Distance(C,P)']],
  'The ray meets the circle at the origin and at P. Compare the two distances.',
  ['r='+2*x+'*cos(@0)+'+2*y+'*sin(@0)','P=(r*cos(@0),r*sin(@0))','v=Segment(C,P)']);
}
export function polynomialTasks(group,n,label){
 if(group==='b5'&&[20,22,36].includes(n))return locus(n);
 if(group==='b5'&&n===37)return plane('Sector and chord on the polar curve',[knob('Angle in radians',.15,Math.PI/3,0,.001)],[-.3,2.4,-.3,1.2],
  ['O=(0,0)','c=Curve((1+cos(3*t))*cos(t),(1+cos(3*t))*sin(t),t,0,pi/3)','r=1+cos(3*@0)','A=(r*cos(@0),r*sin(@0))','B=(r,0)','s=Segment(A,B)','u=Segment(O,A)','v=Segment(B,(2,0))'],
  [['Radius','r'],['Target','(2+sqrt(2))/2'],['Swept area','3*@0/4+sin(3*@0)/3+sin(6*@0)/24'],
   ['Area outside triangle','3*@0/4+sin(3*@0)/3+sin(6*@0)/24-r^2*sin(@0)/2']],
  'Match the given radius, then subtract the triangle from the swept area.',['p=Polygon(O,A,B)']);
 if(group==='b1'&&n===37)return graph('Compare the sixth and lower harmonics',[knob('Angle',.3,Math.PI/3)],[-.1,1.3,-.2,1.4],
  ['f(x)=cos(x)^2*sin(x)^4','P=(@0,f(@0))'],
  [['Scaled integrand','32*f(@0)'],['Harmonic sum','32*g(@0)'],['Area to the given limit','area']],
  'Compare the original product and the sum of harmonics.',['g(x)=(cos(6*x)-2*cos(4*x)-cos(2*x)+2)/32','area=Integral(f,0,pi/3)']);
 if(group==='b1'&&n===38)return graph('Six solutions from the multiple angle',[knob('Angle',.7,Math.PI)],[-1.2,1.2,-2,1.4],
  ['f(x)=32*x^6-48*x^4+18*x^2-1','A=(cos(@0),cos(6*@0))','y=1/2'],
  [['Polynomial residual','f(cos(@0))-1/2'],['Identity check','f(cos(@0))-cos(6*@0)']],
  'Count intersections with the horizontal line and read their x coordinates.');
 if(group==='b1'&&n===39)return graph('Quartic from the tangent identity',[knob('Angle',.2,Math.PI/2,-Math.PI/2,.001)],[-6,6,-12,12],
  ['f(x)=x^4+4*x^3-6*x^2-4*x+1','x=tan(@0)'],
  [['Sine of four times the angle','sin(4*@0)'],['Sine expansion','4*cos(@0)^3*sin(@0)-4*cos(@0)*sin(@0)^3'],
   ['Tangent of four times the angle','tan(4*@0)'],['Tangent expansion','(4*tan(@0)-4*tan(@0)^3)/(1-6*tan(@0)^2+tan(@0)^4)'],
   ['Quartic residual','f(tan(@0))']],'Compare the tangent expansion with one as the guide crosses each root.');
 if(group!=='a4')return;
 if([11,12,15,16,23].includes(n))return conjugates(n);
 const transformed={37:[[1,-3,-10],1,-1],38:[[1,-3,-10],1,-1],39:[[1,-3,0,15,1],2,1],40:[[1,-2,0,4],3,-1],
  41:[[1,-3,4,-7],2,1],42:[[1,4,-4,2],2,-1],43:[[3,-1,2,-5],3,1],47:[[2,-3,1,-2,-6],2,1,true]}[n];
 if(transformed)return shift(...transformed);
 if(n>=44&&n<=46){
  const [coeff,a,b]={44:[[2,4,-5,2,-1],3,-1],45:[[1,2,-3,4,5],2,-2],46:[[3,5,-4,-3,1],3,1]}[n];
  return [shift(coeff,a,0),shift(coeff,1,b)];
 }
 if(n===2&&label==='Question 3')return shift([1,-3,0,15,1],2,1);
}
