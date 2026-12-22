import {graph,knob,model,segment,vec} from './dynamics-tools.js';
import {trial} from './dynamics-forces.js';

const modulus=(x=20,r=60)=>trial('modulus',x,r,.01);
const scaled='Use the natural length and mg as units. ';
function elastic(l,k,x,m=0,spring=false,params=[],note='',normal=false){
 const ext=spring?'(x-'+l+')':'If(x>'+l+',x-'+l+',0)';
 const t='('+k+')*'+ext+'/'+l;
 const max=Math.max(2.5*l,x*1.4,typeof k==='number'?l*(1+1.4*m*(normal?1:9.8)/k):0);
 const h=Math.max((Number(k)||params[0][1])*(max-l)/l,m*(normal?1:9.8),1);
 const extra=m?[['Downward force',m+'*'+(normal?1:9.8)+'-f(@0)']]:[];
 return graph(spring?'Spring force':'String tension',[knob('Current length',x,max),...params],[-.06*max,1.07*max,spring?-h:-.1*h,1.15*h],
  ['f(x)='+t,'P=(@0,f(@0))','x='+l,...(m?['y='+m*(normal?1:9.8)]:[])],
  [['Extension','@0-'+l],['Signed tension','f(@0)'],['Elastic energy','f(@0)*(@0-'+l+')/2'],...extra],
  note||'Compare the current length with the natural length. The shaded area gives the stored elastic energy.',
  ['area=Polygon(('+l+',0),(@0,0),(@0,f(@0)))']);
}
function symmetric(l,d,k,y,m,params=[],note='',normal=false){
 const r=Math.max(d*1.4,2*y),a='sqrt('+d+'^2+@0^2)';
 const each='(('+k+')*('+a+'-'+l+')/'+l+')';
 const measures=[['Length of each part',a],['Tension in each',each],['Upward pull','2*'+each+'*@0/'+a],['Elastic energy',each+'*('+a+'-'+l+')']];
 if(m)measures.push(['Vertical acceleration','2*'+each+'*@0/('+a+'*'+m+')-'+(normal?1:9.8)],
  ['Potential loss',m+'*'+(normal?1:9.8)+'*@0']);
 return model('Midpoint under two tensions',[knob('Vertical displacement',y,1.6*r),...params],[-r,r,-1.7*r,.35*r],
  ['A=(-'+d+',0)','B=('+d+',0)','P=(0,-@0)','left=Segment(A,P)','right=Segment(P,B)'],measures,
  note||'Compare the two equal tensions and their vertical components.');
}
function fall(l,k,m,d,h=0){
 const end=Math.max(d*1.2,2.5*l);
 const top=Math.max(m*9.8*end,k*(Math.max(h-l,0))**2/(2*l))*1.1;
 return graph('Elastic and gravitational energy',[knob('Distance below support',d,end)],[-.05*end,end,-top*.08,top],
  ['f(x)=If(x>'+l+','+k+'*(x-'+l+')^2/(2*'+l+'),0)',
   'g(x)=f('+h+')+'+m+'*9.8*(x-'+h+')','x=@0'],
  [['Elastic energy','f(@0)'],['Kinetic energy','g(@0)-f(@0)'],['Speed','sqrt(2*(g(@0)-f(@0))/'+m+')']],
  'The first curve shows stored energy and the second shows the available energy. Negative kinetic energy is outside the motion.');
}
function rough(l,k,m,a,mu,h,normal=false){
 const weight=m*(normal?1:9.8);
 const tension=k+'*(x-'+l+')/'+l;
 return graph('Elastic force on a slope',[knob('Length',h,l*2),knob('Coefficient',mu,1,.0,.001)],
  [0,l*2,-1.15*k,1.15*k],['f(x)='+tension,'y='+weight+'*sin('+a+'°)','x=@0'],
  [['Elastic force','f(@0)'],['Friction limit',weight+'*@1*cos('+a+'°)'],['Unopposed downhill force',weight+'*sin('+a+'°)-f(@0)']],
  (normal?scaled:'')+'Compare the force required for equilibrium with the available friction.');
}
export function springs(group,n){
 if(group!=='f3')return;
 switch(n){
 case 2:case 3:case 26:return graph('Hooke’s law',[trial('natural length',1,2,.1),modulus(),trial('extension',.5,2,-1)],
  [-1,2,-30,50],['f(x)=@1*x/@0','P=(@2,f(@2))'],[['Spring force','f(@2)'],['Stored energy','@2*f(@2)/2']],
  'The graph uses signed extension. Only a spring can sustain compression.');
 case 4:return elastic(2,29.4,3,4);
 case 5:return [elastic(1,123,2,0,false,[],'Read length in multiples of l.'),elastic(3,'@1',6,0,true,[modulus(60,140)],'Match the force to 99 N.'),elastic(1,40,.75,0,true,[],'Read length in multiples of l.')];
 case 6:return graph('Springs in series',[trial('PQ',2.1,2.6,1.6)],[1.5,2.7,-2,25],
  ['f(x)=20*(x-1.6)/1.6','g(x)=28*(4-x-1.4)/1.4','x=@0'],[['PQ tension','f(@0)'],['QR tension','g(@0)']],'The total length is four metres. Fit equal tensions.');
 case 7:case 8:return graph('Two vertical strings',[modulus(60,140),knob('Length in metres',1.2,1.5,.9)],[.85,1.5,-5,140],
  ['f(x)=175*If(x>1,x-1,0)+@0*(x-0.9)/0.9','y=5*9.8','P=(@1,f(@1))'],[['Total tension','f(@1)']],'Match the combined tension to the weight.');
 case 9:return graph('Spring fixed at both ends',[trial('height above floor',2,5)],[0,5,-5,10],
  ['f(x)=2*(x-1)+1','g(x)=2*(5-x-1)','x=@0'],[['Upward imbalance','g(@0)-f(@0)']],scaled+'Match the two curves to balance the forces.');
 case 11:case 12:return symmetric(1,1,4,Math.tan(Math.PI/6),0,[],'Use l and mg as units. The printed angle to the horizontal is 30°.',true);
 case 13:case 14:return rough(1,3,1,30,1/Math.sqrt(3),1.2,true);
 case 15:return model('Hinged rod and elastic string',[trial('natural length',2.5,4,.1)],[-1,6,-3.5,1],
  ['P=(0,0)','R=(5,0)','Q=(9/5,-12/5)','rod=Segment(P,Q)','cord=Segment(Q,R)',vec('weight',.9,-2.7,.9,-1.2)],
  [['Tension','30*(4-@0)/@0'],['Moment imbalance','3*30*(4-@0)/@0-5*9.8*0.9']],
  'The rod and the string are perpendicular. Balance moments at the hinge.');
 case 16:return graph('Strings in series',[knob('Tension in units of mg',1,2)],[-.1,2.1,-.1,2.2],
  ['f(x)=1+x/2','g(x)=1+x/4','x=@0'],[['Combined length in units of l','f(@0)+g(@0)']],'Both strings carry the same force.');
 case 17:return model('Perpendicular strings',[trial('length PA',1,2,.5),trial('tension PB',10,25)],[-2.2,1.2,-1.3,.4],
  ['A=(-@0*cos(30°),0)','B=(@0*sin(30°)/tan(60°),0)','P=(0,-@0*sin(30°))','s=Segment(A,P)','t=Segment(B,P)'],
  [['PB','Distance(P,B)'],['Tension PA','19.6*(@0-0.5)'],['Horizontal balance','@1*cos(60°)-19.6*(@0-0.5)*cos(30°)'],
   ['Vertical balance','@1*sin(60°)+19.6*(@0-0.5)*sin(30°)-19.6']],'Adjust the elastic length and the other tension for equilibrium.');
 case 18:return rough(.8,20,2,Math.atan(.75)*180/Math.PI,.5,1);
 case 20:return elastic(.5,20,1.5,2);
 case 21:return symmetric(.15,.24,'@1',.07,1.5,[modulus(280,600)],'Set the drop to zero and match the tension to 240 N. Then restore the drop of 0.07 m.');
 case 22:return graph('Release below equilibrium',[knob('Additional displacement',.2,.4)],[-.1,.5,-30,10],
  ['f(x)=-20*x/(0.8*0.4)','P=(@0,f(@0))'],[['Downward acceleration','f(@0)']],'Displacement is measured from equilibrium, where the weight is already balanced.');
 case 23:return symmetric(.2,.3,20,.4,2);
 case 24:return graph('Mass above the spring',[knob('Length',1,2)],[0,2.1,-18,46],
  ['f(x)=-40*(x-1.5)/1.5','P=(@0,f(@0))','y=19.6'],[['Upward acceleration','(f(@0)-19.6)/2']],
  'The compressed spring is below the mass. Compare the upward spring force and the weight.');
 case 25:return rough(1.6,21.5,1,Math.atan(5/12)*180/Math.PI,.5,1.2);
 case 27:return elastic(1.4,6,1.6);
 case 28:return elastic(1.2,10,2,2,true);
 case 29:return elastic(1,'@1',3,2,false,[modulus(1.5,4)],scaled+'Match tension to twice the weight unit.',true);
 case 30:return graph('Equilibrium under a horizontal pull',[trial('length in units of a',1.5,3,1)],[-.1,3,-.3,4],
  ['f(x)=2*(x-1)','y=sqrt(1+(5/4)^2)','x=@0'],[['Elastic energy in mga','f(@0)*(@0-1)/2']],scaled+'Compare the tension with the resultant of the other two forces.');
 case 32:return fall(2,19.6,.5,2);
 case 34:return graph('Bumper compression',[knob('Compression',.1,.2)],[-.01,.21,-1,6],
  ['f(x)=4.5+9.8*x*sin(15°)-20*x','g(x)=50*x^2/0.4','x=@0'],[['Kinetic energy','f(@0)-g(@0)'],['Speed','sqrt(2*(f(@0)-g(@0)))']],
  'Compare available energy with elastic energy before the first stop.');
 case 35:return graph('Energy on the rough plane',[trial('slope angle',30,80,1),trial('coefficient',.2,1),trial('travel in units of a',.5,2)],
  [-.1,2.1,-.1,2.1],['f(x)=x^2/2','g(x)=x*(sin(@0°)-@1*cos(@0°))','x=@2'],[['Kinetic energy in mga','g(@2)-f(@2)']],scaled+'Use a coefficient smaller than the tangent of the angle.');
 case 36:return symmetric(1,1,'@1',Math.sqrt(3),1,[modulus(2,6)],'Use l and mg as units. At the given angle compare stored energy with gravitational energy lost.',true);
 case 37:return fall(1,21.6,2,1,3);
 case 38:return graph('Downward projection',[trial('speed in units of √ag',1,4),knob('Distance in units of a',10/3,4)],
  [-.1,4.1,-.1,7],['f(x)=If(x>1,3*(x-1)^2/4,0)','g(x)=@0^2/2+x','x=@1'],[['Kinetic energy in mga','g(@1)-f(@1)']],
  'Calibrate tension using equilibrium at five thirds of the natural length.');
 case 39:return symmetric(1.5,1.5,'@1',1,1,[modulus(100,300)],'Compare the stored energy and the loss of height at the first stop.');
 case 40:return fall(2,117.6,3,2);
 case 41:return graph('String on a rough incline',[trial('coefficient',.2,.75),knob('Distance',2,3)],[-.1,3,-.5,32],
  ['f(x)=If(x>1,20*(x-1)^2,0)','g(x)=19.6*x*(3/5-@0*4/5)','x=@1'],[['Kinetic energy','g(@1)-f(@1)']],
  'Compare the stored elastic energy and the work available from gravity after friction.');
 case 42:return graph('Connected displacements',[trial('time in units of √(a/g)',2,3),trial('x in units of a',.5,1)],[-.1,1.1,-1,4],
  ['f(x)=@0^2/2-2*x','P=(@1,f(@1))'],[['Drop in units of a','f(@1)'],['Extension in units of a','f(@1)-@1']],
  'Compare the horizontal movement with the drop using the stated displacement identity.');
 }
}
