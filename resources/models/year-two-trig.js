import {model,plot,variable} from './year-two-tools.js';
import {smallAngle} from './year-two-radians.js';

const pi=Math.PI,turn=2*pi;
const rad=(name='x',v=1)=>variable(name+' (rad)',v,-6.28,6.28,.01);
const circle=['O=(0,0)','c=Circle(O,1)'];
const bounds=[-1.4,1.4,-1.4,1.4];
function exact(fn,n){
 const law={cot:'cos(x)/sin(x)',sec:'1/cos(x)',cosec:'1/sin(x)'}[fn]||fn;
 return plot('Evaluate '+fn,law,[-.3,6.6,-5,5],{name:'x (rad)',lo:0,hi:turn,step:pi/12,start:n*pi/12,
  note:'Move in multiples of π/12. Locate the selected angle and check where the ratio is defined.'});
}
function inverse(fn,x,outer){
 const lo=fn==='tan'?-4:-1,hi=-lo;
 return model((outer?outer+' of ':'')+'arc'+fn,[variable('Input',x,lo,hi,(x-lo)/120||.01)],
  ['f(x)=a'+fn+'(x)','P=(@0,0)','u: x=@0'],[lo-.5,hi+.5,-2,3.5],
  'Use the principal value on the inverse graph. The vertical coordinate is an angle in radians.',
  [['Angle','f(@0)'],...(outer?[[outer+' of angle',outer+'(f(@0))']]:[])],['Q=(@0,f(@0))']);
}
function verify(desc,left,right,params=[],start=1){
 return plot(desc,left,[-6.4,6.4,-4,4],{name:'Angle (rad)',params,start,extra:['g(x)='+right],readouts:[['Second expression','g(@0)'],['Difference','f(@0)-g(@0)']],
  note:'Compare both expressions at the same angle in radians. Check exclusions before proving the identity.'});
}
export function reciprocals(n,q){
 switch(n){
 case 3:
  if(!q)return ['sec','cosec','cot'].map(fn=>exact(fn,3));
  if(q===1)return exact('cosec',3);
  if(q===2)return plot('Reciprocal equation','2/sin(x)^2+cos(x)/sin(x)',[0,6.3,-1,10],{extra:['v: y=5']});
  if(q===3)return verify('Secant identity','1/cos(x)-cos(x)','sin(x)*tan(x)');
  return [...['sin','cos','tan'].map(fn=>inverse(fn,.5)),smallAngle()];
 case 6:return model('Tangent to the unit circle',[variable('θ (rad)',.7,.01,1.4,.01)],
  [...circle,'A=(1,0)','B=(cos(@0),sin(@0))','T=(1,tan(@0))','s=Segment(O,A)','v=Segment(O,T)','u=Segment(A,T)','w=Segment(B,(x(B),0))'],
  [-1.5,2.2,-1.3,3],'Compare the tangent segment AT with the opposite and adjacent sides of the smaller right triangle.',
  [['AT','Distance(A,T)'],['Opposite ÷ adjacent','y(B)/x(B)']]);
 case 8:{
  const rows=[['cot',3],['sec',3],['cosec',4],['cot',2],['cosec',10],['cot',4],['sec',2],['cosec',6],['sec',20]];
  return (q?[rows[q-1]]:rows).map(r=>exact(...r));
 }
 case 9:return q===4?verify('Supplementary angles','1/sin(pi-x)','1/sin(x)'):q===5?exact('cos(x)/sin(x)/cos(x)',2):exact('1/sin(x)+1/cos(x)',8);
 case 28:return model('Diameter and tangent',[variable('θ (rad)',.8,.01,1.4,.001)],
  ['A=(0,0)','B=(6,0)','O=Midpoint(A,B)','c=Circle(O,3)','D=(6,6*tan(@0))','C=(6*cos(@0)^2,6*cos(@0)*sin(@0))',
   'u=Segment(A,B)','v=Segment(A,D)','s=Segment(B,D)'],[-2,8,-4,22],
  'Vary the angle at A until CD is 16 cm. Compare the chord and the entire secant.',
  [['AC','Distance(A,C)'],['CD','Distance(C,D)'],['6(sec θ − cos θ)','6*(1/cos(@0)-cos(@0))']]);
 case 36:return verify('Eliminate p','1/sin(x)^2','(2/cos(x)^2-tan(x)^2-1)/(2/cos(x)^2-tan(x)^2-2)');
 case 39:return [inverse('sin',-Math.SQRT1_2),inverse('cos',-1),inverse('tan',Math.sqrt(3))];
 case 41:return [['sin',.5],['sin',-.5],['tan',-1],['cos',0]].map(([fn,x])=>inverse(fn,x,fn));
 case 42:return [inverse('cos',.5,'sin'),inverse('sin',-.5,'cos'),inverse('cos',-Math.SQRT1_2,'tan')];
 case 44:return model('Principal angle k',[variable('x',.5,-.99,.99,.01)],
  [...circle,'P=(cos(asin(@0)),@0)','H=(x(P),0)','u=Segment(O,P)','v=Segment(P,H)'],bounds,
  'Compare positive and negative inputs. Which signs change on either side of k = 0?',
  [['k','asin(@0)'],['cos k','x(P)'],['tan k','y(P)/x(P)']]);
 case 46:return plot('Arcsine and f(2x)','asin(x)',[-1.25,1.25,-1.8,1.8],{start:.3,extra:['g(x)=f(2*x)'],readouts:[['g','g(@0)']]});
 }
}
function addition(j){
 const [left,right]=[
  ['sin(x+@1)','sin(x)*cos(@1)+cos(x)*sin(@1)'],['sin(x-@1)','sin(x)*cos(@1)-cos(x)*sin(@1)'],
  ['cos(x+@1)','cos(x)*cos(@1)-sin(x)*sin(@1)'],['cos(x-@1)','cos(x)*cos(@1)+sin(x)*sin(@1)'],
  ['tan(x+@1)','(tan(x)+tan(@1))/(1-tan(x)*tan(@1))'],['tan(x-@1)','(tan(x)-tan(@1))/(1+tan(x)*tan(@1))']
 ][j];
 return verify('Addition formula',left,right,[rad('B',.5)]);
}
function double(j){
 const [left,right]=[['sin(2*x)','2*sin(x)*cos(x)'],['cos(2*x)','cos(x)^2-sin(x)^2'],['cos(2*x)','2*cos(x)^2-1'],['cos(2*x)','1-2*sin(x)^2'],['tan(2*x)','2*tan(x)/(1-tan(x)^2)']][j];
 return verify('Double angle',left,right);
}
function quadrants(acute){
 const a=acute?'asin(@0)':'pi-asin(@0)',b='acos(@1)',diff='('+a+(acute?'-':'+')+b+')';
 return model('Use the stated quadrants',[variable('sin A',acute?8/17:-3/5,acute?0:-1,acute?1:0,acute?1/170:.01),
  variable('cos B',acute?-4/5:-12/13,-1,0,acute?.01:1/130)],
  [...circle,'A=(cos('+a+'),@0)','B=(@1,sin('+b+'))','s=Segment(O,A)','t=Segment(O,B)'],bounds,
  'Use the signs in the specified quadrants to recover the missing ratios.',
  acute?[['sin(A − B)','sin('+diff+')'],['cos(A − B)','cos('+diff+')'],['cot(A − B)','1/tan('+diff+')']]:[['tan(A + B)','tan('+diff+')']]);
}
function combine(law,sign='+',degrees=false){
 return plot('Combine sine and cosine',law,degrees?[0,360,-5,5]:[-7,7,-4,4],{
  params:[variable('Trial R',1,.01,5,.01),degrees?variable('Trial α (°)',30,.1,89.9,.1):variable('Trial α (rad)',.5,0,1.58,.001)],
  extra:['g(x)=@1*sin(x'+(degrees?'°':'')+sign+'@2'+(degrees?'°':'')+')',...(degrees?['v: y=2']:[])],
  note:'Change R and α to align both curves. Compare the peaks and intercepts.'});
}
export function trigonometry(n,q){
 switch(n){
 case 2:
  if(!q)return [addition(0),double(0),combine('2*sin(x)+cos(x)')];
  if(q===1)return addition(0);
  if(q===2)return plot('Double-angle equation','2*tan(2*x)*tan(x)',[0,6.29,-8,8],{extra:['v: y=3']});
  if(q===3)return combine('2*sin(x)+cos(x)');
  return plot('Tide','@1*sin(2*pi*x/5+@2)',[0,24,-6,6],{name:'Hours',params:[variable('R',2,.1,5),rad('α')]});
 case 3:case 5:return [0,1,2,3,4,5].map(addition);
 case 7:return [addition(1),addition(2)];
 case 8:return addition(4);
 case 10:if(q!==7)return addition(q===2?5:1);break;
 case 14:return quadrants(false);
 case 18:return quadrants(true);
 case 20:return [
  verify('Difference of sines','sin(x+@1)-sin(x-@1)','2*cos(x)*sin(@1)',[rad('y')]),
  verify('Half sum and half difference','sin(x)-sin(@1)','2*cos((x+@1)/2)*sin((x-@1)/2)',[rad('B')]),
  verify('Difference of cosines','cos(x)-cos(@1)','-2*sin((x+@1)/2)*sin((x-@1)/2)',[rad('B')]),
  model('Parallel chords',[variable('a',4,.5,6),variable('b',2,.5,5),rad('p',.2),rad('q',1.5),rad('r',3),rad('s',4.5)],
   ['c=Curve(@0*cos(t),@1*sin(t),t,0,2*pi)',...[2,3,4,5].map(k=>'PQRS'[k-2]+'=(@0*cos(@'+k+'),@1*sin(@'+k+'))'),'u=Line(P,Q)','v=Line(S,R)'],
   [-7,7,-6,6],'Keep 0 ≤ p < q < r < s < 2π and avoid vertical lines. Compare the chord gradients.',
   [['Gradient PQ','(y(Q)-y(P))/(x(Q)-x(P))'],['Gradient SR','(y(R)-y(S))/(x(R)-x(S))'],['Angle difference','@4+@5-@2-@3']])];
 case 21:return [0,1,2,3,4].map(double);
 case 24:
  if(q===3)return double(4);
  if(q===6){const m=verify('Square of a sum','(sin(x)+cos(x))^2','1+sin(2*x)');m.params[0]=variable('A (rad)',pi/8,0,turn,pi/24);return m}
  return model('Express q in terms of p',[rad('θ')],['P=(2*cos(@0),cos(2*@0))'],[-3,3,-2,2],
   'The coordinates are p and q. Change θ and predict the locus of P.',[['p','x(P)'],['q','y(P)']],['f(x)=x^2/2-1']);
 case 31:if(q===6)return model('A triangle with angles θ and 2θ',[variable('Trial θ (°)',35,1,59.9,.1)],
  ['B=(0,0)','A=(4*cos(2*@0°),4*sin(2*@0°))','C=(x(A)+y(A)/tan(@0°),0)','p=Polygon(A,B,C)'],[-4,13,-1,6],
  'AB stays 4 cm. Adjust θ until AC measures 5 cm.',[['AC','Distance(A,C)']]);break;
 case 38:return [combine('sin(x)+cos(x)'),combine('sin(x)-sqrt(3)*cos(x)','-')];
 case 42:return combine('sin(x°)+3*cos(x°)','+',true);
 case 47:return q===7?verify('Difference of squares','sin(x+@1)^2-sin(x-@1)^2','sin(2*x)*sin(2*@1)',[rad('y')]):
  verify('Cosine shift','cos(2*x)-sqrt(3)*sin(2*x)','2*cos(2*x+pi/3)');
 }
}
