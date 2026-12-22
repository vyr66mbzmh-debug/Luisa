import {model,knob,graph,time,vec,components,polar,path} from './dynamics-tools.js';

const polynomial=(coeff,x='x')=>coeff.map((a,i)=>i?'('+a+')*'+x+'^'+i:'('+a+')').join('+');
const derivative=c=>c.slice(1).map((a,i)=>a*(i+1));
const integral=(c,initial)=>[initial,...c.map((a,i)=>a/(i+1))];
function motion(type,c,duration,start=0,initial=null,extras=[],note=''){
 const samples=Array.from({length:101},(_,j)=>c.reduce((a,b,i)=>a+b*(j*duration/100)**i,0));
 const lo=Math.min(...samples,0),hi=Math.max(...samples,0),pad=.18*(hi-lo);
 const label=['Displacement','Velocity','Acceleration'][type];
 const readouts=[[label,'f(@0)']];
 if(type<2)readouts.push([type===0?'Velocity':'Acceleration',polynomial(derivative(c),'@0')]);
 if(type===0&&c.length>=3)readouts.push(['Acceleration',polynomial(derivative(derivative(c)),'@0')]);
 if(type>=1)readouts.push([type===2?'Velocity':initial===null?'Displacement from start':'Position',polynomial(integral(c,initial??0),'@0')]);
 return graph(label+' against time',[time(duration,start)],[-duration*.06,duration*1.05,lo-pad,hi+pad],
  ['f(x)='+polynomial(c),'P=(@0,f(@0))',...extras],readouts,note||'Follow the curve over the time interval used in the question.',
  ['tangent=Line(P,(@0+1,f(@0)+'+polynomial(derivative(c),'@0')+'))']);
}
const v=(...args)=>motion(1,...args),s=(...args)=>motion(0,...args);
function investigate(){
 return graph('Constant acceleration',[knob('Trial u',2,10,-10),knob('Trial acceleration',1,6,-6),time(5,1)],[-.5,5.5,-15,20],
  ['f(x)=@0+@1*x','P=(@2,f(@2))'],[['Velocity','f(@2)'],['Displacement','@0*@2+@1*@2^2/2']],
  'Compare the gradient and signed area on a velocity–time graph.');
}
function variable(n){
 switch(n){
 case 2:return [v([0,0,0,.5],7,4,null,['y=108']),v([24,-16,2],11,5,null,['y=64'])];
 case 3:return v([0,8,-2],4);
 case 4:return s([0,0,3,-1],3.5);
 case 5:return v([.6,-2,.6],3);
 case 7:return s([0,-36,-1.5,1],7,2);
 case 8:return graph('Initial acceleration',[knob('Trial k',2,10),time(3)],[-.2,3.2,-22,10],
  ['f(x)=@0*x-3*x^2','P=(@1,f(@1))'],[['Velocity','f(@1)'],['Acceleration','@0-6*@1']],'Match the initial gradient to 4.');
 case 9:return s([7.5,3,-3.75,1],3);
 case 10:return s([0,.6,.4,-.2],3);
 case 11:return [v([0,64,-16,1],4,0,null,[],'Use the polynomial up to the first maximum. The speed is then maintained.'),v([20,-14,2],6)];
 case 12:return s([0,0,4.5,-1],4.5);
 case 13:return s([0,3.6,1.76,-.02],90,0,null,['y=4000']);
 case 14:return v([0,6,-1],6,0,5);
 case 15:return v([5,0,-3],3,2,null,['x=2','x=3']);
 case 16:return v([4,-9,2],5,0,15);
 case 17:return v([15,-26,6],6,0,0);
 case 18:return v([5,-12,3],6,2,0);
 case 19:return motion(2,[-3,4],3,0,4);
 case 20:return investigate();
 case 21:return [investigate(),graph('Displacement laws',[time(4,1)],[0,4,-12,24],
  ['f(x)=2*x^2-x^3','g(x)=4*x+7','h(x)=x^2/4','k(x)=3*x-2/x^2','y=6','x=@0'],
  [['A acceleration','4-6*@0'],['B acceleration','0'],['C acceleration','0.5'],['D acceleration','-12/@0^4'],['E acceleration','0']])];
 case 22:return s([0,25,-.2],40,0,null,['g(x)=f(40)-7*x-0.3*x^2','Q=(@0,g(@0))'],'P represents the train and Q represents the bird.');
 }
}
function basic(n,q){
 switch(n){
 case 2:return s([0,3,0,2],3);
 case 5:return [components(3,4),components(-3,0)];
 case 6:return q===1?polar(5,60):q===2?components(5,-12):polar(8,-45);
 case 7:return q===1?polar(6,-150):q===2?components(6,-8):polar(4,150);
 case 8:return q===1?model('Successive displacements',[knob('Second i component',5,9),knob('Second j component',-12,3,-15)],[-2,17,-13,8],
  ['A=(0,0)','B=(6,4)','C=(6+@0,4+@1)','u=Vector(A,B)','v=Vector(B,C)'],[['Separation','Distance(A,C)'],['Path length','Distance(A,B)+Distance(B,C)']],
  'Compare the direct route with the two-stage walk.',['w=Vector(A,C)'],true):components(3,-1);
 case 9:return q===2?components(12,-10):q===3?components(3,-4):components(-.05,.15);
 }
}
function stages(points,end,range,params=null,note=''){
 const commands=[path('trace',points)];
 if(!params)commands.push('x=@0');
 const measures=[];
 for(let i=1;i<points.length;i++){
  const [a,b]=points[i-1],[c,d]=points[i];
  measures.push(['Gradient '+i,'('+d+'-('+b+'))/('+c+'-('+a+'))']);
 }
 const area=points.slice(1).map(([x,y],i)=>'(('+x+')-('+points[i][0]+'))*(('+y+')+('+points[i][1]+'))/2').join('+');
 if(!range[2])measures.push(['Signed area',area]);
 return graph(range[2]||'Velocity against time',params||[time(end)],[-.06*end,1.08*end,range[0],range[1]],commands,measures,note);
}
function trap(rise,speed,flat,fall,max,parameter,note){
 return stages([[0,0],[rise,speed],[rise+'+'+flat,speed],[rise+'+'+flat+'+'+fall,0]],max,[-speed*.1,speed*1.2],[parameter],note);
}
function straight(u,w,t){
 return graph('Acceleration and displacement',[time(t)],[-.05*t,1.08*t,-2,Math.max(u,w)*1.15],
  ['f(x)='+u+'+('+w+'-'+u+')*x/'+t,'P=(@0,f(@0))'],
  [['Acceleration','('+w+'-'+u+')/'+t],['Displacement','('+u+'+f(@0))*@0/2']],
  'Read the velocity from the graph. Compare the gradient and the area.');
}
function constant(n,q){
 switch(n){
 case 2:
  if(q===1)return [[0,21,7],[5,25,10],[9,0,6]].map(([a,b,c])=>stages([[0,a],[c,b]],c,[-2,1.2*Math.max(a,b)],null,'Compare the gradient and the area under the line.'));
  if(q===2)return graph('Distance in miles',[time(60,45)],[-5,65,-5,40],['f(x)=35*x/60','P=(@0,f(@0))'],[['Distance','f(@0)']],'Time is measured in minutes.');
  if(q===3)return graph('Simultaneous equations',[knob('x',0,6,-6)],[-6,6,-6,6],['3*x-2*y=9','x+4*y+4=0','x=@0']);
  return graph('Quadratic roots',[knob('x',0,5,-5)],[-5,5,-10,16],['f(x)=2*x^2+3*x-7','P=(@0,f(@0))'],[['Residual','f(@0)']]);
 case 3:case 8:return graph(n===3?'Displacement sketches':'Velocity sketches',[time(4,1)],[-.2,4,-.5,5],
  ['y=1','f(x)=x',n===3?'g(x)=x^2/4':'y=0','x=@0'],[],'Compare the gradients of the described sketches on trial axes.');
 case 4:return stages([[0,0],[20,5],[50,5],[65,0]],65,[-1,6,'Displacement in km'],null,'Time is in minutes. Multiply each gradient by 60 for kilometres per hour.');
 case 5:return stages([[0,0],[2.5,6],[3,6],[3.75,7.5]],4,[-1,9,'Displacement in divisions'],null,'Use 60 km/h for the first two and a half hours to calibrate the divisions.');
 case 6:return stages([[0,0],[1,12],[1.5,12],[3,-3],[4,0]],4,[-4,14,'Displacement north in km'],null,'Time is in hours after 10 am.');
 case 7:return s([0,10/1.5,-10/2.25],1.5,0,null,[],'Reconstructed from the time intercepts and the peak of the supplied curve.');
 case 9:return stages([[0,6],[8,6],[12,0]],12,[-1,7]);
 case 11:return [trap(30,22,'@0','(90-@0)',120,knob('Trial T',50,89,1),'Set the area to 2145.'),
  graph('Passing the car',[knob('Trial a',1,3),time(70,30)],[-2,73,-50,1400],
   ['f(x)=If(x<=30,22*x^2/60,330+22*(x-30))','g(x)=If(x>=10,@0*(x-10)^2/2)','x=@1','y=990'],
   [['Car distance','f(@1)'],['Motorcycle distance','g(@1)']],'Use the first two stages of the car journey. Compare the positions at 990 m.')];
 case 12:return stages([[0,20],[25,20],[55,8],[115,8],['115+@0',20]],195,[-2,24],[knob('Trial final duration',20,80,1)],'Check the total area against 1960.');
 case 13:return stages([[0,0],[20,8],[60,8],[75,0]],75,[-1,10]);
 case 14:return trap(15,30,'@0',25,140,knob('Trial T',20,100,1),'Compare the area with 2.4 km.');
 case 15:return trap(20,12,'@0',40,460,knob('Trial T',100,400,1),'Compare the area with 4.2 km.');
 case 16:return trap(15,10,'4*@0','@0',115,knob('Trial final duration',4,20,.1),'The middle stage takes four times as long as the last one. Match the area to 480.');
 case 17:return stages([[0,'@0'],[3,10],[10,10],[12,0]],12,[-1,12],[knob('Trial u',5,10)],'Match the area to 100.');
 case 18:return graph('Two journeys',[time(50,20)],[-2,52,-3,34],[path('motorcycle',[[0,0],[8,24],[50,24]]),path('car',[[0,0],[20,30],[50,30]]),'x=@0'],
  [['Motorcycle distance','If(@0<8,1.5*@0^2,96+24*(@0-8))'],['Car distance','If(@0<20,0.75*@0^2,300+30*(@0-20))']],'Compare the areas under the two graphs up to the time marker.');
 case 19:case 28:return investigate();
 case 20:return straight(4,7.5,40);
 case 21:return v([8,-1.5],6,0,null,['y=2']);
 case 22:return straight(0,45/3.6,30);
 case 23:return straight(16,0,40);
 case 24:return v([2,5/20],40,20,null,['y=7','y=11']);
 case 25:return stages([[0,1],[12,19],[22,43]],22,[-3,49]);
 case 26:return stages([[0,0],[20,5],[60,0]],60,[-1,6]);
 case 27:return v([20,.5],50,0,null,['y=30']);
 case 29:return [v([3,5],4,0,null,['y=18']),s([0,13,-2],7,0,null,['y=20'])];
 case 30:return graph('Speed between A and B',[knob('Trial u',10,33.9),time(10)],[-1,11,-3,40],
  ['f(x)=@0+(34-@0)*x/10','P=(@1,f(@1))'],[['Displacement','(@0+f(@1))*@1/2'],['Total distance','(@0+34)*5']],'Match the total area to 240, then locate its halfway point.');
 case 31:return q===11?s([0,12,-2.5],6,0,null,['y=8','y=-8']):s([0,14,-2],7,0,null,['y=22.5']);
 case 32:return graph('Speed squared against distance',[knob('Trial acceleration',.2,.5)],[-30,430,-15,460],
  ['f(x)=14^2+2*@0*(x-100)','B=(100,14^2)','C=(400,20^2)'],[['Initial speed','sqrt(f(0))'],['Time from A to C','(20-sqrt(f(0)))/@0']],'Fit the line through the two known points.');
 case 33:return s([0,4,1],8,1,null,['g(x)=If(x>=1,3*(x-1)+1.8*(x-1)^2)','Q=(@0,g(@0))'],'Q passes A one second after P.');
 case 34:return graph('Checkpoint distances',[knob('Trial initial speed',1,3),knob('Trial acceleration',2,6)],[-.2,2.7,-1,16],
  ['f(x)=@0*x+@1*x^2/2','Q=(1,2.4)','R=(2.5,2.4+11.5)'],[],'Measure time in hours and distance in kilometres. Match both checkpoints.');
 case 35:return graph('Vertical projection',[knob('Trial initial speed',10,25),time(5)],[-.2,5.2,-5,35],
  ['f(x)=@0*x-4.9*x^2','P=(@1,f(@1))'],[['Velocity','@0-9.8*@1']],'Use the curve only until the object returns to its starting level.');
 case 36:return s([1.4,0,-4.9],.6);
 case 37:return s([7,21,-4.9],5);
 case 38:return s([0,20,-4.9],4.3,0,null,['y=10']);
 case 39:return s([50,2,-4.9],3.5,0,null,['g(x)=20*x-4.9*x^2','Q=(@0,g(@0))']);
 case 40:return q===10?s([0,24.5,-4.9],5.2,0,null,['y=21']):graph('Speed after two seconds',[knob('Trial u',25,40,20)],[-.3,8.5,-45,45],
  ['f(x)=@0-9.8*x','P=(2,f(2))','y=@0/3'],[['Velocity after 2 s','f(2)'],['Return time','2*@0/9.8']],'Match the speed after two seconds with a third of the launch speed.');
 case 41:return s([46,-5,-4.9],2.7,0,null,['g(x)=18*x-4.9*x^2','Q=(@0,g(@0))']);
 case 42:return graph('Rebounds from the floor',[knob('Speed ratio',.75,1,0,.01)],[-.1,3.1,-1,11],
  ['f(x)=sqrt(2*9.8*10)*@0*x-4.9*x^2','g(x)=sqrt(2*9.8*10)*@0^2*x-4.9*x^2'],
  [['First height','10*@0^2'],['Second height','10*@0^4']],'Each arc starts its own clock at the floor. Use the part above ground.');
 }
}
export function kinematics(group,n,source){
 const q=Number(source.match(/^\d+/)?.[0]);
 if(group==='a8')return basic(n,q);
 if(group==='a9')return constant(n,q);
 if(group==='a11')return variable(n);
}
