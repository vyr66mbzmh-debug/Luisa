import {extra} from './year-one-extra.js';
import {build,knob,plot,formula} from './year-one-tools.js';
import {arithmetic} from './worksheet-algebra.js';
import {expressionModels} from './expressions.js';

function transform(points,rules){
 const input=points.map(([x,y],i)=>'P'+i+'=('+x+','+y+')');
 return rules.map(([name,h,k,a,b])=>build(name,[knob('Fraction of transformation',0,0,1,.05)],[
  ...input,...points.map(([x,y],i)=>'Q'+i+'=('+x+'+@0*('+(a*x+h-x)+'),'+y+'+@0*('+(b*y+k-y)+'))')
 ],[-8,27,-15,13],points.map((_,i)=>'s'+i+'=Segment(P'+i+',Q'+i+')'),[],true));
}
const curves=list=>list.map(x=>formula(x));
const axis=(desc,commands)=>build(desc,[knob('Guide x',0)],commands.concat('l: x=@0'),[-9,9,-6,6],[],[],true);
export function groupModels(c,n,q,t){
 const detail=extra(c,n,q,t);if(detail)return detail;
 if(c===1){
  if(n===2)return [formula('4*m^2*n+5*m*n^2-2*m^2*n+m*n^2-3*m*n^2'),formula('3*x^2-5*x+2+3*x^2-7*x-12'),
   ...['2^5*2^3','2^6/2^2','(2^3)^2'].map(arithmetic),...curves(['3*(x+4)','5*(2-3*x)','6*(2*x-5*y)']),
   ...[['24','16'],['6*x','8*x^2'],['4*x*y^2','3*x*y']].map(([a,b])=>build('Common factors',[knob('Trial factor',1,1,24,1),knob('x',2,1,10,1),knob('y',1,1,10,1)],
    ['A=('+a.replace('x','@1').replace('y','@2')+'/@0,1)','B=('+b.replace('x','@1').replace('y','@2')+'/@0,2)'],[-1,28,-2,6],[],[['First quotient','x(A)'],['Second quotient','x(B)']],true)),
   ...curves(['10*x/5','20*x/2','40*x/24'])];
  if(n===10&&q===3)return build('Rectangle with a square cut out',[knob('x',4,2.1,6),knob('y',2,0,5)],
   ['a=3*@0-@1+4','b=@0+7','s=@0-2','p=Polygon((0,0),(a,0),(a,b),(0,b))','r=Polygon((a-s,b-s),(a,b-s),(a,b),(a-s,b))'],[-2,24,-2,15],[],[['Shaded area','Area(p)-Area(r)']]);
  if(n===21&&q===4)return [arithmetic('81^(1/4)'),formula('x*(2*x^(-1/3))^4')];
  if(n===21&&q===5)return [...curves(['(x^3/8)^(1/3)','(x^3/8)^(-2)/2']),
   build('MAT 2007 · Integer powers',[knob('r',1,-8,8,1),knob('s',0,-8,8,1)],['P=(@0,@1)'],[-9,9,-9,9],[],[['Ratio','6^(@0+@1)*12^(@0-@1)/(8^@0*9^(@0+2*@1))']],true)];
  if(n===30&&q===1&&t.includes('Expand and simplify'))return [arithmetic('(5√(5)-2)/(2√(5)-3)'),arithmetic('(√(5)+3)*(√(5)-2)*(√(5)+1)'),arithmetic('(3√(3)+7)/(3√(3)-5)'),...curves(['x*(4-√(6))=10','y*(1+√(2))-√(2)=3'])];
  if([9,12,13,14,15,17,19].includes(n))return expressionModels(t,'');
 }
 if(c===3&&n===5)return [axis('Two straight lines',['a: 3*x+y=8','b: 2*x-3*y=9']),axis('Line and quadratic',['a: x+2*y=3','b: x^2+3*x*y=10'])];
 if(c===4){
  if(n===2||n===4)return expressionModels(t,'');
  if(n===14)return curves(['(3-x)^2*(3+x)^2*(1-x)','-x^2*(x-9)*(x^2-3)','(x-6)*(x-2)^2*(x+2)^2','(x^2-1)^2*(3-x)','x^3-x^2-x+1']);
  if(n===24||n===25)return (n===24?[[2,4],[2,-2],[-4,-2],[3,8],[-3,-8]]:[[2,5],[3,-3],[-2,-6]]).map(([a,b],i)=>{
   const d=n===24?'x':'x^2';
   return plot('Pair ('+'abcde'[i]+')',a+'/'+d,[knob('Input',1)],[-8,8,-8,8],['g(x)='+b+'/'+d,'Q=(@0,g(@0))']);
  });
  if(n===33)return [formula('(x^2+1)^10=2*x-x^2-2'),axis('MAT 2013',['c: x^4-y^2=2*y+1']),plot('MAT 2010','(x-1)^2',[knob('x',1),knob('k',1)],[-7,7,-5,10],['g(x)=@1*x'])];
  if(n===40&&q===7)return transform([[4,-1]],[['f(x−2)',2,0,1,1],['f(x)+3',0,3,1,1]]);
  if(n===43&&q===7)return transform([[2,-3]],[['f(2x)',0,0,.5,1],['4f(x)',0,0,1,4]]);
  if(n===43&&q===8)return transform([[-2,8]],[['f(x/2)',0,0,2,1]]);
  if(n===45)return transform([[4,3],[1,0],[6,-4]],[['f(x+1)',-1,0,1,1],['f(2x)',0,0,.5,1],['3f(x)',0,0,1,3],['f(x)−1',0,-1,1,1],['f(x/4)',0,0,4,1],['f(−x)',0,0,-1,1],['−f(x)',0,0,1,-1]]);
  if(n===46)return ['x','(x+3)','(3*x)'].map(v=>plot('Cubic · '+v,v+'^2*(9-2*'+v+')',[knob('x',1)],[-6,7,-9,32]));
  if(n===47)return [build('P to Q',[knob('a',1,.1,4,.1)],['P=(2,1)','Q=(4,1)','M=(2/@0,1)'],[-2,8,-3,3],[],[],true),...transform([[2,1]],[['f(x−4)',4,0,1,1],['3f(x)',0,0,1,3],['½f(x)−4',0,-4,1,.5]])];
  if(n===48)return transform([[-1,0],[0,2],[1,2],[2,0]],[['y+2=f(x)',0,-2,1,1],['½y=f(x)',0,0,1,2],['y−3=f(x)',0,3,1,1],['3y=f(x)',0,0,1,1/3],['2y−1=f(x)',0,.5,1,.5]]);
 }
 if(c===12&&n===17)return ['2*x^2-3*x','4-9*x^3','5*x+1','@1*x','6*x-3+@1*x^2'].map((e,i)=>plot('Gradient · '+(i+1),e,[knob('Input',1),...i>2?[knob(i===3?'Trial a':'Trial p',1)]:[]],[-5,5,-12,12],[],['l=Tangent(P,f)']));
 if(c===14){
  if(n===2)return [...['5^x','3^y','2^(2*x-1)','7^(1-y)','11^(x+3*y)'].map(t=>plot(t,t.replaceAll('x','@0').replaceAll('y','@1'),[knob('x',3),knob('y',-1)],[-4,6,-1,140])),arithmetic('6^8/6^2'),formula('y^3*(y^9)^2'),arithmetic('(2^5*2^9)/2^8'),formula('√(x^8)'),
   build('Line of best fit',[knob('Gradient',1,-2,5,.01),knob('Intercept',0,-2,9,.01)],['A=(1.2,5.8)','B=(2.1,7.4)','C=(3.5,9.4)','D=(4,10.3)','E=(5.8,12.8)','l: y=@0*x+@1'],[-2,9,-1,15],[],[],true)];
  if(n===5)return curves(['3^x','2^x','1.5^x','(1/2)^x']);
  if(n===44&&t.includes('12e'))return [plot('Exponential equation','exp(x)+12*exp(-x)',[knob('Input',1)],[-3,4,0,20],['l: y=7']),plot('Product of exponentials','3^x*exp(4*x-1)',[knob('Input',0)],[-2,2,0,12],['l: y=5'])];
 }
}
