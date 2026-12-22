import {track} from './year-two-parametric.js';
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
 case 7:{
  const m=reciprocals(6);
  m.commands.push('C=(0,1)','D=(1/tan(@0),1)','p=Segment(O,D)','q=Segment(C,D)');
  m.readouts.push(['Secant','Distance(O,T)'],['Cosecant','Distance(O,D)'],['Cotangent','Distance(C,D)']);
  m.note='Compare the two tangent lines to the unit circle. The angles at the centre are complementary.';return m;
 }
 case 16:return plot('Cotangent and line','cos(x)/sin(x)',[-3.2,3.2,-5,5],{extra:['g(x)=-x'],lo:-pi,hi:pi,start:pi/4,step:pi/360});
 case 17:return [['tan(x+pi/2)','tan(x)'],['cos(-x)/sin(-x)','cos(x)/sin(x)'],['1/sin(x+pi/4)','1/sin(x)'],['1/cos(x-pi/4)','1/cos(x)'],
  ['tan(x+pi/2)','cos(-x)/sin(-x)'],['1/sin(x+pi/4)','1/cos(x-pi/4)']].map(([a,b])=>verify('Compare transformations',a,b));
 case 18:return plot('Horizontal intersections','3+5/sin(x)',[-6.4,6.4,-14,20],{extra:['g(x)=@1'],params:[variable('k',1,-12,18)]});
 case 33:return [verify('Fourth powers','1/sin(x)^4-(cos(x)/sin(x))^4','(1+cos(x)^2)/(1-cos(x)^2)'),
  plot('Cosecant and cotangent','4/sin(x°)^2-9',[0,360,-8,10],{name:'θ (°)',start:30,extra:['g(x)=cos(x°)/sin(x°)']})];
 case 37:{
  const m=inverse('sin',.5);m.commands.push('g(x)=If(abs(x)<=pi/2,sin(x))','v: y=x');
  m.bounds=[-2,2,-2,2];return [m,inverse('cos',.5),inverse('tan',.5)];
 }
 case 43:return plot('First two positive angles','sin(x)',[0,7,-1.25,1.25],{params:[variable('k',.5,.01,.99,.01)],extra:['g(x)=@1'],
  readouts:[['Principal angle','asin(@1)']],note:'Look for the first two intersections with the horizontal line to the right of zero.'});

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
function fit(law,fn,sign,deg,height,target){
 const unit=deg?'°':'',width=deg?360:turn;
 return plot('Combine sine and cosine',law,[0,width,-height,height],{
  name:deg?'θ (°)':'θ (rad)',start:deg?30:1,params:[variable('Trial R',height/2,.01,height,.01),
   deg?variable('Trial α (°)',30,0,90,.1):variable('Trial α (rad)',.5,0,1.571,.0001)],
  extra:['g(x)=@1*'+fn+'(x'+unit+sign+'@2'+unit+')',...(target?['v: y='+target]:[])],
  note:'Adjust amplitude and phase to align both graphs. Compare peaks and intercepts.'});
}
function degreeReading(law,a){
 return plot('Evaluate at '+a+'°',law,[0,180,-7,7],{name:'Angle (°)',start:a,step:.5});
}
export function trigonometry(n,q){
 switch(n){
 case 4:return verify('Test a proposed rule','sin(x+@1)','sin(x)+sin(@1)',[rad('B',.5)]);
 case 9:case 11:{
  if(q===15)break;
  const law=n===9?'2*sin(x+y)-3*cos(x-y)':'cos(y)-sin(x+y)';
  return model('Angle pairs',[rad('x'),rad('y',.5)],['c: '+law+'=0','P=(@0,@1)'],[-6.5,6.5,-6.5,6.5],
   'Find pairs on the implicit curve. Check the residual and whether the required trigonometric functions are defined.',
   [['Residual',law.replace(/\bx\b/g,'@0').replace(/\by\b/g,'@1')],['tan x','tan(@0)'],['tan y','tan(@1)']]);
 }
 case 13:{
  const m=quadrants(false);
  m.readouts.unshift(['cos(A − B)','cos(pi-asin(@0)-acos(@1))']);return [degreeReading('sin(x°)',15),m];
 }
 case 15:return [degreeReading('cos(x°)',75),degreeReading('tan(x°)',75)];
 case 17:return q===3?degreeReading('tan(x°)',75):[degreeReading('cos(x°)',105),degreeReading('1/cos(x°)',105)];
 case 19:return model('Acute and reflex angles',[variable('tan A',.2,.01,2,.01),variable('tan B',2/3,0,2,1/300),variable('Reflex A',0,0,1,1)],
  [...circle,'A=(cos(atan(@0)+pi*@2),sin(atan(@0)+pi*@2))','B=(cos(atan(@1)),sin(atan(@1)))',
   'S=(cos(atan(@0)+atan(@1)+pi*@2),sin(atan(@0)+atan(@1)+pi*@2))','s=Segment(O,A)','u=Segment(O,B)','v=Segment(O,S)'],
  bounds,'Switch the reflex control from zero to one. Compare the angle sum and the tangent of that sum.',
  [['A + B (°)','180*(atan(@0)+atan(@1)+pi*@2)/pi'],['tan(A + B)','tan(atan(@0)+atan(@1)+pi*@2)']]);
 case 22:return [degreeReading('cos(x°)^2-sin(x°)^2',50),exact('2*tan(x)/(1-tan(x)^2)',2),degreeReading('4*sin(x°)/(1/cos(x°))',70)];
 case 23:return [track('3*sin(t)','3-4*cos(2*t)',0,turn,[-4,4,-2,8],{name:'θ'}),
  model('Acute angle',[variable('cos x',.75,.01,.99,.01)],[...circle,'P=(@0,sqrt(1-@0^2))','s=Segment(O,P)'],bounds,
   'Use the first quadrant. Compare the coordinates of P and the ratios for the double angle.',
   [['sin 2x','sin(2*acos(@0))'],['tan 2x','tan(2*acos(@0))']])];
 case 26:
  if(q===15)return plot('Sum and difference','cos(x)+sin(x)',[-6,6,-2,2],{extra:['g(x)=cos(x)-sin(x)'],
   readouts:[['m','f(@0)'],['n','g(@0)'],['cos 2x','cos(2*@0)']]});
  return model('Triangle PQR',[variable('PQ (cm)',3,1,8),variable('PR (cm)',6,1,8),variable('QR (cm)',5,1,8)],
   ['P=(0,0)','Q=(@0,0)','a=(@0^2+@1^2-@2^2)/(2*@0)','R=(a,sqrt(@1^2-a^2))','p=Polygon(P,Q,R)'],
   [-1,9,-1,9],'Use lengths satisfying the triangle inequality. The angle at P is twice θ.',
   [['cos 2θ','a/@1'],['sin θ','sin(acos(a/@1)/2)']],['v=AngleBisector(Q,P,R)']);
 case 28:return [verify('Triple angle','sin(3*x)','3*sin(x)-4*sin(x)^3'),
  plot('Sine cubic','16*sin(x)^3-12*sin(x)-2*sqrt(3)',[0,turn,-10,5]),
  plot('Shifted cosine','4*cos((x-30)°)',[0,360,-13,13],{extra:['g(x)=8*sqrt(2)*sin(x°)'],name:'θ (°)'})];
 case 29:return [degreeReading('(sin(x°)+cos(x°))^2',22.5),
  plot('Cosine and sine','cos(2*x°)+sin(x°)',[0,360,-3,3],{name:'θ (°)',extra:['v: y=1']}),trigonometry(2,2)];
 case 34:return [plot('Complementary angles','sin((90-x)°)',[0,360,-2,2],{name:'x (°)',extra:['g(x)=cos(x°)']}),
  plot('Shifted angles','2*sin((x+17)°)',[0,360,-4,4],{name:'θ (°)',extra:['g(x)=cos((x+8)°)/cos((x+17)°)']}),
  plot('Angle difference','sin(pi/3-x)',[0,turn,-1.5,1.5],{extra:['g(x)=cos(x)/sqrt(3)']}),
  plot('Inverse sine','asin(1-2*x)',[0,.5,0,1.7],{start:.2,step:.001,extra:['g(x)=pi/3-asin(x)']})];
 case 37:return fit('3*sin(x°)+4*cos(x°)','sin','+',true,6);
 case 39:return [fit('2*cos(x°)+5*sin(x°)','cos','-',true,7,3),fit('12*cos(x°)+5*sin(x°)','cos','-',true,15)];
 case 41:return [fit('6*cos(x)+8*sin(x)','cos','-',false,12),plot('Reciprocal maximum','4/(12+6*cos(x)+8*sin(x))',[0,turn,-.1,2.2])];
 case 45:return [verify('Cotangent identity','cos(2*x)/sin(2*x)+1/sin(2*x)','cos(x)/sin(x)'),
  verify('Half angle','(1-cos(x))/(1+cos(x))','tan(x/2)^2')];
 case 49:return [plot('Fourth quadrant','cos(x)',[1.5*pi,turn,-1.2,1.2],{start:1.5*pi,extra:['v: y=3/5'],readouts:[['sin 2θ','sin(2*@0)'],['cos 3θ','cos(3*@0)']]}),
  verify('Triple tangent','tan(3*x)','(3*tan(x)-tan(x)^3)/(1-3*tan(x)^2)'),
  plot('Tangent equation','tan(3*x)',[pi/4,pi/2,-3,8],{start:pi/4,extra:['v: y=11/2'],readouts:[['tan θ','tan(@0)']]})];
 case 50:return [verify('Secant and tangent','1/cos(2*x)+tan(2*x)','(cos(x)+sin(x))/(cos(x)-sin(x))'),
  plot('Secant equation','1/cos(2*x)+tan(2*x)',[0,turn,-5,5],{extra:['v: y=1/2']})];
 case 52:return [fit('2*sin(x)-1.5*cos(x)','sin','-',false,3),
  plot('Height of sea water (m)','6+2*sin(4*pi*x/25)-1.5*cos(4*pi*x/25)',[0,12,0,10],{name:'Hours after midday',extra:['v: y=7'],step:1/60,hi:11+59/60})];
 case 53:return [fit('65*cos(x)-20*sin(x)','cos','+',false,80),
  plot('Tourist height (m)','70-65*cos(0.2*x)+20*sin(0.2*x)',[0,70,-5,150],{name:'Minutes after boarding',extra:['v: y=100']})];

 case 2:
  if(!q)return [addition(0),double(0),combine('2*sin(x)+cos(x)')];
  if(q===1)return addition(0);
  if(q===2)return plot('Double-angle equation','2*tan(2*x)*tan(x)',[0,6.29,-8,8],{extra:['v: y=3']});
  if(q===3)return combine('2*sin(x)+cos(x)');
  return plot('Tide','@1*sin(2*pi*x/5+@2)',[0,24,-6,6],{name:'Hours',params:[variable('R',2,.1,5),rad('α')]});
 case 3:case 5:return [0,1,2,3,4,5].map(addition);
 case 7:return [addition(1),addition(2)];
 case 8:return addition(4);
 case 10:return q===7?verify('Fit the expansion','sin(x+pi/6)','@1*sin(x)+@2*cos(x)',[variable('Trial p',1,-2,2,.001),variable('Trial q',1,-2,2,.001)]):addition(q===2?5:1);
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
