import {integer,model,variable} from './year-two-tools.js';

const step=(name,x,limit=20)=>integer(name,x,-limit,limit);
const pair=(name,x,y)=>[step(name+' horizontal',x),step(name+' vertical',y)];
const coordinate=(letter,i)=>letter+'=(@'+i+',@'+(i+1)+')';
const components=(from,to)=>[[from+to+' horizontal','x('+to+')-x('+from+')'],[from+to+' vertical','y('+to+')-y('+from+')']];
const vector=(a,b,name='u')=>name+'=Vector('+a+','+b+')';
const measure=(x,y)=>{
 const a='(180*atan2('+x+','+y+')/pi)';
 return [['Magnitude','sqrt('+x+'^2+'+y+'^2)'],['Bearing (°)','If('+x+'^2+'+y+'^2>0,'+a+'-360*floor('+a+'/360))']];
};
function bearing(x,y,target=false){
 const r=target?200:12;
 return model(target?'Fit a bearing of 007°':'Magnitude and bearing',
  target?[integer('East',21,1,50),variable('Trial p',70,1,195,.01)]:[step('East',x,10),step('North',y,10)],
  ['O=(0,0)','A=(@0,0)','B=(@0,@1)','N=(0,'+r+')','u=Vector(O,B)','n=Ray(O,N)','a=Segment(O,A)','b=Segment(A,B)',
   ...(target?['v=Ray(O,(sin(7°),cos(7°)))']:[])],
  target?[-40,90,-20,215]:[-13,13,-13,13],
  target?'Keep the eastward component at 21. Adjust the northward component so the vector follows the ray at 007°.':
   'Measure clockwise from north. Negative eastward steps go west. A zero vector has no bearing.',
  measure('@0','@1'),['c=Angle(B,O,N)']);
}
function combinations(p,q,r,s,coeff,reference){
 const [m,n]=coeff;
 const base=[...pair('First vector',p,q),...pair('Second vector',r,s)];
 const name=reference?'p and q':'a and b';
 const limit=reference?27:11;
 const bounds=reference?[-28,28,-6,45]:[-limit,limit,-limit,limit];
 const basic=['O=(0,0)','A=(@0,@1)','B=(@2,@3)','u=Vector(O,A)','v=Vector(O,B)'];
 const make=(a,b,title,parallel)=>model(title,base.map(p=>p.slice()),
  [...basic,...(parallel?['R=(-9,13)','w=Vector(O,R)']:[])],bounds,
  'The two arrows from O represent '+name+'. Predict the endpoint after placing the scaled arrows head to tail.'+
  (parallel?' Compare the direction of the result with OR.':''),
  [...components('O','C'),...(parallel?[['Determinant with OR','x(C)*y(R)-y(C)*x(R)']]:[])],
  ['D=('+a+'*@0,'+a+'*@1)','C=(x(D)+('+b+')*@2,y(D)+('+b+')*@3)','d=Vector(O,D)','e1=Vector(D,C)','z=Vector(O,C)']);
 return [make(1,1,'Resultant of '+name,false),make(m,n,reference?'8p − 2q and parallelism':'2a − b',reference)];
}
function displacement(){
 return model('E, F and the reversed journey',[...pair('E',2,3),...pair('EF',9,6),...pair('D',5,-1)],
  [coordinate('E',0),coordinate('D',4),'F=(@0+@2,@1+@3)','u=Vector(E,F)','s=Segment(D,E)'],[-3,15,-4,12],
  'Start the given displacement at E. Compare the journey from D to E with the journey back.',
  [['F horizontal','x(F)'],['F vertical','y(F)'],...components('D','E'),...components('E','D')],['v=Vector(D,E)','w=Vector(E,D)']);
}
function numerical(t){
 if(t.includes('EF=')&&t.includes('(2,3)')&&t.includes('(5,-1)'))return displacement();
 if(t.includes('magnitude')&&t.includes('bearing'))return bearing(8,6);
 if(t.includes('8p-2q'))return combinations(2,5,17,7,[8,-2],true);
 if(t.includes('007'))return bearing(21,70,true);
 if(t.includes('2a-b'))return combinations(3,4,-1,2,[2,-1],false);
 if(t.includes('3a+4b'))return model('Horizontal resultant',[...pair('a',3,4),step('b horizontal',-1),variable('Trial y',1,-6,6,.1)],
  ['O=(0,0)','A=(@0,@1)','B=(@2,@3)','u=Vector(O,A)','v=Vector(O,B)','C=(3*@0,3*@1)','D=(x(C)+4*@2,y(C)+4*@3)','w=Vector(O,C)','s=Vector(C,D)'],
  [-5,15,-10,19],'Adjust y until the end of the route 3a + 4b lies on the horizontal axis.',components('O','D'),['z=Vector(O,D)']);
 if(t.includes('bearing')||t.includes('north'))return t.includes('equaldistances')?bearing(4,4):
  t.includes('west')||t.includes('{-4')||t.includes('}-4')?bearing(-4,3):bearing(7,3);
 if(t.includes('twocolumns'))return model('Journey in two legs',[...pair('A',1,1),...pair('B',4,1),...pair('C',4,5)],
  [coordinate('A',0),coordinate('B',2),coordinate('C',4),vector('A','B'),vector('B','C','v')],[-2,9,-2,8],
  'Trace AB followed by BC. Compare the sum with the direct route.',[...components('A','B'),...components('B','C'),...components('A','C')],['w=Vector(A,C)']);
 if(t.includes('reversingthejourney')||t.includes('vectorFG')){
  const fg=t.includes('vectorFG'),a=fg?'F':'A',b=fg?'G':'B';
  return model('Displacement from '+a+' to '+b,fg?[...pair('F',5,6),...pair('G',8,-1)]:[...pair('A',4,-2),...pair('B',1,3)],
   [coordinate(a,0),coordinate(b,2),vector(a,b)],[-4,12,-5,10],
   'Subtract the starting coordinates from the finishing coordinates. Reverse the direction and compare signs.',
   [...components(a,b),...components(b,a)],[vector(b,a,'v')]);
 }
 if(t.includes('AB=')&&t.includes('(5,6)'))return model('Travel from A to B',[...pair('A',5,6),...pair('AB',3,4)],
  ['A=(@0,@1)','B=(@0+@2,@1+@3)','u=Vector(A,B)'],[-2,13,-2,14],
  'Move the starting point while keeping the displacement unchanged.',[['B horizontal','x(B)'],['B vertical','y(B)']]);
 if(t.includes('u=(3,2)'))return model('Scalar multiples',[...pair('u',3,2),variable('Scalar',2,-4,4,.1)],
  ['O=(0,0)','A=(@0,@1)','B=(@2*@0,@2*@1)','u=Vector(O,A)','v=Vector(O,B)'],[-14,14,-10,10],
  'Use positive and negative multipliers. Compare directions and lengths.',components('O','B'));
 if(t.includes('(6,-9)'))return model('Opposite directions',[...pair('First',6,-9),...pair('Second',-2,3)],
  ['O=(0,0)','A=(@0,@1)','B=(@2,@3)','u=Vector(O,A)','v=Vector(O,B)'],[-10,10,-11,9],
  'Compare the two component ratios. Check whether the arrows lie along the same line.',
  [['Horizontal ratio','@0/@2'],['Vertical ratio','@1/@3'],['Determinant','@0*@3-@1*@2']],['l=Line(A,O)']);
}
function symbolic(t){
 // These basis vectors are schematic, with the multipliers and divisions
 // fixed to those shown in the supplied question diagrams.
 const shape=(desc,params,commands,bounds,note,readouts,features)=>
  ({...model(desc,params,commands,bounds,note,readouts,features),axes:false});
 if(t.includes('BC=2AD'))return shape('Trapezium ABCD',[...pair('x',-2,5),...pair('y',4,0)],
  ['A=(0,0)','B=(@0,@1)','D=(@2,@3)','C=(@0+2*@2,@1+2*@3)','u=Vector(A,B)','v=Vector(A,D)','s=Segment(B,C)','r=Segment(D,C)'],
  [-5,10,-2,8],'AB represents x and AD represents y. Keep BC equal to twice AD. Trace each route from D.',
  [...components('D','B'),...components('D','C')],['w=Vector(D,B)','z=Vector(D,C)']);
 if(t.includes('OP:PM=1:3'))return shape('Triangle OMN',[...pair('p',3,2),...pair('q',7,-1)],
  ['O=(0,0)','P=(@0,@1)','Q=(@2,@3)','M=(4*@0,4*@1)','N=(2*@2,2*@3)','R=Midpoint(P,N)','s=Segment(O,M)','d=Segment(M,N)','h=Segment(O,N)','l=Segment(P,N)','u=Vector(O,P)','v=Vector(O,Q)'],
  [-2,18,-5,11],'OP is p and OQ is q. Vary the two directions. Which component ratio links QR to OP?',
  [...components('Q','P'),...components('P','N'),...components('Q','R')],['w=Vector(Q,P)','z=Vector(P,N)','k=Vector(Q,R)']);
 if(t.includes('MZ:ZQ=1:2'))return shape('Parallelogram PQRS',[...pair('a',-2,-2),...pair('b',12,0)],
  ['P=(0,0)','M=(@0,@1)','Q=(@2,@3)','S=(2*@0,2*@1)','R=(x(S)+@2,y(S)+@3)','u=Vector(P,M)','v=Vector(P,Q)','d=Segment(M,S)','s=Segment(S,R)','l=Segment(Q,R)','h=Segment(M,Q)','Z=M+(1/3)*Vector(M,Q)'],
  [-7,15,-7,3],'PM represents a and PQ represents b. Use the marked division of MQ to test collinearity from P.',
  [...components('P','R'),...components('M','Q'),...components('P','Z')],['r=Vector(P,R)','w=Vector(M,Q)','z1=Vector(P,Z)']);
 if(t.includes('parallelogram')&&t.includes('(1,1)'))return shape('Translate D by AB',[...pair('D',1,1),...pair('AB',-9,13),...pair('Trial AD',11,-2)],
  ['D=(@0,@1)','A=(@0-@4,@1-@5)','B=(x(A)+@2,y(A)+@3)','C=(@0+@2,@1+@3)','u=Vector(A,B)','s=Segment(B,C)','d=Segment(D,A)','r=Segment(C,D)'],
  [-25,6,-4,21],'A is free because only D and AB are given. Move A by changing AD. Which point stays fixed when D and AB stay fixed?',
  [['C horizontal','x(C)'],['C vertical','y(C)'],...components('D','C')],['w=Vector(D,C)']);
 if(t.includes('OY:YX=2:1'))return shape('Midpoint X and divider Y',[...pair('a',2,0),...pair('b',1,1)],
  ['O=(0,0)','P=(6*@0,6*@1)','Q=(6*@2,6*@3)','X=Midpoint(Q,P)','Y=O+(2/3)*Vector(O,X)','u=Vector(O,P)','v=Vector(O,Q)','s=Segment(Q,P)','l=Segment(O,X)'],
  [-3,15,-3,10],'OP represents 6a and OQ represents 6b. Compare the two routes to X and then trace QY.',
  [...components('Q','P'),...components('Q','X'),...components('O','X'),...components('O','Y'),...components('Q','Y')],['w=Vector(Q,Y)']);
 if(t.includes('QX:XR=2:1'))return shape('Midpoint W and divider X',[...pair('a',3,3),...pair('b',9,0)],
  ['P=(0,0)','W=(@0,@1)','Q=(2*@0,2*@1)','R=(@2,@3)','Y=(2*@2,2*@3)','X=Q+(2/3)*Vector(Q,R)','u=Vector(P,W)','v=Vector(P,R)','d=Segment(W,Q)','s=Segment(Q,R)','l=Segment(R,Y)'],
  [-3,21,-3,10],'PW represents a and PR represents b. Compare WX and WY from the same starting point.',
  [...components('P','Q'),...components('Q','R'),...components('Q','X'),...components('W','X'),...components('W','Y')],['w=Vector(W,X)','z=Vector(W,Y)']);
 if(t.includes('sixequalsteps'))return model('Divide AB into six equal steps',[...pair('A',1,1),...pair('B',7,4),integer('Steps',2,0,6)],
  [coordinate('A',0),coordinate('B',2),'u=Vector(A,B)','s=Sequence(A+(j/6)*Vector(A,B),j,0,6)','X=A+(@4/6)*Vector(A,B)'],
  [-2,10,-2,7],'Measure AX and AB from the same end. Vary the position of X and compare the components.',[...components('A','X'),...components('A','B')]);
 if(t.includes('collinear'))return model('Parallel arrows',[step('Horizontal offset',1,6),step('Vertical offset',3,6),variable('Scale',1.5,-2,2,.1)],
  ['A=(0,0)','B=(4,2)','C=(@0,@1)','D=C+@2*Vector(A,B)','u=Vector(A,B)','v=Vector(C,D)'],[-6,11,-6,9],
  'Move the starting point of the second arrow. Does it have to lie on the first line?',[['Offset from line','Distance(C,l)']],['l=Line(A,B)']);
}
export function linkedVectors(code,source,label){
 if(code!=='11-41')return [];
 const t=source.replace(/<svg\b[\s\S]*?<\/svg>/g,'').replace(/[\s$]/g,'');
 const result=numerical(t)||symbolic(t);
 return [result].flat().filter(Boolean).map((m,i,list)=>({...m,label:list.length===1?label:label+' · '+(i+1)}));
}
