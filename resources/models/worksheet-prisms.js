// Area and perimeter data are independent on several printed sheets.
// Using a strip avoids implying that incompatible edges fit a triangle.
const faces={
 '3.2.10/8':['cm',8,3,4,5],'3.2.10/9':['m',1,1.6,1.2,2],
 '3.2.10/10':['cm',10,10,12,13,13],'3.2.10/11':['cm',5,8,5,6,7],
 '3.2.11/0':['cm',10,4,3,5],'3.2.11/1':['cm',5,5,12,13],'3.2.11/2':['cm',5,8,6,10],
 '3.2.11/3':['cm',10,12,10,8,8],'3.2.11/4':['mm',30,20,8,10,12],
 '3.2.11/5':['cm',10,15,7,6,6,9],'3.2.11/6':['mm',20,50,20,20,24,30],
 '3.2.12/3':['cm',15,6,50],'3.2.28/3':['cm',5,15,8,17]
};
const given=(name,n)=>[name,n,n*.5,n*1.5,.01];
function strip(key,[u,l,b,h,a,c,t]){
 const params=[given('Prism length ('+u+')',l),given('End edge ('+u+')',b)];
 const edges=['@1'];
 let area='@2';
 if(!a){
  params.push(given('End area ('+u+'²)',h));edges.push('@1','@1','@1','@1');
 }else{
  params.push(given('End height ('+u+')',h),given((c?'Side 1':'Hypotenuse')+' ('+u+')',a));
  edges.push('@3');
  area='@1*@2/2';
  if(c===undefined)edges.push('@2');
  else {
   if(c===a)edges.push('@3');
   else{edges.push('@4');params.push(given('Side 2 ('+u+')',c));}
  }
  if(t){
   const upper='@'+params.length;
   area='(@1+'+upper+')*@2/2';edges.splice(2,0,upper);params.push(given('Other parallel edge ('+u+')',t));
  }
 }
 const commands=[];
 let x='0';
 edges.forEach((e,i)=>{
  const next=x+'+'+e;
  commands.push('p_'+i+'=Polygon(('+x+',0),('+next+',0),('+next+',@0),('+x+',@0))');x=next;
 });
 const readouts=[['One end ('+u+'²)',area],['Perimeter ('+u+')',x],['Strip ('+u+'²)','@0*('+x+')'],
  ['Surface ('+u+'²)','2*('+area+')+@0*('+x+')']];
 if(!a)readouts.push(['Volume ('+u+'³)','@0*@2']);
 const size=a?b+a+(c||h)+(t||0):5*b;
 const conflict=key==='3.2.10/11'||/^3\.2\.11\/[3-6]$/.test(key);
 return {kind:'construction',desc:'Unrolled prism faces',params,commands,readouts,bounds:[-.1*size,1.1*size,-.1*l,1.1*l],
  note:(conflict?'The printed end dimensions do not agree. ':'')+'The strip uses the labelled edges independently. Use the given height or area for each end and include both ends.'};
}
const triangles=[
 null,null,['cm',6,5,12,.5],['cm',12,9,6,.3],['m',2.4,1.8,1,0],['mm',62,20,50,.8],
 ['cm',8,7,5,0],['cm',12,8,10,.25,6],['mm',36,8,30,.6]
];
function end([u,b,h,l,k,t]){
 const params=[given('Base ('+u+')',b),given('Height ('+u+')',h),given('Prism length ('+u+')',l)];
 const commands=['A=(0,0)','B=(@0,0)'];
 if(t){
  params.push(given('Top ('+u+')',t));commands.push('C=((@0-@3)/2,@1)','D=((@0+@3)/2,@1)','p=Polygon(A,B,D,C)');
 }else{
  if(k)params.push(['Trial foot position',k,0,1,.05]);
  commands.push('C=('+(k?'@3*@0':'0')+',@1)','p=Polygon(A,B,C)');
 }
 commands.push('s=Segment(C,(x(C),0))','v=Vector((0,-1),(@2,-1))');
 const size=Math.max(b,h,l);
 return {kind:'construction',desc:'Prism cross-section',commands,params,bounds:[-.2*size,1.2*size,-.3*size-1,1.2*size],
  readouts:[['End area ('+u+'²)','Area(p)'],['Volume ('+u+'³)','Area(p)*@2']],
  note:'The arrow below the end represents the length perpendicular to this face. Use the perpendicular height to find the end area.'};
}
function givenArea(id,idx){
 const pyramid=id==='3.2.24',u=pyramid&&idx?'mm':'cm';
 const a=pyramid?idx?300:50:idx?45:30,l=pyramid?idx?85:30:idx?25:20;
 const v=l*a/(pyramid?3:1);
 return {kind:'construction',desc:'Volume and perpendicular height',axes:true,independentAxes:true,
  params:[given('Area ('+u+'²)',a),given('Height ('+u+')',l)],commands:['f(x)=@0*x'+(pyramid?'/3':''),'P=(@1,f(@1))'],
  readouts:[['Volume ('+u+'³)','f(@1)']],bounds:[-.1*l,1.6*l,-.1*v,1.6*v],
  note:'Height is horizontal and volume vertical. Compare the slope of this graph with the given base area.'};
}
export function worksheetPrisms(id,idx){
 const key=id+'/'+idx;
 if(faces[key])return strip(key,faces[key]);
 if(id==='3.2.09'&&triangles[idx])return end(triangles[idx]);
 if((id==='3.2.09'||id==='3.2.24')&&idx<2)return givenArea(id,idx);
 if(key==='3.2.06/6')return {kind:'construction',desc:'Cuboid net',params:[given('Length (m)',2),given('Width (m)',1),given('Height (cm)',20)],
  bounds:[-1.5,3.5,-1.5,2],commands:['A=(0,0)','B=(@0,0)','C=(@0,@1)','D=(0,@1)','p=Polygon(A,B,C,D)',
   'q=Polygon(A,B,(@0,-@2/100),(0,-@2/100))','r=Polygon(D,C,(@0,@1+@2/100),(0,@1+@2/100))',
   's=Polygon(A,D,(-@2/100,@1),(-@2/100,0))','t=Polygon(B,C,(@0+@2/100,@1),(@0+@2/100,0))',
   'v=Polygon((0,-@2/100),(@0,-@2/100),(@0,-@2/100-@1),(0,-@2/100-@1))'],
  readouts:[['Volume (m³)','@0*@1*@2/100'],['Area (m²)','2*(@0*@1+(@0+@1)*@2/100)']],
  note:'Use metres throughout the net. Which dimension is printed in centimetres?'};
}
