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
  ['p=Polyline((-2,0),(-3,0),(-3,3),(3,3),(3,0),(2,0))','f(x)=sqrt(4-x^2)','r=sqrt(max(0,4-@0^2))','s=Segment((r,@0),(3,@0))','t=Segment((-r,@0),(-3,@0))'],
  [['Inner radius','r'],['Slice area','pi*(9-r^2)'],['Volume','pi*(27-Integral(4-x^2,0,2))']],'The cavity extends as far as y = 2.');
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
 if(group==='a5')return volumes(n,t);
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
