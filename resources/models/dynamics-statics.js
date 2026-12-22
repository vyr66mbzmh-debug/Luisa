import {knob,vec,segment,model,graph} from './dynamics-tools.js';
import {resolve,forces,slope,slopeAngle,pulley,trial} from './dynamics-forces.js';
const tension=(name='tension',v=5,r=20)=>trial(name,v,r);
const mu=()=>trial('coefficient',.2,1.5);
const equate=(a,r=18,params=[tension('P',4,r),tension('Q',6,r)],angle=null)=>forces(a.map(([m,t])=>resolve(m,t)),r,params,
 'Adjust the trial values until the horizontal and vertical components of the resultant both vanish.',angle===null?[]:['plane=Line((0,0),(1,tan('+angle+'°)))']);
function string(a,b,x){
 return equate([['@0',a],['@0',b],[2,x],['@1',-90]],12,[tension('tension',3,10),tension('weight',3,10)]);
}
function inclinedPair(m,b,a,friction,params=[],force=null,double=false,note=''){
 const oppose=force===null?'('+m+')*9.8*('+friction+')*cos('+a+'°)':'('+force+')';
 const left='(('+m+')*9.8*sin('+a+'°)+'+oppose+')';
 const right=double?'(@1*9.8*(sin(30°)-0.4*cos(30°)))':'(9.8*('+b+'))';
 const acc='('+right+'-'+left+')/(('+m+')+('+b+'))';
 return model('Pulley on an incline',[knob('String displacement',0,1.2,-1.2),...params],[-5.8,5.8,-5.8,1.2],
  ['pulley=Circle((0,0),0.17)','plane=Segment((0,0),(-5*cos('+a+'°),-5*sin('+a+'°)))',
   'A=((-3+@0)*cos('+a+'°),(-3+@0)*sin('+a+'°))','O=(0,0)','s=Segment(O,A)',
   double?'B=((3+@0)*cos(30°),-(3+@0)*sin(30°))':'B=(0,-3-@0)','t=Segment(O,B)',
   ...(double?['right=Segment((0,0),(5*cos(30°),-5*sin(30°)))']:[])],
  [['Left resistance',left],['Right driving force',right],['Acceleration',acc],['Tension',left+'+('+m+')*('+acc+')']],
  note||'Take motion downwards on the right. The lengths change equally while the string is taut.');
}
function ladder(boy=false,rough=false){
 const angle=boy?Math.atan(2)*180/Math.PI:60;
 const params=[knob('Inclination',angle,89,5,.1)];
 const x='cos(@0°)',y='sin(@0°)';
 if(boy)params.push(knob('Distance along ladder',2,8));
 if(rough)params.push(trial('ground coefficient',.25,1),trial('wall coefficient',.3,1));
 const len=boy?8:2;
 const measures=boy?[['Wall force','(20*9.8*4+30*9.8*@1)/(8*tan(@0°))'],['Limiting friction','0.3*50*9.8']]:
  rough?[['Required tangent','(1-@1*@2)/(2*@1)'],['Actual tangent','tan(@0°)']]:[['Wall force per unit weight','1/(2*tan(@0°))']];
 return model('Ladder equilibrium',params,[-.2*len,1.3*len,-.2*len,1.2*len],
  ['A=(0,0)','B=('+len+'*'+x+','+len+'*'+y+')','ladder=Segment(A,B)','y=0','x='+len+'*'+x,
   vec('weight',len/2+'*'+x,len/2+'*'+y+'-'+len*.22,len/2+'*'+x,len/2+'*'+y),
   ...(boy?[vec('load','@1*'+x,'@1*'+y+'-2.64','@1*'+x,'@1*'+y)]:[])],
  measures,'Take moments about the foot. The weight of a uniform ladder acts at its midpoint.');
}
export function statics(group,n){
 if(group!=='b7')return;
 const P='@0',Q='@1';
 switch(n){
 case 3:return equate([[4,135],[P,30],[Q,-90]]);
 case 4:return equate([[2,120],[8,-150],[5,-90],[P,'30+@1']],20,[tension('P',8),trial('angle above slope',30,90)],30);
 case 5:return equate([[14,120],[5,-150],[6,-90],[P,'30-@1']],22,[tension('Q',10),trial('angle below slope',40,90)],30);
 case 6:return [equate([[P,120],[Q,0],['4*sqrt(3)',-90]]),equate([[4,45],[7,180],[P,'-@1']],13,[tension('P',4,12),trial('angle below horizontal',30,90)])];
 case 7:return [equate([[P,120],[Q,30],[5,-90]],12,undefined,30),equate([[P,135],[Q,45],[10,-90]],15,undefined,45)];
 case 8:return [equate([[P,150],[Q,60],[6,-90],[2,0]],12,undefined,60),equate([[P,120],[Q,-150],[10,-90],[8,75]],18,undefined,30),
  equate([[P,60],[8,-90],[Q,180]],20,undefined,-30)];
 case 9:return equate([[P,140],[Q,-90],['@2',20]],15,[tension('A',4,12),tension('B',7,12),tension('C',6,12)]);
 case 10:return equate([[P,90],[P,30],[8,180],[Q,-90]],22,[tension(),tension('weight')]);
 case 11:return equate([[29.4,-90],[9.8,45],[P,0],[Q,135]],54,[tension('P',10,40),tension('reaction',24,50)],45);
 case 12:return equate([[P,145],[Q,25],[8,-90]],18,[tension('AC'),tension('BC')]);
 case 13:return string(120,30,180);
 case 14:return string(120,210,0);
 case 15:return equate([[2,-90],[P,'-atan(12/5)*180/pi'],[1,180],[Q,90]],8,[tension('P',2,7),tension('reaction',3,7)],0);
 case 16:return inclinedPair(2,5,slopeAngle,0,[tension('F',20,55)],Q);
 case 17:return equate([[20,-90],[P,75],[5,180],[Q,135]],34,[tension('P',14,32),tension('reaction',10,32)],45);
 case 18:return [slope(10,20,0,0,P,[mu()]),slope(10,20,P,-20,'-@1',[tension('horizontal push',40,160),mu()])];
 case 19:return slope(10/9.8,30,P,-30,'-@1',[tension('P',12,35),mu()],'Match a normal reaction of 18 N and zero acceleration.');
 case 20:return slope(1.5,30,20,-30,'-@0',[mu()]);
 case 21:return slope(3,40,P,-40,-.3,[tension('X',20,75)],'',null,75);
 case 22:return [-.2,.2].map(u=>slope(.5,40,P,20,u,[tension('tension',2,9)],u<0?'Friction acts downhill.':'Friction acts uphill.',null,10));
 case 23:return slope(1,40,10,20,'-@0',[mu()]);
 case 24:return slope(2,slopeAngle,P,-slopeAngle,-.75,[tension('P',25,95)],'Use limiting friction down the slope for the maximum push.',null,100);
 case 25:return model('Rod supported by a peg',[tension('peg reaction',190,400)],[-2,12,-3,6],
  ['A=(0,0)','B=(10*cos(15°),10*sin(15°))','C=(8*cos(15°),8*sin(15°))','rod=Segment(A,B)','y=0',
   vec('peg','x(C)-@0*sin(15°)/100','y(C)+@0*cos(15°)/100','x(C)','y(C)'),vec('weight','x(B)/2','y(B)/2-3.92','x(B)/2','y(B)/2')],
  [['Moment about A','8*@0-40*9.8*5*cos(15°)'],['Ground reaction','40*9.8-@0*cos(15°)'],['Ground friction','@0*sin(15°)']],
  'The peg acts at right angles to the rod. Forces use a scale of 100 N per unit.');
 case 27:return ladder(true);
 case 28:return ladder(false,true);
 case 29:return ladder();
 case 30:return model('Rod on two pegs',[trial('normal force at P',6,18),trial('normal force at Q',9,18)],[-5,95,-60,15],
  ['X=(0,0)','P=(20*cos(30°),-10)','Q=(60*cos(30°),-30)','Y=(90*cos(30°),-45)','rod=Segment(X,Y)',
   vec('weight','x(Y)/2','y(Y)/2-20','x(Y)/2','y(Y)/2'),vec('first','x(P)+@0/2','y(P)+@0*cos(30°)','x(P)','y(P)'),vec('second','x(Q)+@1/2','y(Q)+@1*cos(30°)','x(Q)','y(Q)')],
  [['Normal imbalance','@0+@1-20*cos(30°)'],['Moment about X','20*@0+60*@1-45*20*cos(30°)']],'Lengths are in centimetres. The forces act perpendicular to the rod at the two pegs.');
 case 31:return slope(P,slopeAngle,0,0,.5,[trial('mass',2,6,.1)]);
 case 32:return slope(.6,25,0,0,P,[mu()],'Take down the slope as negative. Compare the motion over 10 m in 3.5 s.',null,9);
 case 33:return slope(10,25,0,0,P,[mu()],'Released from rest. Match four metres in two seconds.');
 case 34:return [-1/3,1/3].map(u=>slope(P,slopeAngle,0,0,u,[trial('mass',2,6,.1)],u<0?'Travelling uphill.':'Returning downhill.'));
 case 35:return slope(2,Math.atan(.4)*180/Math.PI,0,0,P,[mu()],'Match six metres per second after three seconds.');
 case 36:return slope(5,10,0,0,'-@0',[mu()],'Check that an initial uphill speed of 16 falls to zero in five seconds.');
 case 37:return inclinedPair(5,10,slopeAngle,.2);
 case 38:return inclinedPair(2,5,30,0);
 case 39:return inclinedPair(2,4,30,'1/sqrt(3)');
 case 40:return inclinedPair(2,3,30,Q,[mu()]);
 case 41:return inclinedPair(Q,3,30,0,[trial('mass',2,5,.1)]);
 case 42:return inclinedPair(2,Q,30,.2,[trial('mass',4,16,.1)],null,true,'Test the upper limit for the mass on the right. Friction opposes downward motion of B.');
 case 43:return pulley(1.5,1.6,'1.5*9.8*@1',true,[mu()],'Match the speed of six metres per second after two seconds.');
 }
}
