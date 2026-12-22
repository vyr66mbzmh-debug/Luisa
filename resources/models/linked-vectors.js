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
 if(t.includes('bearing')||t.includes('north'))return t.includes('equaldistances')?bearing(1,1):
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
 if(t.includes('u=(3,2)'))return model('Compare candidate steps',[...pair('u',3,2),...pair('Trial vector',6,4)],
  ['O=(0,0)','A=(@0,@1)','B=(@2,@3)','u=Vector(O,A)','v=Vector(O,B)'],[-14,14,-10,10],
  'Test (6, 4), (−3, −2) and (6, 2). Compare both ratios before deciding parallelism.',[['Horizontal ratio','@2/@0'],['Vertical ratio','@3/@1']],['l=Line(O,A)']);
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
 const handler={'11-41':t=>numerical(t)||symbolic(t),'11-59':divider,'11-9':t=>mast(t)||waypoint(t),'9-23':hexagon,'9-33':bearings,'10-9':t=>compass(t)||bearings(t),'fm-11-18':unitVectors,'fm-11-17':systems,'fm-11-38':rotation}[code];
 if(!handler)return [];
 const t=source.replace(/<svg\b[\s\S]*?<\/svg>/g,'').replace(/[\s$]/g,'');
 const result=handler(t);
 return [result].flat().filter(Boolean).map((m,i,list)=>({...m,label:list.length===1?label:label+' · '+(i+1)}));
}

function divider(t){
 if(t.includes('fourequalsteps'))return model('Four equal steps',[...pair('A',1,2),...pair('B',9,6),integer('Steps',1,0,4)],
  [coordinate('A',0),coordinate('B',2),'u=Vector(A,B)','s=Sequence(A+(j/4)*Vector(A,B),j,0,4)','P=A+(@4/4)*Vector(A,B)'],
  [-2,12,-2,9],'Compare the displacement AP with the position of P. Change the starting point and count the same number of steps.',
  [...components('A','P'),['P horizontal','x(P)'],['P vertical','y(P)']]);
 if(t.includes('IfAP:PB=2:3'))return model('Internal division',[integer('AP parts',2,1,8),integer('PB parts',3,1,8)],
  ['A=(0,0)','B=(@0+@1,0)','P=(@0,0)','s=Segment(A,B)','v=Sequence((j,0),j,0,@0+@1)'],[-1,11,-2,2],
  'Count both sets of parts to find the full length. Compare AP with the whole segment.',[['Fraction travelled','@0/(@0+@1)']]);
 if(t.includes('quarterturn'))return model('Rotate the step',[step('Run',2,6),step('Rise',1,6)],
  ['A=(0,0)','B=(@0,@1)','u=Vector(A,B)','C=(-@1,@0)','v=Vector(A,C)','M=Midpoint(A,B)'],[-7,7,-7,7],
  'Move the rotated direction to the midpoint of AB. Check perpendicularity even when one gradient is undefined.',
  [['Original gradient','@1/@0'],['Rotated gradient','-@0/@1'],['Dot product','-@0*@1+@1*@0']],['l=Line(M,M+Vector(A,C))']);
 if(t.includes('startatdifferentpoints')||t.includes('directedsegment'))return model('Translate and reverse',
  [...pair('Step',-2,3),...pair('Translated start',4,1),integer('Reverse',0,0,1)],
  ['O=(0,0)','P=(@0,@1)','A=(@2,@3)','B=(@2+@0,@3+@1)','u=Vector(O,P)','v=Vector(If(@4<1,A,B),If(@4<1,B,A))'],
  [-6,10,-5,9],'Move the second arrow without turning it. Set Reverse to one and compare the components and length.',
  [['Horizontal','(1-2*@4)*@0'],['Vertical','(1-2*@4)*@1'],['Length','Distance(A,B)']]);
}

