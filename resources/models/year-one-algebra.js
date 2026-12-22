import {build,plot,knob,formula} from './year-one-tools.js';
import {arithmetic} from './worksheet-algebra.js';
import {furtherExercises} from './further-exercises.js';
import {exercises} from './exercises.js';
const mm=[-10,12,-10,12];
const param=(title,v)=>knob(title,v,-15,15);
function distance(a,b,c,d){
 return build('Distance between two points',[param('A x',a),param('A y',b),param('B x',c),param('B y',d)],['A=(@0,@1)','B=(@2,@3)','s=Segment(A,B)'],mm,['C=(@2,@1)','p=Polygon(A,C,B)'],[['Distance','Distance(A,B)']],true);
}
function paths(points){
 const names='ABCD'.slice(0,points.length),readouts=[];
 const commands=points.map((v,i)=>names[i]+'=('+v+')');
 for(let i=0;i<points.length;i++){
  const a=names[i],b=names[(i+1)%points.length];
  readouts.push([a+b,'Distance('+a+','+b+')'],['Gradient '+a+b,'(y('+a+')-y('+b+'))/(x('+a+')-x('+b+'))']);
 }
 return build('Vertices and gradients',[param('Trace x',0)],[...commands,'p=Polygon('+names.split('').join(',')+')','l: x=@0'],mm,[],[...readouts,['Area','Area(p)']],true);
}
function markers(a,b,union){
 const points=[...new Set([...a,...b])];
 return build(union?'Union':'Intersection',[knob('Element',1,1,Math.max(...points),1)],
 ['c=Circle((-1.4,0),2.6)','d=Circle((1.4,0),2.6)',...points.map((p,i)=>'t'+i+'=Text("'+p+'",('+(a.includes(p)?b.includes(p)?0:-2.5:2.5)+','+(i%2?-.7:.7)+'))')],[-5,5,-4,4],[],
 [['Belongs (1 = yes)','If('+(union?'@0>=1':'@0>='+Math.min(...b)+'&&@0<='+Math.max(...a))+',1,0)']]);
}
function choose(n,k){
 return build('Binomial coefficient',[knob('n',n,0,60,1),knob('r',k,0,n,1)],['P=(@1,nCr(@0,@1))'],[-1,n+2,-1,Math.max(3,2**n*.6)],[],[['Coefficient','nCr(@0,@1)']],true);
}
export function elementary(c,n,q,t){
 if(c===1){
  if(n===10&&q===5)return formula('(2*x+5*y)*(3*x-y)*(2*x+y)');
  if(n===24&&t.includes('surd'))return plot('Multiply the surd','sqrt(5)*sqrt(x)',[knob('Second radicand',1,0,25,1)],[0,25,0,13]);
 }
 if(c===2){
  if(n===8&&q===4)return build('L shape · target 44 m²',[knob('x (m)',2,.1,8,.1)],['p=Polygon((0,0),(2*@0,0),(2*@0,@0+3),(@0,@0+3),(@0,@0),(0,@0))'],[-1,17,-1,12],[],[['Area','Area(p)'],['Difference from 44','Area(p)-44']]);
  if(n===12&&t.includes('Expand'))return ['(x+9)^2','(x-5)^2'].map(formula);
  if([5,37].includes(n)&&/formula|discriminant|distinct real/i.test(t))return plot('Quadratic coefficients','@1*x^2+@2*x+@3',[param('x',0),param('a',1),param('b',0),param('c',0)],[-8,8,-8,8],[],['d=Text( @2^2-4*@1*@3,(-5,6))']);
 }
 if(c===3){
  if(n===9&&q===6)return build('Two constraints',[param('k',1)],['g: y=@0*x-5','h: 4*x^2-x*y=6','l: x=1','P=(1,@0-5)'],mm,[],[['Residual at P','4-y(P)-6']],true);
  if(n===17&&q)return q===3?markers([1,2],[3,4],false):markers([1,2,3],[3,4,5],q===2);
  if(n===18)return [plot('Even integers','2*x',[knob('Integer',1,-10,10,1)]),plot('Powers of 2','2^x',[knob('Exponent',1,1,8,1)],[0,8,0,260]),build('Products of primes',[knob('First prime index',1,1,6,1),knob('Second prime index',2,1,6,1)],['a={2,3,5,7,11,13}','P=(Element(a,@0),Element(a,@1))'],[0,15,0,15],[],[['Product','x(P)*y(P)']],true)];
  if(n===19&&q)return q===1?plot('Odd integers','2*x+1',[knob('Integer',1,-10,10,1)]):build('Set of real numbers',[knob('Test value',5,-1,12)],['g: '+['','','x>5','x<5||x>7','x>=5&&x<=7'][q],'P=(@0,0)'],[-1,12,-3,3],[],[],true);
  if(n===23&&t.includes('Solve'))return [formula('x^2+5*x≥-4'),formula('x^2<9')];
 }
 if(c===4&&[5,6].includes(n))return plot('Degree and leading term','@1*x^@2',[param('Input',1),param('Leading coefficient',1),knob('Degree',n===5?4:2,1,6,1)],[-3,3,-10,10]);
 if(c===5){
  if(n===4)return build('Vertical line',[param('Horizontal position',2)],['g: x=@0'],[-6,6,-5,5],[],[],true);
  if(n===16&&q===9)return build('Collinearity',[param('Input',2)],['A=(2,3)','B=(4,4)','C=(10,7)','P=(@0,0)'],mm,['g=Line(A,B)'],[['Distance of C from AB','Distance(C,g)']],true);
  if(n===16&&q===10)return build('Variable scale',[param('a',1)],['A=(-2*@0,5*@0)','B=(0,4*@0)','C=(6*@0,@0)'],mm,['l=Line(A,C)'],[['Deviation','Distance(B,l)']],true);
  if(n===32&&q===3)return paths(['-6,2','4,8','6,1','-9,-8']);
  if(n===33&&q===10)return paths(['-1,5','7,1','5,-3','-3,1']);
  if(n===35)return distance(1,6,5,9);
  if(n===36)return [distance(3,4,5,7),distance(5,1,6,-3),distance(0,-2,-1,3)];
  if(n===38)return build('Intercepts and intersection',[param('First constant',4),param('Second constant',8)],['l: 2*y=x+@0','m: x+y=@1','Q=(0,@0/2)','R=(0,@1)','P=Intersect(l,m)'],mm,['p=Polygon(P,Q,R)'],[['PQ','Distance(P,Q)'],['Area','Area(p)']],true);
  if(n===40&&q===8)return paths(['2,7','5,-6','8,-6']);
  if(n===44)return {...build('Fit to the printed scatter',[knob('Gradient',1),knob('Intercept',0)],['p={(1.6584,6.0904),(2.7600,5.3663),(3.4800,7.1892),(3.9599,6.3959),(4.4399,6.0904),(4.6946,7.7068),(5.3999,7.0365),(6.1199,7.9303),(6.8044,7.3419),(7.5599,8.7053),(8.4844,7.1354),(1.3200,3.2596),(2.1673,4.1942),(3.0665,4.1792),(6.8196,8.8267),(5.9822,8.4629),(6.9099,8.0831),(5.7507,6.5245),(5.0222,6.9347),(4.6567,6.7310),(4.9340,6.4086),(3.9625,5.8839),(3.3848,5.7795),(6.7199,1.7062)}','l: y=@0*x+@1'],[-1,11,-1,11],[],[],true),note:'The source axes have no numbered scale. Each axis here runs from 0 to 10.'};
  if(n===42)return build('Shortest distance',[param('Trial x',2)],['O=(0,0)','l: 3*x+4*y=25','P=(@0,(25-3*@0)/4)','s=Segment(O,P)'],mm,['h=PerpendicularLine(O,l)'],[['Trial length','Distance(O,P)'],['Minimum','Distance(O,l)']],true);
 }
 if(c===6){
  if(n===9)return build('Radius as hypotenuse',[knob('Radius',4,1,8),knob('Angle',45,0,360,1)],['O=(0,0)','c=Circle(O,@0)','P=(@0*cos(@1°),@0*sin(@1°))','T=(x(P),0)','p=Polygon(O,P,T)'],mm,[],[['x² + y²','x(P)^2+y(P)^2']],true);
  if(n===35)return build('Angle in a semicircle',[knob('Position',60,1,179,1)],['O=(0,0)','c=Circle(O,5)','A=(-5,0)','C=(5,0)','B=Rotate(C,@0°,O)','p=Polygon(A,B,C)'],[-7,7,-6,6],['g=Angle(A,B,C)']);
 }
 if(c===7){
  if(n===6)return build('Quotient and remainder',[knob('Dividend',11,1,50,1),knob('Divisor',4,1,10,1)],['P=(floor(@0/@1),@0-@1*floor(@0/@1))'],[-1,15,-1,11],[],[['Quotient','x(P)'],['Remainder','y(P)']],true);
  if(n===31)return build('Five-digit sums',[4,7,2,3,1].map((x,i)=>knob('Digit '+(i+1),x,i?0:1,9,1)),['P=(@0+@1+@2+@3+@4,0)','l: x=43','m: x=39'],[0,46,-4,4],[],[['Sum','x(P)']],true);
  if(n===33)return plot('Cube and nearest multiple of 9','x^3-9*round(x^3/9)',[knob('Integer',1,-10,10,1)],[-10,10,-5,5]);
 }
 if(c===8){
  if([5,17].includes(n)){
   const p=furtherExercises('E23.1','Pascal',exercises['fm-10-21/E23.1'])[0];p.params[0][1]=n===5?6:5;return p;
  }
  if(n===14)return plot('Factorial','x!',[knob('Objects',3,0,10,1)],[0,6,0,140]);
  if(n===15)return [arithmetic('5*4*3*2*1'),choose(5,3),plot('Factorial','x!',[knob('n',0,0,7,1)]),...[1,0,2,18].map(r=>choose(20,r))];
  if(n===18)return [choose(50,13),choose(35,17)];
  if(n===19)return [choose(10,3),choose(10,7),choose(14,5),choose(14,9)];
 }
}
