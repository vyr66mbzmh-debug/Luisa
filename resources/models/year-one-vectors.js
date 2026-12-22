import {build,knob,plot} from './year-one-tools.js';
import {vectors} from './vectors.js';
function sketch(desc,lines,show=[],params=[knob('Horizontal a',6,2,8),knob('Vertical b',4,2,6)]){
 const m=build(desc,params,lines,[-5,15,-6,10],show);
 m.note='Change the generating vectors. The division ratios and parallel sides are fixed by the question.';return m;
}
const oa=['O=(0,0)','A=(@0,0)','B=(1,@1)'];
export function planar(n,q,t){
 switch(n){
  case 5:return sketch('Subtraction',[...oa,'u=Vector(O,A)','v=Vector(O,B)'],['w=Vector(B,A)']);
  case 6:return sketch('SN to NQ is 3 to 2',['P=(0,0)','Q=(@0,0)','S=(1,@1)','R=S+(Q-P)','p=Polygon(P,Q,R,S)','N=S+3/5*(Q-S)','s=Segment(S,Q)'],['u=Vector(N,R)']);
  case 7:return sketch('AP to PB is 3 to 1',[...oa,'p=Polygon(O,A,B)','P=A+3/4*(B-A)'],['u=Vector(O,P)']);
  case 8:return q===6?sketch('Trapezium',['A=(0,0)','B=(@0,0)','C=B+(1,@1)','D=C-3*(B-A)','p=Polygon(A,B,C,D)','M=D+2/3*(C-D)'],['u=Vector(A,M)','v=Vector(B,D)'],[knob('AB',2,1,3),knob('Vertical BC',4,1,6)]):sketch('Triangle midpoints',['A=(0,0)','B=(@0,0)','C=(2,@1)','P=Midpoint(A,B)','Q=Midpoint(A,C)','p=Polygon(A,B,C)'],['u=Vector(P,Q)']);
  case 9:return q===11?sketch('Parallel vectors',['O=(0,0)','A=(2,@0)','B=(5,3)','u=Vector(O,A)','v=Vector(O,B)'],['l=Line(O,B)'],[knob('k',1,-4,5,.01)]):sketch('OC and AB',['O=(0,0)','A=(@0,0)','B=(@0+2,2*@1)','C=(3,3*@1)','p=Polygon(O,A,B,C)'],['u=Vector(O,C)','v=Vector(A,B)'],[knob('a',6,1,8),knob('Vertical b',2,1,3)]);
  case 12:if(q===4)return [sketch('a + λb',['O=(0,0)','A=(2,5)','B=(3,-1)','P=A+@0*(B-O)','u=Vector(O,P)'],[],[knob('λ',1)]),sketch('μa + b',['O=(0,0)','A=(2,5)','B=(3,-1)','P=B+@0*(A-O)','u=Vector(O,P)'],[],[knob('μ',1)])];break;
  case 16:if(t.includes('unit vector'))return [[3,4],[12,-5],[1,1]].map(([a,b])=>build('Unit direction',[knob('Horizontal',a,-15,15),knob('Vertical',b)],['O=(0,0)','A=(@0,@1)','u=Vector(O,A)'],[-14,14,-10,10],['v=Vector(O,(@0/Length(u),@1/Length(u)))'],[['Length','Length(u)']],true));break;
  case 17:if(t.includes('sqrt'))return plot('Magnitude','sqrt(4+x^2)',[knob('k',1)],[-10,10,0,11],['g: y=2*sqrt(10)']);break;
  case 25:case 26:return sketch('Parallelogram intersections',[...oa,'C=A+(B-O)','p=Polygon(O,A,C,B)','l=Segment(O,C)',...(n===25?['m=Segment(A,B)']:['Q=O+1/3*(A-O)','m=Segment(B,Q)'])],['X=Intersect(l,m)']);
  case 28:return sketch('Equal consecutive vectors',['W=(0,0)','X=(@0,0)','Y=(4,@1)','Z=Y+(Y-X)','s=Segment(X,Z)','u=Vector(W,X)','v=Vector(W,Y)','w=Vector(W,Z)']);
  case 29:return sketch('Three midpoints',[...oa,'p=Polygon(O,A,B)','P=Midpoint(O,A)','Q=Midpoint(A,B)','R=Midpoint(O,B)'],['u=Polygon(P,Q,R)']);
  case 30:return sketch('Parallel through M',[...oa,'p=Polygon(O,A,B)','M=O+2/3*(A-O)','l=ParallelLine(M,Line(O,B))','N=Intersect(l,Line(A,B))']);
  case 31:return sketch('Division in the square',['O=(0,0)','A=(@0,0)','B=(@0,@0)','C=(0,@0)','s=Polygon(O,A,B,C)','M=Midpoint(O,A)','Q=B+1/4*(C-B)','l=Segment(A,C)','m=Segment(M,Q)'],['P=Intersect(l,m)'],[knob('Side',5,1,8)]);
  case 32:return sketch('Collinearity',['O=(0,0)','P=(@0,0)','Q=(1,@1)','t=Polygon(O,P,Q)','R=P+1/3*(Q-P)','S=O+3*(R-O)','T=O-(Q-O)','s=Segment(O,S)'],['l=Line(S,T)']);
  case 33:return sketch('Intersecting cevians',['O=(0,0)','A=(7,0)','B=(1,5)','C=O+@0*(A-O)+@1*(B-O)','t=Polygon(O,A,B)','l=Line(A,C)','m=Line(B,C)','P=Intersect(m,Line(O,A))','Q=Intersect(l,Line(O,B))'],['R=O+1/(@0+@1)*(C-O)'],[knob('α',.3,.05,.45,.01),knob('β',.4,.05,.45,.01)]);
  case 34:return sketch('Velocity and displacement',['O=(0,0)','A=(3*@0,4*@0)','u=Vector(O,A)'],[],[knob('Hours',1,0,2)]);
  case 35:return sketch('East then south',['O=(0,0)','A=(@0,0)','B=(@0,-@1)','u=Vector(O,A)','v=Vector(A,B)'],['w=Vector(O,B)'],[knob('East',2,1,5),knob('South',3,1,5)]);
  case 36:case 37:return build('Orienteering',[knob('OA (km)',15,1,20),knob('AB (km)',9,1,16),knob('First bearing',120,0,360,1),knob('Second bearing',240,0,360,1)],['O=(0,0)','A=(@0*sin(@2°),@0*cos(@2°))','B=A+(@1*sin(@3°),@1*cos(@3°))','u=Vector(O,A)','v=Vector(A,B)'],[-15,20,-20,12],['w=Vector(B,O)'],[['BO','Distance(B,O)']],true);
 }
}
export function spatial(n,q,t,label){
 if(n===15&&t.includes('120'))return [build('Match all three components',[knob('p',1),knob('q',1),knob('r',1)],['A=(1,3-@0)','B=(2,@0+2+@1)','C=(3,120-4*@0*@1*@2)'],[0,4,-130,130],[],[['i residual','y(A)'],['j residual','y(B)'],['k residual','y(C)']],true),{kind:'solid',name:'Cuboid',dims:[4,3,2,'units'],vectorsCase:15,desc:'Opposite diagonals'}];
 if([17,18].includes(n))return {kind:'solid',name:'Cuboid',dims:[4,3,2,'units'],vectorsCase:n,desc:n===17?'Parallelepiped':'Section through M'};
 if(n===10&&t.includes('difference'))return {kind:'space',labels:'OAB',values:[0,0,0,1,0,1,0,1,1],vectors:true,connect:true,desc:'Two free directions'};
 return vectors(t,label,true);
}
