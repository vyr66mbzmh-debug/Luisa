import {curveTask} from './year-two-curves.js';
import {model,plot,variable} from './year-two-tools.js';
function tangent(law,start=1,bounds=[-4,4,-8,12],opts={}){
 const m=plot('Tangent and gradient',law,bounds,{start,step:.001,...opts});
 m.features=['A=(@0,f(@0))','v=Tangent(A,f)',...(opts.features||[])];
 m.readouts.push(['Estimated gradient','(f(@0+0.00001)-f(@0-0.00001))/0.00002']);
 m.note=opts.note||'Move the input and predict the gradient. Reveal the tangent and compare with your derivative.';return m;
}
function group(laws,q,offset=1){
 const list=q?[laws[q-offset]]:laws;
 return list.map(f=>tangent(f));
}
function rates(q){
 const list=[tangent('pi*x^2/4',2,[0,6,-1,30],{name:'Radius',params:[variable('dr/dt',6,0,10)],readouts:[['dA/dt','pi*@0*@1/2']]}),
  tangent('x*exp(x)',2,[0,4,-2,40],{params:[variable('dx/dt',5,0,10)],readouts:[['dy/dt','@1*exp(@0)*(1+@0)']]})];
 return q?list[q-1]:list;
}

export function differentiation(n,q){
 const curve=curveTask(n);if(curve)return n===62?[curve,tangent("atan((1-x)/(1+x))",.5)]:curve;
 switch(n){
 case 2:
  if(!q)return tangent("@1*x^@2",1,[-3,3,-5,10],{params:[variable("a",1),variable("n",2,-5,5,1)]});
  if(q===1)return group(['sin(x)','ln(x)','2^x']);
  if(q===2)return group(['x*sin(x)','exp(2*x^2)']);
  if(q===3)return model('Parametric tangent',[variable('t',0,-3,2,.01)],
   ['c=Curve(sin(t),exp(t),t,-3,2)','P=(sin(@0),exp(@0))'],[-2,2,-1,6],
   'Start at (0, 1). Compare the derivatives of the two coordinates.',
   [['dy/dx','exp(@0)/cos(@0)']],['u=Line(P,(x(P)+cos(@0),y(P)+exp(@0)))']);
  if(q===4)return model('Implicit curve',[variable('Trial y')],['c: x*y+y^2=3','A=((3-@0^2)/@0,@0)'],[-7,7,-7,7],
   'Move along either branch and compare its slope with the derivative obtained implicitly.',[['dy/dx','-@0/(x(A)+2*@0)']]);
  if(q===5)return tangent('pi*x^2',3,[0,6,-4,115],{name:'Radius (cm)',params:[variable('dr/dt (cm/s)',5,0,10)],readouts:[['Area rate (cm²/s)','2*pi*@0*@1']]});
  break;
 case 4:return model('Radians and degrees',[variable('x',0,-2,2,.01)],
  ['f(x)=sin(x)','g(x)=sin(x°)','A=(@0,f(@0))','B=(@0,g(@0))'],[-3,3,-2,2],
  'The two plots use the same axis scale. Compare their gradients at zero.',
  [['Radians gradient','cos(@0)'],['Degrees gradient','pi*cos(@0°)/180']],['u=Tangent(A,f)','v=Tangent(B,g)']);
 case 6:return [...['sin','cos'].map(fn=>tangent(fn+'(@1*x)',.5,[-4,4,-5,5],{params:[variable('k',2)]})),
   ...group(['sin(3*x)','cos(5*x)','3*sin(5*x)','4*cos(3*x)','-sin(x)/2','-2*cos(x/2)/3'])];
 case 15:{
  const f=['3^x','x^3','ln(3*x)','3^(2*x)','2^(3*x)','5*ln(x)','exp(x/2)','5*ln(2*x)','9^x','5*4^x','x^4','ln(6*x)','6*ln(x)','3*exp(2*x)','exp(-x)'][q-1];
  return tangent(f,.5,[-3,3,-8,25],{name:q===9?'t':'x'});
 }
 case 5:return tangent('cos(x)',0);
 case 7:case 8:case 10:return tangent(({7:'x/2-cos(2*x)',8:'sin(3*x)+2*x',10:'2*sin(2*x)+cos(2*x)'})[n],.5,[-.2,3.4,-3,6],{lo:0,hi:n===8?2*Math.PI/3:Math.PI});
 case 9:case 13:case 24:return tangent(({9:'cos(x)',13:'sin(x)',24:'ln(x)'})[n],1,[-4,6,-3,3],{
  lo:n===24?.01:-4,params:[variable('h',1,.001,2,.001)],extra:['B=(@0,f(@0))','C=(@0+@1,f(@0+@1))','s=Line(B,C)'],
  note:'Reduce h towards zero. Compare the secant with the limiting tangent.',readouts:[['Secant slope','(f(@0+@1)-f(@0))/@1']]});
 case 11:return tangent('sin(5*x)+cos(3*x)',Math.PI,[-1,5,-3,3],{lo:0,step:Math.PI/500});
 case 12:return tangent('2*x^2-sin(x)',Math.PI,[-1,5,-3,35],{lo:0,step:Math.PI/500,features:['w=PerpendicularLine(A,v)']});
 case 16:return tangent('1000*2^x',1,[-.5,6,-2000,60000],{lo:0,name:'Years',extra:['g(x)=ln(2)*f(x)','l: y=20000'],
  note:'The second curve gives the rate in rabbits per year. Locate its crossing with the horizontal target.'});
 case 17:return [tangent('(exp(x)+2)^2',0,[-4,2,-2,35]),
  tangent('460*3^(-2*x)',3,[-.2,4,-10,490],{lo:0,name:'Days',extra:['l: y=20']})];
 case 18:return tangent('2^x+2^(-x)',2,[-4,4,-2,15]);
 case 19:return tangent('exp(2*x)-ln(x)',1,[-.5,2,-2,23],{lo:.001,extra:['g(x)=(2*exp(2)-1)*x-exp(2)+1']});
 case 20:return tangent('@1*@2^x',100,[-5,110,-5000,140000],{lo:0,name:'Years after 1900',step:.1,
  params:[variable('P₀',37000,10000,90000,1000),variable('k',1.005,1,1.03,.00001)],
  extra:['B=(0,37000)','C=(100,109000)'],note:'Fit the population curve to the two observations, then estimate the annual rate in 2000.'});
 case 21:return q===9?tangent('@1^(@2*x)',.5,[-3,3,-4,18],{params:[variable('a',2,.1,5),variable('k',2)]}):
  tangent('exp(2*x)-ln(x^2)+4',1,[-.3,2,-3,25],{lo:.001});
 case 22:return tangent('5*sin(3*x)+2*cos(3*x)',0,[-4,4,-7,7],{lo:-Math.PI,hi:Math.PI,step:Math.PI/500,features:['w=PerpendicularLine(A,v)']});
 case 23:return tangent('2*3^(4*x)',1,[-.3,1.2,-10,215],{features:['w=PerpendicularLine(A,v)']});
 case 26:return tangent('(3*x^4+x)^5',.3,[-1.1,1.1,-4,15]);
 case 29:case 30:return tangent(['sin(5*x)','sin(x)^2','sqrt(x+1)','cos(2*x)^3','exp(exp(x))'][q-1],.5);
 case 31:return [tangent('ln(x^2+3*x+5)'),tangent('sqrt(5*x^2+1)',4,[-5,5,-1,12])];
 case 33:return tangent('(5-2*x)^3',1,[-1,5,-40,80]);
 case 34:return q===5?tangent('(1+ln(4*x))^(3/2)',Math.exp(3)/4,[-1,9,-2,12],{lo:Math.exp(3)/4-4.9}):tangent('ln(x)',1,[-1,5,-4,3],{lo:.001});
 case 36:return tangent('4/(2-4*x)^2',3,[-1,5,-.1,.6],{features:['w=PerpendicularLine(A,v)']});
 case 37:return model('Clock hands',[variable('Minutes',5,0,32.72,.01),variable('Hour hand a',1,.1,2),variable('Length ratio b/a',2,1.1,3)],
  ['O=(0,0)','H=(@1*sin(pi*@0/360),@1*cos(pi*@0/360))','M=(@1*@2*sin(pi*@0/30),@1*@2*cos(pi*@0/30))',
   'u=Segment(O,H)','v=Segment(O,M)','w=Segment(H,M)','c=Circle(O,@1*@2)'],[-3,3,-3,3],
  'Start at midday and compare how quickly the gap between the hands increases over the first half-turn of their relative angle.',
  [['Gap','Distance(H,M)'],['Gap rate','11*pi*@1^2*@2*sin(11*pi*@0/360)/(360*Distance(H,M))'],['Comparison','@1*sqrt(@2^2-1)']]);
 case 38:return [tangent('x^2*sin(x)'),tangent('x*exp(2*x)',0,[-3,1,-.3,1])];
 case 39:return [tangent('exp(4*x)*sin(3*x)^2',.5,[-1,1.5,-2,20]),tangent('x^2*sqrt(3*x-1)')];
 case 40:return [tangent('x^2*ln(3*x)'),tangent('1/(6*x*sqrt(x-1))',2,[.9,5,-.1,.5],{lo:1.001})];
 case 41:return tangent('x^2*cos(x^2)',Math.sqrt(Math.PI)/2,[-3,3,-5,5],{lo:Math.sqrt(Math.PI)/2-3});
 case 42:return tangent('3*x^2*(5*x-3)^3',.6,[-1,1.3,-3,10]);
 case 43:return tangent('(x+3)^2*exp(3*x)',2,[-1,2.3,-500,13000]);
 case 44:return [tangent('(2*sin(x)-3*cos(x))*ln(3*x)',1,[-.5,6,-12,12],{lo:.001}),tangent('x^4*exp(7*x-3)',.5,[-1,1,-2,15])];
 case 45:return tangent('x^5*sqrt(10*x+6)');
 case 47:return [tangent('x/(2*x+5)'),tangent('sin(x)/exp(2*x)',1,[-.1,3.3,-.05,.25],{lo:.001,hi:3.141})];
 case 48:return tangent('sin(4*x)/x^3');
 case 49:return tangent('exp(x*sqrt(3))*sin(3*x)',0,[-1.2,1.2,-1,4],{lo:-Math.PI/3,hi:Math.PI/3,step:Math.PI/600,features:['w=PerpendicularLine(A,v)']});
 case 50:return tangent('exp(x/3)/x',3,[-1,8,-1,4]);
 case 52:return tangent('x^4/cos(3*x)');
 case 53:return tangent('exp(2*x)/(x-2)^2',1,[-1,3,-5,45]);
 case 54:return tangent('2*x/(x+5)+6*x/(x^2+7*x+10)',3,[-1,8,-1,2],{lo:.001,extra:['g(x)=2*x/(x+2)']});
 case 55:return tangent('If(x>0,If(x<pi,2*cos(2*x)/exp(2-x)))',1,[-.3,3.5,-3,7],{lo:.001,hi:3.141});
 case 56:return tangent('(x-@1)/(x-@2)*exp(x)',0,[-5,5,-10,18],{params:[variable('a',-1),variable('b',2)]});
 case 57:return tangent('tan(x)',0,[-4,4,-6,6]);
 case 58:return [tangent('1/(sin(2*x)*x^2)'),tangent('1/cos(x)^3',.5)];
 case 61:return ['asin(x)','asin(x^2)'].map(f=>tangent(f,.4,[-1.2,1.2,-2,2],{lo:-1,hi:1}));
 case 63:return tangent('1/(cos(x)*sin(x))',.5,[-.2,3.4,-10,10],{lo:.001,hi:Math.PI});
 case 86:{
  const m=tangent(q===1?'g(x)^@3':'x*g(x)',.5,[-2,3,-3,6],{params:[variable('y',1),variable('dy/dx',1),...(q===1?[variable('n',2,1,6,1)]:[])],
   note:'Set y and its local gradient at the marked input, then compare the derivative with your chain or product rule expression.'});
  m.commands.unshift('g(x)=@1+@2*(x-@0)');return m;
 }
 case 89:return tangent('(x-1)^(x/4)',4,[0,7,-1,10],{lo:1.001});
 case 93:case 94:case 95:return (n===93?['x^3+4*x+3','exp(2*x)+x^2','x^3-2*x^2-4*x+5']:n===94?['x*(3*x-1)^5']:['x^2*ln(x)/3-2*x+5']).map(f=>
  tangent(f,.5,[-3,4,-7,10],{lo:n===95?.001:-3,readouts:[['Estimated second derivative','(f(@0+0.001)+f(@0-0.001)-2*f(@0))/0.000001']]}));
 case 96:return differentiation(2,5);
 case 97:return [tangent('pi*x^2',2,[0,5,-2,70],{lo:.01,name:'Radius (cm)',params:[variable('dA/dt',.032,0,.1,.001)],readouts:[['dx/dt','@1/(2*pi*@0)']]}),
  tangent('5*pi*x^3',2,[0,5,-20,500],{lo:.01,name:'Radius (cm)',params:[variable('dA/dt',.032,0,.1,.001)],readouts:[['dV/dt','15*@0*@1/2']]})];
 case 98:return tangent('x^3',8,[0,10,-50,1000],{lo:.01,name:'Edge (cm)',params:[variable('dV/dt',.048,0,.1,.001)],extra:['g(x)=6*x^2'],
  readouts:[['dx/dt','@1/(3*@0^2)'],['dA/dt','4*@1/@0']],note:'Compare the volume and surface area curves. Use the volume gradient to convert the given rate into an edge rate.'});
 case 100:return q===3?tangent('1+3*cos(x)',Math.PI/6,[-4,4,-3,5],{name:'θ',lo:-Math.PI,hi:Math.PI,step:Math.PI/600,params:[variable('dθ/dt',3)],readouts:[['dr/dt','-3*sin(@0)*@1']]}):
  tangent('pi*x^3/3',3,[0,5,-5,90],{lo:.01,name:'Radius',params:[variable('dV/dt',8)],readouts:[['dr/dt','@1/(pi*@0^2)']]});
 case 101:case 102:return [tangent('pi*x^2*sqrt((@1/(pi*x))^2-x^2)/3',1,[0,5,-1,20],{lo:.01,name:'Radius',params:[variable('Fixed area',20,1,50)]}),
  tangent('pi*x*sqrt(x^2+(3*@1/(pi*x^2))^2)',1,[0,5,-3,80],{lo:.01,name:'Radius',params:[variable('Fixed volume',10,1,50)]})];
 case 25:return group(['sqrt(1+3*x)','x*sin(2*x)','ln(x)/x'],q);
 case 27:return group(['(x^2+1)^3','ln(x)^3','exp(x^2+x)'],q);
 case 28:return group(['(2^x+1)^2','ln(sin(x))'],q,4);
 case 59:return tangent('1/cos(3*x)^2',.15,[-1,1,-10,15],{params:[variable('Trial u',1)],extra:['g(x)=@1*(tan(3*x)+tan(3*x)^3)'],
  readouts:[['Trial derivative','g(@0)']],note:'Adjust u so the second graph gives the gradient of the secant-squared curve.'});
 case 64:return tangent(q===6?'1/cos(x)':'1/tan(x)');
 case 65:case 66:case 67:return tangent('4*sin(x)*sin(pi/3-x)*sin(pi/3+x)',.4,[-3,3,-4,4],{extra:['g(x)=sin(3*x)'],
  readouts:[['Comparison derivative','3*cos(3*@0)']],note:'Compare the product from the STEP identity with sin 3θ. Check their gradients before using the cotangent identity.'});
 case 82:{
  // A local tangent y(x) with adjustable height and slope suffices for
  // comparing chain and product rule derivatives without assuming y constant.
  const law=['g(x)^2','sin(g(x))','exp(g(x))','x*g(x)','exp(x^2*g(x))','tan(x+g(x))','x^2+cos(g(x))'][Math.max(0,q-1)];
  const m=tangent(law,.5,[-3,3,-5,6],{params:[variable('y',.5),variable('dy/dx',1)],
   note:'At the chosen input, the line represents the local value and gradient of y. Compare changes in the expression as dy/dx varies.'});
  m.commands.unshift('g(x)=@1+@2*(x-@0)');return m;
 }
 case 90:return model('Implicit trigonometric curve',[variable('x (rad)',1,-3.14,3.14,.01)],
  ['f(x)=If(abs(x)<pi,acos(0.5-sin(x)))','g(x)=-f(x)','u: x=@0'],[-3.3,3.3,-3.3,3.3],
  'Trace both branches of sin x + cos y = 0.5. Check the slope on each branch before identifying stationary points.',
  [['Upper slope','cos(@0)/sin(f(@0))'],['Lower slope','cos(@0)/sin(g(@0))']],['A=(@0,f(@0))','v=Tangent(A,f)']);
 case 99:return rates(q);
 }
}
