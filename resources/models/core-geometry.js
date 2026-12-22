import {angle,model,knob,sym,vec} from './dynamics-tools.js';
import {inverseReflection} from './core-matrix.js';

const plane=(...args)=>({...model(...args),axes:true});
const variable=(name,v=1,r=4)=>knob(name,v,r,-r,.05);
const xy=()=>[variable('x',2),variable('y',1)];
function mapping(name,x,y,linearTest=false){
 const apply=(s,f)=>s.replaceAll('X','('+f+'*@0)').replaceAll('Y','('+f+'*@1)');
 const u=apply(x,1),v=apply(y,1);
 const cmd=['A=(@0,@1)','a=Vector((0,0),A)'],features=['B=('+u+','+v+')','b=Vector((0,0),B)'];
 const p=xy(),read=[['Image x','x(B)'],['Image y','y(B)']];
 if(linearTest){
  p.push(variable('Multiplier',2,2));
  cmd.push('D=(@2*@0,@2*@1)');
  features.push('E=('+apply(x,'@2')+','+apply(y,'@2')+')','F=(@2*x(B),@2*y(B))');
  read.push(['Distance between images','Distance(E,F)']);
 }else features.push(vec('u',x.replaceAll('X','1').replaceAll('Y','0'),y.replaceAll('X','1').replaceAll('Y','0')),vec('v',x.replaceAll('X','0').replaceAll('Y','1'),y.replaceAll('X','0').replaceAll('Y','1')));
 return plane(name,p,sym(linearTest?10:7),cmd,read,linearTest?'D is a multiple of A. E is the image of D and F is the same multiple of B. A mismatch disproves linearity.':'Reveal the image and the two transformed unit vectors.',features);
}
function transformation(n,suffix){
 if(n===18&&!suffix)return plane('Successive reflections',[...xy(),knob('Power',50,60,1,1)],sym(5),
  ['l: y=x','P=(@0,@1)','Q=(@1,@0)'],[['Final x','x(R)'],['Final y','y(R)']],'',
  ['h=@2-2*floor(@2/2)','R=((1-h)*@0+h*@1,(1-h)*@1+h*@0)']);
 if(n===24||n===35&&suffix==='-11'){
  const a=n===24;
  return plane('Recover the original area',[knob('Base',4,8,1),knob('Height',2,10,1)],sym(25),
   ['P=(@0,0)','Q=(0,@1)','polyA=Polygon((0,0),P,Q)'],
   [['Original area','@0*@1/2'],['Image area',a?'4*@0*@1/2':'25*@0*@1/2'],['Target',a?'72':'75'],['Area multiplier',a?'4':'25']],
   'The initial triangle is variable. Match its image area to the supplied target.',
   [a?'R=(2*@0,-@0)':'R=(0,-5*@0)',a?'S=(-2*@1,3*@1)':'S=(5*@1,0)','polyB=Polygon((0,0),R,S)']);
 }
 if(n===25&&suffix==='-8')return plane('Enlarge triangle T',[variable('a',2,8)],[-8,36,-5,20],
  ['A=(@0,1)','B=(4,1)','C=(4,3)','t=Polygon(A,B,C)'],[['Area of image','Area(u)'],['Gap from target','Area(u)-60']],'',
  ['U=(2*sqrt(5)*@0,2*sqrt(5))','V=(8*sqrt(5),2*sqrt(5))','W=(8*sqrt(5),6*sqrt(5))','u=Polygon(U,V,W)']);
 if(n===26&&!suffix)return plane('Matrix squared',[variable('p',1),knob('q',2,5,.05,.05)],sym(10),
  ['U=(@0,@0)','V=(1,@1)','A=(@0^2+@0,@0^2+@0*@1)','B=(@0+@1,@0+@1^2)'],
  [['First column error','Distance(A,(6,0))'],['Second column error','Distance(B,(0,6))']],'A and B are the columns of the square.',
  ['C=(6,0)','D=(0,6)']);
 if(n===31)return plane('Rotate and reflect',[...xy()],sym(6),['P=(@0,@1)','l: y=-x','Q=Rotate(P,90°,(0,0))'],
  [['Final x','x(R)'],['Final y','y(R)']],'',['R=(-y(Q),-x(Q))','s=Polyline(P,Q,R)']);
 if(n===44&&!suffix)return image3([variable('k',2)],['@0','-@0',0],['-sqrt(3)*@0/2','-@0','@0/2'],'Image in three dimensions');
 if(n===46)return [mapping('Rotate anticlockwise','-Y','X'),mapping('Apply M','3*X+4*Y','2*X-5*Y'),mapping('Map the rotated basis','-4*X+3*Y','5*X+2*Y')];
 if(n===48)return plane('Undo an enlargement',[knob('Scale',4,6,1)],[-1,11,-1,9],['A=(4,6)','B=(9,7)','C=(3,1)','t=Polygon(A,B,C)'],
  [['Original area','Area(u)']],'',['D=(4/@0,6/@0)','E=(9/@0,7/@0)','F=(3/@0,1/@0)','u=Polygon(D,E,F)']);
 if(n===49&&suffix==='-7')return plane('Find the preimage',[angle('Rotation',-30)],sym(4),['P=((1-2*sqrt(3))/2,(2+sqrt(3))/2)'],
  [['p','x(Q)'],['q','y(Q)']],'',['Q=Rotate(P,-@0°,(0,0))','s=Segment(P,Q)']);
 if(n===49&&!suffix)return plane('Undo two stretches',[variable('a',2),variable('b',3)],sym(11),['P=(-6,8)'],
  [['p','-6/@0'],['q','8/@1']],'Keep both factors nonzero.',['D=(-6/@0,8/@1)','s=Segment(D,P)']);
 if(n===5)return [['2*X','Y+1'],['X^2','Y'],['2*X+Y','X+X*Y'],['Y','-X'],['Y+3','X+3'],['2*X','3*Y-2*X']].map(([x,y],i)=>mapping('Test transformation '+'PQRSTU'[i],x,y,true));
 if(n===6)return [mapping('Matrix for P','Y+2*X','-Y'),mapping('Matrix for Q','-Y','X+2*Y')];
 if(n===16)return plane('Search for invariant lines',[variable('Slope'),variable('Intercept',0)],sym(8),
  ['A=(0,@1)','B=(1,@0+@1)','l=Line(A,B)','C=(2*@1,6*@1)','D=(3+2*(@0+@1),5+6*(@0+@1))','m=Line(C,D)'],
  [['Distance of C to original line','Distance(C,l)'],['Distance of D to original line','Distance(D,l)']],'Vary the line AB until its image CD lies on the same line.');
 if(n===18&&suffix==='-9'||n===19&&suffix==='-challenge')return plane('Rotate the unit basis',[knob('Angle (degrees)',45,360,0,1)],sym(1.6),
  ['O=(0,0)','I=(1,0)','J=(0,1)','A=Rotate(I,@0°,O)','B=Rotate(J,@0°,O)','a=Vector(O,A)','b=Vector(O,B)','c=Circle(O,1)'],
  [['First column x','x(A)'],['First column y','y(A)'],['Second column x','x(B)'],['Second column y','y(B)']],n===18?'Match the lower right entry to −0.5.':'Read each rotated unit vector as a column.');
 if(n===19&&!suffix)return plane('Clockwise rotation',[variable('a',2),variable('b',1)],sym(9),
  ['A=(@0,@1)','B=Rotate(A,-270°,(0,0))','C=(@0-5*@1,4*@1)'],[['Image x','x(B)'],['Image y','y(B)'],['Discrepancy','Distance(B,C)']],
  'B is the rotation of A. C is the stated image. Find the relation between a and b for which B and C coincide.');
 if(n===20)return [[3,3],[2,1]].map(([a,b])=>plane('Stretch the unit square',[variable('Horizontal factor',a),variable('Vertical factor',b)],sym(4.5),
  ['p=Polygon((0,0),(1,0),(1,1),(0,1))','q=Polygon((0,0),(@0,0),(@0,@1),(0,@1))'],[['Determinant','@0*@1'],['Image area','abs(@0*@1)']]));
 if(n===27)return plane('Triangle and its image',[knob('Integer k',3,5,-5,1)],[-25,25,-32,32],
  ['A=(@0,1)','B=(4,1)','C=(4,@0)','t=Polygon(A,B,C)','D=(4*@0-1,@0^2+2)','E=(15,4*@0+2)','F=(16-@0,6*@0)','u=Polygon(D,E,F)'],
  [['Determinant','8+@0'],['Original area','Area(t)'],['Transformed area','Area(u)']],'Compare the image area with 10. Exclude degenerate triangles.');
 if(n===28)return plane('Rotate triangle T',[angle('Rotation (degrees)',45)],[-11,11,-11,11],['A=(0,0)','B=(7,7)','C=(3,-2)','t=Polygon(A,B,C)'],
  [['Image B, x','x(D)'],['Image B, y','y(D)'],['Image C, x','x(E)'],['Image C, y','y(E)'],['Area','Area(t)']], '',
  ['D=Rotate(B,@0°,A)','E=Rotate(C,@0°,A)','u=Polygon(A,D,E)']);
 if(n===29)return plane('Test the order of composition',[...xy(),angle('Rotation A',45),variable('Horizontal stretch B',2)],sym(8),
  ['P=(@0,@1)','Q=Rotate(P,@2°,(0,0))','R=(@3*x(Q),y(Q))','S=(@3*@0,@1)','T=Rotate(S,@2°,(0,0))','a=Polyline(P,Q,R)','b=Polyline(P,S,T)'],
  [['Difference between final points','Distance(R,T)']],'Try a rotation and a horizontal stretch. PQR applies A then B. PST reverses the order.');
 if(n===45)return plane('Recover a triangle from its image',[variable('Original x',1,5),variable('Original y',1,5)],[-9,9,-5,12],
  ['D=(4,3)','E=(4,10)','F=(-4,-3)','t=Polygon(D,E,F)','P=(@0,@1)','Q=(4*@0-@1,3*@0+@1)'],
  [['Image x','x(Q)'],['Image y','y(Q)']],'Move P until its image Q coincides with each supplied vertex.',
  ['A=((x(D)+y(D))/7,(4*y(D)-3*x(D))/7)','B=((x(E)+y(E))/7,(4*y(E)-3*x(E))/7)','C=((x(F)+y(F))/7,(4*y(F)-3*x(F))/7)','u=Polygon(A,B,C)']);
 if(n===51&&suffix==='-12')return inverseReflection();
 if(n===37)return image3([...xy(),variable('z',2)],['@0','@1','@2'],['@0','@1','-@2'],'Reflect across the xy-plane');
 if(n===41)return [image3([variable('x',3),variable('y',-1),variable('z',4)],['@0','@1','@2'],['@0','-@2','@1'],'Apply M to A'),
  image3([variable('a')],['@0','-@0','2*@0-1'],['@0','1-2*@0','-@0'],'Apply M to B',[['Difference from required y','1-2*@0-(@0-5)']])];
 if(n===42)return [image3([angle('Rotation',120)],[3,-1,0],['3*cos(@0°)+sin(@0°)','3*sin(@0°)-cos(@0°)',0],'Rotate Q about the z-axis'),
  image3([variable('k',2)],['@0',0,'@0'],['@0*cos(120°)','@0*sin(120°)','@0'],'Rotate R about the z-axis')];
}
// Use the same oblique projection for every endpoint. Compute all reported
// values from the original 3D coordinates, independent of the drawing.
const proj=([x,y,z])=>'=(('+x+')-0.6*('+y+'),('+z+')+0.4*('+y+'))';
const point=(name,a)=>name+proj(a);
const dot=(a,b)=>a.map((v,i)=>'('+v+')*('+b[i]+')').join('+');
const minus=(a,b)=>a.map((v,i)=>'('+v+')-('+b[i]+')');
const len=a=>'sqrt('+dot(a,a)+')';
const linear=(a,b,t)=>a.map((v,i)=>'('+v+')+('+b[i]+')*('+t+')');
const coords=a=>a.map((v,i)=>['xyz'[i],String(v)]);
const axis=[point('O',[0,0,0]),vec('xaxisv',2,0),vec('yaxisv',-1.2,.8),vec('zaxisv',0,2)];
function space(desc,p,r,cmd,read,features=[],note=''){
 return model(desc,p,sym(r),[...axis,...cmd],read,'Oblique view. Positive x points right, y up-left and z up. Measurements use all three coordinates. '+note,features);
}
function image3(p,a,b,desc,read=[]){
 return space(desc,p,7,[point('P',a),'a=Vector(O,P)'],[...coords(b),...read],[point('Q',b),'b=Vector(O,Q)']);
}
function skew(a,b,c,d){
 const p=linear(a,b,'@0'),q=linear(c,d,'@1'),dif=minus(p,q);
 return space('Compare points on the lines',[variable('First parameter',0,2),variable('Second parameter',0,2)],12,
  [point('A',a),point('B',linear(a,b,1)),point('C',c),point('D',linear(c,d,1)),'l=Line(A,B)','m=Line(C,D)',point('P',p),point('Q',q),'s=Segment(P,Q)'],
  [...coords(dif),['Separation',len(dif)]],[],'Read the components of P − Q. An apparent crossing in the projection need not be a 3D intersection.');
}
function vectorAngle(a,b,c,triangle=false){
 const u=minus(a,b),v=minus(c,b),w=v.map(x=>'@0*('+x+')');
 return space(triangle?'Angle and area of triangle ABC':'Scalar product and angle',[knob('Direction of second vector',1,1,-1,2)],10,
  [point('A',a),point('B',b),point('C',linear(b,v,'@0')),'a=Vector(B,A)','b=Vector(B,C)'],
  [['Dot product',dot(u,w)],['Angle (degrees)','acos(('+dot(u,w)+')/('+len(u)+'*'+len(w)+'))*180/pi'],['Triangle area','sqrt(('+dot(u,u)+')*('+dot(w,w)+')-('+dot(u,w)+')^2)/2']],
  ['t=Polygon(A,B,C)'],'Set the direction to −1 to reverse BC.');
}
function vectors(n){
 if(n===12)return skew([2,1,-3],[-1,2,4],[4,-1,3],[2,-4,-8]);
 if(n===17){
  const c=[4,-1,2],a=[5,-1,6],d=[1,3,-2],p=linear(a,d,'@0');
  return space('Distance to the centre',[variable('Line parameter')],15,
   [point('C',c),point('P',p),point('D',a),point('E',linear(a,d,1)),'l=Line(D,E)','s=Segment(C,P)'],
   [...coords(p),['Squared distance',dot(minus(p,c),minus(p,c))],['Radius squared','45']],[point('A',linear(a,d,-1)),point('B',linear(a,d,2))]);
 }
 if(n===24||n===26){
  const a=n===24?[2,-1,3]:[3,-2,1],b=n===24?[3,2,-2]:[-2,3,5],c=n===24?[1,-1,3]:[4,2,-3],normal=n===24?[4,-11,-5]:[-19,14,-16];
  const p=linear(linear(a,b,'@0'),c,'@1');
  return (n===24?[[7,-1,'@2'],[1,'@2',11],['@2',-4,10],[10,'@2','-@2']]:[[1,-7,2]]).map(q=>{
   const line=linear([9,5,0],[-8,-12,2],'@2');
   return space('Test plane membership',[variable('First parameter'),variable('Second parameter',2),n===24?variable('k',1,15):variable('Line parameter',.5,2)],22,
    [point('P',a),point('D',linear(a,b,1)),point('E',linear(a,c,1)),'u=Vector(P,D)','v=Vector(P,E)',point('A',p),point('B',q)],
    [...coords(p),['Plane residual at B',dot(normal,minus(q,a))],...(n===26?[['Squared length OC',dot(line,line)],['Squared length of original OA','106']]:[])],
    n===26?[point('H',[9,5,0]),point('C',line),'l=Line(H,B)']:['s=Segment(A,B)'],
    n===26?'Check the printed B independently. The line uses A at the original parameters 1 and 2.':'Vary k until the residual is zero.');
  });
 }
 if(n===43){
  const p=linear(linear([3,1,2],[0,2,-1],'@0'),[3,2,2],'@1');
  return space('Line and plane',[variable('First parameter'),variable('Second parameter')],12,
   [point('P',[3,1,2]),point('A',[1,3,3]),point('Q',p),'l=Line(A,P)','s=Segment(P,Q)'],
   [['Normal x','6'],['Normal y','-3'],['Normal z','-6'],['Angle in degrees','asin(24/(9*3))*180/pi']],
   [point('N',[9,-2,-4]),'u=Vector(P,N)']);
 }
 if(n===47){
  const a=linear([1,3,3],[3,2,-1],'@0'),b=linear([3,5,-2],[-4,-3,1],'@1'),d=minus(b,a);
  return space('Angle with the joining line',[variable('First parameter',3),variable('Second parameter',-2)],16,
   [point('P',[1,3,3]),point('Q',[3,5,-2]),point('A',a),point('B',b),'l=Line(P,A)','m=Line(Q,B)','s=Segment(A,B)'],
   [...coords(d),['Acute angle','acos(abs('+dot(d,[3,2,-1])+')/(sqrt(14)*'+len(d)+'))*180/pi']]);
 }
 if(n===71||n===76||n===77){
  const normal=n===71?[3,-4,2]:n===76?[3,-2,4]:[1,-1,-1],constant=n===71?5:n===76?6:4;
  const p=n===71?[6,2,'@0']:n===76?[4,-1,'@0']:linear([2,-1,2],[4,-3,4],'@0');
  const offset='(('+dot(normal,p)+')-'+constant+')/('+dot(normal,normal)+')',q=linear(p,normal,'-'+offset),r=linear(p,normal,'-2*'+offset);
  return space(n===77?'Reflect a line in a plane':'Perpendicular distance',[variable(n===77?'Line parameter':'Point z',n===71?12:n===76?8:0,15)],20,
   [point('P',p),point('Q',q),'s=Segment(P,Q)'],[['Perpendicular distance','abs('+offset+')*'+len(normal)],...coords(n===77?r:q),...(n===76?[['Normal dot first direction','2*2-5*2+2*3'],['Normal dot second direction','-6+6'],['Acute angle','acos(4/sqrt(29*33))*180/pi']]:[])],
   n===77?[point('R',r),point('D',linear(p,[4,-3,4],1)),point('E',linear(r,[2,-1,6],1)),'l=Line(P,D)','m=Line(R,E)','h=Segment(Q,R)']:[],
   'Q is the perpendicular foot on the plane.');
 }

 if(n===9)return space('Vector equation of a line',[variable('Parameter'),variable('Direction x',2),variable('Direction y',0),variable('Direction z',1)],7,
  [point('A',[1,2,1]),point('B',linear([1,2,1],['@1','@2','@3'],1)),'l=Line(A,B)',point('P',linear([1,2,1],['@1','@2','@3'],'@0'))],
  coords(linear([1,2,1],['@1','@2','@3'],'@0')),[],'Illustrate the general equation at A = (1, 2, 1). Set a direction component to zero and vary the parameter.');
 if(n===20)return [[[2,2,-1],[1,0,0],[2,1,6]],[[3,4,-2],[2,1,1],[1,-1,2]]].map(([a,b,c],i)=>{
  const p=linear(linear(a,b,'@0'),c,'@1');
  return space(i?'Test plane membership':'Plane through A, B and C',[variable('λ',.4,2),variable('μ',.3,2)],8,
   [point('A',a),point('B',linear(a,b,1)),point('C',linear(a,c,1)),point('D',linear(linear(a,b,1),c,1)),'quad=Polygon(A,B,D,C)',point('Q',p),...(i?[point('P',[2,2,-1])]:[])],
   [...coords(p),...(i?[['Distance from P',len(minus(p,[2,2,-1]))]]:[])]);
 });
 if(n===30)return vectorAngle([2,4,-1],[0,0,0],[0,1,8]);
 if(n===31)return vectorAngle([2,3,5],[5,0,4],[4,-3,2],true);
 if(n===36)return plane('Diameter and right angle',[angle('Position of P',70),knob('Radius',3,4,.5)],sym(5),
  ['O=(0,0)','c=Circle(O,@1)','A=(-@1,0)','B=(@1,0)','P=(@1*cos(@0°),@1*sin(@0°))','t=Polygon(A,B,P)'],
  [['AP dot BP','(x(P)+@1)*(x(P)-@1)+y(P)^2']],'Choose P distinct from A and B.');
 if(n===39)return plane('Project onto the direction of a',[variable('Length of a',3),variable('b along a',2),variable('c along a',1)],sym(6),
  ['P=(0,0)','A=(@0,0)','B=(@1,2)','C=(@1+@2,3)','a=Vector(P,A)','b=Vector(P,B)','c=Vector(B,C)','d=Vector(P,C)','Q=(x(C),0)','R=(x(B),0)'],
  [['a dot b','@0*@1'],['a dot c','@0*@2'],['a dot (b + c)','@0*(@1+@2)']],'Use signed projections on the horizontal axis.',['r=Segment(R,B)','q=Segment(Q,C)']);
 if(n===40||n===69){
  const p=['@0','@1','1'],h=p.map(x=>'('+x+')*@2/(@0^2+@1^2+1)'),u=[1,0,'-@0'],v=[0,1,'-@1'];
  const corner=(x,y)=>linear(linear(h,u,x),v,y);
  return space('Normal and perpendicular distance',[variable('Normal x',1,2),variable('Normal y',1,2),variable('Plane constant',3,6)],7,
   [point('A',corner(-1,-1)),point('B',corner(1,-1)),point('C',corner(1,1)),point('D',corner(-1,1)),'quad=Polygon(A,B,C,D)',point('H',h),'s=Vector(O,H)'],
   [['Distance',len(h)],['Normal dot AH',dot(p,minus(h,corner(-1,-1)))]],[],'The normal is (a, b, 1). H is the foot from the origin.');
 }
 if(n===48){
  const a=[3,5,-1],b=[2,-2,4],c=[4,3,0],d=[1,4,'@0'],v=minus(d,a),normal=[3,6,9];
  return space('Line AD and plane ABC',[variable('D, z',-3,7)],9,[point('A',a),point('B',b),point('C',c),point('D',d),'t=Polygon(A,B,C)','s=Segment(A,D)'],
   [['Scalar triple product',dot(v,normal)],['Angle with plane (degrees)','asin(abs('+dot(v,normal)+')/('+len(normal)+'*'+len(v)+'))*180/pi']]);
 }
 if(n===54)return skew([2,-3,1],[4,2,1],[-1,0,4],[5,4,-2]);
 if(n===58)return skew([0,-1,2],[-3,5,4],[0,1,-5],[1,-2,2]);
}
export function geometry(group,n,label,source,suffix){
 return group==='a7'?transformation(n,suffix):vectors(n);
}
