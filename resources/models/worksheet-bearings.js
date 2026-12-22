// Displacements measured from the two dot centres (or segment ends) on the
// printed diagrams. The north arrow gives the vertical direction.
const readings={
 '3.12.05':[[111,87],[59,107],[113,-42],[50,-96],[-100,-73],[-104,86],[-121,19],[-108,-76],[-51,100]],
 '3.12.07':[[94,79],[107,-37],[-99,28],[-104,-50],[54,-89],[-106,73]]
};
const ray=(name,bearing,len,origin)=>name+'='+origin+'+('+len+'*sin(('+bearing+')°),'+len+'*cos(('+bearing+')°))';
function compass(commands,params,readouts,bounds,features=[]){
 return {kind:'construction',desc:'Bearings',commands,features,params,readouts,bounds,
  note:'Face north at the starting point. Turn clockwise until the trial ray reaches the destination. Diagram measurements are estimates.'};
}
function reading([x,y]){
 const params=[['Trial bearing (°)',0,0,359,1]];
 return compass(['A=(0,0)','B=('+x/25+','+y/25+')','N=(0,4)','u=Vector(A,N)','s=Segment(A,B)',ray('P','@0',5,'A'),'v=Ray(A,P)'],
  params,[['Bearing (°)','Angle(B,A,N)*180/pi']],[-6,6,-6,6]);
}
function map(idx){
 const coords=[[83,78],[31,-65],[-80,126],[-152,-32],[0,0]];
 const names='RPELB';
 const [from,to]=idx<4?['B',names[idx]]:idx===4?['E','B']:['R','B'];
 const commands=coords.map(([x,y],i)=>names[i]+'=('+(x/17)+','+(y/17)+')');
 commands.push('N='+from+'+(0,3)','u=Vector('+from+',N)',ray('T','@0',5,from),'v=Ray('+from+',T)');
 const features=['s=Segment('+from+','+to+')'];
 const m=compass(commands,[['Trial bearing (°)',0,0,359,1],['km per cm',2,.5,5,.5]],
  [['Bearing (°)','Angle('+to+','+from+',N)*180/pi'],['Map (cm)','Distance('+from+','+to+')/2'],['Distance (km)','@1*Distance('+from+','+to+')/2']],
  [-11,11,-6,12],features);
 m.note='B is Bury, R Rochdale, E Edenfield, L Bolton and P Prestwich. Compare the ray from '+from+' with '+to+'. The dot positions are measured from the printed map.';
 return m;
}
function scale(idx){
 if(idx<6)return map(idx);
 if(idx===6){
  const commands=['O=(0,0)',ray('A','@0','(@1/@4)','O'),ray('B','@2','(@3/@4)','A'),
   'u=Vector(O,A)','v=Vector(A,B)','N=B+(0,3)','w=Vector(B,N)'];
  const params=[['First bearing (°)',100,0,359,1],['First distance (km)',50,10,100,1],['Second bearing (°)',240,0,359,1],
   ['Second distance (km)',80,10,120,1],['km per cm',10,5,20,1]];
  const m=compass(commands,params,[['Return distance (km)','Distance(O,B)*@4'],['Return bearing (°)','Angle(O,B,N)*180/pi']],[-10,10,-10,6],['t=Vector(B,O)']);
  m.note='Use the given scale for both legs. At the final position measure the clockwise angle from north back to port.';return m;
 }
 const m=compass(['A=(0,0)',ray('B','@0',4,'A'),'s=Segment(A,B)','N=B+(0,3)','u=Vector(B,N)'],
  [[idx===7?'Bearing (°)':'Trial x (°)',idx===7?110:60,0,359,1]],
  [['Return bearing (°)','Angle(A,B,N)*180/pi']],[-6,6,-5,8],['t=Vector(B,A)']);
 m.note='Read the return bearing clockwise from north at B. What happens at 180°?';return m;
}

function bearings(idx){
 const first=idx<6,params=first?[['North to AC (°)',70,50,85,1],['BAC (°)',50,35,65,1],['ACB (°)',35,25,45,1]]:
  [['North to FD (°)',72,55,85,1],['FDE (°)',34,20,45,1]];
 const commands=first?['A=(0,0)',ray('C','@0',7,'A'),ray('B','@0+@1','(7*sin(@2°)/sin((@1+@2)°))','A'),'p=Polygon(A,B,C)']:
  ['D=(0,0)',ray('F','180-@0',7,'D'),ray('E','180-@0+@1',7,'D'),'p=Polygon(D,E,F)'];
 const [a,b]=['AC','AB','CA','BC','BA','CB','FD','DF','DE','FE','ED','EF'][idx];
 for(const k of first?'ABC':'DEF')commands.push('n_'+k+'=Vector('+k+','+k+'+(0,2.5))');
 commands.push('N='+a+'+(0,2.5)');
 const m=compass(commands,params,[['Bearing (°)','Angle('+b+','+a+',N)*180/pi']],[-2,10,-8,6],['v=Vector('+a+','+b+')']);
 m.note='Use north at '+a+' and turn clockwise towards '+b+'. '+(first?'Check how the angles at A and C fix the triangle.':'Keep DE and DF equal as the marked angles change.');
 return m;
}

function drawing(idx){
 const park=idx===1;
 const items=park?[['Pitch',100,80],['Court',80,40],['Picnic area',30,20],['Play area',60,45],['Vegetables',20,20],
  ['Flowerbed 1',50,10],['Flowerbed 2',50,10],['Pond',50,50]]:
  [['Bed',150,200],['Wardrobe',175,75],['Drawers',100,50],['Desk',100,50],['Chair',75,75],['Rug',100,175],['Bedside table',50,50]];
 const factor=park?10:25;
 const commands=park?['p=Polygon((0,5),(0,25),(10,25),(10,21),(18,21),(18,0),(10,0),(10,5))']:
  ['p=Polygon((0,0),(19,0),(19,16),(0,16))','s=Segment((19,4),(19,12))','t=CircularSector((1,0),(4,0),(1,3))'];
 const staging=park?[[20,0],[31,0],[31,5],[31,8],[31,14],[20,10],[20,12],[20,16]]:
  [[20,0],[28,0],[28,4],[28,7],[28,10],[20,10],[28,14]];
 const params=[];
 items.forEach(([item,w,h],i)=>{
  const x=2*i,y=2*i+1;
  params.push([item+' x (cm)',staging[i][0],0,31,.25],[item+' y (cm)',staging[i][1],0,25,.25]);
  const pos=(a,b)=>'(@'+x+'+'+a/factor+',@'+y+'+'+b/factor+')';
  commands.push('p_'+i+'='+(item==='Pond'?'Circle('+pos(25,25)+',2.5)':'Polygon('+[pos(0,0),pos(w,0),pos(w,h),pos(0,h)].join(',')+')'));
 });
 return {kind:'construction',desc:park?'Design the park':'Design the bedroom',params,commands,bounds:[-1,41,-1,28],axes:true,
  note:'Each grid unit represents 1 cm on the scale drawing. Move the pieces from the right into the plan. Check the boundary and avoid overlaps.'};
}

export function worksheetBearings(id,idx){
 const row=readings[id]?.[idx];if(row)return reading(row);
 if(id==='3.12.10')return scale(idx);
 if(id==='3.12.11')return drawing(idx);
 if(id==='3.12.12')return bearings(idx);
}
