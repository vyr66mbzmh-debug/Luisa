// Joined triangles are rotated to put the shared perpendicular upright.
const joined={
 '3.8.04/10':['cm',[['Sloping side',10,10,14],['Base below it',8,4,9],['Other base',4]],12,'@1','sqrt(@0^2-@1^2)','@2'],
 '3.8.14/0':['cm',[['Sloping side',8],['Left angle',65],['Right angle',38]],12,'@0*cos(@1°)','@0*sin(@1°)','y(C)/tan(@2°)'],
 '3.8.14/1':['mm',[['Left base',32],['Left angle',52],['Right base',26]],43,'@0','@0*tan(@1°)','@2'],
 '3.8.14/2':['cm',[['Sloping side',6.2],['Apex angle',41],['Base angle',54]],7,'@0*sin(@1°)','@0*cos(@1°)','y(C)/tan(@2°)'],
 '3.8.14/3':['m',[['Sloping side',1.8,1,2],['Apex angle',40],['Other side',2.9,2.1,4]],3,'@0*sin(@1°)','@0*cos(@1°)','sqrt(@2^2-y(C)^2)'],
 '3.8.15/0':['cm',[['Sloping side',11],['Left angle',64],['Right angle',41]],14,'@0*cos(@1°)','@0*sin(@1°)','y(C)/tan(@2°)'],
 '3.8.15/1':['cm',[['Base',7,5,8],['Base angle',33,20,40],['Other side',10,8,13]],10,'@0','@0*tan(@1°)','sqrt(@2^2-y(C)^2)'],
 '3.8.15/2':['mm',[['Base',87],['Base angle',44],['Apex angle',50]],120,'@0','@0*tan(@1°)','y(C)*tan(@2°)'],
 '3.8.15/5':['m',[['Sloping side',6],['Left angle',43],['Right base',4.5]],6,'@0*cos(@1°)','@0*sin(@1°)','@2'],
 '3.8.15/6':['cm',[['Sloping side',13],['Left angle',38],['Apex angle',62],['Outer leg',6]],19,'@0*cos(@1°)','@0*sin(@1°)','y(C)*tan(@2°)']
};
const mast=['m',[['Left cable',34,26,37],['Left base',16,10,22],['Right cable',42,38,50]],40,'@1','sqrt(@0^2-@1^2)','sqrt(@2^2-y(C)^2)'];
function controls(data,u){
 return data.map(([name,n,min,max])=>name.toLowerCase().includes('angle')?[name+' (°)',n,min??n-12,max??n+12,1]:
  [name+' ('+u+')',n,min??n*.6,max??n*1.4,.01]);
}
function two(row,key){
 const [u,givens,size,l,h,r]=row;
 const commands=['A=(-('+l+'),0)','B=(0,0)','C=(0,'+h+')','D=('+r+',0)','p=Polygon(A,C,D)','s=Segment(B,C)'];
 const readouts=['AB','BC','AC','BD','CD'].map(pair=>[pair+' ('+u+')','Distance('+pair[0]+','+pair[1]+')']);
 readouts.push(['Angle A (°)','atan(y(C)/(-x(A)))*180/pi'],['ACB (°)','atan(-x(A)/y(C))*180/pi'],
  ['Angle D (°)','atan(y(C)/x(D))*180/pi'],['BCD (°)','atan(x(D)/y(C))*180/pi']);
 let note='The two triangles have been turned to share the vertical leg BC. Find this length before crossing to the second triangle.';
 if(key==='3.8.15/5')note='Slide the two end triangles together. The middle rectangle gives them the same perpendicular height.';
 if(key==='3.8.15/6'){
  commands.push('E=D+@3*(y(C),x(D))/Distance(C,D)','q=Polygon(C,D,E)');
  readouts.push(['CED (°)','atan(Distance(C,D)/@3)*180/pi']);
 }
 return {kind:'construction',desc:'Shared perpendicular',commands,readouts,note,params:controls(givens,u),
  bounds:[-1.15*size,1.25*size,-.15*size,1.2*size]};
}
const extra={
 '3.8.15/3':['m',[['Base',2.3,1.8,2.5],['Base angle',35,25,40],['Extra height',.5,.2,.7],['Long edge',3.4,3,4.2]],[-3.5,4,-1,4],
  ['A=(-@0,0)','B=(0,0)','C=(0,@0*tan(@1°))','D=(0,y(C)+@2)','E=(sqrt(@3^2-y(D)^2),0)','p=Polygon(A,B,C)','q=Polygon(B,D,E)'],
  [['Lower height (m)','y(C)'],['Full height (m)','y(D)'],['b (°)','acos(y(D)/@3)*180/pi']]],
 '3.8.15/4':['cm',[['Angle at base',28],['Height',4],['Angle at top',71]],[-1,12,-1,9],
  ['A=(0,0)','B=(@1/tan(@0°),0)','C=(x(B),@1)','D=C+(-y(C),x(C))/tan(@2°)','p=Polygon(A,B,C,D)','s=Segment(A,C)'],
  [['Diagonal (cm)','Distance(A,C)'],['d (cm)','Distance(C,D)']]],
 '3.8.15/7':['m',[['Right edge',8.5,7,9],['Right angle of slope',29,20,35],['Extra height',3,2,3.5],['Left edge',11.3,10,14],['Overhang',2,1,3],['Upper angle',76,64,85]],[-11,10,-9,6],
  ['B=(0,0)','C=(0,-@0*sin(@1°))','D=(0,y(C)-@2)','E=(@0*cos(@1°),0)','A=(-sqrt(@3^2-y(D)^2),0)','F=(x(E)-@4,0)','G=(x(F),Distance(A,F)/tan(@5°))','p=Polygon(A,B,D)','q=Polygon(B,E,C)','r=Polygon(A,F,G)'],
  [['BD (m)','-y(D)'],['b (°)','asin(-y(D)/@3)*180/pi'],['AF (m)','Distance(A,F)'],['a (m)','Distance(A,G)']]],
 '3.8.16/6':['m',[['Tower height',10.5],['First angle',18,12,20],['Second angle',23,21,35]],[-3,40,-2,17],
  ['A=(0,0)','B=(0,@0)','C=(@0/tan(@1°),0)','D=(@0/tan(@2°),0)','p=Polygon(A,B,C)','v=Segment(B,D)','h=Segment(B,(x(C),@0))'],
  [['AC (m)','x(C)'],['AD (m)','x(D)'],['Separation (m)','Distance(C,D)']]],
 '3.8.10/6':['cm',[['Top edge',10,9,14],['Top angle',50,40,60],['Lower edge',7,5,8]],[-2,16,-9,8],
  ['A=(0,0)','B=(@0*sin(@1°),@0*cos(@1°))','C=(@0/sin(@1°),0)','D=(x(C)-@2^2/x(C),-@2*sqrt(1-(@2/x(C))^2))','p=Polygon(A,B,C,D)','s=Segment(A,C)','t=Segment(B,(x(B),0))'],
  [['a (°)','90-@1'],['b (°)','90-@1'],['c (°)','@1'],['d (°)','acos(@2/x(C))*180/pi'],['e (°)','asin(@2/x(C))*180/pi'],['f (cm)','Distance(B,C)'],['g (cm)','Distance(A,D)']]]
};
export function worksheetMultistep(id,idx){
 const key=id+'/'+idx;
 if(joined[key])return two(joined[key],key);
 if(id==='3.8.14'&&idx>=4)return two(mast,key);
 const row=extra[key];if(!row)return;
 const [u,givens,bounds,commands,readouts]=row;
 return {kind:'construction',desc:'Linked right triangles',params:controls(givens,u),bounds,commands,readouts,
  note:'Identify the right angles. Which lengths can you carry from one triangle to the next?'};
}
