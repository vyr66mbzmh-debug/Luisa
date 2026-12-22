// Read directly from each printed diagram. Equal-side ticks are recorded as
// a single length. Surds are stored by their radicands (prefix √).
const triangles={
 '3.7.02':[
  ['SSS','cm',6,8,10],['SSS','cm',5,11,12],['SSS','m',8,15,17],
  ['SSS','cm',2.1,3.6,4.7],['SSS','mm',4.8,5.5,7.3],['SSS','cm',2,9.9,10.1],
  ['SSS','cm',3,1,'√10'],['SSS','cm',2,2,'√8'],['SSS','cm','√5',4,'√20'],['SSS','m',1,'√3',2]
 ],
 '3.7.03':[
  ['AO','cm',6,4],['AO','mm',45,24],['AO','cm',1.6],['AO','m',2.1,2],
  ['AO','cm',4,8],['AO','cm',7,5],['AO','cm','√10',3],['AO','cm','√2','√15']
 ],
 '3.7.04':[
  ['AO','cm',8,5],['AO','cm',12,5],['AO','mm',14,12],['AO','m',8,15],
  ['AO','cm',1.6,1.3],['AO','mm',35,22],['AO','cm',8.9,5.7],['AO','cm',2.4,.7],
  ['AO','mm',21],['AO','mm',3,2],['AO','m',5,2],['AO','cm',5]
 ],
 '3.7.05':[
  ['AH','cm',5,13],['AH','cm',6,9],['AH','mm',30,34],['AH','m',3.2,4.7],
  ['AH','cm',4,6],['AH','cm',9,10],['AH','cm',6,8],['H','cm',10]
 ],
 '3.7.06':[
  ['AH','cm',4,9],['AH','cm',16,20],['AH','m',4,7],['AH','cm',48,73],
  ['AH','mm',5.4,12.9],['AH','cm',11,14],['AH','cm',17.2,23.9],['AH','m',2,2.9],
  ['H','cm',12],['AH','cm',7,9],['AH','m',2,5],['AH','mm',13,20]
 ],
 '3.7.07':[
  ['AO','cm',11,6],['AO','mm',22,20],['AH','m',12,13],['AH','cm',7,13],
  ['AO','m',8],['AH','cm',4.1,8.5],['AO','m',2.8,1.2],['rectangle','mm',17,45]
 ],
 '3.8.04':[
  ['AO','cm',2,6],['AO','cm',4.6,5.9],['OH','m',8,10],['AH','cm',5,20],
  ['OH','mm',12,48],['AO','m',9,5],['OH','cm',5.8,12.3],['OH','m',.5,.7],
  ['AH','cm',9.4,12.5],['AH','m',15.1,16.5]
 ],
 '3.8.07':[
  ['HT','cm',9,40],['AT','m',6.3,54],['HT','cm',15,28],['HT','cm',16,35],
  ['OT','m',9,58],['OT','cm',7,65],['AT','mm',45,23],['OT','mm',38,25],
  ['HT','cm',14.5,61],['OT','m',8,40],['AT','m',12,70],['HT','mm',40,41]
 ],
 '3.8.12':[
  ['AO','cm',14,11],['HT','cm',20,35],['HT','cm',13,51],['OH','mm',19,24],
  ['OT','m',1.3,28],['AH','mm',49,76],['HT','cm',12,71],['AT','cm',3.8,48],
  ['AO','cm',55,37],['OT','m',.9,36],['HT','m',2.7,44],['AO','cm',13,20]
 ],
 // SAA and SSA start with the length opposite the supplied angle.
 '3.9.01':[
  ['SAA','cm',7.3,48,55],['SAA','cm',11,80,57],['SAA','cm',7.5,47,105],
  ['SAA','mm',10,65,55],['complement','cm',4.5,47,96],
  ['SSA','cm',4.8,43,6.2],['SSA','cm',8,61,5],['SSA','cm',9.1,67,7.9],
  ['SSA','mm',46,87,20],['SSA','cm',5.7,90,4.1]
 ],
 '3.9.06':[
  ['SAS','cm',8,6,88],['SAS','cm',15,11,32],['SAS','mm',65,85,67],
  ['SAS','cm',5.2,5.5,48],['SAS','cm',7,3,78],
  ['SSS','cm',7,6,8],['SSS','mm',16,12,7],['SSS','cm',2.4,5.8,6.2],
  ['SSS','cm',7,11,9],['SSS','cm',18,11,25]
 ],
 '3.9.11':[
  ['SAS','cm',9,12,33],['SAS','cm',2.5,1.3,98],['AO','m',5,3],
  ['check','cm',7.8,5.9,62,58],['checkBoth','mm',29,17,41,75],['SAA','cm',11,71,63],
  ['SAA','cm',8.7,88,25],['area','cm',7,71,32],['areaAngle','mm',20,35,300]
 ],
 '3.9.12':[
  ['isosceles','m',8,65],['SSA','cm',4,35,6],null,null,['SAA','cm',8.3,101,37],null,['clock','cm',8,10,5]
 ],
 '3.9.13':[
  ['SAS','cm',5,6,39],['SSA','cm',6.8,81,3.1],['SAS','m',1.3,1.4,61],['SAA','mm',23,32,79],
  ['SSS','cm',10,7,11],['SAA','cm',13.5,88,42],['parallelogram','cm',8.8,4.5,82],
  ['area','m',2.5,63,4.6],['SSA','mm',28,50,19],['SSA','cm',11,73,8]
 ]
};
const degrees=angle=>'('+angle+')*pi/180';
const controls={A:'Adjacent',O:'Opposite',H:'Hypotenuse',T:'Angle',S:'Side'};
function length(label,x,u){
 const step=x<1?.01:x<20?.1:1;
 return [label+' ('+u+')',x,Math.max(step,x-10*step),x+10*step,step];
}
function angle(label,x,hi=179){return [label+' (°)',x,1,hi,1]}

