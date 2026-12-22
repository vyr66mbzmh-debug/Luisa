import {graph} from './worksheet-algebra.js';
import {study} from './studies.js';
import {worksheetWireframe} from './worksheet-wireframe.js';
function model(desc,params,commands,bounds,readouts,note,features=[]){
 return {kind:'construction',desc,params,commands,bounds,readouts,note,features};
}
function algebra(idx){
 const expr=['5x-2x','5a*6b','8x=48',null,'y+8=5','x^2+13','5(x-7)','2x+6x-y-3y','u+a*t','p^5*p^7',null,'3x-7=11','12+3x'];
 if(expr[idx])return graph(expr[idx],idx===5?{x:-3}:idx===8?{u:20,a:-5,t:2.5}:{});
 if(idx===3)return {...model('Continue the sequence',[['Trial fifth term',15,0,30,1]],['A=(1,5)','B=(2,9)','C=(3,13)','D=(4,17)','T=(5,@0)'],
  [0,6,0,28],[['First gap','9-5'],['Last gap','@0-17']],'Compare consecutive differences. Where should the next point go?'),axes:true,independentAxes:true};
 if(idx===10)return {...model('Taxi fare',[['Initial fee (£)',3.5,0,8,.1],['Rate (£/km)',1.2,.1,4,.1],['Journey (km)',12,1,20,.5],['Target fare (£)',10.1,8,20,.1]],
  ['f(x)=@0+@1*x','P=(@2,f(@2))','h:y=@3'],[-2,20,-2,24],[['Fare (£)','f(@2)'],['Distance (km)','(@3-@0)/@1']],
  'Read distance horizontally and fare vertically. Compare the starting fee with the gradient.'),axes:true};
 return {...model('Inequality',[['Trial x',3,-2,6,.1],['Boundary',2,-1,5,.1]],['T=(@0,0)','s=Segment((0,0),(6,0))'],
  [-2,7,-2,2],[['Boundary minus x','@1-@0']],'Move T along the printed scale. Check which side satisfies the strict inequality.',
  ['c=Circle((@1,0),.1)','v=Vector((@1-.1,0),(-1.5,0))']),axes:true};
}
function geometry(idx){
 if([0,4,6].includes(idx)){
  const m=worksheetWireframe('3.3.01',idx===0?9:idx===4?1:0);
  m.desc='Inspect the solid';return m;
 }
 if([1,5,8].includes(idx)){
  const [n,from,to,scale]=idx===1?[720,'cm','m',.01]:idx===5?[5.4,'kg','g',1000]:[2700,'ml','litres',.001];
  return study('conversion',[n],{scale,desc:from+' → '+to,controls:[from],to});
 }
 if(idx===2)return model('Count the sides',[['Turn (°)',0,0,360,1]],
  ['O=(0,0)','A=(3*cos(@0°),3*sin(@0°))','p=Polygon(A,Rotate(A,72°,O),Rotate(A,144°,O),Rotate(A,216°,O),Rotate(A,288°,O))'],
  [-5,5,-4,4],[],'Trace the boundary once. Does its name depend on its orientation?');
 if(idx===3)return model('Circular region',[['First endpoint (°)',50,0,170,1],['Second endpoint (°)',190,180,350,1]],
  ['O=(0,0)','s=Circle(O,4)','p=CircularSector(O,(-3.2,-2.4),(1.12,-3.84))','A=(4*cos(@0°),4*sin(@0°))','B=(4*cos(@1°),4*sin(@1°))','v=Segment(A,B)'],
  [-7,7,-5,5],[],'Compare the endpoints of AB with the two straight edges bounding the printed region.');
 if(idx===7)return {...model('Length on a ruler',[['Length (cm)',4.2,.1,7,.1]],['A=(0,0)','B=(@0,0)','s=Segment(A,B)'],
  [-1,8,-2,2],[['Length (mm)','10*@0']],'One horizontal unit represents one centimetre. The display size depends on zoom.'),axes:true};
 if(idx===9)return model('Measure the turn',[['Trial angle (°)',30,1,179,1]],
  ['O=(0,0)','A=(4,0)','B=(-2.4,3.2)','s=Ray(O,A)','t=Ray(O,B)','u=Ray(O,Rotate(A,@0°,O))'],[-5,6,-2,5],
  [['Measured angle (°)','Angle(A,O,B)*180/pi']],'Fit the trial ray to the sloping arm. Its position is estimated from the printed diagram.');
 if(idx===10)return model('Angles about a point',[['Reflex angle (°)',205,181,260,1]],
  ['O=(0,0)','A=(0,-4)','B=(4,0)','C=Rotate(A,-@0°,O)','s=Segment(O,A)','t=Segment(O,B)','u=Segment(O,C)'],
  [-5,6,-5,5],[['x (°)','360-90-@0']],'Use the fixed right angle and the reflex turn to account for a revolution.');
 return model('Compare two shapes',[['Trial base',6,5,8,.1],['Trial height',3,1,4,.1]],
  ['p=Polygon((0,0),(@0,0),(@0/2,@1))','q=Polygon((0,-5),(@0,-5),(@0-1,-5+@1),(1,-5+@1))'],
  [-2,10,-6,5],[],'Which pair of sides remain equal in the triangle? Which pair remain parallel below?');
}
function statistics(idx){
 if(idx===0||idx===1){
  const params=idx?[['Red',7,1,12,1],['White',3,1,12,1],['Trial chance',.5,0,1,.01]]:[['Flavours',4,2,10,1],['Trial chance',.5,0,1,.01]];
  const t=idx?'@2':'@1',p=idx?'0/(@0+@1)':'1/@0';
  return model('Probability scale',params,['s=Segment((0,0),(1,0))','T=('+t+',0)','a=Text("0",(0,-0.08))','b=Text("0.5",(0.5,-0.08))','c=Text("1",(1,-0.08))'],
   [-.2,1.2,-.4,.4],[[idx?'Green':'Vanilla',p]],'Move T along the scale. Compare the favourable outcomes with the total.', ['P=('+p+',0)']);
 }
 if(idx===2){
  const colours=['Blue','Red','Black','Yellow','White'];
  const order=[0,1,2,1,3,1,0,0,4,2,4,1,1,3,0,4,4,1,1,0];
  const commands=colours.map((v,i)=>'t_'+i+'=Text("'+v+'",(-4,'+i+'))');
  order.forEach((v,i)=>commands.push('P_'+i+'=('+(i+1)+','+v+')'));
  commands.push('s:x=@0+0.5');
  const readouts=colours.map((v,i)=>[v,order.flatMap((x,j)=>x===i?['If(@0>'+j+',1,0)']:[]).join('+')]);
  return model('Tally the colours',[['Entries counted',1,1,20,1]],commands,[-5,22,-1,6],readouts,'Read across the rows of printed colours. Count points up to the vertical line.');
 }
 if(idx===3){
  const names=['Magpie','Starling','Pigeon','Chaffinch','Blackbird'];
  const commands=names.map((v,i)=>'t_'+i+'=Text("'+v+'",(-5,'+(-2.6*i)+'))');
  const features=[];
  [8,10,5,3,9].forEach((n,i)=>{
   for(let j=0;j<n;j++){
    const x=Math.floor(j/4)*2.2+j%2,y=-2.6*i-Math.floor(j%4/2);
    (i===4?features:commands).push('p_'+(i*12+j)+'=Polygon(('+x+','+y+'),('+(x+1)+','+y+'),('+(x+1)+','+(y+1)+'),('+x+','+(y+1)+'))');
   }
  });
  commands.push('h:y=-2.6*(@0-1)');
  return model('Pictogram',[['Choose row',1,1,5,1]],commands,[-6,9,-13,3],[['Magpies and pigeons','2*4+4+1']],
   'Each block of four squares stands for four birds. Compare the incomplete blocks and complete the final row.',features);
 }
 if(idx===4)return model('Number cards',[['Choose card',1,1,5,1]],
  ['P=(@0,-.3)',...[1,2,2,3,4].flatMap((v,i)=>['p_'+i+'=Polygon(('+(i+.6)+',0),('+(i+1.4)+',0),('+(i+1.4)+',1),('+(i+.6)+',1))','t_'+i+'=Text("'+v+'",('+(i+.93)+',.4))'])],
  [0,6,-1,2],[['P(2)','2/5'],['P(below 10)','5/5']],'Move P through the five cards. Count repeated numbers separately.');
 const commands=['A=(@0,@1)'];
 const features=[];
 for(let i=0;i<3;i++){
  commands.push('s_'+i+'=Text("'+'CTH'[i]+'",('+(i+1)+',0))','t_'+i+'=Text("'+'FBR'[i]+'",(0,'+(i+1)+'))');
  for(let j=0;j<3;j++)features.push('n_'+(3*i+j)+'=Text("'+'CTH'[i]+'FBR'[j]+'",('+(i+1.1)+','+(j+1)+'))');
 }
 return model('Packed lunches',[['Sandwich',1,1,3,1],['Snack',1,1,3,1]],commands,[-1,5,-1,4],[],'Move A to choose one sandwich and one snack.',features);
}
export function worksheetGrids(id,idx){
 if(id==='6.0.06')return algebra(idx);
 if(id==='6.0.12')return geometry(idx);
 if(id==='6.0.18')return statistics(idx);
}
