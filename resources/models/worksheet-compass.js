const triangleData={
 '3.12.03':[
  ['L',8,7,55],['ASA',7,76,58],['ASA',9,36,98],['SSS',6,9,10],['SSS',5,11,8],
  ['R',7,6,65],['SSS',6,10,8,'DEF'],['SSA',7,5,40,'KLM']
 ],
 '3.12.04':[['ASA',7,40,75],['ASA',4,35,120],['R',6,5,70],['R',6,4.5,111],['SSS',6,5,5],['SSS',7,5.5,4.5]]
};
function triangle([kind,a,b,c,[A,B,C]='ABC']){
 const len=(name,n)=>[name+' (cm)',n,n-.5,n+.5,.1],angle=(name,n)=>[name+' (°)',n,n-5,n+5,1];
 const params=[len(A+B,a)],commands=[A+'=(0,0)',B+'=(@0,0)','s=Segment('+A+','+B+')'],features=[],readouts=[];
 if(kind==='ASA'){
  params.push(angle(A,b),angle(B,c));
  commands.push('u=Ray('+A+',Rotate('+B+',@1°,'+A+'))','v=Ray('+B+',Rotate('+A+',-@2°,'+B+'))');
  features.push(C+'=Intersect(u,v)');
 }else if(kind==='SSS'){
  params.push(len(A+C,b),len(B+C,c));
  commands.push('u=Circle('+A+',@1)','v=Circle('+B+',@2)');
  const x='((@0^2+@1^2-@2^2)/(2*@0))';
  features.push(C+'=('+x+',sqrt(@1^2-'+x+'^2))');
 }else if(kind==='SSA'){
  params.push(len(B+C,b),angle(A,c));
  // Keep both intersections on the ray.
  params[0][3]=a;params[1][2]=b;params[2][3]=c;
  commands.push('u=Circle(L,@1)','v=Ray(K,Rotate(L,@2°,K))');
  const root='sqrt(@1^2-(@0*sin(@2°))^2)';
  ['+','-'].forEach((sign,i)=>{
   const p='(@0*cos(@2°)'+sign+root+')';
   features.push('M_'+i+'=('+p+'*cos(@2°),'+p+'*sin(@2°))','t_'+i+'=Segment(L,M_'+i+')');
   readouts.push(['Angle at L '+(i+1)+' (°)','Angle(M_'+i+',L,K)*180/pi']);
  });
 }else{
  const right=kind==='R',o=right?B:A,t=right?'(180-@2)°':'@2°';
  params.push(len(o+C,b),angle(o,c));
  commands.push('u=Circle('+o+',@1)','v=Ray('+o+',Rotate('+(right?A:B)+','+(right?'-':'')+'@2°,'+o+'))');
  features.push(C+'=(x('+o+')+@1*cos('+t+'),@1*sin('+t+'))');
 }
 if(kind!=='SSA'){
  features.push('p=Polygon('+[A,B,C].join(',')+')');
  readouts.push(['Angle at '+B+' (°)','Angle('+C+','+B+','+A+')*180/pi']);
 }
 return {kind:'construction',desc:'Construct a triangle',bounds:[-8,17,-6,14],commands,features,params,readouts,
  note:'Use the base and the printed lengths or angles to locate the remaining vertex. Check all possible intersections.'};
}

const symbols={
 '3.12.01':['AB','CD','EF','ABC','DEF','GHJ'],
 '3.12.02':['BAC','XY','AB','CD'],
 '3.12.14':['AB','CD','EF','ABC','DEF','GHJ']
};
function bisect(id,idx,symbol){
 const commands=[],features=[],readouts=[],params=[];
 const through=id==='3.12.02'&&idx>=2,locus=id==='3.12.14';
 const [A,B,C]=symbol;
 let desc;
 if(C){
  desc='Bisect the angle';
  const [l,r]=id==='3.12.02'?[27,-36]:idx===3?[35,-10]:idx===4?[118,185]:locus?[180,90]:[166,49];
  params.push(['Compass opening',2,1,3,.1]);
  commands.push(B+'=(0,0)',A+'=(5*cos('+l+'°),5*sin('+l+'°))',C+'=(5*cos('+r+'°),5*sin('+r+'°))',
   's=Segment('+B+','+A+')','t=Segment('+B+','+C+')','c=Circle('+B+',@0)');
  const t=(l+r)/2;
  features.push('u=Ray('+B+',(cos('+t+'°),sin('+t+'°)))');
  if(locus)readouts.push([A+B,'Distance(P,Line('+A+','+B+'))'],[B+C,'Distance(P,Line('+B+','+C+'))']);
 }else{
  desc=through?'Construct a perpendicular':'Perpendicular bisector';
  const t=id==='3.12.02'?[0,-20,-14,20][idx]:[16,-44,-10][idx];
  params.push(['Compass opening',4,3.1,5,.1]);
  commands.push(A+'=(-3*cos('+t+'°),-3*sin('+t+'°))',B+'=(3*cos('+t+'°),3*sin('+t+'°))','s=Segment('+A+','+B+')');
  if(through){
   commands.push(idx===2?'P=(-1,-2)':'P=(-cos(20°),-sin(20°))','c=Circle(P,@0)');
   features.push('u=PerpendicularLine(P,Line('+A+','+B+'))');
  }else{
   commands.push('c=Circle('+A+',@0)','d=Circle('+B+',@0)');
   features.push('u=PerpendicularBisector('+A+','+B+')');
   if(locus)readouts.push([A,'Distance(P,'+A+')'],[B,'Distance(P,'+B+')']);
  }
 }
 if(locus){
  params.push(['Trial x',1,-6,6,.1],['Trial y',1,-6,6,.1]);commands.push('P=(@1,@2)');
 }
 return {kind:'construction',desc,params,commands,features,readouts,bounds:[-8,8,-6,6],
  note:locus?'Move P and compare its two distances. On which side of the bisector is the required distance shorter?':
   'Use the compass opening to locate the construction marks. Check the completed line against the printed diagram.'};
}

