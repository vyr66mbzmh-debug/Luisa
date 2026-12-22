// Clockwise interior angles, in order round the printed figure. Null marks
// the unknown. A second unknown uses the same angle. Extra edges extend
// existing sides or construct marked sub-triangles.
const variable=(360-(360-288)-75-180)/2;
const double=(10-2)*180/(2+8*2);
const linear=47+(360-98)+72+360-(6-2)*180;
const triple=(360-(180-38)-86)/3;
const progression=(720-15*12)/6;
const root=(-10+Math.sqrt(10**2-20*(126+72+132+90-540)))/10;
const data={
 '3.5.04':[
  null,[[48,75,null],14],null,null,[[51,null,82],-22,'CB','outside'],[[null,68,68],22,'BA CA'],
  [[null,80/2,180-80],30,'AC'],[[null,60,60],60,'','reflex'],[[180-136,null,53],44,'AB CB BA BC'],
  null,null,null
 ],
 '3.5.09':[
  [[null,78,67,90],42],[[95,180-70,null,61],21,'AB','reflex'],[[71,100,133,null],34,'AB CB'],
  [[180-75,75,null,95],15,'DA BC'],[[null,72,180-72,72],32,'','reflex'],
  [[96,null,42,null],-42,'','reflex'],[[23,360-130,23,null],-60],null
 ],
 '3.5.10':[
  [[76,96,121,null],55],[[43,86,null,221],22],[[77,90,115,null],0],[[82,90,null,90],0],
  [[73,90,null,180-108],90,'AD'],[[81,360-252,113,null],74,'BC DC'],
  [[180-97,130,180-97,null],0,'BA'],[[null,66,180-66,66],-10,'BA'],
  [[null,180-(180-44)/2,85,95],-10,'','','wing'],
  [[360-278,144,null,null],74],null,[[360-288,3*variable,75,180-variable],75,'AD','variable']
 ],
 '3.5.11':[
  [[49,null,75],16],[[62,100,97,null],30],[[31,31,null],28],[[180-80,78,110,null],-14,'BA'],
  [[40,81,null],45,'','reflex'],[[74,null,180-106],-9,'BC'],[[43,95,null,122],25,'BA DA'],
  [[180-146,null,97,360-275],11,'BA'],null,null,null,null
 ],
 '3.5.18':[
  [[null,70,80,70,60],42,'AB BC CD DE EA','exterior'],
  [[100,null,110],65,'AB BC CA','exterior'],
  [[null,55,60,90,75],28,'AB BC CD DE EA','exterior'],
  [[125,null,90,85],0,'AB BC CD DA','exterior'],
  [[90,100,105,null],0],[[100,110,115,130,140,null],20],
  [[145,145,145,null,145,145,145,null],25],null,
  [Array.from({length:10},(_,i)=>i%5?2*double:double),0,'','double']
 ],
 '3.5.19':[
  [[78,162,95,99,null],48],[[null,102,165,97,121,118],50],[[127,null,98,119,90],25],
  [[null,81,360-95,42,111],35],[[117,101,360-138,90,110,null,123],32],
  [[null,360-255,98,180-26,79],107,'ED'],
  [[88,65,360-65,null,96,152],70],[[79,null,66,91,360-91,72,360-72,85],24],
  [[360-265,null,112,null,73],88],[[47,2*linear,360-98,4*linear,72,360-7*linear],80,'','linear'],
  [[5*root**2,126,10*root+72,132,90],45,'','quadratic'],[Array.from({length:6},(_,i)=>progression+12*i),30,'','progression']
 ],
 '3.5.21':[
  [[180-129,null,180-109],50,'AC CA'],null,[[180-138,null,42],46,'CA AC'],null,
  null,null,[[null,112,360-258,180-97],76,'AB CB AD'],[[180-109,101,null,90],70,'AB CB DA'],
  null,[[triple,180-38,2*triple,86],66,'CB','triple'],null,null
 ],
 '3.6.07':[
  [[80,105,null,72],70],[[180-112,112,180-65,65],72,'','parallel'],[[44,null,38,205],35]
 ]
};

// Keep the requested edge directions exactly. Choose positive side lengths
// whose horizontal and vertical components close the polygon. Newton's two
// variables tilt the weights of the directions without changing any angle.
function vertices(angles,direction){
 const steps=angles.map((angle,i)=>{
  if(i)direction+=angle-180;
  const t=direction*Math.PI/180;
  return [Math.cos(t),Math.sin(t)];
 });
 let u=0,v=0,pts=[];
 for(let j=0;j<25;j++){
  let x=0,y=0,xx=0,xy=0,yy=0;
  pts=[];
  for(const [a,b] of steps){
   const length=Math.exp(a*u+b*v);
   pts.push([x,y]);x+=length*a;y+=length*b;
   xx+=length*a*a;yy+=length*b*b;xy+=length*a*b;
  }
  if(Math.hypot(x,y)<1e-9)break;
  const det=xx*yy-xy*xy;
  u-=(x*yy-y*xy)/det;v-=(y*xx-x*xy)/det;
 }
 const mid=[0,1].map(k=>pts.reduce((s,p)=>s+p[k],0)/pts.length);
 const r=Math.max(...pts.map(([x,y])=>Math.hypot(x-mid[0],y-mid[1])));
 return pts.map(p=>p.map((x,k)=>+(4*(x-mid[k])/r).toFixed(8)));
}

