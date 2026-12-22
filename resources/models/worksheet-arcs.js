const box='p=Polygon((0,0),(@0,0),(@0,@1),(0,@1))';
const square='p=Polygon((0,0),(@0,0),(@0,@0),(0,@0))';
const cap=[box,'s=Semicircle((0,@1),(@0,@1))'];
const semi=['A=(@0/2,0)','B=(x(A)+@1,0)','s=Semicircle((-x(A),0),A)','t=Semicircle((-x(B),0),B)','u=Segment(A,B)','v=Segment((-x(A),0),(-x(B),0))'];
const bridge=['pi*(x(B)^2-x(A)^2)/2','pi*(x(B)+x(A))+2*@1'];
const disc=['@0*@1+pi*@0^2/8','@0+2*@1+pi*@0/2'];
const doubleSector=['A=(0,0)','B=(@0,0)','C=Rotate(B,@1°,A)','D=Rotate(A,@2°,B)','p=CircularSector(A,B,C)','q=CircularSector(B,A,D)'];
const joint=['pi*@0^2*(@1+@2)/360','2*@0+pi*@0*(@1+@2)/180'];
const sectorBox=[box,'s=CircularSector((0,@1),(@0,@1),(@0*cos(@2°),@1+@0*sin(@2°)))'];
const withBox=['@0*@1+pi*@0^2*@2/360','2*@0+2*@1+pi*@0*@2/180'];
const rows={
 '3.1.11/0':[['Width',5,'Diameter',8],[-6,8,-2,10],[box,'s=Semicircle((0,@1),(0,0))'],'@0*@1+pi*@1^2/8','2*@0+@1+pi*@1/2'],
 '3.1.11/1':[['Diameter',12,'Height',8,'Equal sides',10],[-3,15,-8,10],
  ['p=Polygon((0,0),(@0,0),(@0/2,@1))','s=Semicircle((@0,0),(0,0))'],'@0*@1/2+pi*@0^2/8','2*@2+pi*@0/2'],
 '3.1.11/2':[['Top',8,'Height',4,'Base',12,'Sides',5],[-4,12,-6,6],
  ['p=Polygon((0,0),(@0,0),((@0+@2)/2,-@1),((@0-@2)/2,-@1))','s=Semicircle((0,0),(@0,0))'],
  '(@0+@2)*@1/2+pi*@0^2/8','@2+2*@3+pi*@0/2','m'],
 '3.1.11/3':[['Radius',5,'Vertical',12,'Slope',13],[-3,10,-14,8],
  ['p=Polygon((0,0),(@0,0),(0,-@1))','s=CircularSector((0,0),(@0,0),(0,@0))'],'@0*@1/2+pi*@0^2/4','@0+@1+@2+pi*@0/2'],
 '3.1.11/4':[['Radius',4],[-4,8,-6,10],
  [square,'s=CircularSector((0,@0),(@0,@0),(0,2*@0))','t=CircularSector((@0,0),(0,0),(@0,-@0))'],'@0^2*(1+pi/2)','@0*(4+pi)'],
 '3.1.11/5':[['Width',3,'Diameter',4.5,'Turf (£/m²)',4.75,'Fence (£/m)',9],[-4,7,-1,6],
  [box,'s=Semicircle((0,@1),(0,0))','t=Semicircle((@0,0),(@0,@1))'],'@0*@1+pi*@1^2/4','2*@0+pi*@1','m'],
 '3.1.15/11':[['Inner diameter',30,'Thickness',8],[-26,26,-3,27],semi,...bridge],
 '3.1.15/12':[['Diameter',20,'Height',6],[-3,23,-3,19],cap,...disc],
 '3.1.20/13':[['Diameter',12,'Height',5],[-2,14,-2,14],cap,...disc],
 '3.1.20/14':[['Width',16,'Height',10],[-3,30,-3,13],[box,'s=CircularSector((@0,0),(@0+@1,0),(@0,@1))'],'@0*@1+pi*@1^2/4',null,'mm'],
 '3.1.21/9':[['Total area',100,'Rectangle area',66],[-2,12,-2,14],
  ['A=(2*sqrt(2*(@0-@1)/pi),0)','B=(x(A),@1/x(A))','p=Polygon((0,0),A,B,(0,y(B)))','s=Semicircle((0,y(B)),B)']],
 '3.1.26/0':[['Side',8],[-2,10,-2,10],[square,'s=Circle((@0/2,@0/2),@0/2)'],'@0^2-pi*(@0/2)^2'],
 '3.1.26/1':[['Side',5],[-1,6,-1,6],[square,'s=CircularArc((@0,0),(@0,@0),(0,0))'],null,'2*@0+pi*@0/2'],
 '3.1.26/2':[['Inner diameter',4,'Thickness',2],[-6,6,-6,6],['s=Circle((0,0),@0/2)','t=Circle((0,0),@0/2+@1)'],'pi*((@0/2+@1)^2-(@0/2)^2)'],
 '3.1.26/3':[['Inner diameter',5,'Thickness',3],[-7,7,-2,7],semi,...bridge],
 '3.1.26/4':[['Gap',4],[-8,8,-2,8],
  ['A=(3*@0/2,0)','p=Polygon((-x(A),0),A,(x(A),x(A)),(-x(A),x(A)))','s=Semicircle((-x(A),0),A)','t=Semicircle((-@0/2,0),(@0/2,0))'],
  '2*x(A)^2-pi*(x(A)^2-(@0/2)^2)/2'],
 '3.1.26/5':[['Side',12],[-2,14,-2,14],
  [square,'s=CircularArc((0,@0),(0,@0/2),(@0/2,@0))','t=CircularArc((@0,0),(@0,@0/2),(@0/2,0))'],
  '@0^2-pi*@0^2/8','2*@0+pi*@0/2'],
 '3.1.26/6':[['Side',8],[-2,10,-2,10],
  [square,'s=CircularArc((@0,0),(@0,@0),(0,0))','t=CircularArc((@0,0),(@0,@0/2),(@0/2,0))'],'@0^2-3*pi*@0^2/16'],
 '3.1.26/7':[['Half side',6],[-2,14,-2,14],
  ['p=Polygon((0,0),(2*@0,0),(2*@0,2*@0),(0,2*@0))','s=CircularArc((0,0),(@0,0),(0,@0))','t=CircularArc((0,2*@0),(0,@0),(@0,2*@0))','u=CircularArc((2*@0,2*@0),(@0,2*@0),(2*@0,@0))'],
  '4*@0^2-3*pi*@0^2/4','2*@0+3*pi*@0/2'],
 '3.1.26/8':[['Middle diameter',6,'Corner radius',4],[-2,16,-2,10],
  ['A=(0,@1)','B=(@1,0)','C=(@1+@0,0)','D=(2*@1+@0,@1)','E=(x(C),2*@1)','F=(@1,2*@1)',
   's=CircularArc((0,0),B,A)','u=Semicircle(B,C)','v=CircularArc((x(D),0),D,C)','w=CircularArc((x(D),2*@1),E,D)','z=Semicircle(E,F)','t=CircularArc((0,2*@1),A,F)'],
  '2*@1*(2*@1+@0)-pi*(@1^2+(@0/2)^2)','2*pi*(@1+@0/2)'],
 '3.1.27/10':[['Radius',7,'Upper angle',60,'Lower angle',65],[-2,10,-9,9],doubleSector,...joint],
 '3.1.27/11':[['Width',20,'Height',24,'Angle',52],[-4,44,-4,28],
  [box,'s=CircularSector((@0,@1),(@0,0),(@0+@1*sin(@2°),@1-@1*cos(@2°)))'],'@0*@1+pi*@1^2*@2/360'],
 '3.1.30/10':[['Radius',12,'Height',11,'Angle',76],[-3,16,-3,26],sectorBox,...withBox],
 '3.1.30/11':[['Radius',14,'Upper angle',70,'Lower angle',75],[-3,18,-17,17],doubleSector,...joint],
 '3.1.33/8':[['Outer radius',6,'Thickness',2,'Angle',82],[-1,8,-1,8],
  ['O=(0,0)','A=(@0,0)','B=(@0-@1,0)','C=Rotate(A,@2°,O)','D=Rotate(B,@2°,O)','s=CircularArc(O,A,C)','t=CircularArc(O,B,D)','u=Segment(A,B)','v=Segment(C,D)'],
  'pi*(@0^2-(@0-@1)^2)*@2/360','2*@1+pi*(2*@0-@1)*@2/180'],
 '3.1.33/9':[['Radius',9,'Height',4,'Angle',58],[-2,12,-2,15],sectorBox,...withBox],
 '3.1.35/8':[['First radius',11,'First angle',40,'Second angle',65,'Area multiple',2],[-2,15,-9,10],
  ['O=(0,0)','A=(@0,0)','B=Rotate(A,@1°,O)','C=(@0*sqrt(@1/(@2*@3)),0)','D=Rotate(C,-@2°,O)','p=CircularSector(O,A,B)','q=CircularSector(O,D,C)']]
};
export function worksheetArcs(id,idx){
 const key=id+'/'+idx;
 const row=rows[key];if(!row)return;
 const [given,bounds,commands,area,perimeter,u='cm']=row;
 const params=[],readouts=[];
 for(let i=0;i<given.length;i+=2){
  const name=given[i],x=given[i+1];
  if(/angle/i.test(name))params.push([name+' (°)',x,15,89,1]);
  else params.push([name+(/£|multiple/.test(name)?'':' ('+u+(name.endsWith('area')?'²':'')+')'),x,x*.6,x*1.4,.01]);
 }
 if(area)readouts.push(['Area ('+u+'²)',area]);
 if(perimeter)readouts.push(['Perimeter ('+u+')',perimeter]);
 if(key==='3.1.11/5')readouts.push(['Total (£)','@2*('+area+')+@3*('+perimeter+')']);
 if(key==='3.1.21/9'){params[0][2]=90;params[1][3]=80;readouts.push(['Length (cm)','x(A)'],['Width (cm)','y(B)']);}
 if(key==='3.1.35/8')readouts.push(['Second radius (cm)','x(C)']);
 if(key==='3.1.26/8'){params[0][3]=7;params[1][2]=3.6;}
 let note='Trace the outside edges in the printed shape. Use the curved boundaries here to decide which regions to add or subtract.';
 if(id==='3.1.11'&&idx>=1&&idx<=3){
  note='The perpendicular height fixes the area. Use the labelled sloping length independently for the perimeter.';
  if(idx===2)note+=' The printed side does not agree with a symmetric trapezium of this height.';
 }
 return {kind:'construction',desc:'Arcs and straight edges',params,commands,bounds,readouts,note};
}
