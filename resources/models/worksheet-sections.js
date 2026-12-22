// True-size vertical sections through the required diagonal and, for
// plane angles, its orthogonal projection onto the base.
const cube=[
 ['cm',4],['cm',5,null,8],['cm',6,4,3],['m',3,null,10],
 ['cm',7,4,3],['m',5,2,1.5],['cm',11,6,5],['m',3,null,8],['cm',3.5,null,8]
];
const trig=[['cm',10,4,3],['cm',12.5,5,2.5],['cm',12,7,7],['m',5,1.5,1],['cm',8,null,13]];
function section(u,params,x,y,z,size,plus=[],note='',extra=[]){
 const commands=['O=(0,0)','P=('+x+',0)','Q=('+x+','+y+')','s=Segment(O,P)','t=Segment(P,Q)','d=Segment(O,Q)',
  'R=(Distance(O,Q),0)','S=(x(R),'+z+')','v=Segment(O,R)','w=Segment(R,S)','k=Segment(O,S)',...extra];
 const readouts=[...plus,['Projection ('+u+')','x(R)'],['Height ('+u+')','y(S)'],['Sloping length ('+u+')','Distance(O,S)'],
  ['Inclination (°)','atan(y(S)/x(R))*180/pi'],['Angle at S (°)','atan(x(R)/y(S))*180/pi']];
 return {kind:'construction',desc:'Vertical section',params,commands,readouts,bounds:[-.15*size,1.5*size,-.15*size,1.2*size],
  note:note+' The base triangle OPQ gives the horizontal distance OQ. Rotate OQ onto OR to see the vertical section ORS at true size.'};
}
function given(name,x,u){return [name+' ('+u+')',x,x*.6,x*1.4,x>=50?1:.01];}
export function worksheetSections(id,idx){
 const row=id==='3.7.15'?cube[idx]:id==='3.8.18'?trig[idx]:id==='3.7.16'&&idx===10?['cm',10,3,5]:null;
 if(row){
  const [u,w,d,h]=row;
  const pyramid=id==='3.7.15'&&idx>=7||id==='3.8.18'&&idx===4;
  const edge=pyramid&&(id==='3.8.18'||idx===7);
  const params=[given(d?'Base width':h?'Square side':'Cube side',w,u)];
  if(d)params.push(given('Base depth',d,u));
  if(h)params.push(given(edge?'Sloping edge':'Height',h,u));
  const v='@'+(params.length-1);
  if(edge){params[0][3]=w;params[1][2]=h;}
  return section(u,params,pyramid?'@0/2':'@0',pyramid?'@0/2':d?'@1':'@0',edge?'sqrt('+v+'^2-x(R)^2)':v,
   Math.max(w,h||0),[],pyramid?'Use half the base diagonal to reach the centre.':'Use the full base diagonal.');
 }
 if(id!=='3.8.19')return;
 if(idx===0)return section('cm',[given('Volume',360,'cm³'),given('HG',12,'cm'),given('DH',6,'cm')],
  '@1','@0/(@1*@2)','@2',13,[['AD (cm)','y(Q)']],'Use the volume to obtain the depth. OS represents AG.');
 if(idx===1)return section('mm',[given('HG',90,'mm'),given('GF',40,'mm'),given('DH',55,'mm'),['EJ parts',2,1,5,1],['JF parts',1,1,5,1]],
  '@0*@3/(@3+@4)','@1','@2',90,[['EJ (mm)','x(P)']],'OR represents HJ and OS represents DJ. S is the upper vertex D.');
 if(idx===2){
  const h='sqrt(@2^2-(@1/2)^2)',l='(@0-@1*'+h+')/(@1+2*@2)';
  return {kind:'construction',desc:'Triangular prism sections',bounds:[-8,22,-3,17],
   params:[given('Surface area',660,'cm²'),['AB (cm)',10,8,14,.1],['AC (cm)',13,11,16,.1]],
   commands:['M=(0,0)','D=(-@1/2,0)','E=(@1/2,0)','F=(0,'+h+')','p=Polygon(D,E,F)','s=Segment(M,F)',
    'N=('+l+',0)','C=(x(N),y(F))','t=Segment(N,C)','r=Segment(C,M)','v=Segment(M,N)'],
   readouts:[['MF (cm)','y(F)'],['BE (cm)','x(N)'],['CM (cm)','Distance(C,M)'],['Inclination (°)','atan(y(C)/x(N))*180/pi']],
   note:'Compare the triangular end DEF with the vertical section MNC. N represents the midpoint of AB. Subtract both triangular ends before using the rectangular faces.'};
 }
 if(idx===3)return section('cm',[given('Volume',180,'cm³'),given('BC',6,'cm')],
  '@1/2','@1/2','3*@0/@1^2',17,[['Plane angle (°)','atan(y(S)/(@1/2))*180/pi']],
  'The pyramid height follows from its volume. Compare the sections through a vertex and the midpoint of a side.',
  ['T=(x(R)-@1/2,0)','m=Segment(T,S)']);
}
