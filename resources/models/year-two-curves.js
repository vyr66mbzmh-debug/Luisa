import {model,variable} from './year-two-tools.js';
import {track} from './year-two-parametric.js';

const pi=Math.PI;
function movingLine(x,y,dx,dy,a,b,t,bounds,normal=false,extra=[]){
 const vx=normal?'-('+dy+')':dx,vy=normal?dx:dy;
 const kind=normal?'normal':'tangent';
 const m=track(x,y,a,b,bounds,{extra,start:t,desc:'Parametric '+kind,
  features:['w=Line(P,(x(P)+('+vx+'),y(P)+('+vy+')))'],
  readouts:[['dx/dt',dx],['dy/dt',dy],['dy/dx','('+dy+')/('+dx+')']],
  note:'Follow P and predict the direction of the '+kind+'. Reveal it and compare with the coordinate rates. Omit undefined parameter values.'});
 // The printed initial angle or logarithm should be a genuine slider position.
 if(t!==a&&t!==b)m.params[0][4]=(t-a)/Math.ceil(1200*(t-a)/(b-a));
 return m;
}
function implicit(law,dx,dy,x,y,bounds=[-6,6,-6,6],extra=[],checkOnly=false){
 const at=expr=>expr.replace(/\bx\b/g,'@0').replace(/\by\b/g,'@1');
 const [a,b,c,d]=bounds;
 const features=checkOnly?[]:['w=Line(P,(@0+('+at(dy)+'),@1-('+at(dx)+')))'];
 return model('Implicit relation',[variable('x',x,a,b,.01),variable('y',y,c,d,.01)],
  ['c: '+law+'=0','P=(@0,@1)',...extra],bounds,
  checkOnly?'Check whether the printed point satisfies the equation before considering any tangent.':
   'Move P onto the curve. The line gives the tangent only when the residual is zero and the gradient of the relation is non-zero.',
  [['Residual',at(law)],...checkOnly?[]:[['Slope of level curve','-('+at(dx)+')/('+at(dy)+')']]],features);
}
export function curveTask(n){
 switch(n){
 case 32:return [movingLine('2*t^2+t','t','4*@0+1','1',-3,3,.5,[-2,8,-3,3]),
  movingLine('(1+2*t)^3','t','6*(1+2*@0)^2','1',-2,2,1,[-10,32,-4,4])];
 case 35:return movingLine('4*cos(2*t)','t','-8*sin(2*@0)','1',-pi,pi,pi/6,[-5,5,-4,4],true,['Q=(2,pi/6)']);
 case 51:return movingLine('exp(t)/(3+2*t)','t','exp(@0)*(1+2*@0)/(3+2*@0)^2','1',-5,5,0,[-4,5,-4,5],true);
 case 60:return movingLine('tan(t)','t','1/cos(@0)^2','1',-1.56,1.56,.5,[-5,5,-2,2]);
 case 62:return movingLine('1/cos(2*t)','t','2*tan(2*@0)/cos(2*@0)','1',-pi,pi,.5,[-6,6,-4,4]);
 case 70:return movingLine('sqrt(3)*sin(2*t)','4*cos(t)^2','2*sqrt(3)*cos(2*@0)','-4*sin(2*@0)',0,pi,pi/3,[-3,3,-1,5]);
 case 71:return [movingLine('3-2*sin(t)','t*cos(t)','-2*cos(@0)','cos(@0)-@0*sin(@0)',-pi,2*pi,pi,[0,6,-5,7]),
  movingLine('9-t^2','t^2+6*t','-2*@0','2*@0+6',-6,5,2,[-10,12,-11,25])];
 case 72:return [movingLine('exp(t)','exp(t)+exp(-t)','exp(@0)','exp(@0)-exp(-@0)',-3,3,0,[-2,8,-1,9],true),
  movingLine('1-cos(2*t)','sin(2*t)','2*sin(2*@0)','2*cos(2*@0)',0,pi,pi/6,[-1,3,-2,2],true)];
 case 73:return movingLine('t/(1-t)','t^2/(1-t)','1/(1-@0)^2','@0*(2-@0)/(1-@0)^2',-6,7,-1,[-8,7,-9,5]);
 case 74:return movingLine('exp(2*t)','exp(t)-1','2*exp(2*@0)','exp(@0)',-3,2,Math.log(2),[-2,12,-2,5]);
 case 75:return movingLine('(t^2-3*t-4)/t','2*t','1+4/@0^2','2',.01,10,1,[-11,9,-2,15],false,['u: y=x+5']);
 case 76:return movingLine('2*sin(t)^2','2/tan(t)','2*sin(2*@0)','-2/sin(@0)^2',.001,pi/2-.001,pi/6,[-1,4,-1,7]);
 case 77:return movingLine('4*sin(t)','2/sin(2*t)','4*cos(@0)','-4*cos(2*@0)/sin(2*@0)^2',.001,pi-.001,pi/4,[-1,6,-6,6],true,
  ['A=(2*sqrt(3),4*sqrt(3)/3)','u: 9*x-6*y-10*sqrt(3)=0']);
 case 78:return movingLine('t^2+t','t^2-10*t+5','2*@0+1','2*@0-10',-8,12,-1,[-8,130,-25,125]);
 case 79:return movingLine('2*sin(t)','sqrt(2)*cos(2*t)','2*cos(@0)','-2*sqrt(2)*sin(2*@0)',.001,pi-.001,pi/3,[-1,4,-2,2],true);
 case 80:return movingLine('cos(t)','sin(2*t)/2','-sin(@0)','cos(2*@0)',0,2*pi-.001,pi/6,[-1.5,1.5,-1,1]);
 case 81:return [implicit('x^2+y^2-8*x','2*x-8','2*y',0,0,[-1,9,-5,5]),
  implicit('cos(x+y)-sin(y)','-sin(x+y)','-sin(x+y)-cos(y)',0,0)];
 case 83:return [implicit('x^3+x+y^3+3*y-6','3*x^2+1','3*y^2+3',1,1),
  implicit('exp(2*x)*ln(y)-x-y+2','2*exp(2*x)*ln(y)-1','exp(2*x)/y-1',1,1,[-2,4,.01,5])];
 case 84:return implicit('x^3-4*y^2-12*x*y','3*x^2-12*y','-8*y-12*x',-8,0,[-12,4,-2,23],['u: x=-8']);
 case 85:return implicit('x^2+y^2+10*x+2*y-4*x*y-10','2*x+10-4*y','2*y+2-4*x',0,0,[-10,10,-9,12]);
 case 87:return implicit('2*x^2+3*y^2-x+6*x*y+5','','',1,-2,[-5,5,-5,5],[],true);
 case 88:return implicit('3^x-y+2*x*y','ln(3)*3^x+2*y','2*x-1',2,-3);
 case 91:return implicit('y*exp(-3*x)-3*x-y^2','-3*y*exp(-3*x)-3','exp(-3*x)-2*y',0,0,[-2,2,-2,2],['u: y=3*x']);
 }
}
