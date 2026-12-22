import {graph,knob} from './dynamics-tools.js';
import {trial} from './dynamics-forces.js';

const asin=x=>Math.asin(x)*180/Math.PI;
function kinetic(m,u,v=0){
 const r=Math.max(Math.hypot(u,v)*1.4,1);
 return graph('Kinetic energy',[knob('Velocity i',u,r,-r),knob('Velocity j',v,r,-r)],[-r,r,-.1*m*r*r,m*r*r],
  ['f(x)='+m+'*(x^2+@1^2)/2','P=(@0,f(@0))'],[['Speed','sqrt(@0^2+@1^2)'],['Energy','f(@0)']],
  'The horizontal axis is the i component. Both components contribute to the energy.');
}
function energy(label,param,xmax,ymax,law,other,measures=[],extras=[],note=''){
 return graph(label,[param,...extras],[-.03*xmax,1.05*xmax,-.15*ymax,1.05*ymax],
  ['f(x)='+law,'g(x)='+other,'x=@0'],[['First energy','f(@0)'],['Second energy','g(@0)'],['First minus second','f(@0)-g(@0)'],...measures],note);
}
function uphill(m,d,a,mu,u=null,known=true){
 const extra=mu==='@1'?[trial('coefficient',.25,1)]:[];
 const ymax=2*m*9.8*d;
 const label=known?'Distance':'Trial distance';
 const gravity=m+'*9.8*sin('+a+'°)',friction=m+'*9.8*cos('+a+'°)*'+mu;
 const req='('+gravity+'+'+friction+')*x';
 return energy('Work against gravity and friction',knob(label,d,d*1.5),d*1.5,ymax,
  u===null?gravity+'*x':String(m*u*u/2),u===null?friction+'*x':req,
  [['Gravity cost',gravity+'*@0'],['Friction cost',friction+'*@0'],['Total work','('+gravity+'+'+friction+')*@0']],extra,
  u===null?'Compare the work against gravity and friction as distance increases.':'Compare the initial kinetic energy with the work required over the distance. Match the curves at rest.');
}
function power(m,k,v,resistance,a=0){
 const variable=resistance===null,params=[knob('Speed',v,Math.max(65,v*2),.1,.1)];
 if(variable)params.push(trial('resistance',200,1400));
 const g=m?m+'*9.8*sin('+a+'°)':'0';
 const drag=(variable?'@1':resistance)+'+'+g;
 const measures=[['Driving force','f(@0)'],['Opposing force','g(@0)']];
 if(m)measures.push(['Acceleration','(f(@0)-g(@0))/'+m]);
 return graph('Constant engine power',params,[0,params[0][3],-100*k,300*k],
  ['f(x)='+k*1000+'/x','g(x)='+drag,'x=@0'],measures,
  'Compare driving force with combined resistance and gravity at the chosen speed. The intersection gives steady motion.');
}
function demand(m,r,v,sine){
 return graph('Power at steady speed',[knob('Speed',v,v*2),knob('Resistance',r,r*2)],[0,v*2,-500,4*v*(r+m*9.8*sine)],
  ['f(x)=(@1+'+m+'*9.8*'+sine+')*x','P=(@0,f(@0))'],[['Required watts','f(@0)']],'The force balances the component of weight and the resistance.');
}
export function energyModels(group,n,s){
 if(group==='f3'&&n===31)return graph('Elastic and kinetic energy',[knob('Total energy',12,20,.5),knob('Stiffness',10,20,1),knob('Extension',.5,2)],
  [0,2.1,-2,22],['f(x)=@1*x^2/2','g(x)=@0-f(x)','x=@2'],[['Elastic potential','f(@2)'],['Kinetic energy available','g(@2)']],
  'Test conservation with no external work or height change. Stiffness is modulus divided by natural length. Negative kinetic energy would be inaccessible.');
 if(group!=='f2')return;
 if(n===17)return graph('Net work and mechanical energy',[knob('Initial energy',15,30),knob('Driving force',3,6),knob('Resistance',2,6),knob('Distance',4,10)],
  [-1,11,-10,60],['f(x)=@0+(@1-@2)*x','P=(@3,f(@3))'],
  [['Work supplied','@1*@3'],['Work against resistance','@2*@3'],['Final mechanical energy','f(@3)']],
  'Choose trial forces parallel and opposite to the displacement. The gradient gives the net force.');
 switch(n){
 case 2:return graph('Work by a horizontal force',[knob('Force',8,16),knob('Distance',5,10)],[-1,11,-1,17],['y=@0','x=@1'],
  [['Work','@0*@1']],'Work equals area under the force–distance graph.',['area=Polygon((0,0),(@1,0),(@1,@0),(0,@0))']);
 case 3:return graph('Work on a 30° slope',[trial('mass',2,6,.1),trial('force Y',20,60),trial('distance',5,10)],[-1,11,-5,300],
  ['f(x)=@1*x','g(x)=@0*9.8*x*sin(30°)','x=@2'],[['Work supplied','f(@2)'],['Potential gain','g(@2)']]);
 case 4:return uphill(2,12,30,.35);
 case 5:return uphill(8,15,asin(5/13),.3);
 case 6:return uphill(.5,3,asin(7/25),'@1');
 case 7:return uphill(1.5,8,40,.4);
 case 8:return uphill(2,3,asin(.6),.35);
 case 9:return graph('Mechanical energy',[trial('mass',2,10,.1),trial('height',4,10),trial('speed',6,15)],[-1,16,-5,350],
  ['f(x)=@0*x^2/2','y=@0*9.8*@1','x=@2'],[['Total','f(@2)+@0*9.8*@1']]);
 case 10:
  if(s.startsWith('10')||s.startsWith('5 '))return kinetic(10,5);
  if(s.startsWith('2 tonnes')||s.startsWith('3 '))return kinetic(2000,3);
  if(s.startsWith('4')||s.startsWith('50'))return kinetic(4,3,-4);
  if(s.startsWith('20'))return kinetic(20,-5,12);
  break;
 case 11:return uphill(3,10,asin(.6),0);
 case 12:return energy('Descending package',knob('Distance',12,15),15,65,'0.6*10^2/2+0.6*9.8*x*sin(30°)','0.6*9^2/2',
  [],[],'Compare the energy available at the lower level with the final kinetic energy.');
 case 13:return graph('Playground slide',[knob('Distance',4,6)],[-.2,6.2,-100,1150],
  ['f(x)=25*9.8*x*sin(48°)','P=(@0,f(@0))'],[['Energy lost','f(@0)']],'Follow the loss of gravitational potential energy down the slope.');
 case 14:return energy('Energy at water level',knob('Drop height',2,4),4,24,'0.6*9.8*x','0.6*4.8^2/2');
 case 15:return energy('Energy of the car',knob('Distance',500,550),550,2300000,'750*20^2/2','750*15^2/2+750*9.8*x*sin(30°)');
 case 16:return energy('Vertical climb',trial('height',10,30),30,24000,'80*9.8*x','15700');
 case 18:return uphill(2,5,45,.4,8,false);
 case 19:return energy('Skier and skis',knob('Distance',1400,1800),1800,40000,'55*6^2/2+55*9.8*50','55*4^2/2+55*9.8*25+12*x',[],[],
  'Take the low point as zero height. Compare the starting energy with the final energy plus work against resistance.');
 case 20:case 21:return energy('Connected particles',trial('drop s',2,5),5,105,'2*9.8*x','9.8*(3/5+5/8*4/5)*x',
  [['Common speed','sqrt(2*(f(@0)-g(@0))/3)'],['Further slide','(f(@0)-g(@0))/(3*9.8*(3/5+5/8*4/5))']],[],
  'Use m as the mass unit. Compare the drop in energy of B with the uphill work for A.');
 case 22:return uphill(3,3,0,.4,6,false);
 case 23:return energy('Work against resistance',trial('distance',.05,.1),.1,26000,'0.15*500^2/2','250000*x');
 case 24:return uphill(2,2,30,1/3,6,false);
 case 25:return energy('Vertical tennis shot',knob('Height above ground',28,46,1),46,30,'1.7^2/(2*0.058)','0.058*9.8*(x-1)',[['Initial speed','1.7/0.058']]);
 case 26:return energy('Descent over 50 m',trial('resistance',150,500),500,32000,'80*3^2/2+80*9.8*50*sin(30°)','80*12^2/2+50*x');
 case 27:return energy('Slope then level ground',trial('resistance',100,240),240,27000,'70*9.8*60*sin(20°)','(60+50)*x');
 case 28:return energy('Downhill, level, uphill',trial('descent length',20,40),40,6900,'40*9.8*x*sin(25°)','40*9.8*25*sin(6°)+18*(x+15+25)');
 case 29:return graph('Power and speed',[trial('force',10,40),trial('speed',5,15)],[-1,16,-2,230],['f(x)=@0*x','P=(@1,f(@1))'],[['Power','f(@1)']]);
 case 30:return power(1250,24,6,600);
 case 31:return demand(64,20,5,1/14);
 case 32:return power(850,9,7,350);
 case 33:return power(1000,12,24,null);
 case 34:return [power(1200,24,20,null,5),power(1200,24,20,null)];
 case 35:return [power(800,26,18,750),power(800,26,18,750,9)];
 case 36:return [demand(1500,600,30,0),power(1500,600*30/1000,30,600,8)];
 case 37:return [power(150000,350,20,6000,2),power(150000,350,20,6000)];
 case 38:return power(null,10,20,'150+3*x');
 case 39:return power(4000,28,10,'1200+8*x');
 }
}
