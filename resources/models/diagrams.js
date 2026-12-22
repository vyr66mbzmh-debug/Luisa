import {printedGraphs} from "./printed-graphs.js";
import {printed} from "./printed-geometry.js";
import {study} from './studies.js';
import {worksheetTriangle} from './worksheet-triangles.js';
const span=(s,x)=>[s,x,x/2,x*1.5,.1];
const deg=(s,x)=>[s+' (°)',x,1,89,1];
function transform(t,svg){
 const path=svg.match(/<polygon points="([^"]+)"/)?.[1];
 if(!path||!svg.includes('viewBox="0 0 310 222"'))return;
 const points=path.split(' ').map(pair=>pair.split(',').map(Number)).map(([x,y])=>[(x-155)/15,(111-y)/15]);
 if(points.some(([x,y])=>![x,y].every(Number.isInteger)))return;
 const v=t.match(/\\binom\{(-?\d+)\}\{(-?\d+)\}/),r=t.match(/Rotate (\d+)°/),k=t.match(/scale factor ([\d.]+)/),mirror=t.match(/Reflect in x=(-?\d+)/),c=t.match(/about \((-?\d+),(-?\d+)\)/);
 const commands=[],features=[],params=[];
 const add=(name,x)=>{params.push([name,x,-10,10,.5]);return '@'+(params.length-1)};
 if(mirror)commands.push('l: x='+add('Mirror x',+mirror[1]));
 const shift=v?[add('Horizontal',+v[1]),add('Vertical',+v[2])]:null;
 if(c){
  commands.push('O=('+add('Centre x',+c[1])+','+add('Centre y',+c[2])+')');
  if(r)params.push(['Turn (°)',+r[1],-360,360,5]);
  if(k)add('Scale factor',+k[1]);
 }
 if(!params.length)return;
 const names=points.map(([x,y],i)=>{
  const n='ABCDEF'[i];commands.push(n+'=('+x+','+y+')');
  const X=mirror?'(2*@0-x('+n+'))':'x('+n+')',Y='y('+n+')';
  const image=r?'Rotate('+n+',@2°,O)':k?'(@0+@2*('+X+'-@0),@1+@2*('+Y+'-@1))':
   '('+X+(shift?'+'+shift[0]:'')+','+Y+(shift?'+'+shift[1]:'')+')';
  features.push(n+'_1='+image);return n;
 });
 commands.push('p=Polygon('+names.join(',')+')');
 features.push('q=Polygon('+names.map(n=>n+'_1').join(',')+')');
 return {kind:'construction',desc:'Image of the printed triangle',params,commands,features,axes:true,bounds:[-10,10,-7,7],note:'Predict the new position of each vertex before showing its image.'};
}
export function fromDiagram(code,n,label,text,svg=''){
 const t=text.replace(/[$]/g,'').replace(/\^?\\circ/g,'°');
 const words=[...svg.matchAll(/<text[^>]*>([^<>]+)</g)].map(m=>m[1]).join(' ');
 const linked=printed(code,n,label,t,words,svg);if(linked.length)return linked;
 const chart=printedGraphs(code,n,label,t,words,svg);if(chart.length)return chart;
 const x=[...words.matchAll(/\d+(?:\.\d+)?/g)].map(m=>+m[0]);
 const wrap=m=>m?[{...m,label}]:[];
 const triangle=(...s)=>wrap(worksheetTriangle('',0,s));
 const build=(desc,params,commands,readouts,bounds,features=[])=>wrap({kind:'construction',desc,params,commands,readouts,bounds,features});
 if(code==='9-45'&&svg)return wrap(transform(t,svg));
 if(code==='10-9'){
  if(words.includes('11cm ? 40°'))return triangle('AT','cm',11,40);
  if(words.includes('? 26cm 80°'))return triangle('OT','cm',26,80);
  if(words.includes('21cm 8cm'))return triangle('AH','cm',8,21);
  if(words.includes('9cm 37cm'))return triangle('OH','cm',9,37);
  if(words.includes('4m p 51°'))return triangle('AT','m',4,51);
  if(words.includes('q 4m 52°'))return build('Adjacent and hypotenuse',[span('Adjacent (m)',4),deg('Angle',52)],['A=(0,0)','B=(@0,0)','C=(@0,@0*tan(@1°))','p=Polygon(A,B,C)'],[['Hypotenuse (m)','Distance(A,C)']],[-2,9,-1,7]);
  if(words.includes('8 feet 20 feet'))return triangle('OH','feet',8,20);
  if(t.includes('50 feet away'))return build('Two views of the tree',[span('First distance (ft)',50),deg('Elevation',23),span('Second distance (ft)',100)],
   ['A=(0,0)','B=(-@0,0)','C=(-@2,0)','T=(0,@0*tan(@1°))','p=Polygon(A,B,T)','s=Segment(C,T)','g=Segment(B,C)'],[['Height (ft)','Distance(A,T)'],['Second elevation (°)','atan(y(T)/@2)*180/pi']],[-115,15,-10,55]);
  if(t.includes('100 foot cliff'))return build('Cliff and rowing boat',[span('Height (ft)',100),span('First distance (ft)',300),deg('Second depression',8)],
   ['A=(0,0)','B=(@1,0)','T=(0,@0)','p=Polygon(A,B,T)','r=Ray(T,(1,@0))','s=Ray(T,(1,@0-tan(@2°)))'],[['First depression (°)','atan(@0/@1)*180/pi'],['Second distance (ft)','@0/tan(@2°)']],[-80,850,-70,320],['C=(@0/tan(@2°),0)','g=Segment(A,C)']);
  if(t.includes('10 m ramp'))return triangle('HT','m',10,30);
  if(t.includes('rises 4 for every 5'))return triangle('AO','units',5,4);
  if(t.includes('horizontal side of length 4'))return triangle('AO','units',4,1);
  if(t.includes('ramp at angle')||t.includes('horizontal ground'))return triangle('AO','units',4,3);
  if(t.includes('lookout is 14'))return triangle('AO','m',26.5,14);
  if(t.includes('depression to a boat is 25'))return wrap({kind:'wave',wave:'tan',angle:25,degrees:true,desc:'Angle of depression'});
  if(t.includes('Face north'))return wrap(study('bearing',[0,1]));
  if(/Walk east and north|3 km east and 4 km north/.test(t))return build('Measure from north',[span('East (km)',3),span('North (km)',4)],['O=(0,0)','A=(0,@1)','B=(@0,@1)','p=Polygon(O,A,B)'],[['Bearing (°)','atan(@0/@1)*180/pi'],['Distance (km)','Distance(O,B)']],[-2,7,-1,6]);
 }
 if(code==='9-11'){
  if(t.includes('Find w')&&x.length===2)return n===3?triangle('AH','cm',...x):triangle('AO','cm',...x);
  if(t.includes('13 m long'))return triangle('AH','m',5,13);
  if(t.includes('17-foot ladder'))return triangle('OH','feet',14,17);
  if(t.includes('7 miles west'))return triangle('AO','miles',7,3);
 }
 if(code==='9-65'&&x.length===3&&t.includes('diagonal'))return wrap({kind:'solid',name:'Cuboid',dims:[...x,'units'],diagonal:true,desc:'Space diagonal'});
 if(code==='9-23'){
  if(words.includes('Not to scale')&&x.length===3)return triangle('AO','m',x[0],x[1]);
  if(t.includes('area of this rhombus')&&x.length===2)return build('Diagonals',[span('First diagonal (cm)',x[0]),span('Second diagonal (cm)',x[1])],
   ['A=(-@0/2,0)','B=(0,@1/2)','C=(@0/2,0)','D=(0,-@1/2)','p=Polygon(A,B,C,D)'],[['Area (cm²)','Area(p)']],[-10,10,-9,9],['g=Segment(A,C)','h=Segment(B,D)']);
  if(t.includes('Match the number')){
   const count=['Pentagon','Hexagon','Heptagon','Octagon','Nonagon','Decagon'].findIndex(name=>words.startsWith(name));
   if(count>=0)return wrap(study('polygon',[count+5],{concealed:true}));
  }
 }
 if(code==='9-47'&&words.includes('°')){
  if(x.length===2)return wrap(study('sector',x));
  if(t.includes('48cm'))return build('Area of a sector',[span('Area (cm²)',48),['Angle (°)',250,1,359,1],span('Trial radius (cm)',5)],
   ['O=(0,0)','A=(@2,0)','B=Rotate(A,@1°,O)','s=CircularSector(O,A,B)'],[['Trial area','pi*@2^2*@1/360'],['Required radius','sqrt(@0*360/(pi*@1))']],[-8,8,-7,7]);
 }
 if(code==='9-33'&&t.startsWith('Measure the bearing')){
  const pts=[...svg.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)"/g)];
  if(pts.length===2){
   const [[,x1,y1],[,x2,y2]]=pts;
   const a=(360+Math.round(Math.atan2(x2-x1,y1-y2)*180/Math.PI))%360;
   return [{label,...study('bearing',[a,1],{desc:'Bearing',concealed:true})}];
  }
 }
 if(code==='9-33'&&!t.includes('333°')){
  const values=[...t.matchAll(/(\d{3})°/g)].map(m=>+m[1]);
  if(!values.length&&words.includes('270°'))values.push(x.at(-1));
  if(values.length)return values.map(a=>({label,...study('bearing',[a,1],{desc:values.length>1?'Direction '+(values.indexOf(a)+1):'Bearing',concealed:!!t.match(/^Measure/)})}));
 }
 return [];
}