function regions(id,idx){
 // The common rectangle has the 6:4 dimensions of the measured worksheet.
 const easy=['x^2+(4-y)^2<9','x^2+y^2>9','4-y>2','6-x<3','4-y<x','x<3'];
 const hard=['x^2+(4-y)^2<9 && 4-y>2','(6-x)^2+(4-y)^2>9 && 4-y<6-x','x<4-y && 4-y<2','6-x<3 && y<2',
  'x<3 && x^2+(4-y)^2>16','x^2+y^2>9 && (6-x)^2+(4-y)^2>16'];
 const expr=(id==='3.12.15'?easy:hard)[idx];
 return {kind:'construction',desc:'Locus inside a rectangle',params:[['Trial x (cm)',2,0,6,.1],['Trial y (cm)',2,0,4,.1]],
  commands:['A=(0,4)','B=(6,4)','C=(6,0)','D=(0,0)','s=Polygon(A,B,C,D)','P=(@0,@1)'],
  features:['r: (x>=0 && x<=6 && y>=0 && y<=4) && ('+expr+')'],
  readouts:[['PA','Distance(P,A)'],['PB','Distance(P,B)'],['PD','Distance(P,D)'],['From AB','4-@1'],['From BC','6-@0'],['From AD','@0'],['From CD','@1']],
  bounds:[-1,7,-1,5],note:'The rectangle is modelled at about 6 cm by 4 cm. Move P and check each distance condition separately, then compare their overlap.'};
}

function locus(idx){
 const r=[2,2,2.5,1.5,2,1.5][idx],params=[['Distance (cm)',r,.5,4,.1],['Trial x',1,-5,5,.1],['Trial y',1,-5,5,.1]];
 const commands=['P=(@1,@2)'],features=[],readouts=[];
 if(idx<3){
  const A='ABC'[idx];
  commands.push(A+'=(0,0)','s=Circle('+A+',@0)');
  features.push('r: x^2+y^2'+(idx===1?'>':'<')+'@0^2');
  readouts.push(['Distance (cm)','Distance(P,'+A+')']);
 }else{
  const [A,B]=['AB','CD','EF'][idx-3];
  const [x,y]=[[1.55,-.35],[1.6,0],[-.16,-1.3]][idx-3];
  commands.push(A+'=('+(-x)+','+(-y)+')',B+'=('+x+','+y+')','s=Segment('+A+','+B+')','c=Circle('+A+',@0)','d=Circle('+B+',@0)');
  const normal=['(-1)*('+y+')','('+x+')'],length=Math.hypot(x,y);
  for(const sign of [1,-1]){
   const vector='('+normal.map(z=>'('+sign+')*@0*'+z+'/'+length).join(',')+')';
   features.push((sign===1?'u':'v')+'=Segment('+A+'+'+vector+','+B+'+'+vector+')');
  }
  readouts.push(['Distance (cm)','Distance(P,s)']);
 }
 return {kind:'construction',desc:'Distance locus',params,commands,features,readouts,bounds:[-6,6,-5,5],
  note:'Move P around the boundary. Check whether its distance from the given point or segment is below or above the printed limit.'};
}

export function worksheetCompass(id,idx){
 const tri=triangleData[id]?.[idx];if(tri)return triangle(tri);
 const label=symbols[id]?.[idx];if(label)return bisect(id,idx,label);
 if(id==='3.12.13')return locus(idx);
 if(id==='3.12.15'||id==='3.12.16')return regions(id,idx);
}
