import {model,graph,knob,sym,angle,vec} from './dynamics-tools.js';

const polar=(...args)=>({...model(...args),axes:true});
const scale=(name,v=2)=>knob(name,v,4,.2);
const xval=(v=.5,min=-2,max=2)=>knob('x',v,max,min);
function volume(n,first){
 const r=scale('Radius'),h=knob('Height',4,6,.5),part=knob('Fraction along axis',.6,1);
 if(first&&n===13)return polar('Cylinder discs',[r,h,part],[-1,7,-5,5],
  ['p=Polygon((0,0),(@1,0),(@1,@0),(0,@0))','s=Segment((@2*@1,-@0),(@2*@1,@0))'],[['Disc area','pi*@0^2'],['Volume','pi*@0^2*@1']]);
 if(first&&n===14)return polar('Sphere discs',[r,part],sym(5),
  ['c=Circle((0,0),@0)','P=(@0*(2*@1-1),sqrt(@0^2-(@0*(2*@1-1))^2))','s=Segment(P,(x(P),-y(P)))'],
  [['Disc area','pi*y(P)^2'],['Volume','4*pi*@0^3/3']]);
 if(first&&n===25)return polar('Revolve a triangle about the y-axis',[r,h,part],[-5,5,-1,7],
  ['t=Polygon((0,0),(0,@1),(@0,@1))','s=Segment((-@0*@2,@1*@2),(@0*@2,@1*@2))'],
  [['Disc radius','@0*@2'],['Disc area','pi*(@0*@2)^2'],['Volume','pi*@0^2*@1/3']]);
 if(first&&n===26)return polar('Subtract a conical cavity',[r,h,knob('Apex as fraction of length',.5,.9,.1)],[-1,7,-5,5],
  ['p=Curve(@1*t^2,@0*t,t,-1,1)','s=Polyline((@1,@0),(@1*@2,0),(@1,-@0))'],
  [['Cone volume','pi*@0^2*@1*(1-@2)/3']],'The outer profile is schematic. Only the conical cut-out has a specified shape.');
 if(first&&n===44)return graph('Sand in the upper half',[knob('Height of sand (cm)',3,8)],[-3,3,-9,9],
  ['f(x)=abs(x)^3','g(x)=-abs(x)^3','s=Segment((-2,8),(2,8))','b=Segment((-2,-8),(2,-8))','l=Segment((-@0^(1/3),@0),(@0^(1/3),@0))'],
  [['Sand volume (cm³)','3*pi*@0^(5/3)/5'],['Emptying time (minutes)','3*pi*@0^(5/3)/40']],'Compare the emptying time with five minutes.');
 if(first)return;
 const rows={
  8:['sqrt((t*sin(t)+t)/2)','(x*sin(x)+x)/2','3*pi/2',[-1,5.5,-2.5,2.5]],
  13:['sqrt(t)*sin(t)','x*sin(x)^2','pi',[-2,2,-.5,3.7]],
  15:['1/(cos(t)+sqrt(3)*sin(t))','1/(cos(x)+sqrt(3)*sin(x))^2','pi/3',[-1.5,1.5,-.2,1.4]],
  24:['sqrt(4-(t-2)^2)','4-(x-2)^2','2+sqrt(3)',[-3,3,-.5,4.5]],
  28:['sin(t)*sqrt(sin(2*t))','sin(x)^2*sin(2*x)','pi/2',[-1,1,-.2,1.8]]
 };
 if(!rows[n])return;
 const [f,sq,end,bounds]=rows[n],p=n===24?knob('Water height (cm)',3,2+Math.sqrt(3)) :part;
 const level=n===24?'@0':'@0*('+end+')',rad=f.replaceAll(/\bt\b/g,'('+level+')');
 const curve=sign=>'Curve('+(n===8?'t,'+sign+f:sign+f+',t')+',t,0,'+end+')';
 const full=n===24?'@0':end;
 return polar('Disc method about the '+(n===8?'x':'y')+'-axis',[p],bounds,
  ['a='+curve(''),'b='+curve('-'),'s=Segment('+(n===8?'('+level+',-'+rad+'),('+level+','+rad+')':'(-'+rad+','+level+'),('+rad+','+level+')')+')'],
  [['Radius at slice',rad],['Model volume','pi*Integral('+sq+',0,'+full+')'],...([24,28].includes(n)?[['Full-scale volume','12^3*pi*Integral('+sq+',0,'+full+')']]:[])],
  n===24?'The water surface runs across the bowl. The full diameter is 48 cm.':'The line segment shows the diameter of a disc. The volume uses the entire bounded region.');
}
function integration(n){
 if(n===7)return graph('Split the improper integral',[knob('Left extent',2,5,.1),knob('Right extent',1,5,.1)],[-5,5,-.6,.6],['f(x)=x*exp(-x^2)'],
  [['Left integral','a'],['Right integral','b'],['Sum','a+b']],'Take the two limits independently.',['a=Integral(f,-@0,0)','b=Integral(f,0,@1)']);
 if(n===15)return graph('Equal area at the mean height',[1,2,3,4].map((i)=>knob('Height '+i,[1,3,2,4][i-1],6)),[-.3,4.5,-.5,7],
  ['bars=BarChart({0.5,1.5,2.5,3.5},{@0,@1,@2,@3},1)'],[['Mean height','(@0+@1+@2+@3)/4']],'Four equal-width strips illustrate the average height.',['f(x)=(@0+@1+@2+@3)/4']);
 const row={
  31:['1/sqrt(@1^2-x^2)','asin(x/@1)',2],
  34:['(x+4)/sqrt(1-4*x^2)','2*asin(2*x)-sqrt(1-4*x^2)/4',.5],
  36:['1/sqrt(3-4*x^2)','asin(2*x/sqrt(3))/2',Math.sqrt(3)/2],
  41:['1/(@1^2-x^2)','ln(abs((@1+x)/(@1-x)))/(2*@1)',2]
 }[n];
 if(!row)return;
 const [f,g,r]=row;
 return graph('Integrand and antiderivative',[xval(.25*r,-.98*r,.98*r),...(r===2?[knob('a',2,3,2)]:[])],[-1.5*r,1.5*r,-4,n===34?12:4],
  ['f(x)='+f,'P=(@0,f(@0))'],[['Integral from zero','a'],['Change in antiderivative','g(@0)-g(0)']],
  'Compare the shaded integral with the change in one antiderivative.',['g(x)='+g,'a=Integral(f,0,@0)']);
}
function polars(n){
 if(n===7)return [30,-30,135].map(a=>polar('Polar to Cartesian',[knob('Radius',6,8),angle('Polar angle (degrees)',a)],sym(8.5),
  ['c=Circle((0,0),@0)','P=(@0*cos(@1°),@0*sin(@1°))','r=Vector((0,0),P)'],[['x','x(P)'],['y','y(P)']], '',
  ['a=Segment(P,(x(P),0))','b=Segment(P,(0,y(P)))']));
 if(n===10)return polar('Distance in polar coordinates',[scale('First radius'),angle('First angle',30),scale('Second radius',3),angle('Second angle',100)],sym(5),
  ['A=(@0*cos(@1°),@0*sin(@1°))','B=(@2*cos(@3°),@2*sin(@3°))','t=Polygon((0,0),A,B)'],
  [['Distance','Distance(A,B)'],['Cosine rule','sqrt(@0^2+@2^2-2*@0*@2*cos((@1-@3)°))']]);
 if(n===17)return polar('Signed radii over many turns',[knob('Turns',7/16,25,1/16,1/16)],sym(1.2),
  ['c=Curve(cos(exp(1)*t)*cos(t),cos(exp(1)*t)*sin(t),t,0,2*pi*@0)'],[['Final radius','cos(exp(1)*2*pi*@0)']]);
 if(n===21)return polar('Polar secant locus',[scale('k'),knob('Angle (degrees)',30,120,-30,.5)],sym(7),
  ['P=(@0*cos(@1°)/cos(45°-@1°),@0*sin(@1°)/cos(45°-@1°))','s=Vector((0,0),P)'],
  [['x intercept','sqrt(2)*@0'],['y intercept','sqrt(2)*@0']],'Trace the moving point before revealing the full line.',['l=Line((sqrt(2)*@0,0),(0,sqrt(2)*@0))']);
 if(n===27)return polar('A thin sector',[scale('Radius'),angle('Starting angle',20),knob('Width (degrees)',15,120,.5)],sym(5),
  ['O=(0,0)','P=(@0*cos(@1°),@0*sin(@1°))','Q=Rotate(P,@2°,O)','s=CircularSector(O,P,Q)'],[['Sector area','@0^2*@2*pi/360']],'Vary the local radius and angle of one sector.');
 if(n===39)return polar('Outer turn of a spiral',[knob('k',.1,.2,.05,.0001)],sym(2.7),
  ['c=Curve(@0*t*cos(t),@0*t*sin(t),t,0,4*pi)','s=Segment((-3*pi*@0,0),(4*pi*@0,0))'],
  [['Horizontal diameter','7*pi*@0'],['Whole shaded area','@0^2*((4*pi)^3-(2*pi)^3)/6']],'Match the horizontal diameter to 3 cm. The outer turn covers every direction exactly once.',
  ['d=Curve(@0*t*cos(t),@0*t*sin(t),t,2*pi,4*pi)']);
 if(n===40)return polar('Tangent to the unit circle',[angle('Parameter',40)],sym(1.6),['c=Circle((0,0),1)','P=(cos(@0°),sin(@0°))'],
  [['Gradient','-cos(@0°)/sin(@0°)']],'The tangent is vertical when the horizontal velocity is zero.',['s=Tangent(P,c)']);
}
function hyperbolic(n){
 if(n===3)return polar('Conic sections by eccentricity',[knob('Eccentricity',1,2,.2,.01)],sym(5),
  ['F=(0,0)','d=Line((1,0),(1,1))','c=Curve(@0*cos(t)/(1+@0*cos(t)),@0*sin(t)/(1+@0*cos(t)),t,-pi,pi)'],
  [['Eccentricity','@0']],'The ratio of distance to the focus and distance to the directrix is constant. Compare values below, at and above one.');
 if(n===5)return polar('Forces on a normalised catenary',[xval(1,0,1.8)],[-3,4,-1,7],
  ['f(x)=cosh(x)','P=(@0,f(@0))',vec('u',1,'sinh(@0)'),vec('v',-1,0),vec('w',0,'-sinh(@0)')],
  [['Arc length from minimum','sinh(@0)'],['Tension magnitude','cosh(@0)']],'Take unit horizontal tension and unit weight per length. The arrows show all three forces from a common origin.',['s=Tangent(P,f)']);
 if(n===13)return [['sinh(x)',-2,2],['cosh(x)',0,2],['tanh(x)',-3,3],['1/cosh(x)',0,3],['1/sinh(x)',.1,3],['1/tanh(x)',.1,3]].map(([f,a,b])=>polar('Inverse of '+f,[xval(1,a,b)],sym(4),
  ['f(x)='+f,'P=(@0,f(@0))','l=Line((0,0),(1,1))'],[['Inverse input','f(@0)'],['Inverse value','@0']],
  'Reflect the selected branch in the diagonal.',['Q=(f(@0),@0)','c=Curve(f(t),t,t,'+a+','+b+')','s=Segment(P,Q)']));
 if(n===16||n===18)return polar('Logarithmic inverse',[n===16?xval(2,1,4):xval(.5,-.98,.98)],sym(4.5),
  ['f(x)='+(n===16?'cosh(x)':'tanh(x)'),'l=Line((0,0),(1,1))','s=Line((@0,0),(@0,1))'],
  [['Inverse value','g(@0)'],['Composition','f(g(@0))'],...(n===16?[['Other logarithm','ln(@0-sqrt(@0^2-1))']]:[])],
  'Check the composition and the required range.',['g(x)='+(n===16?'ln(x+sqrt(x^2-1))':'ln((1+x)/(1-x))/2'),'P=(@0,g(@0))']);
 if(n===21||n===22)return graph('Hyperbolic addition and subtraction',[knob('A',1,3,-3),knob('B',.4,3,-3)],[-6,6,-1.5,1.5],
  ['f(x)=tanh(x)','P=(@0+@1,f(@0+@1))','Q=(@0-@1,f(@0-@1))'],
  [['Sum','y(P)'],['Sum from tanh A and tanh B','(f(@0)+f(@1))/(1+f(@0)*f(@1))'],['Difference','y(Q)'],['Difference from tanh A and tanh B','(f(@0)-f(@1))/(1-f(@0)*f(@1))'],['Double angle check','cosh(2*@0)-2*cosh(@0)^2+1']]);
 if(n===38)return graph('Second derivative and the original curve',[xval(),knob('a',1,3,-3),knob('b',.5,3,-3),knob('n',2,4,-4)],[-2,2,-10,10],
  ['f(x)=@1*cosh(@3*x)+@2*sinh(@3*x)','P=(@0,f(@0))'],[['Second derivative','g(@0)'],['n²y','@3^2*f(@0)']],'',['g(x)=@1*@3^2*cosh(@3*x)+@2*@3^2*sinh(@3*x)']);
 if(n===42)return graph('Derivatives of inverse sinh',[xval()],sym(3),['f(x)=ln(x+sqrt(1+x^2))','P=(@0,f(@0))'],
  [['First derivative','g(@0)'],['Second derivative','h(@0)'],['Third derivative','j(@0)'],['Equation residual','(1+@0^2)*j(@0)+3*@0*h(@0)+g(@0)']],
  '',['g(x)=1/sqrt(1+x^2)','h(x)=-x/(1+x^2)^(3/2)','j(x)=(2*x^2-1)/(1+x^2)^(5/2)']);
 if(n===43)return graph('Squared inverse cosh',[xval(2,1.01,5)],[.5,5.5,-1,6],
  ['f(x)=ln(x+sqrt(x^2-1))^2','P=(@0,f(@0))'],[['First derivative','g(@0)'],['Second derivative','h(@0)']],
  '',['g(x)=2*ln(x+sqrt(x^2-1))/sqrt(x^2-1)','h(x)=2/(x^2-1)-2*x*ln(x+sqrt(x^2-1))/(x^2-1)^(3/2)']);
 if(n===50)return graph('Odd powers in inverse tanh',[xval(.6,-.99,.99),knob('Term number',3,20,1,1)],[-1,1,-3,3],
  ['f(x)=ln((1+x)/(1-x))/2','P=(@0,f(@0))'],
  [['Current term','@0^(2*@1-1)/(2*@1-1)'],['Partial sum','y(Q)'],['Error','y(P)-y(Q)']],'',['Q=(@0,Sum(Sequence(@0^(2*k-1)/(2*k-1),k,1,@1)))']);
}
export function calculus(group,n){
 if(group==='a5'||group==='b4')return volume(n,group==='a5');
 return {b3:integration,b5:polars,b6:hyperbolic}[group](n);
}
