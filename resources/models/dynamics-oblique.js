import {model,knob,vec,sym,segment} from './dynamics-tools.js';
import {trial} from './dynamics-forces.js';
import {elasticity} from './dynamics-impact.js';

const eControl=e=>elasticity(e??.45,e!=null);
const pair=(x,y)=>['('+x+')','('+y+')'];
const dot=([a,b],[c,d])=>'('+a+'*'+c+'+'+b+'*'+d+')';
const square=a=>dot(a,a);
const length=a=>'sqrt('+square(a)+')';
const minus=([a,b])=>pair('-'+a,'-'+b);
const add=([a,b],[c,d])=>pair(a+'+'+c,b+'+'+d);
const multiply=([a,b],k)=>pair('('+k+')*'+a,'('+k+')*'+b);
const delta=(a,b)=>add(a,minus(b));
const direction=([x,y])=>'atan(abs('+y+'/'+x+'))*180/pi';
const turn=(a,b)=>'acos('+dot(a,b)+'/('+length(a)+'*'+length(b)+'))*180/pi';
const incoming=(name,a,x=0,y=0)=>vec(name,x,y,x+'-'+a[0],y+'-'+a[1]);
function wall(x,y,e,m=1,note='',params=[],r=1.35*Math.hypot(x,y)){
 const u=pair(x,y),v=pair(x,'-@0*('+y+')');
 return model('Smooth wall',[eControl(e),...params],sym(r),['y=0',incoming('u',u)],
  [['Speed after',length(v)],['Angle to wall',direction(v)],['Deflection',turn(u,v)],['Impulse magnitude',m+'*'+length(delta(v,u))],
   ['Energy after',m+'*'+square(v)+'/2'],['Energy loss',m+'*('+square(u)+'-'+square(v)+')/2']],
  note||'The wall is horizontal in these coordinates. Compare normal and tangential velocity components.',[vec('v',...v)]);
}
const above=(s,a,e,m,note)=>wall(s*Math.cos(a*Math.PI/180),-s*Math.sin(a*Math.PI/180),e,m,note);
function variableAngle(speed=1,e=null,note=''){
 return wall(speed+'*cos(@1°)','-'+speed+'*sin(@1°)',e,1,note||'Use the stated speed as the unit. Vary the incoming angle and compare the directions.',
  [trial('angle to wall',40,89,1)],speed*1.3);
}
// Scale a path by velocity. The first contact is at (-2,0), the corner
// at (0,0) and the second wall points along (-cos θ,sin θ).
function corner(speed,alpha,theta,e,e2=undefined,m=1,note=''){
 const params=[eControl(e)];
 if(e2!==undefined)params.push(knob(e2===null?'Trial second e':'Second e',e2??.5,1,0,.01));
 if(theta===null){params.push(trial('wall angle',25,85,1));theta='@1';alpha='(90-@1)';}
 const x=speed+'*cos('+alpha+'°)',y=speed+'*sin('+alpha+'°)';
 const a=pair(x,'-'+y),b=pair(x,'@0*'+y);
 const normal=pair('sin('+theta+'°)','cos('+theta+'°)');
 const c=delta(b,multiply(normal,'(1+'+(e2===undefined?'@0':'@1')+')*'+dot(b,normal)));
 const scale=1.8/speed,ray=multiply(a,scale),last=multiply(c,scale);
 const denominator='sin('+theta+'°)+'+'@0*tan('+alpha+'°)*cos('+theta+'°)';
 const radius='(2*@0*tan('+alpha+'°)/('+denominator+'))';
 const bx='-'+radius+'*cos('+theta+'°)',by=radius+'*sin('+theta+'°)';
 return model('Successive wall impacts',params,[-4.5,5.5,-2,6],
  ['O=(0,0)','A=(-2,0)','first=Segment((-4.3,0),O)','second=Ray(O,(-cos('+theta+'°),sin('+theta+'°)))',incoming('u',ray,-2,0)],
  [['Speed after first',length(b)],['First angle to wall',direction(b)],['Speed after second',length(c)],
   ['Final angle to second wall','asin(abs('+dot(c,normal)+')/'+length(c)+')*180/pi'],
   ['First energy loss',m+'*('+square(a)+'-'+square(b)+')/2'],['Total energy loss',m+'*('+square(a)+'-'+square(c)+')/2'],
   ['Final kinetic energy',m+'*'+square(c)+'/2']],
  note||'Reveal the path between the two walls. A second collision requires the first rebound to meet the second wall.',
  ['B=('+bx+','+by+')','v=Vector(A,B)',vec('w','x(B)+'+last[0],'y(B)+'+last[1],'x(B)','y(B)')]);
}
function wallCases(n){
 const u='Take u as the speed unit. ';
 const inclined='Use the downhill direction as the horizontal axis and the outward normal as the vertical axis.';
 switch(n){
 case 2:case 3:case 4:case 11:case 33:case 58:return variableAngle();
 case 16:return corner(1,45,90,null,null,1,'Try successive impacts between perpendicular walls at unit incoming speed. Vary the two restitution coefficients.');
 case 5:return [wall(3,-3,1/3),wall(7,-6,.5),wall(1,-1,1),wall(5,-3,0)];
 case 6:return above(1,60,.25,1,u+'Compare the angles at the wall.');
 case 7:case 18:return corner(1,60,120,.5,undefined,1,u+'The walls enclose an angle of 120°.');
 case 8:return above(1,Math.atan(2)*180/Math.PI,null,1,u+'Match the rebound speed to three quarters.');
 case 9:return wall(5,-5,.5,.75,inclined);
 case 10:return wall(4.5,-6,null,1,inclined+' Match a rebound speed of five.');
 case 14:return variableAngle(3,null,'Take v as the speed unit. Seek a right-angle deflection with unit rebound speed.');
 case 15:return variableAngle(1,.4,'Seek a rebound angle that is half the incident angle.');
 case 17:return corner(4,30,90,.75);
 case 19:return corner(1,0,null,null,undefined,1,'The incident direction is perpendicular to the second wall. Seek a final path parallel to the first.');
 case 20:return corner(.25,30,90,null,undefined,.1,'Match a speed of 0.23 after the first impact.');
 case 21:return corner(Math.sqrt(2*9/2),60,90,.75,.6,2);
 case 22:return corner(5,30,45,.8);
 case 23:return corner(Math.hypot(5,4),Math.atan(4/5)*180/Math.PI,90,null,undefined,1,'Use mass units of m. Match the first vertical component to 2.');
 case 24:return corner(2.5,45,120,.6,undefined,.1);
 case 25:return corner(10,30,75,.7,.5,2);
 case 45:return above(1,45,null,1,u+'Match the rebound speed to four fifths.');
 case 46:return wall(2,-4.8,.25,.5,inclined);
 case 47:return model('Wall on x + y = 3',[eControl(.5)],[-4,7,-3,6],
  ['x+y=3','P=(1.5,1.5)',incoming('u',pair(-4,-2),1.5,1.5)],
  [['Velocity i','-4+3*(1+@0)'],['Velocity j','-2+3*(1+@0)'],['Impulse magnitude','0.5*3*sqrt(2)*(1+@0)']],
  'The impulse is normal to the wall.',[vec('v','1.5-4+3*(1+@0)','1.5-2+3*(1+@0)',1.5,1.5)],true);
 case 49:return corner(2,30,90,.5);
 case 50:return corner(25,60,90,null,undefined,1,'Match a first rebound speed of 20.');
 case 51:return corner(3,25,100,.2,.4,.5);
 case 59:return above(1,60,null,1,'Adjust restitution to match a rebound angle of 30°.');
 case 60:return variableAngle(Math.sqrt(3),null,'Use v as the speed unit. Seek a right-angle deflection with unit rebound speed.');
 case 61:return above(Math.sqrt(2*9.8*20),60,null,1,inclined+' Adjust e to match an outgoing speed of 15.');
 case 64:return corner(2/5,45,90,null,undefined,.8,'Fit the first rebound speed of two sevenths.');
 case 65:return corner(2,30,80,.6,undefined,.3);
 case 66:return corner(4,60,90,null,.35,1,'Match a first rebound speed of 3.');
 case 68:return corner(1.5,30,110,.8,null,1.6,'Match the final kinetic energy to 1.35 J.');
 case 69:return corner(8,25,100,.6,.7,1.7);
 }
}
export function oblique(group,n,source){
 if(group!=='f5')return;
 return wallCases(n)||inferred(n)||sphereCases(n,source);
}
// When one outgoing velocity is given, infer the contact normal from
// the change of momentum. Keep even a nonphysical value for diagnosis.
function infer(m,x,y,h,k,b=null,note=''){
 const r=1.4*Math.max(Math.hypot(x,y),Math.hypot(h,k),b?Math.hypot(b[1],b[2]):0);
 const params=[knob('Outgoing i',h,r,-r),knob('Outgoing j',k,r,-r)];
 const u=pair(x,y),v=pair('@0','@1'),j=multiply(delta(v,u),m);
 const w=b?pair(b[1],b[2]):pair(0,0),z=b?delta(w,multiply(j,'1/'+b[0])):w;
 const e='-'+dot(delta(v,z),j)+'/'+dot(delta(u,w),j);
 return model('Contact normal from impulse',params,sym(r),[incoming('u',u),vec('v',...v)],
  [['Impulse i',j[0]],['Impulse j',j[1]],['Magnitude',length(j)],['Restitution',e],
   ...(b?[['Final B i',z[0]],['Final B j',z[1]]]:[]),
   ['Energy loss','('+m+'*('+square(u)+'-'+square(v)+')+'+(b?b[0]:0)+'*('+square(w)+'-'+square(z)+'))/2']],
  note||'The contact normal is parallel to the change in momentum. The arrows show the initial and final velocities of the first object.',
  ['normal=Line((0,0),('+j.join(',')+'))',...(b?[vec('other',...z)]:['wall=PerpendicularLine((0,0),normal)'])],true);
}
function inferred(n){
 switch(n){
 case 12:return infer(1,2,7,1,-3);
 case 13:return infer(2,2,3,3,-1);
 case 38:return infer(1,2,5,3,2,[2,3,-1]);
 case 39:return infer(3,3,-5,4,-4,[1,4,1]);
 case 40:case 42:return infer(2,2,5,3,4,[1,2,-2],'Check the printed velocities using the relative velocity along the impulse. A physical rebound needs restitution between zero and one.');
 case 41:return infer(2,2,1,0,2,[20,0,0]);
 case 48:return infer(1,6,3,2,-2);
 case 52:return infer(4,2,3,3,2,[1,3,-1]);
 case 62:return infer(.5,3,2,2,-1);
 case 67:return infer(1,4,3,1,3,null,'Check whether the printed outgoing normal component reverses direction before modelling a second collision.');
 }
}
function spheres(a,b,u,w,r,e=null,extra=[],note='',reverse=false){
 const params=[eControl(e),...extra],radius=.6*r;
 const [p,q]=u,[h,k]=w;
 const factor=reverse?'(1+1/@0)':'(1+@0)';
 const change='('+factor+'*('+p+'-'+h+')/(('+a+')+('+b+')))';
 const v=pair(p+'-('+b+')*'+change,q),z=pair(h+'+('+a+')*'+change,k);
 const left=pair(-radius,0),right=pair(radius,0);
 const arrive=(name,row,anchor)=>incoming(name,row,...anchor);
 const leave=(name,row,anchor)=>vec(name,...add(row,anchor),...anchor);
 const x=reverse?leave:arrive,y=reverse?arrive:leave;
 const out=reverse?'Initial ':'Final ';
 return model('Smooth spheres',params,[-2.2*r,2.2*r,-1.7*r,1.7*r],
  ['A=('+left.join(',')+')','B=('+right.join(',')+')','first=Circle(A,'+radius+')','second=Circle(B,'+radius+')','centres=Line(A,B)',
   ...(p==='(0)'&&q==='(0)'?[]:[x('u',u,left)]),...(h==='(0)'&&k==='(0)'?[]:[x('w',w,right)])],
  [[out+'A normal',v[0]],[out+'B normal',z[0]],[out+'speed A',length(v)],[out+'speed B',length(z)],
   ['Impulse magnitude','abs(('+a+')*('+b+')*'+change+')'],['Deflection of A',turn(u,v)],
   ['Energy lost',(reverse?'-':'')+'(('+a+')*('+square(u)+'-'+square(v)+')+('+b+')*('+square(w)+'-'+square(z)+'))/2']],
  note||'The line of centres is horizontal. Tangential components are unchanged. Symbolic mass and speed scales are taken as units.',
  [y('v',v,left),y('z',z,right)]);
}
const still=pair(0,0);
function sphereCases(n,s){
 switch(n){
 case 26:case 32:return spheres(1,1,pair('@1','@2'),still,2,null,[trial('normal component',1,2,.1),trial('tangent component',.6,2,-2)]);
 case 27:return s.startsWith('1.')?spheres(2,1,pair(8,-3),pair(-4,1),10,.5):spheres(5,1,pair(6,4),still,9,0);
 case 28:case 29:return spheres(1,2,pair('4*cos(45°)','4*sin(45°)'),pair('-3*cos(60°)','3*sin(60°)'),5,.75);
 case 30:case 31:return spheres(1,2,pair('.8*@1','-.6*@1'),still,4,.75,[trial('incoming speed in units of V',1,4,.1)],
  'Adjust the approach speed to make the departing speed of the second sphere one unit of V.');
 case 34:case 73:return spheres(1,n===34?2:1,pair('cos(@1°)','sin(@1°)'),still,1.4,null,[trial('angle to centres',30,89,1)]);
 case 35:return spheres(1,1,pair(0,1),pair(-1,0),1.5,2/3);
 case 36:return spheres(2,1,pair('3*cos(45°)','3*sin(45°)'),pair('-2*cos(60°)','2*sin(60°)'),4,Math.sqrt(2)/3);
 case 37:return spheres(1,1,pair(3,3),pair(-3,4),6,2/3);
 case 43:return spheres(2,1,pair(2,1),pair(-2,-3),5,.5);
 case 44:return spheres(1,1,pair('cos(45°)','-sin(45°)'),still,1.5);
 case 53:case 72:return spheres(1,1,pair('cos(30°)','sin(30°)'),still,1.3,n===53?2/3:null,[],
  'The perpendicular distance to the incoming path is one radius. The centre separation at contact is two radii.');
 case 54:return spheres(1,1,pair(.8,.6),still,1.3);
 case 55:return spheres(2,3,pair(1,1),pair(-2,-1.5),3,2/3);
 case 56:return model('Billiard balls',[trial('scale of red velocity',3,9)],sym(10),
  [vec('u',-2,8),vec('red','-@0','@0'), 'direction=Line((0,0),(2,4))'],
  [['White i','@0-2'],['White j','8-@0'],['Restitution','(4*@0-10)/10']],
  'Use u as the speed unit. Adjust the red velocity until the outgoing white velocity is parallel to the guide.',
  [vec('white','@0-2','8-@0')],true);
 case 57:return spheres(1,1,pair(1.6,-1.2),pair(.8,-.6),2.5,.75,[],
  'Rotate the frame so the centres are horizontal. Their separation is two radii and the paths are six fifths of a radius apart.');
 case 63:return model('Motion after collision',[knob('Van resistance',500,1000),knob('Car resistance',300,600)],
  [-10,55,-10,35],['X=(0,0)','A=(45,0)','B=(0,21)','van=Segment(X,A)','car=Segment(X,B)'],
  [['Van speed','sqrt(2*@0*45/800)'],['Car speed after','sqrt(2*@1*21/600)'],
   ['Car speed before','sqrt((800/600)^2*2*@0*45/800+2*@1*21/600)'],['Restitution','600/800']],
  'Use XA and XB as perpendicular axes. The forces oppose the two motions.',[vec('a','-@0/25',0,0,0),vec('b',0,'-@1/25',0,0)],true);
 case 70:return spheres(1,2,pair(1,'5/12'),still,1.5,null,[],'BC is horizontal. Use u as the unit of speed and match the outgoing speed of Q to three fifths.');
 case 71:return spheres(2,3,pair(3,-1),pair('-@1','-2*@1'),7,.5,[trial('magnitude of B normal component',1,4,.01)],
  'Match the outgoing i component of A to −2.');
 case 74:return spheres(2,1,pair(1.5,2),pair(-.5,-1.2),3,.5);
 case 75:return spheres(1,1,pair('sin(@1°)','cos(@1°)'),still,1.4,null,[trial('angle with wall',40,89,1)],
  'The line of centres is horizontal in this rotated frame. The approach velocity is perpendicular to the wall.');
 case 76:return spheres(2,1,pair(-1,3),pair(1,2),5,.5,[],
  'Use j as the normal axis and i as the tangent axis. Start with the final velocities. Reveal the incoming pair.',true);
 case 77:return spheres(1,2,pair('cos(45°)','sin(45°)'),pair('-cos(45°)','sin(45°)'),1.6,.5,[],
  'The normal axis goes from A to B. Both tangential velocity components point towards the wall.');
 case 78:return spheres(1,'@1',pair(.5,'sin(60°)'),still,1.3,.5,[trial('mass ratio k',2,6,.1)]);
 }
}
