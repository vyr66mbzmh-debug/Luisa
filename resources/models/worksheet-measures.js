// Values read from arrowheads and dimension lines in the pupil PDF.
// Radius, diameter and arcs are different givens even for the same circle.
const round={
 '3.1.14':[
  ['r',9],['r',6.5,'m'],['d',60,'mm'],['d',2.6,'m'],['d',12],['d',67,'mm'],['d',3.7,'m'],['d',35],
  ['r',25,'mm'],['r',8],['r',.7,'m'],['r',13],['d',88,'mm'],['r',7],['d',11],['r',2.9,'m']
 ],
 '3.1.15':[
  ['d',6],['d',14],['d',40,'mm'],['d',30.5,'m'],['r',35,'mm'],['r',2,'m'],['r',14],['r',137,'km'],
  ['r',11,'cm',180],['r',4.7,'cm',90],['d',8.4,'cm',180]
 ],
 '3.1.17':[
  ['d',5],['d',8.2,'m'],['r',47,'mm'],['r',.7,'m'],['r',6],['r',80,'mm'],['r',3.5,'m'],['r',13.5],
  ['d',30,'mm'],['d',1.8,'m'],['d',26,'mm'],['d',45],['r',9],['d',70,'mm'],['r',.5,'m'],['d',14]
 ],
 '3.1.20':[
  ['r',9,'cm',180],['r',25,'mm',180],['r',1.7,'m',180],['d',16,'cm',180],['r',4.5,'cm',90],['r',.6,'m',90],
  ['r',26,'mm',90],['d',6,'cm',90],['r',2.5,'cm',180],['r',6,'cm',90],['d',48,'mm',180],['r',2.8,'m',90],['r',7,'m',270]
 ],
 '3.1.21':[
  ['C',50],['Cπ',24],['C',115,'mm'],['Aπ',16],['A',82],['A',14.2,'m'],['A',35,'cm',180],['Aπ',32,'cm',180],['A',4,'m',90]
 ],
 '3.1.27':[
  ['r',8,'cm',100],['r',6,'cm',70],['r',40,'mm',120],['r',1.2,'m',45],['r',12.5,'cm',23],
  ['r',7.5,'cm',108],['r',10,'cm',195],['r',25,'mm',305],['gap',6,'cm',82],['gap',2.6,'m',256],
  null,null,['r',.85,'m',150],['r',4.2,'m',195]
 ],
 '3.1.30':[
  ['r',6,'cm',70],['r',20,'mm',140],['r',1.2,'m',45],['r',9,'cm',215],['r',2.1,'m',18],
  ['r',15,'cm',75],['r',40,'mm',110],['r',.9,'m',256],['r',7.5,'cm',108],['gap',6,'cm',82],
  null,null,['r',15,'m',130],['r',48,'cm',15]
 ],
 '3.1.33':[
  ['r',15,'cm',55],['r',5,'m',70],['r',30,'cm',170],['gap',42,'mm',65],['r',12,'cm',55],['r',30,'mm',155],
  ['gap',8,'cm',50],['r',2,'m',260],null,null,['rA',8,'cm',70],['A',30,'cm',75],['rP',7,'cm',35]
 ],
 '3.1.35':[
  ['rA',10,'cm',70],['rA',6,'cm',40],['A',135,'cm',275],['A',44,'cm',35],['arc',30,'cm',133],
  ['arc',15,'mm',79],['rL',1.2,'m',1.4],['rP',7,'cm',29]
 ],
 '3.9.12':[null,null,['segment',9,'cm',145],['segment',2.5,'m',128]]
};
const control=(name,x)=>{
 const step=+('1e-'+Math.max(1,(String(x).split('.')[1]||'').length));
 return [name,x,step,2*x,step];
};
function circle(id,idx,[type,value,u='cm',t=360]){
 const pi=type.endsWith('π'),area=type.startsWith('A'),circ=type.startsWith('C');
 const fixed=['rL','rP','rA'].includes(type);
 const label=area?'Area':circ?'Circumference':type==='d'?'Diameter':type==='arc'?'Arc length':'Radius';
 const params=[control(label+' ('+(pi?'π ':'')+u+(area?'²':'')+')',value)];
 let angle=String(t),r='@0',start=value;
 if(fixed){
  params.push(control(({rL:'Arc length',rP:'Perimeter',rA:'Area'})[type]+' ('+u+(type==='rA'?'²':'')+')',t));
  angle='('+({rL:'@1/@0',rP:'(@1-2*@0)/@0',rA:'2*@1/@0^2'})[type]+')*180/pi';
  // Keep the sector between zero and a complete turn.
  params[0][2]=value;
  if(type==='rP'){params[0][3]=value+1;params[1][2]=2*(value+1)+.1}
  params[1][3]=t;
 }else if(t!==360){
  params.push([type==='gap'?'Angle outside (°)':'Angle (°)',t,1,359,1]);
  angle=type==='gap'?'(360-@1)':'@1';
 }
 if(type==='d'){r='(@0/2)';start=value/2}
 if(area){r='sqrt(@0*360/('+angle+(pi?'':'*pi')+'))';start=Math.sqrt(value*360/t/(pi?1:Math.PI))}
 if(circ){r='(@0/(2'+(pi?'':'*pi')+'))';start=value/(2*(pi?1:Math.PI))}
 if(type==='arc'){r='(@0*180/(pi*@1))';start=value*180/(Math.PI*t)}
 const commands=['O=(0,0)','A=('+r+',0)'];
 const readouts=[['Radius ('+u+')',r],['Diameter ('+u+')','2*'+r]];
 const sector=t!==360;
 if(sector){
  const rad='('+angle+')*pi/180',arc=r+'*'+rad;
  commands.push('B=('+r+'*cos('+rad+'),'+r+'*sin('+rad+'))','s=CircularSector(O,A,B)');
  readouts.push(['Angle (°)',angle],['Arc length ('+u+')',arc],['Perimeter ('+u+')',arc+'+2*'+r]);
  if(type==='segment'){
   commands.push('p=Polygon(O,A,B)');
   readouts.push(['Segment area ('+u+'²)','0.5*'+r+'^2*('+rad+'-sin('+rad+'))']);
  }
 }else{
  commands.push('s=Circle(O,A)',type==='d'?'v=Segment((-'+r+',0),A)':'v=Segment(O,A)');
  readouts.push(['Circumference ('+u+')','2*pi*'+r]);
 }
 const a='(pi*'+r+'^2*('+angle+')/360)';
 readouts.push([(sector?'Sector area':'Area')+' ('+u+'²)',a]);
 if(id==='3.1.27'&&idx===12){params.push(control('Cost per m² (£)',82.5));readouts.push(['Cost (£)',a+'*@2'])}
 if(id==='3.1.27'&&idx===13){params.push(control('Depth (m)',1.8));readouts.push(['Litres',a+'*@2*1000'])}
 if(id==='3.1.30'&&idx===12){params.push(control('Cost per m (£)',18.99));readouts.push(['Cost (£)','@2*('+r+'*('+angle+')*pi/180+2*'+r+')'])}
 if(id==='3.1.30'&&idx===13){params.push(control('Time per cycle (s)',2));readouts.push(['Distance per minute (cm)','120/@2*'+r+'*('+angle+')*pi/180'])}
 return {kind:'construction',params,commands,readouts,bounds:[-1.8*start,1.8*start,-1.2*start,1.2*start],desc:sector?'Circular sector':'Circle measurements',
  note:type==='gap'?'The printed angle is outside the required sector. Use the rest of the turn.':sector?'Compare the arc with the whole circumference. Which edges contribute to the perimeter?':'Compare the radius with the diameter. What happens when you double the given quantity?'};
}

