import {graph,knob,time,segment,arrows} from './dynamics-tools.js';

// Parametric time has the same origin for the point and the components.
// Targets are given positions, reference levels or constraints on the flight.
function flight(h,u,v,params,range,extras=[],note='',g=9.8,initial=0){
 const [width,height,duration,bottom=-.15*height]=range;
 const x='('+u+')',y='('+v+')',fall='('+y+'-'+g+'*@0)';
 return graph('Projectile trajectory',[time(duration,initial),...params],[-width*.08,width*1.1,bottom,height*1.15],
  ['f(x)='+h+'+'+y+'*x/'+x+'-'+g+'*x^2/(2*'+x+'^2)','P=('+x+'*@0,f('+x+'*@0))',...extras],
  [['Horizontal distance','x(P)'],['Height','y(P)'],['Horizontal velocity',u],['Vertical velocity',fall],
   ['Speed','sqrt('+x+'^2+'+fall+'^2)'],['Direction in degrees','atan('+fall+'/'+x+')*180/pi']],
  note||'Follow P until impact. The axes use independent scales for long or shallow trajectories.',
  [segment('drop','x(P)','y(P)','x(P)',0)]);
}
const trial=(name,v,max)=>knob('Trial '+name,v,max,.1);
function launch(h,u,a,range,options={}){
 const {speed=false,elevation=false,extras=[],note,g,t,height=false}=options;
 const values=[knob((speed?'Trial ':'')+'Speed',u,Math.max(u*2,40),.1),knob((elevation?'Trial ':'')+'Elevation',a,89,-89,.1)];
 if(height)values.push(trial('height',h,200));
 return flight(height?'@3':h,'@1*cos(@2°)','@1*sin(@2°)',values,range,extras,note,g,t);
}
export function projectile(group,n){
 if(group==='b6')switch(n){
 case 2:return [launch(50,20,0,[80,50,4]),launch(0,30,35,[100,30,5])];
 case 3:return launch(78.4,25,0,[110,80,4.5]);
 case 4:return launch(122.5,14,0,[120,125,6],{speed:true,extras:['A=(90,0)']});
 case 5:return launch(90,20,0,[130,165,6],{height:true,extras:['A=(100,0)']});
 case 6:case 8:{
  const f=flight(1.2,'@1','0',[knob(n===6?'Table speed':'Trial edge speed',n===6?20:3,n===6?25:5,.1)],
   [n===6?12:3,1.6,.65],[segment('table',-2,1.2,0,1.2)],'Time starts as the particle leaves the edge. Include the first two metres in the total.');
  f.bounds[0]=-2.4;
  f.readouts.push(['Total time',n===6?'2/@1+@0':'4/(5+@1)+@0']);
  if(n===8)f.readouts.push(['Friction coefficient','(25-@1^2)/(4*9.8)']);
  return f;
 }
 case 7:return launch(.09,14,0,[2.5,.1,.18],{note:'Measure height relative to the impact point, nine centimetres below the launch.'});
 case 9:return flight(0,'6.84','18.8',[],[30,20,4]);
 case 10:return launch(0,28,30,[80,15,4]);
 case 11:return flight(42.5,'3*@1/5','4*@1/5',[trial('V',15,40)],[90,66,6],[],'Adjust V so P is on the plane at five seconds.',9.8,5);
 case 12:return launch(0,35,30,[120,20,4],{extras:['y=15']});
 case 13:return flight(52.5,'@1','@2',[trial('horizontal speed',12,30),trial('vertical speed',10,25)],[90,75,6],['y=62.5','B=(50,0)'],
  'Fit the trajectory to the stated height and the impact point.');
 case 14:return arrows('Initial velocity',[trial('k',2,6)],'3*@0','2*@0',20,[['Elevation','atan(2/3)*180/pi']],'Compare the magnitude with three times the square root of 13.');
 case 15:return launch(20,30,30,[120,40,5],{elevation:true,t:3.5,note:'Adjust the elevation to reach ground level at 3.5 seconds.'});
 case 16:return flight(0,'4*@1/5','3*@1/5',[trial('U',20,40)],[42,14,3],['A=(20,3)','x=20']);
 case 17:return flight(20,'5*@1','4*@1',[trial('u',3,10)],[120,48,6],['y=12'],'The height is 12 metres after four seconds.',9.8,4);
 case 18:return launch(14,30,-15,[40,16,1.5]);
 case 19:return launch(0,40,30,[235,60,8],{speed:true,elevation:true,extras:['y=42','B=(196,0)']});
 case 20:return flight(0,'4','5',[],[10,3,2.5,-12],['y=-x']);
 case 21:return launch(2,12,40,[17,6,2],{speed:true,extras:['B=(10,3.05)']});
 case 22:case 23:case 26:return launch(0,20,30,[48,23,4.5],{speed:true,elevation:true,note:'Keep the trial speed fixed and compare the range as the elevation changes.'});
 case 24:case 25:return launch(0,28,40,[86,45,6],{elevation:true,extras:['B=(32,8)']});
 case 27:return launch(15,8,40,[20,20,3],{g:10,extras:['y=2']});
 case 28:return launch(1.5,12,30,[16,5,2],{speed:true,extras:['A=(9,2.4)',segment('net',9,2.4,9,0)]});
 case 29:return flight(0,'@1','2*@1',[trial('k',5,10)],[20,11,3]);
 }
 if(group==='b8')switch(n){
 case 12:return flight(20,'5','8',[],[20,25,4],[],undefined,9.8,1.5);
 case 13:return flight(0,'6','12',[],[16,9,3],['y=x/2']);
 case 14:return flight(25,'3*@1','@1',[trial('p',4,10)],[40,30,3],['y=10'],'Match the known height at two seconds.',9.8,2);
 case 15:return flight(0,'3*@1','4*@1',[trial('u',15,30)],[900,325,17],['B=(750,0)']);
 case 16:return flight(0,'8','10',[],[55,14,6,-130],[],'Use O as the origin. The sea lies below the launch point.',9.8,6);
 case 17:return flight(0,'8','@1',[trial('b',15,30)],[35,25,4],[],undefined,10);
 }
}
