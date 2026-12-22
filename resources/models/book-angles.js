import {model,geometry} from './book-geometry.js';

const polar=(r,a)=>'('+r+')*cos(('+a+')*pi/180),('+r+')*sin(('+a+')*pi/180)';
const next=(p,r,a)=>p+'+('+polar(r,a)+')';
const edge=(a,b)=>'side'+a+b+'=Segment('+a+','+b+')';
function edges(...paths){
 return paths.flatMap(p=>Array.from(p.slice(1),(v,i)=>edge(p[i],v)));
}
const deg=(label,v,lo,hi)=>[label+' (°)',v,lo,hi,1];
function sketch(desc,params,bounds,commands,features=[],note=''){
 return model(desc,params,bounds,commands,features,note);
}
function regular(vertices,heading,sign=1,len='@0'){
 const step=360/vertices.length*sign;
 const draw=[];
 for(let i=2;i<vertices.length;i++)draw.push(vertices[i]+'='+next(vertices[i-1],len,heading+(i-1)*step));
 return [...draw,...edges(vertices.slice(1)+vertices[0])];
}
const side=['Side length',1,.7,1.2,.05];
// Choose a common incircle where lengths are unspecified. Each vertex
// bisector then has length r / sin(interior angle / 2).
function polygon(angles,names,first,readout,form,change){
 let direction=String(first);
 const commands=angles.map((a,i)=>{
  const r='1/sin(('+a+')*pi/360)';
  const vertex=names[i]+'=('+polar(r,direction)+')';
  direction+='-180+(('+a+')+('+angles[(i+1)%angles.length]+'))/2';
  return vertex;
 });
 commands.push(...edges(names+names[0]));
 const features=Array.from(names.slice(2,-1),v=>edge(names[0],v));
 return {...sketch('Interior angles',[change],[-2,2,-1.7,1.7],commands,features,
  'The side lengths are free. Reveal the triangles to compare the angle sum.'),readouts:[[readout,form]]};
}
function joined(n){
 const fixed=['A=(0,0)','B=(@0,0)','s=Segment(A,B)'];
 const vertical=['A=(0,@0)','B=(0,0)','s=Segment(A,B)'];
 const desc='Joined polygons';
 switch(n){
 case 6:return sketch('Regular pentagon',[deg('AEF',96,80,119)],[-1,2,-2,1.6],[
  'E=(1,0)','A=(0,0)',edge('A','E'),...regular('EABCD',180,1,1),'F='+next('E',1,'180-@0'),edge('E','F')],['mark=Angle(D,E,F)']);
 case 10:return sketch(desc,[deg('HDE',112,108,117)],[-3,2.5,-1.4,2.6],[
  'D=(0,1)','H=(0,0)',edge('D','H'),...regular('DHIJKABC',-90,-1,1),
  'E='+next('D',1,'@0-90'),'G='+next('H',1,'90-(540-@0-102-96)/2'),
  'F=Intersect(Line(E,'+next('E',1,'@0-90-78')+'),Line(G,'+next('G',1,'270-(540-@0-102-96)')+'))',
  ...edges('DEFGH')],['mark=Angle(I,H,G)']);
 case 12:return sketch(desc,[deg('EDC',84,74,94)],[-1.3,2.3,-.4,2.9],[
  'A=(0,0)','B=(1,0)',edge('A','B'),...regular('ABFGHIJK',0,1,1),
  'E='+next('A',1,'(540-224-@0)/2'),'C=(1-x(E),y(E))','D=(0.5,y(E)+(0.5-x(E))/tan(@0*pi/360))',
  ...edges('AEDCB')],['mark=Angle(E,A,K)']);
 case 13:return sketch(desc,[side],[-2.3,2.6,-1.9,2.1],[
  'C=(0,@0)','D=(0,0)',edge('C','D'),...regular('CDEAB',-90,-1),...regular('DCFGHI',90,-1),
  'J=Intersect(Line(A,E),Line(H,I))',...edges('EJI')],['mark=Angle(I,J,E)']);
 case 14:return sketch(desc,[side],[-2.2,3.4,-1.4,2.5],[...vertical,...regular('ABCDE',-90,-1),
  ...regular('ABFGHIJK',-90),edge('C','F')],['mark=Angle(F,C,B)']);
 case 15:{
  // AC and BC meet on the perpendicular bisector of AB. The two equal
  // pentagon sides are shorter than the octagon side.
  const s='@0/(2*cos(27*pi/180))';
  return sketch('Two regular pentagons',[side],[-1.4,2.7,-.6,3.3],[
   'A=(0,0)','B=('+polar('@0',135)+')',edge('A','B'),...regular('ABDEFGHI',135,-1),
   'J=('+s+',0)',edge('A','J'),...regular('AJKLC',0,1,s),'M='+next('B',s,90),
   'N='+next('M',s,18),'P='+next('N',s,-54),...edges('BMNPCB')],['mark=Angle(B,C,A)']);
 }
 case 16:return sketch('Triangle inside a hexagon',[['AB (cm)',5],['BP (cm)',2]],[-4.5,9,-2,11],[
  'B=(0,0)','A=(@0,0)',edge('A','B'),...regular('BAFEDC',0),'P=(0,@1)',...edges('BPA')],['mark=Angle(F,A,P)']);
 case 18:return sketch(desc,[side],[-1.4,2.5,-.4,3.2],[...fixed,...regular('ABCDEFGH',0),...regular('ABIJK',0),
  edge('I','C')],['mark=Angle(B,I,C)']);
 case 19:return sketch('Regular decagon',[side],[-2.6,2.6,-2.5,2.5],[
  'A=(0,@0/(2*sin(pi/10)))','B='+next('A','@0',-18),edge('A','B'),...regular('ABCDEFGHIJ',-18,-1),
  ...edges('GAD')],['leftMark=Angle(J,A,G)','rightMark=Angle(G,A,D)']);
 }
}
export function angles(n){
 switch(n){
 case 1:return {...sketch('Regular polygon',[['Trial number of sides',6,3,36,1]],[-1.4,1.4,-1.4,1.4],
  ['A=(1,0)','B=('+polar(1,'360/@0')+')','shape=Polygon(A,B,@0)'],[],
  'Compare the interior angle with the printed 162°.'),readouts:[['Interior angle (°)','180-360/@0']]};
 case 2:case 5:{
  const a=n===2?'4*@0+10':'3*@0+10',b=n===2?'@0+20':'@0+52';
  const l=n===2?'R':'Q',top=n===2?'T':'R';
  const d='5*sin(('+b+')*pi/180)/sin(('+a+'+'+b+')*pi/180)';
  return {...sketch(n===2?'Triangle PRT':'Isosceles condition',[['Trial x',15,5,n===2?27:24,.5]],[-9,9,-1,13],[
   'P=(0,0)',l+'=(5,0)',top+'=('+polar(d,a)+')',...edges('P'+l+top+'P')],[],
   n===2?'Vary x to make the top angle 30°.':'Vary x until the sides RP and RQ are equal.'),
   readouts:[['Angle at '+top+' (°)','180-('+a+')-('+b+')'],['Base angles differ by (°)','abs(('+a+')-('+b+'))']]};
 }
 case 3:return polygon([86,'@0',140,105,'(720-331-@0)/2','(720-331-@0)/2'],'ABCDEF',175,'y (°)','(720-331-@0)/2',deg('ABC',123,112,135));
 case 4:return polygon([90,'540-90-@0-67-135','@0',67,135],'ABCDE',225,'x (°)','540-90-@0-67-135',deg('Top angle',119,110,130));
 case 7:return polygon(['@0',150,168,134,125,'1440-@0-2*(150+168+134+125)',125,134,168,150],
  'ABCDEFGHIJ',90,'Reflex x (°)','360-(1440-@0-2*(150+168+134+125))',deg('Top angle',148,132,160));
 case 8:return {...sketch('Angles on straight lines',[['Trial x',4,3,6,.05]],[-8,6,-4,6],[
  'B=(-6,3)','C=(0,3)','D=(5,3)','F='+next('C',4,'180+4*@0+15'),
  'A='+next('F',4,'24*@0+60'),'E='+next('F',7,'24*@0+240'),...edges('BD','AE','CF')],[],
  'Test when both marked angles at C fit on BCD. Then compare the directions of the two lines.'),
  readouts:[['Total at C (°)','4*@0+15+30*@0-5'],['AFC (°)','20*@0+45']]};
 case 9:return sketch('Parallelogram and isosceles triangle',[deg('BCD',58,42,75)],[-1,9,-5,4],[
  'C=(0,0)','D=(5,0)','B=('+polar(4,'-@0')+')','A='+next('D',4,'-@0'),
  'E='+next('D',2.5,'180-@0'),'F=(7.5,0)',...edges('CBADFC','DEF')],['mark=Angle(D,E,F)']);
 case 11:return sketch('Parallel lines',[deg('DEG',38,33,47),deg('GEB',65,62,72)],[-6,6,-1,7],[
  'E=(0,0)','D=(-5,0)','F=(5,0)','B=('+polar(5,'180-@0-@1')+')',
  'G=('+polar('10*cos(@1*pi/180)','180-@0')+')','A=(-5,y(B))','C=(5,y(B))',...edges('AC','DF','BGEB')],['mark=Angle(A,B,G)']);
 case 17:return geometry('B13-2-04');
 case 20:return {...sketch('Congruent isosceles triangles',[deg('Base angle',66,50,80)],[-1.8,2.8,-1.6,1.6],[
  'B=(0,0)','E=(1,0)','A=('+polar(1,'90+@0')+')','C=(x(A),-y(A))','D=(1-x(A),y(A))','F=(x(D),-y(D))',
  'leftTriangle=Polygon(A,B,C)','rightTriangle=Polygon(D,E,F)',edge('B','E'),
  'edgeX=Segment(A,'+next('A',1,'2*@0')+')','edgeY=Segment(C,'+next('C',1,'-2*@0')+')'],[],
  'Use the equal base angles and compare the turns at B and E.'),readouts:[['Polygon angle (°)','90+@0']]};
 case 21:return sketch('Hexagon with parallel sides',[deg('FAB',96,91,100)],[-2,12,-1,6],[
  'A=(0,0)','B=(8,0)','C='+next('B',3,36),'D='+next('C',5,174),'F=('+polar(4,'@0')+')',
  'E=Intersect(Line(D,'+next('D',1,36)+'),Line(F,'+next('F',1,'@0-180+50')+'))',...edges('ABCDEFA')],
  ['mark=Angle(D,E,F)']);
 case 22:{
  const turn='180-@0-@1';
  return {...sketch('Five consecutive sides',[deg('RSC',128,125,131),deg('UCV',32,29,35)],[-11,16,-4,9],[
   'C=(0,0)','D=(5,0)','B=('+polar(5,'180-('+turn+')')+')','A='+next('B',5,'180-2*('+turn+')'),
   'E='+next('D',5,turn),'F='+next('E',5,'2*('+turn+')'),
   'S=('+polar(3,'@0')+')','U=(-x(S),-y(S))','V=('+polar(4,'-('+turn+')')+')',
   'R=Intersect(Line(A,B),Line(S,S+(1,0)))','T=Intersect(Line(E,F),Line(S,S+(1,0)))',...edges('ABCDEF','RT','SU','CV')],[],
   'Compare the angles on the straight lines. Only whole numbers of sides close a regular polygon.'),
   readouts:[['Exterior angle (°)',turn]]};
 }
 default:return joined(n);
 }
}

