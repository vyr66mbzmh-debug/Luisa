const base=['A=(0,0)','B=(@0,0)','s=Segment(A,B)'];
const len=(s,x)=>[s,x,.1,x*2,.1];
export function loci(text,label){
 const t=text.split('<svg')[0].replace(/[$]|\\,|\s+(?==)|(?<==)\s+/g,'').replace(/\^\{?\\circ\}?/g,'°');
 const draw=(desc,params,commands,features=[],readouts=[],bounds=[-5,15,-6,9])=>[{kind:'construction',label,desc,params,commands,features,readouts,bounds,note:'Move a given length or angle and check where the arcs and rays meet.'}];
 if(t.includes('same distance from A as from C')&&t.includes('AB=50m'))return draw('Trees · 1 cm represents 10 m',[len('AB (m)',50),len('BC (m)',70),len('AC (m)',80),len('Distance from B (m)',30)],
  ['A=(0,0)','B=(@0/10,0)','u=Circle(A,@2/10)','v=Circle(B,@1/10)','C=Intersect(u,v,1)','p=Polygon(A,B,C)'],
  ['b=PerpendicularBisector(A,C)','c=Circle(B,@3/10)','X=Intersect(b,c,1)','Y=Intersect(b,c,2)'],[],[-8,14,-10,10]);
 const gates=t.match(/1 cm (?:represents|for) (\d+) m.*?(\d+) m apart.*?within (\d+) m/i);
 if(gates)return draw('Gates on the plan',[len('Metres per cm',+gates[1]),len('Separation (m)',+gates[2]),len('Radius (m)',+gates[3])],
  ['A=(0,0)','B=(@1/@0,0)','s=Segment(A,B)','u=Circle(A,@2/@0)','v=Circle(B,@2/@0)'],
  ['w: (x^2+y^2<=(@2/@0)^2)||((x-@1/@0)^2+y^2<=(@2/@0)^2)'],[['Radius on plan (cm)','@2/@0']],[-4,8,-4,4]);
 if(t.includes('rhombus')&&/diagonal/.test(t))return draw('Equal sides',[len('Diagonal',t.includes('7cm')?7:6),len(t.includes('4cm')?'Side':'Trial side',4)],[...base,'u=Circle(A,@1)','v=Circle(B,@1)'],
  ['C=Intersect(u,v,1)','D=Intersect(u,v,2)','p=Polygon(A,C,B,D)','d=Segment(C,D)'],[['Other diagonal','Distance(C,D)']]);
 if(t.includes('15°')||t.includes('equilateral triangle and halv'))return draw('Bisect twice',[len('Base',6)],[...base,'u=Circle(A,@0)','v=Circle(B,@0)','C=(@0/2,@0*sqrt(3)/2)','r=Ray(A,C)'],
  ['D=Midpoint(B,C)','d=Ray(A,D)','E=Rotate(B,15°,A)','e=Ray(A,E)'],[['Angle (°)','Angle(B,A,E)*180/pi']]);
 const sss=t.match(/AB=(\d+) cm, AC=(\d+) cm and BC=(\d+) cm/);
 if(sss||t.includes('3, 4 and 8')||t.includes('base of 6 cm. Draw arcs')){
  const [a,b,c]=sss?sss.slice(1).map(Number):t.includes('3, 4 and 8')?[8,3,4]:[6,4,4];
  const model=draw('Do the arcs meet?',[len('AB',a),len('AC',b),len(sss||a===8?'BC':'Trial radius',c)],[...base,'u=Circle(A,@1)','v=Circle(B,@2)'],
   ['C=Intersect(u,v,1)','D=Intersect(u,v,2)','p=Polygon(A,B,C)'],[['AC + BC','@1+@2'],['AB','@0']]);
  return model;
 }
 if(/JGH=33|CAB=30|AB=10 and a ray/.test(t)){
  const [A,B,C]=t.includes('JGH')?'GHJ':'ABC';
  const a=A==='G'?7:t.includes('AB=10')?10:6,b=a===10?6:4;
  return draw('Two possible triangles',[len(A+B,a),len(a===10?'Trial radius':B+C,b),[A+' (°)',A==='G'?33:30,1,89,1]],
   [A+'=(0,0)',B+'=(@0,0)','s=Segment('+A+','+B+')','u=Circle('+B+',@1)','r=Ray('+A+',Rotate('+B+',@2°,'+A+'))'],
   [1,2].flatMap(i=>[C+'_'+i+'=Intersect(r,u,'+i+')','t_'+i+'=Segment('+B+','+C+'_'+i+')']),[1,2].map(i=>[A+C+' ('+i+')','Distance('+A+','+C+'_'+i+')']));
 }
 if(t.includes('DE=8cm')&&t.includes('FED=99'))return draw('Two angles and a base',[len('DE',8),['D (°)',11,1,60,1],['E (°)',99,70,110,1]],
  ['D=(0,0)','E=(@0,0)','s=Segment(D,E)','u=Ray(D,Rotate(E,@1°,D))','v=Ray(E,Rotate(D,-@2°,E))'],['F=Intersect(u,v)','p=Polygon(D,E,F)'],[['DF','Distance(D,F)'],['EF','Distance(E,F)']]);
 if(t.includes('BAC=20')&&t.includes('AB=8cm'))return draw('Two sides and an angle',[len('AB',8),len('AC',7),['A (°)',20,1,179,1]],
  [...base,'u=Circle(A,@1)','r=Ray(A,Rotate(B,@2°,A))'],['C=(@1*cos(@2°),@1*sin(@2°))','p=Polygon(A,B,C)'],[['BC','Distance(B,C)']]);
 return [];
}
