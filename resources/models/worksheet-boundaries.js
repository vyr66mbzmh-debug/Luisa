// Dimensions are entered as printed. Where rounded or conflicting labels
// overdetermine a boundary, use the independent labelled edge in the sum.
const figures={
 '3.1.01/3':['cm',[['Width',4,3,6],['Height',4,3,6],['Cut width',2,1,2],['Cut height',2,1,2]],['@2,0','@0,0','@0,@1','0,@1','0,@3','@2,@3']],
 '3.1.02/7':['cm',[['Base',15],['Height',8,6,8],['Right side',9,9,12]],['0,0','@0,0','@0-sqrt(@2^2-@1^2),@1']],
 '3.1.03/7':['cm',[['Base',11],['Height',5,3,5],['Side',6,6,8]],'parallel'],
 '3.1.03/8':['m',[['Base',1.1],['Height',2.8,2,3],['Side',3.2,3.1,4]],'parallel'],
 '3.1.03/9':['cm',[['Area',42],['Base',7],['Trial offset',2]],['0,0','@1,0','@1+@2,@0/@1','@2,@0/@1'],null,[['h (cm)','@0/@1']]],
 '3.1.03/10':['cm',[['Area',67.5],['Height',9,7,9],['Side',10,10,13]],['0,0','@0/@1,0','@0/@1+sqrt(@2^2-@1^2),@1','sqrt(@2^2-@1^2),@1'],null,[['b (cm)','@0/@1']]],
 '3.1.04/4':['cm',[['Base',13],['Top',7],['Height',10],['Extra edge',8]],['0,0','@0,0','(@0+@1)/2,@2','(@0-@1)/2,@2'],null,null,'AD'],
 '3.1.04/5':['mm',[['Base',12],['Top',6],['Height',8,6,8],['Side',9,9,12]],'trap'],
 '3.1.04/6':['cm',[['Base',6],['Top',5],['Height',14],['Extra edge',15]],['0,0','@0,0','@1,@2','0,@2'],null,null,'BC'],
 '3.1.04/7':['m',[['Base',5.5],['Top',2.5],['Height',3.8,2,4],['Side',4.5,4.1,6]],'trap'],
 '3.1.04/8':['cm',[['Area',48],['Base',11],['Top',5]],['0,0','@1,0','(@1+@2)/2,2*@0/(@1+@2)','(@1-@2)/2,2*@0/(@1+@2)'],null,[['Height (cm)','y(C)']]],
 '3.1.04/9':['cm',[['Area',72,68,86],['Height',8,6,8],['Top',6],['Side',9,9,13]],['0,0','2*@0/@1-@2,0','@2+sqrt(@3^2-@1^2),@1','sqrt(@3^2-@1^2),@1'],null,[['Base (cm)','x(B)']]],
 '3.1.07/0':['cm',[['Width',4],['Height',3.5]],'rect'],
 '3.1.07/1':['cm',[['Base',9.2,9,10],['Left',6.3,6,7],['Right',11.2,11,12]],'triangle'],
 '3.1.07/2':['cm',[['Base',10],['Top',4],['Height',4],['Side',5]],'iso','@0+@1+2*@3'],
 '3.1.07/3':['cm',[['Base',9],['Height',3,2,3],['Side',4,4,6]],'parallel'],
 '3.1.07/4':['mm',[['Side',24],['Trial angle',60,25,150]],['0,0','@0,0','@0+@0*cos(@1°),@0*sin(@1°)','@0*cos(@1°),@0*sin(@1°)']],
 '3.1.07/5':['m',[['Equal sides',4.8,4,6],['Other side',6.7,5,7]],['0,0','@1,0','@1/2,sqrt(@0^2-(@1/2)^2)']],
 '3.1.07/6':['cm',[['Height',12,9,14],['Equal horizontals',7],['Slopes',9,8,12]],['0,0','@1,0','@1+sqrt(@2^2-(@0/2)^2),@0/2','@1,@0','0,@0']],
 '3.1.07/7':['cm',[['Base',13],['Right',10],['Left',5],['Top',6],['Slope',9]],['0,0','@0,0','@0,@1','@3,@2','0,@2'],'@0+@1+@2+@3+@4',null,'CD'],
 '3.1.07/8':['mm',[['Step',8],['Base',10],['Right',15,12,20],['Left',7,4,10]],['@0,0','@0+@1,0','@0+@1,@2','0,@2','0,@2-@3','@0,@2-@3']],
 '3.1.07/9':['cm',[['Perimeter',31,30,40],['Width',11,8,11],['Height',2,1,3],['Stem width',4]],['0,0','(@1-@3)/2,0','(@1-@3)/2,@1+@2-@0/2','(@1+@3)/2,@1+@2-@0/2','(@1+@3)/2,0','@1,0','@1,@2','0,@2'],null,[['x (cm)','-y(C)']]],
 '3.1.09/0':['cm',[['Width',8],['Height',4]],'rect'],
 '3.1.09/1':['m',[['Side',1.6]],['0,0','@0,0','@0,@0','0,@0']],
 '3.1.09/2':['cm',[['Width',7],['Height',12]],'rect'],
 '3.1.09/3':['cm',[['Width',8],['Height',6],['Slope',10]],['0,0','@0,0','0,@1'],'@0+@1+@2'],
 '3.1.09/4':['mm',[['Base',29,25,35],['Height',26,20,26],['Left',32,30,36],['Right',28]],['0,0','@0,0','sqrt(@2^2-@1^2),@1'],'@0+@2+@3',null,'BC'],
 '3.1.09/5':['cm',[['Base',5.5],['Height',3.1,2,3.2],['Side',3.7,3.5,5]],'parallel'],
 '3.1.09/6':['cm',[['Base',13],['Top',7],['Height',4],['Side',5]],'iso','@0+@1+2*@3'],
 '3.1.09/7':['mm',[['Base',4],['Left',11],['Right',14],['Slope',5]],['0,0','@0,0','@0,@2','0,@1'],'@0+@1+@2+@3'],
 '3.1.10/0':['cm',[['Base',6],['Rectangle height',4],['Upper height',4,2,4],['Slope',5,5,7]],
  ['0,0','@0,0','@0,@1','@0+sqrt(@3^2-@2^2),@1+@2','sqrt(@3^2-@2^2),@1+@2','0,@1']],
 '3.1.10/1':['mm',[['Base',9],['Rectangle height',5],['Upper height',4,3,5],['Left',8,6,9],['Right',6]],
  ['0,0','@0,0','@0,@1','sqrt(@3^2-@2^2),@1+@2','0,@1'],'@0+2*@1+@3+@4',null,'CD'],
 '3.1.10/2':['cm',[['Base',14],['Top height',5,3,5],['Bottom height',5],['Left',6,6,8],['Right',11],['Lower sides',9]],
  ['0,0','sqrt(@3^2-@1^2),@1','@0,0','@0/2,-@2'],'@3+@4+2*@5',null,'BC'],
 '3.1.10/3':['cm',[['Base',9,8,12],['Height',10,8,12],['Step',7,4,7],['Lower height',4,2,6]],
  ['0,0','@0,0','@0,@3','@0-@2,@3','@0-@2,@1','0,@1']],
 '3.1.10/4':['mm',[['Width',7,6,10],['Upper height',8],['Stem width',3,2,5],['Stem height',12]],
  ['0,0','@0,0','@0,-@1-@3','@0-@2,-@1-@3','@0-@2,-@1','0,-@1']],
 '3.1.10/5':['m',[['Base',1.7,1.6,2],['Top',1.3,1.2,1.5],['Height',2,1.8,2.5],['Hole base',.8,.4,1],['Hole height',1.1,.7,1.3]],'iso'],
 '3.1.10/6':['cm',[['Half width',2],['Half height',5]],['0,@1','@0,0','2*@0,2*@1']]
};
const paths={
 rect:['0,0','@0,0','@0,@1','0,@1'],
 iso:['0,0','@0,0','(@0+@1)/2,@2','(@0-@1)/2,@2'],
 trap:['0,0','@0,0','sqrt(@3^2-@2^2)+@1,@2','sqrt(@3^2-@2^2),@2'],
 parallel:['0,0','@0,0','@0+sqrt(@2^2-@1^2),@1','sqrt(@2^2-@1^2),@1'],
 triangle:['0,0','@0,0','(@0^2+@1^2-@2^2)/(2*@0),sqrt(@1^2-((@0^2+@1^2-@2^2)/(2*@0))^2)']
};
function boundary(id,key,[unit,dims,kind,perim,more,check]){
 const poly=paths[kind]||kind,names='ABCDEFGH'.slice(0,poly.length);
 const params=dims.map(([n,x,l,r])=>[n+(n.endsWith(' angle')?' (°)':' ('+unit+(n==='Area'?'²':'')+')'),x,l??.6*x,r??1.4*x,n.endsWith(' angle')||key==='3.1.01/3'?1:.01]);
 const commands=poly.map((p,i)=>names[i]+'=('+p+')');
 commands.push('p=Polygon('+[...names].join(',')+')');
 let area='Area(p)';
 if(key==='3.1.10/5'){
  commands.push('q=Polygon(((@0-@3)/2,.2),((@0+@3)/2,.2),(@0/2,.2+@4))');
  area='Area(p)-Area(q)';
 }
 if(key==='3.1.10/6')commands.push('q=Polygon((0,0),(2*@0,0),(2*@0,2*@1),(0,2*@1))');
 const readouts=[...(more||[])];
 if(id!=='3.1.07')readouts.push(['Area ('+unit+'²)',area]);
 if(['3.1.07','3.1.09','3.1.10'].includes(id)&&!['3.1.10/5','3.1.10/6'].includes(key)){
  readouts.push(['Perimeter ('+unit+')',perim||[...names].map((a,i)=>'Distance('+a+','+names[(i+1)%names.length]+')').join('+')]);
 }
 if(check){
  const offset=key==='3.1.10/2'?4:dims.length-1;
  commands.push('w=Circle('+check[0]+',@'+offset+')');
  readouts.push([check+' drawn','Distance('+check[0]+','+check[1]+')']);
 }
 let size=Math.max(...dims.filter(([n])=>!['Trial angle','Area','Perimeter'].includes(n)).map(p=>p[1]));
 if(['3.1.07/8','3.1.03/8','3.1.10/6'].includes(key))size*=1.6;
 const bounds=key==='3.1.10/4'?[-5,14,-23,3]:[-.25*size,1.5*size,-.4*size,1.3*size];
 return {kind:'construction',desc:'Area and perimeter',params,commands,readouts,bounds,axes:key==='3.1.01/3',
  note:check?'The printed dimensions do not agree exactly. Compare '+check+' with the circle of the labelled radius. Use the printed lengths independently.':
   'Compare the perpendicular heights with the outside edges. Follow the boundary to check which lengths contribute to the perimeter.'};
}
const fixedArea={
 '3.1.01/8':[60,5,'cm','Height'],'3.1.01/9':[27.5,5.5,'mm','Width'],'3.1.01/10':[42,3,'cm','Trial width'],
 '3.1.02/8':[72,18,'cm','Base'],'3.1.02/9':[22.5,9,'cm','Height'],'3.1.02/10':[32,4,'cm','Trial base'],
 '3.1.09/8':[32,3,'cm','Trial width']
};
function fixed(id,key,[a,b,u,name]){
 const mixed=key==='3.1.02/9',integer=id==='3.1.09',triangle=id==='3.1.02';
 const h=a*(triangle?2:1)/(mixed?100:1)/b;
 const params=[['Area ('+(mixed?'mm':u)+'²)',a,1,2*a,integer?1:.1],[name+' ('+u+')',b,integer?1:.1,Math.max(a,2*b),integer?1:.1]];
 const readouts=[['Other dimension ('+u+')','f(@1)']];
 if(integer)readouts.push(['Perimeter (cm)','2*(@1+f(@1))'],['Fractional part of length','f(@1)-floor(f(@1))']);
 return {kind:'construction',desc:'Fixed area',params,axes:true,independentAxes:true,
  bounds:[-.2*b,integer?a*1.1:4*b,-.2*h,integer?a*1.1:3*h],
  commands:['f(x)='+(triangle?'2*':'')+'@0/x'+(mixed?'/100':''),'P=(@1,f(@1))'],
  readouts,note:'Each point in the first quadrant gives two dimensions with the same area. '+(integer?'Which points have two whole-number coordinates?':mixed?'Convert the area to square centimetres before using the height.':'Change the horizontal dimension and compare the vertical distance.')};
}
export function worksheetBoundaries(id,idx){
 const key=id+'/'+idx;
 if(fixedArea[key])return fixed(id,key,fixedArea[key]);
 if(figures[key])return boundary(id,key,figures[key]);
}