export function worksheetTriangle(id,idx,override){
 if(id==='3.9.12'&&idx===5)return quadrilateral();
 if(id==='3.9.13'&&idx===10)return sectorTriangle();
 if(id==='3.9.13'&&idx===11)return trialSide();
 if(id==="3.8.04"&&idx===3&&!override){
  const m=worksheetTriangle(id,idx,["AH","units",5,20]);
  m.note="The printed diagram mixes 5 m and 20 cm. These cannot be the leg and hypotenuse. This construction compares 5 and 20 in the same unit, as in the working.";
  return m;
 }
 const row=override||triangles[id]?.[idx];
 if(!row)return;
 const [mode,u,a,b,c]=row,params=[];
 function side(label,x){
  if(typeof x==='string'){
   const n=Number(x.slice(1));
   params.push(['√ radicand · '+label+' ('+u+'²)',n,1,n+12,1]);
   return 'sqrt(@'+(params.length-1)+')';
  }
  params.push(length(label,x,u));
  return '@'+(params.length-1);
 }
 let base,x,y,desc='Right-angled triangle',note='The reference angle is at the left end of the base. Compare the two legs with the hypotenuse.';
 const extra=[];
 if(['AO','AH','OH','AT','OT','HT','H','rectangle'].includes(mode)){
  const rect=mode==='rectangle',kind=rect?'AO':mode;
  const m=side(controls[kind[0]],a);
  const n=kind[1]==='T'?degrees('@1'):b?side(controls[kind[1]],b):m;
  if(kind[1]==='T')params.push(angle('Angle',b,89));
  if(kind[1]==='H'){
   // Keep the hypotenuse strictly longer than the other supplied side.
   params[0][3]=a;params[1][2]=b;
  }
  [base,y]=({
   AO:[m,n],AH:[m,'sqrt('+n+'^2-'+m+'^2)'],OH:['sqrt('+n+'^2-'+m+'^2)',m],
   AT:[m,m+'*tan('+n+')'],OT:[m+'/tan('+n+')',m],
   HT:[m+'*cos('+n+')',m+'*sin('+n+')'],H:[m+'/sqrt(2)',m+'/sqrt(2)']
  })[kind];
  x=base;
  if(rect)extra.push('D=(0,'+y+')','s=Segment(A,D)','t=Segment(D,C)');
 }else{
  desc='Triangle measurements';
  note='Compare the three lengths and the angles opposite them. Change a given value and check which other measures must change.';
  base=side('AB',a);
  let radius,theta;
  if(mode==='SAA'||mode==='SSA'||mode==='complement'){
   // AB faces C. The angle at A is supplied, or located from BC.
   params.push(angle(mode==='complement'?'Angle B':'Angle C',b));
   let alpha=degrees('@2');
   if(mode==='SAA'||mode==='complement'){
    const room=Math.floor((179-b-c)/2);
    params.push(angle('Angle A',c,c+room));params[1][3]=b+room;
   }else{
    const opposite=side('BC',c);
    alpha='asin('+opposite+'*sin('+degrees('@1')+')/'+base+')';
    params[0][2]=a;params[2][3]=c;
    if(c>a){
     params[1][3]=b;
     const delta=Math.floor((c-a)*4)/10;
     params[0][3]=a+delta;params[2][2]=c-delta;
     params.push(['Angle A · 0 acute, 1 obtuse',0,0,1,1]);
     alpha='('+alpha+'+@3*(pi-2*'+alpha+'))';
     note+=' Try both possible angles at A. Which one agrees with the sketch?';
    }else params[1][3]=Math.max(90,b);
   }
   theta=alpha;
   radius='('+base+'*sin('+degrees('@1')+'+'+alpha+')/sin('+degrees('@1')+'))';
  if(mode==='complement')radius='('+base+'*sin('+degrees('@1')+')/sin('+degrees('@1+@2')+'))';
  }else if(mode==='area'){
   params.push(angle('Angle A',b),length('Area',c,u+'²'));
   theta=degrees('@1'); radius='(2*@2/(@0*sin('+theta+')))';
  }else if(mode==='isosceles'){
   params.push(angle('Angle A',b));theta=degrees('@1');radius=base;
  }else{
   radius=side('AC',b);
   if(mode==='check'||mode==='checkBoth'){
    // 3.9.11 red (d) and (e) are overdetermined and inconsistent. Draw
    // the area model from the two lengths and check the extra angles
    // with independent rays rather than silently changing a printed value.
    const both=mode==='checkBoth',d=row[5];
    params.push(angle(both?'Printed angle B':'Angle A',c,c+10),angle(both?'Printed angle C':'Printed angle B',d,d+10));
    theta=both?degrees('180-@2-@3'):degrees('@2');
    extra.push('r=Ray(B,Rotate(A,-@'+(both?2:3)+'°,B))');
    if(both)extra.push('t=Ray(C,Rotate(A,@3°,C))');
    note='The printed measurements conflict. The triangle uses both lengths and '+(both?'the included angle from the angle sum. The rays check the two printed angles.':'the included angle. The ray checks the other printed angle.');
   }else if(mode==='SSS'){
    const other=side('BC',c);
    theta='acos(('+base+'^2+'+radius+'^2-'+other+'^2)/(2*'+base+'*'+radius+'))';
    // Enforce all three triangle inequalities throughout the slider ranges.
    const sizes=[a,b,c].map(n=>typeof n==='string'?Math.sqrt(Number(n.slice(1))):n);
    const margin=(sizes.reduce((x,y)=>x+y)-2*Math.max(...sizes))*.3;
    params.forEach((p,i)=>{
     const step=Math.min(.1,10**Math.floor(Math.log10(margin)));
     const bound=v=>p[0].startsWith('√')?v*v:v;
     p[2]=+(Math.ceil(bound(sizes[i]-margin)/step)*step).toFixed(6);
     p[3]=+(Math.floor(bound(sizes[i]+margin)/step)*step).toFixed(6);
     p[4]=step;
    });
   }else if(mode==='clock'){
    params.push(['Hour',c,1,11,1]);theta=degrees('30*@2');
   }else if(mode==='areaAngle'){
    params.push(length('Area',c,u+'²'));
    params[0][2]=a;params[1][2]=b;params[2][3]=a*b/2;
    theta='asin(2*@2/(@0*@1))';
    note+=' Use the acute angle shown.';
   }else{
    params.push(angle('Angle A',c));theta=degrees('@2');
   }
  }
  x=radius+'*cos('+theta+')';y=radius+'*sin('+theta+')';
  if(mode==='parallelogram'){
   desc='Parallelogram';
   note='The diagonal separates two congruent triangles. Change the included angle and compare the perpendicular heights.';
   extra.push('D=('+x+'+@0,'+y+')','s=Segment(B,D)','t=Segment(D,C)');
  }
 }
 const readouts=[['AB ('+u+')','Distance(A,B)'],['AC ('+u+')','Distance(A,C)'],['BC ('+u+')','Distance(B,C)'],
  ['Angle A (°)','Angle(B,A,C)*180/pi'],['Angle B (°)','Angle(C,B,A)*180/pi'],['Angle C (°)','Angle(A,C,B)*180/pi'],
  ['Area ('+u+'²)',(mode==='parallelogram'||mode==='rectangle'?'1':'0.5')+'*abs(x(B)*y(C))']];
 const zoom=Math.max(...params.map(([name,n])=>name.includes('°')||name.startsWith('Area')||name==='Hour'?0:name.startsWith('√')?Math.sqrt(n):n));
 if(id==='3.9.12'&&idx===4)readouts.push(['Perimeter (cm)','Distance(A,B)+Distance(B,C)+Distance(C,A)']);
 const rad=b*Math.PI/180;
 const factor=mode==='AT'?Math.tan(rad):mode==='OT'?1/Math.tan(rad):
  mode==='SAA'||mode==='SSA'?1/Math.sin(rad):mode==='area'?2*c/(a*a*Math.sin(rad)):1;
 const scale=zoom*Math.max(1.25,factor);
 const left=mode==='clock'?1.2:.7;
 return {kind:'construction',params,bounds:[-left*scale,1.4*scale,mode==='clock'?-scale:-.2*scale,1.2*scale],desc,note,readouts,
  commands:['A=(0,0)','B=('+base+',0)','C=('+x+','+y+')','p=Polygon(A,B,C)',...extra]};
}