export function sectors(n){
 // In the complement questions the dimension marks the unshaded angle.
 const specs=n===1?[
  [6,70],[20,140,'mm'],[1.2,45,'m'],[9,215],[2.1,18,'m'],[15,75],[40,110,'mm'],[.9,256,'m'],[7.5,108],
  [6,82,'cm',150],[12,76],[14,70],[15,130,'m'],[48,15]
 ]:[
  [8,100],[6,70],[40,120,'mm'],[1.2,45,'m'],[12.5,23],[7.5,108],[10,195],[25,305,'mm'],[6,82,'cm',150],
  [2.6,256,'m',218],[7,60],[24,52,'cm',-90],[.85,150,'m'],[4.2,195,'m']
 ];
 return specs.map(([radius,angle,unit='cm',start=0],i)=>{
  const params=[['Radius ('+unit+')',radius,radius*.7,radius*1.3,radius/100],deg('Marked angle',angle,1,359)];
  const a=start>0?'(360-@1)':'@1',b=start+'+'+a;
  const commands=['O=(0,0)','A=('+polar('@0',start)+')','B=('+polar('@0',b)+')','partA=CircularSector(O,A,B)'];
  let label,quantity;
  const arc='pi*@0*'+a+'/180',area='pi*@0^2*'+a+'/360',perimeter=arc+'+2*@0';
  if(n===2){quantity=area;label='Area ('+unit+'²)';}
  else if(i<5){quantity=arc;label='Arc ('+unit+')';}
  else {quantity=perimeter;label='Perimeter ('+unit+')';}
  if(i===10&&n===1||i===11&&n===2){
   params.push(['Rectangle side (cm)',n===1?11:20]);
   params[1][3]=180;
   commands.push(n===1?'partB=Polygon(O,A,(@0,-@2),(0,-@2))':'partB=Polygon(O,A,(-@2,-@0),(-@2,0))');
   quantity+=n===1?'+2*@2':'+@0*@2';
  }else if(i===11&&n===1||i===10&&n===2){
   params.push(deg('Other angle',n===1?75:65,1,150));
   params[1][3]=150;
   commands.push('C='+next('A','@0','180+@2'),'partB=CircularSector(A,O,C)');
   quantity+=n===1?'+pi*@0*@2/180':'+pi*@0^2*@2/360';
  }else if(i===12){
   params.push(n===1?['Cost per metre',18.99,15,25,.01]:['Cost per m²',82.50,70,90,.5]);
   quantity='('+quantity+')*@2';label='Cost (£)';
  }else if(i===13){
   params.push(n===1?['Cycle (seconds)',2,1,5,.1]:['Depth (m)',1.8,1,3,.1]);
   quantity=n===1?arc+'*2*60/@2':area+'*@2*1000';label=n===1?'Distance (cm)':'Capacity (litres)';
  }
  const size=1.45*radius;
  return {...sketch('('+String.fromCharCode(97+i)+') '+label,params,[-size,size,-size,size],commands,[],
   start>0?'The marked angle is outside the shaded sector.':''),readouts:[[label,quantity]]};
 });
}
