import {study} from './studies.js';
export function circleQuestions(raw,label,code){
 const t=raw.split('<svg')[0].replace(/[$]/g,'').replace(/\^\{?\\circ\}?/g,'°');
 const g=(desc,params,commands,features,readouts,bounds=[-8,8,-6,6])=>[{kind:'construction',label,desc,params,commands,features,readouts,bounds,note:'Move a given or a trial value and predict which measures will change.'}];
 const rim=['O=(0,0)','c=Circle(O,4)'];
 const radius=t.match(/circle of radius (\d+) cm\. Angle ACB is (\d+)°/);
 if(radius){
  const [r,a]=radius.slice(1).map(Number),z=1.3*r;
  return g('Minor arc and sector',[['Radius (cm)',r,1,2*r,.1],['Angle ACB (°)',a,1,89,1]],
   ['O=(0,0)','c=Circle(O,@0)','A=(@0,0)','B=Rotate(A,2*@1°,O)','C=(-@0,0)','a=Segment(A,C)','b=Segment(B,C)'],
   ['s=CircularSector(O,A,B)'],[['Angle AOB (°)','2*@1'],['Arc length ÷ π','@0*@1/90'],['Area ÷ π','@0^2*@1/180']],[-z,z,-z,z]);
 }
 if(t.includes('diameter 28cm')||t.includes('radius 28cm')||t.includes('semicircle of diameter 10')){
  const half=t.includes('semicircle'),d=t.includes('diameter'),r=d?'@0/2':'@0',w=half?7:d?18:35;
  return g(half?'Semicircle':'Circumference',[[d?'Diameter (cm)':'Radius (cm)',half?10:28,1,50,1]],
   ['O=(0,0)','A=('+r+',0)','B=(-'+r+',0)','s=Segment(A,B)',half?'c=Semicircle(A,B)':'c=Circle(O,A)'],[],
   half?[['Area','pi*(@0/2)^2/2']]:[['Circumference','2*pi*'+r]],[-w,w,-w,w]);
 }
 if(t.includes('Big Ben')&&t.includes('9 feet'))return g('Travel of the hour hand',[['Length (ft)',9,1,15,.1],['Hours',2,0,12,.1]],
  ['O=(0,0)','A=(0,@0)','B=Rotate(A,-@1*30°,O)','s=Segment(O,A)','t=Segment(O,B)','c=Circle(O,A)'],['u=CircularArc(O,B,A)'],[['Arc length (ft)','pi*@0*@1/6']],[-11,11,-11,11]);
 if(t.includes('sector has an angle of 144'))return g('Fraction of a turn',[['Central angle (°)',144,1,359,1]],[...rim,'A=(4,0)','B=Rotate(A,@0°,O)','s=CircularSector(O,A,B)'],[],[['Numerator','@0/GCD(@0,360)'],['Denominator','360/GCD(@0,360)']]);
 if(!/^fm-11-2[89]$/.test(code))return [];
 const diameter=t.match(/(BAC|ABC)=(\d+)°/);
 if(diameter&&t.includes('diameter')||t.includes('32° with AB')){
  const atB=diameter?.[1]==='ABC'&&!t.includes('32° with AB');
  return g('Angle at the circumference',[[atB?'ABC (°)':'BAC (°)',t.includes('32° with AB')?32:+diameter[2],1,89,1]],
   [...rim,'A=(-4,0)','B=(4,0)',atB?'C=Rotate(A,-2*@0°,O)':'C=Rotate(B,2*@0°,O)','p=Polygon(A,B,C)'],
   ['s=Segment(C,O)'],[[atB?'BAC (°)':'ABC (°)','90-@0'],['ACB (°)','Angle(A,C,B)*180/pi']]);
 }
 if(t.includes('tangents PA and PB')||t.includes('PA and PB are tangents'))return g('Two tangents',[['Distance OP',7,4.1,10,.1]],
  [...rim,'P=(@0,0)','A=(16/@0,sqrt(16-(16/@0)^2))','B=(16/@0,-y(A))','s=Segment(P,A)','t=Segment(P,B)'],
  ['u=Segment(O,A)','v=Segment(O,B)','w=Segment(O,P)'],[['PA','Distance(P,A)'],['PB','Distance(P,B)'],['APO (°)','Angle(A,P,O)*180/pi'],['OPB (°)','Angle(O,P,B)*180/pi']],[-6,11,-6,6]);
 if(t.includes('midpoint M'))return g('Bisect a chord',[['Height above O',2,.1,3.9,.1]],
  [...rim,'A=(-sqrt(16-@0^2),@0)','B=(-x(A),@0)','s=Segment(A,B)','M=Midpoint(A,B)'],['u=Segment(O,M)'],[['Angle AMO (°)','Angle(A,M,O)*180/pi']]);
 if(t.includes('minor arc AB has central angle'))return g('Point on the minor arc',[['Angle AOB (°)',128,20,179,1]],[...rim,'A=(4,0)','B=Rotate(A,@0°,O)','C=Rotate(A,@0°/2,O)','u=Segment(A,C)','v=Segment(B,C)'],['s=Segment(O,A)','t=Segment(O,B)'],[['Angle ACB (°)','(360-@0)/2']]);
 if(t.includes('3x+5°'))return g('Opposite angles',[['Trial x',20,1,50,1]],[...rim,'A=(4,0)','C=Rotate(A,(6*@0+10)°,O)','B=Rotate(A,(3*@0+185)°,O)','D=Rotate(A,(3*@0+5)°,O)','p=Polygon(A,B,C,D)'],
  [],[['ABC (°)','3*@0+5'],['ADC on circle (°)','180-(3*@0+5)'],['Required ADC (°)','@0+15']]);
 if(t.includes('semicircle is right'))return [{kind:'circle',label,type:'diameter',value:45,desc:'Angle on a diameter'}];
 if(t.includes('same chord')||t.includes('ACB=38'))return [{kind:'circle',label,type:'same',value:t.includes('38')?38:45,derived:true,desc:'Angles in the same segment'}];
 if(t.includes('cyclic'))return [{kind:'circle',label,type:'cyclic',value:t.includes('118')?118:65,derived:true,desc:'Opposite angles'}];
 if(t.includes('112°')||t.includes('ACB=46'))return [{kind:'circle',label,type:'centre',value:t.includes('112')?112:92,derived:t.includes('ACB'),desc:'Angle at the centre'}];
 return [];
}
