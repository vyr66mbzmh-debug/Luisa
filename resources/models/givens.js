import {study} from './studies.js';
import {algebraModels} from './source-algebra.js';
const tri=(label,a,b,angle,extra={})=>({kind:'triangle',label,desc:'Included angle',sides:[a,b,angle],...extra});
function bearings(label,l,a,m,b,letters){
 const [x,y,z]=letters,w=l+m;
 return {kind:'construction',label,desc:'Two bearings',bounds:[-w*.35,w*1.3,-w*.5,w*.75],
  params:[[x+y,l,l/3,l*1.6,.1],['First bearing (°)',a,0,360,1],[y+z,m,m/3,m*1.6,.1],['Second bearing (°)',b,0,360,1]],
  commands:[x+'=(0,0)',y+'=(@0*sin(@1*pi/180),@0*cos(@1*pi/180))',z+'=(x('+y+')+@2*sin(@3*pi/180),y('+y+')+@2*cos(@3*pi/180))',
   'u=Segment('+x+','+y+')','v=Segment('+y+','+z+')','k=Ray('+x+',(0,1))','l=Ray('+y+',(x('+y+'),y('+y+')+1))'],
  features:['w=Segment('+x+','+z+')'],readouts:[[x+z,'Distance('+x+','+z+')']],note:'Bearings are measured clockwise from north.'};
}
function sine(label,side,a,b){
 const w=side*1.2;
 return {kind:'construction',label,desc:'Sine rule',bounds:[-w*.35,w*1.25,-.15*w,w],
  params:[['Side AC',side,side/2,side*1.2,.1],['Angle BAC (°)',a,5,Math.min(175-b,a+10),1],['Angle ABC (°)',b,b-10,b+10,1]],
  commands:['A=(0,0)','C=(@0*cos(@1*pi/180),@0*sin(@1*pi/180))','B=(@0*sin((@1+@2)*pi/180)/sin(@2*pi/180),0)','p=Polygon(A,B,C)'],
  readouts:[['BC','Distance(B,C)']],note:'Compare each side with the angle opposite it.'};
}
export function namedGivens(ig,label,source){
 const {code,s}=ig,n=s.page,d=s.d,title=d?.title;
 const text=String(source).split('<svg')[0].replace(/[$]/g,'').replace(/\\circ/g,'°').replace(/\^°/g,'°');
 const pair=label==='I do'||label==='We do',first=label==='I do';
 if(code==='11-9'){
  if(n===13&&text.startsWith('1.'))return [tri(label,8,23,121)];
  if(n===13&&text.startsWith('2.'))return [{...sine(label,77,30,122),desc:'(a) Length w'},
   {kind:'construction',label,desc:'(b) Angle t',params:[['Known side',76,70,90,1],['Opposite t',40,20,55,1],['Known angle (°)',122,100,140,1]],bounds:[-55,70,-10,75],
    commands:['A=(0,0)','B=(@1,0)','r=Ray(A,Rotate(B,@2°,A))','c=Circle(B,@0)'],features:['C=Intersect(r,c,1)','p=Polygon(A,B,C)'],readouts:[['Angle t (°)','asin(@1*sin(@2°)/@0)*180/pi']]}];
  if(n===13&&text.startsWith('5.'))return [tri(label,22,23,9,{angleUnknown:true,desc:'Three sides'})];
  if(n===13&&text.startsWith('6.'))return [{kind:'construction',label,desc:'Bearings from R',params:[['RS bearing (°)',88,82,91,1],['RT bearing (°)',101,95,103,1],['RT',28,24,29,1],['ST',11,11,15,1]],bounds:[-5,45,-18,18],commands:['R=(0,0)','T=(@2*sin(@1°),@2*cos(@1°))','u=Ray(R,(sin(@0°),cos(@0°)))','s=Segment(R,T)','c=Circle(T,@3)'],features:['S=Intersect(u,c,1)','g=Segment(S,T)'],readouts:[['Angle at R','@1-@0'],['Obtuse angle at S','180-asin(@2*sin((@1-@0)°)/@3)*180/pi']]}];
  if(n===14&&text.startsWith('1.'))return [{kind:'solid',name:'Cuboid',dims:[17,5,8],diagonal:true,label,desc:'Diagonal AH'}];
  if(n===14&&text.startsWith('4.'))return [{kind:'solid',name:'Pyramid',dims:[16,10,15],diagonal:true,label,desc:'Pyramid PT'}];
  if(n===14&&text.startsWith('8.'))return [{kind:'construction',label,desc:'Angle BXC',params:[['AB (ft)',7,6,8,.1],['BC (ft)',1,.1,2,.1],['AX (ft)',15,14,16,.1],['BX (ft)',13,12,14,.1]],commands:['A=(0,0)','B=(@0,0)','C=(@0+@1,0)','X=((@0^2+@2^2-@3^2)/(2*@0),sqrt(@2^2-((@0^2+@2^2-@3^2)/(2*@0))^2))','p=Polygon(A,C,X)','s=Segment(B,X)'],bounds:[-4,18,-1,16],readouts:[['CX','Distance(C,X)'],['Angle BXC (°)','Angle(B,X,C)*180/pi']]}];
  if(n===14&&text.startsWith('7.'))return [{kind:'construction',label,desc:'Plan of the field',params:[['Known distance (m)',40,20,70,1],['First elevation (°)',13,5,20,1],['Second elevation (°)',19,12,35,1]],commands:['C=(0,0)','A=(@0,0)','B=(0,@0*tan(@1°)/tan(@2°))','p=Polygon(A,B,C)'],bounds:[-10,60,-5,45],readouts:[['Height (m)','@0*tan(@1°)'],['BC (m)','Distance(B,C)'],['AB (m)','Distance(A,B)']]}];
  if(pair&&n===11&&first)return [{kind:'solid',name:'Cuboid',dims:[104,672,153,'ft'],diagonal:true,label,desc:'Field and mast',mast:true}];
  const included=text.match(/(?:two sides measure|sides)\s*([\d.]+)\s*(?:and|,)\s*([\d.]+).*?included angle(?: of)?\s*([\d.]+)°/i);
  if(included)return [tri(label,...included.slice(1).map(Number))];
  if(title==='Open a pair of compasses')return [tri(label,6,8,60)];
  if(title==='Read the hinge backwards')return [tri(label,6,8,Math.sqrt(52),{angleUnknown:true,desc:'Three sides'})];
  if(title==='Stretch a triangle sideways')return [tri(label,8,5,parseFloat(d.rows[0][0].replace('$','')))];
  if(title==='Area and mixed problems')return [30,150].map(a=>tri(label,4,7,a,{desc:'Included angle '+a+'°'}));
  if(title==='Bearings')return [bearings(label,1,65,1,140,'ABC')];
  if(title==='Angles in three dimensions')return [{label,kind:'solid',name:'Cuboid',dims:[6,8,5],desc:'Space diagonal'}];
  if(pair){
   if(n===1||n===2)return [first?tri(label,19,14,23):tri(label,13,14,62)];
   if(n===4||n===5)return [first?sine(label,19,20,110):sine(label,13,44,61)];
   if(n===7)return [first?tri(label,10,6,99):tri(label,7,8,117)];
   if(n===9)return [first?bearings(label,20,60,17,132,'DEF'):bearings(label,12,80,15,135,'PQR')];
   if((n===10||n===11)&&!first)return [{label,kind:'solid',name:'Cuboid',dims:[12,16,11],diagonal:true,desc:'Space diagonal'}];
  }
 }
 if(code==='9-11'&&source.startsWith('<svg')&&n===7)return [tri(label,6,7,90)];
 if(code==='9-11'&&source.startsWith('<svg')&&n===8)return [tri(label,15,15,24,{angleUnknown:true,desc:'Isosceles triangle'})];
 const bag=text.match(/(\d+)\s+red(?:s| counters)?\s+and\s+(\d+)\s+green/i);
 if(bag)return [{label,...study('bag',[+bag[1],+bag[2],/with replacement/i.test(text)?1:0])}];
 return [];
}
export function exactOptions(text,label,previous){
 const found=previous.filter(m=>m.route!=='Teaching example');
 const parsed=algebraModels(text,label);
 if(parsed.length&&(!found.length||parsed.some(m=>m.kind==='construction')||/\\frac\{[^}]*x[^}]*\}\{[^}]*x/.test(text)))return parsed;
 return found;
}
