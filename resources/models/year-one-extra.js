import {build,plot,knob,formula} from './year-one-tools.js';
const p=(name,x)=>knob(name,x,-6,6,.1);
function fit(n){
 const [title,points,bounds]=n===51?['City rank and population',[[2,1000000],[3,730000],[4,620000],[5,530000],[6,480000]],[0,1,5.45,6.25]]:
  n===52?['Followers after 2015',[[.7,2353],[1.3,3673],[2.2,7162]],[0,3,3,4.2]]:
  ['Mass and metabolic rate',[[.03,4.2],[.408,32.3],[4.19,195],[34.6,760],[650,7637]],[-2,3.5,0,4.5]];
 const dots=points.map(([x,y],i)=>'P'+i+'=('+(n===52?x:'ln('+x+')/ln(10)')+',ln('+y+')/ln(10))');
 return {...build(title,[knob('Trial slope',0,-2,2,.001),knob('Intercept',n===52?3.147:n===51?6:2,-1,8,.001)],
  [...dots,'l: y=@0*x+@1'],bounds,[],[['Scale','10^@1']],true),independentAxes:true,
  note:'Vertical axis uses base 10 logarithms. '+(n===52?'Horizontal axis shows years after 2015.':'Horizontal axis uses base 10 logarithms.')};
}
export function extra(c,n,q,t){
 if(c===2&&n===17&&q===4){
  if(t.includes('2bx'))return plot('Complete the square with b and c','x^2+2*@1*x+@2',[p('x',0),p('Trial b',1),p('Trial c',0)],[-6,6,-6,12],[],['g(x)=(x+@1)^2+@2-@1^2']);
  return plot('Complete the square with a and b','x^2+3*x+6',[p('x',0),p('Trial a',0),p('Trial b',0)],[-6,6,-2,14],['g(x)=(x+@1)^2+@2']);
 }
 if(c===3&&n===4)return [
  ['One solution','x+y=9','x-y=1'],['Two solutions','x^2+y^2=10','x+y=4'],
  ['No solutions','x+y=1','x+y=3'],['Infinitely many solutions','x+y=1','2*x+2*y=2']
 ].map(([name,a,b])=>build(name,[p('Guide x',0)],['a: '+a,'b: '+b,'l: x=@0'],[-6,10,-6,10],[],[],true));
 if(c===10&&n===22&&q===7)return plot('Check the original equation','2*cos(x°)',[knob('Angle (°)',0,-180,180,.1)],[-180,180,-4,4],['g(x)=3*sin(x°)','Q=(@0,g(@0))']);
 if(c===10&&n===28&&q===6)return ['x°','2*x°'].map((x,i)=>plot(i?'Double angle':'Single angle','4*sin('+x+')',[knob('Angle (°)',0,0,360,.1)],[0,360,-5,5],['g(x)=3*cos('+x+')','Q=(@0,g(@0))']));
 if(c===14&&n===17)return plot('Population in years','100*exp(3*x)',[knob('Time (years)',0,0,1,.01)],[-.1,1.1,-50,2100],[],['g(x)=300*exp(3*x)']);
 if(c===14&&n===18)return plot('Pesticide density','160*exp(-0.006*x)',[knob('Time (days)',15,0,300,1)],[-10,310,-10,180]);
 if(c===14&&n===19)return plot('Pressure in bars','exp(-0.13*x)',[knob('Altitude (km)',4.394,0,12,.001)],[-.5,12.5,-.1,1.1]);
 if(c===14&&n===20)return {...build('Tractor depreciation',[knob('Time (years)',1,0,15,.1)],['f(x)=20000*exp(-0.24*x)','g(x)=19000*exp(-0.255*x)+1000','P=(@0,f(@0))','Q=(@0,g(@0))'],[-1,16,-500,21000],[],[['Model 1 (£)','f(@0)'],['Model 2 (£)','g(@0)']],true),independentAxes:true};
 if(c===1&&n===11){
  const lhs='y*z*(z-y)+z*x*(x-z)+x*y*(y-x)';
  return [formula(lhs+'=(z-y)*(x-z)*(y-x)'),formula(lhs+'=(z-y)*(z-x)*(y-x)'),formula('y*z*(x+y)+z*x*(z+x)+x*y*(y+x)=(z+y)*(z+x)*(y+x)'),
   plot('Integer product','(1-x)^@1*(2-x)^(2*@1)*(3-x)^(3*@1)*(4-x)^(4*@1)*(5-x)^(5*@1)',[knob('Integer x',6,-6,10,1),knob('Integer n',1,1,9,1)],[-2,10,-50000,50000])];
 }
 if(c===1&&n===31)return plot('Roots of powers','3^(1/x)',[p('Trial x',-2)],[-14,7,-1,4],['l: y=9^(1/4)/27^(1/5)']);
 if(c===2&&n===25&&q===8)return plot('Exponential quadratic','3^(2*x)-28*3^x+27',[p('Input',0)],[-3,4,-200,70]);
 if(c===4&&n===40&&q===8)return plot('Shift the reciprocal','1/(x+@1)',[p('Input',1),p('Trial a',0)],[-8,9,-5,6],['l: x=4']);
 if(c===9&&n===20&&q===11)return plot('Sine rule','x/sin(30°)',[knob('Trial x',1,.01,3.99,.01)],[0,4,0,8],['g(x)=(4-x)*sqrt(2)','Q=(@0,g(@0))']);
 if(c===9&&n===55&&q===9)return plot('Depth of the rock pool','If(x>=0&&x<=6,sin(30*x°))',[knob('Hours from midday',0,0,6,.05)],[-.4,6.5,-.15,1.2],['g: y=0.5']);
 if(c===11&&n===17&&q===9)return build('Vector with given sine',[knob('Magnitude',10,1,15),knob('Sine',.6,-1,1,.01)],['O=(0,0)','c=Circle(O,@0)','l: y=@0*@1'],[-18,18,-14,14],['P=Intersect(l,c,1)','Q=Intersect(l,c,2)','u=Vector(O,P)','v=Vector(O,Q)'],[],true);
 if(c===11&&n===19)return build('Position and translation',[p('Right',4),p('Up',0)],['O=(0,0)','A=(3,2)','u=Vector(O,A)'],[-2,11,-5,8],['B=(3+@0,2+@1)','v=Vector(A,B)','w=Vector(O,B)'],[],true);
 if(c===11&&n===22&&q===4)return build('OABCDE',[knob('Trial side',2,1,4)],['O=(0,0)','A=(@0,0)','B=(1.5*@0,sqrt(3)*@0/2)','C=(@0,sqrt(3)*@0)','D=(0,sqrt(3)*@0)','E=(-@0/2,sqrt(3)*@0/2)','p=Polygon(O,A,B,C,D,E)','a=Vector(O,A)','b=Vector(O,B)'],[-4,9,-1,8],['u=Vector(O,C)','v=Vector(O,D)','w=Vector(O,E)']);
 if(c===12&&[7,29,34].includes(n)&&(n!==34||q===6))return plot('Tangent and normal',n===34?'2*x^2':'x^2',[p('Point x',n===7?4:n===29?3:.5)],[-5,6,-6,20],['l=Tangent(P,f)'],['m=PerpendicularLine(P,l)']);
 if(c===12&&n===35)return [
  build('STEP · Parabola',[p('p',1),p('q',2)],['c: y^2=4*x','P=(@0^2,2*@0)','Q=(@1^2,2*@1)','a: x-@0*y+@0^2=0','b: x-@1*y+@1^2=0'],[-4,11,-6,7],['R=Intersect(a,b)'],[],true),
  build('STEP · Hyperbola',[knob('p',.5,.1,4),knob('q',2,.1,4)],['c: 2*x*y=1','P=(@0,1/(2*@0))','Q=(@1,1/(2*@1))','a: x+2*@0^2*y=2*@0','b: x+2*@1^2*y=2*@1'],[-3,7,-4,5],['T=Intersect(a,b)','u=PerpendicularLine(P,a)','v=PerpendicularLine(Q,b)','N=Intersect(u,v)'],[],true)];
 if(c===12&&n===47&&q===4)return plot('Second derivative condition','@1*x^3-3*@1*x^2+x^2-4',[p('x',2),p('Trial p',1)],[-4,5,-10,10],['l: x=2','m: y=-1'],['g(x)=6*@1*x-6*@1+2']);
 if(c===13&&n===6)return ['2*x+7','x^2-1','2/x^7','x^(1/3)','33*x^(5/6)'].map((deriv,i)=>plot('Derivative '+(i+1),deriv,[p('Input',1),p('Trial constant',0)],[-4,5,-10,15],[],['g(x)='+['x^2+7*x','x^3/3-x','-1/(3*x^6)','3*x^(4/3)/4','18*x^(11/6)'][i]+'+@1']));
 if(c===13&&n===17&&q===5)return plot('Integral through a point','3/sqrt(x)-2*x*sqrt(x)',[p('Input',4),knob('Trial constant',0,-20,25)],[-1,7,-25,20],['A=(4,10)'],['g(x)=6*sqrt(x)-2*x^(5/2)/2.5+@1']);
 if(c===9&&n===42)return build('Triangle with angles in arithmetic progression',[knob('BC',2,1,4),knob('sin A',Math.sqrt(15)/5,.6,.85,.001)],
  ['u=asin(@1)','v=pi-u-pi/3','w=@0*sin(v)/@1','B=(0,0)','C=(@0,0)','A=(w/2,w*sqrt(3)/2)','s=Polygon(A,B,C)'],[-2,6,-1,6],[],[['AC','Distance(A,C)'],['AB','w'],['Area','Area(s)']]);
 if(c===12&&n===78)return build('Grazing area',[knob('a',1,.2,2,.01),knob('Tether position along side',.5,.001,.999,.001)],
  ['u=2*@0','v=u*@1','barn=Polygon((0,0),(u,0),(u,u),(0,u))','A=(v,0)',
   'g=CircularSector(A,(v-2*u,0),(v+2*u,0))','h=CircularSector((0,0),(0,2*u-v),(v-2*u,0))',
   'i=CircularSector((u,0),(2*u+v,0),(u,u+v))','j=CircularSector((0,u),(0,2*u-v),(v-u,u))',
   'k=CircularSector((u,u),(u+v,u),(u,u+v))'],[-9,13,-9,10],[],[['Distance from corner','v'],['Rope length','2*u'],['Accessible area','pi*(2*u^2+((2*u-v)^2+(u+v)^2+(u-v)^2+v^2)/4)']]);
 if(c===13&&n===25)return [
  plot('MAT 2009 · I(a)','x^2-2*x/3+1/5',[knob('a',0,-1,2,.01)],[-1,2,-.1,3]),
  build('MAT 2015 · Compositions',[knob('A',1,.01,2.5,.01)],['f(x)=x^2/3','g(x)=x^3/3','P=(@0,f(g(@0)))','Q=(@0,g(f(@0)))'],[-1,3,-1,5],[],[['f(g(A))','f(g(@0))'],['g(f(A))','g(f(@0))']],true)];
 if(c===13&&n===46)return [
  plot('MAT 2005 · Area between graphs','x^2',[knob('x',1,-1,2,.01)],[-3,4,-2,7],['g(x)=x+2','s=Segment(P,(@0,g(@0)))']),
  build('MAT 2016 · Two enclosed areas',[knob('a',1,.01,5,.01)],['f(x)=@0-x^2','g(x)=x^4-@0'],[-4,4,-6,6],[],[['Area for f','4*@0^(3/2)/3'],['Area for g','8*@0^(5/4)/5']],true)];
 if(c===14&&n===34)return [
  build('Sum and logarithms to base 6',[knob('Trial a',8,6.51,12.99,.01)],['b=13-@0','f(x)=13-x','g(x)=6^2/x','P=(@0,b)'],[0,14,0,14],[],[['b','b'],['Sum of logarithms','(ln(@0)+ln(b))/ln(6)']],true),
  build('Quotient law',[knob('Base a',2,1.1,4),p('m',2),p('n',1)],['f(x)=ln(x)/ln(@0)','P=(@0^@1,@1)','Q=(@0^@2,@2)','R=(@0^(@1-@2),@1-@2)'],[-1,10,-4,6],[],[['x','@0^@1'],['y','@0^@2'],['logₐ(x/y)','@1-@2']],true)];
 if(c===14&&[51,52,53].includes(n))return fit(n);
}
