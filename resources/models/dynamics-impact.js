import {model,graph,knob,vec,time,sym,segment} from './dynamics-tools.js';
import {trial} from './dynamics-forces.js';

export const elasticity=(e=.5,known=false)=>knob(known?'Restitution':'Trial e',e,1,0,.01);
const U=trial('u',5,18,.1);
const K=trial('k',2,6,.1);
const speed=(v,r=10)=>knob('Initial velocity',v,r,-r);
const units='For symbolic data use the common mass and speed as units. Signed velocities are positive to the right.';
const signed=v=>'('+v+')';
function impulse(m,u,v,r,params=[],note=''){
 if(!params.length){
  params=[speed(u,r)];
  u='@0';
 }
 const j='('+m+')*(('+v+')-('+u+'))';
 return graph('Change of momentum',params,[-r*1.2,r*1.2,-1,2],
  [vec('before',u,1,0,1),vec('after',v,0), 'x=0'],
  [['Momentum before',m+'*('+u+')'],['Momentum after',m+'*('+v+')'],['Impulse',j],
   ['Energy loss',m+'*(('+u+')^2-('+v+')^2)/2'],['Speed ratio','abs(('+v+')/('+u+'))']],
  note||'Compare the signed velocities before impact above and after impact below.',[vec('change',v,.5,u,.5)]);
}
function plane(m,x,y,a,b,knownImpulse=false){
 const j=knownImpulse?a:m*(a-x),k=knownImpulse?b:m*(b-y);
 const u=knownImpulse?x+j/m:a,v=knownImpulse?y+k/m:b;
 const radius=1.25*Math.max(...[x,y,u,v].map(Math.abs))*m;
 const p=m*x,q=m*y;
 const h=knownImpulse?'('+p+'+@0)':'@0',w=knownImpulse?'('+q+'+@1)':'@1';
 const commands=[vec('before',p,q)];
 if(knownImpulse)commands.push(vec('impulse',h,w,p,q));
 else commands.push(vec('after',h,w));
 const ix=h+'-('+p+')',iy=w+'-('+q+')';
 const name=knownImpulse?'Impulse ':'Final momentum ';
 return model('Momentum in the plane',[knob(name+'i',knownImpulse?j:m*u,2*radius,-2*radius),knob(name+'j',knownImpulse?k:m*v,2*radius,-2*radius)],
  sym(radius),commands,[['Impulse i',ix],['Impulse j',iy],['Impulse magnitude','sqrt(('+ix+')^2+('+iy+')^2)'],['Final velocity i',h+'/'+m],['Final velocity j',w+'/'+m]],
  'The change from the initial momentum to the final momentum is the impulse.',
  [knownImpulse?vec('after',h,w):vec('impulse',h,w,p,q)],true);
}
function momentum(m,x,y=0){
 const r=Math.max(Math.abs(x),Math.abs(y),1)*2;
 return model('Momentum',[knob('Mass in kg',m,m*2,.001),knob('Velocity i',x,r,-r),knob('Velocity j',y,r,-r)],sym(r*Math.max(m,1)),
  ['V=(@1,@2)'],[['Momentum i','@0*@1'],['Momentum j','@0*@2'],['Magnitude','@0*sqrt(@1^2+@2^2)']],
  'Mass is in kilograms and speed is in metres per second. V represents velocity.',[vec('momentum','@0*@1','@0*@2')],true);
}
function push(f,t,trialValues=false){
 return graph('Constant force',[knob((trialValues?'Trial ':'')+'force',f,2*f),time(2*t,t)],[-t*.1,2.1*t,-.1*f,2.1*f],
  ['y=@0','x=@1'],[['Impulse','@0*@1']],'Compare force and duration with the area of the rectangle.',['area=Polygon((0,0),(@1,0),(@1,@0),(0,@0))']);
}
function signedPair(a,b,u,w,v,z,r,params,note=units){
 const [m,n,p,q,h,k]=[a,b,u,w,v,z].map(signed);
 const before=m+'*'+p+'+'+n+'*'+q;
 const after=m+'*'+h+'+'+n+'*'+k;
 const d=1.15*r;
 return model('Direct impact',params,[-2.35*r,2.35*r,-r*1.3,r*1.3],
  ['A=('+(-d)+','+r/2+')','B=('+d+','+r/2+')',vec('first',-d+'+'+p,r*.5,-d,r*.5),vec('second',d+'+'+q,r*.5,d,r*.5)],
  [['First final velocity',v+''],['Second final velocity',z+''],['Momentum before',before],['Momentum after',after],
   ['Impulse on first',m+'*('+h+'-'+p+')'],['Impulse on second',n+'*('+k+'-'+q+')'],
   ['Energy loss','('+m+'*('+p+'^2-'+h+'^2)+'+n+'*('+q+'^2-'+k+'^2))/2'],
   ['Restitution','('+k+'-'+h+')/('+p+'-'+q+')']],note,
  [vec('afterA',-d+'+'+h,-r*.5,-d,-r*.5),vec('afterB',d+'+'+k,-r*.5,d,-r*.5)]);
}
function known(a,b,u,w,v,r,params=[],note=units){
 if(!params.length){params=[speed(u,r)];u='@0';}
 return signedPair(a,b,u,w,v,'('+a+')*(('+u+')-('+v+'))/('+b+')+('+w+')',r,params,note);
}
function outputs(a,b,u,w,e){
 const [m,n,p,q,k]=[a,b,u,w,e].map(signed);
 const change='(1+'+k+')*('+p+'-'+q+')/('+m+'+'+n+')';
 return [p+'-'+n+'*'+change,q+'+'+m+'*'+change];
}
function hit(a,b,u,w,r,e=null,params=[]){
 const index='@'+params.length;
 return signedPair(a,b,u,w,...outputs(a,b,u,w,index),r,[...params,elasticity(e??.5,e!==null)]);
}
function join(a,b,u,w,r,params=[]){
 if(!params.length){params=[speed(u,r)];u='@0';}
 return signedPair(a,b,u,w,...outputs(a,b,u,w,0),r,params,'Use a common final velocity when the string becomes taut or the objects join. For symbolic data use the stated common units.');
}
function momentumCases(n,s,label){
 switch(n){
 case 2:return graph('Cars and lorry',[trial('car mass',1200,2400,1),trial('lorry mass',3500,7000,1)],[0,110,-3000,70000],
  ['f(x)=@0*x/3.6','g(x)=@1*x/3.6','x=30','x=100','x=50'],[],'Compare momentum against speed in kilometres per hour at 30, 50 and 100.');
 case 3:return momentum(19*14*.45359237,100/10.7);
 case 4:{
  const i=Number(label.match(/^Row (\d+)$/)?.[1])-1;
  if(i===2||i===6){
   const [x,y,p,q]=i===2?[13,0,65,0]:[3,9,6,18];
   return model('Find the mass',[knob('Trial mass (kg)',1,8,.1,.1)],sym(85),
    ['P=('+p+','+q+')','T=(@0*'+x+',@0*'+y+')',vec('u',x,y)],
    [['Momentum gap','Distance(P,T)'],['Mass in kg','sqrt(('+p+'^2+'+q+'^2)/('+x+'^2+'+y+'^2))']],
    'Change the trial mass until the trial momentum T meets the given momentum P.',
    ['s=Segment(T,P)'],true);
  }
  if(i===3||i===7){
   const [mass,p,q]=i===3?[523,0,0]:[20,140,140];
   return model('Find the velocity',[knob('Trial velocity i',1,10,-10,.1),knob('Trial velocity j',2,10,-10,.1)],sym(mass*11),
    ['P=('+p+','+q+')','T=('+mass+'*@0,'+mass+'*@1)'],
    [['Momentum gap','Distance(P,T)'],['Velocity i',p+'/'+mass],['Velocity j',q+'/'+mass]],
    'Use the given mass to match the trial momentum T with P.',
    ['s=Segment(T,P)'],true);
  }
  const row=[[6,5],[1200,.8],null,null,[3,4,7],[.6,10]][i];
  if(row)return momentum(...row);
  return;
 }
 case 5:return push(10,2,true);
 case 6:switch(s.match(/(?:^|\n)([1-6])\./)?.[1]){
  case '1':return push(30,.5);
  case '2':return impulse(3,10,6,13);
  case '3':return impulse(3,10,-6,13);
  case '4':return impulse(100,2000,0,2300);
  case '5':return plane(1,6,3,10,5);
  case '6':return plane(1,6,-5,10,5);
 }return;
 case 7:return impulse(.2,3.5,-2.5,5);
 case 8:return impulse(.3,8,-2,10);
 case 9:return impulse(.2,'@0',-3.5,11,[trial('initial speed',5,11)],'Match the magnitude of the impulse to 2 Ns.');
 case 10:return impulse(.2,'sqrt(2*9.8*@0)','-sqrt(2*9.8*@1)',10,[knob('Drop height',2.5,5),knob('Rebound height',1.8,5)],'Positive velocity is downwards.');
 case 11:return s.includes('100')?join(1,1,100,30,120):join(1,1,'@0','@1',16,[trial('first velocity',8,15,-15),trial('second velocity',4,15,-15)]);
 case 12:return [known(2,1,3,1,1,7),known(2,1,3,1,-1,11),known(2,1,3,-1,-1,9),join(2,1,3,-1,5)];
 case 13:return join(8,2,4,0,6);
 case 14:return join(2,3,1,-4,6);
 case 15:return known(2,5,6,-4,-1.5,8);
 case 16:return join(.1,.15,'@0',0,16,[[...U]]);
 case 17:return known(4,3,2,-2,0,4);
 case 18:return signedPair(.1,.05,4,4,'2*@0','-@0',14,[trial('smaller speed',3,7)],'Match the total momentum before and after the split.');
 case 19:return signedPair(1,'@0',3,-1,-1.5,.5,5,[[...K]]);
 case 20:return join(4,2,'@0',0,18,[[...U]]);
 case 21:return signedPair(3,2,'1+@0/3','1.5-@0/2',1,1.5,8,[knob('Impulse on Q',9,13)]);
 case 22:return signedPair('3*@1','@1','@0',1.5,2.5,3,8,[U,trial('mass of B',1,5,.1)]);
 case 23:return plane(.2,10,-5,3,-2,true);
 case 24:return plane(.17,10,5,15,-7);
 case 25:return plane(.1,30,0,-2,-4,true);
 case 26:return plane(.5,20,-4,-16,8);
 case 27:return plane(.2,-15,0,2,6,true);
 case 28:return plane(.25,6,12,2,2,true);
 case 29:return plane(2,1,1,0,2,true);
 case 30:return join(.5,.25,3,12,14);
 case 31:return model('Coalescing particles',[knob('First mass',5,10,.1),knob('Second mass',2,6,.1)],sym(8),
  [vec('a','@0','-@0'),vec('b','-@1','@1')],[['Common speed','sqrt(2)*abs(@0-@1)/(@0+@1)']],
  'Add the two momentum vectors and divide by the combined mass.',[vec('sum','@0-@1','-@0+@1')],true);
 }
}
function falling(h,e){
 const initial=typeof h==='number'?h:3;
 return graph('Successive rebounds',[elasticity(e??.6,e!=null),knob((typeof h==='number'?'':'Trial ')+'drop height',initial,initial*2,.01),knob('Bounce number',1,12,1,1)],
  [-.5,12.5,-.1*initial,2.1*initial],['H=(0,@1)','tops=Sequence((j,@1*@0^(2*j)),j,1,12)','x=@2'],
  [['Height','@1*@0^(2*@2)'],['Flight time','2*sqrt(2*@1/9.8)*@0^@2'],['Total distance to rest','@1*(1+@0^2)/(1-@0^2)']],
  'Each point gives the maximum height after that bounce. A perfectly elastic bounce never settles.');
}
function restitution(u,w,v,z){
 const r=Math.max(...[u,w,v,z].map(Math.abs))*1.2,d=r;
 return model('Approach and separation',[speed(u,r)],[-2.4*r,2.4*r,-r,r],
  [vec('first',-d+'+@0',.5*r,-d,.5*r),vec('second',d+w,.5*r,d,.5*r),vec('afterA',-d+v,-.5*r,-d,-.5*r),vec('afterB',d+z,-.5*r,d,-.5*r)],
  [['Approach','@0-('+w+')'],['Separation',String(z-v)],['Restitution',(z-v)+'/(@0-('+w+'))']],'Read the upper pair before impact and the lower pair after impact.');
}
function walls(distance=2,v='@0',common=true){
 return graph('Parallel walls',[common?U:trial('wall spacing',distance,8,.1),elasticity(common?2/3:.5,common),...(common?[]:[knob('Trial second impact ratio',.7,1,0,.01)])],
  [-.4,3.4,-1.3,1.3],['trace=Polyline((0,0),(1,1),(2,-1),(3,0))','y=1','y=-1'],
  [['Speed after first',v+'*@1'],['Speed after second',v+'*@1*'+(common?'@1':'@2')],
   ['Time back to centre',(common?distance:'@0')+'*(0.5+1/@1+0.5/(@1*'+(common?'@1':'@2')+'))/('+v+')']],
  'The vertical axis shows position in half-widths. The horizontal axis numbers each leg of the journey.');
}
// Unfold successive elastic impacts in the plane of mass-weighted
// velocities (v, 100w). A block encounter and a wall bounce together
// turn the state through twice the angle between the reflection lines.
function collisionCount(){
 return {...model('Elastic blocks and a wall',[knob('Trial collision number',0,350,0,1)],sym(115),
  ['c=Circle((0,0),100)','u0=0','v0=-100','P=(u0,v0)','u=Vector((0,0),P)'],
  [['Collisions so far','n0'],['1 kg velocity','x(P)'],['10 000 kg velocity','y(P)/100'],['Kinetic energy','(x(P)^2+y(P)^2)/2']],
  'Take right as positive and the initial speed as one. Assume elastic impacts on a smooth floor. P shows the two velocities, scaling the heavy block by 100. Advance until no further collision is possible.',
  ['l=Line((0,0),(1,100))'],true),collisionMasses:[1,10000]};
}
function direct(n){
 switch(n){
 case 2:return known(2,1,3,1,1,7);
 case 3:return restitution(3,1,1,2);
 case 4:return [restitution(3,1,1,2),restitution(4,1,-1,1),restitution(6,-10,-1,3),restitution(3,-1,2,6)];
 case 5:return hit(.2,.4,5,-4,9,.5);
 case 6:return hit(2,4,2,1,3,.5);
 case 8:return hit(3,4,3,-2,6);
 case 9:case 10:return hit(1,2,1,0,1.6);
 case 11:return known('@0',1,0,1,.3,3,[[...K]]);
 case 12:return known(3,1,1,2,'@0',5,[[...K]]);
 case 13:return hit(1,3,4,2,6);
 case 14:return impulse(1,'@0','-@1*@0',12,[trial('approach speed',5,12),elasticity()]);
 case 15:return impulse(1,8,-2,10);
 case 16:case 21:case 39:return falling(null);
 case 17:return walls();
 case 18:return falling(3,.25);
 case 19:return falling(9.8*2**2/2);
 case 20:return falling(9.8*3**2/2,.49);
 case 22:return [impulse(2,8,-2,10),impulse(2,8,'-8*@0',10,[elasticity()]),signedPair(2,2,'@0',-2,-1,1,3,[speed(2,3)])];
 case 23:return join(.2,.3,6,0,8);
 case 24:return known(10000,5000,0,1.5,'@0',2,[knob('Final speed of second truck',.6,1.5)]);
 case 25:return hit(2,3,4,1,6);
 case 26:return join(2,5,7,0,9);
 case 27:return join(1,'@0',1,0,2,[trial('mass ratio M/m',2,8,.1)]);
 case 28:return join(3,5,20,0,24);
 case 29:return [join(.06,.04,5,0,7),join(.1,.02,'0.06*@0/0.1',0,7,[speed(5,7)])];
 case 32:case 33:return [hit(1,2,7,3,9,.5),hit(2,3,outputs(1,2,7,3,.5)[1],1,9,.25)];
 case 34:case 35:return [hit(1,1,4,-2,6,n===34?.75:null),hit(1,1,outputs(1,1,4,-2,'@0')[1],3,6,n===34?.75:null)];
 case 36:return [known(3,2,-2,4,1,6),hit(2,3,'(2*4-3*2-3)/2','-2/3',3,.25)];
 case 37:{
  const [x,y]=outputs(1,3,12,0,'2/3');
  return [hit(1,3,12,0,14,2/3),hit(1,3,x,'-4*('+y+')/5',8,2/3)];
 }
 case 38:return falling(.4,.7);
 case 40:return walls(2,2,false);
 case 41:return collisionCount();
 }
}
export function impactModels(group,n,source,label){
 if(group==='f1')return momentumCases(n,source,label);
 if(group==='f4')return direct(n);
}
