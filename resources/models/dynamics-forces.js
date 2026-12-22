import {model,knob,graph,time,vec,polar,path,sym,segment,components} from './dynamics-tools.js';

export const trial=(name,v,r,l=0)=>knob('Trial '+name,v,r,l);
const sum=x=>x.map(k=>'('+k+')').join('+');
export const resolve=(v,a)=>['('+v+')*cos(('+a+')°)','('+v+')*sin(('+a+')°)'];
export function forces(values,r,params=[],note='',extras=[],mass=null){
 const a=values.map(([x,y])=>[String(x),String(y)]);
 if(!params.length){
  const j=a[0][0]==='0'?1:0;
  if(Number.isFinite(Number(a[0][j]))){
   params=[knob(j?'First vertical force':'First horizontal force',Number(a[0][j]),r,-r)];
   a[0][j]='@0';
  }else{
   params=[knob('First vector scale',1,1.5,0,.01)];
   a[0]=a[0].map(k=>'@0*('+k+')');
  }
 }
 const x=sum(a.map(v=>v[0])),y=sum(a.map(v=>v[1])),norm='sqrt(('+x+')^2+('+y+')^2)';
 const measures=[['Resultant i',x],['Resultant j',y],['Magnitude',norm]];
 if(mass!==null)measures.push(['Acceleration i','('+x+')/('+mass+')'],['Acceleration j','('+y+')/('+mass+')'],['Acceleration magnitude',norm+'/('+mass+')']);
 return model('Resultant force',params,sym(r),[...a.map(([x,y],i)=>vec('u'+i,x,y)),...extras],measures,
  note||'The arrows show the forces from the same origin. Reveal their resultant.',[vec('result',x,y)],true);
}
function lift(a,b,acc){
 return graph('Vertical support',[knob('Upward acceleration',acc,10,-9.8,.1)],[-10,11,-a-b,21*(a+b)],
  ['f(x)=('+a+'+'+b+')*(9.8+x)','g(x)='+a+'*(9.8+x)','x=@0'],
  [['Total support','f(@0)'],['Support on first mass','g(@0)']],'Compare the combined system with the first mass in isolation.');
}
function pair(a,b,f,p,q,params=[],vertical=false){
 const total='(('+a+')+('+b+'))',net='(('+f+')-('+p+')-('+q+'))';
 const acc='('+net+'/'+total+(vertical?'-9.8':'')+')';
 const tension='('+b+')*('+acc+(vertical?'+9.8':'')+')+('+q+')';
 if(!params.length)params=[knob('Force',f,f*1.5)];
 const max=params[0][3],radius=vertical?max:Math.max(max,Number(f)||0);
 if(typeof f==='number'&&params[0][0]==='Force'){
  const d=pair(a,b,'@0',p,q,params,vertical);
  return d;
 }
 return model('Connected particles',params,[-3.5,3.5,-3.5,3.5],
  ['P='+(vertical?'(0,1)':'(1,0)'),'Q='+(vertical?'(0,-1)':'(-1,0)'),'link=Segment(P,Q)',
   vertical?vec('pull',0,'1+2*('+f+')/'+radius,0,1):vec('pull','1+2*('+f+')/'+radius,0,1,0),
   ...(vertical?[vec('weightA',-.3,'1-19.6*('+a+')/'+radius,-.3,1),vec('weightB',-.3,'-1-19.6*('+b+')/'+radius,-.3,-1)]:
    [[p,1],[q,-1]].flatMap(([r,x],i)=>r===0?[]:[vec('resist'+i,x+'-2*('+r+')/'+radius,.3,x,.3)]))],
  [['Acceleration',acc],['Link force',tension]],
  'The connector is schematic. The forces along the line of motion use a common scale. A negative link force means compression.');
}
export function pulley(a,b,friction=0,table=false,params=[],note='',gravity=9.8){
 const down='('+b+')*'+gravity;
 const opposing=table?friction:'('+a+')*'+gravity;
 const acc='('+down+'-('+opposing+'))/(('+a+')+('+b+'))';
 return model('String over a pulley',[knob('String displacement',0,1.5,-1.5),...params],[-6,4,-5,3],
  ['wheel=Circle((0,0),0.5)','A='+(table?'(-3+@0,0.5)':'(-0.5,-2+@0)'),'B=(0.5,-2-@0)',
   'left=Segment(A,'+(table?'(0,0.5)':'(-0.5,0)')+')','right=Segment(B,(0.5,0))',
   ...(table?[segment('table',0,.25,-5,.25)]:[])],
  [['Signed acceleration',acc],['Tension',down+'-('+b+')*('+acc+')'],['Force on pulley',(table?'sqrt(2)':'2')+'*('+down+'-('+b+')*('+acc+'))']],
  note||'Positive displacement is downwards on the right. The strings move by equal lengths while taut.',[],false);
}
export const slopeAngle=180*Math.atan(.75)/Math.PI;
export function slope(m,a,force=0,phi=0,mu=0,params=[],note='',fixed=null,r=0){
 const mass='('+m+')',pull='('+force+')',angle='('+a+')°',beta='('+phi+')°';
 if(!params.length){
  params=[knob('Inclination',a,85,0,.1)];
  return slope(m,'@0',force,phi,mu,params,note,fixed,Math.max(9.8*m,Math.abs(force))*1.4);
 }
 r=r||Math.max((Number(m)||5)*9.8,Number(force)||20)*1.5;
 const reaction='('+mass+'*9.8*cos('+angle+')-'+pull+'*sin('+beta+'))';
 const friction=fixed!==null?'('+fixed+')':'('+mu+')*'+reaction;
 const net=pull+'*cos('+beta+')-'+mass+'*9.8*sin('+angle+')+('+friction+')';
 const cmd=['plane=Line((0,0),(cos('+angle+'),sin('+angle+')))',vec('weight',0,'-9.8*'+mass)];
 if(force!==0)cmd.push(vec('pull',...resolve(force,'('+a+')+('+phi+')')));
 const features=[vec('reaction',...resolve(reaction,'('+a+')+90'))];
 if(mu!==0||fixed!==null)features.push(vec('friction',...resolve(friction,a)));
 return model('Resolve along the plane',params,sym(r),cmd,
  [['Normal reaction',reaction],['Friction along slope',friction],['Force up slope',net],['Acceleration up slope','('+net+')/'+mass]],
  note||'Take uphill to the right. Reveal the contact forces. A negative reaction would mean loss of contact.',features);
}
const m=(v=2,r=10)=>trial('mass',v,r,.1);
const f=(v=10,r=60)=>trial('force',v,r);
const pq=()=>[trial('p',1,15,-15),trial('q',2,15,-15)];
function yearOne(n){
 switch(n){
 case 2:return [forces([[2,1],[3,-4]],7),forces([[-1,3],[-3,1]],6),
  graph('Driving then braking',[time(30)],[-2,33,-3,21],[path('speed',[[0,0],[12,18],[30,0]]),'x=@0'],[['Braking distance','18^2/2']])];
 case 3:return forces([[30,0],[-30,0],[0,40],[0,-5]],47);
 case 4:return [forces([['@0',0],[-3,0],[0,5],[0,-5]],8,[trial('P',2,7)]),forces([[5,0],[-7,0],[0,4],[0,-6]],9)];
 case 5:return forces([[2,3],[4,-1],[-3,2],['@0','@1']],11,[trial('a',1,10,-10),trial('b',1,10,-10)]);
 case 6:return [forces([[7,-9],[5,6],['@0','@1']],17,pq()),forces([[1,-3],['@0','2*@0']],12,[trial('p',2,5)])];
 case 7:return forces([['@0','2*@1'],['-2*@0','-@1'],[3,-4]],14,[trial('a',1,6,-6),trial('b',2,6,-6)]);
 case 8:return forces([[3,-2],['@0','2*@0']],19,[trial('a',2,9)],'Align the resultant with the guide.',['y=10*x/13']);
 case 9:return forces([[-7,-4],[4,2],['@0','@1']],13,[trial('a',1,10,-10),trial('b',1,10,-10)]);
 case 10:return forces([['@0',0],resolve('@1','@2')],21,[trial('first magnitude',6,10),trial('second magnitude',4,10),trial('angle',50,180)]);
 case 11:return [forces([[800,0],[-200,0]],1000,[],'',[],2000),lift(50,0,0),forces([[0,300],[0,-686]],790,[],'',[],70)];
 case 12:return slope(5,0,"@0",0,0,[knob("Pull",20,40)],'The horizontal resistance is four newtons.',-4);
 case 13:return graph('Vertical launch',[trial('u',15,35),time(6)],[-.2,6,-12,58],['f(x)=17.5+@0*x-4.9*x^2','P=(@1,f(@1))'],[['Velocity','@0-9.8*@1']],'Look for an impact speed of 28 m/s.');
 case 14:return lift(300,500,0);
 case 15:return forces([['@0',0],[-20,0]],90,[f(35,80)],'Match one metre per second after two seconds.',[],50);
 case 16:return graph('Coasting van',[time(40)],[-2,42,-5,19],['f(x)=16-200*x/400','P=(@0,f(@0))'],[['Displacement','16*@0-200*@0^2/800']]);
 case 17:return forces([[3,8]],12,[],'',[],.5);
 case 18:return forces([[80,50],['10*@0','20*@1'],[-75,100]],290,[trial('p',2,15,-15),trial('q',-4,15,-15)],'Compare the resultant with the force needed for the stated acceleration.',[vec('target','60*0.8','-60*1.5')],60);
 case 19:return forces([['7*@0','-3*@0']],30,[knob('Mass',3,4,.1)],'The acceleration is fixed at seven east and three south.');
 case 20:return forces([[2,3],['@0','@1']],19,pq(),'Align the resultant with the line.',['y=-4*x']);
 case 21:return forces([[6,'@0']],16,[trial('b',2,14)],'Match the 045° bearing.',['y=x'],4);
 case 22:return [forces([[2,5],['@0','@1']],20,pq(),'Match the stated direction.',['y=-2*x']),forces([[-4,0],['@0','2*@0']],22,[trial('k',2,10)],'',[],.5)];
 case 23:case 24:return pair(5,3,40,10,6);
 case 25:return lift(.4,.6,.5);
 case 26:return lift(50,950,-2);
 case 27:return pair(8,2,'@0',0,0,[f(5,12)]);
 case 28:return pair('@0','3*@0',50000,4000,10000,[m(1000,5000)]);
 case 29:return pair(10,5,180,0,0,[],true);
 case 30:return pair(6,'@0',118,0,0,[m(3)],true);
 case 31:return pair(6400,1600,12000,'@0',2000,[trial('R',2000,10000)]);
 case 32:return [pair(900,300,1200,200,100),pair(900,300,'-@0',200,100,[trial('braking force',300,1500)])];
 case 33:return pulley(2,3,0,false,[],'Take the masses in units of m. The tension and pulley force are also per unit m.');
 case 34:return pulley(.4,.8,'0.08*9.8',true);
 case 35:return pulley('@1',5,0,false,[trial('k',2,4.99,.01)],'A is on the right. Use mass units of m. Match the acceleration to a quarter of g.');
 case 36:return pulley(3,4,0,false,[],'A is the heavier body on the right.');
 case 37:return pulley('@1',3,0,false,[trial('k',2,2.99,.01)],'Use mass units of m. Match the acceleration to a third of g.');
 case 38:return pulley(3,'@1',0,false,[trial('m',5,10,3.01)],'A is on the right. Use the stated distance and time to check the acceleration.');
 case 39:return graph('Motion after impact',[time(1.2)],[-.1,1.3,-1.2,1],['f(x)=3.2*1.25*x-4.9*x^2','P=(@0,f(@0))'],[['Velocity','3.2*1.25-9.8*@0']],'The origin is the position of B when A hits the ground.');
 case 40:return pulley(5,3,24.5,true);
 case 41:return pulley(2.5,1.5,'@1',true,[trial('friction k',4,14.7)],'Use the stated descent in three quarters of a second to test the trial friction.');
 }
}
function yearTwo(n,s){
 switch(n){
 case 2:return slope('@0','@1',0,0,0,[m(),trial('angle',30,75)]);
 case 3:return [polar(5,60),polar(7,30)];
 case 4:return [polar(8,30),polar(6,135),polar(9,-37)];
 case 5:return slope(8,0,10,30);
 case 7:return forces([resolve(3,115),resolve(4,-32)],7);
 case 8:return [[15,150,20,210],[25,50,10,-30],[10,120,20,-20]].map(([a,b,c,d])=>forces([resolve(a,b),resolve(c,d),resolve('@0','@1')],48,
  [trial('B',16,43),trial('direction',30,180,-180)],'Measure direction anticlockwise from the positive horizontal. Seek a zero resultant.'));
 case 9:return s.includes('10 kg')?slope(10,0,'@0',45,0,[f(20)]):slope('@0',0,20,25,0,[m(20,60)],'',null,450);
 case 10:return forces([resolve('@0',60),resolve('@0',120),[0,-80*9.8],[0,20*9.8]],920,[trial('T',250,700)],'Compare the two tensions and air resistance with the weight.');
 case 11:return forces([[0,12],['@0',0],resolve('@1',210)],35,[trial('first force',5,30),trial('second force',12,30)],'Match the resultant to the short target vector.',[vec('target','2*sqrt(3)',2)]);
 case 12:return slope(10,15);
 case 13:return slope('@0',30,49,-60,0,[m(3)],'The force is directed into the slope. Match an uphill acceleration of 0.5.');
 case 14:return slope(2,slopeAngle,4);
 case 15:return slope(6,15,30,0,0,[trial('resistance',8,30)],'Seek constant speed.','-@0');
 case 16:return slope('@0',30,0,0,0,[m(1,2)],'Match the normal reaction to five newtons.',null,22);
 case 17:return slope(5,30,30,-30);
 case 18:return slope(3,40,6,50,0,[trial('friction',8,30)],'The six-newton force is vertically upwards. Seek constant speed.','@0');
 case 19:return slope('@0',30,26,45,0,[m(2,4)],'Match an uphill acceleration of one. Keep the reaction non-negative.',-12);
 case 20:return graph('Limit of static friction',[trial('normal reaction',30,60),trial('coefficient',.4,1.5),trial('pull',8,50)],[0,55,-2,52],
  ['f(x)=If(x<@0*@1,x,@0*@1)','P=(@2,f(@2))'],[['Limit','@0*@1'],['Unbalanced force','@2-f(@2)']],'Compare the required friction with its limiting magnitude.');
 case 21:return graph('Limiting friction',[knob('Coefficient',.74,1.5)],[-2,100,-5,140],['f(x)=@0*x'],[],'Use the table values to compare limiting friction against normal reaction.');
 case 22:return slope(5,0,20,0,-.2);
 case 24:return slope(2,30,'@0',slopeAngle,-1/3,[trial('tension',10,30)],'Seek equilibrium on the point of upward motion.');
 case 25:return s.includes('0.5 kg')?slope(.5,15,0,0,'@0',[trial('coefficient',.1,.5)],'Match an acceleration of 0.25 down the slope.',null,6):slope(2,20,'@0',0,.3,[f(2,10)],'Match an acceleration of 0.2 down the slope.',null,23);
 case 26:return slope(10,0,'@0',45,-.1,[f(12)],'Take positive horizontal motion in the direction of the pull. Match an acceleration of 0.3.');
 case 27:return graph('Locked wheels',[trial('coefficient',.1,.3)],[-2,45,-5,24],['f(x)=20-9.8*@0*x','B=(30,0)'],[['Deceleration','9.8*@0']],'Fit the velocity line to the stopping time.');
 case 28:return slope('@0','@1',0,0,'@2',[m(),trial('inclination',35,80),trial('coefficient',.5,3)],'Seek zero acceleration with friction acting uphill.');
 }
}
export function forceModels(group,n,source){
 if(group==='a10')return yearOne(n);
 if(group==='b5')return yearTwo(n,source);
}
