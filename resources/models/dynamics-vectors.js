import {model,graph,knob,time,vec} from './dynamics-tools.js';

// Coefficients in ascending powers of time. Differentiate each component
// before substituting the time so that speed and acceleration follow P.
function moving(a,b,t,bounds,params=[],other=[],note='',velocity=false,mass=0){
 const law=(c,x,d=0)=>c.slice(d).map((k,i)=>'('+k+')*'+(d===0?1:d===1?i+1:(i+2)*(i+1))+(i?'*'+x+'^'+i:'')).join('+')||'0';
 const commands=['trace=Curve('+law(a,'t')+','+law(b,'t')+',t,0,'+t+')','P=('+law(a,'@0')+','+law(b,'@0')+')'];
 if(other.length){
  const [c,d]=other;
  commands.push('second=Curve('+law(c,'t')+','+law(d,'t')+',t,0,'+t+')','Q=('+law(c,'@0')+','+law(d,'@0')+')');
 }
 const vx=law(a,'@0',Number(!velocity)),vy=law(b,'@0',Number(!velocity));
 const ax=law(a,'@0',velocity?1:2),ay=law(b,'@0',velocity?1:2);
 const measures=[['Velocity i',vx],['Velocity j',vy],['Speed','sqrt(('+vx+')^2+('+vy+')^2)'],['Acceleration i',ax],['Acceleration j',ay]];
 if(!velocity)measures.push(['Position i','x(P)'],['Position j','y(P)']);
 if(mass)measures.push(['Force magnitude',mass+'*sqrt(('+ax+')^2+('+ay+')^2)']);
 if(other.length)measures.push(['Separation','Distance(P,Q)']);
 return model(velocity?'Velocity vector':'Position in the plane',[time(t),...params],bounds,commands,measures,
  note||'Move the time control to follow P. Reveal the velocity vector at that instant.',
  [vec('u','x(P)+'+vx,'y(P)+'+vy,'x(P)','y(P)')],true);
}
const trial=(k,v=2,l=-10,r=10)=>knob('Trial '+k,v,r,l);
function scalar(label,law,t,lo,hi,measures,params=[],extras=[],note=''){
 return graph(label+' against time',[time(t,1),...params],[-.03*t,t*1.04,lo,hi],
  ['f(x)='+law,'P=(@0,f(@0))',...extras],[[label,'f(@0)'],...measures],note);
}
export function vectors(group,n,source){
 if(group!=='b8')return;
 switch(n){
 case 2:return [
  moving([1,-2],[-3,3],3,[-7,4,-5,9],[],[],'Velocity components as a function of time. The arrow from P represents the acceleration.',true),
  vectors(group,24,source)[1],vectors(group,31,source)
 ];
 case 3:return moving([3,4],[1,2],3,[-1,21,-2,11]);
 case 4:return moving([3,2],[7,-1],8,[-1,23,-4,11]);
 case 5:return moving([0,-3,1],[0,1,1.5],3,[-7,11,-3,28]);
 case 7:return moving([-4,3],[2,3],3,[-7,11,-2,18],[trial('n')],[[6,-2],[1,'@1']],'Vary n and the time to bring the two ships together.');
 case 8:return moving([0,0,.1],[0,-9,.3],20,[-8,52,-79,10]);
 case 9:return moving([12,-1,1],[12,1,-2],3,[-6,26,-18,19],[trial('initial i of B',10,0,22),trial('initial j of B',-5,-16,10)],
  [['@1',1],['@2',0,1]],'Compare the two positions at three seconds.');
 case 10:return moving([0,-4,.5],[0,8,-3.5],8,[-16,12,-172,45],[],[[0],[40,-25]],'The two ships start at noon. Use hours for time.');
 case 11:return graph('Flight paths above the tower',[time(45),knob('Trial delay',15,35)],[-40,1150,-950,400],
  ['f(x)=-100*x/20+3*(x/20)^2','g(x)=40*x/70-4*(x/70)^2','P=(20*@0,f(20*@0))','Q=(70*(@0-@1),g(70*(@0-@1)))'],
  [['Horizontal separation','Distance(P,Q)']],'Track Q only after the second plane has passed the tower.');
 case 18:return scalar('Acceleration','cos(2*pi*x)',3,-1.2,1.2,[['Velocity','(1+sin(2*pi*@0))/(2*pi)'],['Displacement','@0/(2*pi)+(1-cos(2*pi*@0))/(4*pi^2)']]);
 case 19:return scalar('Displacement','2*x^(3/2)+exp(-2*x)/3',3,-1,12,[['Velocity','3*sqrt(@0)-2*exp(-2*@0)/3'],['Force','6*(1.5/sqrt(@0)+4*exp(-2*@0)/3)']]);
 case 20:return scalar('Acceleration','3*sqrt(x)',5,-1,8,[['Velocity','2*@0^(3/2)'],['Distance','4*@0^(5/2)/5']]);
 case 21:return scalar('Displacement','@1*sqrt(x)',25,-10,260,[['Velocity','@1/(2*sqrt(@0))']],[trial('k',30,1,60)],['A=(25,200)'],'Fit the curve to the finish time.');
 case 22:return scalar('Velocity','2+8*sin(@1*x)',4*Math.PI,-7,12,[['Acceleration','8*@1*cos(@1*@0)']],[trial('k',1,.05,2)],[],'Match the initial acceleration to 4.');
 case 23:return scalar('Velocity','If(x<=4,10*x-2*x^(3/2),24-((x-4)/2)^4)',10,-60,30,[['Position','If(@0<=4,5*@0^2-4*@0^(5/2)/5,54.4+24*(@0-4)-(@0-4)^5/80)']],[],['x=4']);
 case 24:return [
  graph('Velocity components',[time(4)],[-.2,4.2,-2,17],['f(x)=x^2','g(x)=sin(x)','x=@0'],[['Acceleration i','2*@0'],['Acceleration j','cos(@0)']]),
  model('Motion under one force',[knob('Time',2,4,.1)],[-5,144,0,170],
   ['trace=Curve(2*t^3,50/sqrt(t),t,0.1,4)','P=(2*@0^3,50/sqrt(@0))'],
   [['Speed','sqrt(36*@0^4+625/@0^3)'],['Acceleration i','12*@0'],['Acceleration j','37.5/@0^2.5'],['Force i','9.6*@0'],['Force j','30/@0^2.5']], '',[],true)];
 case 25:return moving([0,0,4],[0,24,-3],4,[-10,100,-7,62]);
 case 26:return moving([0,-12,0,1],[0,-6,4],5,[-25,95,-16,100],[],[],'Use the corrected mass of 0.5 kg for the force.',false,.5);
 case 27:return moving([4,-6,3],[0,0,'@1',1],3.5,[-12,49,-90,82],[trial('k')],[],'Adjust k to match the speed at three seconds.');
 case 28:return model('Position in the plane',[time(4)],[-7,156,-7,65],
  ['trace=Curve(6*t^2,t^(5/2),t,0,4)','P=(6*@0^2,@0^(5/2))'],[['Velocity i','12*@0'],['Velocity j','2.5*@0^(3/2)'],['Acceleration i','12'],['Acceleration j','3.75*sqrt(@0)']],
  '',[vec('u','x(P)+12*@0','y(P)+2.5*@0^(3/2)','x(P)','y(P)')],true);
 case 29:return source.includes('9.')?moving([0,-3,2],[0,5,1],4,[-5,44,-5,54]):moving([0,18,0,-4],[0,0,'@1'],2,[-38,26,-5,38],[trial('c',2,.1,8)]);
 case 30:return moving([0,20,0,-2],[0,0,'@1'],2.5,[-15,38,-3,45],[trial('k',2,.1,8)]);
 case 31:return moving([2,0,1.5],[-3,0,0,1/6],4,[-3,52,-7,26]);
 case 32:return moving([20,-6,2],[-15,9,0,-1/3],3,[-5,36,-20,21]);
 case 33:return moving([2,-5,2],[5,3],4,[-8,36,-3,26],[trial('c')],[[11,-2],[2,'@1']],'Seek a collision on the line with j component 14.');
 case 34:return moving([0,0,0,0,.5],[0,0,4,0,0,-.2],4,[-16,150,-170,38]);
 case 35:return moving([-12,2,0,1],[5,-4,3],3,[-18,54,-6,42]);
 case 36:return model('Velocity components',[time(5,Math.PI/2)],[-8,16,-9,9],
  ['trace=Curve(t^2-4*t-pi^2/4+2*pi,-6*cos(t),t,0,5)','P=(@0^2-4*@0-pi^2/4+2*pi,-6*cos(@0))'],
  [['Speed','sqrt(x(P)^2+y(P)^2)']],'The velocity is zero at π/2 seconds.',[vec('u','x(P)','y(P)')],true);
 case 37:return moving([2,-3,2.5],[-5,8,-.5],2,[-5,13,-10,14],[],[],'P gives the velocity components.',true);
 case 38:return moving([6,0,1],[0,2,0,-1/3],3,[-10,32,-13,18],[trial('initial i of Q'),trial('initial j of Q')],[['@1',-4,0,1],['@2',0,-1]],'Match the positions after three seconds.');
 case 39:return moving([4,0,-1.5,2/3],[-6,0,0,0,-.5],6,[-90,206,-690,50]);
 case 40:return moving([1,-3,2],[2,4],6,[-10,70,-12,40],[trial('k')],[[11,5],[5,'@1']],'Adjust k to bring P and Q to the same position at the same time.');
 }
}
