// Start with the pictured arm and turn anticlockwise. A string is a derived
// sector and a number is a printed angle. Right angles remain fixed.
const around=[
 [90,[288],'360-@1'],
 [90,[165],'360-@1'],
 [90,[152,160],'360-@1-@2'],
 [90,[52,'360-@1-@2',210],'360-@1-@2'],
 [90,[90,'270-@1',222],'270-@1'],
 [25,[90,55,'270-@1-@2',164],'270-@1-@2'],
 [65,[36,'180-@1','@1','180-@1'],'@1','180-@1'],
 [50,[76,'(360-@1)/2','(360-@1)/2'],'(360-@1)/2'],
 [65,['2*270/5',90,'3*270/5'],'270/5'],
 [35,['180-@1-@2',76,53,'180-@1-@2','@1+@2'],'180-@1-@2','@1+@2']
];
const straight=[
 [-10,[131,'180-@1'],'180-@1'],
 [75,['180-@1',82],'180-@1'],
 [15,[75,80,'180-@1-@2'],'180-@1-@2'],
 [15,[90,'90-@1',73],'90-@1'],
 [-100,[52,90,'90-@1'],'90-@1'],
 [190,[28,'90-@1-@2',90,23],'90-@1-@2'],
 [225,[118,'(180-@1)/2','(180-@1)/2'],'(180-@1)/2'],
 [115,[45,90,45],'90/2'],
 [-20,[78,'2*(180-@1)/3','(180-@1)/3'],'(180-@1)/3'],
 [40,['3*90/4',90,'90/4'],'90/4']
];
function fan(id,idx){
 const full=id==='3.5.01';
 const [start,sectors,x,y]=(full?around:straight)[idx];
 const params=[['Turn (°)',start,-360,360,1]],commands=['O=(0,0)'];
 let angle='@0';
 const arm=i=>commands.push('s_'+i+'=Segment(O,(4*cos(('+angle+')°),4*sin(('+angle+')°)))');
 arm(0);
 sectors.forEach((s,i)=>{
  if(typeof s==='number'&&s!==90&&!(id==='3.5.02'&&idx===7)){
   params.push(['Sector '+(i+1)+' (°)',s,s-8,s+8,1]);s='@'+(params.length-1);
  }
  angle+='+('+s+')';if(!full||idx<=2||i<sectors.length-1)arm(i+1);
 });
 const readouts=[['x (°)',x]];if(y)readouts.push(['y (°)',y]);
 return {kind:'construction',desc:full?'Angles around a point':'Angles on a straight line',params,commands,readouts,
  bounds:[-5,5,-5,5],note:'Turn the diagram. Which sectors have equal sizes? Check how the missing angles fit the total.'};
}