function figure(id,idx,[given,direction,extensions='',operation='',extra]){
 const n=given.length,total=(n-2)*180;
 const missing=given.filter(a=>a===null).length;
 let value=((operation==='exterior'?360:total)-given.reduce((s,x)=>s+x,0))/Math.max(1,missing);
 const angles=given.map(x=>x??value).map(x=>operation==='exterior'?180-x:x);
 const coordinates=vertices(angles,direction),names='ABCDEFGHIJ'.slice(0,n);
 const commands=coordinates.map(([x,y],i)=>names[i]+'=Rotate((@1*('+x+'),@1*('+y+')),@0°,(0,0))');
 commands.push('p=Polygon('+[...names].join(',')+')');
 extensions.split(' ').filter(Boolean).forEach(([a,b],i)=>commands.push('r_'+i+'=Ray('+a+','+b+')'));
 if(extra==='wing')commands.push('E=Intersect(Line(A,B),PerpendicularBisector(B,C))','s=Segment(B,E)','t=Segment(C,E)');
 const label=id==='3.5.09'?'abcdefgh'[idx]:id==='3.5.18'&&idx<4?'abcd'[idx]:id==='3.6.07'?'abd'[idx]:'x';
 const translated={outside:180-value,reflex:360-value,double:angles[0],linear:angles[1]/2,quadratic:Math.sqrt(angles[0]/5),
  progression:Math.max(...angles),variable:angles[1]/3,triple:angles[0],parallel:angles[0]};
 const readouts=[[operation==='progression'?'Largest (°)':label+(operation==='quadratic'?'':' (°)'),String(translated[operation]??value)]];
 if(operation==='parallel')readouts.push(['c (°)',String(angles[2])]);
 const features=[];
 if(n>3&&angles.every(a=>a<180)&&!extra){
  for(let i=2;i<n-1;i++)features.push('d_'+i+'=Segment(A,'+names[i]+')');
 }
 return {kind:'construction',desc:n===3?'Triangle angles':'Polygon angles',params:[['Turn (°)',0,-180,180,1],['Scale',1,.5,1.2,.05]],
  bounds:[-6,6,-5.5,5.5],commands,features,readouts,
  note:'Turn or resize the figure. Which angles stay equal? Use the marked interior or exterior angles on the worksheet to check the total.'};
}

function crossing(id,idx){
 const row=({
  '3.5.04':[[106,'180-@0'],null,[112,'270-@0'],[133,'@0']],
  '3.5.06':[[97,'@0'],[134,'180-@0'],[118,'@0'],[123,'@0'],[36,'180-@0'],[135,'180-@0'],[82,'180-@0'],[80,'@0'],[95,'@0',105],[68,'180-@0',91]],
  '3.5.21':[null,[71,'180-@0']]
 })[id]?.[idx];
 if(!row)return;
 const [a,x,b]=row,params=[['Angle (°)',a,a-12,a+12,1]];
 const basic=id==='3.5.04';
 const commands=['A=(0,0)','u=Line(A,(1,0))','B=(3*cos(@0°),3*sin(@0°))'];
 if(basic)commands.push(idx===3?'v=Line(A,B)':'v=Ray(A,B)');
 else commands.push('v=Line(A,B)','w=Line(B,B+(1,0))');
 if(basic&&idx===2)commands.splice(1,1,'u=Ray(A,(1,0))','t=Ray(A,(0,-1))');
 if(!basic&&idx===7)commands.push('t=Line(B/2,B/2+(1,0))');
 if(b){
  params.push(['Second angle (°)',b,b-8,b+8,1]);
  commands.push('D=(4,0)','t=Line(D,D+(cos(@1°),sin(@1°)))');
 }
 return {kind:'construction',desc:basic?'Intersecting arms':'Parallel lines',params,commands,bounds:[-5,7,-2,5],
  readouts:[['x (°)',x]],note:'Move the marked angle and track the corresponding angle on the diagram. Is x equal or supplementary?'};
}

export function worksheetPolygons(id,idx){
 const row=data[id]?.[idx];
 if(row)return figure(id,idx,row);
 if(id.startsWith('3.5.'))return crossing(id,idx);
}