function mast(t){
 if(!t.includes('radiomastAT')||!t.includes('153ft'))return;
 const params=[integer('AB (ft)',104,1,200),integer('BC (ft)',672,1,800),integer('AT (ft)',153,1,300)];
 return [{kind:'solid',name:'Cuboid',dims:[104,672,153,'ft'],diagonal:true,desc:'Field and mast',mast:true},
  model('Elevations from B and C',params,['A=(0,0)','B=(@0,0)','C=(sqrt(@0^2+@1^2),0)','T=(0,@2)',
   's=Segment(A,C)','u=Segment(A,T)','v=Segment(B,T)','w=Segment(C,T)'],[-75,850,-50,340],
   'Compare the two vertical sections side by side on the same baseline. AC is the field diagonal, while AB is one edge.',
   [['Elevation from B (°)','180*atan(@2/@0)/pi'],['AC (ft)','Distance(A,C)'],['TC (ft)','Distance(T,C)'],['Elevation from C (°)','180*atan(@2/x(C))/pi']],
   ['b=Angle(T,B,A)','c=Angle(T,C,A)'])];
}
function compass(t){
 if(t.includes('journeysof10km'))return model('Two journeys of 10 km',[integer('First east step',6,0,10),integer('Second east step',8,0,10)],
  ['O=(0,0)','A=(@0,sqrt(100-@0^2))','B=(@1,sqrt(100-@1^2))','u=Vector(O,A)','v=Vector(O,B)','r=Ray(O,(0,1))','c=Circle(O,10)'],
  [-3,13,-3,13],'Both destinations stay 10 km from the origin. The positive vertical direction is north.',
  [['First bearing (°)','180*asin(@0/10)/pi'],['Second bearing (°)','180*asin(@1/10)/pi']]);
 if(t.includes('3kmeast'))return bearing(3,4);
 if(t.includes('3mileseast')&&t.includes('4milessouth'))return bearing(3,-4);
}
function systems(t){
 const first=['x+y+@2','x+@2','y+@2'],second=['x+y+@2','x+2*y+3*@2'];
 const rows=[
  ['Subtracteachrow',first,[6,4,5]],['Compareitsmultiples',second,[6,14]],
  ['x+y+z=9',first,[9,6,7]],['x+y+z=5',first,[5,1,6]],
  ['x+y+z=6,x+2y+3z=14',[...second,'x+y+2*@2'],[6,14,9]],
  ['x+y+z=7,x+2y+3z=15',[...second,'2*x+y+@2'],[7,15,9]],
  ['x+y+z=10',['x+y+@2','x-y+@2','2*x+y+@2'],[10,6,13]],
  ['2x+y+z=7,x+2y+z=8',['2*x+y+@2','x+2*y+@2','x+y+2*@2'],[7,8,9]]
 ];
 const row=rows.find(([token])=>t.includes(token));
 if(!row)return;
 const [,lhs,rhs]=row,scale=rhs.length===2;
 const params=['x','y','z'].map(k=>variable('Trial '+k,1,-12,12,.1));
 const commands=lhs.map((f,i)=>'abc'[i]+': '+f+'='+rhs[i]);
 commands.push('P=(@0,@1)');
 if(scale)params.push(integer('First row multiplier',2,1,5));
 return model(scale?'Eliminate z':'Equations at a fixed z',params,commands,[-12,12,-12,12],
  scale?'Vary the first row multiplier until its z coefficient matches the second. Compare the line obtained by subtraction.':
   'Each line represents an equation for the selected z. Change z until the lines meet at one point, then move P there. Check that all differences are zero.',
  [...lhs.map((f,i)=>['Difference '+(i+1),f.replace(/\bx\b/g,'@0').replace(/\by\b/g,'@1')+'-'+rhs[i]]),
   ...(scale?[['Remaining z coefficient','@3-3']]:[])],
  scale?['s: @3*(x+y+@2)-(x+2*y+3*@2)=6*@3-14']:[]);
}
function rotation(t){
 if(!t.includes('(1,0)'))return;
 const a=[450,240,765].find(n=>t.includes(n+'^'));
 if(!a)return;
 return model('Anticlockwise rotation',[integer('Degrees',a,0,900)],
  ['O=(0,0)','A=(1,0)','c=Circle(O,1)','B=Rotate(A,@0°,O)','u=Vector(O,B)'],[-1.4,1.4,-1.4,1.4],
  'Follow the endpoint as it turns anticlockwise. Compare the final position with the position one full revolution earlier.',
  [['Horizontal','x(B)'],['Vertical','y(B)']],['s=Segment(B,(x(B),0))']);
}

