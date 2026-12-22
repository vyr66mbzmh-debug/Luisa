import {worksheetTriangle} from './worksheet-triangles.js';
import {study} from './studies.js';
function measured(t){
 const m=t.match(/(?:sides?|side lengths?|lengths?)\s*(?:of a triangle (?:are|have lengths)|measure|of|are)?\s*(\d+(?:\.\d+)?)\s*(cm|mm|m|km)?\s*(?:and|,)\s*(\d+(?:\.\d+)?)\s*(?:cm|mm|km|m)?\s*(?:,?\s*(?:and|,)\s*(\d+(?:\.\d+)?)|(?:and )?(?:enclos\w*|with|the included|\. the included)\s*(?:an |a |the )?(?:included )?angle (?:of |is )?(\d+(?:\.\d+)?)°)/i);
 if(m){
  if(m[5]&&Math.max(+m[1],+m[3],+m[5])>=180)return;
  const a=+m[1],b=+m[3],c=+(m[4]||m[5]);
  if(!a||!b||!c||m[4]&&(Math.abs(a-b)>=c||a+b<=c))return;
  return [m[4]?'SSS':'SAS',m[2]||'units',a,b,c];
 }
 const hypot=t.match(/hypotenuse (?:is )?(\d+(?:\.\d+)?).*?(opposite|adjacent).*? (\d+(?:\.\d+)?)\b/i);
 if(hypot&&+hypot[3]<+hypot[1]&&!t.includes('°'))return [hypot[2]==='opposite'?'OH':'AH','units',+hypot[3],+hypot[1]];
 const hypAngle=t.match(/hypotenuse (?:is )?(\d+(?:\.\d+)?).*?(\d+(?:\.\d+)?)°/i);
 if(hypAngle&&+hypAngle[2]<90)return ['HT','units',+hypAngle[1],+hypAngle[2]];
 const legs=t.match(/(?:legs|adjacent and opposite to \\theta are) (\d+(?:\.\d+)?) and (\d+(?:\.\d+)?)/i);
 if(legs)return ['AO','units',+legs[1],+legs[2]];
 if(t.includes('21 metre building')&&t.includes('70°'))return ['OT','m',21,70];
 if(t.includes('3 miles east and then 4 miles south'))return ['AO','miles',3,4];
 if(t.includes('area 42cm')&&t.includes('GH is 11cm')&&t.includes('99°'))return ['area','cm',11,99,42];
}
export function shapes(text,label){
 const t=text.split('<svg')[0].replace(/\\(?:left|right|,|!|;|:| )|[$~]/g,'').replace(/\^\{?\\circ\}?/g,'°');
 const triangle=measured(t);
 if(triangle){
  const m=worksheetTriangle('',0,triangle);
  if(m)return [{...m,label}];
 }
 const pair=t.match(/BC=(\d+), AC=(\d+) and \\angle ACB=(\d+)°/);
 const pair2=t.match(/BC=(\d+), \\angle A=(\d+)° and \\angle B=(\d+)°/);
 const pair3=t.match(/BC=(\d+), AC=(\d+) and \\angle A=(\d+)°/);
 if(pair||pair2||pair3){
  const [a,b,c]=(pair||pair2||pair3).slice(1).map(Number);
  const params=pair?[['BC',a,.5,2*a,.1],['AC',b,.5,2*b,.1],['Angle C (°)',c,1,179,1]]:
   pair2?[['BC',a,.5,2*a,.1],['Angle A (°)',b,1,b+20,1],['Angle B (°)',c,1,c+20,1]]:
    [['BC',a,a,2*a,.1],['AC',b,.1,b,.1],['Angle A (°)',c,1,89,1]];
  const theta=pair?'@2*pi/180':pair2?'pi-(@1+@2)*pi/180':'pi-@2*pi/180-asin(@1*sin(@2*pi/180)/@0)';
  const side=pair2?'(@0*sin(@2*pi/180)/sin(@1*pi/180))':'@1';
  const w=Math.max(a,pair2?a*2:b);
  return [{kind:'construction',label,desc:'Triangle ABC',params,bounds:[-.5*w,w*1.5,-.2*w,1.3*w],
   commands:['C=(0,0)','B=(@0,0)','A=('+side+'*cos('+theta+'),'+side+'*sin('+theta+'))','p=Polygon(A,B,C)'],
   readouts:[['AB','Distance(A,B)'],['AC','Distance(A,C)'],['Angle B (°)','Angle(A,B,C)*180/pi'],['Area','Area(p)']],note:'Compare each angle with its opposite side.'}];
 }
 const bearing=t.match(/sails (\d+(?:\.\d+)?) miles on a bearing of (\d+)°/i);
 if(bearing)return [{label,...study('bearing',[+bearing[2],+bearing[1]])}];
 return [];
}
