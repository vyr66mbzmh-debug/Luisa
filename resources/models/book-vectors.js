import {model} from './book-geometry.js';
const point=(x,y)=>'('+x+','+y+')';

const mix=(p,q,f)=>point('x('+p+')+'+f+'*(x('+q+')-x('+p+'))','y('+p+')+'+f+'*(y('+q+')-y('+p+'))');
const cross=(p,q,r,s)=>'Intersect(Line('+p+','+q+'),Line('+r+','+s+'))';
const origin='(0,0)';
function scene(params,points,paths,vectors,box,note,extras=[]){
 const commands=Object.entries(points).map(([p,expr])=>p+'='+expr);
 for(const path of paths.split(' '))for(let i=1;i<path.length;i++){
  const p=path[i-1],q=path[i];
  commands.push('edge'+p+q+'=Segment('+p+','+q+')');
 }
 for(const v of vectors.split(' '))commands.push('vec'+v+'=Vector('+v[0]+','+v[1]+')');
 return model('Vectors',params,box,[...commands,...extras],[],note);
}
function numeric(n){
 const [x,y,u,v]=[null,[5,3,-2,4],[2,3,9,4],[6,-9,1,3],[-5,4,9,1],[-2,3,-1,7],null,null,null,[2,7,10,11]][n];
 const [p,q,r,s]=({1:'ABCB',2:'ABAC',3:'ABCB',4:'BABC',5:'DADB',9:'ABAC'})[n];
 const params=[[p+q+' x',x],[p+q+' y',y],[r+s+' x',u],[r+s+' y',v]].map(([k,t])=>[k,t,t-4,t+4,1]);
 const vectors=p+q+' '+r+s;
 const points=n===9?{B:'(5,8)',A:'(5-@0,8-@1)'}:{[p]:origin,[q]:'(@0,@1)'};
 if(n===1||n===3)points.C='(@0-@2,@1-@3)';
 if(n===2||n===9){
  points.C=shifted('A');points.D='(x(A)+@2-@0,y(A)+@3-@1)';
 }
 if(n===4)points.C='(@2,@3)';
 if(n===5){points.B='(@2,@3)';points.C='(3*(@2-@0),3*(@3-@1))'}
 function shifted(p){return point('x('+p+')+@2','y('+p+')+@3')}
 const a=scene(params,points,[2,5,9].includes(n)?'ABCDA':'',vectors,n===5||n===9?[-12,24,-8,24]:[-13,17,-16,12],
  'Read the arrows in the directions stated in the question.');
 a.axes=true;
 if(n!==9)return a;
 const b=scene(params.map(z=>[...z]),{...points,E:'(63,211)'},'BE',vectors,[-80,155,-30,245],
  'Use the enlarged viewing range to compare E with the line through A and B.', ['side=Line(A,B)']);
 b.axes=true;
 return [a,b];
}
function regular(n){
 const fixed=n===8;
 const params=fixed?[['Area OAB',5],['Rotation (°)',0,-180,180,1]]:[['Side scale',1,.5,1.5,.05],['Rotation (°)',0,-180,180,1]];
 const radius=fixed?'sqrt(4*@0/sqrt(3))':'@0',pts={O:origin};
 for(let i=0;i<(fixed?12:6);i++){
  const t='('+i*60+'+@1)*pi/180',r=(i<6?'':'2*')+radius;
  pts['ABCDEFGHIJKL'[i]]=point(r+'*cos('+t+')',r+'*sin('+t+')');
 }
 if(!fixed)pts.X=cross('A','B','D','C');
 const s=fixed?11:4;
 return scene(params,pts,fixed?'ABCDEFA GHIJKLG':'ABCDEFA BX CX',fixed?'OA OB':'AB BC',[-s,s,-s,s],'Rotate the hexagon and compare the directions of corresponding edges.');
}
export function vectors(n){
 if(n<=5||n===9)return numeric(n);
 if(n===8||n===10)return regular(n);
 // Any pair of independent basis vectors can be rotated and scaled
 // into this frame. The second direction and both lengths are free.
 const names=n===7?'pq':n===14?'ac':'ab';
 const params=[[names[0]+' scale',1,.65,1.25,.05],[names[1]+' scale',1,.65,1.25,.05],['Angle (°)',75,45,120,1]];
 const a=(k=1)=>point(k+'*@0',0),b=(k=1)=>point(k+'*@1*cos(@2*pi/180)',k+'*@1*sin(@2*pi/180)');
 function draw(pts,path,vec,s,lo=-.55*s){
  return scene(params,pts,path,vec,[lo,1.4*s,-.25*s,1.35*s],
   'The two lengths and angle choose the free basis vectors. The printed multiples and ratios stay fixed.');
 }
 const O=origin;
 switch(n){
 case 6:return draw({A:O,B:a(12),D:b(3),C:'D+'+a(18),E:mix('D','B','1/3')},'ABCDA DB AE','AB AD DC',20);
 case 7:return draw({A:O,B:a(),C:b(),D:b(2),M:mix('A','B','3/4'),N:'Midpoint(B,C)'},'ABDA BC MN','AB AC',2,-1.5);
 case 11:return draw({O,A:a(),B:b(),C:a(.5),D:mix('A','B','3/4'),E:b(1.5)},'OABO BE CE','OA OB',1.6,-1.2);
 case 12:return draw({O,A:a(),B:b(),C:a('1/3'),D:b('1/3')},'OABO CD','OA OB',1.3,-.9);
 case 13:return draw({O,A:a(3),B:b(6),C:'A+'+b(4),N:cross('O','C','A','B')},'OACBO AB OC','OA OB AC',6,-4.5);
 case 14:return draw({O,A:a(),C:b(),B:'A+'+b(2),P:mix('A','B','3/4'),Q:cross('A','C','O','P')},'OAB CO AC OP','OA OC AB',2.4);
 case 15:return draw({A:O,B:a(4),C:b(2),M:'Midpoint(B,C)',P:mix('A','M','3/4')},'ABCA AM','AB AC AP',4);
 case 16:return draw({O,A:a(2),B:b(2),M:b(),N:a(10),P:cross('A','B','M','N')},'ON OB AB MN','OA OB',10,-2);
 case 17:return draw({O,A:a(2),B:b(2),M:'Midpoint(A,B)',N:b('4/3'),P:cross('A','N','O','M')},'OABO AN OM','OA OB',2.25,-1.6);
 case 18:return draw({O,A:a(8),B:b(6),M:b(2),N:'Midpoint(A,B)',P:cross('A','M','O','N')},'OABO AM ON','OA OB',8);
 case 19:return draw({O,X:a(),Z:b(3),Y:'X+'+b(),M:a(.5),N:cross('M','Z','O','Y')},'OXYZO MZ OY','OX XY OZ',3,-2.2);
 case 20:return draw({A:O,B:a(),D:b(),C:'B+'+b(),M:b(1.5),K:a('3/7'),L:cross('K','M','C','D')},'ABCDA DM KM','AB BC',1.7,-1.2);
 case 21:return draw({O,A:a(2),B:b(2),D:mix('A','B','3'),E:'D+'+a(7)+'+'+b(3),C:cross('A','B','O','E')},'OAEDO AD OE','OA OB DE',9,-10);
 case 22:return draw({O,A:a(),B:b(),E:a('8/5'),M:b('4/5'),N:mix('A','B','3/5')},'OABO AE ON ME','OA OB',1.6);
 case 23:return draw({O,M:a(),N:b(),A:a(2),B:b(6),P:cross('M','B','N','A')},'OA OB MB NA','OM ON',6,-4.5);
 }
}