// Use a fixed circumradius. This lets even the narrow triangles turn freely
// in the same window. A, B, C follow the circumference anticlockwise.
const tri1=[
 [[68,83],[-155,'@1','@2'],'180-@1-@2'],
 [[70], [140,'@1','180-2*@1'],'180-2*@1'],
 [[82], [0,'@1','(180-@1)/2'],'(180-@1)/2'],
 [[],[35,'90','45'],'90/2'],
 [[105,78],[90,'180-@1','@1-@2'],'@1-@2',['u=Ray(B,A)']],
 [[98],[140,'180-@1','@1/2'],'@1/2',['u=Ray(C,A)']],
 [[44,78],[50,'@1','180-@1-@2'],'180-@1-@2',['u=Ray(B,A)','v=Ray(C,A)']],
 [[63,32],[45,'@1','180-@1-@2'],'180+@1+@2'],
 [[38,83],[100,'@2','@1'],'180-@1-@2',['u=Line(A,A+B-C)']],
 [[78],[130,'@1','@1'],'180-2*@1',['u=Line(B,B+A-C)']]
];
const tri2=[
 [[31,77],[180,'@1','@2'],'180-@1-@2'],
 [[53,82],[110,'@1','180-@1-@2'],'180-@1-@2'],
 [[],[0,'60','60'],'180/3'],
 [[36,32],[200,'@1','180-@1-@2'],'180-@1-@2'],
 [[96],[-90,'@1','(180-@1)/2'],'(180-@1)/2'],
 [[48,75],[180,'@1','@2'],'180+@1+@2'],
 [[107,152],[135,'@1','@2-@1'],'@2-@1',['u=Ray(A,C)']],
 [[],[180,'60','60'],'180-180/3',['u=Ray(B,A)']],
 [[38],[0,'@1','(180-@1)/2'],'(180-@1)/2',['u=Ray(B,A)','v=Ray(C,A)']],
 [[33,48,25],[145,'@1','180-@1-@2'],'180-@1-@2-@3',['u=Segment(B,Intersect(Ray(B,Rotate(A,-@3°,B)),Line(A,C)))']],
 [[287,96],[90,'360-@1','@1+@2-360'],'540-@1-@2',['u=Line(B,C)']]
];
function point(name,a){
 return name+'=(4*cos(('+a+')°),4*sin(('+a+')°))';
}
function triangle(id,idx){
 const row=(id==='3.5.07'?tri1:tri2)[idx];if(!row)return;
 const [values,[turn,a,b],result,extra=[]]=row;
 const params=[['Turn (°)',turn,-360,360,1],...values.map((n,i)=>['Given angle '+(i+1)+' (°)',n,n-5,n+5,1])];
 const commands=[point('A','@0'),point('B','@0+2*(180-('+a+')-('+b+'))'),point('C','@0-2*('+b+')'),'p=Polygon(A,B,C)',...extra];
 const name=id==='3.5.07'?'abcdefghij'[idx]:'x';
 return {kind:'construction',desc:'Triangle angles',commands,params,bounds:[-5,5,-5,5],
  readouts:[[name+' (°)',result]],note:'Turn the triangle to compare it with the worksheet. Use the marked sides and angles to justify the missing angle.'};
}

function centre(idx){
 // Chord endpoints are A and B. The vertex V stays on the other arc.
 const rows=[
  [100,215,'@0','@0/2'],[35,205,'2*@0','2*@0'],[41,210,'2*@0','2*@0'],
  [104,90,'2*@0','2*@0'],[18,90,'2*@0','2*@0'],[100,220,'@0','@0/2',28],
  [44,136,'2*@0','2*@0',null,'@0/2'],[31,110,'180-2*@0','(180-2*@0)/2'],
  null,null,[60,-90,'2*@0','360-2*@0'],[100,220,'@0','@0/4']
 ];
 const row=rows[idx];if(!row)return;
 const [given,start,arc,answer,left,j]=row;
 const params=[[idx>=10?'Trial x (°)':'Given angle (°)',given,given-12,given+12,1],['Turn (°)',start,-360,360,1]];
 let vertex='@1+180+('+arc+')/2';
 if(idx===5){
  params.push(['Other given angle (°)',left,left-4,left+4,1]);vertex='@1+180+2*@2';
 }else if(idx!==6&&idx!==11){
  params.push(['Position on arc (%)',50,5,95,1]);vertex='@1+('+arc+')+(360-('+arc+'))*@2/100';
 }
 const commands=['C=(0,0)','c=Circle(C,4)',point('A','@1'),point('B','@1+('+arc+')'),point('V',vertex),
  's=Segment(A,C)','t=Segment(V,A)','u=Segment(V,B)'];
 commands.push('v=Segment(B,C)');
 if(idx===7)commands.push('w=Segment(A,B)');
 const readouts=[['abcdefhk  yy'[idx]+' (°)',answer]];
 if(left)readouts.push(['g (°)','@0/2-@2']);
 if(j)readouts.push(['j (°)',j]);
 return {kind:'construction',desc:'Angle at the centre',params,commands,readouts,bounds:[-5,5,-5,5],
  note:'Compare the angles subtended by the same arc. Check whether the marked angle is reflex.'};
}

export function worksheetAngles(id,idx){
 if(['3.5.01','3.5.02'].includes(id))return fan(id,idx);
 if(['3.5.07','3.5.08'].includes(id))return triangle(id,idx);
 if(id==='3.6.08')return centre(idx);
}
