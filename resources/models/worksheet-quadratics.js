import {graph} from './worksheet-algebra.js';

// Keep the unsimplified lengths and left/right sides from the printed diagrams.
const shapes={
 '2.6.26':{
  15:['x(x-8)=65',8,'Rectangle area (cm²)'],
  16:['x(x+10)+3*2=45',0,'Compound area (cm²)']
 },
 '2.6.27':[
  ['x(x-2)=24',2,'Rectangle area (cm²)'],
  ['(x+3)(x+1)/2=24',0,'Triangle area (cm²)'],
  ['2(x+6)(x-1)=60',1,'Cuboid volume (m³)'],
  ['(x+x+4)(x-3)/2=36',3,'Trapezium area (cm²)'],
  ['x(x+1)+3x=96',2,'Compound area (cm²)'],
  ['2((x+8)(x-1)+(x+8)(x+2)+(x-1)(x+2))=174',1,'Cuboid surface area (m²)']
 ],
 '2.6.28':[
  ['(4x-1)(x+1)+x^2=13',1/3,'Compound area (cm²)'],
  ['2πx^2+2πx(3x-1)=78π',1/3,'Cylinder surface area (cm²)'],
  ['(x+5+5x+3)(2x-1)/2=30',.5,'Trapezium area (cm²)'],
  ['(x+1)^2+(3x-2)^2=(4x-3)^2',.75,'Squared lengths (cm²)']
 ],
 '2.6.45':[
  ['x(x-3)>10',3,'Rectangle area (cm²)'],
  ['3(x-1)(x-3)>45',3,'Cuboid volume (cm³)'],
  ['6(x+5)>4x(x+1)/2',0,'Rectangle and triangle areas (cm²)'],
  ['(2x+1)(x+4)<49',-.5,'Lawn area (m²)']
 ]
};

function matchRoots(a,b){
 return {kind:'construction',desc:'Recover a quadratic from its roots',axes:true,independentAxes:true,
  params:[['Leading coefficient',1,1,5,1],['Linear coefficient',1,-20,20,1],['Constant',1,-50,50,1]],
  bounds:[-10,10,-55,60],commands:['A=('+a+',0)','B=('+b+',0)','f(x)=@0*x^2+@1*x+@2'],
  readouts:[['Value at A','f(x(A))'],['Value at B','f(x(B))']],
  note:'Use the given information to locate the two roots. Adjust the coefficients so the parabola passes through both points.'};
}

export function worksheetQuadratics(id,i){
 const row=shapes[id]?.[i];
 if(row){
  const [eq,lower,desc]=row,m=graph(eq);
  m.desc=desc;m.params[0][1]=Math.ceil(lower)+1;
  m.bounds[0]=Math.min(-1,lower-1);
  if(id==='2.6.26'&&i===15)m.bounds[3]=130;
  if(id==='2.6.28'&&i===3)m.bounds=[-1,5,-5,70];
  m.note='Compare '+eq+' on the graph. Check which values of x are consistent with every labelled length and the shape shown.';
  return m;
 }
 if(id==='2.6.23'&&i>=8)return matchRoots(...[['8','-5'],['-6','-7'],['3','-5']][i-8]);
 if(id==='2.6.32'&&i>=15){
  const target=['two integer roots of opposite sign','two real roots that cannot be found by factorising over the integers','two roots including zero','two fractional roots with one twice the other','a quadratic with no real roots'][i-15];
  return {kind:'construction',desc:'Design a quadratic',axes:true,independentAxes:true,bounds:[-6,6,-16,20],
   params:[['a',1,1,12,1],['b',2,-16,16,1],['c',1,-16,16,1]],
   commands:['f(x)=@0*x^2+@1*x+@2'],readouts:[['Discriminant','@1^2-4*@0*@2']],
   note:'Adjust a, b and c in ax² + bx + c. Aim for '+target+'. Check the intercepts.'};
 }
 if(id==='2.6.34'){
  if(i===14)return matchRoots('(3+sqrt(37))/2','(3-sqrt(37))/2');
  if(i===15){
   const m=graph('x+3/x=7');m.bounds=[-2,9,-3,10];return m;
  }
  if(i===16)return graph('4x^2-4x+1=0');
 }
 if(id==='2.6.40'&&i>=9){
  const m=graph(['x^2+5x+2=0','x^2+3x-8=0','3x^2+2x-9=0'][i-9]);
  m.params[0][4]=.001;return m;
 }
}