function quadrilateral(){
 // Put the shared diagonal AC on the horizontal axis. The top triangle
 // fixes the diagonal by SAS and the lower one has two marked base angles.
 const diagonal='sqrt(@0^2+@1^2-2*@0*@1*cos(@2°))';
 const x='((@0^2+x(C)^2-@1^2)/(2*x(C)))';
 const ad='(x(C)*sin(@4°)/sin((@3+@4)°))';
 return {kind:'construction',desc:'Two triangles on one diagonal',bounds:[-3,13,-6,6],
  params:[length('AB',4,'m'),length('BC',6,'m'),angle('ABC',101),angle('CAD',81,90),angle('ACD',27,80)],
  commands:['A=(0,0)','C=('+diagonal+',0)','B=('+x+',sqrt(@0^2-'+x+'^2))','D=('+ad+'*cos(@3°),-'+ad+'*sin(@3°))','p=Polygon(A,B,C,D)','s=Segment(A,C)'],
  readouts:[['AC (m)','Distance(A,C)'],['AD (m)','Distance(A,D)'],['CD (m)','Distance(C,D)'],['Perimeter (m)','@0+@1+Distance(A,D)+Distance(C,D)']],
  note:'The top triangle fixes the diagonal. Which two further lengths are needed for the perimeter?'};
}

