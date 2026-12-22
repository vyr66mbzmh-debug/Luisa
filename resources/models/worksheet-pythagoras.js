import {worksheetTriangle} from './worksheet-triangles.js';
const pairs={
 '3.7.09':[['rectangle','m',2,.5],['AH','m',2.5,12],['SSS','cm',7,24,26],null,null,['OH','m',12,15],null,['OH','m',10,11]],
 '3.7.11':[['AH','m',1.8,7.5],null,['rectangle','m',90,50],null,['AO','m',2.3,9],null,['rectangle','m',30,15],null,['OH','m',6.9,8.2]],
 '3.7.14':[['AO','cm',12,5],['AH','cm',8,17],['AH','m',2.1,2.9],['AH','mm',21,54],['AO','cm',6]],
 '3.7.16':[['AO','cm',5.5,4],['AH','mm',24,37],['SSS','cm',10.5,12,16.5],['AO','cm',6,5]],
 '3.8.03':[['OH','cm',8,10],['AO','cm',2,6],['AH','m',5,20],['AO','cm',4.6,5.9],
  ['OH','mm',12,48],['OH','m',.5,.7],['OH','cm',5.8,12.4],['AO','mm',10,10],
  ['OH','cm',25,35],['OH','mm',44,51],['AO','m',5,6],['AH','m',1.9,2.5]],
 '3.8.10':[['AO','cm',8,6],['OH','cm',5,13],['OH','mm',24,25],['HT','cm',11,32],['OT','mm',18,51],['OT','m',2.2,43]],
 '3.8.16':[['AT','m',50,41],['AO','m',450,110],['OT','km',5,36],['HT','m',15.8,28],['AO','m',46,123],['OT','m',8000,71]]
};
function right(id,idx,row){
 const m=worksheetTriangle(id,idx,row);
 const [mode,u]=row;
 if(mode==='SSS')m.readouts.push(['AB² + AC²','@0^2+@1^2'],['BC²','@2^2']);
 if(mode!=='rectangle')m.readouts.push(['Perimeter ('+u+')','Distance(A,B)+Distance(B,C)+Distance(A,C)']);
 if(id==='3.8.03'){
  const segment={A:'AB',O:'BC',H:'AC'};
  m.params.forEach((p,i)=>p[0]=segment[mode[i]]+' ('+u+')');
  m.note='The marked angle is at A. Identify the side opposite the right angle and decide which pair of sides is given.';
  m.readouts.push(['sin A','Distance(B,C)/Distance(A,C)'],['cos A','Distance(A,B)/Distance(A,C)'],['tan A','Distance(B,C)/Distance(A,B)']);
 }
 if(id==='3.8.16'){
  m.note='The horizontal displacement is AB and the change in height is BC. Compare the sightline AC with each horizontal.';
  m.commands.push('D=(0,y(C))','s=Segment(C,D)');
 }
 return m;
}
const routes={
 '3.7.09/4':['km',40,-50],'3.7.11/1':['km',-150,-130],'3.7.11/3':['cm',75,60],
 '3.7.11/7':['km',3.5,2,true],'3.7.16/7':['km',80,-110]
};
function route([u,x,y,north]){
 const d=(v,k)=>[k+' ('+u+')',Math.abs(v),.1,2*Math.abs(v),.1];
 const a=(x<0?'-':'')+'@0',b=(y<0?'-':'')+'@1';
 return {kind:'construction',desc:'Direct distance',params:[d(x,x<0?'West':'East'),d(y,y<0?'South':'North')],
  commands:['A=(0,0)','C=('+(north?'0,'+b:a+',0')+')','B=('+a+','+b+')','u=Vector(A,C)','v=Vector(C,B)'],
  features:['s=Segment(A,B)'],readouts:[['AB ('+u+')','Distance(A,B)']],
  bounds:[Math.min(x,0)-.2*Math.abs(x),Math.max(x,0)+.2*Math.abs(x),Math.min(y,0)-.2*Math.abs(y),Math.max(y,0)+.2*Math.abs(y)],
  note:'North is up. The route turns through a right angle. Compare the total journey with the direct distance AB.'};
}
function coordinates(a,b,c,d){
 return {kind:'construction',desc:'Line segment',params:[a,b,c,d].map((x,i)=>[['A x','A y','B x','B y'][i],x,-5,16,1]),
  commands:['A=(@0,@1)','B=(@2,@3)','s=Segment(A,B)'],features:['C=(@2,@1)','u=Segment(A,C)','v=Segment(B,C)'],
  axes:true,bounds:[-2,16,-2,10],readouts:[['Horizontal','abs(@2-@0)'],['Vertical','abs(@3-@1)'],['AB','Distance(A,B)']],
  note:'Look for a right triangle with AB as its hypotenuse.'};
}
// Chain the perpendicular legs, using the previous triangle as part
// of the next one. Keep radical constraints valid over each slider range.
const rows={
 '3.7.03/8':['cm',[['Base',4],['Height',3],['Final leg',3]],7,
  ['A=(0,0)','B=(@0,0)','C=(@0,@1)','D=C+@2*(-@1,@0)/Distance(A,C)','p=Polygon(A,B,C,D)','s=Segment(A,C)'],['AC','AD']],
 '3.7.03/9':['cm',[['Equal legs',4],['Next leg',3],['Final leg',5]],10,
  ['A=(0,0)','B=(0,@1)','C=(@0*sqrt(2),@1)','D=(@0/sqrt(2),@1+@0/sqrt(2))','E=C+@2*(@1,-x(C))/Distance(A,C)','p=Polygon(A,B,D,C,E)','s=Segment(B,C)','t=Segment(A,C)'],['BC','AC','AE']],
 '3.7.05/9':['cm',[['First hypotenuse',9,8,10],['First leg',6,5,7],['Second hypotenuse',13,12,14],['Third hypotenuse',15,14,16]],16,
  ['A=(-@1,0)','B=(0,0)','C=(0,sqrt(@0^2-@1^2))','D=(sqrt(@2^2-y(C)^2),0)','E=(x(D),-sqrt(@3^2-x(D)^2))','p=Polygon(A,C,D,E,B)','s=Segment(B,C)','t=Segment(B,D)'],['BC','BD','DE']],
 '3.7.07/9':['cm',[['Sloping side',10,8,13],['Base',2.1,1,5]],13,
  ['A=(-@1,0)','B=(0,0)','C=(0,sqrt(@0^2-@1^2))','D=(y(C),y(C))','p=Polygon(A,B,D,C)','s=Segment(B,C)'],['BC','BD']],
 '3.7.09/8':['cm',[['Side',4,2,4],['Diagonal',5,5,8]],6,
  ['A=(0,0)','B=(@0,0)','C=(@0,sqrt(@1^2-@0^2))','D=(0,y(C))','p=Polygon(A,B,C,D)','s=Segment(A,C)'],['BC'],[['Area (cm²)','@0*y(C)']]],
 '3.7.09/9':['mm',[['Side',10]],12,
  ['A=(0,0)','B=(@0,0)','C=(@0/2,sqrt(3)*@0/2)','D=(@0/2,0)','p=Polygon(A,B,C)','s=Segment(C,D)'],['CD'],[['Area (mm²)','@0*y(C)/2']]],
 '3.7.09/10':['cm',[['Side',8]],11,
  ['O=(0,0)','A=(@0,0)','B=Rotate(A,60°,O)','C=Rotate(B,60°,O)','D=Rotate(C,60°,O)','E=Rotate(D,60°,O)','F=Rotate(E,60°,O)','p=Polygon(A,B,C,D,E,F)','s=Segment(O,A)','t=Segment(O,B)','M=Midpoint(A,B)','r=Segment(O,M)'],['OM'],[['Area (cm²)','3*@0*Distance(O,M)']]],
 '3.7.14/5':['mm',[['Area',600],['Base',30]],45,['A=(0,0)','B=(@1,0)','C=(@1,2*@0/@1)','p=Polygon(A,B,C)'],['BC','AC'],[['Perimeter (mm)','@1+y(C)+Distance(A,C)']]],
 '3.7.14/6':['cm',[['Area',24.5]],8,['A=(0,0)','B=(sqrt(2*@0),0)','C=(0,x(B))','p=Polygon(A,B,C)'],['AB','BC'],[['Perimeter (cm)','2*x(B)+Distance(B,C)']]],
 '3.7.14/7':['cm',[['Area',120,115,130],['Height',12,11,13],['Base',15,13,16]],17,
  ['A=(0,0)','B=(@2,0)','C=(2*@0/@1-@2,@1)','D=(0,@1)','p=Polygon(A,B,C,D)','s=Segment(C,(x(C),0))'],['CD','BC'],[['Perimeter (cm)','@1+@2+x(C)+Distance(B,C)']]],
 '3.7.16/8':['cm',[['Left sloping side',9,9,13],['Left base',7,3,8],['Right base',10]],13,
  ['A=(-@1,0)','B=(0,0)','C=(0,sqrt(@0^2-@1^2))','D=(@2,0)','p=Polygon(A,C,D)','s=Segment(B,C)'],['BC','CD']],
 '3.7.16/9':['cm',[['Area',40],['Base',16]],17,
  ['A=(0,0)','B=(@1,0)','C=(@1/2,2*@0/@1)','p=Polygon(A,B,C)','s=Segment(C,Midpoint(A,B))'],['AC'],[['Perimeter (cm)','@1+2*Distance(A,C)']]]
};
function shape([unit,values,size,commands,sides,other=[]]){
 const params=values.map(([name,n,l,r])=>[name+' ('+unit+(name==='Area'?'²':'')+')',n,l??n*.5,r??n*1.5,n>100?1:.01]);
 const readouts=sides.map(s=>[s+' ('+unit+')','Distance('+s[0]+','+s[1]+')']);
 return {kind:'construction',desc:'Right triangles',bounds:[-.85*size,1.35*size,-.85*size,1.35*size],params,
  commands,readouts:readouts.concat(other),note:'Identify each right angle. Look for a length you can find first and reuse in the next calculation.'};
}
export function worksheetPythagoras(id,idx){
 const pair=pairs[id]?.[idx];if(pair)return right(id,idx,pair);
 const key=id+'/'+idx;
 if(routes[key])return route(routes[key]);
 if(rows[key])return shape(rows[key]);
 if(key==='3.7.09/3')return coordinates(13,6,1,1);
 if(key==='3.7.16/4')return coordinates(1,6,3,2);
 if(key==='3.7.05/8'||key==='3.7.07/8'){
  const alt=id==='3.7.05';
  return shape(['cm',[['Upper leg',5,4,6],['Upper hypotenuse',alt?11:13,10,13],['Lower hypotenuse',alt?14:16,14,17]],15,
   ['A=(0,@0)','B=(0,0)','C=(sqrt(@1^2-@0^2),0)','D=(x(C),-sqrt(@2^2-x(C)^2))','p=Polygon(A,B,D,C)','s=Segment(B,C)'],['BC','CD']]);
 }
 if(key==='3.7.11/5'||key==='3.7.16/5'){
  const field=id==='3.7.11';
  return shape([field?'m':'cm',[['Base',field?28:12],['Left',field?14:7],['Right',field?20:8]],field?32:14,
   ['A=(0,0)','B=(@0,0)','C=(@0,@2)','D=(0,@1)','p=Polygon(A,B,C,D)','s=Segment(C,(0,@2))','t=Segment(D,(0,@2))'],['CD'],field?[['Perimeter (m)','@0+@1+@2+Distance(C,D)']]:[]]);
 }
 if(key==='3.7.09/6'||key==='3.7.16/6'){
  const land=id==='3.7.09';
  return shape([land?'m':'cm',[['Equal sides',land?6.5:11,land?6:10,land?8:14],['Base',land?7.4:16,land?5:12,land?9:18]],land?9:18,
   ['A=(0,0)','B=(@1,0)','C=(@1/2,sqrt(@0^2-(@1/2)^2))','p=Polygon(A,B,C)','s=Segment(C,Midpoint(A,B))'],[],[['Height','y(C)'],[land?'Area (m²)':'Area (cm²)','@1*y(C)/2']]]);
 }
}