const solids={
 '3.2.10':[['C',5],['C',65,'mm'],['S',3,3,10],['B',12,4,2,'m'],['B',8,6,5],['B',24,5,9],['B',2.5,2,4,'m'],['B',3.2,2.4,10.6]],
 '3.2.28':[null,['C',8.5],null,null,['Y',6,9,'cm',true],['Y',4.1,7.3,'m'],null,['H',7],['K',4,18]],
 '3.2.01':[['B',6,3,4],['B',5,3,12,'mm'],['C',8,'m'],['B',8,7,2],['B',1.8,3,4.9,'m'],['S',6,6,12],['B',30,16,20,'mm'],['S',8,8,10,'mm'],['B',7.5,4.5,2.5,'mm']],
 '3.2.05':[['C',5],['C',20,'mm'],['C',1.5,'m'],['B',6,4,3],['B',10,8,25,'mm'],['B',3,2,3.5,'m'],['S',5,5,12],['S',3.5,3.5,4]],
 '3.2.06':[['C',5],['S',4,4,8],['B',9,5,2],['B',6,5,7],['C',1.2,'m'],['B',15,10,22,'mm']],
 '3.2.14':[['Y',7,12],['Y',2,7],['Y',1.8,1.1,'m'],['Y',8,13,'mm'],['Y',9,15],['Y',3,2,'m',true],['Y',4,11,'cm',true],['Y',12,18,'mm',true],['Y',1.9,5.9,'cm',true]],
 '3.2.15':[['Y',5,10],['Y',1,2.5,'m'],['Y',7,25,'mm'],['Y',7.5,9,'cm',true],['Y',1.2,5,'m',true],['Y',5,6],['Y',10,13,'mm',true]],
 '3.2.22':[['Y',6,15],['R',9],['K',40,180,'mm'],['K',8,20,'cm',true],['Y',.4,1.7,'m',true],['R',18,'mm',true],['H',7],null,null,['J',6.5,14]],
 '3.2.23':[['Y',6,15],['R',9],null,['Y',.4,1.7,'m',true],null,['R',18,'mm',true],['H',7],null,null,['J',6.5,14]],
 '3.2.24':[null,null,['P',6,6,10],['P',1.2,1.2,1.8,'m'],['P',8,5,27],['P',.7,.4,2,'m']]
};
const areas={
 '3.1.01':[[5,3],[4,4],[4,2.5],null,[7,7],[3,14],[6,4.5,'mm'],[3,3,'m']],
 '3.1.02':[[5,3,'cm',0],[5,2,'cm',5],[5,4,'cm',2],[7,3,'cm',2],[8,5],[12,5,'mm'],[5,9.5,'m']],
 '3.1.03':[[3,6,'cm',2],[4,4,'cm',2],[4,3,'cm',3],[13,5],[12,15,'mm'],[3.5,2.5,'m'],[30,9,'mm']],
 '3.1.04':[[9,6,'cm',3],[22,10,'cm',8],[14,7,'mm',10],[3.9,2.5,'m',2.1]]
};
function area(id,[a,b,u='cm',third]){
 const sq=id==='3.1.01'&&a===b;
 const params=[control((sq?'Side':'Base')+' ('+u+')',a)];
 if(!sq)params.push(control('Height ('+u+')',b));
 const h=sq?'@0':'@1';
 const commands=['A=(0,0)','B=(@0,0)'];
 const triangle=id==='3.1.02',trap=id==='3.1.04';
 const desc=triangle?'Triangle area':trap?'Trapezium area':id==='3.1.03'?'Parallelogram area':sq?'Square area':'Rectangle area';
 let shift='0',width='@0';
 if(trap){
  params.push(control('Second parallel side ('+u+')',third));
  width='@2';shift='(@0-@2)/2';
 }else if(id!=='3.1.01'){
  params.push([third!=null?'Grid offset':'Slide the top',third??0,-a,a,.1]);shift='@2';
 }
 commands.push('C=('+shift+','+h+')');
 if(triangle)commands.push('p=Polygon(A,B,C)');
 else commands.push('D=('+shift+'+'+width+','+h+')','p=Polygon(A,B,D,C)');
 if(!sq)commands.push('s=Segment(C,('+shift+',0))');
 const n=Math.max(a,b);
 return {kind:'construction',params,commands,desc,bounds:[-n*.5,n*1.5,-n*.2,n*1.2],
  note:triangle||id==='3.1.03'?'The base and perpendicular height fix the area. Slide the top sideways and check.':'Change the dimensions and compare the areas.',
  readouts:[['Area ('+u+'²)','Area(p)']]};
}

export function worksheetMeasures(id,idx){
 const row=solids[id]?.[idx];
 if(row){
  const [kind,...dims]=row;
  const name=({B:'Cuboid',S:'Cuboid',C:'Cube',Y:'Cylinder',K:'Cone',P:'Pyramid',R:'Sphere',H:'Hemisphere',J:'Cylinder with a hemisphere'})[kind];
  return {kind:'solid',name,dims,desc:name,square:kind==='S'||kind==='P'&&dims[0]===dims[1]};
 }
 const circleRow=round[id]?.[idx];
 if(circleRow)return circle(id,idx,circleRow);
 const areaRow=areas[id]?.[idx];
 if(areaRow)return area(id,areaRow);
}