function sectorTriangle(){
 const base='(@0*sin((@1-@2)°)/sin(@2°))';
 return {kind:'construction',desc:'Sector and triangle',bounds:[-15,15,-3,15],
  params:[length('Radius',11,'cm'),['Sector angle (°)',109,90,140,1],['Angle B (°)',58,30,89,1]],
  commands:['O=(0,0)','A=(-@0,0)','C=(-@0*cos(@1°),@0*sin(@1°))','B=('+base+',0)','s=CircularSector(O,C,A)','p=Polygon(O,B,C)'],
  readouts:[['Sector (cm²)','pi*@0^2*@1/360'],['Triangle (cm²)','x(B)*y(C)/2'],['Total area (cm²)','pi*@0^2*@1/360+x(B)*y(C)/2']],
  note:'Which angle in the triangle is supplementary to the sector angle? Compare the two areas as the radius changes.'};
}

function trialSide(){
 return {kind:'construction',desc:'Cosine rule with an unknown side',bounds:[-3,11,-2,8],
  params:[['Trial x (cm)',2,.1,8,.1],['Added length (cm)',2,.1,4,.1],angle('Angle A',60,90),['Radicand',7,1,12,1]],
  commands:['A=(0,0)','B=(@0+@1,0)','C=(@0*cos(@2°),@0*sin(@2°))','p=Polygon(A,B,C)','s=Circle(C,2*sqrt(@3))'],
  readouts:[['BC² (cm²)','Distance(B,C)^2'],['Target (cm²)','4*@3']],
  note:'The circle has radius twice the square root of the radicand. Find a positive x that puts B on the circle.'};
}
