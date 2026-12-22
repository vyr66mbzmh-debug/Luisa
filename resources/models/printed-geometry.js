import {study} from './studies.js';
import {worksheetTriangle} from './worksheet-triangles.js';
const model=(desc,params,commands,bounds,features=[],readouts=[])=>({kind:'construction',desc,params,commands,bounds,features,readouts});
function regions(total,a,b,value,mode){
 const lo=Math.max(a+b-total,0),hi=Math.min(a,b);
 const v=mode==='neither'?'@0+'+(a+b-total):mode==='second' ? b+'-@0':'@0';
 const range=mode==='neither'?[lo+total-a-b,hi+total-a-b]:mode==='second'?[b-hi,b-lo]:[lo,hi];
 const m=model('Two overlapping sets',[[mode==='neither'?'Neither':mode==='second'?'Second only':'Both',value,...range,1]],
 ['a=Circle((-1.6,0),2.8)','b=Circle((1.6,0),2.8)','r=Polygon((-5,-4),(5,-4),(5,4),(-5,4))'],
 [-6,6,-4.5,4.5],['u='+v,'m=Text(u,(-0.25,0))','n=Text('+a+'-u,(-3,0))','p=Text('+b+'-u,(2.5,0))','q=Text('+(total-a-b)+'+u,(3.6,-3.3))'],
 [['Both',v],['Union',a+b+'-('+v+')'],['Neither',total-a-b+'+('+v+')']]);
 m.note='Total '+total+'. The first set contains '+a+' and the second contains '+b+'.';return m;
}
function angles(part){
 const ns=[[6,4],[8,4],[5,6],[5,3],[5],[8],[6],[10],[5,4,3],[8,5,3],[5,7],[5,4]][part];
 if(!ns)return;
 const commands=['O=(0,0)','A=(2,0)'],params=[],features=[],terms=[];let base='A';
 ns.forEach((n,i)=>{
  const a='(180-360/@'+i+')',name='V'+(i+1);
  params.push(['Polygon '+(i+1)+' sides',n,3,12,1]);terms.push(a);
  const inset=i&&[1,3].includes(part);
  if(inset)base='A';
  commands.push('p'+i+'=Polygon(O,'+base+',@'+i+')',name+'=Rotate('+base+','+a+'°,O)');
  base=name;
 });
 const beta=terms[0],gap='(360-'+terms.join('-')+')';
 let result=gap;
 if([1,3].includes(part))result=beta+'-'+terms[1];
 if(part===10){result='(180-'+gap+')/2';features.push('g=Segment(A,V2)')}
 if(part>=4&&part<=7){
  commands.push('V4=Rotate(O,(360/@0-180)°,A)','V5=Rotate(O,(180-360/@0)°,V1)','g=Segment(O,V4)');
  if(part>=6)commands.push('h=Segment(O,V5)');
  result=beta+'-'+(part<6?1:part===7?4:2)+'*180/@0';
 }
 const readouts=[['x (°)',result]];
 if(part===11)readouts.push(['Sides','360/(180-'+result+')']);
 return model('Regular polygon angles',params,commands,[-7,7,-6,7],features,readouts);
}
export function printed(code,n,label,t,words,svg){
 if(!svg)return [];
 const one=m=>m?[{...m,label}]:[];
 const numbers=words.match(/\d+(?:\.\d+)?/g)?.map(Number)||[];
 if(code==='9-13'&&numbers.length===2){
  const [s,a]=numbers;
  const known=({29:'H',37:'H',46:'O',65:'O'})[a]||(s===26?'O':'A');
  return one(worksheetTriangle('',0,[known+'T',words.includes('cm')?'cm':'m',s,a]));
 }
 if(code==='11-50'&&words.includes('c ')&&numbers.length===3)return one(worksheetTriangle('',0,['SAS','cm',...numbers]));
 if(code==='9-65'&&t.includes('radio mast'))return one({kind:'solid',desc:'Field and mast',name:'Cuboid',dims:[104,672,153,'ft'],mast:true,diagonal:true});
 if(code==='10-28'||code==='10-62'){
  if(t.includes('mini-golf'))return one(regions(30,20,16,12));
  if(t.includes('guitar'))return one(regions(30,15,7,4,'second'));
  if(t.includes('9 people only'))return one(regions(25,15,13,9,'second'));
  if(t.includes('9 like neither'))return one(regions(25,15,13,9,'neither'));
  if(t.includes('24 girls'))return one(regions(24,15,16,12));
  if(words.includes('M E 25 5 20 30'))return one(regions(80,30,25,5));
  if(t.includes('8 red tokens'))return one(study('bag',[8,4,1],{outcomes:'RB',controls:['Red','Blue','Replacement']}));
 }
 if(code==='9-23'){
  if(t.includes('All polygons are regular'))return one(angles('abcdefghijkl'.indexOf(label.at(-2))));
  if(words==='54° x'||words==='42° x'){
   const alt=label!=='We do';
   return one(model(alt?'Alternate angles':'Co-interior angles',[['Angle (°)',numbers[0],25,155,1]],
    ['A=(0,0)','B=(2/tan(@0°),2)','l: y=0','m: y=2','t=Line(A,B)','C=(2,0)','a=Angle(C,A,B)'],[-5,5,-2,4],['D=(x(B)'+(alt?'-':'+')+'2,2)','b=Angle('+(alt?'D,B,A':'A,B,D')+')'],[['x (°)',alt?'@0':'180-@0']]));
  }
  if(words==='9 cm 17 cm 8 cm 10 cm')return one(model('Trapezium and height',[['Height (cm)',8,1,10,.5],['Slope length (cm)',10,10,15,.5]],
   ['u=sqrt(@1^2-@0^2)','A=(0,0)','B=(17,0)','D=(u,@0)','C=(u+9,@0)','p=Polygon(A,B,C,D)'],[-3,25,-3,13],['h=Segment(D,(u,0))'],[['Area (cm²)','Area(p)']]));
 }
 if(code==='9-33'&&t.includes('333°'))return one(model('Due east and a bearing',[['Bearing (°)',333,295,360,1]],
  ['A=(0,3)','B=(7,0)','a=Ray(A,(1,3))','b=Ray(B,(7+sin(@0°),cos(@0°)))','g=Vector(B,(7,2))'],[-1,9,-1,5],['P=Intersect(a,b)']));
 if(code==='11-32'){
  if(t.includes('not-to-scale triangle'))return one(model('Compass construction',[['AB (cm)',8,4,9,.5],['AC (cm)',6,5,7,.5],['BC (cm)',5,5,8,.5]],['A=(0,0)','B=(@0,0)','s=Segment(A,B)','a=Circle(A,@1)','b=Circle(B,@2)'],[-8,17,-9,9],['C=Intersect(a,b,1)','p=Polygon(A,B,C)']));
  if(t.includes('this line'))return one(model('Perpendicular bisector',[['Compass radius',5,4.3,7,.1]],['A=(0,0)','B=(247/30,39/30)','s=Segment(A,B)','a=Circle(A,@0)','b=Circle(B,@0)'],[-4,12,-6,7],['g=PerpendicularBisector(A,B)']));
  if(t.includes('this angle'))return one(model('Angle bisector',[['Compass radius',4,1,6,.1]],['A=(0,0)','B=(246/30,39/30)','C=(176/30,-98/30)','a=Segment(A,B)','b=Segment(A,C)','c=Circle(A,@0)'],[-3,10,-5,4],['g=AngleBisector(C,A,B)']));
 }
 if(code==='11-28'&&n===13&&t.includes('Find angle r'))return one(model('Diameter and opposite angles',[['Inscribed angle (°)',28,10,70,1]],['O=(0,0)','A=(-4,0)','C=(4,0)','B=Rotate(A,2*@0°,O)','D=Rotate(B,(90-@0)°,O)','c=Circle(O,4)','p=Polygon(A,B,D,C)','s=Segment(B,C)'],[-6,6,-5,5],[],[['r (°)','90-@0'],['s (°)','90+@0']]));
 return [];
}