function bearings(t){
 if(t.includes('AandBare6km'))return model('Two sightings',[integer('Baseline (km)',6,2,10),integer('From A (°)',45,10,80),integer('From B (°)',315,280,350)],
  ['A=(0,0)','B=(@0,0)','u=Ray(A,(sin(@1°),cos(@1°)))','v=Ray(B,(@0+sin(@2°),cos(@2°)))','s=Segment(A,B)',
   'l=Ray(A,(0,1))','r=Ray(B,(@0,1))'],[-2,12,-2,9],
  'Both stations face north. Try locating P with each separate sighting before combining them.',
  [['East of A (km)','x(P)'],['North of A (km)','y(P)']],['P=Intersect(u,v)']);
 if(t.includes('equallyfarfromnorth')||t.includes('40°eitherside')||t.includes('044°')){
  const pair=model('Either side of north',
  [integer('Angle from north (°)',t.includes('044°')?44:40,1,89)],
  ['A=(0,0)','N=(0,6)','B=Rotate(N,-@0°,A)','C=Rotate(N,@0°,A)','u=Ray(A,B)','v=Ray(A,C)','s=Ray(A,N)'],
  [-8,8,-1,9],'Compare the clockwise turns from north. Which ray is east of north?',
  [['Clockwise to B (°)','@0'],['Clockwise to C (°)','360-@0']]);
  if(t.includes('044°'))pair.commands=pair.commands.map(s=>s.replace(/\bA\b/g,'X'));
  return pair;
 }
 if(t.includes('57°west')||t.includes('20°eastofsouth')){
  const west=t.includes('57°west');
  return model('Measure from north',[integer(west?'West of north (°)':'East of south (°)',west?57:20,1,89)],
   ['A=(0,0)','N=(0,5)','S=(0,-5)','B=Rotate('+(west?'N':'S')+',@0°,A)','u=Vector(A,B)','l=Line(N,S)'],
   [-6,6,-6,6],'Start at north and turn clockwise to AB. Compare with the stated angle.',[['Bearing (°)',west?'360-@0':'180-@0']]);
 }
 if(t.includes('195°')||t.includes('FacealongHP'))return model('Return bearing',[integer('Outward (°)',t.includes('195°')?195:30,0,359)],
  ['A=(0,0)','B=(5*sin(@0°),5*cos(@0°))','u=Vector(A,B)','l=Ray(A,(0,1))','v=Ray(B,(x(B),y(B)+1))'],
  [-7,7,-7,7],'Reverse the route. Keep the clockwise turn in the interval from 000° up to 359°.',
  [['Return (°)','@0+180-360*floor((@0+180)/360)']],['w=Vector(B,A)']);
}
function waypoint(t){
 if(!t.includes('headsdueeast'))return;
 return model('Turn due east',[integer('Incoming bearing (°)',30,0,359)],
  ['B=(0,0)','A=(-4*sin(@0°),-4*cos(@0°))','C=(4,0)','s=Ray(B,(0,1))','u=Vector(A,B)','v=Vector(B,C)'],
  [-6,6,-6,6],'Use the return direction BA at B. Measure the smaller angle between BA and the eastward route BC.',
  [['Return (°)','@0+180-360*floor((@0+180)/360)'],['Angle ABC (°)','180*acos(x(A)/4)/pi']],['w=Vector(B,A)']);
}
function unitVectors(t){
 if(!t.includes('unitvector')||!t.includes('(2,3)'))return;
 return model('Quarter turn anticlockwise',[...pair('Point',2,3)],
  ['O=(0,0)','A=(1,0)','B=(0,1)','P=(@0,@1)','u=Vector(O,A)','v=Vector(O,B)','s=Vector(O,P)'],
  [-6,6,-6,6],'Predict the images of both unit vectors before combining them to rotate P.',
  [['Rotated horizontal','x(Q)'],['Rotated vertical','y(Q)']],['C=Rotate(A,90°,O)','D=Rotate(B,90°,O)','Q=Rotate(P,90°,O)','w=Vector(O,Q)']);
}

// Construct successive sides in directions 60° apart. Giving opposite
// sides matching lengths closes the hexagon even when adjacent sides differ.
function hexagon(t){
 if(!t.includes('hexagonhasfiveanglesof120'))return;
 const m=model('Five given angles',[variable('AB and DE',4,1,5),variable('BC and EF',2,1,5),variable('CD and FA',3,1,5)],
  ['A=(0,0)','B=(@0,0)','C=(@0+@1/2,sqrt(3)*@1/2)','D=(x(C)-@2/2,y(C)+sqrt(3)*@2/2)',
   'E=(x(D)-@0,y(D))','F=(-@2/2,sqrt(3)*@2/2)','p=Polygon(A,B,C,D,E,F)',
   'a=Angle(B,A,F)','b=Angle(C,B,A)','c=Angle(D,C,B)','d=Angle(E,D,C)','e1=Angle(F,E,D)'],
  [-4,9,-1,10],'Keep the five marked angles at 120°. Compare side lengths as you vary the three controls. Which extra condition makes this hexagon regular?',
  [['Angle at F (°)','180*acos((Distance(F,A)^2+Distance(F,E)^2-Distance(A,E)^2)/(2*Distance(F,A)*Distance(F,E)))/pi'],
   ['AB','Distance(A,B)'],['BC','Distance(B,C)'],['CD','Distance(C,D)']],['f1=Angle(A,F,E)']);
 m.axes=false;return m;
}
