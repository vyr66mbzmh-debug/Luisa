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
 switch(n){
 case 2:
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
