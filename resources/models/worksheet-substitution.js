import {graph} from './worksheet-algebra.js';

const formulae=[
 ['x^2+2x',{x:5}],['a^3-5a',{a:3}],['2d^2+5d',{d:-4}],['3x^3+5x^2-6',{x:-2}],
 ['3a+5b',{a:7,b:-2}],['p^2+pq',{p:-6,q:2}],['(2d+e^2)/(de)',{d:5,e:-2}],['3ab^2/4',{a:5,b:-.5}],
 ['a=4b-7',{},'b'],['y=x^2+5',{y:9},'x'],['e=(c+d)/5',{},'d'],['x=2a^2-cd',{},'a'],
 ['y=x/(x-3)',{},'x'],['b=(5-2a)/(3a+2)',{},'a']
];
const science=[
 ['v=u+at','u'],['A=2πr^2+πdh','d'],['s=(u+v)t/2','t'],['v^2=u^2+2as','u'],['v=w√(A^2-x^2)','w']
];
const factors={2:'8x-2x^2',3:'15bc+10abc',4:'9a^3bc^2+15ab^2c',10:'2x^2-98',15:'2x^3+9x^2-5x'};

function rectangle(w,h,params,max,perimeter=false){
 return {kind:'construction',desc:perimeter?'Perimeter from expressions':'Area from expressions',params,bounds:[-1,max,-1,max],
  commands:['A=(0,0)','B=('+w+',0)','C=('+w+','+h+')','D=(0,'+h+')','p=Polygon(A,B,C,D)'],
  readouts:[['AB','Distance(A,B)'],['BC','Distance(B,C)'],perimeter?['Perimeter','2*(Distance(A,B)+Distance(B,C))']:['Area','Area(p)']],
  note:'Change a letter in the side lengths. Predict how the '+(perimeter?'perimeter':'area')+' changes.'};
}
function variable(name,n=2){return [name,n,1,5,.1]}

export function worksheetSubstitution(id,i){
 if(id==='2.1.02'&&i===22)return rectangle('2*@0','5*@1',[variable('x'),variable('y')],16);
 if(id==='2.1.02'&&i===23)return {kind:'construction',desc:'Compound area',params:[variable('x'),variable('y')],bounds:[-1,24,-1,20],
  commands:['A=(0,0)','B=(8*@0,0)','C=(8*@0,4*@1)','D=(2*@0,4*@1)','E=(2*@0,7*@1)','F=(0,7*@1)','p=Polygon(A,B,C,D,E,F)'],
  features:['G=(0,y(D))','s=Segment(D,G)'],readouts:[['Area','Area(p)']],note:'Vary x and y independently. How can you split the shape into two rectangles?'};
 if(id==='2.1.04'){
  if(i===16)return rectangle('@0+5','@0',[variable('x')],12,true);
  if(i===17)return rectangle('2*@0-3','2*@0-3',[['x',3,1.6,5,.1]],9,true);
  // The last side exceeds the other two combined whenever a and b are positive.
  if(i===18){
   const m=graph('(ab+3)+(2ab-7)+(4ab+a)');
   m.note='Compare the algebraic sum with the triangle inequality. Can the three lengths form a triangle for positive a and b?';
   m.readouts.push(['First two minus last','(@0*@1+3)+(2*@0*@1-7)-(4*@0*@1+@0)']);
   return m;
  }
 }
 if(id==='2.1.11'&&i===31)return rectangle('4*@0*@1','6*@0^2',[variable('a'),variable('b')],36);
 if(id==='2.1.17'&&i>=30){
  const n=[20,18,25,16,28,-4][i-30];
  return {kind:'construction',desc:'Build a combination of a, b and c',params:['a','b','c'].map(k=>['Coefficient of '+k,1,-8,8,1]),
   commands:['A=(0,0)','B=(8*@0,0)','C=(x(B)-3*@1,0)','D=(x(C)+4*@2,0)','u=Vector(A,B)','v=Vector(B,C)','w=Vector(C,D)','t: x='+n],
   axes:true,bounds:[-20,38,-4,4],readouts:[['Total','x(D)'],['Target',String(n)]],note:'Start at zero. Each move adds a multiple of a, b or c. Can you reach the target line?'};
 }
 if(id==='2.1.20'&&i===15)return graph('-3x-7y=2.5',{y:1.5});
 if(id==='2.1.27'&&i===8)return graph('y^3=5x-a');
 if(id==='2.1.31'){
  const [eq,subject]=science[i],m=graph(eq,i===4?{A:5,x:2}:{},{subject});
  if(i===4)m.params[0][0]='Trial ω';
  m.note='The horizontal axis represents '+(i===4?'ω':subject)+'. Adjust the other quantities in the printed formula. Compare both sides to check each rearrangement.';
  return m;
 }
 if(id==='2.1.32'&&i>=9)return graph(['a^2x-1=c-bx','2ax-1=b+c^2x','a-b^3x=2-cx'][i-9]);
 if(id==='2.1.36'&&i<4){
  const [first,second]=[['2*@0+1','2*@1+1'],['@0','@0+1'],['2*@0','2*@0+2'],['(2*@0+1)^2','(2*@1+1)^2']][i];
  const params=[['n',1,-4,4,1]];
  if(i===0||i===3)params.push(['m',2,-4,4,1]);
  return {kind:'construction',desc:'Integer pairs',params,axes:true,bounds:i===3?[-5,90,-3,3]:[-11,11,-3,3],
   commands:['A=('+first+',0)','B=('+second+',0)'],readouts:[['A',first],['B',second]],
   note:'Track the two positions as the integers change. Which choices produce distinct numbers with the required pattern?'};
 }
 if(id==='2.1.40'){
  const [eq,given,subject]=formulae[i];return graph(eq,given,{subject});
 }
 if(id==='2.1.41'&&i===9){
  const m=graph('3√12/(2-√3)=c+d√3');m.params.forEach(p=>{p[1]=1;p[2]=-30;p[3]=30;p[4]=1});
  m.bounds=[-30,30,-8,52];m.note='Try integer values for c and d. Check the equality by rationalising the denominator.';return m;
 }
 if(id==='2.2.02'&&i===26)return rectangle('@0+5','@0',[variable('x')],12);
 if(id==='2.2.02'&&i===27)return {kind:'construction',desc:'Variable base and height',params:[['x',3,1.7,5,.1]],bounds:[-1,21,-1,12],
  commands:['A=(0,0)','B=(4*@0,0)','C=(2*@0,3*@0-5)','p=Polygon(A,B,C)','H=(x(C),0)','s=Segment(C,H)'],
  readouts:[['Base','x(B)'],['Height','y(C)'],['Area','Area(p)']],note:'Vary x in both expressions. How does the area change?'};
 if(id==='2.2.16'&&i>=18){
  const expr=['a(x+b)+c(x+d)','(x+a)(x+b)-x^2+c','(x+a)(x+b)-x^2+c(x+d)'][i-18];
  const m=graph(expr+'=5x+18');
  m.params.slice(1).forEach(p=>p[4]=1);
  m.note='Try '+expr+'. Change the coefficients so the graphs agree everywhere.';return m;
 }
 if(id==='2.2.30'&&i===15)return graph('(3x-1)(x+a)^2=3x^3-19x^2+bx-9');
 if(id==='2.2.31'&&i in factors)return graph(factors[i]);
}
