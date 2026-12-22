import {model,plot,variable} from './year-two-tools.js';

const pi=Math.PI;
const angle=(x,max=3.14)=>variable('θ (rad)',x,.01,max,.01);
function figure(...args){return {...model(...args),axes:false}}
function sector(r,t,goal='',extra=false){
 const radius=variable('Radius',r,.1,Math.max(15,2*r),.1);
 const m=figure('Arc and sector',[radius,angle(t,extra?1.4:3.14)],
  ['O=(0,0)','A=(@0,0)','B=(@0*cos(@1),@0*sin(@1))','u=CircularSector(O,A,B)'],[-r*.45,r*1.3,-r*.15,r*1.35],
  goal||'Compare the arc length, perimeter and area as the radius and central angle change.',
  [['Arc','@0*@1'],['Perimeter','@0*(2+@1)'],['Sector area','@0^2*@1/2']]);
 if(extra){
  m.commands.push('C=(@0,@0*tan(@1))','s=Segment(A,C)','v=Segment(B,C)');
  m.readouts.push(['AC','Distance(A,C)'],['Outer area','@0^2*tan(@1)/2'],['Area between arc and tangent','@0^2*(tan(@1)-@1)/2']);
 }
 return m;
}
function ring(r,w,t,goal){
 return figure('Concentric arcs',[variable('Inner radius',r,.1,18,.1),variable('Width',w,.1,10,.1),angle(t)],
  ['O=(0,0)','A=(@0,0)','B=(@0+@1,0)','C=((@0+@1)*cos(@2),(@0+@1)*sin(@2))','D=(@0*cos(@2),@0*sin(@2))',
   's=Segment(A,B)','v=Segment(C,D)','u=CircularArc(O,A,D)','w=CircularArc(O,B,C)'],
  [-4,r+w+4,-1,r+w+3],goal,[['Perimeter','2*@1+(2*@0+@1)*@2'],['Area','((@0+@1)^2-@0^2)*@2/2'],['10θ','10*@2']]);
}
function unit(degrees,radians=false){
 const a=radians?'@0*pi':'@0°',start=degrees/180;
 return model('Degrees and radians',[radians?variable('Multiple of π',start,0,2,1/180):variable('Degrees',degrees,0,360,1)],
  ['O=(0,0)','c=Circle(O,1)','A=(1,0)','B=(cos('+a+'),sin('+a+'))','s=Segment(O,A)','u=Segment(O,B)','v=CircularArc(O,A,B)'],
  [-1.3,1.3,-1.3,1.3],'Compare the counterclockwise angle with one complete turn.',
  [['Degrees',radians?'180*@0':'@0'],['Radians',a],['Multiple of π',radians?'@0':'@0/180']]);
}
export function smallAngle(){
 return plot('Small angles','sin(5*x)+tan(2*x)-cos(2*x)',[-.3,.3,-3,2],{start:.1,step:.001,extra:['g(x)=2*x^2+7*x-1'],
  readouts:[['Difference','f(@0)-g(@0)']],note:'Compare the two graphs near zero. Measure all angles in radians.'});
}
export function radians(n,q){
 switch(n){
 case 2:return q===1?[unit(45),sector(3,.5)]:[plot('Solve on the given interval','sin(x)',[0,3.15,-1,1.5],{extra:['v: y=1/2']}),smallAngle()];
 case 4:return plot('Sine in radians','sin(x)',[-7,7,-2,2],{features:['A=(@0,f(@0))','s=Tangent(A,f)','g(x)=cos(x)'],readouts:[['Cosine','cos(@0)']]});
 case 5:return [...[90,45,135,72].map(x=>unit(x)),...[60,30,270,150].map(x=>unit(x,true))];
 case 6:return [45,60,270,120,30,135,90].map(x=>unit(x));
 case 7:return ['sin','cos'].map(f=>plot('Quarter turns',f+'(x)',[-.3,6.6,-1.5,1.5],{start:0,lo:0,hi:2*pi,step:pi/2}));
 case 11:return figure('Two right triangles',[variable('BC',2,.5,4,.1)],
  ['A=(0,0)','B=(@0/tan(pi/3),0)','C=(x(B),@0)','D=(-2*sqrt(6)*sin(pi/3)/3,2*sqrt(6)*cos(pi/3)/3)','p=Polygon(A,B,C)','q=Polygon(A,C,D)'],
  [-2.2,2.8,-.5,3],'Find AC from the first triangle and check the second right angle at A.',
  [['AC','Distance(A,C)'],['DC','Distance(D,C)'],['DC divided by √2','Distance(D,C)/sqrt(2)']]);
 case 13:return [sector(5.2,.8),sector(7,.6,'Adjust the trial angle to match the 2.45 cm arc.')];
 case 15:return figure('Triangle and arc BD',[angle(.7,1.5),variable('AB',8,1,11,.1),variable('AC',11,8,15,.1)],
  ['A=(0,0)','B=(@1,0)','C=(@2*cos(@0),@2*sin(@0))','D=(@1*cos(@0),@1*sin(@0))','p=Polygon(A,B,C)','s=CircularArc(A,B,D)'],
  [-1,13,-1,12],'Trace the boundary BC, CD and the arc BD. Keep D between A and C.',
  [['Arc BD','@0*@1'],['BC','Distance(B,C)'],['Perimeter','@0*@1+Distance(B,C)+Distance(C,D)']]);
 case 16:return ring(3,2,.8,'Compare the two arc lengths and the two radial edges. Test the 14 cm perimeter.');
 case 17:{
  const m=sector(5,1.2,'Compare the perimeter with that of the square of area 36 cm².');
  m.commands.push('p=Polygon((7,0),(13,0),(13,6),(7,6))');m.bounds=[-1,15,-1,10];m.params[0][0]='Trial radius';return m;
 }
 case 18:return figure('Brooch template',[variable('Radius',2,.5,3,.1),variable('Multiple of π',2/3,1/60,59/60,1/60)],
  ['O=(0,0)','A=(-@0,0)','B=(@0,0)','C=(@0*cos(@1*pi),@0*sin(@1*pi))','c=Circle(O,@0)','s=Segment(A,B)','t=Segment(A,C)','v=CircularArc(O,B,C)','u=Segment(O,C)'],
  [-3,3,-3,3],'Follow AB, chord AC and arc CB. Compare the two angles at O.',[['Angle COA','pi*(1-@1)'],['Perimeter','2*@0+Distance(A,C)+@1*pi*@0']]);
 case 21:{
  const m=sector(4,1.1);m.commands.push('s=Segment(A,B)');m.readouts.push(['Minor segment','@0^2*(@1-sin(@1))/2']);return m;
 }
 case 22:{
  const m=q===1?sector(6,.8,'Adjust the trial radius until the sector area is 28.9 cm².'):sector(55,.8,'Adjust the angle to match a 176 m boundary.');
  m.params[q-1][0]='Trial '+m.params[q-1][0];return m;
 }
 case 24:return sector(9,.7,'Compare triangle OAC with sector OAB to find the area outside the arc.',true);
 case 25:return sector(12,.9,'Find a trial angle which makes the area 100 cm². Then check the perimeter.');
 case 26:return ring(5,8,.5,'Try to meet both conditions. The area is 48 cm² and the inner radius must equal 10θ.');
 case 27:return figure('Fixed angle between chords',[angle(.8,2.9),variable('Position on remaining arc',.4,.05,.95,.01)],
  ['O=(0,0)','c=Circle(O,1)','Q=(cos(@0),-sin(@0))','R=(cos(@0),sin(@0))','P=(cos(@0+@1*(2*pi-2*@0)),sin(@0+@1*(2*pi-2*@0)))',
   's=Segment(P,Q)','v=Segment(P,R)','w=CircularArc(O,Q,R)'],[-1.3,1.3,-1.3,1.3],
  'Hold θ fixed and move P on the opposite arc. Compare the triangular and circular parts of the area.',
  [['Area','sin(@0)*(cos(@0)-x(P))+@0-sin(2*@0)/2']],['t=Segment(Q,R)']);
 case 33:return plot('Count the roots','sin(x)^2+3*sin(x)*cos(x)+2*cos(x)^2',[0,6.29,-1,4]);
 case 35:{
  const m=sector(1,.6,'Compare the inner triangle, sector and outer triangle. Measure θ in radians.',true);
  m.params.shift();m.commands.push('w=Segment(A,B)');m.readouts.push(['Inner area','sin(@1)/2']);
  const unitRadius=s=>s.replaceAll('@0','1').replaceAll('@1','@0');
  m.commands=m.commands.map(unitRadius);m.readouts=m.readouts.map(([k,s])=>[k,unitRadius(s)]);return m;
 }
 case 37:return q===2?plot('Cosine approximation','(cos(x)-1)/tan(2*x)',[-.3,.3,-.1,.1],{start:.1,step:.001,extra:['g(x)=-x/4']}):
  plot('Sine approximation','sin(3*x)/(x*sin(4*x))',[-.3,.3,-20,20],{start:.1,step:.001,extra:['g(x)=3/(4*x)']});
 }
}
