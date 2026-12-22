import {build,plot,knob} from './year-one-tools.js';
import {worksheetTriangle} from './worksheet-triangles.js';
const tr=(type,a,b,c,u='units')=>worksheetTriangle('',0,[type,u,a,b,c]);
const angle=(v,lo=1,hi=179)=>knob('Angle (°)',v,lo,hi,1);
const window=[-8,13,-5,12];
function bearing(a,b,x,y){
 return build('Bearings',[knob('AB (km)',a,1,2*a),knob('AC (km)',b,1,2*b),knob('First bearing',x,0,360,1),knob('Second bearing',y,0,360,1)],
  ['A=(0,0)','B=(@0*sin(@2°),@0*cos(@2°))','C=(@1*sin(@3°),@1*cos(@3°))','s=Polygon(A,B,C)','g=Vector(A,(0,3))'],[-b,b*1.5,-b*.25,1.35*Math.max(a,b)],[],[['BC','Distance(B,C)']]);
}
function identity(a,b){
 return plot('Compare both sides',a,[angle(30,0,360)],[0,360,-4,4],['g(x)='+b,'Q=(@0,g(@0))']);
}
export function yearTrig(c,n,q,t){
 if(c===10){
  if(n===5)return {kind:'wave',angle:[0,0,45,90,135,180,225,270,315][q]??0,wave:'sin',degrees:true,desc:'Quadrants'};
  if(n===7)return ['sin','cos','tan'].map(wave=>({kind:'wave',angle:30,wave,degrees:true,desc:wave}));
  if(n===15)return [identity('tan(x°)^2','1/cos(x°)^2-1'),identity('tan(x°)*cos(x°)/sqrt(1-cos(x°)^2)','1'),identity('(cos(x°)^4-sin(x°)^4)/cos(x°)^2','1-tan(x°)^2')];
  if(n===17)return q===11?tr('SSS',12,10,8,'cm'):tr('SSA',6,30,8,'cm');
  if(n===18)return build('Rotated simultaneous equations',[knob('θ (radians)',0,0,6.29,.01)],['a: cos(@0)*x-sin(@0)*y=2','b: sin(@0)*x+cos(@0)*y=1'],[-5,5,-4,4],['P=Intersect(a,b)'],[],true);
  if(n===22)return identity('tan(x°)^2','9');
  if(n===23&&q)return q===10?identity('4*sin(x°)^2-3*cos(x°)^2','2'):identity('2*sin(x°)^2+5*cos(x°)^2','1');
  if(n===28)return plot('Period and scale','tan(@1*x°)',[angle(60,0,360),knob('k',1,.1,8,.05)],[0,360,-4,4],['l: y=-1/sqrt(3)']);
  if(n===30)return [identity('tan(x°)^2','4'),{...identity('2*cos(x°)^2+sin(x°)','3*sin(x°)^2'),bounds:[-180,180,-1,4]}];
  return;
 }
 switch(n){
  case 4:return [tr('AT',4,20),tr('AO',3,5)];
  case 6:case 57:case 58:return build('A common altitude',[knob('Base c',6,1,10),knob('AX',2,-5,12),knob('Height h',4,1,8)],['A=(0,0)','B=(@0,0)','C=(@1,@2)','X=(@1,0)','p=Polygon(A,B,C)','h=Segment(C,X)'],window,[],[['AC','Distance(A,C)'],['BC','Distance(B,C)']]);
  case 7:return identity('cos(x°)','sin((90-x)°)');
  case 8:return build('Opposite sides and angles',[knob('b',4,1,10),knob('c',6,1,10),angle(50)],['A=(0,0)','B=(@1,0)','C=(@0*cos(@2°),@0*sin(@2°))','p=Polygon(A,B,C)'],window,['a=Angle(B,A,C)'],[['a','Distance(B,C)']]);
  case 9:return tr('SAS',15,12,115);
  case 10:return tr('SSS',7,9,4);
  case 11:return [plot('Compare the third side','x^2+(x+8)^2-2*x*(x+8)*cos(60°)',[knob('x',3,1,15)],[0,12,0,410],['g(x)=(2*x-1)^2']),bearing(8,4.8,60,18)];
  case 12:return [tr('SAS',5,6,70),plot('Compare the third side','x^2+(2*x-2)^2-2*x*(2*x-2)*cos(60°)',[knob('x',3,1.6,8)],[0,8,0,180],['g(x)=(2*x-3)^2']),tr('SSS',3,8,10)];
  case 13:return tr('SSS',2,3,4);
  case 14:return bearing(50,70,0,20);
  case 17:return [tr('SAA',8,45,85),tr('SAA',8,30,100)];
  case 18:return [tr('SSA',6,85,5),tr('SSA',10,126,8)];
  case 19:return build('Intersecting bearings',[knob('AB',6,1,10),knob('Bearing to B',20,1,50,1),knob('A to C',55,51,90,1),knob('B to C',120,100,160,1)],['A=(0,0)','B=(@0*sin(@1°),@0*cos(@1°))','a=Ray(A,(sin(@2°),cos(@2°)))','b=Ray(B,(x(B)+sin(@3°),y(B)+cos(@3°)))','C=Intersect(a,b)','s=Segment(A,B)'],[-2,13,-2,9],[],[['AC','Distance(A,C)'],['BC','Distance(B,C)']]);
  case 21:return build('Elevation from two points',[knob('Separation (m)',15,5,20),angle(40,15,45),knob('Nearer angle',52,46,85,1)],['A=(0,0)','B=(@0,0)','a=Ray(A,(1,tan(@1°)))','b=Ray(B,(@0+1,tan(@2°)))','T=Intersect(a,b)','H=(x(T),0)','s=Segment(T,H)','t=Segment(A,H)'],[-5,65,-3,50],[],[['Building height','Distance(H,T)']]);
  case 22:return build('External point and unit circle',[knob('Centre distance',3,1.2,6),knob('Angle about centre',45,1,179,1)],['C=(0,1)','O=(-sqrt(@0^2-1),0)','c=Circle(C,1)','T=(0,0)','P=Rotate(T,@1°,C)','p=Polygon(O,C,P)','g=Segment(O,T)','h=Segment(T,C)'],[-6,3,-1,4]);
  case 24:return tr('SSA',5,20,10);
  case 25:return tr('SSA',4,36,6,'cm');
  case 26:return tr('SSA',4.5,30,6.8,'cm');
  case 27:return build('Crane and cable',[knob('Arm (m)',80,60,85,1),knob('Cable (m)',60,56,90,1),angle(40,10,41)],['B=(0,0)','A=(@0*cos(@2°),@0*sin(@2°))','s=Segment(A,B)','c=Circle(A,@1)','l: y=0'],[-35,145,-25,125],['P=Intersect(l,c,1)','Q=Intersect(l,c,2)','p=Polygon(A,P,Q)'],[['Swept angle (°)','2*acos(y(A)/@1)*180/pi']]);
  case 29:return [plot('Area as x changes','x*(x+3)*sin(30°)/2',[knob('x',1,0,9)],[0,9,0,30],['l: y=10']),plot('Obtuse angle','15*sin(x°)',[angle(110,91,179)],[90,180,0,16],['l: y=10'])];
  case 30:return plot('Area as x changes','x*(x+2)*sin(150°)/2',[knob('x',1,0,9)],[0,9,0,27],['l: y=5']);
  case 33:return [tr('SAS',3,5,100),tr('SAA',3,40,45),build('Triangle inequality',[knob('Side',5,1,7,.1)],['A=(0,0)','B=(@0,0)','a=Circle(A,2)','b=Circle(B,3)'],[-4,10,-5,5]),plot('Check for a valid sine','5*sin(x°)/3',[angle(40)],[0,180,0,2],['l: y=1'])];
  case 34:case 35:return tr('SSA',3,32,4);
  case 36:return [tr('SSA',9,61,10),tr('SSA',4,53,3)];
  case 38:return plot('Perimeter','7+x+sqrt(49+x^2-14*x*cos(60°))',[knob('AC',1,.1,10)],[0,10,10,30],['l: y=15']);
  case 39:return tr('SSS',14,15,12,'cm');
  case 40:return build('Two triangles sharing BD',[knob('Diagonal BD',5.9,4.1,6.2,.01)],['B=(0,0)','D=(@0,0)','u=(2.1^2-4.2^2+@0^2)/(2*@0)','v=(3.5^2-7.5^2+@0^2)/(2*@0)','A=(u,sqrt(2.1^2-u^2))','C=(v,-sqrt(3.5^2-v^2))','p=Polygon(A,B,C,D)','s=Segment(B,D)'],[-5,9,-5,5],['t=Segment(A,C)'],[['Area','Area(p)'],['AC','Distance(A,C)']]);
  case 41:return build('Square and shaded triangle',[knob('CD',10,9,10),knob('CE',8,7.9,8.9),angle(40,39,65)],['C=(0,0)','D=(@0,0)','A=(0,@0)','B=(@0,@0)','p=Polygon(C,D,B,A)','u=@0*sin(@2°)-sqrt(@1^2-(@0*cos(@2°))^2)','E=(@0-u*sin(@2°),u*cos(@2°))','q=Polygon(A,B,E)','s=Segment(C,E)','t=Segment(D,E)'],[-2,12,-1,11],[],[['Height','y(E)'],['Area','Area(q)']]);
  case 54:return plot('Match the given curve','sin((x+@0)°)',[knob('Shift k',0,-360,360,1)],[-360,360,-2,2],['g(x)=sin((x+60)°)']);
 }
}
